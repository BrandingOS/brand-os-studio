---
status: n/a
by: fill-build
guidance: 1
---

## Decision

Not applicable: the app is not meant to be installed. `public/site.webmanifest` exists for icons only (`"display": "browser"`), and there is no service worker.

## Evidence

- public/site.webmanifest; `grep -rn serviceWorker src` → nothing
