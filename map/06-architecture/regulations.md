---
status: in-progress
guidance: 1
---

## Decision

Not decided. The product collects accounts (name, e-mail, OAuth identity), uploaded brand material, payments through Stripe and early-access sign-ups; it publishes a privacy page (`/privacy`, last updated 2026-04-15) and an account-deletion page (`/account-deletion`, 7-day erasure) but no terms of service, no cookie notice and no statement of which laws apply.

## Tasks

- Ask Hamza (product owner; 2026-12-22): where are the company and the users (EU/UK · Gulf · Egypt/Jordan · global)? That decides GDPR and the terms.
- [ ] Confirm with the user: where the users and the company are (EU/UK, Gulf, Jordan, US…), and whether children may sign up.
- [ ] Mark each area applies / does not, with a reason: privacy law (GDPR/UK GDPR or local), consumer and subscription-cancellation rules, VAT/sales tax on Stripe subscriptions, e-mail marketing consent, AI-generated-content disclosure, accessibility law.
- [ ] Point each requirement at the step that builds it (personal-data, payments, legal-and-compliance).
- [ ] Add terms of service (none found in `src/pages/legal/` or the landing).

## Evidence

- src/pages/legal/PrivacyPage.tsx, src/pages/legal/AccountDeletionPage.tsx; routes in src/App.tsx:385–386
- supabase/migrations/20260819000000_029_account_deletion.sql (grace period, `billing_archive` keeps tax records)
