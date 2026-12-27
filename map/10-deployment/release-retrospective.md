---
status: in-progress
guidance: 1
---

## Decision

One real retrospective exists: the 2026-09-03 access-architecture deployment record, written as it went, whose findings changed the runbook.

## Tasks

- Keep one per major release; track its open items (cron functions not invoked, `Demo Smoke Brand`, `my_brand_access` latency) somewhere they get closed.

## Evidence

- Holds: the last major release has a record. Checked: docs/access-architecture/14-deployment-record.md.
- Holds: a checklist change came from it. Checked: same file "Corrected in 12-runbook.md §1" and 12-runbook.md §5 "Six, not five … missing from this list until 2026-09-03".
- Fails: every change it named is done or tracked. Checked: its "Open items" 1–3 have no tracker entry (`gh issue list`).
