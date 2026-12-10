'use client';

import clsx from 'clsx';
import { useOptimistic } from 'react';
import { useListParams } from './use-list-params';

// The look of RevenuePeriodFilter, plus instant feedback.
// `param` is a string and not an onChange callback because the page is a
// server component, and functions can't be passed from server to client
// components. So this component writes the URL, and the page only says which
// param to write.
export default function SegmentedFilter({
  param,
  label,
  options,
  value,
  defaultValue,
}: {
  param: string;
  label: string;
  options: Record<string, { label: string }>;
  value: string; // from the URL, parsed on the server
  defaultValue: string;
}) {
  const { setParams, isPending } = useListParams();
  // Shows the clicked option at once, then falls back to `value` when the
  // navigation finishes, so it can't drift from the URL.
  const [shown, setShown] = useOptimistic(value);

  return (
    <div
      role="group"
      aria-label={label}
      data-pending={isPending ? '' : undefined}
      className="flex max-w-full overflow-x-auto rounded border border-line bg-surface-sunken p-0.5 text-sm"
    >
      {Object.entries(options).map(([key, option]) => {
        const selected = key === shown;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            onClick={() =>
              setParams({ [param]: key === defaultValue ? null : key }, () => setShown(key))
            }
            className={clsx(
              'whitespace-nowrap rounded-sm px-3 py-1 transition-colors',
              selected ? 'bg-surface font-semibold text-ink shadow-sm' : 'text-muted hover:text-ink',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
