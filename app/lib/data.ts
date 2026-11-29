import postgres from 'postgres';
import { cache } from 'react';
import {
  AgingBucket,
  AgingBucketKey,
  CustomerField,
  CustomerInvoice,
  CustomerSummary,
  CustomersTableType,
  InvoiceForm,
  InvoicesTable,
  LatestInvoiceRaw,
  RevenuePoint,
} from './definitions';
import { REVENUE_PERIODS, RevenuePeriod } from './revenue-periods';
import { formatCurrency } from './utils';
import { requireUser } from './dal';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

// Every function below starts with requireUser() and filters by its id.
// Reading the session uses cookies, which also makes Next.js render these
// pages per request, so the old `await connection()` calls are no longer
// needed.

// Ids come from the URL, so they can be anything. Postgres throws on a
// malformed UUID, which would show the error page instead of "not found".
const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

// The status the UI shows. "Overdue" is computed here on every read rather
// than stored, because it changes with the calendar, not with any write:
// a stored flag would need a nightly job to stay correct.
// A function, not a constant, so each query gets its own fragment.
// CURRENT_DATE is the database's date (UTC), matching how issue dates are
// stamped in createInvoice.
const invoiceDisplayStatus = () => sql`
  (CASE
    WHEN invoices.status = 'pending' AND invoices.due_date < CURRENT_DATE
      THEN 'overdue'
    ELSE invoices.status
  END)
`;

