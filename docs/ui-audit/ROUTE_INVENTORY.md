# App Router inventory

| URL | Entry and access | Workflow and evidence |
| --- | --- | --- |
| / | app/page.tsx, verified session | Redirects to /login when anonymous. Reads saved simulations, report index and scenario revisions. ReportCenter, Simulator, DecisionPanel and Dashboard. Source and demo equivalents only |
| /login | public | Email and password, expired link alert, reset and signup, conditional demo link. login and error |
| /signup | public | Email, password and confirmation, return link. signup |
| /reset | public | Request link by email. reset |
| /reset?update | same page | New password UI, no token consumed or account changed. reset-update |
| /demo | feature flag | Practice coach, simulator, financial profiles, decisions, synthetic import and dashboard. No live account |

No bracket routes, distinct module URLs or separate public landing/onboarding page. Root is dynamically rendered. app/layout.tsx supplies en-IN and footer. /icon.svg is a static asset. Callback and API handlers below are not pages. No private reads were attempted with manufactured credentials.

| Handler | Source entry |
| --- | --- |
| /api/analyze-scenario | app/api/analyze-scenario/route.ts |
| /api/chat | app/api/chat/route.ts |
| /api/generate-action-plan | app/api/generate-action-plan/route.ts |
| /api/generate-analysis | app/api/generate-analysis/route.ts |
| /api/generate-risk-analysis | app/api/generate-risk-analysis/route.ts |
| /auth/callback | app/auth/callback/route.ts |
| /api/ai/coach | app/api/ai/coach/route.ts |
| /api/credit/diagnosis | app/api/credit/diagnosis/route.ts |
| /api/credit/plans | app/api/credit/plans/route.ts |
| /api/credit/reports | app/api/credit/reports/route.ts |
| /api/finance/guardian | app/api/finance/guardian/route.ts |
| /api/finance/loan-readiness | app/api/finance/loan-readiness/route.ts |
| /api/finance/simulate | app/api/finance/simulate/route.ts |
| /api/finance/stress-test | app/api/finance/stress-test/route.ts |
| /api/finance/repayment/compare | app/api/finance/repayment/compare/route.ts |
| /api/finance/repayment/optimize | app/api/finance/repayment/optimize/route.ts |

## Screenshot index

Each link is one viewport, not a full scroll export. All non-authentication states are on /demo.

