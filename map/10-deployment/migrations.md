---
status: in-progress
guidance: 1
---

## Decision

Timestamped SQL migrations in `supabase/migrations` with a `down/` file each, applied by hand (`supabase db push --include-all`) after a production read-only preflight; the expand-first order (DB before app) is argued in the runbook and the ladder 035→046 was rehearsed up/down/up with data checks.

## Tasks

- Apply migrations from a pipeline rather than a laptop.
- Before the next release, list migrations on `main`/this branch not yet in production (production recorded at 046, 2026-09-03).

## Evidence

- docs/access-architecture/12-runbook.md §1–3, §8; 14-deployment-record.md; scripts/rehearse-rollback.mjs
- Fails: applied by the pipeline. Checked: 14-deployment-record.md "supabase db push --include-all … exit 0" (manual).
- Holds: previous code version still worked against it. Checked: 12-runbook.md §8 "Why the database can go first" table.
- n/a: no installed app builds.
