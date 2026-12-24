import { createHash } from "node:crypto";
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

export async function notify(notice: Notice, event?: string) {
  if (!(await allowsNotice(notice.userId, notice.type))) return false;
  const id = event ? noticeId(notice.userId, notice.type, event) : undefined;
  const inserted = await db().insert(notifications).values({ ...notice, id })
    .onConflictDoNothing().returning({ id: notifications.id });
  return inserted.length > 0;
}

// Scheduled retries share a deterministic UUID per recipient and event.
function noticeId(user: string, type: string, event: string) {
  const hex = createHash("sha256").update([user, type, event].join("/")).digest("hex");
  return [hex.slice(0,8), hex.slice(8,12), "8"+hex.slice(13,16), "a"+hex.slice(17,20), hex.slice(20,32)].join("-");
}
