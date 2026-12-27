---
status: in-progress
guidance: 1
---

## Decision

As built: onboarding (brief, uploads, website scan, start-from-logo); Setup (logo system, colours, type, strategy); Brand Kit with exports; Guideline builder; Design Studio with AI image generation and templates; Folders (Library · Designs · Kit); Identity page and public share links; Bento; vectorizer tool; workspaces, invitations, roles; plans, credits and Stripe checkout; account deletion; admin panel.

## Tasks

- Trace every route in src/App.tsx and every Edge Function to a requirement.
- Write allowed transitions for every status field (invitations, credit reservations, kit deliverables, image jobs, onboarding marker).

## Evidence

- src/App.tsx, supabase/functions/, docs/FEATURES.md
- Holds: Account deletion, password reset and admin capabilities are on the list. Checked: supabase/migrations/20260819000000_029_account_deletion.sql + functions/purge-deleted-accounts, auth reset page (CLAUDE.md "Auth"), src/pages/legal/AccountDeletionPage.tsx, admin routes in src/App.tsx.