// Revenue is the money from paid invoices, counted on the day it arrived
// (paid_at), not the day the invoice was issued. It is calculated here on
// every read instead of being kept in its own table, so the chart can never
// disagree with the invoices or with the "Collected" card.
//
// generate_series lists every day, week or month in the period first, so a
// slice with no payments still shows up as zero instead of going missing.
// The current slice comes last and may still be in progress.
export async function fetchRevenue(
  period: RevenuePeriod,
): Promise<RevenuePoint[]> {
  const { id: userId } = await requireUser();
  // These come from a fixed table, never from the URL (see revenue-periods).
  const { unit, step, buckets } = REVENUE_PERIODS[period];
  try {
    const rows = await sql<{ bucket_start: string; amount: string }[]>`
      WITH slices AS (
        SELECT generate_series(
          date_trunc(${unit}, CURRENT_DATE::timestamptz)
            - (${buckets - 1})::int * ${step}::interval,
          date_trunc(${unit}, CURRENT_DATE::timestamptz),
          ${step}::interval
        ) AS slice_start
      )
      SELECT
        to_char(slices.slice_start, 'YYYY-MM-DD') AS bucket_start,
        COALESCE(SUM(invoices.amount), 0) AS amount
      FROM slices
      LEFT JOIN invoices
        ON invoices.user_id = ${userId}
        AND invoices.status = 'paid'
        AND invoices.paid_at >= slices.slice_start
        AND invoices.paid_at < slices.slice_start + ${step}::interval
      GROUP BY slices.slice_start
      ORDER BY slices.slice_start
    `;

    // SUM returns a bigint, which the driver hands back as a string.
    return rows.map((row) => ({
      bucket_start: row.bucket_start,
      amount: Number(row.amount),
    }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch revenue data.');
  }
}

export async function fetchLatestInvoices() {
  const { id: userId } = await requireUser();
  try {
    const data = await sql<LatestInvoiceRaw[]>`
      SELECT invoices.amount, customers.name, customers.image_url, customers.email, invoices.id
      FROM invoices
      JOIN customers ON invoices.customer_id = customers.id
      WHERE invoices.user_id = ${userId}
      ORDER BY invoices.date DESC
      LIMIT 5`;

    const latestInvoices = data.map((invoice) => ({
      ...invoice,
      amount: formatCurrency(invoice.amount),
    }));
    return latestInvoices;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the latest invoices.');
  }
}

export async function fetchCardData() {
  const { id: userId } = await requireUser();
  try {
    // You can probably combine these into a single SQL query
    // However, we are intentionally splitting them to demonstrate
    // how to initialize multiple queries in parallel with JS.
    const invoiceCountPromise = sql`
      SELECT COUNT(*) FROM invoices WHERE user_id = ${userId}`;
    const customerCountPromise = sql`
      SELECT COUNT(*) FROM customers WHERE user_id = ${userId}`;
    const invoiceStatusPromise = sql`SELECT
         SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) AS "paid",
         SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) AS "pending"
         FROM invoices
         WHERE user_id = ${userId}`;

    const data = await Promise.all([
      invoiceCountPromise,
      customerCountPromise,
      invoiceStatusPromise,
    ]);

    const numberOfInvoices = Number(data[0][0].count ?? '0');
    const numberOfCustomers = Number(data[1][0].count ?? '0');
    const totalPaidInvoices = formatCurrency(data[2][0].paid ?? '0');
    const totalPendingInvoices = formatCurrency(data[2][0].pending ?? '0');

    return {
      numberOfCustomers,
      numberOfInvoices,
      totalPaidInvoices,
      totalPendingInvoices,
    };
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch card data.');
  }
}

const AGING_BUCKETS: AgingBucketKey[] = ['current', '1-30', '31-60', '60+'];

// "Who owes me money, and how late is it?" Every unpaid invoice falls into
// one bucket by days past its due date. Subtracting two DATEs in Postgres
// gives a whole number of days, so no interval maths is needed.
export async function fetchAgingSummary(): Promise<AgingBucket[]> {
  const { id: userId } = await requireUser();
  try {
    const rows = await sql<
      { key: AgingBucketKey; invoice_count: number; amount: string }[]
    >`
      SELECT
        CASE
          WHEN CURRENT_DATE - due_date <= 0  THEN 'current'
          WHEN CURRENT_DATE - due_date <= 30 THEN '1-30'
          WHEN CURRENT_DATE - due_date <= 60 THEN '31-60'
          ELSE '60+'
        END AS key,
        COUNT(*)::int AS invoice_count,
        SUM(amount) AS amount
      FROM invoices
      WHERE user_id = ${userId} AND status = 'pending'
      GROUP BY key
    `;

    // GROUP BY only returns buckets that have invoices. Fill in the empty
    // ones so the card always shows all four, in order.
    // SUM of an INT column is a bigint, which the driver returns as a
    // string to avoid losing precision.
    return AGING_BUCKETS.map((key) => {
      const row = rows.find((r) => r.key === key);
      return {
        key,
        invoice_count: row?.invoice_count ?? 0,
        amount: Number(row?.amount ?? 0),
      };
    });
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the aging summary.');
  }
}

const ITEMS_PER_PAGE = 6;
export async function fetchFilteredInvoices(
  query: string,
  currentPage: number,
) {
  const { id: userId } = await requireUser();
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  try {
    // The parentheses around the search terms matter: AND binds tighter
    // than OR, so without them any row matching a later OR would slip
    // past the user filter.
    const invoices = await sql<InvoicesTable[]>`
      SELECT
        invoices.id,
        invoices.amount,
        invoices.date,
        invoices.due_date,
        ${invoiceDisplayStatus()} AS status,
        customers.name,
        customers.email,
        customers.image_url
      FROM invoices
      JOIN customers ON invoices.customer_id = customers.id
      WHERE
        invoices.user_id = ${userId} AND (
          customers.name ILIKE ${`%${query}%`} OR
          customers.email ILIKE ${`%${query}%`} OR
          invoices.amount::text ILIKE ${`%${query}%`} OR
          invoices.date::text ILIKE ${`%${query}%`} OR
          invoices.due_date::text ILIKE ${`%${query}%`} OR
          ${invoiceDisplayStatus()} ILIKE ${`%${query}%`}
        )
      ORDER BY invoices.date DESC
      LIMIT ${ITEMS_PER_PAGE} OFFSET ${offset}
    `;

    return invoices;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch invoices.');
  }
}

export async function fetchInvoicesPages(query: string) {
  const { id: userId } = await requireUser();
  try {
    const data = await sql`SELECT COUNT(*)
    FROM invoices
    JOIN customers ON invoices.customer_id = customers.id
    WHERE
      invoices.user_id = ${userId} AND (
        customers.name ILIKE ${`%${query}%`} OR
        customers.email ILIKE ${`%${query}%`} OR
        invoices.amount::text ILIKE ${`%${query}%`} OR
        invoices.date::text ILIKE ${`%${query}%`} OR
        invoices.due_date::text ILIKE ${`%${query}%`} OR
        ${invoiceDisplayStatus()} ILIKE ${`%${query}%`}
      )
  `;

    const totalPages = Math.ceil(Number(data[0].count) / ITEMS_PER_PAGE);
    return totalPages;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch total number of invoices.');
  }
}

export async function fetchInvoiceById(id: string) {
  const { id: userId } = await requireUser();
  // The edit page turns undefined into notFound().
  if (!isUuid(id)) return undefined;
  try {
    // Matching the owner as well as the id means another user's invoice
    // id simply finds nothing, and the edit page shows "not found".
    const data = await sql<InvoiceForm[]>`
      SELECT
        invoices.id,
        invoices.customer_id,
        invoices.amount,
        invoices.date::text AS date,
        invoices.due_date::text AS due_date,
        invoices.status
      FROM invoices
      WHERE invoices.id = ${id} AND invoices.user_id = ${userId};
    `;

    const invoice = data.map((invoice) => ({
      ...invoice,
      // Convert amount from cents to dollars
      amount: invoice.amount / 100,
    }));

    return invoice[0];
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch invoice.');
  }
}

export async function fetchCustomers() {
  const { id: userId } = await requireUser();
  try {
    const customers = await sql<CustomerField[]>`
      SELECT
        id,
        name
      FROM customers
      WHERE user_id = ${userId}
      ORDER BY name ASC
    `;

    return customers;
  } catch (err) {
    console.error('Database Error:', err);
    throw new Error('Failed to fetch all customers.');
  }
}

export async function fetchFilteredCustomers(query: string) {
  const { id: userId } = await requireUser();
  try {
    const data = await sql<CustomersTableType[]>`
		SELECT
		  customers.id,
		  customers.name,
		  customers.email,
		  customers.image_url,
		  COUNT(invoices.id) AS total_invoices,
		  SUM(CASE WHEN invoices.status = 'pending' THEN invoices.amount ELSE 0 END) AS total_pending,
		  SUM(CASE WHEN invoices.status = 'paid' THEN invoices.amount ELSE 0 END) AS total_paid
		FROM customers
		LEFT JOIN invoices ON customers.id = invoices.customer_id
		WHERE
		  customers.user_id = ${userId} AND (
		    customers.name ILIKE ${`%${query}%`} OR
		    customers.email ILIKE ${`%${query}%`}
		  )
		GROUP BY customers.id, customers.name, customers.email, customers.image_url
		ORDER BY customers.name ASC
	  `;

    const customers = data.map((customer) => ({
      ...customer,
      // COUNT() is a bigint, which the driver returns as a string.
      total_invoices: Number(customer.total_invoices),
      total_pending: formatCurrency(customer.total_pending),
      total_paid: formatCurrency(customer.total_paid),
    }));

    return customers;
  } catch (err) {
    console.error('Database Error:', err);
    throw new Error('Failed to fetch customer table.');
  }
}

// Wrapped in React's `cache` because the customer page calls it twice per
// request: once for the browser tab title (generateMetadata) and once for
// the page itself. The second call reuses the first result.
export const fetchCustomerById = cache(async function fetchCustomerById(
  id: string,
): Promise<CustomerSummary | undefined> {
  const { id: userId } = await requireUser();
  if (!isUuid(id)) return undefined;

  try {
    // Same ownership rule as invoices: another user's customer id finds
    // nothing, so the page shows "not found" rather than their data.
    // COALESCE turns the NULL sums of a customer without invoices into 0.
    const data = await sql<CustomerSummary[]>`
      SELECT
        customers.id,
        customers.name,
        customers.email,
        customers.image_url,
        COUNT(invoices.id)::int AS total_invoices,
        COALESCE(SUM(invoices.amount) FILTER (WHERE invoices.status = 'paid'), 0)::int AS total_paid,
        COALESCE(SUM(invoices.amount) FILTER (WHERE invoices.status = 'pending'), 0)::int AS total_pending,
        MAX(invoices.date)::text AS last_invoice_date
      FROM customers
      LEFT JOIN invoices ON invoices.customer_id = customers.id
      WHERE customers.id = ${id} AND customers.user_id = ${userId}
      GROUP BY customers.id
    `;

    return data[0];
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch customer.');
  }
});

export async function fetchCustomerInvoices(customerId: string) {
  const { id: userId } = await requireUser();
  if (!isUuid(customerId)) return [];

  try {
    const invoices = await sql<CustomerInvoice[]>`
      SELECT
        invoices.id,
        invoices.amount,
        invoices.date::text AS date,
        invoices.due_date::text AS due_date,
        ${invoiceDisplayStatus()} AS status
      FROM invoices
      WHERE invoices.customer_id = ${customerId} AND invoices.user_id = ${userId}
      ORDER BY invoices.date DESC
    `;

    return invoices;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error("Failed to fetch the customer's invoices.");
  }
}
