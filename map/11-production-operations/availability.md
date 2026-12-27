---
status: not-started
guidance: 1
---

## Decision

No health check or uptime monitor exists; the only out-of-band job is a keep-alive ping so the free-tier Supabase project does not auto-pause.

## Tasks

- Add an external uptime check on demo.brandingos.ai and the Supabase REST/Auth endpoints.
- Prove it: stopping the database makes the check fail within one interval.
- Route a failure through alerting and test it once on purpose.

## Evidence

- .github/workflows/supabase-keepalive.yml: pings `/rest/v1/` every 3 days; the old project paused and was lost (see src/integrations/supabase/client.ts header).
