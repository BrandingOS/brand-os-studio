---
status: in-progress
guidance: 1
---

## Decision

Risky parts were tried with measured harnesses: AI image generation (`evals/image`, mock and priced live modes), the PNG → SVG vectorizer (16-logo benchmark, 99.56% vs VTracer 86.2%), the website scan (763 ms / 1.07 s measured), and the brand-vision classifier dataset. These came during the build, not before the architecture.

## Tasks

- Confirm with the user: which part was riskiest and whether it was tried before the stack was chosen.
- Carry the known limits into risks (small logo details, JS-rendered sites, the uncalibrated critic).

## Evidence

- evals/image/README.md, src/features/vectorizer/__tests__/benchmark.browser.test.ts
- supabase/functions/_shared/scanWebsite.ts, brand-vision/
