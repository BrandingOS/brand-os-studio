---
status: in-progress
guidance: 1
---

## Decision

Cross-identity tests live in SQL: fixture workspaces with several users (owner, admin, member, selected-mode, outsider) attack every table policy; `scripts/threat-model-coverage.mjs` fails if a threat-model attack id has no test.

## Tasks

- Make the CI `db` job actually run and pass (never green since it was added); then show it has blocked a merge.
- Cover the non-table paths: Edge Functions taking ids, Storage object URLs, share links from the public `/i/:token` mount, exports.
- Shrink `supabase/tests/threat-coverage.allow` (ids owned by later plans).

## Evidence

- supabase/tests/039_rls_attacks.test.sql, 021_cross_account_holes.test.sql, 041_share_links.test.sql, 025_image_generation_isolation.test.sql; fixtures/access-cases.json
- docs/access-architecture/07-security-threat-model.md; scripts/threat-model-coverage.mjs
- Fails: runs on every change and has blocked a merge. Checked: `gh run list --workflow=ci.yml`.
