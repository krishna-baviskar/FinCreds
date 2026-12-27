# Phase 02 baseline

Verified recovery/phase-01-1 HEAD e176691 and branched phase-02/financial-domain from it. No tracked changes. Untracked 0.26.0, app/etxt, next-env.d.ts and public/ preserved. Reviewed the App Router and components, domain boundaries in lib, tests, architecture, security and recovery documentation, 105-path parity matrix, and the foundation SQL.

Before implementation npm run test passed 14 tests across four files. npm run test:e2e passed 10 Chrome tests in 36.8s. The existing 24-month educational simulation in lib/engines/simulation.ts and fc_simulations snapshots have no account ledger. Keep them separate. Reuse the existing formatter entry point, Zod, Decimal.js, Vitest, PGlite and Playwright.

Public-key Auth settings returned HTTP 200. Read-only limit=0 requests using the public schema returned 404 PGRST205 on fc_simulations, fc_insights, fc_limits and the six proposed tables. No configured management token, database connection or linked CLI for direct inspection of migration history and grants. No remote writes.
