"use client";

import { useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  StartAudio,
} from "@livekit/components-react";
import { VoiceCallUI } from "./voice-call-ui";

export function VoiceRoom({
  token,
  serverUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL,
  startedAt,
  onLeave,
  onFailure = onLeave,
}: {
  token: string;
  serverUrl?: string;
  startedAt?: Date;
  onLeave: () => void;
  onFailure?: () => void;
}) {
  const [connectedAt, setConnectedAt] = useState(startedAt);
  return (
    <LiveKitRoom
      token={token}
      serverUrl={serverUrl}
      audio={false}
      video={false}
      screen={false}
      onConnected={() => setConnectedAt(new Date())}
      onError={onFailure}
      onDisconnected={onFailure}
    >
      <VoiceCallUI startedAt={connectedAt} onLeave={onLeave} />
      <RoomAudioRenderer />
      <StartAudio
        label="Enable sound"
        className="mt-3 w-full rounded-lg bg-primary p-3 text-primary-foreground"
      />
    </LiveKitRoom>
  );
}
