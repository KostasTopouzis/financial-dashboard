import Link from 'next/link';
import clsx from 'clsx';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import { fetchAgingSummary } from '@/app/lib/data';
import { AgingBucketKey } from '@/app/lib/definitions';
import { formatCurrency } from '@/app/lib/utils';

// Colour gets stronger the later the money is. Each bucket also has a
// text label, so colour is never the only way to tell them apart.
const bucketStyles: Record<AgingBucketKey, { label: string; bar: string }> = {
  current: { label: 'Not yet due', bar: 'bg-line-strong' },
  '1-30': { label: '1–30 days late', bar: 'bg-pending-fg' },
  '31-60': { label: '31–60 days late', bar: 'bg-danger/60' },
  '60+': { label: '60+ days late', bar: 'bg-danger' },
};

export default async function AgingCard() {
  const buckets = await fetchAgingSummary();
  const totalUnpaid = buckets.reduce((sum, b) => sum + b.amount, 0);
  const overdue = buckets
    .filter((b) => b.key !== 'current')
    .reduce((sum, b) => sum + b.amount, 0);

  return (
    <section
      aria-labelledby="aging-heading"
      className="mt-6 rounded border border-line bg-surface p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="aging-heading"
          className="font-display text-2xl font-semibold text-ink"
        >
          Receivables aging
        </h2>
        <p className="text-sm text-muted">
          <span className="font-semibold font-figures tabular-nums text-ink">
            {formatCurrency(overdue)}
          </span>{' '}
          overdue of{' '}
          <span className="font-figures tabular-nums">
            {formatCurrency(totalUnpaid)}
          </span>{' '}
          unpaid
        </p>
      </div>

      {totalUnpaid === 0 ? (
        <p className="py-6 text-muted">
          Nothing outstanding. Every invoice has been paid.
        </p>
      ) : (
        <>
          {/* Share of unpaid money in each bucket. Decorative: the
              figures below carry the same information. */}
          <div
            className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-surface-sunken"
            aria-hidden="true"
          >
            {buckets.map((bucket) =>
              bucket.amount > 0 ? (
                <div
                  key={bucket.key}
                  className={bucketStyles[bucket.key].bar}
                  style={{ width: `${(bucket.amount / totalUnpaid) * 100}%` }}
                />
              ) : null,
            )}
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
            {buckets.map((bucket) => (
              <div
                key={bucket.key}
                className="border-l-2 border-line pl-3"
              >
                <dt className="flex items-center gap-2 text-sm text-muted">
                  <span
                    className={clsx(
                      'h-2.5 w-2.5 shrink-0 rounded-full',
                      bucketStyles[bucket.key].bar,
                    )}
                    aria-hidden="true"
                  />
                  {bucketStyles[bucket.key].label}
                </dt>
                <dd className="mt-1 text-2xl font-semibold font-figures tabular-nums text-ink">
                  {formatCurrency(bucket.amount)}
                </dd>
                <dd className="text-sm text-muted">
                  {bucket.invoice_count}{' '}
                  {bucket.invoice_count === 1 ? 'invoice' : 'invoices'}
                </dd>
              </div>
            ))}
          </dl>

          {overdue > 0 ? (
            <Link
              href="/dashboard/invoices?query=overdue"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              View overdue invoices
              <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}
        </>
      )}
    </section>
  );
}
