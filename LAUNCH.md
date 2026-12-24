# Release checks for ChavrutaAnytime

## Before the release

Run `pnpm check`, `pnpm build`, then `pnpm test:browser`. Install the test browser with `pnpm exec playwright install chromium` or use `PLAYWRIGHT_CHANNEL=chrome` for installed Chrome.

The browser runner creates a disposable database on local PostgreSQL, applies the schema and matching function, loads demo users, captures email locally and drops its test database. The default connection is `postgres://postgres:postgres@127.0.0.1:5432/postgres`. Set `TEST_DATABASE_URL` to change it. The local database user needs permission to create databases. Leave port 3198 available.

For the media check, run LiveKit locally with its development credentials on loopback port 7880. Run `TEST_LIVEKIT_SECRET=secret pnpm test:browser` with the development key. For a standalone server on port 17880, also set `TEST_LIVEKIT_PORT=17880` and use its secret. Chrome uses simulated devices. The test skips without a local media server configured. Use separate credentials for hosted rooms.

## Deployment

- Check the target database and backup before applying schema changes. Verify that the subjects catalog is populated. Never run the demo seed or reset scripts on a real community.
- Apply the revised matching function with `pnpm db:functions` against the intended database. A code deployment alone leaves the existing PostgreSQL function unchanged.
- Configure Auth.js with the deployment origin and secret, Google callback, Resend sender and key, Blob credentials, and LiveKit API key, secret and secure websocket URL. Use `LIVEKIT_URL` or `NEXT_PUBLIC_LIVEKIT_URL` for the latter. The camera and microphone start off.
- Set a private `CRON_SECRET`. The scheduler must support a five-minute interval. Confirm authorized GETs reach all three routes in `vercel.json`. The reminder job sends in-app alerts within 15 minutes before a session and again at the start. The weekly digest is an in-app summary. Email and push reminders are unavailable.
- Set `SENTRY_DSN` for server request error reports. Confirm a controlled staging error is visible. The reports use route patterns and a digest. Review server logs separately for errors caught and handled by application code.

## Smoke test on staging

Use two test accounts in different time zones. Check real email delivery, Google sign-in, photo upload, a shared time range, a message and one weekly session. Compare the dashboard, series and individual date across midnight. Verify an actual reminder, a two-device call, camera permission denial, leave and rejoin. Test a group owner and member separately. Check the scheduled job logs for duplicate notifications. Retain the previous app build and matching SQL for rollback.
