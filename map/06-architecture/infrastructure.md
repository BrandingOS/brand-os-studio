---
status: in-progress
guidance: 1
---

## Decision

| part | runs on |
|---|---|
| SPA + embedded landing + `functions/_middleware.ts` | Cloudflare Pages project `demo` (root `.`), built from the `demo` branch → demo.brandingos.ai (custom domain) and demo-25t.pages.dev (fallback) |
| second copy | Cloudflare Pages project `demo-b`, same repo and branch (not canonical) |
| standalone landing | brandingos.ai, Cloudflare Pages with root dir `landingpage` |
| database, auth, storage, Edge Functions | Supabase project `ciojgoozobzbeglwdxcz` (free tier — kept awake by a GitHub Actions ping) |
| CI | GitHub Actions `ci.yml` on push/PR to `main` (lint, typecheck ratchet, build, tests) |

## Tasks

- [ ] README.md still describes a Lovable project and Lovable publishing — replace it with the hosts above.
- [ ] List the production settings that exist only in dashboards: Cloudflare custom domain + DNS CNAME, the `dev`/`x` branch builds, Supabase Auth URL config / OTP / SMTP (Resend), Edge Function secrets, the `email-assets` bucket, the `early_access` table, the purge cron schedule.
- [ ] Confirm with the user: which Pages project serves brandingos.ai, and whether `demo-b` should keep building.

## Evidence

- CLAUDE.md "Demo environment" and "One deploy, two documents"; docs/BRANCHING.md
- .github/workflows/ci.yml, .github/workflows/supabase-keepalive.yml
- public/_redirects (`/* /index.html 200`), functions/_middleware.ts, supabase/config.toml (project id only)
- README.md (Lovable — stale)
