---
status: in-progress
guidance: 1
---

## Decision

Server secrets live only in Supabase Edge Function secrets (15 set as of 2026-09-03); the browser carries only the public anon key. The Anthropic key was once inlined into the browser bundle (`VITE_ANTHROPIC_API_KEY`) before the proxy.

## Tasks

- Write the secrets list with where each is set (ANTHROPIC, OPENAI, GEMINI, FAL, HUGGINGFACE, CLOUDFLARE_*, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_*, PURGE_CRON_SECRET, SUPABASE_SERVICE_ROLE_KEY; Resend key in auth config only).
- Ask Hamza (the Anthropic key is his, 2026-12-22): rotate the key that shipped in the bundle and still sits in a local `.env`, and confirm `VITE_ANTHROPIC_API_KEY` is gone from the Cloudflare build env.
- Run a full-history secret scan (gitleaks); the repo is public.
- `src/integrations/supabase/client.ts` reads `import.meta.env?.…`, which inlines the whole env object: only Cloudflare (no env vars set) may build production, never a laptop with a `.env`.

## Evidence

- `Deno.env.get` names in supabase/functions; .env.example; docs/phase-2/SECURITY-E6-runbook.md
- Holds: production bundle contains no server-only key. Checked: live `/assets/index-DKq4RduS.js` has no `sk-ant-`; `git grep` for sk_live_/sk-ant-/service_role JWT → none.
- Partly checked: `git log --all -G "sk-ant-api|sk_live_|SUPABASE_SERVICE_ROLE_KEY=ey"` → no commits. Not a full scanner.
