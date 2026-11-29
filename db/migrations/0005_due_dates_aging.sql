-- Due dates, overdue status and the aging view (commit 19f28d7).
--
-- "Overdue" is deliberately NOT a column: it depends on today's date, so
-- a stored flag would be wrong by tomorrow. Queries work it out from
-- status and due_date instead.

-- Older invoices get the usual 30-day terms (DEFAULT_PAYMENT_TERMS_DAYS
-- in app/lib/invoice-terms.ts at the time of this migration).
ALTER TABLE invoices ADD COLUMN due_date DATE;
UPDATE invoices SET due_date = date + 30 WHERE due_date IS NULL;
ALTER TABLE invoices ALTER COLUMN due_date SET NOT NULL;

-- Paid invoices are assumed to have been paid on their issue date, which
-- is the best guess available.
ALTER TABLE invoices ADD COLUMN paid_at TIMESTAMPTZ;
UPDATE invoices SET paid_at = date::timestamptz WHERE status = 'paid';

-- The database keeps the two new columns honest: an invoice can't be due
-- before it was issued, and paid_at is set exactly when it's paid.
ALTER TABLE invoices
  ADD CONSTRAINT invoices_due_after_issue_check CHECK (due_date >= date);
ALTER TABLE invoices
  ADD CONSTRAINT invoices_paid_at_matches_status_check
    CHECK ((status = 'paid') = (paid_at IS NOT NULL));

-- The aging card only reads unpaid invoices, so a partial index on just
-- those rows stays small however many paid invoices pile up.
CREATE INDEX invoices_unpaid_due_date_idx
  ON invoices (user_id, due_date)
  WHERE status = 'pending';
