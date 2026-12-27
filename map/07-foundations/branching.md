---
status: in-progress
guidance: 2
---

## Decision

`main` is the trunk, with short-lived `feat/<name>` branches. Releasing means fast-forwarding `demo` to `main`, which Cloudflare Pages then builds (docs/BRANCHING.md, 2026-10-24). GitHub enforces none of this.

## Tasks

- Protect `main` and `demo`. Today `gh api …/branches/<b>` shows `protected: false` for main, demo and the default branch, so a direct push is accepted.
- Require CI to pass before a merge. No check is required now.
- Set GitHub's default branch to `main`. It is currently `feat/build-intent-workspace`, a branch docs/BRANCHING.md lists as archived.
- Prune the branches. There are 30+ remote branches (`comeback`, `comeback-merge`, `nedal-refactor`, `phase-*`…), and work is happening on `comeback-merge` rather than a `feat/*` branch. The guide says only main/demo/dev/x/feat/* should exist.

## Evidence

- docs/BRANCHING.md
- `gh api repos/hamzaxezzat/brand-os-studio --jq .default_branch` → feat/build-intent-workspace
- `git branch -r` → 30+ branches
