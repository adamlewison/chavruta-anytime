# ChavrutaAnytime

Connect Jewish learners for Torah study partnerships and group sessions — anytime, anywhere in the world.

---

## What it does

ChavrutaAnytime matches learners with **chavruta** partners (1-on-1 Torah study) and **chabura** groups based on subjects, availability, language, and learning level. The product succeeds when a user signs up and is actively learning with a real chavruta within 24 hours.

**Core features:**
- Intelligent match scoring based on subject compatibility, shared availability, language, and gender preference
- Recurring session scheduling with iCalendar RRULE support
- Audio-only calls via LiveKit
- Group chabura management with member roles
- 1-on-1 and group messaging
- Google OAuth and email passcode authentication
- Weekly match digest and session reminder notifications

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Server Actions, RSC) |
| Language | TypeScript 5 (strict) |
| Database | Neon PostgreSQL + Drizzle ORM |
| Auth | Auth.js v5 (Google OAuth, email passcode) |
| Styling | Tailwind CSS 4 + shadcn/ui + Radix UI |
| Date/Time | Luxon (always use Luxon, never raw `Date`) |
| Audio | LiveKit (`livekit-client` + `livekit-server-sdk`) |
| File Upload | Vercel Blob (`@vercel/blob`) |
| Email | Resend |
| Data Fetching | TanStack Query |
| Animation | Framer Motion |
| Validation | Zod (schemas in `src/domain/schemas/`) |
| Testing | Vitest |
| Hosting | Vercel |

> **Declared but not yet wired:** `posthog-js`, `react-hook-form` and
> `@hookform/resolvers` are in `package.json` but have no integration code.

---

## Getting started

You need Node (version in `.nvmrc`), pnpm and Docker Desktop. Nothing else: no
cloud accounts, no API keys.

```bash
pnpm install
pnpm dev:setup   # .env.local, Postgres + LiveKit in Docker, schema, demo data
pnpm dev
```

Open <http://localhost:3000/sign-in>. Under `pnpm dev` the page has a **Local dev
only** box listing every seeded person: click one to be signed in as them, or
type any `@example.com` address to start a brand-new account at onboarding. That
box, and the provider behind it, don't exist in a production build.

### The demo community

`pnpm db:seed` prints who's who. Highlights:

| Sign in as | To see |
|---|---|
| Sarah | A session with Rivka starting in 5 minutes (Join Call works), unread messages, a request from Tamar |
| Rivka | The other side of that call: sign in as her in a private window |
| Tamar | A newcomer with three strong matches on /find and a chabura request pending |
| Moshe | Rosh of Tuesday Night Pirkei Avot with a join request to approve |
| Avi | Weeks of Daf Yomi history, a cancelled occurrence, a request from Ezra |
| Gila | An account that never finished onboarding |

All times are relative to when you seeded, so reseed whenever "starting in 5
minutes" has passed. Ids are deterministic, so URLs survive a reseed.

### Commands

| Command | What it does |
|---|---|
| `pnpm dev:setup` | Everything above. Safe to re-run; never overwrites `.env.local` values |
| `pnpm db:seed` | Replace all data with a fresh demo community (keeps the schema) |
| `pnpm db:reset` | Drop everything, then rebuild schema, SQL functions, subjects and seed |
| `pnpm db:setup` | Schema, SQL functions and subjects only: safe in any environment |
| `pnpm db:up` / `db:down` | Start / stop the Docker services |
| `pnpm db:studio` | Browse the database |

`db:seed` and `db:reset` refuse to run unless `DATABASE_URL` points at this machine.

### Email, audio and other services

- **Email:** with `EMAIL_OUTBOX` set (the default locally), emails are saved to
  `.dev-mail/<address>.txt` and printed in the `pnpm dev` terminal instead of
  being sent. Remove it and set `RESEND_API_KEY` to send for real.
