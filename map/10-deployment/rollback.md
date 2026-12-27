---
status: in-progress
guidance: 1
---

## Decision

App: revert the Cloudflare deploy (dashboard rollback, or fast-forward `demo` to the previous SHA). Database: `down/` files in reverse, then the backup; the point of no return is the first accepted invitation or share link.

## Tasks

- Try a Cloudflare Pages rollback once and record it; a fast-forward cannot go backwards, so write the exact command (force-push `demo` or dashboard "Rollback").
- Write the Edge Function rollback (redeploy from the previous commit).

## Evidence

- docs/access-architecture/12-runbook.md "The rollback point", "If it goes wrong"; supabase/migrations/down/
- Holds (DB): tried. Checked: `npm run rehearse:rollback` 12 up → 12 down → 12 up on 2026-09-03 (12-runbook.md).
- Holds: last release's migrations work with the previous code. Checked: 12-runbook.md §8 table.
- Fails: app and functions rollback tried. Checked: no record in docs.
