---
status: in-progress
guidance: 2
---

## Decision

The SPA ships by `git push origin origin/<branch>:refs/heads/demo` (fast-forward), which Cloudflare builds automatically; the database and Edge Functions ship by hand with the Supabase CLI. CI runs only on `main` and does not gate the `demo` push.

## Tasks

- Gate the `demo` deploy on green CI for the exact commit (CI is red on main today; `demo` has no CI trigger).
- Put migrations + function deploys in a pipeline, or record each manual run with its exact command and commit (done once, 2026-09-03).
- Make the live build show its commit (e.g. inject the SHA) so live can be matched without wrangler access.

## Evidence

- docs/BRANCHING.md "Releasing"; .github/workflows/ci.yml (`branches: [main]`)
- Fails: failing test blocks production deploy. Checked: run 40081967707 red; nothing checks before Cloudflare builds `demo`.
- Holds (SPA only): live matched to a commit. Checked: `origin/demo` = edf8982b; 14-deployment-record.md "live bundle contains my_access".
