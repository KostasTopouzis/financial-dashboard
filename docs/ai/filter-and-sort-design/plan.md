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

---

# Step 4: the URL-writing hook and pending marker

## Context
Step 4 of `notes/UI-UX/Filters_and_Sorting/03_implementation_guide.md`, on `feat/list-filters`.
Steps 0–3 are done (URL contract, parsers, data layer). This step adds the client-side pieces that
every later toolbar control uses: one hook that holds the URL-writing rules, and a marker that lets
`<Link>`s raise the same "pending" signal. Nothing imports them yet, so the app's behaviour doesn't
change. Steps 5 and 6 wire them in.

## Changes (`app/ui/list/` is new)
1. **New `app/ui/list/use-list-params.ts`** (`'use client'`), code as in the guide:
   - `ParamUpdates = Record<string, string | null>`.
   - `useListParams()` returns `{ hrefWith, setParams, isPending }`.
   - `hrefWith(updates)` starts from the current search params, applies each update (a falsy
     value deletes the param), always drops `page`, and returns the bare pathname when no params
     are left.
   - `setParams(updates, optimistic?)` runs `optimistic` and then
     `router.replace(href, { scroll: false })` inside `startTransition`.
   - Keep the guide's comments (why it drops `page`, why it uses `replace`, why it runs in a transition).
2. **New `app/ui/list/pending-marker.tsx`** (`'use client'`), code as in the guide:
   - calls `useLinkStatus()` from `next/link` (exported by the installed Next) and renders
     `<span data-pending="" hidden />` while the link's navigation is pending, otherwise `null`.

## Verification
- `npx tsc --noEmit` and eslint on the two files pass.
- The behaviour can't be seen until Steps 5–6 use these pieces. Test it by hand then.
- No commit (commits go through `/prepare-commit`).

---

# Step 5: the shared list components

## Context
Step 5 of `notes/UI-UX/Filters_and_Sorting/03_implementation_guide.md`, on `feat/list-filters`.
Step 4 added `useListParams` (`app/ui/list/use-list-params.ts`) and `PendingMarker`
(`app/ui/list/pending-marker.tsx`). This step adds the five toolbar components built on them.
The pages aren't changed yet (Steps 6–8 do that), so the app's behaviour stays the same.

## Changes (all in `app/ui/list/`, code as written in the guide)
1. **`list-toolbar.tsx`** (server component): the slot layout with `search`, `action`, `filters` and `sort`.
   Search and the action go in the top row. Filters go below, with the sort select pushed to the right
   (`sm:ml-auto`).
2. **`segmented-filter.tsx`** (`'use client'`): `param`, `label`, `options`, `value` and `defaultValue` props.
   It uses `useOptimistic(value)` so the clicked option shows at once. Each segment has `aria-pressed`, and the
   group sets `data-pending` while the navigation runs. It writes `null` when the default is chosen, and
   copies the look of `app/ui/dashboard/revenue-period-filter.tsx`.
3. **`select-filter.tsx`** (`'use client'`): the same props, with a `<select>` that has `field-input h-10 w-auto pl-3 pr-9`.
   The label text is visible from the `sm` breakpoint up, and the select keeps `aria-label` on phones.
   This one component is used for the Issued filter and for sorting.
4. **`sortable-header.tsx`** (`'use client'`): a `<th>` with a `<Link>` built by `hrefWith`. It uses
   `splitSort` from `app/lib/list-params.ts`. The first click picks the column's first listed sort, and the next
   click flips the direction when the opposite sort exists. It sets `aria-sort` on the active column and shows
   a `PendingMarker` inside the link. A column with no sorts renders as a plain `eyebrow` `<th>`.
5. **`applied-filters.tsx`** (`'use client'`): exports the `AppliedFilter` type. It shows the result count
   (`aria-live="polite"`) and neutral removable chips. Each chip is a `Link` to `hrefWith({ [param]: null })`.
   When more than one filter is active it adds a "Clear filters" link. Every link holds a `PendingMarker`.

The tokens they use (`line`, `line-strong`, `surface`, `surface-sunken`, `ink`, `muted`) and the
`field-input` and `eyebrow` classes all exist in `tailwind.config.ts` and `app/ui/global.css`.

