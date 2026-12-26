# FinCreds Phase 01.1 parity matrix

Compared the 105 files in credit-sandbox-main.zip with ffa31b7 and the recovery worktree. Source extracted separately under the Windows temporary folder. No license file found. The requester's earlier adaptation permission and README credits apply. The archive has no environment or database export. Compared both dashboards in isolated Chrome with synthetic data and modern dependencies. The full browser suite uses the recovered application.

## Workflow inventory

|Original source and responsibility|Phase 01 gap|Security or correctness constraint|Recovery and status|Verification|
|---|---|---|---|---|
|app/page.tsx, CreditScoreDisplay and CreditScoreGauge: score editing, circular gauge, point bands|Second gauge removed, original display still wired|No bureau inference|Keep the existing gauge, editable baseline and hypothetical disclaimer|Demo score assertions and engine tests|
|ScenarioBuilder: six categories and 24 choices, custom analysis, target month|Generic descriptions, AI assigned points|Do not let a model invent numerical assumptions|Individual notes restored. Manual custom editor works offline. AI custom sends inferred category only. User supplies impact and duration.|Quick select browser test, custom editor tests, provider checks pending|
|ScenarioSelector: selectable action tiles and selected state|Removed|Avoid speculative risk ranges|Browse all actions toggles tiles with direction, fixed assumptions and duration. Active cards and Clear All show selected set.|Selector interaction test|
|ScenarioCard: select, details and remove|No edit control|Validate entire schedule before commit|Keyboard selection and complete inline editing plus remove|Browser creation, editing, multiple actions and removal|
|ScoreTimeline and TimelineChart: month labels, events, hover, 12 and 24 months|Event detail lost|Fixed anchor and one calculation engine|6, 12 and 24 month windows, range navigation, markers, event tooltip and accessible monthly detail|Chart SVG and markers, schedule tests|
|SimulationHistory and SavedSimulations: timestamped cards, current state, changes, delete confirmation, loading|Reduced to dropdown|Server ownership, RLS, no partial writes|Cards, schedule inspection, saved vs working table, load, update, confirmation and delete. Demo uses tab memory until refresh.|Browser snapshot round trip plus PGlite transaction and RLS tests|
|AIAnalysisPanel, ExplanationPanel and ScoreFactorsBreakdown: impact, factor detail and recommendations|Generic text panel|No bureau weights or generated numbers|Scenario removal comparisons and six expandable educational factors with relevant checks. Optional AI commentary.|Browser Analysis and API tests|
|RiskAnalysis and AIRiskAnalysis: overall severity, specific risks, mitigation|Generic text panel|No invented default probability|Lowest simulated point and ranked downside assumptions, mitigation and protective measures. No unsupported risk grade.|Browser Risks test|
|ImprovementPlan and AIActionPlan: goal, estimates, priorities and steps|Target and steps lost|No guaranteed timeline|Editable target and engine-derived reach month or shortfall, ordered checklist, durations and assumed effect. Checkbox state is temporary.|Browser target test|
|AICreditCoach and chat route: conversational history, starter prompts, scrolling, retry|Single-turn input|No raw scenario labels or personal identifiers sent as context. Free-form questions still require care.|Floating coach, session history scoped to the exercise, last four turns for context, emphasis formatting, pending indicator and retry. Demo discloses unavailability.|Browser fallback and mocked provider success, invalid output and failure|
|UserNav, auth context, login, signup, callback and ProtectedRoute: account and access|Account dropdown lost, SSR added|Verify user server-side, avoid privileged keys|Account menu restored. SSR verification, cookie refresh, recovery, logout and confirmation retained.|Public and unauthenticated browser tests. Live email flow pending|
|lib/supabase/actions, hooks, ai-actions and database types: profile, history, scenarios, analysis persistence|Legacy helper surface retired|RLS and atomic writes|Base points and schedule in one snapshot. Insights cached by owner and invalidated on updates. Unwired activity logging and profile helpers excluded.|PGlite integration, staging pending|
|lib/openai and five POST handlers: generate commentary and chat|Generic rendering and numeric suggestions|Authorization, quotas, bounded inputs and safe errors|Separate interactive panels plus a shared optional explanation control. Strict qualitative output. No unrestricted assistant messages.|API, coach and browser tests|
|components/ui: accessible reusable primitives|39 missing source files|No obsolete auth or imported secrets|Missing primitives restored. React hook and chart typings adapted. No claim of runtime coverage for every unused primitive.|Typecheck, lint and consumer tests|
|app/layout, globals, favicon, charter and README: identity, scope and theme|Intentional change|Retain credits|FinCreds identity retained|Auth pages, build and source review|

