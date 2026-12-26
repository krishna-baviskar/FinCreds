# FinCreds Phase 01.1 recovery report

Implementation commit 77c857d on recovery/phase-01-1, based directly on ffa31b7. The Phase 01 commit and all prior untracked paths remain intact. No Phase 02 work, publication, remote writes or database migrations were performed.

## Functional comparison

[The parity matrix](PHASE_01_PARITY_MATRIX.md) lists all 105 archive paths and compares workflows, constraints, recovery decisions and checks. Extracted credit-sandbox-main.zip to a separate temporary directory. No archive license was found. The requester previously confirmed adaptation permission. Original credits remain in README.md.

- Restored 39 missing UI toolkit files and adapted the account menu. Updated React hooks, chart payload types and style handling. Restored UI dependencies via the lockfile without deprecated Supabase helpers.
- Recreated AIAnalysisPanel, AIRiskAnalysis, AIActionPlan, AICreditCoach, ScoreFactorsBreakdown, ScenarioSelector and SimulationHistory. Separate panels expose factors, marginal impact, downside assumptions, mitigation, target reach and prioritised actions even without AI. Assistant now handles optional commentary. The floating coach supports starter prompts, contextual follow-ups, scrolling, bold emphasis and retries. Its history resets when exercise data changes.
- Extended ScenarioBuilder, ScenarioCard and ScoreTimeline with specific descriptions, manual configuration, editing, one-time and monthly scheduling, event markers, range controls and comparisons. History includes a 24-row comparison, schedule detail and deletion confirmation. Demo saves are memory-only. Signed-in saves still use the atomic snapshot path.
- No working Phase 01 component was deleted. Old CreditScoreGauge, TimelineChart, ExplanationPanel, RiskAnalysis, ImprovementPlan and SavedSimulations remain consolidated into the corresponding live views identified in the matrix. Duplicate profile calculations, legacy hooks, browser-only route protection, provider-supplied numeric assumptions, unrestricted AI handlers and separate parent/child writes remain retired for correctness and security. No official forecast or invented confidence range was restored.

## Preserved controls

FinCreds logo, SSR refresh, verified identity, ownership checks, request caps, rate limits, error envelopes, CSP, Zod validation, existing migration, RLS, Indian formatting, the single engine and original tests remain. The provider receives scenario categories, frequency and qualitative direction for analysis. Custom analysis sends the inferred category only. Coach requests include validated user questions and bounded history. Free text cannot be guaranteed free of private information. Use fictional inputs. AI output is restricted to qualitative commentary and cannot change engine inputs.

## Supabase diagnosis

Next environment loading found a syntactically valid project URL, a publishable key via the public anonymous-key fallback, and a local callback origin. The server maintenance key is absent and unnecessary for normal requests. Read-only checks used the apikey header without exposing values. Auth settings returned 200 with email enabled. The REST metadata root returned 401 with a privileged-key requirement. This is distinct from a connectivity failure or blanket key rejection. Zero-row queries returned 404 PGRST205 for fc_simulations, fc_insights, fc_limits and legacy simulations. The API schema cache lacks those relations. A missing migration, incorrect project selection or schema exposure/cache issue needs authorized inspection. A public key alone does not establish which project was intended. The callback allowlist and actual schema, policies, RPCs, hosted email delivery and token lifecycle remain unverified. Confirm those on staging before release.

## Verification

|Check|Result|
|---|---|
|npm run lint|Passed|
|npm run typecheck|Passed|
|npm run test|14 passed in four files, including PostgreSQL isolation and mocked provider tests|
|npm run test:e2e|10 passed in Chrome. Existing four cases retained plus five viewport exercises and one schedule/update/delete case|
|npm run build|Passed, Next.js 16.5.3|
|npm audit|Zero vulnerabilities reported|

The first browser runs exposed ambiguous locators for duplicate values and hidden editor inputs, plus a zero-height horizontal SVG path. The new tests now inspect the gauge, visible form, chart surface and SVG geometry. Original tests remain unchanged.

## Visual comparison and limitations

The isolated comparison bundled each dashboard using the installed UI dependencies and synthetic account/storage adapters with network traffic blocked. Next image rendering was stubbed in that comparison only. At 360 and 390 px the original page extended to 440 px, clipping header controls. FinCreds fit both widths. Both fit 768, 1024 and 1440 px with a chart present. The full Next demo separately passed workflow tests at all five widths, checking horizontal overflow, chart geometry, mobile interaction and page/console errors. These checks do not certify every overlay, browser, assistive technology or authenticated state.

The live provider and authenticated production dashboard were not exercised. Provider tests mock success, refusal of invalid metrics and failure. Browser history tests use synthetic memory storage and PostgreSQL tests independently exercise the migration. The action checklist is temporary. The dashboard still loads the most recent 50 saved exercises. Staging verification and user acceptance remain open. No further phase is authorized.
