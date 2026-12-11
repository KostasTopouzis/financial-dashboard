import { Metadata } from 'next';
import { Suspense } from 'react';
import PageHeader from '@/app/ui/page-header';
import Search from '@/app/ui/search';
import CustomersTable from '@/app/ui/customers/table';
import { CreateCustomer } from '@/app/ui/customers/buttons';
import { CustomersTableSkeleton } from '@/app/ui/skeletons';
import ListToolbar from '@/app/ui/list/list-toolbar';
import SegmentedFilter from '@/app/ui/list/segmented-filter';
import SelectFilter from '@/app/ui/list/select-filter';
import AppliedFilters, { type AppliedFilter } from '@/app/ui/list/applied-filters';
import { fetchFilteredCustomers } from '@/app/lib/data';
import type { SearchParams } from '@/app/lib/list-params';
import {
  CUSTOMER_BALANCE_FILTERS,
  CUSTOMER_LIST_DEFAULTS,
  CUSTOMER_SORTS,
  parseCustomerListParams,
  type CustomerListParams,
} from '@/app/lib/customer-list';

export const metadata: Metadata = {
  title: 'Clients',
};

export default async function Page(props: {
  searchParams: Promise<SearchParams>;
}) {
  const params = parseCustomerListParams(await props.searchParams);

  const applied: AppliedFilter[] =
    params.balance === CUSTOMER_LIST_DEFAULTS.balance
      ? []
      : [
          {
            param: 'balance',
            label: `Balance: ${CUSTOMER_BALANCE_FILTERS[params.balance].label}`,
          },
        ];

  return (
    // `group`: any control below with [data-pending] dims the list.
    <div className="group w-full">
      <PageHeader
        eyebrow="Directory"
        title="Clients"
        description="Everyone you invoice, with their paid and outstanding balances."
      />
      <ListToolbar
        search={<Search placeholder="Search clients…" />}
        action={<CreateCustomer />}
        filters={
          <SegmentedFilter
            param="balance"
            label="Balance"
            options={CUSTOMER_BALANCE_FILTERS}
            value={params.balance}
            defaultValue={CUSTOMER_LIST_DEFAULTS.balance}
          />
        }
        sort={
          <SelectFilter
            param="sort"
            label="Sort"
            options={CUSTOMER_SORTS}
            value={params.sort}
            defaultValue={CUSTOMER_LIST_DEFAULTS.sort}
          />
        }
      />
      {/* No key: a param change is a transition, so the old results stay on
          screen (dimmed) until the new ones are ready. The fallback only shows
          on the first visit; its spacer stands in for the count row. */}
      <Suspense
        fallback={
          <>
            <div className="mt-4 min-h-7" />
            <CustomersTableSkeleton />
          </>
        }
      >
        <CustomersResults params={params} applied={applied} />
      </Suspense>
    </div>
  );
}

// Fetches the clients once and renders both the count and the table, so the
// toolbar above can show before the query finishes. (A loading.tsx here would
// also cover /customers/[id], /create and /edit.)
async function CustomersResults({
  params,
  applied,
}: {
  params: CustomerListParams;
  applied: AppliedFilter[];
}) {
  const customers = await fetchFilteredCustomers(params);

  return (
    <>
      <AppliedFilters
        filters={applied}
        count={customers.length}
        noun={{ one: 'client', many: 'clients' }}
      />
      <div className="transition-opacity group-has-[[data-pending]]:opacity-60">
        <CustomersTable
          customers={customers}
          params={params}
          hasFilters={applied.length > 0}
        />
      </div>
    </>
  );
}
