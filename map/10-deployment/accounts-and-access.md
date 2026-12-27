---
status: in-progress
guidance: 1
---

## Decision

The GitHub repo `hamzaxezzat/brand-os-studio` is PUBLIC with three collaborators (hamzaxezzat, OmarNehad, Nedal-Elnono); every production deploy step beyond the `demo` push (migrations, functions, secrets, cron, DNS) is run by hand from one person's logged-in CLI.

## Tasks

- Ask Hamza (product owner; 2026-12-22): who owns Cloudflare, Supabase, Resend, Stripe and the brandingos.ai registrar, and does a second person have their own login with 2FA?
- Confirm with the user: for Cloudflare, Supabase, the registrar, Resend, Stripe, Google/Meta OAuth and each AI vendor — who owns it, who else can log in, 2FA on, where recovery codes are.
- Add CODEOWNERS / branch protection on `demo` and `main` (no rulesets; this checkout's account has push but not admin).
- Move migrations and function deploys into a pipeline so no release depends on one person's laptop session.
- Revoke the exposed GitHub `gho_` token if not done (docs/phase-2/SECURITY-E6-runbook.md item 4).

## Evidence

- `gh api repos/hamzaxezzat/brand-os-studio` → `private:false`, `permissions.admin:false`; `/collaborators`; `/rulesets` → `[]`
- No CODEOWNERS file in the repo.
- docs/BRANCHING.md (release = one person's manual push); docs/access-architecture/14-deployment-record.md (migrations/functions/secrets run from a logged-in CLI)
