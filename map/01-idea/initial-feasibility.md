---
status: in-progress
guidance: 1
---

## Decision

Mostly proven by building: auth, storage and AI run through Supabase; Anthropic and Google/OpenAI image models were verified live on 2026-08-24 against the deployed function. Open: fal, Cloudflare and Hugging Face have no key; website reading depends on what target sites permit.

## Tasks

- Confirm each vendor's terms permit commercial use of generated output.
- List unkeyed vendors (fal, Cloudflare, HF) as unknowns or drop them.
- Hand website scanning limits (JS-rendered sites return no copy) to technical-feasibility.

## Evidence

- supabase/functions/_shared/imageModels.ts, supabase/functions/ai-generate-image/
- supabase/functions/anthropic-proxy/
- CLAUDE.md "Models and money" (live check 2026-08-24), "Website Brand Import" (measured runs)
