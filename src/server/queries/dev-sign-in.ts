import "server-only";
import { asc, like, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

export type DevSignInPerson = { email: string; name: string | null; bio: string | null; onboarded: boolean };

/** The seeded @example.com accounts, for the dev-only sign-in picker. */
export async function listDevSignInPeople(): Promise<DevSignInPerson[]> {
  return db()
    .select({
      email: users.email,
      name: users.name,
      bio: users.bio,
      onboarded: sql<boolean>`${users.onboardedAt} IS NOT NULL`,
    })
    .from(users)
    .where(like(users.email, "%@example.com"))
    .orderBy(sql`${users.name} IS NULL`, asc(users.name), asc(users.email));
}
