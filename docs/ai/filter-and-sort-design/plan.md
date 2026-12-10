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

---

# Step 3: the data layer

## Context
Step 3 of `notes/UI-UX/Filters_and_Sorting/03_implementation_guide.md`, on `feat/list-filters`.
The list queries in `app/lib/data.ts` take the typed params from Step 2 and turn each allow-listed
key into a SQL fragment written in code. URL text only ever reaches SQL as a parameter.

## Changes
1. **`app/lib/data.ts`, invoices**
   - Import `type postgres`, the invoice and customer param types; `type Fragment = postgres.Fragment`.
   - `INVOICE_ISSUED_SQL` (30d, 90d, ytd, last-year) and `INVOICE_ORDER_BY` (8 sorts, each ending
     in `invoices.id` so OFFSET pagination is stable). Functions, so each query gets a fresh fragment.
   - `invoiceListWhere(userId, params)`: ownership check first, then search (keeps the
     "AND binds tighter than OR" comment), status, issued; joined with `AND`.
   - `fetchFilteredInvoices(params)` and `fetchInvoicesPages(params)` use the shared WHERE.
     `fetchInvoicesPages` now returns `{ totalCount, totalPages }`. `return await` inside `try`.
2. **`app/lib/data.ts`, clients**
   - `CUSTOMER_BALANCE_SQL` and `CUSTOMER_ORDER_BY` (`last-desc` uses `NULLS LAST`).
   - `fetchFilteredCustomers(params)`: totals computed once in a `summary` CTE (`::int` casts),
     then the balance filter and sort run on the CTE.
   - Deviation from the guide: select the table's columns by name instead of `SELECT *`, so the
     result matches `CustomersTableType` exactly (the CTE's helper columns `overdue_invoices` and
     `last_invoice_date` aren't sent to the page).
3. **Keep the app working (minimal caller changes; Steps 7–8 rewire the pages fully)**
   - `app/dashboard/invoices/page.tsx`: `parseInvoiceListParams(searchParams)`, read
     `totalPages` from the new return value, pass `params` to `Table`; Suspense key covers all params.
   - `app/ui/invoices/table.tsx`: take `params: InvoiceListParams`, call `fetchFilteredInvoices(params)`.
   - `app/dashboard/customers/page.tsx` + `app/ui/customers/table.tsx`: parse with
     `parseCustomerListParams` and pass `params` through.

## Verification
- `npx tsc --noEmit` and lint pass.
- In the browser (`pnpm dev`), the lists look as before with no params. Then by hand:
  `/dashboard/invoices?status=overdue&sort=amount-desc`, `?issued=last-year`, `?sort=client-asc&page=2`;
  `/dashboard/customers?balance=owing&sort=last-desc`, `?balance=none`. Pagination counts match.
- No commit (commits go through `/prepare-commit`).
