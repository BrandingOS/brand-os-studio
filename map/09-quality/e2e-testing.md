---
status: in-progress
stack: [Vitest browser mode, Playwright Chromium]
guidance: 1
---

## Decision

"E2E" here means Vitest browser-mode tests (~116 `*.browser.test.tsx`) that mount real components in Chromium with mocked services; there is no suite driving the deployed app (`/login` → onboarding → Setup → export) against a running backend.

## Tasks

- Add true end-to-end flows (sign-up with code, onboarding, Setup, Brand Kit export, AI generate with mocked vendor) against a local Supabase, not production.
- Get the CI Tests job green and stable (last run: browser connection closed).
- Confirm no browser test reaches the production Supabase: `src/integrations/supabase/client.ts` falls back to the production URL when `VITE_SUPABASE_URL` is unset.

## Evidence

- vite.config.ts project `browser`; src/features/onboarding/__tests__/dataFlow.browser.test.tsx; src/features/editor/__tests__/e2e/*.flows.browser.test.tsx
- Fails: every main flow has an E2E test passing in CI. Checked: CI run 40081967707.
- Fails: config points at non-production DB, confirmed by reading it. Checked: client.ts default is `ciojgoozobzbeglwdxcz` (prod).
- Fails: repeatable. Checked: same run.
