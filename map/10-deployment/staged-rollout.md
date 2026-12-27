---
status: not-started
guidance: 1
---

## Decision

None: every release is a fast-forward of `demo` and goes to all users at once. `demo-b` builds the same branch, so it is not a canary.

## Tasks

- Decide whether it matters at the current user count (13 users, 2026-09-03); if yes, use a preview alias or `demo-b` on a lagging branch as the canary, with written halt criteria.

## Evidence

- docs/BRANCHING.md; CLAUDE.md "demo-b … rebuilds too"; 14-deployment-record.md (users 13)
