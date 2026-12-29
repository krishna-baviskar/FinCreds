# FinCreds

**A smarter path to better credit.**

This repository contains the FinCreds onboarding website and the backend for financial tools, AI coaching and reminders. Supabase handles sign-in, signup, email confirmation and password recovery. The legacy 300–850 teaching scale is hypothetical. FinCreds has no affiliation or integration with Sure Financial, CIBIL or another financial institution.

See [Gemini and Web Push setup](docs/GEMINI_PUSH.md) for hosted AI, the notification migration and device permissions.

## Website flow

The production site offers registration, login, password recovery, optional Finny onboarding and app downloads. Set FINCREDS_PLAY_URL and FINCREDS_IOS_URL to the published store links to enable download buttons and QR codes. The mobile app is maintained separately.

## Get started

Use Node 24 LTS or compatible newer Node with npm. Verification used Node 26.15.1. Install Python 3.13 and run `python -m pip install -r workers/requirements.txt` for PDF extraction tests. Run `npm ci` for a locked install or `npm install` to update dependencies. Copy .env.example to .env.local if no local configuration exists. Run `npm run dev` and open http://localhost:3000/login. Restart after environment changes. Rebuild for production.

| Variable | Purpose |
| --- | --- |
| NEXT_PUBLIC_APP_URL | Canonical app origin for callbacks and API checks |
| NEXT_PUBLIC_SUPABASE_URL | Project URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Public key. NEXT_PUBLIC_SUPABASE_ANON_KEY is the fallback |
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

See [the parity matrix](docs/PHASE_01_PARITY_MATRIX.md) and [recovery report](docs/PHASE_01_RECOVERY_REPORT.md). Run npm run test:e2e for all browser regressions.

## Documentation & Community

| Document | Purpose |
| --- | --- |
| [LICENSE](LICENSE) | MIT License for original FinCreds contributions |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | Upstream attribution and third-party license notices |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Local setup, PR workflow, and required CI checks |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Contributor Covenant v2.1 community standards |
| [SECURITY.md](SECURITY.md) | Private vulnerability reporting and supported versions |
| [ACCESSIBILITY.md](ACCESSIBILITY.md) | Accessibility statement, implemented features, and open audits |
| [SUPPORT.md](SUPPORT.md) | Getting help, issue templates, and scope disclaimer |
| [CHANGELOG.md](CHANGELOG.md) | Release history and `v1.0.0` notes |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture and calculation model |
| [docs/SECURITY.md](docs/SECURITY.md) | Security implementation checks and boundaries |
| [docs/ACCESSIBILITY_REPORT.md](docs/ACCESSIBILITY_REPORT.md) | Detailed accessibility audit report |
| [docs/UI_TOOLKIT.md](docs/UI_TOOLKIT.md) | UI stack, registry workflow, and module guidelines |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Phase plan and release checks |

## Releases

- **Latest preview:** [FinCreds Mobile v1.0.0](https://github.com/krishna-baviskar/FinCreds/releases/tag/v1.0.0) (universal Android APK preview; iOS `.ipa` pending macOS/Xcode).
- Signed-in users can download directly from `/download` (set `FINCREDS_ANDROID_RELEASE_URL` only if overriding the default public GitHub Release URL).

## Attribution

Adapted with requester-confirmed permission from AI Credit Sandbox by Abdulwakil Abdulkadir (project management and AI), Gavino Vargas (frontend), Jadyn Gray (backend) and Jiashu Hu (data and testing). No upstream license file was supplied. This attribution does not grant redistribution rights. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for full details.

## Vercel services

Import the repository root as one Vercel project using vercel.json. The public Next.js service app handles every URL, including /api/advice/weekly. The private Python service workers exposes POST /extract only through the app service binding. Vercel supplies WORKERS_URL at request time. Leave it out of environment files, build settings and browser code.

Run npx vercel@63.0.0 dev --local to start both services without linking a project. The public /extract URL should return 404. Use only the supplied synthetic PDF fixtures. The authenticated import route still enforces the training file allowlist. Each private request starts a bounded Python child with a restricted environment. The worker HTTP process shares project configuration, so this setup does not authorize processing real financial documents.

For standalone npm run dev and tests, install Python 3.13 and run python -m pip install -r workers/requirements.txt. Without a binding, the local parser uses the same child directly. A Vercel deployment with no binding rejects extraction.
