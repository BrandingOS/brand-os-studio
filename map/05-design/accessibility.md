---
status: in-progress
guidance: 1
---

## Decision

No target level is written down. The DS sets a 3px charcoal focus ring and the brand palette is guarded to WCAG 4.5:1; the UI is English-only (`<html lang="en">`, no i18n library), though brand content may be Arabic.

## Tasks

- Ask Hamza (product owner; 2026-12-22): which accessibility level is the target (none yet · WCAG 2.2 AA)?
- [ ] Confirm with the user: target level (usually WCAG 2.2 AA).
- [ ] Add an automated scan (no axe/jest-axe in the repo) over the core pages and clear serious issues.
- [ ] Keyboard-only pass through each core flow; fix `DsModal` focus trap/return (see design-system).
- [ ] Screen-reader pass through onboarding → Setup.
- [ ] Decide whether the UI will be offered in Arabic; if so `lang`/`dir` must switch per language.

## Evidence

- index.html, landingpage/index.html (`lang="en"`, no `dir`)
- src/shared/ds/tokens.json (`--ds-focus-ring`), src/shared/brand/brandPalette.test.ts (`isPaletteReadable`)
