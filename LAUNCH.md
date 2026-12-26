# Release checks for ChavrutaAnytime

## Before the release

Run `pnpm check`, `pnpm build`, then `pnpm test:browser`. Install the test browser with `pnpm exec playwright install chromium` or use `PLAYWRIGHT_CHANNEL=chrome` for installed Chrome.

The browser runner creates a disposable database on local PostgreSQL, applies the schema and matching function, loads demo users, captures email locally and drops its test database. The default connection is `postgres://postgres:postgres@127.0.0.1:5432/postgres`. Set `TEST_DATABASE_URL` to change it. The local database user needs permission to create databases. Leave port 3198 available.

Run `pnpm db:up` before browser tests. Two Chrome sessions use simulated microphones and check decoded sound after unmuting and rejoining. A skipped call test means local LiveKit is unavailable. Use separate credentials for hosted rooms.

## Deployment

- Check the target database and backup before applying schema changes. Verify that the subjects catalog is populated. Never run the demo seed or reset scripts on a real community.
- Apply the revised matching function with `pnpm db:functions` against the intended database. A code deployment alone leaves the existing PostgreSQL function unchanged.
- Configure Auth.js with the deployment origin and secret, Google callback, Resend sender and key, Blob credentials, and LiveKit API key, secret and secure websocket URL. Use `LIVEKIT_URL` or `NEXT_PUBLIC_LIVEKIT_URL` for the latter. Calls are audio only. Each participant joins muted.
- Set a private `CRON_SECRET`. The scheduler must support a five-minute interval. Confirm authorized GETs reach all three routes in `vercel.json`. The reminder job sends in-app alerts within 15 minutes before a session and again at the start. The weekly digest is an in-app summary. Email and push reminders are unavailable.
- Set `SENTRY_DSN` for server request error reports. Confirm a controlled staging error is visible. The reports use route patterns and a digest. Review server logs separately for errors caught and handled by application code.

## Smoke test on staging

Use two test accounts in different time zones. Check real email delivery, Google sign-in, photo upload, a shared time range, a message and one weekly session. Compare the dashboard, series and individual date across midnight. Verify an actual reminder, a two-device call, microphone permission denial, leave and rejoin. Test a group owner and member separately. Check the scheduled job logs for duplicate notifications. Retain the previous app build and matching SQL for rollback.
