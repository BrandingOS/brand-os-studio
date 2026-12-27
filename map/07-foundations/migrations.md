---
status: in-progress
key: true
stack: [Supabase CLI]
guidance: 1
---

## Decision

There is one migrations folder, `supabase/migrations/` (60 files: Lovable-era uuid names, then `<timestamp>_<NNN>_name.sql` from 001 to 046). Down scripts are in `supabase/migrations/down/`. Unreleased SQL is parked in `supabase/deferred-migrations/` (009 and 010; 009 cannot be applied as written). CI's `db` job rebuilds a fresh database from every migration.

## Tasks

- Diff the schema against production (`supabase db diff --linked`, or a dump comparison). Not done. Spot checks with the anon key show 042–046 objects present (`audit_events`, `plan_entitlements`, `workspace_invitations`, `brand_people()`).
- Fix the DB job. It failed on the last `main` run.
- Move `migrations/down/20260829000000_035_access_enums_and_columns.sql` out. It is a full timestamped name inside `down/`, an easy file to mistake for a forward migration.
- Record the schedules created outside migrations. `purge-deleted-accounts` is called by a dashboard cron that no migration creates.

## Evidence

- `ls supabase/migrations`, supabase/deferred-migrations/README.md
- .github/workflows/ci.yml `db` job; `gh run view` (2026-10-24) → "Run the SQL suites" failed
