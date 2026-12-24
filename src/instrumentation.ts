import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.SENTRY_DSN) {
    const sentry = await import("@sentry/nextjs");
    sentry.init({
      dsn: process.env.SENTRY_DSN,
      sendDefaultPii: false,
      beforeSend(event) {
        delete event.request;
        delete event.user;
        delete event.breadcrumbs;
        delete event.extra;
        return event;
      },
    });
  }
}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;
  const tags = { route: context.routePath, method: request.method, digest };
  console.error("Request failed", tags);
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.SENTRY_DSN) {
    const sentry = await import("@sentry/nextjs");
    sentry.captureMessage("Request failed", { level: "error", tags, fingerprint: [context.routePath, digest ?? "unknown"] });
    await sentry.flush(1500);
  }
};
