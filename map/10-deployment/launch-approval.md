---
status: in-progress
guidance: 2
---

## Decision

Not recorded: releases go live when someone fast-forwards `demo`.

## Tasks

- Ask Hamza (product owner; 2026-12-22): who accepts a `demo` release and says go.
- Confirm with the user: who says go for a `demo` release, and is demo.brandingos.ai considered launched?
- Before going wide: error tracking, alerting, uptime checks, logs, a tested restore and event tracking — none is visible in the repo except the keep-alive ping; have the approver accept each gap in writing.

## Evidence

- docs/BRANCHING.md "Releasing"; .github/workflows/supabase-keepalive.yml (only monitoring found)
