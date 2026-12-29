# FinCreds engagement rollout

After authentication, /download opens Finny for visitors without a saved profile start date. Completing the questions saves the profile and opens the app download options. Skipping goes directly to downloads without saving. Returning users can review answers. Production redirects authenticated /dashboard visits to /download and disables /demo. For local synthetic review, enable NEXT_PUBLIC_DEMO and open /demo#setup in development.

The onboarding estimate is self-entered. Required payments must include the minimums entered on individual accounts. Blank costs keep the estimate unavailable. A saved report takes precedence. The simulator needs a report and checks the lower of the available amount and personal ceiling.

## Release checks

The new table in supabase/migrations/202612280001_engagement.sql is required for cross-session persistence. Do not enable production rollout until the existing schema cache issue is resolved and migrations are reviewed. With two isolated staging accounts, verify that each can read, update and clear only its own data. Verify that rejecting a write displays the session-only warning. Exercise signup, login, deep links, reload, logout and account switching on a shared device.

The profile stores setup answers, review dates, settings and one current-report tracker. Saving a different plan replaces the tracker. A new report does not inherit a payment from an older report. Payment references stay in memory. Report comparison requires a comparable earlier report. A lower balance alone cannot confirm a payment.

Reminders are in-app. Calendar and monthly checks are user attestations. The monthly check uses a rolling 30-day interval. The comparison uses the two latest eligible reports, which may be more or less than a month apart. No external payment confirmation or bureau feed is enabled.

## Usability validation

With consent, observe first-time users on a phone and a desktop. Ask them to identify the next move within five seconds, finish setup and find a useful recommendation within three minutes, and reach core tools within two taps. Record elapsed times and navigation issues without collecting financial inputs. These are targets pending real-user validation.
