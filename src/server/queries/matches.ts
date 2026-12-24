import { auth } from "@/server/auth";
import { db } from "@/db";

import { sql } from "drizzle-orm";
import { users } from "@/db/schema/users";

export type FullStudyMatchResult = {
  id: string;
  name: string | null;
  bio: string | null;
  image: string | null;
  gender: typeof users.$inferSelect["gender"];
  country: string | null;
  languages: string[];
  timezone: string | null;
  availability_utc: string[];
  matched_subject_names: string[];
  matched_subject_hebrew_names: (string | null)[];
  match_score: string;
  connection_status: "request_sent" | "request_received" | "connected" | "not_connected";
};

export async function getFullStudyMatches(
  userId: string,
): Promise<FullStudyMatchResult[]> {
  try {
    const query = sql`SELECT * FROM get_study_profile_matches(${userId})`;
    const result = await db().execute<FullStudyMatchResult>(query);

    return result.rows;
  } catch (error) {
    console.error("Failed to fetch full profile study matches:", error);
    throw new Error("Matchmaking failed temporarily.");
  }
}

export async function getStudyMatchesForCurrentUser(): Promise<
  FullStudyMatchResult[]
> {
  const session = await auth();
  return session?.user?.id ? getFullStudyMatches(session.user.id) : [];
}

export async function listWeeklyMatches() {
  const results = await db().execute<{ id: string; count: number }>(sql`
    SELECT u.id, count(*)::int AS count
    FROM users u CROSS JOIN LATERAL get_study_profile_matches(u.id) m
    WHERE u.onboarded_at IS NOT NULL AND u.profile_visible AND m.connection_status = 'not_connected'
    GROUP BY u.id
  `);
  return results.rows;
}
