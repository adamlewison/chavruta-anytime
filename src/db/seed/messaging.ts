import { DB } from "@/db";
import { conversations, conversationMembers, messages, notifications } from "../schema";
import { daysAgo, daysFromNow } from "./util";
import type { SeededCommunity } from "./community";
import type { SeededStudySessions } from "./study-sessions";

/** Seeds conversations, messages, and notifications. */
export async function seedMessaging(d: DB, community: SeededCommunity, studySessions: SeededStudySessions) {
  const { avi, sarah, moshe, tamar, daniel, leah, chana } = community.users;
  const { avotChabura } = community.chaburas;
  const aviDanielUpcoming = studySessions.occurrences.find(
    (o) => o.sessionId === studySessions.sessions.avidanielSession.id && o.status === "scheduled",
  )!;

  const [aviDanielDm] = await d
    .insert(conversations)
    .values({ type: "dm" })
    .returning({ id: conversations.id });
  const [avotGroupChat] = await d
    .insert(conversations)
    .values({ type: "chabura", chaburaId: avotChabura.id })
    .returning({ id: conversations.id });

  await d.insert(conversationMembers).values([
    { conversationId: aviDanielDm.id, userId: avi.id, lastReadAt: daysAgo(1) },
    { conversationId: aviDanielDm.id, userId: daniel.id, lastReadAt: daysAgo(2) },
    { conversationId: avotGroupChat.id, userId: moshe.id, lastReadAt: daysAgo(1) },
    { conversationId: avotGroupChat.id, userId: leah.id, lastReadAt: daysAgo(3) },
    { conversationId: avotGroupChat.id, userId: chana.id },
  ]);

  await d.insert(messages).values([
    { conversationId: aviDanielDm.id, senderId: avi.id, body: "Hey! Still good for Daf Yomi tomorrow at 8?", createdAt: daysAgo(2, 18, 0) },
    { conversationId: aviDanielDm.id, senderId: daniel.id, body: "Yep, see you then. On Eruvin this week right?", createdAt: daysAgo(2, 18, 5) },
    { conversationId: aviDanielDm.id, senderId: avi.id, body: "Yup, daf 45.", createdAt: daysAgo(2, 18, 6) },
    { conversationId: avotGroupChat.id, senderId: moshe.id, body: "Great session tonight everyone, thanks for coming!", createdAt: daysAgo(7, 21, 30) },
    { conversationId: avotGroupChat.id, senderId: leah.id, body: "Really enjoyed the discussion on chapter 2.", createdAt: daysAgo(7, 21, 40) },
    { conversationId: avotGroupChat.id, senderId: moshe.id, body: "Next one is Tuesday, same time — chapter 3.", createdAt: daysAgo(1, 10, 0) },
  ]);

  await d.insert(notifications).values([
    {
      userId: sarah.id,
      type: "connection_request",
      payload: { fromUserId: tamar.id, fromUserName: tamar.name },
      createdAt: daysAgo(1),
    },
    {
      userId: leah.id,
      type: "connection_request",
      payload: { fromUserId: chana.id, fromUserName: chana.name },
      createdAt: daysAgo(0, 9, 0),
    },
    {
      userId: daniel.id,
      type: "connection_accepted",
      payload: { fromUserId: avi.id, fromUserName: avi.name },
      readAt: daysAgo(28),
      createdAt: daysAgo(30),
    },
    {
      userId: chana.id,
      type: "chabura_invite",
      payload: { chaburaId: avotChabura.id, chaburaName: "Tuesday Night Pirkei Avot" },
      createdAt: daysAgo(5),
    },
    {
      userId: avi.id,
      type: "session_starting_soon",
      payload: { occurrenceId: aviDanielUpcoming.id, sessionTitle: "Daf Yomi with Daniel" },
      createdAt: daysFromNow(2, 19, 30),
    },
    {
      userId: leah.id,
      type: "message_received",
      payload: { conversationId: avotGroupChat.id, fromUserName: moshe.name },
      readAt: daysAgo(1),
      createdAt: daysAgo(1, 10, 0),
    },
  ]);
}
