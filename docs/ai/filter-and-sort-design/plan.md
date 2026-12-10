# Step 1: generic URL-param parsing helpers

## Context
Step 1 of `notes/UI-UX/Filters_and_Sorting/03_implementation_guide.md` (progress item 10).
The list pages need the allow-list check that `parseRevenuePeriod` already does, but for many
params. This step makes it reusable, as the contract in `docs/ai/filter-and-sort-design/list-url-contract.md` describes.
The optional refactor of `parseRevenuePeriod` is included. Work stays on `feat/list-filters`.

## Changes
1. **New `app/lib/list-params.ts`** (client-safe, no server imports), exactly as in the guide:
   - `SearchParams` type, `firstValue`, `parseOption<K>(value, options, fallback)`
     (`Object.hasOwn` allow-list), `parsePage` (positive integer, else 1), `parseQuery`
     (first value, trimmed, else `''`), `splitSort` (split on the last dash).
   - Keep the guide's comments. Add a pointer to `docs/ai/filter-and-sort-design/list-url-contract.md` in the header comment.
2. **`app/lib/revenue-periods.ts`**: make `parseRevenuePeriod` call
   `parseOption(value, REVENUE_PERIODS, DEFAULT_REVENUE_PERIOD)`. Its parameter type changes
   from `unknown` to `string | string[] | undefined` (the overview page passes `string | undefined`,
   so no caller changes). Side effect: `?period=year&period=x` now reads the first value instead
   of falling back. That matches the contract's "one value per param" rule.

## Verification
- `npx tsc --noEmit` and `pnpm lint` pass.
- Quick check of the helpers with a throwaway script (`node` with type stripping):
  `parsePage('-3')` → 1, `parsePage(['2','5'])` → 2, `parseOption('password', {a:1}, 'a')` → `'a'`,
  `parseOption('constructor', {a:1}, 'a')` → `'a'`, `splitSort('last-desc')` → `['last','desc']`,
  `parseQuery('  hi ')` → `'hi'`.
- Overview page: `?period=quarter` still switches the chart, and `?period=junk` shows the year view.
- No commit (commits go through `/prepare-commit`).

---

# Step 2: option tables and parsers for each list page

## Context
Step 2 of `notes/UI-UX/Filters_and_Sorting/03_implementation_guide.md` (progress item 10), on
branch `feat/list-filters`. Step 1 added the generic helpers in `app/lib/list-params.ts`
(`parseOption`, `parsePage`, `parseQuery`, `SearchParams`). This step adds, per page, the
allow-listed keys and labels, and a parser that turns a page's `searchParams` into typed params.
Keys and labels only, no SQL: these files must stay client-safe so toolbar components can import
the labels later. SQL comes in Step 3 (`data.ts`). Values match `docs/ai/filter-and-sort-design/list-url-contract.md`.

## Changes
1. **New `app/lib/invoice-list.ts`**, code as in the guide:
   - `INVOICE_STATUS_FILTERS` (all, paid, pending, overdue), `INVOICE_ISSUED_FILTERS`
     (any, 30d, 90d, ytd, last-year), `INVOICE_SORTS` (8 keys, each field's natural first
     direction listed first), their key types, `INVOICE_LIST_DEFAULTS` (`satisfies` check),
     `InvoiceListParams`, `parseInvoiceListParams(sp)`.
   - Short header comment pointing to the contract doc.
2. **New `app/lib/customer-list.ts`**, code as in the guide:
   - `CUSTOMER_BALANCE_FILTERS` (all, owing, overdue, settled, none), `CUSTOMER_SORTS` (6 keys),
     `CUSTOMER_LIST_DEFAULTS`, `CustomerListParams`, `parseCustomerListParams(sp)`.

Nothing imports these yet, so the app's behaviour doesn't change.

## Verification
- `npx tsc --noEmit` and eslint on the two files pass.
- Throwaway script: `parseInvoiceListParams({ sort: 'password', page: '-3', status: ['paid', 'x'] })`
  → `{ query: '', status: 'paid', issued: 'any', sort: 'date-desc', page: 1 }`, and
  `parseCustomerListParams({ balance: 'owing', sort: 'last-desc', query: ' ann ' })` →
  `{ query: 'ann', balance: 'owing', sort: 'last-desc' }`.
- No commit (commits go through `/prepare-commit`).
