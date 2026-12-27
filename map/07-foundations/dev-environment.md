---
status: in-progress
guidance: 1
---

## Decision

The dev setup is `npm install` and then `npm run dev` on port 8080. The landing page is a second `npm install` in `landingpage/`. The real setup notes live in CLAUDE.md, not the README.

## Tasks

- Pin Node with `.nvmrc` or `engines`. Neither exists. CI uses Node 20 (ci.yml), this machine has 22.22, and the Cloudflare Pages build version is unknown.
- Rewrite the README setup and deploy sections. They describe Lovable ("Share → Publish").
- Make a fresh clone run without production. With no `.env`, `src/integrations/supabase/client.ts` falls back to the production Supabase project, so local dev reads and writes production. Document running against `supabase start` instead.
- Note that `npx playwright install` is needed before `npm run test`.

## Evidence

- src/integrations/supabase/client.ts:18-29 (production URL and key as defaults)
- .github/workflows/ci.yml (`node-version: 20`)
