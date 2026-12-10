import { createSql } from '@/db/client';
import type postgres from 'postgres';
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
import type {
  InvoiceIssuedFilter,
  InvoiceListParams,
  InvoiceSort,
} from './invoice-list';
import type {
  CustomerBalanceFilter,
  CustomerListParams,
  CustomerSort,
} from './customer-list';
import { formatCurrency } from './utils';
import { requireUser } from './dal';

const sql = createSql();

type Fragment = postgres.Fragment;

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

// The SQL behind each option in invoice-list.ts. The URL can only choose a
// key; parseInvoiceListParams has already checked it, and every key maps to
// a fragment written here, so no URL text ever becomes SQL.
// Functions, not constants, so each query gets its own fragment (like
// invoiceDisplayStatus).
const INVOICE_ISSUED_SQL: Record<
  Exclude<InvoiceIssuedFilter, 'any'>,
  () => Fragment
> = {
  '30d': () => sql`invoices.date >= CURRENT_DATE - 30`,
  '90d': () => sql`invoices.date >= CURRENT_DATE - 90`,
  ytd: () => sql`invoices.date >= date_trunc('year', CURRENT_DATE)::date`,
  'last-year': () => sql`
    invoices.date >= (date_trunc('year', CURRENT_DATE) - INTERVAL '1 year')::date
    AND invoices.date < date_trunc('year', CURRENT_DATE)::date
  `,
};

// Every order ends with invoices.id. Without a unique last column, rows
// with equal values (same amount, same date) can swap places between
// queries, and OFFSET pagination then repeats some rows and skips others.
const INVOICE_ORDER_BY: Record<InvoiceSort, () => Fragment> = {
  'date-desc': () => sql`invoices.date DESC, invoices.id`,
  'date-asc': () => sql`invoices.date ASC, invoices.id`,
  'due-asc': () => sql`invoices.due_date ASC, invoices.id`,
  'due-desc': () => sql`invoices.due_date DESC, invoices.id`,
  'amount-desc': () => sql`invoices.amount DESC, invoices.id`,
  'amount-asc': () => sql`invoices.amount ASC, invoices.id`,
  'client-asc': () => sql`customers.name ASC, invoices.id`,
  'client-desc': () => sql`customers.name DESC, invoices.id`,
};

// One WHERE clause for both the rows and the page count, so the
// pagination can never disagree with the table.
//
// It starts with the ownership check. That also keeps the list non-empty,
// which matters: reduce() without a start value needs at least one item,
// and postgres.js only treats an array as fragments when its first item is
// one (an empty array would be sent as a value parameter).
function invoiceListWhere(userId: string, p: InvoiceListParams) {
  const conditions = [sql`invoices.user_id = ${userId}`];

  if (p.query) {
    const like = `%${p.query}%`;
    // The parentheses around the search terms matter: AND binds tighter
    // than OR, so without them any row matching a later OR would slip
    // past the user filter.
    conditions.push(sql`(
      customers.name ILIKE ${like} OR
      customers.email ILIKE ${like} OR
      invoices.amount::text ILIKE ${like} OR
      invoices.date::text ILIKE ${like} OR
      invoices.due_date::text ILIKE ${like} OR
      ${invoiceDisplayStatus()} ILIKE ${like}
    )`);
  }
  if (p.status !== 'all') {
    conditions.push(sql`${invoiceDisplayStatus()} = ${p.status}`);
  }
  if (p.issued !== 'any') {
    conditions.push(INVOICE_ISSUED_SQL[p.issued]());
  }

  return conditions.reduce(
    (where, condition) => sql`${where} AND ${condition}`,
  );
}

const ITEMS_PER_PAGE = 6;

export async function fetchFilteredInvoices(params: InvoiceListParams) {
  const { id: userId } = await requireUser();
  const offset = (params.page - 1) * ITEMS_PER_PAGE;

  try {
    // `return await`, not `return`: a plain return would hand back the
    // promise before it rejects, and the catch below would never run.
    return await sql<InvoicesTable[]>`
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
      WHERE ${invoiceListWhere(userId, params)}
      ORDER BY ${INVOICE_ORDER_BY[params.sort]()}
      LIMIT ${ITEMS_PER_PAGE} OFFSET ${offset}
    `;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch invoices.');
  }
}

