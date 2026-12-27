---
status: in-progress
guidance: 2
---

## Decision

Personal data: `auth.users` + `profiles` (name, e-mail, avatar, OAuth identity), `workspace_members`/`workspace_invitations` (invitee e-mails), `early_access` (landing sign-ups), `audit_events`/`activity_log`, Stripe customer ids in `subscriptions`/`invoices`, and user-uploaded brand material in Storage. In-app account deletion exists: request with a 7-day grace, daily purge of rows and blobs, invoices kept in `billing_archive`. No analytics, tag manager or replay script is loaded (none in package.json or index.html), so no consent banner.

## Tasks

- Ask Hamza (product owner; 2026-12-22): which countries' privacy law applies (same answer as 06-architecture/regulations).
- [ ] Add the missing processors to `/privacy`: it lists Supabase, Cloudflare, Google & Meta (OAuth), Stripe, Anthropic & OpenAI — not Google Gemini (image generation is live on Nano Banana), Resend (auth e-mail), or the stock-photo/font CDNs. Meta OAuth is listed but only Google sign-in is wired.
- [ ] Confirm with the user: where users live, retention per data kind (audit, early-access, AI job diagnostics), and which processors have a signed DPA.
- [ ] Delete a test account in production and check every table and bucket above (only the SQL test runs today).
- [ ] Decide whether any field needs encryption at rest beyond Supabase's disk encryption (none is column-encrypted).
- [ ] Decide on Google Fonts loading from Google's CDN for EU visitors.

## Evidence

- supabase/migrations/20260819000000_029_account_deletion.sql, supabase/functions/purge-deleted-accounts/index.ts, supabase/tests/029_account_deletion.test.sql
- src/pages/legal/PrivacyPage.tsx (processor list), src/pages/legal/AccountDeletionPage.tsx
- Holds: After rejecting consent, no analytics or replay request leaves the browser. Checked: no analytics/replay package in package.json or landingpage/package.json, no tag in index.html / landingpage/index.html.
