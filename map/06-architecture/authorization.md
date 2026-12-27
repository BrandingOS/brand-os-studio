---
status: in-progress
guidance: 2
---

## Decision

Workspace is the tenant; roles (owner/admin/editor/viewer/guest, ADR-002) map to capabilities with per-member overrides (ADR-003), resolved in SQL by `has_capability` / `brands_with_capability`. Every table has RLS on; state that policies cannot express goes through SECURITY DEFINER RPCs that check a capability first; every service-role Edge Function starts with `requireCaller`/`requireCapability`/`requireCronSecret`. The client is UX only. Live in production since migration 039–046.

## Tasks

- [ ] Close the three deferred threat ids in `supabase/tests/threat-coverage.allow`: A4 (cross-brand storage object, signed URLs 7 days), A21 (Realtime leak), A33 (`ai-generate-image` project/design IDOR) — each needs a live-client test.
- [ ] Run the cross-tenant suite against production (or a prod-shaped copy) as one test user trying another's ids through REST, RPC, functions and storage.

## Evidence

- supabase/migrations/20260829040000_039_rls_rewrite.sql, 038_capabilities.sql, 041_share_links.sql
- supabase/tests/039_rls_attacks.test.sql (+ 021, 025, 037–046 suites)
- supabase/functions/__tests__/serviceRoleGates.test.ts (asserts a gate before every `createServiceClient(`)
- `node scripts/threat-model-coverage.mjs` → "37 ids, 34 covered, 3 deferred"
- Holds: Every table clients can reach has data-layer access rules on. Checked: every `CREATE TABLE` in supabase/migrations has a matching `ENABLE ROW LEVEL SECURITY` (scripted compare, 46 tables) — migrations only; production not diffed (see database-design).
- docs/access-architecture/03-authorization-model.md, adr/ADR-001…003
