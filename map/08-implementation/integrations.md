---
status: in-progress
guidance: 1
---

## Decision

Third parties:

- Server-side: Anthropic (via `anthropic-proxy`); image vendors (Google Gemini, OpenAI, fal, Cloudflare, Hugging Face, Pollinations) behind `ai-generate-image`; Stripe; Resend (Supabase Auth SMTP).
- Browser-side: Unsplash, Pexels, Pixabay, Giphy, Google Fonts, Fontsource, Iconify, Flaticon UICONS; the local Brand Vision classifier.

## Tasks

- Add error tracking. There is none: no Sentry or similar anywhere in `src/` or the functions. Today every provider failure goes only to `console` or a toast.
- Block each provider in turn and record what the app does.
- List the processors that receive personal data: Anthropic (brand copy and website text), image vendors, Stripe (email), Resend (email), Supabase.
- Confirm no preview build or local `.env` holds a live sending or charging key. The local `.env` holds a real `VITE_ANTHROPIC_API_KEY`.

## Evidence

- supabase/functions/_shared/{imageModels,imageProviders,ai,safeFetch}.ts
- `fetchAsBlob` never throws and has a 30s deadline (CLAUDE.md "Brand export"); the image critic fails open (`ai/imagePrompt/critique.ts`)
