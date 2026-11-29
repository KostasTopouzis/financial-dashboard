-- Revenue calculated from paid invoices (commit 8c653c2).
--
-- The revenue table held twelve typed-in monthly figures that nothing
-- kept up to date, so the chart disagreed with the invoices. Revenue is
-- now summed from paid invoices on every read (fetchRevenue in data.ts).
DROP TABLE revenue;

-- The chart sums paid invoices in a date range. A partial index on just
-- the paid rows, ordered by payment date, serves that range directly.
CREATE INDEX invoices_paid_at_idx
  ON invoices (user_id, paid_at)
  WHERE status = 'paid';
