/**
 * The one place that opens a Postgres connection, so every caller agrees on
 * how to connect.
 *
 * Remote databases (Supabase) only accept encrypted connections, so TLS is
 * required for them. A Postgres running on this machine usually has SSL
 * turned off, and the traffic never leaves the machine, so TLS is skipped
 * for localhost. Without that, the app couldn't connect to a local database.
 */
import postgres from 'postgres';

type Options = Omit<postgres.Options<Record<string, postgres.PostgresType>>, 'ssl'>;

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function isLocal(url: string) {
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname);
  } catch {
    // Unparseable here: assume remote, so encryption stays on.
    return false;
  }
}

export function createSql(options: Options = {}, url = process.env.POSTGRES_URL) {
  // Without a URL, still return a client: importing this module must not
  // fail (for example during `next build`). The error comes on the first
  // query instead.
  if (!url) return postgres({ ...options, ssl: 'require' });
  return postgres(url, { ...options, ssl: isLocal(url) ? false : 'require' });
}
