// Helpers for list pages whose filters and sort order live in the URL.
// The params, values and defaults are listed in
// docs/ai/filter-and-sort-design/list-url-contract.md.
// Imported by server pages and by client components, so keep this file free
// of server-only imports (same rule as invoice-terms.ts).

// A page's `searchParams` once awaited. ?a=1&a=2 arrives as ['1', '2'].
export type SearchParams = Record<string, string | string[] | undefined>;

export type ParamValue = string | string[] | undefined;

// These pages use one value per key, so take the first.
export function firstValue(value: ParamValue) {
  return Array.isArray(value) ? value[0] : value;
}

// The allow-list check from parseRevenuePeriod, made generic: anything that
// isn't a key of `options` becomes `fallback`. A bad value never errors; it
// just means "not set".
export function parseOption<K extends string>(
  value: ParamValue,
  options: Record<K, unknown>,
  fallback: K,
): K {
  const v = firstValue(value);
  return v !== undefined && Object.hasOwn(options, v) ? (v as K) : fallback;
}

export function parsePage(value: ParamValue) {
  const n = Number(firstValue(value));
  return Number.isInteger(n) && n > 0 ? n : 1;
}

export function parseQuery(value: ParamValue) {
  return firstValue(value)?.trim() ?? '';
}

// 'amount-desc' → ['amount', 'desc']. Uses the LAST dash, so a field name
// may contain dashes of its own.
export function splitSort(sort: string) {
  const i = sort.lastIndexOf('-');
  return [sort.slice(0, i), sort.slice(i + 1)] as const;
}
