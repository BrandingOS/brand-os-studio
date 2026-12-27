---
status: in-progress
guidance: 1
---

## Decision

Bugs are tracked loosely: QA bug ids live in docs and CLAUDE.md, GitHub Issues has 4 stale items (April), and nothing from users or error tracking feeds a tracker.

## Tasks

- Confirm with the user: where do bugs go (GitHub Issues, a board, chat)?
- Give each open bug a severity and an outcome; close or update issues #2–#4.
- Check no blocker is open before the next `demo` release.

## Evidence

- `gh issue list --state all`: #2 security/deferred, #3 bug/blocking-phase-3.5, #4 audit — all opened 2026-04-27, still open.
- docs/EPIC-6-PLUS-QA-REPORT.md
