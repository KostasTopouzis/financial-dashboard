// This file contains type definitions for your data.
// It describes the shape of the data, and what data type each property should accept.
// For simplicity of teaching, we're manually defining these types.
// However, these types are generated automatically if you're using an ORM such as Prisma.
export type User = {
  id: string;
  name: string;
  email: string;
  password: string;
};

// image_url is null when no photo has been uploaded; the UI shows the
// customer's initials instead (see app/ui/customers/avatar.tsx).
export type Customer = {
  id: string;
  name: string;
  email: string;
  image_url: string | null;
};

// One customer with their invoice totals, for the customer page.
// Amounts are in cents.
export type CustomerSummary = Customer & {
  total_invoices: number;
  total_paid: number;
  total_pending: number;
  last_invoice_date: string | null;
};

// What is stored in the database.
export type InvoiceStatus = 'pending' | 'paid';

// What the UI shows. 'overdue' is never stored: queries derive it from a
// pending status and a due date in the past (see invoiceDisplayStatus in
// data.ts), so it can't go stale as the days pass.
export type InvoiceDisplayStatus = InvoiceStatus | 'overdue';

export type CustomerInvoice = {
  id: string;
  amount: number;
  date: string;
  due_date: string;
  status: InvoiceDisplayStatus;
};

export type Invoice = {
  id: string;
  customer_id: string;
  amount: number;
  date: string;
  due_date: string;
  // Set when the invoice is marked paid; null while it is unpaid.
  paid_at: string | null;
  status: InvoiceStatus;
};

// Unpaid money grouped by how late it is, for the overview's aging card.
// Amounts are in cents.
export type AgingBucketKey = 'current' | '1-30' | '31-60' | '60+';

export type AgingBucket = {
  key: AgingBucketKey;
  invoice_count: number;
  amount: number;
};

// Money received in one slice of the revenue chart (a day, week or month).
// Worked out from paid invoices on every read, never stored, so it always
// matches the invoices. bucket_start is 'YYYY-MM-DD'; amount is in cents.
export type RevenuePoint = {
  bucket_start: string;
  amount: number;
};

export type LatestInvoice = {
  id: string;
  name: string;
  image_url: string | null;
  email: string;
  amount: string;
};

// The database returns a number for amount, but we later format it to a string with the formatCurrency function
export type LatestInvoiceRaw = Omit<LatestInvoice, 'amount'> & {
  amount: number;
};

export type InvoicesTable = {
  id: string;
  customer_id: string;
  name: string;
  email: string;
  image_url: string | null;
  date: string;
  due_date: string;
  amount: number;
  status: InvoiceDisplayStatus;
};

export type CustomersTableType = {
  id: string;
  name: string;
  email: string;
  image_url: string | null;
  total_invoices: number;
  total_pending: number;
  total_paid: number;
};

export type FormattedCustomersTable = {
  id: string;
  name: string;
  email: string;
  image_url: string | null;
  total_invoices: number;
  total_pending: string;
  total_paid: string;
};

export type CustomerField = {
  id: string;
  name: string;
};

export type InvoiceForm = {
  id: string;
  customer_id: string;
  amount: number;
  date: string;
  due_date: string;
  status: InvoiceStatus;
};
