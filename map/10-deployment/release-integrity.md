---
status: in-progress
guidance: 1
---

## Decision

The SPA is built by Cloudflare from a git branch (traceable to a commit); migrations and Edge Functions are built and pushed from a laptop, so they trace to nothing.

## Tasks

- Deploy Edge Functions and migrations from CI so each traces to a run and commit.
- Produce a dependency list per release (e.g. `npm sbom` from package-lock.json).
- Decide whether `demo` needs protection against force-push (a tampered branch is what Cloudflare would build).

## Evidence

- package-lock.json; ci.yml `npm ci`
- Fails: every artifact traces to a pipeline run. Checked: 14-deployment-record.md (`supabase db push`, `supabase functions deploy` run by hand).
