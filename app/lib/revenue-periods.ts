// The date ranges the revenue chart can show. The chosen one lives in the
// URL (?period=quarter), so it survives a reload and can be shared.
//
// `unit` and `step` go into SQL, so they must only ever come from this
// table, never from the URL. parseRevenuePeriod turns whatever the URL
// says into one of these keys.
export const REVENUE_PERIODS = {
  '30d': {
    label: '30 days',
    description: 'Last 30 days, by day',
    unit: 'day',
    step: '1 day',
    buckets: 30,
  },
  quarter: {
    label: 'Quarter',
    description: 'Last 13 weeks, by week',
    unit: 'week',
    step: '1 week',
    buckets: 13,
  },
  year: {
    label: 'Year',
    description: 'Last 12 months, by month',
    unit: 'month',
    step: '1 month',
    buckets: 12,
  },
} as const;

export type RevenuePeriod = keyof typeof REVENUE_PERIODS;

export const DEFAULT_REVENUE_PERIOD: RevenuePeriod = 'year';

export function parseRevenuePeriod(value: unknown): RevenuePeriod {
  return typeof value === 'string' && Object.hasOwn(REVENUE_PERIODS, value)
    ? (value as RevenuePeriod)
    : DEFAULT_REVENUE_PERIOD;
}
