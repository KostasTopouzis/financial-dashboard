import bcrypt from 'bcrypt';
import type postgres from 'postgres';
import { invoices, customers, users } from '../lib/placeholder-data';
import { ensureCustomerImageBucket } from '../lib/customer-images';
import { createSql } from '@/db/client';
import { migrate } from '@/db/migrate';

const sql = createSql();

type Tx = postgres.TransactionSql;

// The schema lives in db/migrations. This route brings the database up to
// date with them and then adds the demo data. Every insert skips rows that
// already exist, so visiting it again is safe.

async function seedUsers(tx: Tx) {
  for (const user of users) {
    const hashedPassword = await bcrypt.hash(user.password, 10);
    await tx`
      INSERT INTO users (id, name, email, password)
      VALUES (${user.id}, ${user.name}, ${user.email}, ${hashedPassword})
      ON CONFLICT (id) DO NOTHING;
    `;
  }
}

async function seedCustomers(tx: Tx) {
  for (const customer of customers) {
    await tx`
      INSERT INTO customers (id, user_id, name, email, image_url)
      VALUES (${customer.id}, ${customer.user_id}, ${customer.name}, ${customer.email}, ${customer.image_url})
      ON CONFLICT (id) DO NOTHING;
    `;
  }
}

async function seedInvoices(tx: Tx) {
  // Invoices have no fixed ids in the demo data, so ON CONFLICT cannot
  // stop duplicates. Instead, only seed a workspace that has no invoices.
  for (const user of users) {
    const [{ count }] = await tx`
      SELECT COUNT(*) FROM invoices WHERE user_id = ${user.id}
    `;
    if (Number(count) > 0) continue;

    for (const invoice of invoices.filter((i) => i.user_id === user.id)) {
      await tx`
        INSERT INTO invoices (customer_id, user_id, amount, status, date, due_date, paid_at)
        VALUES (
          ${invoice.customer_id}, ${invoice.user_id}, ${invoice.amount},
          ${invoice.status}, ${invoice.date}, ${invoice.due_date},
          ${invoice.paid_at}::timestamptz
        )
      `;
    }
  }
}

export async function GET() {
  try {
    // Each migration runs in its own transaction (see db/migrate.ts).
    await migrate(sql);

    // One transaction for the demo data: if any step fails, nothing is
    // added. The steps run in order because each table references the one
    // before it.
    await sql.begin(async (tx) => {
      await seedUsers(tx);
      await seedCustomers(tx);
      await seedInvoices(tx);
    });

    // Storage is a separate service, so it can't join the SQL transaction.
    await ensureCustomerImageBucket();

    return Response.json({ message: 'Database seeded successfully' });
  } catch (error) {
    console.error('Seed error:', error);
    return Response.json({ error: String(error) }, { status: 500 });
  }
}
