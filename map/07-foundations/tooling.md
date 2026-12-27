---
status: in-progress
stack: [npm scripts]
guidance: 1
---

## Decision

The tools are npm scripts in package.json backed by `scripts/*.mjs`: typecheck ratchet, DB tests, token codegen, seed, rollback rehearsal, auth-template push and image evals. There are no git hooks.

## Tasks

- Make `scripts/push-auth-templates.mjs` take an explicit target. It reads `project_id` from config.toml, which is the production project, so `npm run auth:templates:push` writes production auth config with no explicit target. It does have `--dry-run`.
- Wrap the CI-only steps in npm scripts: the Playwright install and `supabase start -x …`.

## Evidence

- package.json `scripts`; .github/workflows/ci.yml (every other step is an npm script or `scripts/*.mjs`)
- scripts/push-auth-templates.mjs:18-40; scripts/seed-demo.mjs and scripts/rehearse-rollback.mjs refuse non-loopback hosts
