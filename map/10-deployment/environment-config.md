---
status: in-progress
guidance: 1
---

## Decision

There is one environment. The Supabase URL and anon key are hardcoded as the DEFAULT in code (env overrides win when set); every `VITE_*` is optional and the Pages projects set none.

## Tasks

- Remove the production fallback from `src/integrations/supabase/client.ts` and `landingpage/src/lib/supabase.ts`, or make it build-mode-gated, so a dev/test/preview build cannot reach production by default.
- Give previews (`demo-b`, `dev`, `x`, Pages preview aliases) their own Supabase project.
- Write the env table (VITE_* in .env.example; Edge secrets: ANTHROPIC/OPENAI/GEMINI/FAL/HUGGINGFACE/CLOUDFLARE keys, STRIPE_*, PURGE_CRON_SECRET, SUPABASE_*).

## Evidence

- Fails: no hardcoded production URL/fallback. Checked: client.ts `: "https://ciojgoozobzbeglwdxcz.supabase.co"`; supabase-keepalive.yml.
- Fails: previews cannot reach production data. Checked: same client in every build.
- .env.example; CLAUDE.md "Neither project has Pages secrets or env vars".
