---
status: not-started
guidance: 2
---

## Decision

No support matrix: no `browserslist`, Vite's default build target, Chromium-only test runs. The UI is English only, so UI RTL does not apply; Arabic matters for brand CONTENT (Arabic text, filenames, calligraphy logos), which has unit coverage.

## Tasks

- Write the support matrix (browsers + minimum versions, desktop-only or tablet) and set `build.target`/browserslist to match.
- Check main flows in Safari (WebKit) and Firefox; the test suite runs Chromium only and the export path relies on Chromium canvas behaviour.
- Check Arabic content in editor/exports on Safari.

## Evidence

- package.json (no browserslist); vite.config.ts browser `instances: [{ browser: 'chromium' }]`
- src/features/editor/adapter/FabricAdapter.test.ts ("direction=rtl propagates"); features/brand-identity/download/fileNames.ts (`\p{L}`)
