---
status: in-progress
guidance: 1
---

## Decision

Three scopes (Workspace · Brand · Editor), one shell each; the brand lives under `/b/:slug/...` (Studio, canonical) with `/a/:slug/...` (Classic) kept as an alternate, same path = same feature in both. The route tree is the router in `src/App.tsx`; the Code Navigator (`/__architecture`, dev only) is generated from it, so the browsable map cannot drift from the code.

## Tasks

- [ ] Reconcile the written IA with the router: `docs/ux-redesign/ARCHITECTURE.md` §3 still says 7 brand sections; the code has 6 (Content removed 2026-09-03), and Studio's top nav shows 5 (Setup · Brand Kit · Guideline · Design · Tools).
- [ ] Write down one name per core concept where UI, routes and data differ: "project" (dashboard card) vs `brands` row; "Brand Kit" vs `brandkit` domain vs `brand-kit-alt`; "Folders" tabs Library/Designs/Kit vs `assets`/`designs`/`brand_kit_state`. CLAUDE.md records most of these; move them into one IA note.

## Evidence

- src/App.tsx (route tree; 32 `<Navigate>`/`*Redirect` uses)
- src/features/dev-architecture/ (route map generated from the router AST; `__tests__/realRouter.test.ts` cross-checks against an independent scanner)
- 87e46392: five surfaces removed, nothing left pointing at them (deliberately no redirect)
- Holds: Every route in the code appears in the map. Checked: dev-architecture `__tests__/realRouter.test.ts`, `tree.test.ts` (generated, asserts same route set).
- Holds: Any route that has moved has a redirect. Checked: CLAUDE.md "Path harmonization" + `src/App.tsx` (`/dashboard/brand/:slug/*` → `/b/:slug`, `kit` → `brand-kit`, `/b/:slug/brand-guides` → `/guideline`).
- Fails: one name per concept written down in one place — see Tasks.
