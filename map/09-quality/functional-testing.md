---
status: in-progress
guidance: 1
---

## Decision

Manual passes exist as ad-hoc QA reports and per-feature "manual test matrix" docs, not a release script.

## Tasks

- Confirm with the user: is there a manual pass before each `demo` release, and where is it recorded?
- Write one release test script covering the shipped features; record a pass on the release build with failures linked to bugs.

## Evidence

- docs/EPIC-6-PLUS-QA-REPORT.md (2026-04-01, bug ids B1–B5); docs/brand-board/README.md (manual test matrix); QA ids in CLAUDE.md (SET-01, DSN-01, ONB-09)
- Fails: a recorded pass on the last release build (demo → edf8982b, 2026-09-03). Checked: docs/access-architecture/14-deployment-record.md records only smoke checks (`/` and `/dashboard` 200).
