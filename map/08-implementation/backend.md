---
status: in-progress
key: true
stack: [Supabase, Deno Edge Functions, PostgreSQL]
guidance: 1
---

## Decision

The backend is Supabase. The browser talks to PostgREST under RLS. 15 Deno Edge Functions cover the privileged work: AI proxy, image generation, Stripe, admin invite, account purge, onboarding asset finalize and cleanup, plan-limit check, URL preview. Auth goes through a shared authz kernel (`_shared/authz.ts`: `requireCaller` / `requireCapability`).

## Tasks

- Make missing config fail with a clear error. A missing `ANTHROPIC_API_KEY` makes `anthropic-proxy` return an empty mock reply (index.ts:119) instead of an error. Stripe functions `!`-assert their keys mid-request.
- Delete `fetch-url-preview` and stop deploying it. CLAUDE.md calls it dead code with a weaker SSRF guard, yet it is deployed (OPTIONS → 200).
- Deploy `scan-website`. It is not deployed (404), even though onboarding calls it.
- Audit that every function refuses an unauthenticated caller and a non-owner. Functions that use the service client (stripe-checkout, admin-invite) check membership or role in code first.

## Evidence

- supabase/functions/*/index.ts, supabase/functions/_shared/authz.ts; 369142a7 "an authz kernel"
- `curl -X OPTIONS …/functions/v1/<fn>` → scan-website 404; the others 200/400