- **Audio calls** use the LiveKit server in `docker-compose.yml`
  (`ws://localhost:7880`, key `devkey` / secret `secret`). Point the `LIVEKIT_*`
  variables at LiveKit Cloud to use that instead.
- **Optional:** Google sign-in, avatar uploads (Vercel Blob), Sentry and PostHog
  need their keys in `.env.local`; see `.env.example`.

### Browser tests

```bash
pnpm build && PLAYWRIGHT_CHANNEL=chrome pnpm test:browser
```

Each run creates a throwaway database on the local Postgres, seeds it, serves the
production build on port 3198 and drives it with Playwright in your installed
Chrome. Sign-in codes are read from a temporary email outbox. The call test needs
Docker LiveKit running (`pnpm db:up`). It skips locally without LiveKit and is required in CI.
Run `PLAYWRIGHT_CHANNEL=chrome pnpm test:browser --grep "audio call" --repeat-each=3`
to check two-way sound repeatedly. Local development uses loopback ports
7880 for signaling, 7882 for UDP media and 7881 for TCP fallback. Hosted rooms use their provider’s network settings.

---

## Project structure

See **[`ARCHITECTURE.md`](./ARCHITECTURE.md)** — it is the single source of truth for
the directory tree, naming rules, layer boundaries, and where any new file belongs.
Run `pnpm check:arch` to verify changes against it.

### Key routes

| Route | Description |
|---|---|
| `/` | Landing page |
| `/sign-in` | Authentication |
| `/dashboard` | Home — upcoming sessions, suggested matches |
| `/find` | Browse and filter chavruta matches |
| `/connections` | Pending and accepted connections |
| `/sessions/new` | Create a learning session |
| `/chaburas` | Browse group study chaburas |
| `/messages` | Messaging inbox |
| `/onboarding` | Multi-step profile setup (required before dashboard) |

---

## Database

Schema is managed with Drizzle ORM. Key tables:

- `users` — profiles, NextAuth-compatible
- `user_subjects` — subject preferences with learning levels
- `connections` — chavruta partnerships
- `learning_sessions` / `session_occurrences` — recurring sessions via RRULE
- `chaburas` / `chabura_members` — group study with roles
- `conversations` / `messages` — messaging
- `notifications` — JSONB notification payloads

```bash
pnpm db:generate  # Generate migration from schema changes
pnpm db:push      # Apply schema to database
pnpm db:studio    # Open Drizzle Studio
```

---

## Cron jobs

Managed via `vercel.json` and secured with `CRON_SECRET`:

| Schedule | Endpoint | Purpose |
|---|---|---|
| Every 5 min | `/api/cron/session-reminders` | Notify users 10 min before sessions |
| Daily 3am UTC | `/api/cron/topup-occurrences` | Generate upcoming RRULE occurrences |
| Sundays 6pm UTC | `/api/cron/weekly-match-digest` | Send weekly match suggestions |

---

## Development

Node version is pinned in `.nvmrc`. Package manager is **pnpm** (see `pnpm-lock.yaml`) — don't use `npm`/`yarn`.

```bash
pnpm lint        # ESLint
pnpm typecheck   # next typegen + tsc --noEmit
pnpm test        # Vitest
```

These three run in CI on every PR (`.github/workflows/ci.yml`) and in a local pre-commit hook (Husky). Design decisions live in [`chavruta-anytime-web-app-design-guidelines.md`](./chavruta-anytime-web-app-design-guidelines.md); `buildplan.md` is the original historical spec and defers to it on brand/visual questions.

---

## Important notes

> **This is Next.js 16.** APIs, conventions, and file structure may differ from older versions. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code.

- All data mutations use **Server Actions** — no REST API for mutations
- Always use **Luxon** for date/time — never raw `Date` objects
- Availability is stored as a **bitmap** (bytea) encoding weekly time slots
- Matching scores pairs 0–100 across subjects, availability, languages, and gender preference
