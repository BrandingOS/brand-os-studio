---
status: in-progress
guidance: 3
---

## Decision

Security testing is the SQL RLS suite plus a written threat model and SSRF tests for `scan-website`; there is no dependency audit, secret scan or external review in CI.

## Tasks

- Add `npm audit` (agreed level) and a secret scanner (gitleaks) to CI; the repo is PUBLIC.
- Close or re-decide GitHub issue #2 "AI proxy migration — Steps 2-9 deferred (REQUIRED before public launch)".
- `fetch-url-preview` is dead code with a weaker SSRF guard (CLAUDE.md): delete or undeploy it.
- Run a review after the last large features (access architecture, website scan, Stripe) and record each finding's outcome.

## Evidence

- supabase/tests/*.test.sql; supabase/functions/_shared/safeFetch.test.ts; docs/access-architecture/07-security-threat-model.md
- Holds (partly): anonymous probes of Edge Functions return 401. Checked: 14-deployment-record.md "Edge Functions".
- Fails: CI dependency audit + secret scan. Checked: .github/workflows/ci.yml.
- Checked: live main bundle `index-DKq4RduS.js` contains no `sk-ant-`.
