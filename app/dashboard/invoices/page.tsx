import Pagination from '@/app/ui/invoices/pagination';
import Search from '@/app/ui/search';
import Table from '@/app/ui/invoices/table';
import { CreateInvoice } from '@/app/ui/invoices/buttons';
import { InvoicesTableSkeleton } from '@/app/ui/skeletons';
import PageHeader from '@/app/ui/page-header';
import ListToolbar from '@/app/ui/list/list-toolbar';
import SegmentedFilter from '@/app/ui/list/segmented-filter';
import SelectFilter from '@/app/ui/list/select-filter';
import AppliedFilters, { type AppliedFilter } from '@/app/ui/list/applied-filters';
import { Suspense } from 'react';
import { fetchInvoicesPages } from '@/app/lib/data';
import type { SearchParams } from '@/app/lib/list-params';
import {
    INVOICE_ISSUED_FILTERS,
    INVOICE_LIST_DEFAULTS,
    INVOICE_SORTS,
    INVOICE_STATUS_FILTERS,
    parseInvoiceListParams,
} from '@/app/lib/invoice-list';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Invoices',
};

export default async function Page(props: {
    searchParams: Promise<SearchParams>;
}) {
    const params = parseInvoiceListParams(await props.searchParams);
    const { totalPages, totalCount } = await fetchInvoicesPages(params);

    const applied: AppliedFilter[] = [];
    if (params.status !== INVOICE_LIST_DEFAULTS.status) {
        applied.push({
            param: 'status',
            label: `Status: ${INVOICE_STATUS_FILTERS[params.status].label}`,
        });
    }
    if (params.issued !== INVOICE_LIST_DEFAULTS.issued) {
        applied.push({
            param: 'issued',
            label: `Issued: ${INVOICE_ISSUED_FILTERS[params.issued].label}`,
        });
    }

    return (
        // `group`: any control below with [data-pending] dims the list.
        <div className="group w-full">
            <PageHeader
                eyebrow="Ledger"
                title="Invoices"
                description="Every invoice you have issued."
            />
            <ListToolbar
                search={<Search placeholder="Search invoices…" />}
                action={<CreateInvoice />}
                filters={
                    <>
                        <SegmentedFilter
                            param="status"
                            label="Status"
                            options={INVOICE_STATUS_FILTERS}
                            value={params.status}
                            defaultValue={INVOICE_LIST_DEFAULTS.status}
                        />
                        <SelectFilter
                            param="issued"
                            label="Issued"
                            options={INVOICE_ISSUED_FILTERS}
                            value={params.issued}
                            defaultValue={INVOICE_LIST_DEFAULTS.issued}
                        />
                    </>
                }
                sort={
                    <SelectFilter
                        param="sort"
                        label="Sort"
                        options={INVOICE_SORTS}
                        value={params.sort}
                        defaultValue={INVOICE_LIST_DEFAULTS.sort}
                    />
                }
            />
            <AppliedFilters
                filters={applied}
                count={totalCount}
                noun={{ one: 'invoice', many: 'invoices' }}
            />
            <div className="transition-opacity group-has-[[data-pending]]:opacity-60">
                {/* No key: a param change is a transition, so the old table stays
                    on screen (dimmed) until the new one is ready, instead of
                    flashing the skeleton. */}
                <Suspense fallback={<InvoicesTableSkeleton />}>
                    <Table params={params} hasFilters={applied.length > 0} />
                </Suspense>
            </div>
            <div className="mt-6 flex w-full justify-center">
                <Pagination totalPages={totalPages} />
            </div>
        </div>
    );
}
