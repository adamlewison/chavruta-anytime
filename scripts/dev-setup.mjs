// One command from a fresh clone to a running, seeded app:
//   pnpm dev:setup && pnpm dev
// Safe to re-run: it never overwrites values in an existing .env.local, and it
// only ever resets the local Docker database.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { appendFileSync, copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

const ENV = ".env.local";
const sh = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit" });
const secret = () => randomBytes(32).toString("base64");

try {
  execFileSync("docker", ["info"], { stdio: "ignore" });
} catch {
  console.error("Docker isn't running. Start Docker Desktop (open -a Docker), then re-run pnpm dev:setup.");
  process.exit(1);
}

if (!existsSync(ENV)) {
  copyFileSync(".env.example", ENV);
  const filled = readFileSync(ENV, "utf8")
    .replace(/^NEXTAUTH_SECRET=$/m, `NEXTAUTH_SECRET=${secret()}`)
    .replace(/^CRON_SECRET=$/m, `CRON_SECRET=${secret()}`);
  writeFileSync(ENV, filled);
  console.log(`Created ${ENV} from .env.example.`);
} else {
  // Existing files keep every value. Only add the switch that stops local
  // dev from emailing real people, if it isn't there yet.
  const current = readFileSync(ENV, "utf8");
  if (!/^EMAIL_OUTBOX=/m.test(current)) {
    appendFileSync(ENV, "\n# Save emails locally instead of sending them (see .env.example)\nEMAIL_OUTBOX=.dev-mail\n");
    console.log(`Added EMAIL_OUTBOX to ${ENV}: local emails are now saved to .dev-mail/ instead of sent.`);
  }
}

sh("docker", ["compose", "up", "-d", "--wait"]);
sh("pnpm", ["db:reset"]);

console.log("Ready. Run `pnpm dev`, open http://localhost:3000/sign-in and pick someone to sign in as.");
