---
status: in-progress
stack: [Anthropic Claude, Gemini image, OpenAI image]
guidance: 5
---

## Decision

All model calls are server-side. Text goes through `anthropic-proxy` (Haiku/Sonnet/Opus tiers); images go through `ai-generate-image` (model registry, Auto → `google:nano-banana-pro`).

- Callers are verified (`requireCaller`). Rate limits are per user id: 20/min and 200/h, plus 1000/day per IP. Spend is metered as workspace credits with holds and settle (044).
- `evals/image/` runs a mock (zero-cost) eval and a budgeted live one.
- The model never acts on its own: its output becomes a proposal or a design the user applies.

## Tasks

- Run `npm run eval:image -- --mode=live` against the production prompt/model and record the bar each feature must meet. No run results are recorded as a gate.
- Build a text eval for the brief, strategy and website digest. None exists.
- Track answer quality and cost per request over time. `ai_usage_events` / `ai_rate_limits` store tokens and credits; nothing reports on them.
- Name who receives Anthropic, Google and OpenAI deprecation notices. `claude-sonnet-4-6` / `claude-opus-4-7` are pinned ids; image vendor ids can be re-pointed by env.
- Make a missing `ANTHROPIC_API_KEY` an error, not a silent empty "mock" reply.

## Evidence

- supabase/functions/anthropic-proxy/index.ts:64-160, _shared/{ai,rate_limit,textCredits,imageModels}.ts
- evals/image/README.md; e2ba6c1d "no free work after expiry, one hold per ref"
