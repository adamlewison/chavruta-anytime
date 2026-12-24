"use client";

import { useState } from "react";
import Link from "next/link";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import "@livekit/components-styles";

interface Props {
  serverUrl: string;
  token: string;
  sessionTitle: string;
  detailsHref: string;
}

export function CallPageClient({ serverUrl, token, sessionTitle, detailsHref }: Props) {
  const [state, setState] = useState<"joining" | "connected" | "left" | "failed">("joining");
  const [deviceError, setDeviceError] = useState(false);
  return (
    <main className="flex h-dvh flex-col bg-zinc-950 text-white">
      <header className="flex items-center justify-between gap-3 p-4">
        <h1 className="font-medium">{sessionTitle}</h1>
        <Link className="text-sm underline" href={detailsHref}>Back to session</Link>
      </header>
      {deviceError && <p role="alert" className="p-3">Check microphone and camera access in your browser settings. You can still listen.</p>}
      {state === "joining" && <p role="status" className="px-4">Connecting…</p>}
      {state === "left" || state === "failed" ? (
        <section className="m-auto space-y-5 text-center">
          <h2>{state === "left" ? "You left the call." : "Couldn’t connect. Check your connection and try again."}</h2>
          <button className="rounded-lg bg-white px-5 py-3 text-black" onClick={() => window.location.reload()}>Rejoin</button>
        </section>
      ) : (
        <LiveKitRoom data-lk-theme="default" className="min-h-0 flex-1" token={token}
          serverUrl={serverUrl} audio={false} video={false}
          onConnected={() => setState("connected")}
          onMediaDeviceFailure={() => setDeviceError(true)}
          onError={() => setState("failed")}
          onDisconnected={() => setState(s => s === "connected" ? "left" : "failed")}>
          <VideoConference />
        </LiveKitRoom>
      )}
    </main>
  );
}
