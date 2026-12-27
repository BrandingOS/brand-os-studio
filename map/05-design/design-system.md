---
status: in-progress
guidance: 1
---

## Decision

`src/shared/ds/` is the design system for Studio (DsButton, DsInput, DsSelect, DsModal, DsMenu, DsTabBar, DsRail, BrandMark, …), catalogued live at `/_dev/design-system`. shadcn `src/components/ui/` stays only for Classic/legacy; `shared/ui/{Button,Card,…}` and `shared/design-system/` UI kit are frozen.

## Tasks

- [ ] Migrate the 130 non-test files still importing `@/components/ui/*` (Studio pages/brand-kit/editor studio have 0; Classic and legacy remain), or record the Classic exemption as the rule.
- [ ] `DsModal` closes on Escape but has no focus trap and does not return focus to its trigger (src/shared/ds/Modal.tsx:89); same check for `DsMenu`/`DsSelect`.
- [ ] Make sure every component in use appears in the catalog with its states.

## Evidence

- src/shared/ds/index.ts, src/shared/ds/ds.test.tsx
- CLAUDE.md "UI reuse policy + MANDATORY pre-flight" (frozen layers listed)
- src/features/bento/__tests__/migration.test.tsx (fails on new `@/components/ui/*` import in Bento)
