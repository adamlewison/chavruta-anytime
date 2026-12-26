import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { Resend } from "resend";

// Lazy on purpose, mirroring src/db/index.ts's db(). Constructing the Resend
// client at module scope makes RESEND_API_KEY a build-time dependency for
// every transitive importer — this previously broke the build when routing
// an avatar upload through actions/profile.ts pulled in this module and
// failed with "Missing API key" during page-data collection, invisible to
// tsc and caught only by `pnpm build`.
let _resend: Resend | null = null;

function resend(): Resend {
  if (!_resend) {
    _resend = new Resend(process.env.RESEND_API_KEY);
  }
  return _resend;
}

const RESEND_FROM = process.env.RESEND_FROM ?? "hello@chavrutaanytime.com";

type Email = { to: string; subject: string; text: string; html?: string };

/**
 * Sends through Resend, unless EMAIL_OUTBOX names a folder: then the email is
 * saved there as <recipient>.txt (latest one wins) and printed to the server
 * log. Local dev and the browser tests use the outbox so they never email
 * anyone and can read sign-in codes back.
 */
export async function sendEmail(email: Email): Promise<{ ok: boolean }> {
  const outbox = process.env.EMAIL_OUTBOX;
  if (outbox) {
    const dir = resolve(outbox);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, `${email.to}.txt`), `To: ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n`);
    console.info(`\n[email outbox] To: ${email.to}\nSubject: ${email.subject}\n${email.text}\n`);
    return { ok: true };
  }
  const delivery = await resend().emails.send({ from: RESEND_FROM, ...email });
  return { ok: !delivery.error };
}
