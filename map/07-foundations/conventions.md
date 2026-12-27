---
status: in-progress
stack: [ESLint, typescript-eslint, TypeScript]
guidance: 1
---

## Decision

The tools are ESLint (flat config with typescript-eslint, react-hooks and a Fabric import boundary) and TypeScript in loose mode (`strict: false`, `noImplicitAny: false`). A ratchet (`npm run typecheck:ci` against `.typecheck-baseline.txt`, 289 entries) fails only on new type errors. Commits follow `feat(scope)` / `fix(scope)` / `refine(scope)`. There is no formatter.

## Tasks

- Choose a formatter (Prettier or Biome), or decide not to have one.
- Add a reason to each of the 92 `eslint-disable` comments in `src/`. None carries a `-- reason`.
- Re-freeze the type baseline. CLAUDE.md says 321, the file has 289, and the ratchet reports "289 fewer than baseline".
- Get CI green. The last `main` run (2026-10-24) failed lint/typecheck, tests and the DB suite (see ci-foundations).
- Make the ratchet fail when `tsc` cannot run. See ci-foundations.

## Evidence

- eslint.config.js, tsconfig.app.json:18-21, scripts/typecheck-ratchet.mjs
- `grep -rn eslint-disable src` → 92, none with a reason
