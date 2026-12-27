---
status: in-progress
stack: [Supabase Auth]
guidance: 3
---

## Decision

Supabase Auth with PKCE.

- One controller owns the session lifecycle (`features/auth/session/authController.ts`, rebuilt 2026-08-17).
- `ProtectedRoute` is the only guard.
- Sign-up is confirmed with a 6-digit e-mailed code, Google OAuth is available, and reset runs through `/auth/reset-password`.
- `safeNext` allows only same-origin paths after login.
- Sessions are bearer JWTs in localStorage, not cookies, so a cross-site request carries no session.

## Tasks

- Run each flow end to end in production with a test account, including receiving its email: sign-up code, login, Google, reset, sign-out.
- Measure what an old access token gets after sign-out. `signOut()` revokes refresh tokens, but the JWT stays valid until it expires.
- Confirm a reset link is refused on second use.

## Evidence

- src/features/auth/session/{authController,safeNext}.ts; src/features/auth/components/ProtectedRoute.tsx
- tests: session/authController.test.ts, components/{ProtectedRoute,AuthModal}.test.tsx
