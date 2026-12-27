---
status: in-progress
guidance: 1
---

## Decision

Supabase Auth: e-mail + password with a 6-digit e-mailed sign-up code (Resend SMTP), Google OAuth with PKCE landing on `/auth/callback?next=`, password reset by e-mail link. One controller owns the session (`src/features/auth/session/authController.ts`), one guard (`ProtectedRoute`). Suspended/banned profiles are signed out by `checkAccountStatus`.

## Tasks

- [ ] After sign-out the old access token is still accepted until it expires: `signOut()` revokes refresh tokens only. Decide the JWT expiry, or check session validity server-side for sensitive calls.
- [ ] A password reset (`updateUser({ password })`, authController.ts:428) does not sign out other devices — call `signOut({ scope: 'others' })` after it.
- [ ] Check that sign-up and reset answer the same for known and unknown e-mails (not verified).
- [ ] Auth settings live only in the Supabase dashboard (`supabase/config.toml` holds just `project_id`) — list them (OTP length 6, expiry 900s, autoconfirm off, SMTP, redirect URLs).

## Evidence

- src/features/auth/session/authController.ts (lines 116, 414 `signOut()`; 421 reset; 428 update password)
- src/features/auth/components/ProtectedRoute.tsx, src/integrations/supabase/client.ts (`flowType: 'pkce'`)
- src/features/auth/session/authController.test.ts, components/AuthModal.test.tsx
