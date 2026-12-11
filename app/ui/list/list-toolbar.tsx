// The toolbar both list pages share: search and the main action on top,
// filters and sort below. Each page passes its own controls, because the
// filters differ (invoice status vs client balance).
// This is a component and not a layout.tsx because layouts don't re-render
// on navigation and can't read search params.
export default function ListToolbar({
  search,
  action,
  filters,
  sort,
}: {
  search: React.ReactNode;
  action?: React.ReactNode;
  filters?: React.ReactNode;
  sort: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        {search}
        {action}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {filters}
        <div className="sm:ml-auto">{sort}</div>
      </div>
    </div>
  );
}
