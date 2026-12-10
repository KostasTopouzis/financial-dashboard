# URL contract for the list pages

The invoices and clients list pages keep their search text, filters, sort order and page in the
URL. This table is the "API" between the toolbar controls (which write the URL) and the server
(which reads it).

- **Defaults are left out of the URL**, so a page with no filters has the plain URL
  (`/dashboard/invoices`, not `?status=all`).
- **Invalid values fall back to the default** and never cause an error.
- **URL text never becomes SQL.** Each value is either a key the server looks up in its own
  allow-list (and then a SQL fragment written in code) or a SQL *parameter* (search text, page
  offset).

## Params

| Param | Pages | Values | Default (left out of the URL) |
|---|---|---|---|
| `query` | both | any text | `''` |
| `page` | invoices | 1, 2, 3… | `1` |
| `status` | invoices | `paid` `pending` `overdue` | `all` |
| `issued` | invoices | `30d` `90d` `ytd` `last-year` | `any` |
| `balance` | clients | `owing` `overdue` `settled` `none` | `all` |
| `sort` | both | invoices: `date-desc` `date-asc` `due-asc` `due-desc` `amount-desc` `amount-asc` `client-asc` `client-desc`. Clients: `name-asc` `name-desc` `outstanding-desc` `paid-desc` `invoices-desc` `last-desc` | `date-desc` / `name-asc` |

## Rules

- **Sort keys use the shape `field-direction`**, split on the *last* dash (`last-desc` →
  `last` + `desc`). Sortable column headers depend on this to find their own sorts and flip the
  direction.
- **One value per param.** `?status=paid&status=pending` is read as `?status=paid`.
- **Any change to search, a filter or the sort drops `page`**, because page 4 of the old results
  means nothing for the new ones.

## Where it's enforced

The parsers follow the allow-list pattern of `parseRevenuePeriod` in
[app/lib/revenue-periods.ts](../../../app/lib/revenue-periods.ts):

- `app/lib/list-params.ts`: generic helpers (`parseOption`, `parsePage`, `parseQuery`,
  `splitSort`).
- `app/lib/invoice-list.ts`: invoice options, defaults and `parseInvoiceListParams`.
- `app/lib/customer-list.ts`: client options, defaults and `parseCustomerListParams`.

Background and step-by-step plan:
[notes/UI-UX/Filters_and_Sorting/03_implementation_guide.md](../../../notes/UI-UX/Filters_and_Sorting/03_implementation_guide.md).
