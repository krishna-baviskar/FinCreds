# Phase 08 verification

Implementation e43febe on phase-08/financial-coach, based on 346377c. See PHASE_08_BASELINE.md for the initial review. Baseline passed 137 unit, 15 integration and 21 browser tests. All prior endpoints remain. No files or tracked lines were deleted. Unrelated untracked files were excluded.

## Scope and controls

Open /demo and select Explore financial coach for local practice. The confirmed report workspace adds contextual links from financial views. POST /api/ai/coach serves authenticated requests with origin, input, session and quota checks. The server resolves report ownership and loads fresh engine inputs. Revisioned threads support search, resume and deletion. Prior answers remain historical and cannot override the current snapshot.

Local intent rules select up to six sequential tools from 53 registered read and hypothetical operations. AI_TOOL_REGISTRY.md lists them by domain. Credit, repayment, scenario, goal, review, payment and dispute results come from existing engines. Validated panels drive evidence cards, comparisons, charts and editable correspondence. Verification compares structured claims with engine evidence. Ambiguous or unsupported questions can require clarification.

Provider use is optional. An OpenAI key entry was detected but no coach model was configured. The opt-in adapter buffers streamed output and permits only a constrained choice of narrative focus. No native model tool calls, arbitrary financial prose or external failover in the deployed configuration. Engine fallback works without credentials. No live evaluation was authorized or run. Hindi and Marathi support is partial with English detail. See AI_PROVIDER_CONFIGURATION.md and AI_ORCHESTRATION_POLICY.md.

Direct and indirect injection, false approval, foreign data and fabricated amounts are covered by synthetic checks. Redaction and restricted provider inputs reduce exposure. Pattern matching cannot detect every malicious string. Ownership and mutation checks apply independently. Migration 202612270008_coach.sql adds conversations, usage and proposals with RLS. Server preparation and explicit owner decisions separate draft saving, activation and recording a reported payment. The database checks expiry, revision and financial version before transactionally applying the stored payload. Existing non-coach workflows retain their own authorization. See AI_APPROVAL_GATEWAY.md.

## Verification

- npm run lint and npm run typecheck passed.
- npm run test passed 157 tests across 25 files including 141 unit and 16 integration tests. The separate integration run passed 16 across 13 files in 10.78 seconds including isolated database checks.
- npm run test:e2e passed 23 tests in 58.7 seconds including synthetic confirmation, rejection, retry, five widths and anonymous denial.
- Focused coach run passed four tests including 37 deterministic and mock checks with no failures. See AI_EVALUATION_REPORT.md.
- npm run build passed and generated 18 pages. npm audit reported zero vulnerabilities.
- PDF route passed. Earlier 8.68 second failure may reflect contention at the eight-second worker deadline. The root cause remains unconfirmed. Capped Vitest at three workers without retries or changes to production deadlines. Baseline measured 635 ms alone and 748 ms under limited concurrency.

### Single local timing sample

| Operation | ms |
| --- | ---: |
| Synthetic context including fixture setup | 41.946 |
| Credit summary | 0.582 |
| Multi-tool turn | 11.948 |
| Schema validation | 0.057 |
| Evidence check | 0.108 |
| One-turn thread parse | 0.169 |
| Static card rendering | 10.013 |
| Deterministic score turn | 0.597 |

These are independent local observations. No production percentiles, network, hosted persistence or live inference measurements are available.

## Deployment limits

PGRST205 remains a P0 blocker. No remote migration or repeat probe was performed. Hosted sessions, service-role quotas, thread persistence and financial approvals require verification under PHASE_08_STAGING.md. No funds move, dispute submission, external notification scheduling, OCR or real PDF processing was enabled. Resolve the staging gate before release. Phase 09 design system and UI work remains a separate future request.

## File inventory

### Modified

- app/demo/page.tsx
- components/AICreditCoach.tsx
- components/DisputeCenter.tsx
- components/Guardian.tsx
- components/PlanProgress.tsx
- components/RecordDetails.tsx
- components/RecoveryPlan.tsx
- lib/supabase/database.types.ts
- vitest.config.mts

### Created

- app/api/ai/coach/route.ts
- components/CoachLink.tsx
- components/FinancialCards.tsx
- components/FinancialCoach.tsx
- docs/AI_APPROVAL_GATEWAY.md
- docs/AI_COACH_ARCHITECTURE.md
- docs/AI_CONTEXT_AND_MEMORY.md
- docs/AI_EVALUATION_REPORT.md
- docs/AI_ORCHESTRATION_POLICY.md
- docs/AI_PRIVACY_POLICY.md
- docs/AI_PROVIDER_CONFIGURATION.md
- docs/AI_SECURITY_THREAT_MODEL.md
- docs/AI_TOOL_REGISTRY.md
- docs/FINANCIAL_CLAIM_VERIFICATION.md
- docs/PHASE_08_BASELINE.md
- docs/PHASE_08_STAGING.md
- lib/ai/coach/api.ts
- lib/ai/coach/approval.ts
- lib/ai/coach/context.ts
- lib/ai/coach/evaluation.ts
- lib/ai/coach/intent.ts
- lib/ai/coach/memory.ts
- lib/ai/coach/openai.ts
- lib/ai/coach/orchestrator.ts
- lib/ai/coach/provider.ts
- lib/ai/coach/tools.ts
- supabase/migrations/202612270008_coach.sql
- tests/e2e/coach8.spec.ts
- tests/integration/coach8.test.ts
- tests/unit/coach8.test.ts
- docs/PHASE_08_REPORT.md
