---
status: in-progress
guidance: 1
---

## Decision

Prototypes live inside the product behind dev gates or separate routes: `/_dev/website-import` (Gate 2 website-scan prototype on fixtures), `/b/:slug/brand-kit-next` (rejected lifecycle redesign kept for iteration), `features/design-artifact` (prompt-to-HTML experiment), plus `new-ui/` boards outside git.

## Tasks

- [ ] Write each prototype's question and answer (only `docs/design-artifact/README.md` states its goal; none records the result).
- [ ] Record technical-risk results in the architecture notes (e.g. website-scan timings exist in CLAUDE.md; the design-artifact experiment has no outcome).
- [ ] Confirm with the user: is prototype code that ships (brand-kit-next, design-artifact) reviewed as production code, or should it be removed/fenced?

## Evidence

- src/App.tsx (DEV-gated `DevWebsiteImportPage`, `/b/:slug/brand-kit-next`)
- docs/design-artifact/README.md ("Status: experiment (2026-08-14)")
- docs/superpowers/plans/2026-09-06-website-brand-import.md
