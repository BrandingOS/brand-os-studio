# Brand Director

`/onboard-brand/invent`: a name and one sentence in, six complete brand worlds
out, one of them built into a real brand. **No AI model is called.** Every
decision is code, so it is free, instant, works offline and the same brief
always gives the same answer.

## The thesis

A strong identity is ONE transformable thing that obeys one rule at five
levels: logo, graphics, layout, look, words. Categories look alike because
everyone picks the school their trade expects. So the Director finds something
true in the brief, turns it into a form, and dresses it in a school the trade
does NOT expect, as long as the tone still holds.
(`docs/brand-brain/` is the study this came from; `specs/003-brand-director/` the spec.)

```
brain/read      sentence + name → Brief: trade, truths WITH the words that proved them, feel
brain/ideas     Brief → ideas from seven sources (name, truth, trade, letter, fusion, character, abstract)
brain/think     casts idea × school, builds each World, throws out what fails
brain/schools   13 art-direction schools: what each part may be
brain/palette   16 colour structures, in OKLCH, with text contrast guaranteed
brain/type      14 pairings over self-hosted faces (public/brand-fonts)
brain/voice     tagline, headlines, principles, Arabic written not translated
marks/          17 mark families, 112 symbols, wordmark treatments, the critic
scenes/         18 graphic devices, flat pieces and in-world mockups
ui/ model/      the five steps; the step is in the URL
persist/        saveWorld → onboarding-logo's commitBrand (no second write path)
export/         the zip: logo files, scenes, PDF, tokens
```

## Rules that bind

- **Pure and headless.** `core brain marks scenes` touch no DOM. The bench,
  the tests and the browser run the same code.
- **Deterministic.** `rng(seed)`, never `Math.random` or the clock.
- **A mark is ONE compound path.** Never a mask or a white shape on top:
  recolouring a logo repaints every fill.
- **No live text in artwork.** Everything is outlines, so what is previewed is
  byte for byte what is exported.
- **The drawing keeps the idea's promise** (`keepsPromise`). An idea called
  "Half moon" must have a moon in its mark, and a fusion must hold both halves.
  An idea that cannot be drawn honestly is dropped, not relabelled.
- **Voltage.** A calm brief wears the same colour structure at lower chroma
  (`voltage`). The brief's temperature outweighs the school's.
- **Nothing may turn into a hate symbol.** The critic refuses 3, 4 and 5 fold
  turning forms with no mirror image. Do not loosen it.
- **Never copy.** Principles were studied; no identity, name or artwork was
  taken. The UI says plainly that trademarks are not checked.
- **A changed part changes alone** (`refine`). The idea stays; a different idea
  is a different card.

## Judging it

Unit tests prove it is valid. Only looking proves it is good:

```bash
scripts/brand-bench.sh scripts/brand-bench/director.mts out.png covers 0-10
scripts/brand-bench.sh scripts/brand-bench/director.mts out.png marks 0-10
scripts/brand-bench.sh scripts/brand-bench/director.mts out.png world 3 0
```

Twenty briefs live in `scripts/brand-bench/briefs.ts`. Change a rule, look at
all twenty.

## Adding to it

A symbol: one `SymbolDef` in `marks/symbols/`, its id in `core/vocab.ts`, its
words in `brain/copy/symbols.ts`. A school: one entry in `brain/schools.ts`. A
face: `scripts/fetch-brand-fonts.mjs`, then a pairing in `brain/type.ts`.
