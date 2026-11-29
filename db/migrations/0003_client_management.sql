-- Client management and a page for each client (commit f38304d).

-- A photo is optional (the UI shows initials), and uploaded photos live
-- at long Supabase Storage URLs, so the column becomes nullable TEXT.
ALTER TABLE customers ALTER COLUMN image_url TYPE TEXT;
ALTER TABLE customers ALTER COLUMN image_url DROP NOT NULL;

-- One client per email address inside a workspace, ignoring letter case.
-- Two different users may still both have a client with the same email.
CREATE UNIQUE INDEX customers_user_id_email_key
  ON customers (user_id, lower(email));

-- Deleting a customer used to cascade and silently delete their invoices.
-- Now it is refused while they still have invoices (NO ACTION). Deleting
-- a whole user still removes everything through a direct link to users;
-- NO ACTION is only checked at the end of the statement, after the
-- cascades have already removed the invoices. Add that link first.
ALTER TABLE invoices
  ADD CONSTRAINT invoices_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;

ALTER TABLE invoices DROP CONSTRAINT invoices_customer_owner_fkey;
ALTER TABLE invoices
  ADD CONSTRAINT invoices_customer_owner_fkey
    FOREIGN KEY (customer_id, user_id)
    REFERENCES customers (id, user_id);

-- Used by the customer page's invoice history.
CREATE INDEX invoices_customer_id_idx ON invoices (customer_id, date DESC);
