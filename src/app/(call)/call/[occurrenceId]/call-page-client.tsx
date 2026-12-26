"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { VoiceRoom } from "@/components/calls/voice-room";

interface Props {
  serverUrl: string;
  token: string;
  sessionTitle: string;
  detailsHref: string;
}

export function CallPageClient({
  serverUrl,
  token,
  sessionTitle,
  detailsHref,
}: Props) {
  const [state, setState] = useState<"active" | "left" | "failed">("active");
  const fail = useCallback(() => setState("failed"), []);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted/40 p-4">
      <section className="w-full max-w-lg space-y-5">
        <Link
          className="text-sm underline underline-offset-4"
          href={detailsHref}
        >
          Back to session
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">
          {sessionTitle}
        </h1>
        {state === "active" ? (
          <VoiceRoom
            serverUrl={serverUrl}
            token={token}
            onLeave={() => setState("left")}
            onFailure={fail}
          />
        ) : (
          <div className="space-y-5 rounded-xl border bg-card p-6 text-center">
            <p role="status">
              {state === "left"
                ? "You left the call."
                : "Call disconnected. Check your connection and try again."}
            </p>
            <button
              className="rounded-lg bg-primary px-5 py-3 text-primary-foreground"
              onClick={() => window.location.reload()}
            >
              Rejoin
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
