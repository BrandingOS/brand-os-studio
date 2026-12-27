---
status: in-progress
guidance: 2
---

## Decision

No backup setup is visible in the repo. One manual dump (`prod-data-2.sql`, public + auth) was taken before the 2026-09-03 migration; the project appears to be on the free tier.

## Tasks

- Ask Hamza (he holds the Supabase account; Nedal does not know, 2026-12-22): which plan, and are daily backups / PITR on?
- Add a scheduled dump of the database AND the Storage buckets to a location outside the Supabase account and region.
- Write the retention period down and match it in the privacy policy (§4 Data Retention).
- Alert on a failed backup job, and test it once.

## Evidence

- docs/access-architecture/14-deployment-record.md "Recovery point: prod-data-2.sql"
- .github/workflows/supabase-keepalive.yml (free-tier rationale); no backup workflow in .github/workflows
