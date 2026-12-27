---
stage: 10   # the furthest phase reached; raise it as the project moves
types: [web, service]   # what it ships, any of: web, mobile, desktop, service, library, cli, game, ml, embedded, extension
features: [backend, accounts, payments, email, llm, user-content, webhooks]
review: all   # every decided step counts once someone who did not do the work checks it; key or none to relax
---

# brandingos

BrandingOS is a web app where a business owner builds a brand identity (logo system, colours, type, strategy) and turns it into deliverables — a brand kit, guidelines, designs — with AI help. It is a Vite/React SPA on Supabase, deployed as a demo at demo.brandingos.ai with the marketing landing at `/`. ==Production ships from the `demo` branch==, not `main`; the map lives on the branch the team merges into.

## Rules

- Every table a migration creates turns RLS on in that migration, and every service-role Edge Function opens with `requireCaller`/`requireCapability`/`requireCronSecret`; ==the client is never the access boundary== (06-architecture/authorization)
- A release is ==a fast-forward of `demo`, never a merge==: `git push origin origin/<branch>:refs/heads/demo`. (10-deployment/release-pipeline)

## Pitfalls

- Plan limits shown to users are hard-coded in `src/pages/settings/plans.tsx` and ==disagree with `plan_entitlements`== (Free 1 vs 2 brands, Pro 5 vs 10); the database is what enforces them (04-planning/pricing)
- `import.meta.env?.VITE_…` (optional chaining) makes Vite inline the whole env object, so any key in a local `.env` ships in the bundle; ==never optional-chain `import.meta.env`== and never deploy a local build (06-architecture/security-and-privacy)
- `public.early_access` exists in production but no migration creates it; ==a fresh database has no early-access table== (06-architecture/database-design)
- The Supabase client defaults to ==the production project when `VITE_SUPABASE_URL` is unset==, so dev, tests and previews reach live data. (10-deployment/environment-config)
- ==CI does not gate the `demo` push==: CI runs only on `main`, and Cloudflare builds whatever lands on `demo`. (10-deployment/release-pipeline)
- `stripe-webhook` is deployed with gateway JWT checks on, so ==every Stripe event is refused with 401== before the handler runs (08-implementation/payments)
- `typecheck-ratchet.mjs` ==passes when tsc cannot run==: output with no error lines counts as zero errors (07-foundations/ci-foundations)