// Returns the total too, for the "12 invoices" count next to the filters.
export async function fetchInvoicesPages(params: InvoiceListParams) {
  const { id: userId } = await requireUser();
  try {
    const [{ count }] = await sql<{ count: number }[]>`
      SELECT COUNT(*)::int AS count
      FROM invoices
      JOIN customers ON invoices.customer_id = customers.id
      WHERE ${invoiceListWhere(userId, params)}
    `;
    return { totalCount: count, totalPages: Math.ceil(count / ITEMS_PER_PAGE) };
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

// The SQL behind each option in customer-list.ts (same rule as the invoice
// tables above). These run on the `summary` CTE, so they use its column
// names.
const CUSTOMER_BALANCE_SQL: Record<
  Exclude<CustomerBalanceFilter, 'all'>,
  () => Fragment
> = {
  owing: () => sql`total_pending > 0`,
  overdue: () => sql`overdue_invoices > 0`,
  settled: () => sql`total_invoices > 0 AND total_pending = 0`,
  none: () => sql`total_invoices = 0`,
};

// Each order ends with id, so equal values keep a stable order.
// NULLS LAST: Postgres sorts NULL as the largest value, so DESC would put
// clients who were never invoiced at the top of "Recently invoiced".
const CUSTOMER_ORDER_BY: Record<CustomerSort, () => Fragment> = {
  'name-asc': () => sql`name ASC, id`,
  'name-desc': () => sql`name DESC, id`,
  'outstanding-desc': () => sql`total_pending DESC, name, id`,
  'paid-desc': () => sql`total_paid DESC, name, id`,
  'invoices-desc': () => sql`total_invoices DESC, name, id`,
  'last-desc': () => sql`last_invoice_date DESC NULLS LAST, name, id`,
};

export async function fetchFilteredCustomers(params: CustomerListParams) {
  const { id: userId } = await requireUser();
  const like = `%${params.query}%`;
  try {
    // A balance filter is a condition on totals, which WHERE can't see (it
    // runs before GROUP BY). So the totals are computed once in a CTE, and
    // the result is filtered and sorted like a plain table.
    // ::int on the totals: COUNT and SUM return bigint, which the driver
    // hands back as a string. Amounts are cents, so int is plenty.
    // overdue_invoices and last_invoice_date only serve the filter and sort,
    // so the final SELECT leaves them out.
    const data = await sql<CustomersTableType[]>`
      WITH summary AS (
        SELECT
          customers.id,
          customers.name,
          customers.email,
          customers.image_url,
          COUNT(invoices.id)::int AS total_invoices,
          COALESCE(SUM(invoices.amount) FILTER (WHERE invoices.status = 'pending'), 0)::int AS total_pending,
          COALESCE(SUM(invoices.amount) FILTER (WHERE invoices.status = 'paid'), 0)::int AS total_paid,
          COUNT(invoices.id) FILTER (
            WHERE invoices.status = 'pending' AND invoices.due_date < CURRENT_DATE
          )::int AS overdue_invoices,
          MAX(invoices.date) AS last_invoice_date
        FROM customers
        LEFT JOIN invoices ON invoices.customer_id = customers.id
        WHERE
          customers.user_id = ${userId} AND (
            customers.name ILIKE ${like} OR
            customers.email ILIKE ${like}
          )
        GROUP BY customers.id
      )
      SELECT id, name, email, image_url, total_invoices, total_pending, total_paid
      FROM summary
      ${params.balance === 'all' ? sql`` : sql`WHERE ${CUSTOMER_BALANCE_SQL[params.balance]()}`}
      ORDER BY ${CUSTOMER_ORDER_BY[params.sort]()}
    `;

    return data.map((customer) => ({
      ...customer,
      total_pending: formatCurrency(customer.total_pending),
      total_paid: formatCurrency(customer.total_paid),
    }));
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
