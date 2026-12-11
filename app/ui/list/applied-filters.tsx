'use client';

import Link from 'next/link';
import { useListParams } from './use-list-params';
import PendingMarker from './pending-marker';

export type AppliedFilter = { param: string; label: string };

// The result count, one removable chip per active filter, and "Clear filters".
// Search isn't listed: it's visible in its own box, and clearing it from here
// would leave the old text in the (uncontrolled) input.
// The chips are neutral (surface and line colours) on purpose: a green
// "Status: Overdue" chip would look like a Paid badge.
export default function AppliedFilters({
  filters,
  count,
  noun,
}: {
  filters: AppliedFilter[];
  count: number;
  noun: { one: string; many: string };
}) {
  const { hrefWith } = useListParams();
  const clearAll = Object.fromEntries(filters.map((f) => [f.param, null]));

  return (
    <div className="mt-4 flex min-h-7 flex-wrap items-center gap-2 text-sm">
      {/* Announced to screen readers when it changes. */}
      <p aria-live="polite" className="text-muted">
        {count} {count === 1 ? noun.one : noun.many}
      </p>
      {filters.map((f) => (
        <span
          key={f.param}
          className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-surface py-0.5 pl-2.5 pr-1 font-semibold text-ink"
        >
          {f.label}
          <Link
            href={hrefWith({ [f.param]: null })}
            replace
            scroll={false}
            aria-label={`Remove filter ${f.label}`}
            className="grid h-5 w-5 place-items-center rounded-full text-muted hover:bg-surface-sunken hover:text-ink"
          >
            ×
            <PendingMarker />
          </Link>
        </span>
      ))}
      {filters.length > 1 && (
        <Link
          href={hrefWith(clearAll)}
          replace
          scroll={false}
          className="text-muted underline underline-offset-4 hover:text-ink"
        >
          Clear filters
          <PendingMarker />
        </Link>
      )}
    </div>
  );
}
