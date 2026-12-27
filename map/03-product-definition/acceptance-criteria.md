---
status: in-progress
guidance: 2
---

## Decision

Features are accepted by three test layers (unit, adapter integration, browser E2E in Chromium); 474 test files, 116 of them browser tests. Owner-visual checks are manual.

## Tasks

- Write checkable criteria, with an unhappy path, for stories in progress.
- Set launch bars for measured criteria (performance, export time, image critic score).
- Make reviews check the definition of done visibly (work lands as direct commits today).

## Evidence

- vite.config.ts (vitest projects), CLAUDE.md "Test coverage requirements"
- Holds: The core flows' criteria each map to an automated test. Checked: onboarding/__tests__/dataFlow.browser.test.tsx, setup/__tests__/exportBrand.browser.test.tsx, brand-identity/__tests__/identityDownloads.browser.test.tsx, auth session tests.
