# Phase 04 staging checklist

The previous read-only check found PGRST205 on sampled financial and simulation tables. A public key cannot verify migration history. No new database URL, management credentials or configuration were supplied. No repeated remote requests, deployments or hosted writes were made.

1. With deployment approval, confirm the separate staging project and backup. Follow [the migration guide](DATABASE_MIGRATION_GUIDE.md) for migration history and dry run. Use a migration role with schema, table, policy, index and function creation privileges. Stop on drift.
2. Apply missing versions in order 202612270001_foundation, 202612270002_finance, 202612270003_decisions and 202612270004_projections. Verify the [Phase 03 objects and indexes](PHASE_03_STAGING.md) first. Also verify financial_scenarios, scenario_history, scenario_branches, owner/report and parent foreign keys, and fc_save_projection(uuid,jsonb,uuid,jsonb,jsonb).
3. Verify RLS, own_read for authenticated owners, no table DML grants to client roles, no anonymous RPC execution and authenticated execution of fc_hit, fc_decision_input and fc_save_projection. Verify public schema exposure and cache visibility with authenticated zero-row reads and RPC discovery. If objects exist in SQL but are absent in REST, check project reference, grants and schema cache before an approved reload. Keep RLS enabled.
4. Use two synthetic staging identities. Check sign-in, session refresh, sign-out and anonymous rejection. Create separate source reports and profiles. As A run without saving and verify row counts unchanged. Save, reload, branch, edit, and reload the original. Verify exact JSON, engine version, parent ID and revision. Check both current reports remain unchanged.
5. As B verify no A records are visible, report and saved IDs fail, and a foreign parent cannot be attached. Repeat in reverse. Check stale snapshots, invalid parents and direct writes leave counts unchanged. Verify prior dashboard, decision and educational saves. Record results before release.

Local substitute is npm run test -- tests/integration. Staging remains unverified.
