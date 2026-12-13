import { RevenuePoint } from './definitions';

export const formatCurrency = (amount: number) => {
  return (amount / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });
};

export const formatDateToLocal = (
  dateStr: string,
  locale: string = 'en-US',
) => {
  const date = new Date(dateStr);
  const options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  };
  const formatter = new Intl.DateTimeFormat(locale, options);
  return formatter.format(date);
};

const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

// Y-axis labels for the revenue chart. Amounts are in cents. The step is
// a "round" number (1, 2 or 5 times a power of ten, in dollars) chosen so
// the axis has about four steps, whether the busiest slice holds $40 or
// $40,000. topLabel is in cents, so bar heights can be scaled against it.
export const generateYAxis = (points: RevenuePoint[]) => {
  const highestDollars = Math.max(0, ...points.map((p) => p.amount)) / 100;
  const roughStep = Math.max(highestDollars / 4, 1);
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const step =
    [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= roughStep) ??
    10 * magnitude;
  const topDollars = Math.max(step, Math.ceil(highestDollars / step) * step);

  const yAxisLabels = [];
  for (let dollars = topDollars; dollars >= 0; dollars -= step) {
    yAxisLabels.push(compactCurrency.format(dollars));
  }

  return { yAxisLabels, topLabel: topDollars * 100 };
};

// Page numbers for the invoice list's pagination (app/ui/invoices/
// pagination.tsx), with '...' marking skipped ranges. Never more than seven
// entries: the first and last pages stay reachable, and in the middle the
// current page is shown with its neighbours.
export const generatePagination = (currentPage: number, totalPages: number) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, '...', totalPages - 1, totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [1, 2, '...', totalPages - 2, totalPages - 1, totalPages];
  }

  return [
    1,
    '...',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    '...',
    totalPages,
  ];
};
