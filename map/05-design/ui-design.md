---
status: in-progress
guidance: 2
---

## Decision

The visual spec is the owner's "BrandingOS Design System" (claude.ai design project), implemented as tokens in `src/shared/ds/tokens.json` → generated `tokens.css`/`tokens.ts` (warm cream light / warm charcoal dark, 4px spacing, one easing). Chrome never wears the customer's brand; customer-brand colour goes through `shared/brand/brandPalette.ts`.

## Tasks

- [ ] Move or document raw values: 388 six-digit hex literals in `src/**/*.css` outside the DS tokens (some are customer-brand CONTENT, e.g. Bento fallbacks — list those as exceptions).
- [ ] Finish token convergence per `docs/ds-token-convergence.md` (`workspace.css` `[data-workspace]` tokens and shadcn HSL tokens still paint live surfaces).
- [ ] Put the design-file link in the map and confirm it sits in a team workspace, not one person's account.
- [ ] Have someone who did not make the designs open every core screen from that link.
- [ ] Check chrome text/icon contrast against the target (brand palettes are checked by `brandPalette.test.ts`; DS chrome is not).

## Evidence

- src/shared/ds/tokens.json, scripts/gen-ds-tokens.mjs, src/shared/ds/tokensSync.test.ts
- /_dev/design-system (live token controller), src/pages/_dev/design-system/
- Holds: Every interactive element has a visible focus state — partially: DS defines `--ds-focus-ring`/`--ds-focus-border` (tokens.json); not verified on Classic/shadcn surfaces.
