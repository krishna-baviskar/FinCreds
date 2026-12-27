# Staging migration guide

## Current evidence

The configured public-key request to Auth settings returned HTTP 200. Read-only requests for the public schema with limit=0 returned 404 PGRST205 for fc_simulations, fc_insights, fc_limits, credit_reports, credit_accounts, credit_enquiries, credit_payment_history, financial_profiles and credit_score_history. Previous REST root metadata checks required privileged access. The app has no configured management token, direct database connection or linked Supabase CLI here. These responses cannot confirm the intended project, applied migration history, grants or cache freshness.

No remote changes were made. The two SQL files were executed together in disposable PGlite PostgreSQL with synthetic users, authenticated/anon roles and a mock auth.uid(). This verifies SQL and policy behaviour under those roles. It does not exercise hosted authentication or the REST cache.

## Staging procedure

1. After approval, use a separate empty staging project. Confirm the project reference and environment with the operator. Keep credentials in the staging secret store. Take a restorable snapshot for a nonempty project. Never use the production project for this rehearsal.
2. In the staging SQL editor inspect current objects and migration tracking before applying anything.

```sql
select current_database(), current_user,
       to_regclass('supabase_migrations.schema_migrations') as tracker;
select tablename, rowsecurity from pg_tables
where schemaname='public' order by tablename;
select tablename, policyname, cmd from pg_policies
where schemaname='public' order by tablename, policyname;
select table_name, grantee, privilege_type from information_schema.role_table_grants
where table_schema='public' and grantee in ('anon','authenticated')
order by table_name, grantee, privilege_type;
```

If the tracker exists, inspect `select version from supabase_migrations.schema_migrations order by version;`. Compare existing definitions with the repository. Stop on drift, partial application, conflicting functions or unexplained objects. Do not blindly replay these non-idempotent migrations.

3. For a fresh project with CLI migration tracking, install and authenticate the [Supabase CLI v3](https://supabase.com/docs/reference/cli/supabase-db-push) on an authorized workstation. From the repository root in PowerShell, initialize local configuration only if absent. Set STAGING_PROJECT_REF to the verified reference. Review the Target line and dry run before pushing.

```powershell
if (-not (Test-Path supabase/config.toml)) { supabase init }
if ($env:STAGING_PROJECT_REF -notmatch "^[a-z0-9]+$") { throw "Expected a staging project reference" }
supabase migration list --remote=$env:STAGING_PROJECT_REF
supabase db push --remote=$env:STAGING_PROJECT_REF --dry-run
```

Expect 202612270001_foundation.sql then 202612270002_finance.sql, or only the latter when the former is already tracked and verified. Only after the plan is approved run `supabase db push --remote=$env:STAGING_PROJECT_REF`. Do not include seed data. Recheck migration history and the queries above.

4. The six tables use UUIDs, timestamps, exact numeric paise checked for integer values, user ownership and RLS. The report owns accounts and enquiries. Payment rows also reference the account within its report. Score history binds bureau, date and source. Private profile rows are unique per owner. Anonymous access is revoked. Authenticated owners cannot assert trusted provenance. SQL names are snake_case. Application schemas use camelCase. Validate data again at the boundary.
5. Confirm public is an intended exposed schema in the staging Data API and grants match policy. Where a confirmed table remains absent from REST metadata, an authorized staging operator can request a [PostgREST schema cache reload](https://docs.postgrest.org/en/latest/references/schema_cache.html) using `NOTIFY pgrst, 'reload schema';`. A reload cannot create missing tables. Never solve this by granting broad public access.
6. With two synthetic staging accounts, verify independent create, load, update and deletion, denial of cross-owner attachments, invalid paise and verification escalation. Verify no anonymous financial access. Recheck existing simulation save/reload. Compare `supabase gen types --lang typescript --remote=$env:STAGING_PROJECT_REF --schema public` output to the checked-in manually aligned table types before deployment. Keep domain validation for JSON snapshots and restricted fields.
7. On failure stop promotion, preserve diagnostics without credentials or private records, and restore staging from the verified snapshot or use a reviewed forward correction. No production downgrade or destructive rollback is included.
