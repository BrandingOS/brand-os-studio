---
status: not-started
guidance: 1
---

## Decision

None yet. Every part logs with bare `console.*`: 136 calls in `src/`, plus every Edge Function (for example `stripe-webhook` logs workspace ids in free text). There is no logger, no agreed fields and no redaction.

## Tasks

- Pick a small structured logger for the Edge Functions: JSON lines with request id, function, user id and outcome, with tokens, emails and passwords redacted.
- Add a `no-console` lint rule, with an allow-list for the logger.
- Add a test that a log line containing a token, a password and an email comes out redacted.

## Evidence

- `grep -rn "console\.\(log\|error\)" src | wc -l` → 136; eslint.config.js has no `no-console`
- supabase/functions/stripe-webhook/index.ts (console.log per event)
