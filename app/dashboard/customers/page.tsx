import { Metadata } from 'next';
import { Suspense } from 'react';
import PageHeader from '@/app/ui/page-header';
import Search from '@/app/ui/search';
import CustomersTable from '@/app/ui/customers/table';
import { CreateCustomer } from '@/app/ui/customers/buttons';
import { CustomersTableSkeleton } from '@/app/ui/skeletons';
import type { SearchParams } from '@/app/lib/list-params';
import { parseCustomerListParams } from '@/app/lib/customer-list';

export const metadata: Metadata = {
  title: 'Clients',
};

export default async function Page(props: {
  searchParams: Promise<SearchParams>;
}) {
  const params = parseCustomerListParams(await props.searchParams);

  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Directory"
        title="Clients"
        description="Everyone you invoice, with their paid and outstanding balances."
      />
      <div className="flex items-center justify-between gap-3">
        <Search placeholder="Search clients…" />
        <CreateCustomer />
      </div>
      {/* The key restarts the Suspense fallback whenever any param changes. */}
      <Suspense key={JSON.stringify(params)} fallback={<CustomersTableSkeleton />}>
        <CustomersTable params={params} />
      </Suspense>
    </div>
  );
}
