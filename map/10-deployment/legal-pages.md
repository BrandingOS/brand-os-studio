---
status: in-progress
guidance: 1
---

## Decision

Privacy policy at `/privacy` (SPA, last updated 2026-04-15), account deletion at `/account-deletion`, terms at `/terms` (static `landingpage/public/terms.html`); all three return 200 on demo.brandingos.ai.

## Tasks

- Link privacy and terms from sign-up (`AuthModal`) and the landing footer; nothing links them today.
- Update the processor list: it names Supabase, Cloudflare, Google/Meta OAuth, Stripe, Anthropic, OpenAI, but not Resend (email), Google Gemini, fal, Hugging Face, Cloudflare AI, Pollinations; check the data kinds (uploaded logos/fonts, website scans).
- Check dependency licenses against how the product ships.

## Evidence

- src/pages/legal/PrivacyPage.tsx; src/App.tsx routes `/privacy`, `/account-deletion`; landingpage/public/{privacy,terms}.html
- Holds: stable addresses. Checked: `curl` → /privacy 200, /privacy.html 308 → /privacy, /terms.html 308 → /terms.
- Fails: linked from the product. Checked: `grep -i privacy` in AuthModal.tsx and landingpage/src → none.
