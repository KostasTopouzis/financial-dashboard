import Pagination from '@/app/ui/invoices/pagination';
import Search from '@/app/ui/search';
import Table from '@/app/ui/invoices/table';
import { CreateInvoice } from '@/app/ui/invoices/buttons';
import { InvoicesTableSkeleton } from '@/app/ui/skeletons';
import PageHeader from '@/app/ui/page-header';
import { Suspense } from 'react';
import { fetchInvoicesPages } from '@/app/lib/data';
import type { SearchParams } from '@/app/lib/list-params';
import { parseInvoiceListParams } from '@/app/lib/invoice-list';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Invoices',
};

export default async function Page(props: {
    searchParams: Promise<SearchParams>;
}) {
    const params = parseInvoiceListParams(await props.searchParams);
    const { totalPages } = await fetchInvoicesPages(params);

    return (
        <div className="w-full">
            <PageHeader
                eyebrow="Ledger"
                title="Invoices"
                description="Every invoice you have issued, newest first."
            />
            <div className="flex items-center justify-between gap-3">
                <Search placeholder="Search invoices…" />
                <CreateInvoice />
            </div>
            {/* The key covers every param, so any change shows the skeleton. */}
            <Suspense key={JSON.stringify(params)} fallback={<InvoicesTableSkeleton />}>
                <Table params={params} />
            </Suspense>
            <div className="mt-6 flex w-full justify-center">
                <Pagination totalPages={totalPages} />
            </div>
        </div>
    );
}
