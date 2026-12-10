import { parseOption, parseQuery, type SearchParams } from './list-params';

// Every option the clients toolbar offers. Keys appear in the URL; labels
// on screen. The SQL for each key lives in data.ts. The full URL contract is
// in docs/ai/filter-and-sort-design/list-url-contract.md.
// Client-safe: toolbar components import the labels, so no server imports.

export const CUSTOMER_BALANCE_FILTERS = {
  all: { label: 'All' },
  owing: { label: 'Owes money' },
  overdue: { label: 'Overdue' },
  settled: { label: 'Settled' },
  none: { label: 'No invoices' },
} as const;
export type CustomerBalanceFilter = keyof typeof CUSTOMER_BALANCE_FILTERS;

// For each field, list its natural first direction first (see INVOICE_SORTS).
export const CUSTOMER_SORTS = {
  'name-asc': { label: 'Name: A to Z' },
  'name-desc': { label: 'Name: Z to A' },
  'outstanding-desc': { label: 'Outstanding: highest' },
  'paid-desc': { label: 'Total paid: highest' },
  'invoices-desc': { label: 'Most invoices' },
  'last-desc': { label: 'Recently invoiced' },
} as const;
export type CustomerSort = keyof typeof CUSTOMER_SORTS;

export const CUSTOMER_LIST_DEFAULTS = {
  balance: 'all',
  sort: 'name-asc',
} as const satisfies { balance: CustomerBalanceFilter; sort: CustomerSort };

export type CustomerListParams = {
  query: string;
  balance: CustomerBalanceFilter;
  sort: CustomerSort;
};

export function parseCustomerListParams(sp: SearchParams): CustomerListParams {
  return {
    query: parseQuery(sp.query),
    balance: parseOption(sp.balance, CUSTOMER_BALANCE_FILTERS, CUSTOMER_LIST_DEFAULTS.balance),
    sort: parseOption(sp.sort, CUSTOMER_SORTS, CUSTOMER_LIST_DEFAULTS.sort),
  };
}
