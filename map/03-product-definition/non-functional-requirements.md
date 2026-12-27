---
status: in-progress
guidance: 1
---

## Decision

No written set of targets. Scattered ones in code: palette surfaces must clear WCAG 4.5:1 (`brandPalette.test.ts`); focus is a 3px ring; app-shell layouts break at 1100px; file names keep any script (Arabic) in exports.

## Tasks

- Write a target or "not required" for languages and RTL, accessibility level, performance, availability, supported devices, privacy obligations and scale.
- Name how each performance and availability target is measured, and link it to a test or decision.

## Evidence

- src/shared/brand/brandPalette.test.ts
- src/features/brand-identity/download/fileNames.ts
