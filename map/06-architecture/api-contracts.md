---
status: in-progress
guidance: 1
---

## Decision

There is no API server: the browser calls PostgREST directly (shape = the table, guarded by RLS), SECURITY DEFINER RPCs for state policies cannot express, and 16 Edge Functions. Function inputs are checked by hand per function; no schema library on the server. `scan-website` shares one `WebsiteEvidence` type with the client, pinned by `src/features/onboarding/website/__tests__/evidenceContract.test.ts`; the image model registry is mirrored client-side with a drift test.

## Tasks

- [ ] Validate every Edge Function body with a schema that rejects unknown and wrong-typed fields (none use zod; `admin-invite`, `stripe-checkout`, `stripe-portal`, `upload-ai-reference`, `finalize-onboarding-assets`, `generate-description` show no explicit input checks).
- [ ] Narrow `select('*')` reads to the columns the client uses (PostgREST returns every column by default).
- [ ] Delete `fetch-url-preview` (CLAUDE.md: dead code with a weaker SSRF guard).

## Evidence

- supabase/functions/*/index.ts, supabase/functions/_shared/authz.ts
- src/features/editor/ai/imageModels.ts ↔ supabase/functions/_shared/imageModels.ts (drift test `ai/imageModels.test.ts`)
