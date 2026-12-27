---
status: in-progress
guidance: 1
---

## Decision

The one experiment in code is the landing's early-access waitlist (role, timing, favourite feature, tester commitment) writing to Supabase `early_access`; demo.brandingos.ai is open as a demo. So far ==only early-access sign-ups==: no outside user has used the product yet (user, 2026-12-22).

## Tasks

- Count the sign-ups and write what they taught.
- Write a threshold for the waitlist before reading its result.
- Record consent per entry: the form sends no consent field (landingpage/src/lib/supabase.ts).

## Evidence

- landingpage/src/components/MultiStepEarlyAccess.tsx, landingpage/src/lib/supabase.ts
- supabase/migrations/20260413100000_005_early_access_admin.sql
