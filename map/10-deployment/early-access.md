---
status: in-progress
guidance: 1
---

## Decision

The landing collects early-access sign-ups (`early_access` table, anon insert-only), and the product runs as a "demo" with a handful of accounts (13 users, 64 brands on 2026-09-03, many of them QA). The user confirmed 2026-12-22: ==the early group is waitlist sign-ups only==; nobody outside the team uses the product yet.

## Tasks

- Decide how waitlist people get invited in, how they give feedback, and what says it is ready to go wide.
- Record exit criteria and tell the group what changes at launch.

## Evidence

- landingpage/src/lib/supabase.ts; CLAUDE.md "early_access table uses RLS"
- docs/access-architecture/14-deployment-record.md preflight table (users 13, QA brands deleted)
