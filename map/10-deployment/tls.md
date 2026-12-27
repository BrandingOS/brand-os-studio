---
status: in-progress
guidance: 2
---

## Decision

TLS is Cloudflare's (Pages custom domain, Google CA cert) and Supabase's (HTTPS REST); nothing is renewed by hand.

## Tasks

- Check `demo-25t.pages.dev` and `www.brandingos.ai` (connection reset / no answer from this network) and the `demo-b` host.
- Confirm Cloudflare "Always Use HTTPS" covers every hostname in the zone.

## Evidence

- Holds (checked hosts): valid cert and HTTP→HTTPS. Checked: `curl -sI http://demo.brandingos.ai/` → 301 `Location: https://demo.brandingos.ai/`; `http://brandingos.ai/` → 301; both HTTPS 200.
- Holds: no self-renewed certs. Checked: CLAUDE.md "SSL active, Google CA, HTTP validation" (Cloudflare-managed).
- Holds: DB connection from production requires TLS. Checked: browser talks to `https://ciojgoozobzbeglwdxcz.supabase.co`; Edge Functions use SUPABASE_URL (https).
- Not checked: every hostname in the zone.
