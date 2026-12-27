---
status: in-progress
guidance: 1
---

## Decision

Draft only: `docs/ux-redesign/USER-FLOWS.md` draws ten happy-path flows (F1–F10) for eight personas. It predates the current onboarding (`/onboard-brand` → review → Setup) and the Studio editor, so it no longer describes what ships.

## Tasks

- [ ] Confirm with the user: which flows are the MVP core flows (proposed: onboarding → Setup, Brand Kit export, Guideline build, Design/AI generate, invite/share).
- [ ] Redraw each core flow from the code, with error, permission and abandoned-halfway branches (USER-FLOWS.md has none of these).
- [ ] For each external round trip (Google OAuth + `/auth/callback?next=`, Stripe checkout/portal, e-mailed sign-up code, ChatGPT/Claude prompt handoff in onboarding) say where the user lands and what state is restored.
- [ ] Map each core flow to its end-to-end test or add a task (onboarding has one: `features/onboarding/__tests__/dataFlow.browser.test.tsx`).

## Evidence

- docs/ux-redesign/USER-FLOWS.md (last touched c5e9c146, 2026-08-18; F1 still routes through `/create-brand`)
- src/features/onboarding/__tests__/dataFlow.browser.test.tsx (onboarding end to end)
- src/features/auth/session/authController.ts, src/pages/auth (OAuth/PKCE return via `safeNext`)
