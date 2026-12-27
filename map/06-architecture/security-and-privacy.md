---
status: in-progress
guidance: 2
---

## Decision

Server-only keys live in Supabase Edge Function secrets; the browser AI key was removed and all text AI goes through `anthropic-proxy` with a JWT. Paid/abusable functions are rate-limited (`_shared/rate_limit.ts`: `scan-website` 10/h · 40/day per user, `anthropic-proxy`, `ai-apply-command`, `generate-description`, `upload-ai-reference`); `scan-website` fetches through an SSRF guard (`_shared/safeFetch.ts`). CSP/HSTS were deferred in the threat model as "infrastructure".

## Tasks

- [ ] Add security headers on Pages (`public/_headers` or the middleware): HSTS, a CSP, `frame-ancestors`/X-Frame-Options. `curl -I https://demo.brandingos.ai/` (2026-12-22) returns none of them.
- [ ] Rate-limit or CAPTCHA the anon `early_access` INSERT (landingpage/src/lib/supabase.ts) and run a scripted burst against one public write.
- [ ] `src/integrations/supabase/client.ts:18-19` reads `import.meta.env?.VITE_…`; optional chaining makes Vite inline the WHOLE env object. A local `.env` holds `VITE_ANTHROPIC_API_KEY`, and the stale local `dist/` (2026-08-16) contains it. Use plain `import.meta.env.VITE_SUPABASE_URL`, remove the key from `.env`, rotate it, and never deploy a local build.
- [ ] Delete `fetch-url-preview` (weaker SSRF guard, dead code).

## Evidence

- supabase/functions/_shared/{rate_limit,safeFetch,authz}.ts; safeFetch.test.ts
- docs/phase-2/SECURITY-E6-runbook.md; docs/access-architecture/07-security-threat-model.md §4 (CSP/HSTS deferred)
- Holds: Searching the production bundle finds no server-only key. Checked: downloaded all 372 JS chunks of https://demo.brandingos.ai (2026-12-22) and searched for `sk-ant-`, `sk_live`, `VITE_ANTHROPIC`, `SERVICE_ROLE_KEY`; only an error-message string matched; the one JWT decodes to `role: anon`.
- Fails: header scanner shows HSTS/CSP/frame protection — none present.
- Fails: every public write has auth or a rate limit — `early_access` anon insert.
