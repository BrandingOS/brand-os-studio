# 003 — Brand Director

**Owner ask (2026-12-12):** study rebrand.gallery like an art director, give BrandingOS its own head, and let
a customer get a COMPLETE brand — idea, logo, colour, type, graphics, voice, applications — **without using AI**.
Decide everything alone; come back with a strong result.

## What it is

A third way into BrandingOS. Today an owner can upload a brand, or bring a logo. With neither, the product had
only a style picker that produced no logo. **Brand Director** takes a name and one sentence, thinks the way a
studio does, and answers with several finished brand worlds, each argued, each drawn as real vectors.

No model call anywhere in it: it works offline, costs nothing per brand, answers in seconds, and gives the same
answer to the same brief. (`DirectionGenerator`-style seams stay open for a model later.)

## How the customer uses it — `/onboard-brand/invent`

1. **Brief** — name + one box ("what do you do, and what makes it yours?"). One optional dial: *Safe · Distinctive · Daring*.
2. **Ideas** — "what we heard" as editable chips, then a wall of brand ideas. Each card is a real poster, mark,
   palette and one-sentence idea. *Show me more* never repeats an idea.
3. **World** — the chosen idea as a full case study: the idea, how the mark is built, colour, type, the graphic
   device, ten-plus applications, voice. Beside it a small set of changes in plain words: *another mark*,
   *another colour*, *other type*, *louder / quieter*. Changing one part keeps the rest.
4. **Build** — becomes a normal BrandingOS brand through the same seams as every other onboarding path
   (Library, logo system, Core, voice, rules), so Setup, Brand Kit, Guideline and Design work on it at once.
   Applications are saved into Brand Assets; everything downloads as one zip of SVG + PNG.

## How it thinks

`brief → truths → ideas → worlds → critic → a diverse few`

- **Truths.** Words in the sentence are read as concepts with evidence ("slow" → patience). The sector adds its
  own objects, verbs and clichés. The NAME is read too: meaning, initial, repeated letters, stretchable vowels.
- **An idea is one transformable noun.** It must yield a rule at five levels: mark, device, layout, type/colour,
  voice. An idea that cannot is decoration and is dropped.
- **Schools.** Thirteen art-direction schools, each a coherent preset. Pick the one *least expected for the
  sector* that still meets the tone; the dial says how far to go.
- **The critic** is code: the mark passes 16px, mass, gap and element budgets; the palette has a tinted dark, an
  uneven ratio, an accent away from the category's hue; siblings must differ in idea, mark family and school.

## Non-goals

- Copying any identity. The catalogue taught principles (docs/brand-brain); nothing of theirs is stored.
- Photography or AI imagery. Applications are drawn.
- Trademark clearance. The UI says so plainly before building.

## Rules that bind

- The engine is PURE and headless (`core/ brain/ marks/ scenes/`): no DOM, no React, no network but font files.
- Every mark is one compound path; every headline is an outline. Preview bytes = exported bytes.
- Deterministic: all variation comes from `rng(seed)`. Never `Math.random`.
- Written through `onboarding-logo/persist/commitBrand` — no second write path.

## Done when

- Twenty varied briefs each give six worlds that differ at a glance, with no critic failure.
- The flow works in the browser from brief to a saved brand, and is usable at 1280 / 930 / 760 / 390.
- Unit + browser tests green; no new type errors; build passes.
