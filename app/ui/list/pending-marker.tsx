'use client';

import { useLinkStatus } from 'next/link';

// Render inside a <Link>. While that link's navigation is running, it adds
// an empty [data-pending] element, which the page uses to dim the list
// (group-has-[[data-pending]]), the same signal the dropdowns give.
export default function PendingMarker() {
  const { pending } = useLinkStatus();
  return pending ? <span data-pending="" hidden /> : null;
}
