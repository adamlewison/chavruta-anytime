"use client";

import { useState } from "react";
import { ConnectionState, Track } from "livekit-client";
import { useConnectionState, useTrackToggle } from "@livekit/components-react";
import { Mic, MicOff, PhoneOff } from "lucide-react";
import { ParticipantList } from "./participant-list";
import { ConnectionIndicator } from "./connection-indicator";
import { CallTimer } from "./call-timer";
import { cn } from "@/lib/utils";

export function VoiceCallUI({
  startedAt,
  onLeave,
}: {
  startedAt?: Date;
  onLeave: () => void;
}) {
  const connected = useConnectionState() === ConnectionState.Connected;
  const [error, setError] = useState(false);
  const {
    buttonProps,
    pending,
    enabled: isMicrophoneEnabled,
  } = useTrackToggle({
    source: Track.Source.Microphone,
    onDeviceError: () => setError(true),
    onClick: () => setError(false),
  });

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-foreground">
            Audio call
          </span>
        </div>
        <div className="flex items-center gap-3">
          {startedAt && <CallTimer startedAt={startedAt} />}
          <ConnectionIndicator />
        </div>
      </div>

      {/* Participants */}
      <ParticipantList />

      {error && (
        <p role="alert" className="text-sm text-destructive">
          Check microphone access in your browser and try again. You can still
          listen.
        </p>
      )}
      <div className="flex items-center gap-3 pt-2 border-t border-border">
        <button
          {...buttonProps}
          disabled={!connected || pending}
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
            isMicrophoneEnabled
              ? "bg-muted text-foreground hover:bg-muted/70"
              : "bg-primary text-primary-foreground hover:bg-primary/90",
          )}
          aria-label={isMicrophoneEnabled ? "Mute" : "Unmute"}
        >
          {isMicrophoneEnabled ? (
            <Mic className="h-4 w-4" />
          ) : (
            <MicOff className="h-4 w-4" />
          )}
          {isMicrophoneEnabled ? "Mute" : "Unmute"}
        </button>

        <button
          onClick={onLeave}
          className="ml-auto flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors"
          aria-label="Leave call"
        >
          <PhoneOff className="h-4 w-4" />
          Leave
        </button>
      </div>
    </div>
  );
}
