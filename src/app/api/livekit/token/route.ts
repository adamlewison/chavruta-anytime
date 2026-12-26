import { AccessToken, TrackSource } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";
import { getCallPageDetail } from "@/server/queries/calls";
import { auth } from "@/server/auth";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roomName } = await req.json();

  if (!roomName || typeof roomName !== "string") {
    return NextResponse.json({ error: "roomName is required" }, { status: 400 });
  }

  const occurrenceId = roomName.slice("session-".length);
  if (!roomName.startsWith("session-") || !await getCallPageDetail(occurrenceId, session.user.id)) {
    return NextResponse.json({ error: "Call unavailable" }, { status: 403 });
  }

  const at = new AccessToken(
    process.env.LIVEKIT_API_KEY!,
    process.env.LIVEKIT_API_SECRET!,
    {
      identity: session.user.id,
      ttl: "10m",
      name: session.user.name ?? "Member",
    },
  );

  at.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canPublishSources: [TrackSource.MICROPHONE],
    canPublishData: false,
    canSubscribe: true,
  });

  return NextResponse.json({ token: await at.toJwt() });
}
