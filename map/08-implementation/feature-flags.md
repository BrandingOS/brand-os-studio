---
status: not-started
guidance: 1
---

## Decision

None yet. Unfinished work is hidden in three ways: behind `import.meta.env.DEV` (dev routes), on unlinked routes (`/b/:slug/brand-kit-next`), or on long-lived branches. `AdminFeatureFlags` edits per-plan entitlement overrides; it is not a release switch.

## Tasks

- Decide whether a runtime flag (or kill switch) is needed for risky features such as AI generation and website scan, or record that deploys are the switch.
- Keep long-lived branches (`comeback*`, `phase-*`) from becoming the flag system.

## Evidence

- src/App.tsx DEV-gated routes; src/features/admin/pages/AdminFeatureFlags.tsx
