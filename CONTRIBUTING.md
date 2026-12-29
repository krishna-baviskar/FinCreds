# Contributing to FinCreds

Thank you for contributing to FinCreds.

## Ground Rules

- **Use synthetic data only.** Never commit or paste real credit reports, account numbers, PAN, banking credentials, `.env.local`, or API keys.
- **Never fabricate financial results.** Projections must stay clearly labelled as hypothetical, and calculations must come from verified domain engines.
- **Preserve core invariants.** Keep authentication, Supabase RLS isolation, API origin/size/rate checks, existing database migrations, and all 53 AI Coach tools intact.
- **No remote database migrations without approval.** Rehearse schema changes locally against isolated PGlite tests first.
- **Keep PRs focused and respectful.** Follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Prerequisites

- Node.js 24 LTS (or compatible newer Node) and `npm`
- Python 3.13 (for PDF extraction unit tests)
- Chromium (`npx playwright install chromium`) for browser E2E tests

## Local Setup

1. Clone the repository and install dependencies:
   ```sh
   npm ci
   python -m pip install -r workers/requirements.txt
   ```
2. Copy `.env.example` to `.env.local`:
   - For credential-free exploration, set `NEXT_PUBLIC_DEMO=true` and leave external keys blank.
   - For authenticated flows, point to an isolated staging Supabase project and review [docs/DATABASE_MIGRATION_GUIDE.md](docs/DATABASE_MIGRATION_GUIDE.md).
3. Start the dev server:
   ```sh
   npm run dev
   ```

## Checks Required Before Opening a PR

Run the same checks enforced by `.github/workflows/ci.yml`:

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e
```

Note: run `npm run typecheck` separately from `npm run build` because Next.js regenerates route types during build.

## UI and Accessibility Guidelines

Before visual changes, read [docs/UI_TOOLKIT.md](docs/UI_TOOLKIT.md), [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md), and [ACCESSIBILITY.md](ACCESSIBILITY.md):

- Reuse `components/ui` primitives and existing design tokens.
- Keep layouts mobile-first, keyboard-accessible, and contrast-safe in light and dark themes.
- Respect `prefers-reduced-motion` and provide static equivalents for animations.
- Do not introduce new npm dependencies without justification and license review.

## Security Issues

Do not submit security bugs as public issues or PRs. Follow [SECURITY.md](SECURITY.md).

## Licensing

By submitting a contribution to this repository, you agree that your original contribution will be licensed under the repository's [MIT License](LICENSE). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for upstream and third-party terms.
