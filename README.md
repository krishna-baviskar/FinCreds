<div align="center">

<img src="app/icon.svg" alt="FinCreds logo" width="84" height="84" />

# FinCreds

**A smarter path to better credit.**

FinCreds is a full-stack credit education, financial simulation, planning, payment monitoring, and AI coaching platform — pairing a Next.js web application and private Python PDF worker with an animated companion (**Finny**) and an Android preview release.

[![FinCreds CI](https://github.com/krishna-baviskar/FinCreds/actions/workflows/ci.yml/badge.svg)](https://github.com/krishna-baviskar/FinCreds/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/krishna-baviskar/FinCreds?include_prereleases&label=release&color=2854ce)](https://github.com/krishna-baviskar/FinCreds/releases/tag/v1.0.0)
[![License: MIT](https://img.shields.io/badge/license-MIT-174934.svg)](LICENSE)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)](package.json)
[![Python 3.13](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)](workers/requirements.txt)

[![Next.js 16.5.3](https://img.shields.io/badge/Next.js-16.5.3-000000?logo=next.js&logoColor=white)](package.json)
[![React 19.3.1](https://img.shields.io/badge/React-19.3.1-61DAFB?logo=react&logoColor=000)](package.json)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](package.json)
[![Supabase](https://img.shields.io/badge/Supabase-SSR_%2B_PostgreSQL-3FCF8E?logo=supabase&logoColor=white)](supabase/migrations)
[![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?logo=playwright&logoColor=white)](playwright.config.ts)
[![Vitest 4](https://img.shields.io/badge/Vitest-4-6E9F18?logo=vitest&logoColor=white)](vitest.config.mts)

[Mobile Preview v1.0.0](https://github.com/krishna-baviskar/FinCreds/releases/tag/v1.0.0) · [Architecture](docs/ARCHITECTURE.md) · [AI Tool Registry (53 Tools)](docs/AI_TOOL_REGISTRY.md) · [Security](SECURITY.md) · [Accessibility](ACCESSIBILITY.md) · [Contributing](CONTRIBUTING.md)

</div>

> **Disclaimer:** FinCreds is an educational and planning tool. The legacy 300–850 teaching scale is hypothetical, and projections are illustrative — not guaranteed credit score outcomes. FinCreds has no affiliation with Sure Financial, CIBIL, or any credit bureau or financial institution. Use synthetic examples only during local development and testing.

---

## Table of Contents

- [Overview](#overview)
- [At a Glance](#at-a-glance)
- [Complete Technology Stack](#complete-technology-stack)
- [Architecture](#architecture)
- [Core Modules & Capabilities](#core-modules--capabilities)
- [53 Verified AI Coach Tools](#53-verified-ai-coach-tools)
- [Routes & API Surface](#routes--api-surface)
- [Database Schema & Migrations](#database-schema--migrations)
- [Repository Structure](#repository-structure)
- [Local Development Setup](#local-development-setup)
- [Environment Variables](#environment-variables)
- [Testing & CI Pipeline](#testing--ci-pipeline)
- [Security & Privacy](#security--privacy)
- [Accessibility](#accessibility)
- [Deployment (Vercel Services)](#deployment-vercel-services)
- [Mobile Companion Release (v1.0.0)](#mobile-companion-release-v100)
- [Documentation & Community](#documentation--community)
- [Author & Contact](#author--contact)
- [Attribution & License](#attribution--license)

---

## Overview

This repository houses the **FinCreds** web platform, backend APIs, deterministic financial calculation engines, AI Coach orchestration layer, Supabase PostgreSQL migrations, Web Push reminder backend, and private Python PDF extraction worker.

Key design principles:
- **Deterministic math first:** All financial amounts use bounded integer **paise** and exact arithmetic (`decimal.js`), never AI-invented figures.
- **Explicit human control:** The 53 AI Coach tools are locally allowlisted, schema-validated with Zod, and scoped to confirmed owner records. Separate mutations pass through approval gates.
- **Guided onboarding with Finny:** A lightweight SVG + Motion companion (`components/finny/`) welcomes users, captures preferences/goals, and respects `prefers-reduced-motion`.
- **Synthetic-safe development:** Local E2E runs with external credentials disabled; tests run against an embedded PostgreSQL engine (`@electric-sql/pglite`).
- **Separate mobile app:** The compiled Android companion APK is published under [GitHub Releases](https://github.com/krishna-baviskar/FinCreds/releases/tag/v1.0.0). Its source code is maintained outside this repository.

---

## At a Glance

| Metric | Count | Source |
| --- | ---: | --- |
| AI Coach tools | **53** | [docs/AI_TOOL_REGISTRY.md](docs/AI_TOOL_REGISTRY.md) |
| API route handlers | **22** | `app/api/**/route.ts` |
| Page routes | **8** | `app/**/page.tsx` |
| Shared UI primitives | **46** | `components/ui/*.tsx` |
| SQL migrations | **10** | `supabase/migrations/*.sql` |
| Unit test suites | **19** | `tests/unit/*.test.ts` |
| Integration test suites | **15** | `tests/integration/*.test.ts` |
| Playwright E2E specs | **9** | `tests/e2e/*.spec.ts` |
| Technical docs | **102** | `docs/*.md` |

---

## Complete Technology Stack

### Core Framework & Language

| Technology | Version / Spec | Role |
| --- | --- | --- |
| **Next.js** | `16.5.3` (App Router, Turbopack) | Full-stack web framework, routing, SSR, API routes |
| **React / React DOM** | `19.3.1` | Component runtime and server/client boundaries |
| **TypeScript** | `5.x` (`strict`) | End-to-end static typing |
| **Node.js** | `24` LTS (CI) / `26.15.1` (local check) | Server runtime & toolchain |
| **server-only** | `0.0.1` | Enforces server-only module boundaries |

### UI, Styling, Typography & Motion

| Technology | Version | Role |
| --- | --- | --- |
| **Tailwind CSS** | `4.x` (`@tailwindcss/postcss`) | Utility-first styling and design tokens |
| **Radix UI** | `1.1.x` – `2.2.x` (26 primitives) | Accessible dialogs, menus, tabs, sliders, accordions, tooltips, switches, popovers, and more |
| **shadcn/ui pattern** | 46 local TSX primitives | Reusable components in `components/ui/` (`components.json`) |
| **class-variance-authority** | `0.7.1` | Variant-driven component styling |
| **clsx** + **tailwind-merge** | `2.x` / `3.4.0` | Deterministic class composition |
| **Lucide React** | `0.554.0` | Consistent vector iconography |
| **Bricolage Grotesque & Inter** | `@fontsource-variable/*` `6.0.1` | Self-hosted variable display & body typography |
| **Motion** (`motion/react`) | `12.23.24` | Accessible UI transitions with `prefers-reduced-motion` |
| **GSAP** | `3.15.1` | Optional complex timeline animations |
| **Recharts** | `3.6.0` | Financial visualizations with text/table equivalents |
| **Embla Carousel** | `8.6.0` | Responsive carousels |
| **Vaul** | `1.1.2` | Mobile drawer primitives |
| **cmdk** | `1.1.1` | Command menu primitive |
| **Sonner** | `2.0.7` | Toast notifications |
| **next-themes** | `0.4.6` | Theme state helper |
| **react-resizable-panels** | `3.0.6` | Adjustable split-pane layouts |
| **qrcode.react** | `4.2.0` | QR codes for store listings on `/download` |

### Forms, Validation, Dates & Financial Precision

| Technology | Version | Role |
| --- | --- | --- |
| **Zod** | `4.x` | Strict runtime validation for API payloads, tools, profiles, and schedules |
| **Decimal.js** | `10.x` | Exact decimal math for interest, amortization, EMI, and allocation engines |
| **date-fns** | `4.x` | Calendar-safe date arithmetic and billing periods |
| **react-hook-form** | `7.66.1` | Performant client form state |
| **react-day-picker** | `9.11.2` | Accessible date pickers |
| **input-otp** | `1.4.2` | Verification code inputs |

### Backend, Database, Auth & Notifications

| Technology | Version | Role |
| --- | --- | --- |
| **Supabase** (`@supabase/supabase-js`) | `2.121.0` | PostgreSQL database, auth, and RLS enforcement |
| **Supabase SSR** (`@supabase/ssr`) | `0.12.7` | Cookie-bound server/browser sessions and PKCE auth flows |
| **PostgreSQL** | Managed via Supabase | Atomic snapshots, RLS isolation, and SQL constraints |
| **Web Push** (`web-push`) | `4.0.0` | VAPID-signed browser/device push notifications |
| **Vercel Services + Cron** | `vercel.json` | Unified Next.js + private Python worker binding and weekly schedule |

### AI Providers & Orchestration

| Integration | Configuration | Role |
| --- | --- | --- |
| **Google Gemini** | `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional hosted AI explanations, Finny responses, and coaching |
| **OpenRouter** | `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | Optional compatible AI provider routing |
| **Local Tool Orchestrator** | `lib/ai/coach/` | Strict intent parsing, context snapshots, 53 allowlisted tools, claim verification, approval gateway |

### Private PDF Extraction Worker

| Technology | Version | Role |
| --- | --- | --- |
| **Python** | `3.13` | Isolated document extraction runtime |
| **pypdf** | `6.16.1` | Bounded PDF text parsing (`workers/extract.py`) |
| **Private WSGI service** | `workers/main.py` | Internal `POST /extract` endpoint (semaphore concurrency limit `2`, max `3 MB` JSON payload, `no-store`) |

### Testing, Linting, Formatting & CI

| Technology | Version | Role |
| --- | --- | --- |
| **Vitest** | `4.x` | Unit and integration test runner |
| **PGlite** (`@electric-sql/pglite`) | `0.6.4` | Embedded PostgreSQL inside tests for real SQL/migration verification |
| **Playwright** (`@playwright/test`) | `1.57.0` | Headless Chromium E2E and accessibility/flow regression tests |
| **ESLint** (`eslint-config-next`) | `9.x` / `16.5.3` | Static code and React Hooks linting |
| **Prettier** | `3.x` | Code formatting |
| **GitHub Actions** | `.github/workflows/ci.yml` | Parallel `verify` (Node 24 + Python 3.13) and `browser` (Playwright) CI jobs |

---

## Architecture

```mermaid
flowchart TD
  Client["Browser / Mobile Client"] --> App["Next.js 16 App Service (app/)"]
  App --> Proxy["Auth & Security Proxy (proxy.ts)"]
  App --> API["22 API Routes (app/api/)"]
  API --> Engines["Deterministic Financial Engines (lib/engines/)"]
  API --> Coach["AI Coach Orchestrator (53 Allowlisted Tools)"]
  Coach --> Providers["Optional Gemini / OpenRouter Providers"]
  API --> DB["Supabase Auth & PostgreSQL (RLS, 10 Migrations)"]
  API --> Push["Web Push (VAPID)"]
  API -. "Private binding (WORKERS_URL)" .-> Worker["Python 3.13 PDF Worker (workers/main.py + pypdf)"]
  Cron["Vercel Cron (Weekly Mon 04:30 UTC)"] --> API
```

---

## Core Modules & Capabilities

| Module | Location | What It Does |
| --- | --- | --- |
| **Finny Companion & Onboarding** | `components/finny/` | Animated SVG buddy, 9-step conversational setup, preferences, and reduced-motion support (`useFinnyReducedMotion`) |
| **Website & App Download** | `app/login/welcome/`, `app/download/` | Public welcome page, auth flow, QR store cards, direct APK release card, and Android prompt guidance |
| **Credit Diagnosis & Reports** | `lib/engines/diagnosis/`, `lib/domain/credit.ts` | Utilization, history, overdue checks, report comparisons, and diagnosis rules |
| **Repayment & Optimization** | `lib/engines/optimization/`, `lib/engines/emi-calculator.ts`, `lib/engines/amortization.ts` | Capacity math, avalanche/snowball comparisons, optimal allocation, interest cost, EMI, and amortization |
| **Simulations & Stress Testing** | `lib/engines/simulation/`, `lib/engines/financial-stress/` | Multi-scenario digital twin, income/expense shocks, prepayment, balance transfer, debt consolidation, and loan readiness |
| **Improvement Plans & Reviews** | `lib/engines/planning/`, `lib/engines/adaptation/`, `lib/engines/reviews/` | Dependency-resolved plans, state machine, versioning, plan diffs, weekly/monthly reviews, and milestone tracking |
| **Payment Guardian & Disputes** | `lib/guardian/` | Upcoming/overdue obligations, payment calendars, cash-flow forecasting, shortfall detection, evidence checklists, and dispute tracking |
| **PDF Ingestion Pipeline** | `lib/documents/`, `lib/parsers/`, `workers/` | Bureau detection, normalized extraction, provenance tracking, confirmation workflow, and isolated Python child execution |
| **Engagement & Notifications** | `lib/engagement.ts`, `lib/push.ts`, `app/api/advice/` | Profile preferences, daily/weekly check-in scheduling, Web Push subscriptions, and weekly advice cron |
| **Security Layer** | `lib/security/`, `next.config.ts` | Auth verification, ownership checks, rate limiting, strict request parsing, safe error shaping, and security headers |

---

## 53 Verified AI Coach Tools

Every tool in [`lib/ai/coach/tools.ts`](lib/ai/coach/tools.ts) and [`docs/AI_TOOL_REGISTRY.md`](docs/AI_TOOL_REGISTRY.md) is locally allowlisted, validated with strict Zod arguments, and operates on integer paise.

| Domain | Count | Tools |
| --- | ---: | --- |
| **Credit** | 6 | `get_credit_summary`, `get_credit_accounts`, `get_credit_diagnosis`, `explain_credit_factor`, `compare_credit_reports`, `get_credit_history` |
| **Finance** | 10 | `calculate_repayment_capacity`, `compare_repayment_strategies`, `optimize_repayments`, `calculate_credit_utilization`, `calculate_interest_cost`, `calculate_emi`, `generate_amortization_schedule`, `calculate_target_utilization_repayment`, `assess_financial_stress`, `assess_loan_readiness` |
| **Simulation** | 9 | `simulate_financial_scenario`, `compare_financial_scenarios`, `simulate_additional_repayment`, `simulate_income_change`, `simulate_expense_change`, `simulate_loan_prepayment`, `simulate_balance_transfer`, `simulate_debt_consolidation`, `evaluate_financial_goal` |
| **Planning** | 12 | `get_active_improvement_plan`, `get_upcoming_actions`, `get_action_details`, `generate_improvement_plan_draft`, `evaluate_plan_affordability`, `get_financial_goals`, `get_goal_progress`, `get_progress_summary`, `compare_plan_versions`, `generate_plan_revision_draft`, `get_weekly_review`, `get_monthly_review` |
| **Guardian** | 8 | `get_upcoming_obligations`, `get_overdue_obligations`, `get_payment_calendar`, `get_payment_history`, `forecast_cash_flow`, `detect_payment_shortfalls`, `get_payment_risks`, `get_notification_preferences` |
| **Dispute** | 8 | `get_report_inconsistencies`, `get_dispute_cases`, `get_dispute_details`, `evaluate_dispute_readiness`, `generate_evidence_checklist`, `prepare_dispute_communication`, `get_dispute_followups`, `get_dispute_resolution_observations` |

---

## Routes & API Surface

### Pages (`app/`)

| Route | Purpose |
| --- | --- |
| `/` | Root entry routing |
| `/login` | Sign-in form (Supabase Auth) |
| `/login/welcome` | Public landing and welcome page |
| `/signup` | Account registration |
| `/reset` | Password recovery flow |
| `/download` | Authenticated Finny onboarding, store cards, and Android APK release downloads |
| `/privacy` | Privacy policy |
| `/terms` | Terms of use |

Additional route handlers: `/auth/callback`, `/download/android-release`, `/download/android-test`, `/icon.svg`, `/manifest.webmanifest`.

### API Endpoints (`app/api/`)

| Group | Endpoints |
| --- | --- |
| **Auth** | `/api/auth/signup`, `/api/auth/website` |
| **AI & Coaching** | `/api/ai/coach`, `/api/ai/finny`, `/api/ai/credit-availability`, `/api/ai/credit-explanation`, `/api/chat` |
| **Advice & Reminders** | `/api/advice`, `/api/advice/weekly` (Vercel Cron) |
| **Credit & Plans** | `/api/credit/diagnosis`, `/api/credit/plans`, `/api/credit/reports` |
| **Finance Engines** | `/api/finance/guardian`, `/api/finance/loan-readiness`, `/api/finance/repayment/compare`, `/api/finance/repayment/optimize`, `/api/finance/simulate`, `/api/finance/stress-test` |
| **Scenario & Analysis** | `/api/analyze-scenario`, `/api/generate-action-plan`, `/api/generate-analysis`, `/api/generate-risk-analysis` |

---

## Database Schema & Migrations

Apply migrations in order inside a fresh, isolated Supabase PostgreSQL project (inspect existing schemas and policies before adapting to an existing project):

| # | Migration | Purpose |
| ---: | --- | --- |
| 1 | `202612270001_foundation.sql` | Foundation tables, `fc_simulations`, `fc_insights`, `fc_record`, and RLS |
| 2 | `202612270002_finance.sql` | Core financial accounts and ledger schema |
| 3 | `202612270003_decisions.sql` | Decision records and evaluation persistence |
| 4 | `202612270004_projections.sql` | Projection snapshots and scenario storage |
| 5 | `202612270005_imports.sql` | Credit report import review and provenance tables |
| 6 | `202612270006_planning.sql` | Improvement plans, actions, goals, and version history |
| 7 | `202612270007_guardian.sql` | Obligations, payments, notifications, and dispute tracking |
| 8 | `202612270008_coach.sql` | AI Coach sessions, approvals, and audit persistence |
| 9 | `202612280001_engagement.sql` | `fc_engagement` onboarding profile and Finny preferences |
| 10 | `202612290001_advice.sql` | Web Push subscriptions and scheduled advice storage |

Also see `supabase/seed.sql` (local-only synthetic fixture) and `lib/supabase/database.types.ts`.

---

## Repository Structure

```text
.
├── app/                   # Next.js App Router pages, layouts, CSS, and 22 API routes
│   ├── api/               # Auth, AI coach, finance engines, credit, advice/cron
│   ├── auth/callback/     # Supabase PKCE email & recovery callback
│   ├── download/          # Finny onboarding, store cards, APK release metadata & routes
│   ├── login/             # Sign-in and welcome landing page
│   ├── privacy/           # Privacy notice
│   ├── reset/             # Password reset
│   ├── signup/            # Registration
│   └── terms/             # Terms page
├── components/            # Shared UI, Brand, Companion, Finny mascot/onboarding
│   ├── finny/             # FinnyMascot, FinnyOnboarding, types, reduced-motion hook, CSS
│   └── ui/                # 46 Radix/shadcn TSX primitives
├── lib/                   # Domain logic, financial engines, AI coach, security, Supabase
│   ├── ai/                # Coach orchestrator, 53 tools, approval gateway, Gemini/routing
│   ├── documents/         # Review, normalization, analysis, confirmation
│   ├── domain/            # Money (paise), rates, credit, decisions, synthetic fixtures
│   ├── engines/           # Diagnosis, optimization, simulation, planning, progress, reviews
│   ├── guardian/          # Payments, reconciliation, shortfalls, disputes, notifications
│   ├── parsers/           # Bureau detector, PDF extractor, parser registry
│   ├── security/          # Auth, ownership, rate limits, request bounds, privacy, errors
│   ├── supabase/          # Browser, server, admin clients, actions, DB types
│   └── validation/        # Zod schemas for education and simulation schedules
├── workers/               # Private Python 3.13 WSGI PDF extraction worker (pypdf)
├── supabase/              # 10 SQL migrations and local-only seed file
├── tests/                 # 19 unit, 15 integration (PGlite), 9 Playwright E2E specs
├── docs/                  # 102 architecture, domain, phase, security & UX documents
├── .github/               # CI workflow, PR template, and issue templates
├── next.config.ts         # Security headers and output tracing exclusions
├── proxy.ts               # Request proxy / auth middleware
└── vercel.json            # Vercel Services binding (app + workers) and weekly cron
```

---

## Local Development Setup

### Prerequisites

- **Node.js 24 LTS** (or newer compatible version; verified locally with Node `26.15.1`) and **npm**
- **Python 3.13** (for PDF extraction worker tests)
- **Supabase project** (for live auth and database persistence; not required for unit/integration/E2E tests)

### Quick Start

```bash
# 1. Install Node dependencies (locked)
npm ci

# 2. Install Python PDF worker dependency
python -m pip install -r workers/requirements.txt

# 3. Configure environment variables
cp .env.example .env.local
# Edit .env.local with your Supabase URL and publishable/anon key

# 4. Run the development server
npm run dev
```

Open [http://localhost:3000/login](http://localhost:3000/login). Restart the dev server after changing `.env.local`.

### Supabase Auth Setup

1. Review and apply the SQL migrations in `supabase/migrations/` in order on a fresh, isolated project.
2. Enable **Email** authentication and email confirmation.
3. Configure **Site URL** and add redirect allowlist entries ending in `/auth/callback` and `/auth/callback?mode=reset`.
4. Complete PKCE confirmation/reset links in the same browser that initiated them.
5. Verify account isolation with two staging accounts before production use.

---

## Environment Variables

Copy `.env.example` to `.env.local`. Never commit `.env.local` or secrets.

| Variable | Required | Purpose |
| --- | :---: | --- |
| `NEXT_PUBLIC_APP_URL` | Yes | Canonical app origin for callbacks, API checks, and HSTS |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable client key |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Fallback | Legacy anon key fallback when publishable key is unset |
| `GEMINI_API_KEY` | Optional | Server-side Google Gemini API key for AI Coach / Finny |
| `GEMINI_MODEL` | Optional | Override default Gemini model |
| `OPENROUTER_API_KEY` | Optional | Optional OpenRouter API key |
| `OPENROUTER_MODEL` | Optional | Optional OpenRouter model selector |
| `AI_REQUESTS_PER_MINUTE` | Optional | Per-user AI rate limit (`1–30`, default `5`) |
| `FINCREDS_COACH_SERVICE_KEY` | Optional | Service key for scoped coach integrations |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server maintenance only — omit from app deployment |
| `FINCREDS_PLAY_URL` | Optional | Published Google Play URL for `/download` button + QR code |
| `FINCREDS_IOS_URL` | Optional | Published App Store URL for `/download` button + QR code |
| `FINCREDS_ANDROID_RELEASE_URL` | Optional | Overrides the default public GitHub Release APK URL on `/download` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Optional | Web Push VAPID public key (see [docs/GEMINI_PUSH.md](docs/GEMINI_PUSH.md)) |
| `VAPID_PRIVATE_KEY` | Optional | Web Push VAPID private key |
| `VAPID_SUBJECT` | Optional | Web Push contact URI (`mailto:` or `https:`) |
| `CRON_SECRET` | Optional | Bearer secret protecting `/api/advice/weekly` cron requests |

> **Note:** `WORKERS_URL` is injected at runtime by Vercel Services and should **not** be placed in `.env` files, build settings, or client code.

---

## Testing & CI Pipeline

### Available npm Scripts

| Script | Command | What It Checks |
| --- | --- | --- |
| `npm run dev` | `next dev` | Local development server |
| `npm run build` | `next build` | Production build |
| `npm start` | `next start` | Serve production build |
| `npm run lint` | `eslint` | ESLint + React Hooks rules |
| `npm run typecheck` | `tsc --noEmit` | Strict TypeScript check (run separately from `build`) |
| `npm test` | `vitest run` | 19 unit + 15 integration suites (embedded PostgreSQL via PGlite) |
| `npm run e2e` / `npm run test:e2e` | `playwright test` | 9 Playwright browser specs on port `3147` with external credentials disabled |

For Playwright on a fresh machine, install Chromium once:

```bash
npx playwright install chromium
```

### GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml))

Runs on every push, pull request, and manual `workflow_dispatch` with least-privilege permissions (`contents: read`):
- **`verify` (Ubuntu, Node 24, Python 3.13):** installs Python & npm deps → `npm run lint` → `npm run typecheck` → `npm test` → `npm run build`.
- **`browser` (Ubuntu, Node 24):** installs npm deps + Chromium → `npm run e2e`.

---

## Security & Privacy

- **HTTP Security Headers** (`next.config.ts`): `poweredByHeader: false`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, strict `Permissions-Policy` (`camera=(), microphone=(), geolocation=(), payment=()`), and production HTTPS `Strict-Transport-Security`.
- **Database Isolation:** Row Level Security (RLS) policies on user-owned tables verified against two accounts and embedded PGlite tests.
- **Worker Hardening:** Python PDF worker is private (bound via `WORKERS_URL`), rejects oversized/wrong-MIME payloads (`max 3 MB`), bounds concurrency (`BoundedSemaphore(2)`), returns `Cache-Control: no-store`, and spawns a bounded child process with a restricted environment.
- **AI Guardrails:** Locally allowlisted tools only, strict Zod arg schemas, per-user rate limiting, owner snapshot scoping, and separate approval gates for state changes.
- **Vulnerability Reporting:** See [SECURITY.md](SECURITY.md) and [docs/SECURITY.md](docs/SECURITY.md).

---

## Accessibility

FinCreds targets WCAG-friendly semantics and inclusive motion:
- Keyboard navigation, visible focus states, and semantic HTML landmarks across forms and flows.
- `prefers-reduced-motion` respected by `Motion`, Finny mascot animations (`useFinnyReducedMotion`), and transitions.
- Accessible Recharts outputs accompanied by text and tabular data equivalents.
- See [ACCESSIBILITY.md](ACCESSIBILITY.md) and [docs/ACCESSIBILITY_REPORT.md](docs/ACCESSIBILITY_REPORT.md) for current details and open audits.

---

## Deployment (Vercel Services)

Import the repository root as a single Vercel project using [`vercel.json`](vercel.json):
- **`app` service (Next.js):** serves all public routes, including `/api/advice/weekly`.
- **`workers` service (Python 3.13 WSGI, `main:app`):** private service bound to `app` via `WORKERS_URL` (direct public `/extract` requests return `404`).
- **Cron job:** `/api/advice/weekly` runs weekly on Mondays at `04:30 UTC` (`30 4 * * 1`).

To test both services locally without linking a Vercel project:

```bash
npx vercel@63.0.0 dev --local
```

---

## Mobile Companion Release (v1.0.0)

| Platform | Status | Details |
| --- | --- | --- |
| **Android APK** | Preview available | [FinCreds-v1.0.0-android.apk](https://github.com/krishna-baviskar/FinCreds/releases/tag/v1.0.0) · `57.4 MB` (`60,168,661` bytes) · Universal (`arm64-v8a`, `armeabi-v7a`, `x86_64`) · `minSdk 24` / `targetSdk 36` |
| **iOS (`.ipa` / TestFlight)** | Pending | Requires macOS, Xcode, and Apple Developer signing |

- **SHA-256:** `176c3260256477a2b354162e9f78b8e157491be3a8fe7aa8437387f4f6a63145`
- **Signed-in web download:** `/download` links directly to the public GitHub Release APK (override with `FINCREDS_ANDROID_RELEASE_URL` if self-hosting).
- **Direct install notes:**
  - Keep the browser tab open and tap **Download anyway** if Chrome/Brave displays a *"File might be harmful"* dialog (closing the tab or tapping Cancel deletes the pending download).
  - The `v1.0.0` preview APK is signed with a debug preview key (`CN=Android Debug`, APK Signature Scheme v2) and declares `READ_SMS` / `RECEIVE_SMS` for expense detection. On Android devices in India, **Google Play Protect** may block browser-sideloaded installs with *"App not installed."* until verified via Google Play or explicitly allowed by the device owner.

---

## Documentation & Community

| Document | Purpose |
| --- | --- |
| [LICENSE](LICENSE) | MIT License for original FinCreds contributions |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | Upstream attribution and third-party license notices |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Local setup, PR workflow, and required CI checks |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Contributor Covenant v2.1 community standards |
| [SECURITY.md](SECURITY.md) | Private vulnerability reporting and supported versions |
| [ACCESSIBILITY.md](ACCESSIBILITY.md) | Accessibility statement, features, and open audits |
| [SUPPORT.md](SUPPORT.md) | Getting help, issue templates, and scope disclaimer |
| [CHANGELOG.md](CHANGELOG.md) | Release history and `v1.0.0` notes |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture and calculation model |
| [docs/AI_TOOL_REGISTRY.md](docs/AI_TOOL_REGISTRY.md) | Full specification of the 53 financial tools |
| [docs/GEMINI_PUSH.md](docs/GEMINI_PUSH.md) | Hosted Gemini AI and Web Push notification setup |
| [docs/SECURITY.md](docs/SECURITY.md) | Detailed security implementation notes |
| [docs/ACCESSIBILITY_REPORT.md](docs/ACCESSIBILITY_REPORT.md) | Detailed accessibility audit report |
| [docs/UI_TOOLKIT.md](docs/UI_TOOLKIT.md) | UI stack, registry workflow, and module guidelines |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Phase plan and release checks |
| [docs/PHASE_01_PARITY_MATRIX.md](docs/PHASE_01_PARITY_MATRIX.md) | Recovery branch parity matrix |
| [docs/PHASE_01_RECOVERY_REPORT.md](docs/PHASE_01_RECOVERY_REPORT.md) | Recovery branch report |

---

## Author & Contact

**Krishna Baviskar**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/krishna-baviskar)
[![Email](https://img.shields.io/badge/Email-krishnabaviskar40%40gmail.com-EA4335?logo=gmail&logoColor=white)](mailto:krishnabaviskar40@gmail.com)
[![GitHub](https://img.shields.io/badge/GitHub-krishna--baviskar-181717?logo=github&logoColor=white)](https://github.com/krishna-baviskar)
[![Website](https://img.shields.io/badge/Portfolio-k22.vercel.app-2854ce?logo=vercel&logoColor=white)](https://k22.vercel.app/)

---

## Attribution & License

Adapted with requester-confirmed permission from **AI Credit Sandbox** by Abdulwakil Abdulkadir (project management and AI), Gavino Vargas (frontend), Jadyn Gray (backend), and Jiashu Hu (data and testing). No upstream license file was supplied; this attribution does not grant redistribution rights to upstream materials. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for full details.

Original FinCreds contributions are licensed under the [MIT License](LICENSE).

<div align="center">

Made with ❤️ by **Krishna**

</div>
