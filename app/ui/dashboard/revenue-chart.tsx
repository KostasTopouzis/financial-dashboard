import { formatCurrency, generateYAxis } from '@/app/lib/utils';
import { CalendarIcon } from '@heroicons/react/24/outline';
import { fetchRevenue } from '@/app/lib/data';
import { REVENUE_PERIODS, RevenuePeriod } from '@/app/lib/revenue-periods';
import RevenuePeriodFilter from '@/app/ui/dashboard/revenue-period-filter';
import clsx from 'clsx';

// Bucket dates are calendar dates ('YYYY-MM-DD') worked out by the
// database, so they are read and formatted in UTC: formatting them in the
// viewer's time zone could shift "Nov 1" back to "Oct 31".
function formatBucket(bucketStart: string, options: Intl.DateTimeFormatOptions) {
  return new Date(`${bucketStart}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    ...options,
  });
}

const labels = {
  day: {
    short: (d: string) => formatBucket(d, { month: 'short', day: 'numeric' }),
    full: (d: string) =>
      formatBucket(d, { month: 'short', day: 'numeric', year: 'numeric' }),
    // 30 bars are too narrow to label each one.
    every: 5,
  },
  week: {
    short: (d: string) => formatBucket(d, { month: 'short', day: 'numeric' }),
    full: (d: string) =>
      `Week of ${formatBucket(d, { month: 'short', day: 'numeric', year: 'numeric' })}`,
    every: 2,
  },
  month: {
    short: (d: string) => formatBucket(d, { month: 'short' }),
    full: (d: string) => formatBucket(d, { month: 'long', year: 'numeric' }),
    every: 1,
  },
} as const;

export default async function RevenueChart({
  period,
}: {
  period: RevenuePeriod;
}) {
  const revenue = await fetchRevenue(period);
  const { unit, description } = REVENUE_PERIODS[period];
  const label = labels[unit];

  const chartHeight = 350;
  const total = revenue.reduce((sum, point) => sum + point.amount, 0);
  const { yAxisLabels, topLabel } = generateYAxis(revenue);
  const lastIndex = revenue.length - 1;

  return (
    <section
      aria-labelledby="revenue-heading"
      className="flex w-full flex-col rounded border border-line bg-surface p-5 md:col-span-4"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="revenue-heading"
            className="font-display text-2xl font-semibold text-ink"
          >
            Revenue
          </h2>
          <p className="text-sm text-muted">
            <span className="font-semibold font-figures tabular-nums text-ink">
              {formatCurrency(total)}
            </span>{' '}
            received
          </p>
        </div>
        <RevenuePeriodFilter current={period} />
      </div>

      {total === 0 ? (
        <p className="py-10 text-muted">
          No payments received in this period. Revenue appears here as soon
          as an invoice is marked paid.
        </p>
      ) : (
        <>
          <div className="flex items-end gap-2 md:gap-3">
            <div
              className="mb-6 hidden flex-col justify-between text-right text-xs font-figures tabular-nums text-muted sm:flex"
              style={{ height: `${chartHeight}px` }}
              aria-hidden="true"
            >
              {yAxisLabels.map((yLabel) => (
                <p key={yLabel}>{yLabel}</p>
              ))}
            </div>

            <div
              className={clsx(
                'flex flex-1 items-end',
                revenue.length > 15 ? 'gap-0.5' : 'gap-1.5 md:gap-2',
              )}
              aria-hidden="true"
            >
              {revenue.map((point, i) => {
                const isCurrent = i === lastIndex;
                // Count from the end so the current slice is always labelled.
                const showLabel = (lastIndex - i) % label.every === 0;
                return (
                  <div
                    key={point.bucket_start}
                    className="flex min-w-0 flex-1 flex-col items-center gap-2"
                  >
                    <div
                      className={clsx(
                        'w-full rounded-t-sm',
                        isCurrent ? 'bg-accent' : 'bg-primary',
                      )}
                      style={{
                        height: `${(chartHeight / topLabel) * point.amount}px`,
                      }}
                      title={`${label.full(point.bucket_start)}: ${formatCurrency(point.amount)}`}
                    ></div>
                    <p
                      className={clsx(
                        'h-4 whitespace-nowrap text-xs',
                        isCurrent ? 'font-semibold text-ink' : 'text-muted',
                      )}
                    >
                      {showLabel ? label.short(point.bucket_start) : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Text equivalent of the bars for screen readers */}
          <table className="sr-only">
            <caption>Revenue received: {description.toLowerCase()}</caption>
            <tbody>
              {revenue.map((point) => (
                <tr key={point.bucket_start}>
                  <th scope="row">{label.full(point.bucket_start)}</th>
                  <td>{formatCurrency(point.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <div className="mt-auto flex items-center gap-2 border-t border-line pt-4 text-sm text-muted">
        <CalendarIcon className="h-4 w-4" aria-hidden="true" />
        {description} · current {unit} highlighted, still in progress
      </div>
    </section>
  );
}
