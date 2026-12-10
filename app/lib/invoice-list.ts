import { parseOption, parsePage, parseQuery, type SearchParams } from './list-params';

// Every option the invoices toolbar offers. Keys appear in the URL; labels
// on screen. The SQL for each key lives in data.ts. The full URL contract is
// in docs/ai/filter-and-sort-design/list-url-contract.md.
// Client-safe: toolbar components import the labels, so no server imports.

export const INVOICE_STATUS_FILTERS = {
  all: { label: 'All' },
  paid: { label: 'Paid' },
  pending: { label: 'Pending' },
  overdue: { label: 'Overdue' },
} as const;
export type InvoiceStatusFilter = keyof typeof INVOICE_STATUS_FILTERS;

export const INVOICE_ISSUED_FILTERS = {
  any: { label: 'Any time' },
  '30d': { label: 'Last 30 days' },
  '90d': { label: 'Last 90 days' },
  ytd: { label: 'This year' },
  'last-year': { label: 'Last year' },
} as const;
export type InvoiceIssuedFilter = keyof typeof INVOICE_ISSUED_FILTERS;

// For each field, list its natural first direction first: a header click
// on an unsorted column picks the first entry (see SortableHeader).
export const INVOICE_SORTS = {
  'date-desc': { label: 'Newest first' },
  'date-asc': { label: 'Oldest first' },
  'due-asc': { label: 'Due date: soonest' },
  'due-desc': { label: 'Due date: latest' },
  'amount-desc': { label: 'Amount: high to low' },
  'amount-asc': { label: 'Amount: low to high' },
  'client-asc': { label: 'Client: A to Z' },
  'client-desc': { label: 'Client: Z to A' },
} as const;
export type InvoiceSort = keyof typeof INVOICE_SORTS;

export const INVOICE_LIST_DEFAULTS = {
  status: 'all',
  issued: 'any',
  sort: 'date-desc',
} as const satisfies {
  status: InvoiceStatusFilter;
  issued: InvoiceIssuedFilter;
  sort: InvoiceSort;
};

export type InvoiceListParams = {
  query: string;
  status: InvoiceStatusFilter;
  issued: InvoiceIssuedFilter;
  sort: InvoiceSort;
  page: number;
};

export function parseInvoiceListParams(sp: SearchParams): InvoiceListParams {
  return {
    query: parseQuery(sp.query),
    status: parseOption(sp.status, INVOICE_STATUS_FILTERS, INVOICE_LIST_DEFAULTS.status),
    issued: parseOption(sp.issued, INVOICE_ISSUED_FILTERS, INVOICE_LIST_DEFAULTS.issued),
    sort: parseOption(sp.sort, INVOICE_SORTS, INVOICE_LIST_DEFAULTS.sort),
    page: parsePage(sp.page),
  };
}
