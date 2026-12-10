'use client';

import Link from 'next/link';
import clsx from 'clsx';
import { splitSort } from '@/app/lib/list-params';
import { useListParams } from './use-list-params';
import PendingMarker from './pending-marker';

// A <th> that sorts by its column. It writes the same `sort` param as the
// sort dropdown, so it only offers sorts that exist in the page's table:
// the first click picks the column's first listed sort, a second click
// flips the direction if that sort exists too.
export default function SortableHeader({
  label,
  column,
  sort,
  sorts,
  defaultSort,
  className,
}: {
  label: string;
  column: string; // 'amount'
  sort: string; // current, e.g. 'amount-desc'
  sorts: string[]; // Object.keys(INVOICE_SORTS)
  defaultSort: string;
  className?: string;
}) {
  const { hrefWith } = useListParams();
  const [field, dir] = splitSort(sort);
  const own = sorts.filter((key) => splitSort(key)[0] === column);

  if (own.length === 0) {
    return (
      <th scope="col" className={clsx('eyebrow', className)}>
        {label}
      </th>
    );
  }

  const active = field === column;
  const flipped = `${column}-${dir === 'asc' ? 'desc' : 'asc'}`;
  const next = active && own.includes(flipped) ? flipped : own[0];

  return (
    <th
      scope="col"
      className={clsx('eyebrow', className)}
      aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      <Link
        href={hrefWith({ sort: next === defaultSort ? null : next })}
        replace
        scroll={false}
        className={clsx('inline-flex items-center gap-1.5 hover:text-ink', active && 'text-ink')}
      >
        {label}
        <span aria-hidden="true" className={clsx('text-[0.9em]', !active && 'opacity-0')}>
          {dir === 'asc' && active ? '↑' : '↓'}
        </span>
        <PendingMarker />
      </Link>
    </th>
  );
}
