---
status: in-progress
guidance: 2
---

## Decision

Draft: Canva Brand Kit (high threat), Figma (medium), Looka/Brandmark (medium), Frontify/Bynder (low, enterprise), brand.ai (low, compliance auditing). The idea is marked "a genuine market gap". The first version imports from what the owner already has: uploaded files and their website (`scan-website`).

## Tasks

- Confirm with the user: the competitor list and the "open" verdict.
- Add at least one non-product alternative (hiring a designer/agency, a PDF guideline + shared drive).
- Add links, and for each alternative the strength to match or give up.

## Evidence

- docs/BRANDOS-PROJECT-MASTER.md section 1 "Strategic Position", 10.1 "Competitive Feature Matrix"
- docs/Pitch-Deck.docx slide 11
- supabase/functions/scan-website/, src/features/onboarding/website/ (import from a website: decided in code)
- Holds: It is decided whether the first version needs an import, and from what. Checked: src/features/onboarding/website/fromWebsite.ts and BrandDropzone uploads.
