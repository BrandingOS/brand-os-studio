---
status: n/a
by: fill-build
guidance: 1
---

## Decision

Not applicable: the UI ships in one locale, English (`<html lang="en">`), with no i18n library. Brand content in any script (Arabic file names, `\p{L}`) is handled as data, not as UI translation.

## Evidence

- index.html:2; package.json has no i18next / react-intl / lingui
