import { sql } from "drizzle-orm";
import { db } from "@/db";
import { seedCommunity } from "@/db/seed/community";
import { seedStudySessions } from "@/db/seed/study-sessions";
import { seedMessaging } from "@/db/seed/messaging";

// Local dev only: reset everything seeded here (but keep `subjects`, which
// isn't seed data — it's reference data the app depends on).
async function clearSeededTables() {
  await db().execute(sql`TRUNCATE TABLE
    notifications,
    messages,
    conversation_members,
    conversations,
    session_occurrence_participants,
    session_occurrences,
    session_participants,
    learning_sessions,
    chabura_members,
    chaburas,
    connections,
    study_profiles,
    accounts,
    auth_sessions,
    users
    RESTART IDENTITY CASCADE`);
}

async function seed() {
  const d = db();

  await clearSeededTables();

  const community = await seedCommunity(d);
  const studySessions = await seedStudySessions(d, community);
  await seedMessaging(d, community, studySessions);

  console.log(
    `Seeded ${Object.keys(community.users).length} users, ${Object.keys(community.chaburas).length} chaburas, ${Object.keys(studySessions.sessions).length} learning sessions.`,
  );
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
