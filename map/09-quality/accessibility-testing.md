---
status: not-started
guidance: 1
---

## Decision

No automated or manual accessibility testing found.

## Tasks

- Add axe (e.g. `vitest-axe` in browser tests) on main pages and run it in CI.
- Add `eslint-plugin-jsx-a11y`.
- Do a keyboard-only and screen-reader pass of the main flows; check 200% zoom.

## Evidence

- `git grep` for jest-axe / axe-core / jsx-a11y in src, package.json, eslint.config.js: none.
- DS rules cover focus rings (CLAUDE.md "focus is a 3px charcoal ring") but nothing tests them.
