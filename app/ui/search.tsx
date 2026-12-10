'use client';

import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useSearchParams } from 'next/navigation';
import { useDebouncedCallback } from 'use-debounce';
import { useListParams } from '@/app/ui/list/use-list-params';

export default function Search({ placeholder }: { placeholder: string }) {
  const searchParams = useSearchParams();
  // Same URL rules as the filters: keeps the other params, drops `page`,
  // and raises data-pending so the list dims while the results load.
  const { setParams, isPending } = useListParams();

  const handleSearch = useDebouncedCallback((term: string) => {
    setParams({ query: term.trim() || null });
  }, 300);

  return (
    <div className="relative flex flex-1 flex-shrink-0" data-pending={isPending ? '' : undefined}>
      <label htmlFor="search" className="sr-only">
        Search
      </label>
      <input
        id="search"
        type="search"
        className="field-input peer h-10"
        placeholder={placeholder}
        onChange={(e) => {
          handleSearch(e.target.value);
        }}
        defaultValue={searchParams.get('query')?.toString()}
      />
      <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted peer-focus:text-ink"
        aria-hidden="true" />
    </div>
  );
}
