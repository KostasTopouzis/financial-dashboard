-- Give each user a personal workspace (commit 16aa7bc).
--
-- Every customer, invoice and revenue row gets an owner. Rows created
-- before workspaces existed are handed to the tutorial's demo account,
-- which was the only user back then, so its dashboard looks the same.
-- On an empty database the UPDATEs simply touch no rows.

-- customers ---------------------------------------------------------------

ALTER TABLE customers
  ADD COLUMN user_id UUID REFERENCES users (id) ON DELETE CASCADE;

UPDATE customers
SET user_id = '410544b2-4001-4271-9855-fec4b6a6442a'
WHERE user_id IS NULL;

ALTER TABLE customers ALTER COLUMN user_id SET NOT NULL;

-- Lets invoices point at "this customer of this user" (see below).
ALTER TABLE customers
  ADD CONSTRAINT customers_id_user_id_key UNIQUE (id, user_id);

CREATE INDEX customers_user_id_idx ON customers (user_id);

-- invoices ----------------------------------------------------------------

-- An old invoice inherits the owner of its customer.
ALTER TABLE invoices ADD COLUMN user_id UUID;

UPDATE invoices
SET user_id = customers.user_id
FROM customers
WHERE invoices.customer_id = customers.id AND invoices.user_id IS NULL;

ALTER TABLE invoices ALTER COLUMN user_id SET NOT NULL;

-- The composite key means an invoice can only reference a customer that
-- belongs to the same user, so the database itself refuses a
-- cross-workspace invoice.
ALTER TABLE invoices
  ADD CONSTRAINT invoices_customer_owner_fkey
    FOREIGN KEY (customer_id, user_id)
    REFERENCES customers (id, user_id)
    ON DELETE CASCADE;

-- Every invoice query filters by user and most sort by date.
CREATE INDEX invoices_user_id_date_idx ON invoices (user_id, date DESC);

-- revenue -----------------------------------------------------------------

-- Each user has their own twelve months, so the key becomes (user_id, month).
ALTER TABLE revenue
  ADD COLUMN user_id UUID REFERENCES users (id) ON DELETE CASCADE;

UPDATE revenue
SET user_id = '410544b2-4001-4271-9855-fec4b6a6442a'
WHERE user_id IS NULL;

ALTER TABLE revenue ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE revenue DROP CONSTRAINT revenue_month_key;
ALTER TABLE revenue ADD PRIMARY KEY (user_id, month);
