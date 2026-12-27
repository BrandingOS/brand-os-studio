---
status: in-progress
guidance: 1
---

## Decision

The admin panel lives at `/admin/*`, behind `ProtectedRoute role="moderator"`: users, workspaces, brands, subscriptions, early access, announcements, plan-entitlement overrides ("feature flags"), reports, activity, and a community-template approval queue. `admin-invite` checks `user_roles.role = 'admin'`. The audit log `audit_events` (042) is append-only and written by SQL functions.

## Tasks

- Call each admin table, RPC and function directly as a signed-in non-admin and confirm the refusal. The route guard is client-side; the real gate is RLS and the function checks.
- Settle on one admin model. `admin-invite` reads `user_roles`, the route uses moderator/admin/super_admin, and the deferred 009 adds `profiles.is_admin`.
- Confirm admin actions from the panel write `audit_events` with actor and change. Nothing in `src/features/admin` references it.
- List the common support fixes and whether each is possible without the SQL console.

## Evidence

- src/App.tsx:851-870, src/features/admin/pages/*, supabase/functions/admin-invite/index.ts:13-27
- supabase/migrations/20260829070000_042_audit_events.sql
