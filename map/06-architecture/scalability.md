---
status: in-progress
guidance: 2
---

## Decision

Draft, waiting on the expected size. The access layer was measured at agency scale (500 brands, 26 members, 4,000 assets, through RLS): brand list ~3–8 ms, one brand's assets 2.5 ms, `my_brand_access` the heaviest at 36–290 ms (runbook §7). The database runs on Supabase's free tier.

System parts, for a demo-stage product:

- **Application/framework**: now — React SPA + Edge Functions.
- **Database**: now — Supabase Postgres (free tier). Later: paid tier when the project would otherwise auto-pause or hits the free-tier DB/egress limits.
- **Authentication**: now — Supabase Auth.
- **Hosting**: now — Cloudflare Pages (static, CDN included) + Supabase.
- **CI and deployment**: now — GitHub Actions on `main`; release = fast-forward `demo`.
- **Error tracking and uptime**: missing — nothing in the stack reports front-end or function errors, and no uptime check besides the keep-alive ping. Should be now.
- **Background jobs**: now — pg_cron in migrations (credit reservation reaper, nightly reconcile); a dashboard cron calls `purge-deleted-accounts` with `x-cron-secret`; image jobs run inside the request.
- **Object storage**: now — Supabase Storage.
- **Rate limiting**: now — `_shared/rate_limit.ts` on AI and scan functions; missing on `early_access`.
- **Cache / CDN**: CDN now (Cloudflare); app cache n/a until one read dominates DB load.
- **Load balancer, read replicas, sharding, containers, orchestration, separate services**: n/a — managed platforms; revisit when DB CPU stays high after indexing.
- **Search engine**: n/a — Postgres is enough until brand/asset search is slow at measured row counts.
- **Real-time**: later — RLS-honouring Realtime only if collaboration ships (ADR-007 no CRDT).
- **Metrics, logs and traces**: logs now (Supabase/Cloudflare dashboards); dashboards later.

## Tasks

- Ask Hamza (product owner; 2026-12-22): what size is expected in the next year (demo · <1k users · agencies with 100-500 brands)?
- [ ] Confirm with the user: expected users, brands per workspace and AI generations per day in the next year.
- [ ] Write the threshold that moves off the free tier as a metric (DB size, egress, MAU).
- [ ] Add error tracking and an uptime check.

## Evidence

- docs/access-architecture/12-runbook.md §7.4 item 4, scripts/perf-access.mjs (80078a49)
- 85 `CREATE INDEX` in supabase/migrations; list queries indexed: `brands(workspace_id)`, `assets(brand_id[,type])`, `assets(folder_id)`, `designs_brand_updated_idx`, `workspace_members(user_id|workspace_id)`, `image_generation_jobs_*_idx`
- .github/workflows/supabase-keepalive.yml (free-tier auto-pause)
