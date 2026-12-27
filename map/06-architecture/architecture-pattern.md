---
status: in-progress
key: true
guidance: 2
---

## Decision

A modular-monolith SPA over a BaaS: one React bundle organised Pages → Features → Core/Shared → Adapters with a DI container (`src/core/boot.ts`), talking directly to Supabase (PostgREST under RLS, SECURITY DEFINER RPCs) and to a set of serverless Edge Functions for anything that needs a secret. Calls are direct (no queue/events).

Deployables: (1) the SPA + embedded landing in one Cloudflare Pages project `demo` (`dist/`), (2) `functions/_middleware.ts` (serves the landing at `/`), (3) 16 Supabase Edge Functions, (4) the Postgres schema (60 migrations), (5) the standalone landing build for brandingos.ai (`landingpage/vite.config.ts`).

## Tasks

- [ ] Fix or record the layering breaks: 18 non-test files in `src/shared/` import `@/features/*` (e.g. `shared/layouts/WorkspaceShell.tsx`, `shared/preferences/preferenceBridge.ts`, `shared/artwork/ArtworkPicker.tsx`), and 8 in `src/core/`. The stated rule is "shared never imports features".
- [ ] Explain the extra top-level layers `src/domain`, `src/application`, `src/platform` (brand canonical model) in the architecture guide — CLAUDE.md's layer diagram does not show them.
- [ ] Add a lint/test that fails on an upward import.

## Evidence

- src/core/boot.ts, src/core/container/, src/features/ (46 feature folders), src/shared/
- CLAUDE.md "Architecture / Layer Diagram" and "One deploy, two documents"
- scripts/build-landing.mjs, landingpage/vite.embed.config.ts, functions/_middleware.ts
- Holds: Anyone on the project can say which deployable a feature runs in. Checked: CLAUDE.md names it per feature (e.g. website scan → `supabase/functions/scan-website`, landing → Pages Function).
- Fails: folder structure matches the named pattern — upward imports above.
