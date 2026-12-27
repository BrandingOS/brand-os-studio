---
status: in-progress
guidance: 1
---

## Decision

Deployables, as far as the repo shows:

| deployable | runs on | ships by |
|---|---|---|
| SPA + embedded landing + `functions/_middleware.ts` | Cloudflare Pages `demo` (demo.brandingos.ai, fallback demo-25t.pages.dev) | auto-build on push to `demo` |
| same, twin | Pages `demo-b` | same branch, not canonical |
| standalone landing | Pages, root `landingpage/` → brandingos.ai | unknown branch |
| `dev`, `x` builds | Cloudflare projects not identified | push to those branches |
| Postgres schema (60 migrations) | Supabase `ciojgoozobzbeglwdxcz`, eu-central-1 | by hand: `supabase db push` |
| 16 Edge Functions | Supabase | by hand: `supabase functions deploy …` |
| pg_cron jobs (3) | Supabase | by hand, SQL in docs/access-architecture/12-runbook.md §4 |
| auth email templates, SMTP | Supabase auth config | `npm run auth:templates:push` / dashboard |
| keep-alive ping | GitHub Actions schedule | default branch |

## Tasks

- Write this list where a second person can use it (where it runs, ship command, rollback) — today it is spread over CLAUDE.md, docs/BRANCHING.md and runbooks.
- Confirm with the user: which Cloudflare projects build `dev` and `x`, and which branch builds brandingos.ai?
- Record which Edge Functions are deployed and at which commit (only six are recorded, 2026-09-03; `scan-website`, `stripe-*`, `admin-invite` unknown).
- Mark the hand-shipped ones (migrations, functions, cron, secrets) as such.

## Evidence

- docs/BRANCHING.md; docs/access-architecture/14-deployment-record.md; supabase/functions/; vite.config.ts (`scripts/build-landing.mjs` plugin)
- Holds: live SPA comparable with main. Checked: `git log origin/demo` = edf8982b (2026-09-03); main is c2f0ecf5 (2026-10-24).
