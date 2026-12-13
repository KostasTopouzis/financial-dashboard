/**
 * Minimal SQL migration runner.
 *
 * Migrations are plain SQL files in db/migrations, named NNNN_name.sql and
 * applied in order. Each one runs in its own transaction and is recorded
 * in the schema_migrations table, so it runs exactly once per database.
 * Never edit a migration that has been applied somewhere; add a new one.
 *
 * Used two ways:
 *   - as a library: the /seed route calls migrate() before inserting data
 *   - as a CLI (Node 24 runs this .ts file directly):
 *       pnpm db:migrate                 apply pending migrations
 *       pnpm db:status                  list applied / pending migrations
 *       pnpm db:baseline <version>      mark migrations up to <version> as
 *                                       applied without running them (for a
 *                                       database created before migrations)
 */
import type postgres from 'postgres';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
// The .ts extension is required when Node runs this file directly.
import { createSql } from './client.ts';

type Sql = postgres.Sql;
type Migration = { version: string; file: string };

const MIGRATIONS_DIR = path.join(process.cwd(), 'db', 'migrations');
const FILE_NAME = /^(\d{4})_[a-z0-9_]+\.sql$/;

// Any fixed number works; it just has to be the same for every runner, so
// two deploys migrating at once take turns instead of racing.
const LOCK_KEY = 4_810_237;

async function listMigrations(): Promise<Migration[]> {
  const files = (await readdir(MIGRATIONS_DIR))
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const seen = new Set<string>();
  return files.map((file) => {
    const match = FILE_NAME.exec(file);
    if (!match) {
      throw new Error(`Bad migration file name "${file}" (expected NNNN_name.sql).`);
    }
    const version = match[1];
    if (seen.has(version)) throw new Error(`Duplicate migration version ${version}.`);
    seen.add(version);
    return { version, file };
  });
}

async function ensureHistoryTable(sql: Sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;
}

async function appliedVersions(sql: Sql): Promise<Set<string>> {
  const rows = await sql<{ version: string }[]>`SELECT version FROM schema_migrations`;
  return new Set(rows.map((row) => row.version));
}

/** Applies every pending migration. Returns the files that were applied. */
export async function migrate(sql: Sql, log: (msg: string) => void = () => {}) {
  await ensureHistoryTable(sql);
  const migrations = await listMigrations();
  let applied = await appliedVersions(sql);

  // A database created before migrations existed (by an earlier version of
  // the /seed route) has tables but no history.
  // Running 0001 on it would fail half-way through, so stop and explain.
  if (applied.size === 0) {
    const [{ exists }] = await sql<{ exists: boolean }[]>`
      SELECT to_regclass('public.users') IS NOT NULL AS exists
    `;
    if (exists) {
      throw new Error(
        'This database already has tables but no migration history. ' +
          'Record the migrations it already matches with ' +
          '`pnpm db:baseline <version>` (0006 for a database last seeded ' +
          'by v0.8.0), then run migrations again.',
      );
    }
  }

  const done: string[] = [];
  for (const migration of migrations) {
    if (applied.has(migration.version)) continue;
    const body = await readFile(path.join(MIGRATIONS_DIR, migration.file), 'utf8');

    await sql.begin(async (tx) => {
      // Held until this transaction ends. Re-check after taking it, in
      // case another runner applied this migration while we waited.
      await tx`SELECT pg_advisory_xact_lock(${LOCK_KEY})`;
      const [already] = await tx`
        SELECT 1 FROM schema_migrations WHERE version = ${migration.version}
      `;
      if (already) return;

      await tx.unsafe(body);
      await tx`
        INSERT INTO schema_migrations (version, name)
        VALUES (${migration.version}, ${migration.file})
      `;
      done.push(migration.file);
      log(`applied ${migration.file}`);
    });
  }

  applied = await appliedVersions(sql);
  const known = new Set(migrations.map((m) => m.version));
  for (const version of applied) {
    if (!known.has(version)) {
      log(`warning: version ${version} is recorded in the database but has no file`);
    }
  }
  return done;
}

/**
 * Records migrations up to and including `upTo` as applied, without
 * running them. Only for a database whose schema already matches them.
 */
export async function baseline(sql: Sql, upTo: string, log: (msg: string) => void = () => {}) {
  await ensureHistoryTable(sql);
  const migrations = await listMigrations();
  if (!migrations.some((m) => m.version === upTo)) {
    throw new Error(`No migration with version ${upTo}.`);
  }
  if ((await appliedVersions(sql)).size > 0) {
    throw new Error('This database already has migration history; baseline is only for one without.');
  }

  await sql.begin(async (tx) => {
    for (const migration of migrations.filter((m) => m.version <= upTo)) {
      await tx`
        INSERT INTO schema_migrations (version, name)
        VALUES (${migration.version}, ${migration.file})
      `;
      log(`baselined ${migration.file}`);
    }
  });
}

async function status(sql: Sql, log: (msg: string) => void) {
  await ensureHistoryTable(sql);
  const applied = await appliedVersions(sql);
  for (const migration of await listMigrations()) {
    log(`${applied.has(migration.version) ? 'applied' : 'pending'}  ${migration.file}`);
  }
}

async function main() {
  const [command = 'up', arg] = process.argv.slice(2);
  if (!process.env.POSTGRES_URL) throw new Error('POSTGRES_URL is not set.');
  // One connection is enough for running files in order. Silence the
  // "already exists, skipping" notices from IF NOT EXISTS.
  const sql = createSql({ max: 1, onnotice: () => {} });
  const log = (msg: string) => console.log(msg);
  try {
    if (command === 'up') {
      const done = await migrate(sql, log);
      if (done.length === 0) log('Database is up to date.');
    } else if (command === 'status') {
      await status(sql, log);
    } else if (command === 'baseline' && arg) {
      await baseline(sql, arg, log);
    } else {
      throw new Error('Usage: migrate.ts [up | status | baseline <version>]');
    }
  } finally {
    await sql.end();
  }
}

const runAsCli =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (runAsCli) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
