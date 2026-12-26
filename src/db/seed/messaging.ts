import type { DB } from "@/db";
import { conversations, conversationMembers, messages, notifications } from "@/db/schema";
import { CHABURAS, CONNECTIONS, chaburaId, userId } from "./community";
import { PEOPLE } from "./people";
import { sessionId } from "./study-sessions";
import { seedId } from "./util";

const dmId = (a: string, b: string) => seedId(`dm:${[a, b].sort().join(":")}`);
const groupId = (slug: string) => seedId("group-chat:" + slug);
const nameOf = (key: string) => PEOPLE.find((p) => p.key === key)!.name;
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60000);

// [sender, body, minutes ago]. A conversation's members have read everything
// up to their own last message; anything newer shows as unread.
const THREADS: { id: string; lines: [string, string, number][] }[] = [
  { id: dmId("sarah", "rivka"), lines: [
    ["sarah", "Are we still on for this week?", 3 * 1440],
    ["rivka", "Yes! I'll have Tosafos on 9a ready.", 3 * 1440 - 20],
    ["sarah", "Perfect. Let's start where we stopped.", 2 * 1440],
    ["rivka", "Running two minutes late, sorry. Start without me if you like.", 12],
  ] },
  { id: dmId("avi", "daniel"), lines: [
    ["avi", "Still good for Tuesday at 8?", 2 * 1440],
    ["daniel", "Yep. We're on Eruvin this week, right?", 2 * 1440 - 5],
    ["avi", "Yup, daf 45.", 2 * 1440 - 4],
  ] },
  { id: dmId("eli", "yosef"), lines: [
    ["yosef", "I need to pause for a few weeks, work is crazy.", 15 * 1440],
    ["eli", "No problem, let me know when you're back. בהצלחה!", 15 * 1440 - 30],
  ] },
  { id: dmId("miriam", "sarah"), lines: [
    ["miriam", "So glad we connected! Want to find a time for Halacha?", 2 * 1440],
  ] },
  { id: groupId("tuesday-night-avot"), lines: [
    ["moshe", "Great session last week everyone, thanks for coming!", 6 * 1440],
    ["leah", "Really enjoyed the discussion on chapter 2.", 6 * 1440 - 10],
    ["moshe", "Next one is Tuesday, same time. Chapter 3.", 1440],
  ] },
  { id: groupId("daf-yomi-crew"), lines: [
    ["avi", "Sunday review is on. Bring your questions from the week.", 3 * 1440],
    ["ezra", "I'll be there.", 3 * 1440 - 60],
  ] },
  { id: groupId("shabbos-halacha-circle"), lines: [
    ["sarah", "Welcome Miriam! We start with the 39 melachos.", 10 * 1440],
  ] },
];

export async function seedMessaging(d: DB) {
  const dms = CONNECTIONS.filter(([, , status]) => status === "accepted")
    .map(([a, b]) => ({ id: dmId(a, b), members: [a, b], chabura: undefined as string | undefined }));
  const groups = CHABURAS.map((c) => ({
    id: groupId(c.slug), chabura: c.slug,
    members: c.members.filter(([, role]) => role !== "pending").map(([key]) => key),
  }));
  const all = [...dms, ...groups];

  await d.insert(conversations).values(all.map((c) => ({
    id: c.id, type: c.chabura ? ("chabura" as const) : ("dm" as const),
    chaburaId: c.chabura && chaburaId(c.chabura),
  })));

  await d.insert(conversationMembers).values(all.flatMap((c) => {
    const lines = THREADS.find((t) => t.id === c.id)?.lines ?? [];
    return c.members.map((key) => {
      const own = lines.filter(([sender]) => sender === key).map(([, , ago]) => ago);
      return { conversationId: c.id, userId: userId(key), lastReadAt: own.length ? minutesAgo(Math.min(...own)) : null };
    });
  }));

  await d.insert(messages).values(THREADS.flatMap((t) => t.lines.map(([sender, body, ago]) => ({
    conversationId: t.id, senderId: userId(sender), body, createdAt: minutesAgo(ago),
  }))));

  await d.insert(notifications).values(NOTICES.map(([to, type, payload, ago, read]) => ({
    userId: userId(to), type, payload, createdAt: minutesAgo(ago), readAt: read ? minutesAgo(ago - 1) : null,
  })));
}

type Notice = typeof notifications.$inferInsert;
const from = (key: string) => ({ fromUserId: userId(key), name: nameOf(key) });
const chabura = (slug: string) => {
  const c = CHABURAS.find((x) => x.slug === slug)!;
  return { chaburaId: chaburaId(slug), chaburaSlug: slug, chaburaName: c.name };
};

// Payloads match what the app's own actions write (see server/actions/*), so
// each notice renders and links exactly like a real one.
const NOTICES: [string, Notice["type"], Record<string, unknown>, number, boolean?][] = [
  ["sarah", "connection_request", from("tamar"), 1440],
  ["sarah", "message_received", { conversationId: dmId("sarah", "rivka"), ...from("rivka") }, 12],
  ["sarah", "connection_accepted", from("miriam"), 3 * 1440, true],
  ["sarah", "match_found", { count: 2 }, 5 * 1440, true],
  ["rivka", "session_invite", { sessionId: sessionId("sarah-rivka"), title: "Gemara Berachot with Rivka", ...from("sarah") }, 56 * 1440, true],
  ["avi", "connection_request", from("ezra"), 2 * 1440],
  ["avi", "session_cancelled", { sessionId: sessionId("avi-daniel"), title: "Daf Yomi with Daniel" }, 1440],
  ["avi", "match_found", { count: 1 }, 5 * 1440, true],
  ["moshe", "chabura_request", { ...chabura("tuesday-night-avot"), ...from("tamar") }, 1440],
  ["leah", "connection_request", from("chana"), 30],
  ["leah", "message_received", { conversationId: groupId("tuesday-night-avot"), ...from("moshe") }, 1440, true],
  ["chana", "chabura_invite", chabura("tuesday-night-avot"), 70 * 1440, true],
  ["tamar", "match_found", { count: 3 }, 1440],
  ["daniel", "session_invite", { sessionId: sessionId("avi-daniel"), title: "Daf Yomi with Daniel", ...from("avi") }, 42 * 1440, true],
];
