---
status: in-progress
guidance: 1
---

## Decision

A web app: the owner types a brand name and drops in what they have (files, links, a website, or nothing); the system reads it into one structured brand (logo system, colours, type, strategy), the owner confirms each value, and kit deliverables, guidelines and AI designs are generated from that brand. Data is per workspace (the workspace is the tenant; brands belong to a workspace, shared with members by role).

## Tasks

- Pass the external dependencies to initial-feasibility: Supabase (auth, Postgres, storage, Edge Functions), Anthropic (via `anthropic-proxy`), image vendors (Google, OpenAI; fal/Cloudflare/HF unkeyed), Stripe, Resend, Cloudflare Pages, Google Fonts / Fontsource, target websites read by `scan-website`.

## Evidence

- src/features/onboarding-v4/, src/features/onboarding/bridge/v4Bridge.ts (name → material → understanding → review → Setup)
- landingpage/src/sections/ (the four-step "how it works" copy)
- docs/access-architecture/adr/ADR-001-workspace-is-the-tenant.md, supabase/migrations/20260829000000_035_access_enums_and_columns.sql
- Holds: The concept names the form, the main user action and what the system does. Checked: src/features/onboarding/bridge/v4Bridge.ts and the onboarding routes in src/App.tsx.
- Holds: Shared versus per-user data is decided. Checked: ADR-001 and migrations 035-039 (workspace tenancy + RLS).
