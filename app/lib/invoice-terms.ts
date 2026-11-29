// Shared by the seed route, Server Actions and the invoice forms, so it
// must stay free of server-only imports.

// "Net 30": the usual number of days a client has to pay.
export const DEFAULT_PAYMENT_TERMS_DAYS = 30;

// Dates are handled as plain "YYYY-MM-DD" strings in UTC, the same way
// createInvoice has always stamped the issue date.
export function todayIso() {
  return new Date().toISOString().split('T')[0];
}

export function addDaysIso(isoDate: string, days: number) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().split('T')[0];
}
