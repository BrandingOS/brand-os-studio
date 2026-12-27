---
status: in-progress
key: true
guidance: 1
---

## Decision

Draft MVP: security fixes, stable persistence, AI-assisted brand creation, PDF guideline export; nice-to-have WCAG checks and basic plan gating. Built: a new user can go from brand name to a confirmed brand in Setup and download the brand bundle, on demo.brandingos.ai.

## Tasks

- Confirm with the user: the MVP scope and whether the demo is the launch.
- Define the success signal and track it: no analytics library is in package.json.
- Add error tracking or write why not (none found).
- Confirm backups (Supabase plan) or write why not.
- List the deliberate shortcuts with follow-ups (e.g. kit state local-only, Bento does not persist, guideline export not built).

## Evidence

- docs/BRANDOS-PROJECT-MASTER.md section 6 "MVP Definition"
- src/features/onboarding/__tests__/dataFlow.browser.test.tsx, src/features/setup/__tests__/exportBrand.browser.test.tsx
- Holds: A new user can complete the core job end to end on the built product. Checked: dataFlow.browser.test.tsx (upload → review → Setup) and exportBrand.browser.test.tsx (export).
