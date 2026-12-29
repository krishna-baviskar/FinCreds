# Gemini and advice notifications

Use synthetic scenarios only. Keep secrets in .env.local and the Vercel project environment. Never commit them or put them in chat. The local file is ignored by Git. Use separate Supabase projects and keys for previews and production.

## Setup

1. Review existing Supabase migration history. Apply missing SQL files in supabase/migrations in order through 202612290001_advice.sql. For an existing project that already has the earlier migrations, run only the new migration once. Check that advice_settings, advice_devices and advice_messages exist. They are server-only and have row-level security enabled.
2. Configure NEXT_PUBLIC_APP_URL with the exact deployed HTTPS origin without a trailing slash. Use http://localhost:3000 for local testing. Set the Supabase Auth site and callback URLs as described in README. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or the existing anon key). Set NEXT_PUBLIC_DEMO=false.
3. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey). Set GEMINI_API_KEY and GEMINI_MODEL (default gemini-3.1-flash-lite). Check model availability and quota for your project.
4. In Supabase project API keys, copy a server secret with service-role access into FINCREDS_COACH_SERVICE_KEY. This key bypasses RLS. Keep it on the server. The coach and advice API use the same project. Without it the basic Gemini routes can respond but advice storage and saved report coaching are unavailable.
5. Set VAPID_SUBJECT to mailto: followed by your monitored contact email. Copy NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and CRON_SECRET from the generated local values into Vercel. To generate a fresh pair on a new machine run npx web-push generate-vapid-keys and use a password manager to generate a separate random 32-byte cron secret. Keep the pair stable across deployments. Key changes require resubscription.
6. Add these settings in Vercel Project Settings ? Environment Variables for Production. Redeploy after changes. Restart npm run dev for local changes. Check that Vercel lists /api/advice/weekly as a Monday job at 04:30 UTC. Allow for scheduling delays. The endpoint requires Authorization Bearer with CRON_SECRET.

## Verify with a synthetic account in the local development lab

The production website ends at app download. The following dashboard controls require npm run dev with FINCREDS_SYNTHETIC_LAB=true. Web Push subscriptions do not register native mobile devices.

- Sign in, open /dashboard#alerts and enable the advice inbox. Enable device alerts separately and grant permission. On iOS use the installed Home Screen app. Use a personal browser profile. Subscription endpoints and keys are stored until removal or expiration. Disable device alerts before leaving a shared device.
- Ask a simulation chat question or opt into Gemini assistance in the saved report coach. Only successful Gemini replies and AI-assisted summaries create entries. A deterministic fallback does not. The inbox shows the latest 30. Reopen it to refresh. Tap the generic device alert to open the inbox. Mark the entry read, then check that another account cannot see it.
- Weekly tips are optional and shared general education generated without user records. The cron deduplicates per user and UTC date. Guardian payment reminders retain their existing in-app behavior. Advice pushes are immediate and independent of Guardian quiet hours.
- Disable device alerts to keep only the inbox. Disable and clear advice deletes all saved advice and device registrations for the account. Saved coach conversations are separate.
- Push is best effort. Expired endpoints are removed on 404 or 410. There is no durable retry queue. Monitor function duration and failures before scaling weekly sends beyond a small audience.
