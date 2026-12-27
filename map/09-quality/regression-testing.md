---
status: in-progress
guidance: 1
---

## Decision

Bug fixes usually land with a pinning test (the repo convention "Pinned by …"), but it is not enforced and main is not protected.

## Tasks

- Protect `main` so a failing suite blocks the merge (no rulesets today; work is pushed directly).
- Name the changed areas in each release's checks (`git log origin/demo..origin/main`).

## Evidence

- Holds (mostly): recent fixes include a test. Checked: `git show --stat` on 84955ee5, 15b06fbb, 980d3771, e63cd416 each touch a test file; dd55d803 and 9c87e769 do not.
- Fails: main cannot be merged into with a failing suite. Checked: `gh api repos/hamzaxezzat/brand-os-studio/rulesets` → `[]`; last main CI red.
- Fails: release checks name the areas changed. Checked: no release checklist in docs/BRANCHING.md.
