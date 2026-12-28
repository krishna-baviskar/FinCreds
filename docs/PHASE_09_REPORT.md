# phase 09 report

## Release decision

The consumer interface and local guided demo are implemented. Live release is blocked by the existing Supabase PGRST205 issue. No remote migrations, production financial data or credentials were used. No PWA work was started.

## Revision history

Work began on phase-09/interactive-landing at 6cdfc12 with an extensive uncommitted implementation. A dedicated phase-09/consumer-companion branch captured the existing application and before images in ee94ecf. Unrelated local files, the ZIP, generated declarations and older preview folders were left alone.

| Revision | Scope |
|---|---|
| b845951 | Validated financial views, shared sample inputs, affordability and principal tests |
| 02c9e95 | Home, consumer destinations, score, alerts, goals, plan, coach and Guardian |
| 58c1873 | Budget edits, tracker, context handoff, responsive refinements and regression coverage |
| 2925f66 | Reverse ledger entries invalidate the linked tracker record. Calendar reminders reflect remaining obligations |
| 7723e30 | Product copy, privacy links and landing tour positioning |

Use git log from ee94ecf to see the evidence and documentation commit as well. The application diff preserved the original APIs, migrations, server authentication, financial engines, 53 tool registry and approvals. The snapshot includes work already present before this request. The baseline for evaluating the redesign is ee94ecf.

## What changed

The shell now prioritises Home, My Credit, Improve My Score, My Money, AI Credit Coach and Protect My Credit. It includes search, keyboard shortcuts, a five-destination mobile dock, alerts, preferences, milestones and Advanced Tools. Existing fragments still open training and specialist tools. The dashboard shows an observed score or an empty state, next action, account evidence, financial summary, report factors and a journey. BudgetCheck and the previous goal shortcuts remain available under progressive disclosure.

Companion, Score and Dock compose the new pages. The seven-step setup accepts a goal and optional target, links to manual entry and supports editing sample monthly inputs. The shared sample decision powers the budget, principal preview, Guardian, action board and coach. Selecting a different profile resets local work. The guided synthetic fixture displays 652 on a 300–900 range and a ₹2,000 balance on a ₹5,000 limit. It has ₹2,000 left after monthly outgoings. The explicit sample update shows later usage of 0% without a score increase. The user record, lender observation and later report are distinct.

The sample plan uses the existing hybrid draft and approval path. Temporary intended payments remain separate from generated plan actions. A recorded sample card payment is allocated in Guardian. The later sample report is an explicit comparison, not a live data refresh. Summary figures continue to show the original dated report. See [walkthrough](USER_JOURNEY.md), [profile design](UNIFIED_FINANCIAL_PROFILE.md), [verification](PAYMENT_VERIFICATION_TRACKER.md), [parity](FEATURE_PARITY_MATRIX.md) and [staging](PHASE_09_STAGING.md).

The landing page kept its composition, interactive previews and adapted React Bits BlurText. MotionSites guided the CTA and tour refinement. Login and signup retain their working form integrations and add a privacy destination. Motion is used for brief transitions. No new animation dependency was added. The gauge renders the reported number without counting upward. Unslop review prompted larger decision headings, fewer duplicated blocks, a clearer mobile hierarchy and fixes to overlay and summary contrast.

## Verification

| Check | Outcome |
|---|---|
| Baseline | 164 Vitest tests, 39 Playwright cases |
| Updated Vitest | 167 passed across 28 files, including 16 integration cases across 13 files and 151 unit cases |
| Coach | 37 deterministic and mocked evaluations passed. All 53 handlers smoke tested |
| Playwright | 42 passed on one worker in 2.3 minutes |
| Types and build | tsc --noEmit and production Next build passed |
| ESLint | Passed with temporary Playwright results ignored |
| npm audit | Zero known vulnerabilities reported at check time |

Early runs exposed an invalid calendar timestamp on opening a prepared ledger, a duplicate demo label, a hidden coach form, a tour scroll alignment issue and an overlay covering chat on mobile. These were corrected before the full passing run. After the full run, a final reconciliation fix passed all five targeted Guardian and companion tests including reversal. Existing test interactions were updated to use the mobile menu, select the prior stress fixture and expand the budget controls. No tests were removed. Hidden inherited Recharts panels can still emit dimension warnings while inactive.

See the [visual review](VISUAL_REGRESSION_REPORT.md) and [accessibility notes](ACCESSIBILITY_REPORT.md). Tests use Chrome with local synthetic inputs. Passing tests do not verify live accounts, independently confirmed payments, provider credentials, regulatory compliance or a five-second comprehension target.

## Remaining scope

- The new profile-wide demo is local. The hosted consumer experience uses the validated summary and delegates authenticated writes, plans, disputes and report-specific coaching to the existing report tools. Those flows have not been verified against a hosted schema. The specialist labs still expose separate teaching examples.
- The new onboarding, target, alerts, review flags, temporary plan entry and tracker are session UI. They are not a cross-device record. No sensitive tracker data is stored in browser storage. Theme and pre-existing shortcut preferences can persist locally.
- Score history currently compares the latest and eligible prior report plus a fixed later synthetic observation. It has no arbitrary range picker. Multi-period streaks, historical monthly rollups, personalized names and full historical search across AI threads are incomplete.
- Most recommendations use deterministic evidence and conservative affordability checks. The guided preview models principal only. Interest savings, amortisation, full planning and stress scenarios remain in specialist tools. The next action is rule based and does not reconcile every saved plan, dispute and external event.
- The public site received a focused refinement, not a full palette change. Some older tools retain their original vocabulary and styling. Full dark variants across marketing and authentication, exhaustive screen-reader verification, real-device testing and field performance data remain open.
- No real PDF processing, OCR, payment processing, credit bureau retrieval, independent verification or outbound reminders were enabled. No live AI evaluation or account sign-in was performed.
