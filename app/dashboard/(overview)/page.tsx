import RevenueChart from '@/app/ui/dashboard/revenue-chart';
import LatestInvoices from '@/app/ui/dashboard/latest-invoices';
import { Suspense } from 'react';
import CardWrapper from '@/app/ui/dashboard/cards';
import AgingCard from '@/app/ui/dashboard/aging-card';
import {
    RevenueChartSkeleton,
    LatestInvoicesSkeleton,
    CardsSkeleton,
    AgingCardSkeleton,
} from '@/app/ui/skeletons';
import PageHeader from '@/app/ui/page-header';
import { Metadata } from 'next';
import { parseRevenuePeriod } from '@/app/lib/revenue-periods';

export const metadata: Metadata = {
    title: 'Overview',
};

export default async function Page(props: {
    searchParams?: Promise<{
        period?: string;
    }>;
}) {
    // The URL is the source of truth for the revenue period, like the
    // invoice search. Anything unknown falls back to the default.
    const searchParams = await props.searchParams;
    const period = parseRevenuePeriod(searchParams?.period);

    return (
        <main>
            <PageHeader
                eyebrow="Overview"
                title="Statement of accounts"
                description="What has been collected, what is still outstanding and how late it is, and who you have billed most recently."
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Suspense fallback={<CardsSkeleton />}>
                  <CardWrapper />
                </Suspense>
            </div>
            <Suspense fallback={<AgingCardSkeleton />}>
                <AgingCard />
            </Suspense>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-4 lg:grid-cols-8">
                {/* The key shows the skeleton again while a new period loads. */}
                <Suspense key={period} fallback={<RevenueChartSkeleton />}>
                  <RevenueChart period={period} />
                </Suspense>
                <Suspense fallback={<LatestInvoicesSkeleton />}>
                  <LatestInvoices />
                </Suspense>
            </div>
        </main>
    );
}
