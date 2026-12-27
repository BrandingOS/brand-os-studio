---
status: in-progress
guidance: 1
---

## Decision

`brandingos.ai` uses Cloudflare DNS (`athena.ns.cloudflare.com`); `demo` is a proxied CNAME to `demo-25t.pages.dev` added in the dashboard. Mail goes out through Resend as `no-reply@brandingos.ai` (domain verified per CLAUDE.md).

## Tasks

- Confirm with the user: registrar, auto-renew and registrar lock, and who besides the owner can log in to the registrar and Cloudflare DNS.
- Check SPF, DKIM and DMARC for the Resend sending domain (DoH lookup from here was unreliable; `_dmarc.brandingos.ai` returned NXDOMAIN once).
- Review records for stale ones (`www.brandingos.ai` did not answer; `dev`/`x` projects).

## Evidence

- dns.google `_dmarc.brandingos.ai` → Status 3 (NXDOMAIN), SOA athena.ns.cloudflare.com
- CLAUDE.md "Demo environment", "Transactional e-mail goes through Resend"
