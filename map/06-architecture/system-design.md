---
status: in-progress
guidance: 2
---

## Decision

Browser → Cloudflare Pages (SPA; Pages Function for `/`) → Supabase (PostgREST + RLS, RPCs, Storage, Auth with Resend SMTP) and Supabase Edge Functions → third parties (Anthropic via `anthropic-proxy`; OpenAI / Google Gemini / fal / Cloudflare AI / Hugging Face / Pollinations via `ai-generate-image`; Stripe via `stripe-checkout`/`stripe-portal`/`stripe-webhook`; arbitrary websites via `scan-website`). Paid AI work uses reserve → settle credits with expiry and idempotency (threat ids A17–A19, A32).

## Tasks

- [ ] Draw a current system diagram: `docs/codebase-intelligence/10-CURRENT-SYSTEM-MAP.md` is dated 2026-08-08 and lacks `scan-website`, `anthropic-proxy`, Resend, Gemini and the Pages middleware.
- [ ] Rule that a PR changing how parts connect updates the diagram.
- [ ] Trace the main workflow (onboarding → understand → Setup; AI image generate → credits) with a failure behaviour per step.
- [ ] `stripe-webhook` has no event-id idempotency: a redelivered `invoice.paid` / `checkout.session.completed` is processed again. Say what finishes or undoes a half-applied webhook.

## Evidence

- supabase/functions/ (16 functions), supabase/functions/_shared/{imageProviders,safeFetch,textCredits,rate_limit}.ts
- supabase/migrations/20260829090000_044_credits_v2.sql; docs/access-architecture/04-credits-entitlements-limits.md
- supabase/functions/stripe-webhook/index.ts (signature verified via `constructEvent`; switch on event type, no dedupe)
- docs/target-architecture/02-TARGET-ARCHITECTURE.md (target, mermaid, not current)
