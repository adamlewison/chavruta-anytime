import type { Metadata } from "next";
import { cache } from "react";
import { redirect, notFound } from "next/navigation";
import { auth } from "@/server/auth";
import { getSharedAvailability, getPublicProfileWithAvailability, listUserSubjectsWithHebrew } from "@/server/queries/profile";
import { getConnectionBetween } from "@/server/queries/connections";
import { listUserDmConversationIds, isConversationMember } from "@/server/queries/messages";
import { listChavrutaSessions } from "@/server/queries/sessions";
import { ProfileView, type ProfileConnectionState, type OverlapData } from "@/components/profile/profile-view";

const getViewedUser = cache(getPublicProfileWithAvailability);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ userId: string }>;
}): Promise<Metadata> {
  const { userId } = await params;
  const user = await getViewedUser(userId);
  return { title: user?.name ?? "User Profile" };
}

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  if (!session.user.onboardedAt) {
    redirect("/onboarding");
  }

  const { userId } = await params;

  if (userId === session.user.id) {
    redirect("/profile");
  }

  let viewedUser: Awaited<ReturnType<typeof getPublicProfileWithAvailability>> | null = null;
  let viewedUserSubjects: Awaited<ReturnType<typeof listUserSubjectsWithHebrew>> = [];
  let overlapData: OverlapData | null = null;
  let connectionState: ProfileConnectionState = "none";
  let connectionId: string | undefined;
  let conversationId: string | undefined;
  let sharedSessions: Awaited<ReturnType<typeof listChavrutaSessions>> = [];

  try {
    const viewedUserRow = await getPublicProfileWithAvailability(userId);

    if (!viewedUserRow) {
      notFound();
    }

    viewedUser = viewedUserRow;
    viewedUserSubjects = await listUserSubjectsWithHebrew(userId);

    overlapData = await getSharedAvailability(session.user.id, userId);

    // Look up connection state
    const conn = await getConnectionBetween(session.user.id, userId);

    if (conn) {
      connectionId = conn.id;
      if (conn.status === "accepted") {
        connectionState = "accepted";

        // DM conversation + sessions in parallel
        const [myConvIds, sessionRows] = await Promise.all([
          listUserDmConversationIds(session.user.id),
          listChavrutaSessions(conn.id),
        ]);

        for (const cid of myConvIds) {
          const isMember = await isConversationMember(cid, userId);
          if (isMember) {
            conversationId = cid;
            break;
          }
        }

        if (sessionRows.length > 0) {
          sharedSessions = sessionRows;
        }
      } else if (conn.status === "pending") {
        connectionState =
          conn.requesterId === session.user.id
            ? "pending_sent"
            : "pending_received";
      }
    }
  } catch (error) {
    console.error("User profile query error:", error);
    notFound();
  }

  if (!viewedUser) {
    notFound();
  }

  return (
    <ProfileView
      userId={userId}
      currentUserId={session.user.id}
      viewedUser={viewedUser}
      viewedUserSubjects={viewedUserSubjects}
      connectionState={connectionState}
      connectionId={connectionId}
      conversationId={conversationId}
      sharedSessions={sharedSessions}
      overlapData={overlapData}
    />
  );
}
