---
status: in-progress
guidance: 1
---

## Decision

Every secret-bearing integration is called from an Edge Function; the browser holds only the Supabase anon key and optional stock-photo keys.

| integration | what it does | if it is down |
|---|---|---|
| Supabase (DB, Auth, Storage, Functions) | everything persistent | signed-in users cannot load or save (untested) |
| Anthropic (`ANTHROPIC_API_KEY`, `anthropic-proxy`, `ai-apply-command`, `scan-website` digest) | text AI, brief parsing, image critique | AI actions fail; critique is skipped by design (accept all) |
| OpenAI / Google Gemini (`OPENAI_API_KEY`, `GEMINI_API_KEY`) | image generation (Auto → Nano Banana Pro) | generation fails; the reservation expires and is reaped (A19) |
| fal / Cloudflare AI / Hugging Face (`FAL_API_KEY`, `CLOUDFLARE_API_TOKEN`, `HUGGINGFACE_API_KEY`) / Pollinations (no key) | alternative image models | not configured in production (2026-08-24) |
| Stripe (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, price ids) | checkout, portal, subscription webhook | upgrades fail; webhook retries |
| Resend (Supabase Auth SMTP, key only in Supabase auth config) | sign-up codes, password reset | nobody can sign up or reset |
| Unsplash / Pexels / Pixabay / Giphy (`VITE_*`, optional) | stock media in Bento | that source is unavailable (untested) |
| Google Fonts, Fontsource (api.fontsource.org + jsDelivr) | font previews and export TTFs | fonts fall back; export notes the omission |
| Cloudflare Pages | hosting | site down |
| GitHub Actions | CI, Supabase keep-alive ping | free-tier project may auto-pause after 7 idle days |

## Tasks

- [ ] Confirm the table against the Supabase secrets list and the Cloudflare env (dashboard).
- [ ] With one integration blocked in a non-production environment, check the app behaves as the table says (Anthropic and one image vendor first).

## Evidence

- supabase/functions/_shared/{ai,imageProviders,imageModels,textCredits}.ts, supabase/functions/stripe-*/index.ts
- `Deno.env.get` names grepped from supabase/functions; `import.meta.env.VITE_*` grepped from src and landingpage/src
- src/features/bento/lib/stockPhotos/*.ts, src/features/setup/utils/downloads.ts (Fontsource)
- .github/workflows/supabase-keepalive.yml
