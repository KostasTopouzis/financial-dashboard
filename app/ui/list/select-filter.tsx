'use client';

import { useOptimistic } from 'react';
import { useListParams } from './use-list-params';

// A dropdown that writes one URL param. Used for filters (Issued) and for
// the sort order.
export default function SelectFilter({
  param,
  label,
  options,
  value,
  defaultValue,
}: {
  param: string;
  label: string;
  options: Record<string, { label: string }>;
  value: string;
  defaultValue: string;
}) {
  const { setParams, isPending } = useListParams();
  const [shown, setShown] = useOptimistic(value);

  return (
    <label
      className="flex items-center gap-2 text-sm text-muted"
      data-pending={isPending ? '' : undefined}
    >
      {/* Visible label on wider screens; the select keeps its name on phones. */}
      <span className="hidden sm:inline">{label}</span>
      {/* field-input brings pl-10 (room for the search icon) and w-full. The
          utilities here override them: Tailwind's utilities layer wins over
          the components layer. */}
      <select
        aria-label={label}
        value={shown}
        onChange={(e) => {
          const next = e.target.value;
          setParams({ [param]: next === defaultValue ? null : next }, () => setShown(next));
        }}
        className="field-input h-10 w-auto pl-3 pr-9"
      >
        {Object.entries(options).map(([key, option]) => (
          <option key={key} value={key}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