## Verification
- `npx tsc --noEmit` and `npx eslint app/ui/list` pass.
- The components can't be seen until Steps 7–8 render them. Test them by hand then.
- No commit (commits go through `/prepare-commit`).

---

# Step 6: bring Search and Pagination onto the same rules

## Context
Step 6 of `notes/UI-UX/Filters_and_Sorting/03_implementation_guide.md`, on `feat/list-filters`.
Steps 4–5 added `useListParams` and `PendingMarker` (`app/ui/list/`). `Search` still builds its
own URL (sets `page=1`, keeps `?` even when empty, scrolls to top) and pagination links give no
pending signal. This step moves both onto the shared rules so every list control behaves the same
and can dim the list. The dimming itself shows up once Steps 7–8 add the `group` wrapper.

## Changes
1. **`app/ui/search.tsx`**
   - Drop `usePathname`/`useRouter`; use `const { setParams, isPending } = useListParams()`.
   - `handleSearch(term: string)` → `setParams({ query: term.trim() || null })`. The hook drops
     `page` (instead of setting `page=1`), returns the bare path when no params are left, uses
     `replace` with `scroll: false`, and runs in a transition.
   - Wrapper div gets `data-pending={isPending ? '' : undefined}`.
   - Label, input (`defaultValue` from `useSearchParams`) and icon unchanged.
2. **`app/ui/invoices/pagination.tsx`**
   - Import `PendingMarker` and render it inside the `<Link>` of `PaginationNumber` and
     `PaginationArrow`. `createPageURL` already keeps the other params; no change.

Used by both list pages (`app/dashboard/invoices/page.tsx`, `app/dashboard/customers/page.tsx`);
their props don't change.

## Verification
- `npx tsc --noEmit` and `npx eslint app/ui/search.tsx app/ui/invoices/pagination.tsx` pass.
- `pnpm dev`: on `/dashboard/invoices?page=3&status=paid`, typing a search keeps `status`, drops
  `page`, and doesn't scroll; clearing the box gives `/dashboard/invoices?status=paid` (or the bare
  path). Pagination links still keep the other params. Clients search still works.
- No commit (commits go through `/prepare-commit`).


---

# Step 7: wire up the invoices page

## Context
Step 7 of `notes/UI-UX/Filters_and_Sorting/03_implementation_guide.md`, on `feat/list-filters`.
Steps 1–6 built the parsers, the data layer, `useListParams`, `PendingMarker`, the five toolbar
components in `app/ui/list/` and moved Search/Pagination onto the shared rules. Nothing renders the
toolbar yet. This step puts it on the invoices page: status and issued filters, the sort select,
sortable headers, applied-filter chips with the count, and the list dimming while it loads.

