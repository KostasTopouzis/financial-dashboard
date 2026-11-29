-- Sign-up page and account creation (commit bc00d49).

-- One account per email address, ignoring letter case. The plain UNIQUE
-- on users.email would let "Amy@x.com" and "amy@x.com" both exist. Login
-- looks users up by lower(email), which this index also speeds up.
CREATE UNIQUE INDEX users_email_lower_key ON users (lower(email));
