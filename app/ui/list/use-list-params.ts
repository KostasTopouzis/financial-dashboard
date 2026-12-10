'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

// null (or '') removes the param. Callers pass null for a default value, so
// a page with no filters has the plain URL.
export type ParamUpdates = Record<string, string | null>;

// Every change:
//  - keeps the params it wasn't asked to change (search text, other filters),
//  - drops `page`, because page 4 of the old results means nothing now,
//  - uses replace(), like Search, so Back leaves the page instead of undoing
//    one filter at a time,
//  - runs in a transition, so isPending stays true until the new list has
//    rendered. Controls put it on data-pending to dim the list.
export function useListParams() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function hrefWith(updates: ParamUpdates) {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete('page');
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  // `optimistic` runs inside the transition. Controls use it to call their
  // useOptimistic setter, which React only allows inside a transition.
  function setParams(updates: ParamUpdates, optimistic?: () => void) {
    startTransition(() => {
      optimistic?.();
      router.replace(hrefWith(updates), { scroll: false });
    });
  }

  return { hrefWith, setParams, isPending };
}