## Changes
1. **`app/dashboard/invoices/page.tsx`**, as in the guide:
   - Read `{ totalPages, totalCount }` from `fetchInvoicesPages(params)`.
   - Build `applied: AppliedFilter[]` for non-default `status` / `issued`
     (`Status: Paid`, `Issued: Last 30 days`), using `INVOICE_LIST_DEFAULTS` and the option labels.
   - Wrapper becomes `group w-full`. Render `ListToolbar` (search = `Search`, action = `CreateInvoice`,
     filters = `SegmentedFilter` status + `SelectFilter` issued, sort = `SelectFilter` sort), then
     `AppliedFilters` (count, noun invoice/invoices), then the table inside
     `<div className="transition-opacity group-has-[[data-pending]]:opacity-60">`.
   - Suspense **without a key**: the old table stays on screen, dimmed, while the new one loads
     (replaces Step 3's `key={JSON.stringify(params)}` and its comment).
   - Description becomes "Every invoice you have issued." (order can now change).
2. **`app/ui/invoices/table.tsx`**
   - Props `{ params: InvoiceListParams; hasFilters: boolean }`.
   - `sortProps = { sort: params.sort, sorts: Object.keys(INVOICE_SORTS), defaultSort: INVOICE_LIST_DEFAULTS.sort }`;
     Client (`client`), Amount (`amount`, keeps `text-right`), Date (`date`), Due (`due`) become
     `SortableHeader`s. Email, Status and Actions stay plain `<th>`s.
   - Empty state: when `hasFilters`, title "No invoices match these filters." and a "Clear filters"
     link (`replace`, `scroll={false}`) to `/dashboard/invoices`, keeping `query` if set: the search
     box is uncontrolled, so dropping the query would leave stale text in it (same reason
     `AppliedFilters` doesn't clear search). Otherwise the current messages stay.
   - The phone list (`md:hidden`) has no headers; it uses the sort select only.

## Verification
- `npx tsc --noEmit` and `npx eslint app/dashboard/invoices app/ui/invoices` pass.
- `pnpm dev`, `/dashboard/invoices`: change status, issued and sort; click headers (Amount toggles
  desc/asc, select and headers stay in sync); chips show and remove filters; "Clear filters" appears
  with 2+ filters; the count matches pagination; the list dims while loading; default choices leave a
  clean URL; changing a filter on page 3 returns to page 1; a filter with no results shows the new
  empty state.
- No commit (commits go through `/prepare-commit`).

---

# Step 8: wire up the clients page

## Context
Step 8 of `notes/UI-UX/Filters_and_Sorting/03_implementation_guide.md`, on `feat/list-filters`.
Step 7 put the shared toolbar on the invoices page. This step does the same for clients: the balance
filter, the sort select, sortable headers, the applied-filter chip with the count, and dimming.

**Deviation from the guide (agreed):** the guide fetches the rows in `page.tsx` and moves the skeleton
to a `loading.tsx`. A `customers/loading.tsx` would also cover `/customers/[id]`, `/create` and `/edit`,
showing the list skeleton there. Instead, a small async component inside `Suspense` fetches the rows
once and renders the count, chip and table. Still one query, the toolbar renders at once, and no new
route files.

## Changes
1. **`app/dashboard/customers/page.tsx`**
   - Wrapper `group w-full`; `ListToolbar` with search = `Search`, action = `CreateCustomer`,
     filters = `SegmentedFilter` balance (`CUSTOMER_BALANCE_FILTERS`), sort = `SelectFilter` sort
     (`CUSTOMER_SORTS`), defaults from `CUSTOMER_LIST_DEFAULTS`.
   - `applied`: `[]` or `[{ param: 'balance', label: 'Balance: <label>' }]`.
   - `<Suspense fallback={<><div className="mt-4 min-h-7" /><CustomersTableSkeleton /></>}>` (spacer
     matches the chips row, so nothing jumps), no key, around a local async `CustomersResults({ params, applied })`:
     `fetchFilteredCustomers(params)`, then `AppliedFilters` (count = `customers.length`, noun
     client/clients) and the table inside `<div className="transition-opacity group-has-[[data-pending]]:opacity-60">`.
   - Drop the old `key={JSON.stringify(params)}` and its comment.
2. **`app/ui/customers/table.tsx`**: becomes a plain (non-async) component
   - Props `{ customers: FormattedCustomersTable[]; params: CustomerListParams; hasFilters: boolean }`; no fetch.
   - `SortableHeader` for Client (`name`), Invoices (`invoices`), Outstanding (`outstanding`),
     Paid (`paid`), keeping each column's classes (`text-right`, Paid's `pl-3 pr-6`). Email stays plain.
     `sortProps` from `CUSTOMER_SORTS` / `CUSTOMER_LIST_DEFAULTS`, as on invoices.
   - Empty state like invoices: with `hasFilters`, "No clients match these filters." and a "Clear filters"
     link to `/dashboard/customers`, keeping `query`. Otherwise the current messages.

## Verification
- `npx tsc --noEmit` and `npx eslint app/dashboard/customers app/ui/customers` pass.
- `pnpm dev`, `/dashboard/customers`: each balance option filters correctly (Settled excludes clients
  with no invoices); sorts work, "Recently invoiced" puts never-invoiced clients last; header clicks
  and the select stay in sync (Name toggles, the others have one direction); chip and count update;
  the list dims while loading; defaults leave a clean URL; search + filter combine (AND).
  `/dashboard/customers/[id]`, `/create` don't show the list skeleton.
- No commit (commits go through `/prepare-commit`).
