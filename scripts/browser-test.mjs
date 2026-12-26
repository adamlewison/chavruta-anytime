import { randomUUID } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";

const url = new URL(
  process.env.TEST_DATABASE_URL ??
    "postgres://postgres:postgres@127.0.0.1:5432/postgres",
);
if (!["127.0.0.1", "localhost"].includes(url.hostname) || url.search) {
  throw Error("Browser tests need a local Postgres server");
}
const admin = new pg.Client({ connectionString: url.href });
await admin.connect();
const database = "browser_" + randomUUID().replaceAll("-", "");
const inbox = mkdtempSync(join(tmpdir(), "chavruta-mail-"));
// The call test needs a real media server: the LiveKit from docker-compose.yml.
const livekit = await fetch("http://127.0.0.1:7880").then(res => res.ok, () => false);
if (!livekit && process.env.CI) throw Error("CI requires the Docker LiveKit service");
if (!livekit) console.warn("LiveKit isn't running (pnpm db:up), so the call test will be skipped.");
const port = 3198;
const origin = "http://127.0.0.1:" + port;
url.pathname = "/" + database;
const env = {
  ...process.env,
  DATABASE_URL: url.href,
  EMAIL_OUTBOX: inbox,
  AUTH_SECRET: randomUUID(),
  NEXTAUTH_URL: origin,
  AUTH_URL: origin,
  AUTH_TRUST_HOST: "true",
  CRON_SECRET: randomUUID(),
  LIVEKIT_URL: "ws://127.0.0.1:7880",
  LIVEKIT_API_KEY: "devkey",
  LIVEKIT_API_SECRET: "secret",
  TEST_LIVEKIT: livekit ? "1" : "",
  SENTRY_DSN: "",
  BLOB_READ_WRITE_TOKEN: "",
  GOOGLE_CLIENT_SECRET: "",
};
const run = (...args) =>
  execFileSync("pnpm", ["exec", ...args], { env, stdio: "inherit" });
let server;
try {
  await admin.query("create database " + database);
  run("drizzle-kit", "push");
  run("tsx", "src/db/apply-functions.ts");
  run("tsx", "src/db/seed.ts");
  // Give the seeded group a joinable session only in this disposable database.
  const fixture = new pg.Client({ connectionString: url.href });
  await fixture.connect();
  try {
    const group = await fixture.query(`
      UPDATE session_occurrences SET starts_at = now() + interval '3 minutes',
        ends_at = now() + interval '63 minutes'
      WHERE id = (
        SELECT o.id FROM session_occurrences o JOIN learning_sessions s ON o.session_id = s.id
        WHERE s.title = 'Pirkei Avot Group Learning' AND o.status = 'scheduled'
        ORDER BY o.starts_at LIMIT 1
      ) RETURNING id`);
    env.TEST_GROUP_OCCURRENCE = group.rows[0].id;
  } finally {
    await fixture.end();
  }
  server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-p",
      String(port),
      "-H",
      "127.0.0.1",
    ],
    { env, stdio: "inherit" },
  );
  for (let i = 0; i < 80; i++) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    if (server.exitCode !== null) throw Error("Test server exited");
    if ((await fetch(origin).catch(() => null))?.ok) break;
    if (i === 79) throw Error("Test server did not start");
  }
  run("playwright", "test", "--config=playwright.config.ts", ...process.argv.slice(2));
} finally {
  if (server && server.exitCode === null && !server.signalCode) {
    server.kill();
    await once(server, "exit");
  }
  await admin.query("drop database if exists " + database + " with (force)");
  await admin.end();
  rmSync(inbox, { recursive: true });
}
