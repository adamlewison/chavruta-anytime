import { notFound, redirect } from "next/navigation";
import { auth } from "@/server/auth";
import { getCallPageDetail } from "@/server/queries/calls";
import { getOrCreateCallForOccurrence } from "@/server/actions/calls";
import { AccessToken, TrackSource } from "livekit-server-sdk";
import { CallPageClient } from "./call-page-client";

export const dynamic = "force-dynamic";

export default async function CallPage({
  params,
}: {
  params: Promise<{ occurrenceId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");
  if (!session.user.onboardedAt) redirect("/onboarding");

  const { occurrenceId } = await params;
  const userId = session.user.id;

  // Single query: occurrence + session + partner/chabura info
  const row = await getCallPageDetail(occurrenceId, userId);

  if (!row) notFound();

  const serverUrl = process.env.LIVEKIT_URL || process.env.NEXT_PUBLIC_LIVEKIT_URL;
  if (!process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET || !serverUrl) {
    return <p role="alert">Calling is unavailable. Please contact the site owner.</p>;
  }

  // Get or create the call record atomically via a single CTE statement.
  // The INSERT + occurrence UPDATE happen in one round-trip, so concurrent
  // joiners can't produce duplicate call rows. ON CONFLICT preserves startedBy.
  const roomName = `session-${occurrenceId}`;

  const call = await getOrCreateCallForOccurrence(occurrenceId, roomName, userId);

  // Generate LiveKit token server-side
  const at = new AccessToken(
    process.env.LIVEKIT_API_KEY!,
    process.env.LIVEKIT_API_SECRET!,
    { identity: userId, ttl: "10m", name: session.user.name ?? "Member" },
  );
  at.addGrant({
    room: call.room_name,
    roomJoin: true,
    canPublish: true,
    canPublishSources: [TrackSource.MICROPHONE],
    canPublishData: false,
    canSubscribe: true,
  });
  const token = await at.toJwt();

  const detailsHref = `/sessions/${row.sessionId}/o/${occurrenceId}`;

  return (
    <CallPageClient
      serverUrl={serverUrl}
      token={token}
      sessionTitle={row.title ?? "Learning session"}
      detailsHref={detailsHref}
    />
  );
}
