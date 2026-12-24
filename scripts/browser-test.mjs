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
const port = 3198;
const origin = "http://127.0.0.1:" + port;
url.pathname = "/" + database;
const env = {
  ...process.env,
  DATABASE_URL: url.href,
  DIRECT_URL: url.href,
  TEST_INBOX: inbox,
  AUTH_SECRET: randomUUID(),
  NEXTAUTH_URL: origin,
  AUTH_URL: origin,
  AUTH_TRUST_HOST: "true",
  RESEND_API_KEY: "re_local",
  CRON_SECRET: randomUUID(),
  LIVEKIT_API_SECRET: process.env.TEST_LIVEKIT_SECRET || randomUUID(),
  LIVEKIT_URL:
    process.env.TEST_LIVEKIT_PORT === "17880"
      ? "ws://127.0.0.1:17880"
      : "ws://127.0.0.1:7880",
  SENTRY_DSN: "",
  LIVEKIT_API_KEY: "devkey",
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
  const fixture = new pg.Client({ connectionString: url.href });
  await fixture.connect();
  try {
    await fixture.query(`update session_occurrences o set starts_at=now()+interval '5 minutes',
      ends_at=now()+interval '65 minutes' from learning_sessions s
      where o.session_id=s.id and s.title='Gemara Berachot with Rivka' and o.starts_at>now()`);
  } finally {
    await fixture.end();
  }
  server = spawn(
    process.execPath,
    [
      "--import",
      "./scripts/test-mail.mjs",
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
  run("playwright", "test", "--config=playwright.config.ts");
} finally {
  if (server && server.exitCode === null && !server.signalCode) {
    server.kill();
    await once(server, "exit");
  }
  await admin.query("drop database if exists " + database + " with (force)");
  await admin.end();
  rmSync(inbox, { recursive: true });
}
