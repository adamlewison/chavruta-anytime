/**
 * Destructive scripts (reset, seed) call this first. They only ever run
 * against Postgres on this machine, so a production DATABASE_URL left in a
 * shell can't be wiped by a stray `pnpm db:reset`.
 */
export function localDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw Error("DATABASE_URL is not set. Run `pnpm dev:setup` to create .env.local.");
  const { hostname } = new URL(raw);
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname)) {
    throw Error(`Refusing to touch ${hostname}: this script only runs against a local database.`);
  }
  return raw;
}
