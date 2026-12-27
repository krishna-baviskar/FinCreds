# Phase 08 baseline

Started at phase-07/payment-guardian 346377c after 5ec1737. Created phase-08/financial-coach. No tracked changes. Left 0.26.0, app/etxt, next-env.d.ts and public/ untouched. Baseline npm run test passed 152 tests in 23 files (137 unit and 15 integration). Playwright passed 21 in 56 seconds.

Reviewed Phase 07 verification and staging, migrations 001–007, engine interfaces, authorization and request utilities. lib/openai.ts no longer exists. Five educational endpoints share lib/ai/handler.ts with qualitative prompts, minimized scenario data, no retries, session and rate checks. AICreditCoach keeps recent turns locally. AIAnalysisPanel and AIActionPlan use educational simulation. fc_insights stores explanations rather than private multi-turn threads. The new report workspace needs distinct persistence and access controls.

## PDF investigation

Phase 07's isolated route failure at 8.68 s is consistent with the 8 s process deadline. The generic 400 prevents definitive attribution. Inspection found a fixed in-memory fixture, a per-process worker counter, reset test doubles and environment stubs, stdin-only Python execution and no shared document paths. Deadline includes process startup and pypdf import. The child is killed on cancellation or deadline, with timer and listener cleanup on close and worker counter release in finally. Parallel PGlite and simulation tests compete for resources. Measured import-route success in 635 ms alone and 748 ms in a three-worker integration run (15 passed in 10.42 s). Cap Vitest workers at three. Preserve production deadlines, isolation, assertions and zero retries. No real document processing enabled.
