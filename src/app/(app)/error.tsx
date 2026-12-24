"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AppError({ reset, error }: {
  reset: () => void;
  error: Error & { digest?: string };
}) {
  return (
    <section role="alert" className="mx-auto max-w-md space-y-5 px-6 py-16">
      <h1 className="font-serif text-3xl">We couldn’t load this page.</h1>
      <p>Please try again in a moment.</p>
      <div className="flex items-center gap-5">
        <Button onClick={reset}>Try again</Button>
        <Link href="/dashboard" className="underline">Back to dashboard</Link>
      </div>
      {error.digest && <p className="text-xs text-muted-foreground">Reference {error.digest}</p>}
    </section>
  );
}
