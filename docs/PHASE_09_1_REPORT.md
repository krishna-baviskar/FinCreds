# Phase 09.1 · FinCreds UI audit

**Start with navigation and financial meaning.** A visitor sees authentication before a product explanation. The demo starts five separate experiences before the FinCreds dashboard. A hypothetical score can draw more attention than the source of a real report. The proposed redesign starts with a dated statement, one urgent concern and one affordable next step. Keep the supporting evidence available throughout.

[Login at desktop](ui-audit/screenshots/before/login-1440.jpg) · [Mobile demo](ui-audit/screenshots/before/demo-360.jpg) · [Illustrative score](ui-audit/screenshots/before/score-360.jpg) · [Approval](ui-audit/screenshots/before/approval-360.jpg)

## Baseline and scope

Phase 08 ended at 51e37db. Reviewed toolkit config, notices, supporting files, project instructions and UI guide. Verified skill copies against pinned revisions and Codex repository discovery. Toolkit committed separately as 1aedf91 on phase-09.0/ui-toolkit. Baseline Playwright passed 23/23 in 2.3 minutes. Audit branch phase-09.1/ui-audit starts at that commit. The documentation commit containing this report records the audit. Unrelated 0.26.0, app/etxt, next-env.d.ts and public/ remain untracked.

Applied $unslop for the nine visual passes, $motionsites-web-builder for composition and storytelling and $react-bits for registry review. No packages or components added. No application, design system, database, financial logic or test changes. No provider calls, real PDF processing or remote migrations.

## Evidence and decisions

- [Route inventory and screenshot index](ui-audit/ROUTE_INVENTORY.md) covers five page paths, one callback, 15 API routes and 25 screenshot states at six viewport sizes. [Component inventory](ui-audit/COMPONENT_INVENTORY.md) covers 31 feature files, 46 UI TSX files and six page/layout files. Source review and mounted UI are distinguished.
- [Visual audit](ui-audit/VISUAL_AUDIT.md) and [Unslop findings](ui-audit/UNSLOP_FINDINGS.md) record 29 issues. No new P0 reproduced. Fifteen P1 issues include the absent public introduction, competing coaches, low contrast, inaccessible comparison scrolling and long approval context. Twelve P2 issues include inconsistent recovery, dense results and event latency. Two P3 options concern wordmark hover and confirmation detail.
- [Responsive review](ui-audit/RESPONSIVE_AUDIT.md) found zero document overflow but a 11512px expanded workflow at 360. [Accessibility](ui-audit/ACCESSIBILITY_AUDIT.md) records axe and manual checks. [Performance](ui-audit/PERFORMANCE_BASELINE.md) records 619293 encoded JS bytes for /demo, observed LCP 128–1044ms, zero initial CLS and a coach sequence with an event up to 416ms. These are local measurements. Raw observations are in observations.json and extra.json under ui-audit. Event durations are per-document maxima. Small-target counts are geometry hints, not automatic violations.
- [Navigation](ui-audit/INFORMATION_ARCHITECTURE.md) proposes Overview, My Credit, Financial Lab, My Plan, Protection, AI Coach and Settings. [Design direction](ui-audit/DESIGN_DIRECTION.md) pairs a single variable font with forest ink, warm paper, dated values and accessible semantic colors.
- [React Bits](ui-audit/REACT_BITS_COMPONENT_PLAN.md) narrows eight verified entries to optional StatusMark and BlurText prototypes. [MotionSites](ui-audit/MOTIONSITES_ANIMATION_PLAN.md) follows a sample obligation from report through comparison to draft with native scroll and static alternatives. [Backlog](ui-audit/REDESIGN_BACKLOG.md) orders the work from 09.2 through 09.9.

## Final verification and limits

npm run lint and npm run typecheck passed. npm run test passed 157/157 in 25 files. npm run test:e2e passed all 23 cases again. npm run build passed and npm audit reported zero vulnerabilities. Screenshot dimensions and local document links verified. The audit includes no before/after implementation claims.

Existing Supabase PGRST205 remains a P0 deployment blocker. No signed-in session, hosted persistence or private dashboard screenshot. Inspected source and synthetic equivalents. No active alternate dark surface available. No field metrics, assistive technology certification, physical-device lab or usability panel. No production release decision follows from this audit. Phase 09.2 awaits explicit approval.
