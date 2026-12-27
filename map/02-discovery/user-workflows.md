---
status: in-progress
guidance: 1
---

## Decision

The main job as built: name the brand (`/onboard-brand`) → add a brief and material (`?step=details`) → processing → review and confirm values (`/onboard-brand/:slug?step=review`) → Setup (`/b/:slug/setup`) → Brand Kit / Guideline / Design → export the brand bundle or share a public link (`/i/:token`). A second entry starts from a logo only (`/onboard-brand/logo`).

## Tasks

- Mark the handoffs between people (owner → invited member → client viewing a share link) with named states.
- Write at least one failure or correction case for the main job (e.g. a misread logo role, a failed website scan).

## Evidence

- src/App.tsx (routes), src/features/onboarding-v4/, src/features/onboarding-logo/
- src/features/onboarding/__tests__/dataFlow.browser.test.tsx (upload → review → Setup, end to end)
- Holds: The workflow runs from a real trigger to a real outcome. Checked: dataFlow.browser.test.tsx drives it from the dropzone to Setup.
