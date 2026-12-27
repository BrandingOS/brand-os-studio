---
status: in-progress
guidance: 2
---

## Decision

The app has error boundaries (`components/ErrorBoundary.tsx`, `FeatureErrorBoundary.tsx`), its own `NotFound` page for unknown routes, toasts for failed actions, and "never throws" fetch helpers in the export path. Downloads report what they could not include.

## Tasks

- Add error tracking with request ids. There is none.
- Review the 425 `catch {` blocks in `src/` for ones that swallow I/O failures.
- Stop returning raw `error.message` from Edge Functions (see api).
- Make unknown addresses return 404 (see frontend).
- Check each main screen with the API failing: it should show a message and keep the user's input.

## Evidence

- src/components/{ErrorBoundary,FeatureErrorBoundary}.tsx, src/pages/NotFound.tsx, src/App.tsx:872
- `grep -rn "catch {" src | wc -l` → 425