## File-level register

Paths are relative to the archive root. Phase 01 states use normalized line endings. Untracked local assets were retained. Status identifies equivalent implementations where original files remain absent.

| Archive file | At ffa31b7 | Classification | Recovery disposition |
|---|---|---|---|
| .gitignore | Changed | Legitimately replaced | Retained or adapted in place |
| PROJECT_CHARTER.md | Changed | Legitimately replaced | Retained or adapted in place |
| README.md | Changed | Legitimately replaced | Retained or adapted in place |
| app/api/analyze-scenario/route.ts | Changed | Legitimately replaced | Secured AI handler |
| app/api/chat/route.ts | Changed | Legitimately replaced | Secured AI handler |
| app/api/generate-action-plan/route.ts | Changed | Legitimately replaced | Secured AI handler |
| app/api/generate-analysis/route.ts | Changed | Legitimately replaced | Secured AI handler |
| app/api/generate-risk-analysis/route.ts | Changed | Legitimately replaced | Secured AI handler |
| app/auth/callback/route.ts | Changed | Legitimately replaced | Retained or adapted in place |
| app/etxt | Untracked | Requires further investigation | Preserved locally |
| app/favicon.ico | Removed | Legitimately replaced | app/icon.svg |
| app/globals.css | Changed | Legitimately replaced | Retained or adapted in place |
| app/layout.tsx | Changed | Legitimately replaced | Retained or adapted in place |
| app/login/page.tsx | Changed | Legitimately replaced | Retained or adapted in place |
| app/page.tsx | Changed | Legitimately replaced | Server page and Dashboard |
| app/signup/page.tsx | Changed | Legitimately replaced | Retained or adapted in place |
| components/AIActionPlan.tsx | Removed | Removed working functionality | Recovered in same path |
| components/AIAnalysisPanel.tsx | Removed | Removed working functionality | Recovered in same path |
| components/AICreditCoach.tsx | Removed | Removed working functionality | Recovered in same path |
| components/AIRiskAnalysis.tsx | Removed | Removed working functionality | Recovered in same path |
| components/CreditScoreDisplay.tsx | Changed | Legitimately replaced | Retained or adapted in place |
| components/CreditScoreGauge.tsx | Removed | Duplicate implementation | CreditScoreDisplay |
| components/ExplanationPanel.tsx | Removed | Duplicate implementation | AIAnalysisPanel and ScoreFactorsBreakdown |
| components/ImprovementPlan.tsx | Removed | Duplicate implementation | AIActionPlan |
| components/ProtectedRoute.tsx | Removed | Deprecated implementation | server verification and proxy |
| components/RiskAnalysis.tsx | Removed | Duplicate implementation | AIRiskAnalysis |
| components/SavedSimulations.tsx | Removed | Duplicate implementation | SimulationHistory |
| components/ScenarioBuilder.tsx | Changed | Introduced regression | Retained or adapted in place |
| components/ScenarioCard.tsx | Changed | Legitimately replaced | Retained or adapted in place |
| components/ScenarioSelector.tsx | Removed | Removed working functionality | Recovered in same path |
| components/ScoreFactorsBreakdown.tsx | Removed | Removed working functionality | Recovered in same path |
| components/ScoreTimeline.tsx | Changed | Introduced regression | Retained or adapted in place |
| components/SimulationHistory.tsx | Removed | Removed working functionality | Recovered in same path |
| components/TimelineChart.tsx | Removed | Duplicate implementation | ScoreTimeline |
| components/UserNav.tsx | Removed | Removed working functionality | Recovered in same path |
| components/ui/accordion.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/alert-dialog.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/alert.tsx | Same | Reusable UI component | Present, original bytes |
| components/ui/aspect-ratio.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/avatar.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/badge.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/breadcrumb.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/button.tsx | Same | Reusable UI component | Present, original bytes |
| components/ui/calendar.tsx | Removed | Reusable UI component | Restored or retained with compatibility fixes |
| components/ui/card.tsx | Same | Reusable UI component | Present, original bytes |
| components/ui/carousel.tsx | Removed | Reusable UI component | Restored or retained with compatibility fixes |
| components/ui/chart.tsx | Removed | Reusable UI component | Restored or retained with compatibility fixes |
| components/ui/checkbox.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/collapsible.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/command.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/context-menu.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/dialog.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/drawer.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/dropdown-menu.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/form.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/hover-card.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/input-otp.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/input.tsx | Same | Reusable UI component | Present, original bytes |
| components/ui/label.tsx | Same | Reusable UI component | Present, original bytes |
| components/ui/menubar.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/navigation-menu.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/pagination.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/popover.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/progress.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/radio-group.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/resizable.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/scroll-area.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/select.tsx | Same | Reusable UI component | Present, original bytes |
| components/ui/separator.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/sheet.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/sidebar.tsx | Removed | Reusable UI component | Restored or retained with compatibility fixes |
| components/ui/skeleton.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/slider.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/sonner.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/switch.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/table.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/tabs.tsx | Same | Reusable UI component | Present, original bytes |
| components/ui/textarea.tsx | Same | Reusable UI component | Present, original bytes |
| components/ui/toggle-group.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/toggle.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/tooltip.tsx | Removed | Reusable UI component | Present, original bytes |
| components/ui/use-mobile.ts | Removed | Reusable UI component | Restored or retained with compatibility fixes |
| components/ui/utils.ts | Same | Reusable UI component | Present, original bytes |
| eslint.config.mjs | Same | Unchanged | Present, original bytes |
| lib/auth-context.tsx | Changed | Legitimately replaced | Retained or adapted in place |
| lib/credit-score.ts | Removed | Duplicate implementation | lib/engines/simulation |
| lib/openai.ts | Removed | Deprecated implementation | lib/ai/handler |
| lib/supabase/actions.ts | Changed | Legitimately replaced | Retained or adapted in place |
| lib/supabase/ai-actions.ts | Removed | Deprecated implementation | fc_record and insight joins |
| lib/supabase/client.ts | Removed | Deprecated implementation | browser, server and admin clients |
| lib/supabase/database.types.ts | Changed | Legitimately replaced | Retained or adapted in place |
| lib/supabase/hooks.ts | Removed | Deprecated implementation | server dashboard and actions |
| next-env.d.ts | Untracked | Requires further investigation | Preserved locally |
| next.config.ts | Changed | Legitimately replaced | Retained or adapted in place |
| package-lock.json | Changed | Legitimately replaced | Retained or adapted in place |
| package.json | Changed | Legitimately replaced | Retained or adapted in place |
| postcss.config.mjs | Same | Unchanged | Present, original bytes |
| public/file.svg | Untracked | Requires further investigation | Preserved locally |
| public/globe.svg | Untracked | Requires further investigation | Preserved locally |
| public/next.svg | Untracked | Requires further investigation | Preserved locally |
| public/test | Untracked | Requires further investigation | Preserved locally |
| public/vercel.svg | Untracked | Requires further investigation | Preserved locally |
| public/window.svg | Untracked | Requires further investigation | Preserved locally |
| requirements.txt | Removed | Duplicate implementation | package-lock.json |
| tsconfig.json | Same | Unchanged | Present, original bytes |

## Additional recovery paths

ScenarioEditor adds typed local editing. lib/validation/education.ts validates chat and commentary. tests/e2e/recovery.spec.ts and tests/integration/coach.test.ts cover the new paths. Phase 01-only support modules remain in place.
