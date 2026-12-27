---
status: in-progress
stack: [Resend, Supabase Auth SMTP]
guidance: 2
---

## Decision

The only email is transactional auth mail (sign-up code, reset, invite). Supabase Auth sends it over Resend SMTP as `BrandingOS <no-reply@brandingos.ai>`, at 60/h. Templates are versioned in `supabase/templates/auth/` and pushed by `scripts/push-auth-templates.mjs`.

## Tasks

- Publish a DMARC record. `dig TXT _dmarc.brandingos.ai` returns **nothing**. DKIM (`resend._domainkey`) and SPF/MX on `send.brandingos.ai` exist.
- Send a test mail to Gmail, Outlook and iCloud and check SPF, DKIM and DMARC pass in the headers.
- Confirm Resend's suppression list catches hard bounces. Nothing in the repo handles bounces.
- Decide what happens at the 60/h auth mail limit. A sign-up burst would block codes for everyone.

## Evidence

- CLAUDE.md "Auth… Transactional e-mail goes through Resend"; supabase/templates/auth/; c5e9c146
- `dig +short TXT resend._domainkey.brandingos.ai` → DKIM key; `dig TXT send.brandingos.ai` → `v=spf1 include:amazonses.com ~all`
