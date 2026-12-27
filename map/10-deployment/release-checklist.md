---
status: in-progress
guidance: 1
---

## Decision

The map is the checklist: run `nomiss check` before every `demo` release; the access-architecture runbook is the model for the deploy steps.

## Tasks

- Run `nomiss check` before the next release with nothing missed.
- Add a post-deploy smoke test (more than `/` and `/dashboard` returning 200: sign in, open a brand, export).

## Evidence

- map/MAP.md; docs/access-architecture/12-runbook.md
- Fails: last release ran `nomiss check`. Checked: the map did not exist at the 2026-09-03 release.
