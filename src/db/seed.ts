import { sql } from "drizzle-orm";
import { db } from "@/db";
import { localDatabaseUrl } from "@/db/local-database";
import { syncSubjects } from "@/db/reference/subjects";
import { seedCommunity } from "@/db/seed/community";
import { seedStudySessions } from "@/db/seed/study-sessions";
import { seedMessaging } from "@/db/seed/messaging";
import { PEOPLE, emailOf } from "@/db/seed/people";

// Replaces everything except reference data with the demo community in
// src/db/seed/. Times are relative to now, so reseed whenever "now" has
// drifted (e.g. the session that was starting in 5 minutes has ended).
async function seed() {
  localDatabaseUrl();
  const d = db();
  const tables = await d.execute<{ name: string }>(sql`
    SELECT quote_ident(tablename) AS name FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> 'subjects'`);
  const names = tables.rows.map((t) => t.name).join(", ");
  if (names) await d.execute(sql.raw(`TRUNCATE ${names} RESTART IDENTITY CASCADE`));

  await syncSubjects(d);
  await seedCommunity(d);
  await seedStudySessions(d);
  await seedMessaging(d);

  console.log(`\nSeeded ${PEOPLE.length} people. Sign in as any of them from /sign-in under \`pnpm dev\`:\n`);
  for (const p of PEOPLE) console.log(`  ${p.name.padEnd(14)} ${emailOf(p.key).padEnd(20)} ${p.scenario}`);
  console.log("");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
