---
status: in-progress
guidance: 1
---

## Decision

Roles in the schema: platform `app_role` admin/user plus a super_admin path (admin panel, template approval queue); workspace Owner · Admin · Member · Guest; brand Manager · Editor · Designer · Viewer; anonymous viewers of public share links (`/i/:token`) and landing visitors. Personas, confirmed by the user 2026-12-22 as all three at once: business owner/startup founder, designer/freelancer, agency managing many brands.

## Tasks

- Write which workspace/brand roles each of the three personas holds.
- Write whether one account can hold several roles (one workspace role, per-brand roles) and in what scope.
- List internal personas (admin, super admin) with what they can do.

## Evidence

- docs/access-architecture/adr/ADR-002-roles.md (accepted 2026-08-29)
- supabase/migrations/20260829000000_035_access_enums_and_columns.sql, 20260413000000_004_super_admin.sql
- src/pages/i/[token].tsx
