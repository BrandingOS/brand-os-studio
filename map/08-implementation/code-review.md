---
status: in-progress
guidance: 1
---

## Decision

Work mostly lands by direct push or fast-forward, without PRs. The repo has only two PRs: #5 was merged with 5 reviews, and #1 was closed. Branch protection is off, so nothing requires a review.

## Tasks

- Ask Hamza (product owner; 2026-12-22): who reviews code, and should `main` and `demo` require a PR with green CI?
- Confirm with the user: who reviews (a second person, or self-review plus Claude review), and whether `main` should require a PR.
- Add CODEOWNERS for the sensitive paths: `supabase/migrations/`, `supabase/functions/`, `src/features/auth/`, `functions/_middleware.ts`.

## Evidence

- `gh pr list --state all` → #5 MERGED (5 reviews), #1 CLOSED; `gh api …/branches/main` → protected: false
