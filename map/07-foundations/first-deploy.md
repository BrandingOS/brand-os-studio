---
status: in-progress
stack: [Cloudflare Pages]
guidance: 1
---

## Decision

Cloudflare Pages (`demo` project, root `.`) builds the `demo` branch on every push and serves it at https://demo.brandingos.ai, with `demo-25t.pages.dev` as a fallback and `demo-b` as a twin. A release is `git push origin origin/main:refs/heads/demo`. Cloudflare does the build; no laptop is involved.

## Tasks

- Ask Hamza (product owner; 2026-12-22): who owns the hosting accounts and can a second person reach each (same as 10-deployment/accounts-and-access).
- Decide whether a merge to `main` should deploy. Today it does not: `demo` is moved by hand, and was last moved on 2026-09-03 (edf8982b), while `main` is at 2026-10-24.
- Confirm with the user: which accounts own the Cloudflare Pages projects, the Supabase project, Resend and the `brandingos.ai` DNS, and whether a second person can reach each one.

## Evidence

- `curl https://demo.brandingos.ai/` → 200 over HTTPS
- CLAUDE.md "Demo environment" and "One deploy, two documents"; functions/_middleware.ts
- `git log -1 origin/demo` → edf8982b 2026-09-03; `git log -1 origin/main` → c2f0ecf5 2026-10-24
