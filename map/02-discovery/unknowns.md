---
status: in-progress
guidance: 1
---

## Decision

Open questions found so far: real users and paying customers; whether Stripe is live; vendor secrets for fal/Cloudflare/HF; whether the critic should gate output; whether this is a client project.

## Tasks

- Confirm with the user: the list, and name the decision each blocks.
- Give each a Task with a way to find the answer.

## Evidence

- CLAUDE.md ("Not built, and known" notes; "Owner action left: set vendor secrets + deploy")
- supabase/functions/stripe-checkout/index.ts (price ids from env)
