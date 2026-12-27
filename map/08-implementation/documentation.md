---
status: in-progress
guidance: 2
---

## Decision

The real project documentation is the root `CLAUDE.md` (architecture, rules, gotchas), `docs/BRANCHING.md`, and per-feature READMEs and specs under `docs/` and `src/features/*/README.md`. `README.md` is still the Lovable template.

## Tasks

- Rewrite README.md:
  - setup (Node version, both installs, local Supabase, Playwright)
  - deploy (the `demo` fast-forward, Cloudflare Pages, Edge Function deploys and secrets)
  - links to CLAUDE.md, docs/BRANCHING.md, docs/ux-redesign/, docs/phase-2/ runbooks
- Describe every variable in the example env files, server secrets included (see env-and-secrets).
- Prune or index `docs/` (274 files). It mixes current runbooks with superseded plans.

## Evidence

- README.md ("Welcome to your Lovable project", deploy = "Share → Publish"); CLAUDE.md; docs/
