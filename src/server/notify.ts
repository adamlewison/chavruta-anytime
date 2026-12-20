import "server-only";
import { db } from "@/db";
import { notifications, userNotificationSettings as prefs } from "@/db/schema";
import { and, eq } from "drizzle-orm";

type Notice = Pick<
  typeof notifications.$inferInsert,
  "userId" | "type" | "payload"
>;

export async function allowsNotice(userId: string, type: Notice["type"]) {
  const [preference] = await db()
    .select({ enabled: prefs.isEnabled })
    .from(prefs)
    .where(
      and(
        eq(prefs.userId, userId),
        eq(prefs.type, type),
        eq(prefs.channel, "in_app"),
      ),
    );
  return preference?.enabled ?? true;
}

export async function notify(notice: Notice) {
  if (!(await allowsNotice(notice.userId, notice.type))) return false;
  await db().insert(notifications).values(notice);
  return true;
}
