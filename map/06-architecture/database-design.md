---
status: in-progress
key: true
guidance: 1
---

## Decision

One Supabase Postgres (project `ciojgoozobzbeglwdxcz`), 60 migrations in `supabase/migrations` with `down/` scripts and SQL tests in `supabase/tests`. Workspace is the tenant (ADR-001); brands belong to a workspace (ADR-004) and identity lives as cohesive JSONB on `brands`, with normalised tables for anything listed or permission-checked. Production is at migration 046 (docs/access-architecture/14-deployment-record.md).

Main tables: `workspaces`, `workspace_members`, `brands`, `brand_access`, `brand_people`, `assets`, `brand_folders`, `designs`, `brand_kit_state`, `image_projects`/`image_generation_jobs`, `credit_accounts`/`credit_ledger`/`credit_reservations`, `subscriptions`/`invoices`, `workspace_invitations`, `share_links`, `audit_events`, `profiles`, `user_roles`, `user_preferences`, `account_deletion_requests`.

## Tasks

- [ ] Write one line per main table saying what a row means (docs/target-architecture/03-TARGET-DATABASE.md is a PROPOSAL, not the live schema).
- [ ] Diff production against the migrations (`supabase db diff --linked` or a schema dump) and bring every stray object into a migration. Known stray: `public.early_access` is "provisioned outside this chain" (migration 005 guards on it); check the `email-assets` bucket too.

## Evidence

- supabase/migrations/ (46 tables created; every one gets `ENABLE ROW LEVEL SECURITY` in its migration)
- supabase/tests/*.test.sql (22 suites), scripts/db-test.mjs, scripts/db-test-stock.mjs
- docs/access-architecture/adr/ADR-001…ADR-008
- 3269a128: deployment completed — production at 046
- Fails: production has no object the migrations do not create — `early_access` (supabase/migrations/20260413100000_005_early_access_admin.sql:16).
