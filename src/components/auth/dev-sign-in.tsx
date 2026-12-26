"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";

type Person = { email: string; name: string | null; bio: string | null; onboarded: boolean };

/** One-click sign-in as any seeded person. Rendered only under `pnpm dev`. */
export function DevSignIn({ people }: { people: Person[] }) {
  const [pending, setPending] = useState<string | null>(null);
  const [email, setEmail] = useState("");

  function signInAs(address: string) {
    setPending(address);
    void signIn("dev", { email: address, redirectTo: "/dashboard" });
  }

  return (
    <section
      aria-label="Local development sign-in"
      className="w-full rounded-xl border-2 border-dashed border-border p-4"
    >
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Local dev only: sign in as
      </p>
      {people.length === 0 && (
        <p className="mt-2 text-sm text-muted-foreground">
          No seeded people yet. Run <code>pnpm db:seed</code>.
        </p>
      )}
      <ul className="mt-2 max-h-72 divide-y divide-border overflow-y-auto">
        {people.map((p) => (
          <li key={p.email}>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => signInAs(p.email)}
              className="w-full px-2 py-2 text-left transition-colors hover:bg-accent/40 disabled:opacity-50"
            >
              <span className="text-sm font-medium text-foreground">
                {p.name ?? p.email}
                {!p.onboarded && <span className="ml-2 text-xs text-muted-foreground">(not onboarded)</span>}
              </span>
              {p.bio && <span className="block truncate text-xs text-muted-foreground">{p.bio}</span>}
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (email) signInAs(email);
        }}
      >
        <input
          type="email"
          required
          aria-label="Any email"
          placeholder="new-person@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={pending !== null}
          className="rounded-lg border border-input px-3 py-2 text-sm font-medium hover:bg-accent/40 disabled:opacity-50"
        >
          {pending ? "Signing in…" : "Go"}
        </button>
      </form>
    </section>
  );
}
