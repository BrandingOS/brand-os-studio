---
status: in-progress
guidance: 1
---

## Decision

`docs/access-architecture/07-security-threat-model.md` names actors, assets (tenant data, credits, storage objects, invite/share tokens, audit integrity), five trust boundaries (PostgREST+RLS, SECURITY DEFINER RPCs, service-role Edge Functions, storage policies, hostile client) and 37 attacks, each mapped to a control and a test id. `npm run threat:coverage` fails when an id has no test: 34 covered, 3 deferred with reasons (`supabase/tests/threat-coverage.allow`).

## Tasks

- [ ] Add the boundaries the access model does not cover: `scan-website` fetching attacker-chosen URLs (SSRF, prompt injection into the digest), `stripe-webhook` (signature, replay), AI vendors receiving brand material, the anon `early_access` insert, the Pages middleware, and the local-build env leak (see security-and-privacy).
- [ ] Close or formally accept A4, A21, A33.
- [ ] Re-check the model against the current architecture after 046 (written 2026-08-29; website import landed 2026-09-06).

## Evidence

- docs/access-architecture/07-security-threat-model.md, 09-test-plan.md §9
- scripts/threat-model-coverage.mjs → "threat model: 37 ids, 34 covered, 3 deferred"
- supabase/functions/__tests__/serviceRoleGates.test.ts
- Holds: Each top threat links to the task, test or decision that mitigates it. Checked: 07 §2 table + coverage script (for the access threats only).
