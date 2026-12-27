---
status: in-progress
guidance: 1
---

## Decision

Performance is measured case by case: CI reports bundle size, `npm run perf:access` times the RLS access layer at a 500-brand workspace, and export/canvas timings were measured during fixes. No page budgets, Lighthouse runs or load tests.

## Tasks

- Set budgets for key pages (dashboard, Setup, editor) and measure on a throttled mid-range profile.
- Load-test the Edge Functions that cost money or fan out (ai-generate-image, anthropic-proxy, scan-website) or record their limits (rate limits exist: scan-website 10/h).
- Decide on `my_brand_access` at 215–290 ms for a 500-brand owner (14-deployment-record.md open item 3).

## Evidence

- .github/workflows/ci.yml "Report bundle size"; scripts/perf-access.mjs
- Holds: main queries checked on realistic size. Checked: perf-access.mjs seeds a large synthetic workspace, timed as `authenticated` through RLS.
- Fails: page budgets; load test. Checked: no lighthouse/size-limit in package.json.
