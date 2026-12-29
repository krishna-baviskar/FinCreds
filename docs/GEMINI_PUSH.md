# Gemini and advice notifications

Use synthetic scenarios only. Keep secrets in .env.local and the Vercel project environment. Never commit them or put them in chat. The local file is ignored by Git. Use separate Supabase projects and keys for previews and production.

## Setup

1. Review existing Supabase migration history. Apply missing SQL files in supabase/migrations in order through 202612290001_advice.sql. For an existing project that already has the earlier migrations, run only the new migration once. Check that advice_settings, advice_devices and advice_messages exist. They are server-only and have row-level security enabled.
2. Configure NEXT_PUBLIC_APP_URL with the exact deployed HTTPS origin without a trailing slash. Use http://localhost:3000 for local testing. Set the Supabase Auth site and callback URLs as described in README. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or the existing anon key). Set NEXT_PUBLIC_DEMO=false.
3. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey). Set GEMINI_API_KEY and GEMINI_MODEL (default gemini-3.1-flash-lite). Check model availability and quota for your project.
4. In Supabase project API keys, copy a server secret with service-role access into FINCREDS_COACH_SERVICE_KEY. This key bypasses RLS. Keep it on the server. The coach and advice API use the same project. Without it the basic Gemini routes can respond but advice storage and saved report coaching are unavailable.
5. Set VAPID_SUBJECT to mailto: followed by your monitored contact email. Copy NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and CRON_SECRET from the generated local values into Vercel. To generate a fresh pair on a new machine run npx web-push generate-vapid-keys and use a password manager to generate a separate random 32-byte cron secret. Keep the pair stable across deployments. Key changes require resubscription.
6. Add these settings in Vercel Project Settings ? Environment Variables for Production. Redeploy after changes. Restart npm run dev for local changes. Check that Vercel lists /api/advice/weekly as a Monday job at 04:30 UTC. Allow for scheduling delays. The endpoint requires Authorization Bearer with CRON_SECRET.

## Client integration

The website ends at app download. There is no dashboard or advice inbox on the site. The authenticated POST /api/advice route accepts list, enable, subscribe, remove, read and erase actions. It requires a verified session and the configured application origin. Use a separate authenticated integration for native mobile clients.

Successful Gemini replies and AI-assisted summaries can create inbox entries for opted-in users. Weekly tips are general education generated without personal records. Web Push is best effort and expires stale subscriptions on 404 or 410. Opening a legacy web notification leads to /download. Native device registration, monitoring mobile events and native notification delivery still require mobile integration. The weekly job does not dispatch Guardian payment reminders.
