---
status: in-progress
guidance: 1
---

## Decision

Browser config uses `VITE_*` vars listed in the root `.env.example`, all optional. Server secrets (Anthropic, image vendors, Stripe, purge cron) live in Supabase Edge Function secrets and are read with `Deno.env.get`. The Resend key lives only in Supabase Auth config.

## Tasks

- Add to `.env.example` the vars the code reads but it does not list: `VITE_PEXELS_API_KEY`, `VITE_PIXABAY_API_KEY`, `VITE_GIPHY_API_KEY`, `VITE_CLASSIFIER_URL`.
- Remove the vars it lists that nothing reads: `VITE_ICONIFY_API_URL`, `VITE_GOOGLE_FONTS_API_KEY`.
- Add `supabase/functions/.env.example` for the server secrets. Each of these is read but documented nowhere: `ANTHROPIC_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_AGENCY`, `PURGE_CRON_SECRET`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `FAL_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `HUGGINGFACE_API_KEY`, and the `*_IMAGE_MODEL` overrides.
- Make missing secrets fail at startup. Stripe functions use `Deno.env.get(...)!`, which fails mid-request instead.
- Remove the production URL default in src/integrations/supabase/client.ts.
- Ask Hamza to rotate (the key is his, 2026-12-22), then delete the real `sk-ant-…` key under `VITE_ANTHROPIC_API_KEY` in the local `.env`. No code reads it now, but one future reference would ship it in the bundle.

## Evidence

- .env.example; `grep -rhoE "import\.meta\.env\.[A-Z_]+" src`; `grep -rho "Deno.env.get(…)" supabase/functions`
- supabase/functions/_shared/imageModels.ts (`keyEnv` per vendor)
- .gitignore ignores `.env`, `.env.local`, `.env.*.local`
