---
status: in-progress
guidance: 2
---

## Decision

Desktop-first app shells that fall back to a single scrolling column below 1100px (Guideline, Bento) and drop the panel out of flow below 900px (Design Studio); common breakpoints 1100 / 900 / 720 / 640px. Several actions (card ⋯ menu, library tile actions) are hover-revealed.

## Tasks

- Ask Hamza (product owner; 2026-12-22): which is the narrowest screen the product must support (desktop ≥1100px · tablet · phone)? Nedal deferred it to Hamza.
- [ ] Confirm with the user: narrowest supported width, and whether phones/tablets are in scope for the app (vs the landing).
- [ ] Check every core screen at that width on a real phone (and tablet, both orientations, if in range).
- [ ] Make every hover-revealed action reachable by tap and keyboard (only 1 `hover: none`/`pointer: coarse` rule in src CSS).
- [ ] Check usability at 200% zoom.

## Evidence

- `@media (max-width: …)` counts across src CSS: 1100px ×8, 900px ×9, 720px ×10, 640px ×8
- CLAUDE.md Guideline / Bento "APP SHELL above 1100px"; Design Studio "out of flow below 900px"
- src/features/guideline/__tests__/guidelineBuilder.browser.test.tsx (widens the viewport to test the shell)
