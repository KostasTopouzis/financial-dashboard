import Link from 'next/link';
import clsx from 'clsx';
import { REVENUE_PERIODS, RevenuePeriod } from '@/app/lib/revenue-periods';

// The period is read from the URL by the page on the server, like the
// invoice search. Each option is a plain link to ?period=…, so it needs no
// client JavaScript, works with the back button and can be bookmarked.
export default function RevenuePeriodFilter({
  current,
}: {
  current: RevenuePeriod;
}) {
  return (
    <nav aria-label="Revenue period">
      <ul className="flex rounded border border-line bg-surface-sunken p-0.5 text-sm">
        {(Object.keys(REVENUE_PERIODS) as RevenuePeriod[]).map((period) => {
          const isCurrent = period === current;
          return (
            <li key={period}>
              <Link
                href={{ pathname: '/dashboard', query: { period } }}
                scroll={false}
                aria-current={isCurrent ? 'page' : undefined}
                className={clsx(
                  'block rounded-sm px-3 py-1 transition-colors',
                  isCurrent
                    ? 'bg-surface font-semibold text-ink shadow-sm'
                    : 'text-muted hover:text-ink',
                )}
              >
                {REVENUE_PERIODS[period].label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
