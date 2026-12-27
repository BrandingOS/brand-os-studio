---
status: in-progress
stack: [GitHub Actions]
guidance: 1
---

## Decision

On push to `main` and on PRs into `main`, GitHub Actions `ci.yml` runs three jobs:

- quality: lint, the typecheck ratchet, then build
- test: Vitest unit and browser projects, with Playwright Chromium
- db: `supabase start`, then the SQL policy suites and threat-model coverage

`supabase-keepalive.yml` pings production every 3 days.

## Tasks

- Get `main` green. The last CI run on `main` (2026-10-24) failed in all three jobs: the typecheck ratchet, "Run tests" and "Run the SQL suites". No CI run has happened since.
- Run CI on the branches work actually happens on. Pushes to `comeback-merge`, `demo` and other branches trigger nothing. Only `main` and PRs into it do.
- Make the checks block a merge (needs branch protection; see branching).
- Make the ratchet fail when `tsc` cannot run. `scripts/typecheck-ratchet.mjs` treats any output with no error lines as zero errors. Measured: on this machine (no `node_modules`), `npx tsc` resolved to something other than TypeScript, and the ratchet printed "✓ No new type errors, 0/289".
- Prove it with a test PR that has a lint error, a type error and a failing test.

## Evidence

- .github/workflows/ci.yml, .github/workflows/supabase-keepalive.yml
- `gh run list --workflow ci.yml` → 2026-10-24 main: failure; `gh run view` → failed steps named above
- a6cfe497: Playwright install + portable baseline
