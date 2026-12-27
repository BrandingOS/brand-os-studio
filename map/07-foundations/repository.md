---
status: in-progress
guidance: 2
---

## Decision

The code lives on GitHub at `hamzaxezzat/brand-os-studio`, a **public** repo under a personal account (not an organization).

## Tasks

- Run a secret scanner (gitleaks or trufflehog) over the full history (1,777 commits) and rotate anything it finds. Neither tool is installed, and no scan has been recorded. `.env` was committed from 8a7eff88 (2025-08-19) until 64b0e2bf (2026-04-16). A manual look found only public Supabase anon keys in it.
- Give the repo a second admin. Right now `hamzaxezzat` is the only admin; `Nedal-Elnono` and `OmarNehad` have write access.
- Write down why GitHub, why the repo is public, and how to move off it.
- Confirm with the user: whether the repo should be public at all.

## Evidence

- `git remote -v` → github.com/hamzaxezzat/brand-os-studio; `gh api repos/…` → `visibility: public`
- `gh api repos/…/collaborators` → one admin, two writers
- `git log --all -- .env` → 64b0e2bf "untrack .env (was committed before being gitignored)"
