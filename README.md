# FinCreds

**A smarter path to better credit.**

India-focused educational simulator with a 24-month timeline, scheduled scenarios, saved history and optional AI explanations. Supabase handles sign-in, signup, email confirmation and password recovery. The legacy 300–850 teaching scale is hypothetical. FinCreds has no affiliation or integration with Sure Financial, CIBIL or another financial institution.

See [Gemini and Web Push setup](docs/GEMINI_PUSH.md) for hosted AI, the notification migration and device permissions.

## Website flow

The production site offers registration, login, password recovery, optional Finny onboarding and app downloads. Set FINCREDS_PLAY_URL and FINCREDS_IOS_URL to the published store links to enable download buttons and QR codes. The mobile app is maintained separately. Financial dashboards remain available for local development only.

## Get started

Use Node 24 LTS or compatible newer Node with npm. Verification used Node 26.15.1. Run `npm ci` for a locked install or `npm install` to update dependencies. Copy .env.example to .env.local if no local configuration exists. Run `npm run dev` and open http://localhost:3000/login. Restart after environment changes. Rebuild for production.

| Variable | Purpose |
| --- | --- |
| NEXT_PUBLIC_APP_URL | Canonical app origin for callbacks and API checks |
| NEXT_PUBLIC_SUPABASE_URL | Project URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Public key. NEXT_PUBLIC_SUPABASE_ANON_KEY is the fallback |
| NEXT_PUBLIC_DEMO | Set true for /demo without credentials or AI. Demo saves expire on refresh |
| GEMINI_API_KEY | Optional server key for AI |
| AI_REQUESTS_PER_MINUTE | Per user, 1–30, default 5 |
| SUPABASE_SERVICE_ROLE_KEY | Optional server maintenance only. Omit from app deployment |

Use synthetic examples only. Never enter real account identifiers, credentials or credit documents. Demo data stays in memory.

## Supabase setup

1. Review supabase/migrations/202612270001_foundation.sql and apply once in the SQL editor of a fresh isolated project. Inspect existing schemas and policies before adapting it to an existing project. No legacy migration is automatic.
2. Enable email authentication and confirmation. Set the Site URL and allow the exact app URLs ending in /auth/callback and /auth/callback?mode=reset. Complete PKCE links in the original browser.
3. supabase/seed.sql is local only and requires the indicated synthetic auth user. Verify isolation with two staging accounts. Compare generated database types to lib/supabase/database.types.ts.

## Development

- `npm run lint` and `npm run typecheck` verify code quality.
- `npm run test` runs Vitest and isolated PostgreSQL via PGlite.
- `npm run e2e` runs Playwright on port 3147 with external credentials disabled. Stop other dev servers first. It uses installed Windows Chrome or Chromium from `npx playwright install chromium`.
- `npm run build` then `npm start` serves production. Run typecheck separately from build because Next regenerates route types.

Next.js App Router, React, strict TypeScript, Tailwind 4, Radix, Motion and Recharts provide the UI. Supabase SSR, PostgreSQL, Zod, Decimal.js, date-fns and the optional Google Gemini SDK support the application. See [architecture](docs/ARCHITECTURE.md), [security](docs/SECURITY.md), [baseline](docs/PHASE_01_AUDIT.md) and [roadmap](docs/ROADMAP.md).

## Recovery branch

See [the parity matrix](docs/PHASE_01_PARITY_MATRIX.md) and [recovery report](docs/PHASE_01_RECOVERY_REPORT.md). Run npm run test:e2e for all browser regressions. The demo supports temporary in-memory saves. Custom actions take your own fictional point and duration assumptions. AI only supplies commentary.

## Attribution

Adapted with requester-confirmed permission from AI Credit Sandbox by Abdulwakil Abdulkadir (project management and AI), Gavino Vargas (frontend), Jadyn Gray (backend) and Jiashu Hu (data and testing). No upstream license file was supplied. This attribution does not grant redistribution rights.

## Vercel services

Import the repository root as one Vercel project using vercel.json. The public Next.js service app handles every URL, including /api/advice/weekly. The private Python service workers exposes POST /extract only through the app service binding. Vercel supplies WORKERS_URL at request time. Leave it out of environment files, build settings and browser code.

Run npx vercel@63.0.0 dev --local to start both services without linking a project. The public /extract URL should return 404. Use only the supplied synthetic PDF fixtures. The authenticated import route still enforces the training file allowlist. Each private request starts a bounded Python child with a restricted environment. The worker HTTP process shares project configuration, so this setup does not authorize processing real financial documents.

For standalone npm run dev and tests, install Python 3.13 and run python -m pip install -r workers/requirements.txt. Without a binding, the local parser uses the same child directly. A Vercel deployment with no binding rejects extraction.
