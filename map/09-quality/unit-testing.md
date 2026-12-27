---
status: in-progress
stack: [Vitest, jsdom, Testing Library]
guidance: 1
---

## Decision

Vitest `unit` project (jsdom) covers pure logic, schemas, stores and Edge Function `_shared` code; ~350 unit files.

## Tasks

- Get CI green: the last `main` run (40081967707, 2026-10-24) failed Tests, Type-check (3 new errors) and Database policies.
- CI only triggers on `main`; work lands by direct push, no PRs since #5, so nothing "blocks a merge". Add branch protection requiring CI.
- Fix the known red test `src/features/brand-kit/data/recolorLogo.test.ts` (CLAUDE.md) and prove the suite is stable across repeated runs.

## Evidence

- vite.config.ts `test.projects` → `unit`; src/test/setup.ts (timer cleanup against flakes)
- Holds: the risky logic named above has tests, including edge cases. Checked: tests for credits/pricing (`supabase/functions/_shared/imageGeneration.test.ts`), access resolver (`src/shared/access/resolve.test.ts`), safeFetch SSRF (`_shared/safeFetch.test.ts`), brand model round-trip.
- Fails: CI blocking a merge. Checked: `gh run list --workflow=ci.yml`; `gh api …/rulesets` → `[]`.
- Fails: repeatable. Checked: CLAUDE.md names a pre-existing failure; last CI Tests job died on "Browser connection was closed".
