# Ordered implementation backlog

Order within each phase follows the rows. Resolve applicable P1 items before visual polish. PGRST205 gates hosted acceptance independently. U = Unslop, M = MotionSites, R = React Bits. S local change, M multi-component, L multi-workflow. The public introduction is proposed. Existing paths keep their auth semantics.

| Phase / findings | Surface and owner | Objective and skill | Requires | Acceptance | Risk / size |
| --- | --- | --- | --- | --- | --- |
| 09.2 F3–5,22 | All, globals and components/ui | Type, color, focus, tokens and button hierarchy U | Approved direction | 4.5 text, 3 UI contrast, tabular ₹, visible disabled reasons, light and dark samples | Broad CSS collisions / L |
| 09.2 F7,12,24 | / and /demo, tables and charts | Accessible comparison primitives U | Tokens | Keyboard scroll, text alternative and signed values at 360 | Hidden columns / M |
| 09.3 F1,28 | Public entry, Brand and layout | Sample-led hero M | Routing approval and demo flag | Visitors can identify audience, purpose and next action. Protected / unchanged | Redirects / L |
| 09.3 F1 | Public preview | Three-step narrative M + R | Static hero | Usable without animation or JS. No fictional claims or LCP regression | Hydration / M |
| 09.4 F3,4,16,23,25 | /login /signup /reset and callback | Consistent account and recovery journey U | Shared fields | Keyboard order, generic failures, reset modes, expired links and visible focus | Session flow / M |
| 09.4 F2,13 | /demo and /, ReportCenter | Guided start and coverage U + R | Auth and consent gates | Sample, manual entry and cancel preserve restrictions. No uploads enabled | Data consent / L |
| 09.5 F2,8,9 | / and /demo, Dashboard and UserNav | Area navigation and dated overview U | IA and first-run states | One next action, missing report state, illustrated score isolated, old exercises reachable | Lost state / L |
| 09.6 F13 | ReportCenter and RecordDetails on / and /demo | Source-linked review U | Overview | Correction history, comparisons and attestations survive navigation | Misattribution / L |
| 09.6 F14,18,19,21,24 | / and /demo, Simulator, DecisionPanel and scenario editors | Baseline and version comparison U | Chart primitives | Reproduce same amounts, rates and stress results, restore versions, handle infeasible cases | Calculation context / L |
| 09.6 F17 | / and /demo, RecoveryPlan, PlanningBoard, PlanProgress | Dated action priority U | Confirmed inputs | Review, payment and revision remain separate with history | Duplicate action / L |
| 09.6 F9,10,20 | / and /demo, Guardian | Clear agenda and payment allocation U | Plan state | Partial and full recording, forecast and disabled reminders tested. No payment execution | Misread settlement / L |
| 09.6 F15 | / and /demo, DisputeCenter | Guided draft and evidence U | Guardian | Official link, unsent copy, reported submission and follow-up remain distinct | False filing / M |
| 09.7 F6,11,12,27 | / and /demo, both coaches, CoachLink and FinancialCards | Thread, mode and exact approval U + R | Stable task references | All 53 handlers preserved. Reject stale, duplicate and cross-owner approvals. Real status only. Escape restores focus | Authorization and privacy / L |
| 09.8 F6,7,9,20 | All pages and mobile shell | Task navigation and safe areas U | All workflows | Six sizes, keyboard, rotation, 200% text, no covered controls, no PWA storage | Lost draft / L |
| 09.9 F26–29 | All screens and preview | Motion and performance review M + R + U | Stable layouts | Meet budgets, reduced-motion parity, keyboard and AT checks, screenshot comparisons and regression suite | Flaky timing / M |

No financial logic changes in these styling tickets. Keep security, owner checks, synthetic-only flows and existing tests as release gates.