| State | 360 | 390 | 768 | 1024 | 1440 | 1920 |
| --- | --- | --- | --- | --- | --- | --- |
| approval | [view](screenshots/before/approval-360.jpg) | [view](screenshots/before/approval-390.jpg) | [view](screenshots/before/approval-768.jpg) | [view](screenshots/before/approval-1024.jpg) | [view](screenshots/before/approval-1440.jpg) | [view](screenshots/before/approval-1920.jpg) |
| calendar | [view](screenshots/before/calendar-360.jpg) | [view](screenshots/before/calendar-390.jpg) | [view](screenshots/before/calendar-768.jpg) | [view](screenshots/before/calendar-1024.jpg) | [view](screenshots/before/calendar-1440.jpg) | [view](screenshots/before/calendar-1920.jpg) |
| chart | [view](screenshots/before/chart-360.jpg) | [view](screenshots/before/chart-390.jpg) | [view](screenshots/before/chart-768.jpg) | [view](screenshots/before/chart-1024.jpg) | [view](screenshots/before/chart-1440.jpg) | [view](screenshots/before/chart-1920.jpg) |
| coach | [view](screenshots/before/coach-360.jpg) | [view](screenshots/before/coach-390.jpg) | [view](screenshots/before/coach-768.jpg) | [view](screenshots/before/coach-1024.jpg) | [view](screenshots/before/coach-1440.jpg) | [view](screenshots/before/coach-1920.jpg) |
| confirmed | [view](screenshots/before/confirmed-360.jpg) | [view](screenshots/before/confirmed-390.jpg) | [view](screenshots/before/confirmed-768.jpg) | [view](screenshots/before/confirmed-1024.jpg) | [view](screenshots/before/confirmed-1440.jpg) | [view](screenshots/before/confirmed-1920.jpg) |
| custom | [view](screenshots/before/custom-360.jpg) | [view](screenshots/before/custom-390.jpg) | [view](screenshots/before/custom-768.jpg) | [view](screenshots/before/custom-1024.jpg) | [view](screenshots/before/custom-1440.jpg) | [view](screenshots/before/custom-1920.jpg) |
| dashboard | [view](screenshots/before/dashboard-360.jpg) | [view](screenshots/before/dashboard-390.jpg) | [view](screenshots/before/dashboard-768.jpg) | [view](screenshots/before/dashboard-1024.jpg) | [view](screenshots/before/dashboard-1440.jpg) | [view](screenshots/before/dashboard-1920.jpg) |
| demo | [view](screenshots/before/demo-360.jpg) | [view](screenshots/before/demo-390.jpg) | [view](screenshots/before/demo-768.jpg) | [view](screenshots/before/demo-1024.jpg) | [view](screenshots/before/demo-1440.jpg) | [view](screenshots/before/demo-1920.jpg) |
| dispute | [view](screenshots/before/dispute-360.jpg) | [view](screenshots/before/dispute-390.jpg) | [view](screenshots/before/dispute-768.jpg) | [view](screenshots/before/dispute-1024.jpg) | [view](screenshots/before/dispute-1440.jpg) | [view](screenshots/before/dispute-1920.jpg) |
| error | [view](screenshots/before/error-360.jpg) | [view](screenshots/before/error-390.jpg) | [view](screenshots/before/error-768.jpg) | [view](screenshots/before/error-1024.jpg) | [view](screenshots/before/error-1440.jpg) | [view](screenshots/before/error-1920.jpg) |
| floating | [view](screenshots/before/floating-360.jpg) | [view](screenshots/before/floating-390.jpg) | [view](screenshots/before/floating-768.jpg) | [view](screenshots/before/floating-1024.jpg) | [view](screenshots/before/floating-1440.jpg) | [view](screenshots/before/floating-1920.jpg) |
| guardian | [view](screenshots/before/guardian-360.jpg) | [view](screenshots/before/guardian-390.jpg) | [view](screenshots/before/guardian-768.jpg) | [view](screenshots/before/guardian-1024.jpg) | [view](screenshots/before/guardian-1440.jpg) | [view](screenshots/before/guardian-1920.jpg) |
| lab | [view](screenshots/before/lab-360.jpg) | [view](screenshots/before/lab-390.jpg) | [view](screenshots/before/lab-768.jpg) | [view](screenshots/before/lab-1024.jpg) | [view](screenshots/before/lab-1440.jpg) | [view](screenshots/before/lab-1920.jpg) |
| loan | [view](screenshots/before/loan-360.jpg) | [view](screenshots/before/loan-390.jpg) | [view](screenshots/before/loan-768.jpg) | [view](screenshots/before/loan-1024.jpg) | [view](screenshots/before/loan-1440.jpg) | [view](screenshots/before/loan-1920.jpg) |
| login | [view](screenshots/before/login-360.jpg) | [view](screenshots/before/login-390.jpg) | [view](screenshots/before/login-768.jpg) | [view](screenshots/before/login-1024.jpg) | [view](screenshots/before/login-1440.jpg) | [view](screenshots/before/login-1920.jpg) |
| payment | [view](screenshots/before/payment-360.jpg) | [view](screenshots/before/payment-390.jpg) | [view](screenshots/before/payment-768.jpg) | [view](screenshots/before/payment-1024.jpg) | [view](screenshots/before/payment-1440.jpg) | [view](screenshots/before/payment-1920.jpg) |
| plan | [view](screenshots/before/plan-360.jpg) | [view](screenshots/before/plan-390.jpg) | [view](screenshots/before/plan-768.jpg) | [view](screenshots/before/plan-1024.jpg) | [view](screenshots/before/plan-1440.jpg) | [view](screenshots/before/plan-1920.jpg) |
| profile | [view](screenshots/before/profile-360.jpg) | [view](screenshots/before/profile-390.jpg) | [view](screenshots/before/profile-768.jpg) | [view](screenshots/before/profile-1024.jpg) | [view](screenshots/before/profile-1440.jpg) | [view](screenshots/before/profile-1920.jpg) |
| report | [view](screenshots/before/report-360.jpg) | [view](screenshots/before/report-390.jpg) | [view](screenshots/before/report-768.jpg) | [view](screenshots/before/report-1024.jpg) | [view](screenshots/before/report-1440.jpg) | [view](screenshots/before/report-1920.jpg) |
| reset | [view](screenshots/before/reset-360.jpg) | [view](screenshots/before/reset-390.jpg) | [view](screenshots/before/reset-768.jpg) | [view](screenshots/before/reset-1024.jpg) | [view](screenshots/before/reset-1440.jpg) | [view](screenshots/before/reset-1920.jpg) |
| reset-update | [view](screenshots/before/reset-update-360.jpg) | [view](screenshots/before/reset-update-390.jpg) | [view](screenshots/before/reset-update-768.jpg) | [view](screenshots/before/reset-update-1024.jpg) | [view](screenshots/before/reset-update-1440.jpg) | [view](screenshots/before/reset-update-1920.jpg) |
| score | [view](screenshots/before/score-360.jpg) | [view](screenshots/before/score-390.jpg) | [view](screenshots/before/score-768.jpg) | [view](screenshots/before/score-1024.jpg) | [view](screenshots/before/score-1440.jpg) | [view](screenshots/before/score-1920.jpg) |
| signup | [view](screenshots/before/signup-360.jpg) | [view](screenshots/before/signup-390.jpg) | [view](screenshots/before/signup-768.jpg) | [view](screenshots/before/signup-1024.jpg) | [view](screenshots/before/signup-1440.jpg) | [view](screenshots/before/signup-1920.jpg) |
| strategies | [view](screenshots/before/strategies-360.jpg) | [view](screenshots/before/strategies-390.jpg) | [view](screenshots/before/strategies-768.jpg) | [view](screenshots/before/strategies-1024.jpg) | [view](screenshots/before/strategies-1440.jpg) | [view](screenshots/before/strategies-1920.jpg) |
| stress | [view](screenshots/before/stress-360.jpg) | [view](screenshots/before/stress-390.jpg) | [view](screenshots/before/stress-768.jpg) | [view](screenshots/before/stress-1024.jpg) | [view](screenshots/before/stress-1440.jpg) | [view](screenshots/before/stress-1920.jpg) |
