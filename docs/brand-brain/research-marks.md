# Research: how marks are constructed

Input for the deterministic brand engine. Principles only; brands are named as references, nothing here reproduces a specific logo.

## 0. Evidence base (read this first)

- Source: Rebrand catalogue via MCP. **The account's daily cap (20 searches) cut the study short: 10 productive searches + 1 empty, not the planned 25-35.**
- Looked at: **~80 stills from 62 distinct identities** (9 searches on `symbol`, pool of 177 shots; 1 on `logo-construction`, pool of 359).
- **Not reached: `wordmark`, `horizontal-lockup`, `icon-set`, and every write-up.** So sections 3, 4 and most of 5 are professional practice, not catalogue observation. Each claim below is tagged **[O]** observed in stills, **[E]** my estimate measured by eye off a 640px still (±15%), or **[I]** inferred / general craft knowledge.
- Re-run when the cap resets: wordmark (altered letter, ligature, stencil, ink trap, serif contrast, slab, rounded), horizontal-lockup, icon-set, and 10-15 write-ups.

Conventions: mark drawn in a 100×100 box. `s` = stroke width, `g` = gap, `r` = corner radius, `n` = count.

## 1. Typology: 17 construction families

Each: principle → says → right/wrong → recipe → parameters → letter / concept absorption.

**F1 Geometric initial.** A letter rebuilt from 2-3 primitives, not typed. Says: precise, engineered, confident. Right: software, finance, infrastructure. Wrong: craft, heritage. Recipe [O/E]: 3×3 or 4×4 unit grid; rectangle stem + quarter/half-circle bowl; `s` = 1 unit = 25-33 of 100; terminals square or full-round (`r = s/2`); counters ≥ 0.6·s. Params: grid 3-5, `s` 18-34, terminal {square, round, 45° chamfer}, slant 0-12°. Letter: is the letter. Concept: swap one primitive (quarter-circle = growth arc, dot = person). Refs: F-Secure, Astre Collective, Epidemic Sound, Gamma, Calendly.

**F2 Interlocked monogram.** Two letters sharing a stem or passing over/under. Says: heritage, partnership, luxury. Right: hospitality, fashion, law, clubs. Wrong: single-word tech names. Recipe [O/E]: same glyph offset by 0.45-0.6 of its width, or mirrored on a shared vertical axis; at each crossing the under-stroke is broken with `g` = 0.12-0.2·s. Params: offset, shared-stem yes/no, serif/sans, contrast. Concept: union, family, two founders. Refs: Rolls-Royce, Maison Hertig, Cloudbees, Ultimate Sevens.

**F3 Letter-picture hybrid.** One silhouette reads as initial and as object. Says: wit, ownership of the name. Right: when the letter's skeleton already resembles the object (A=tree/peak, D=profile/door, O=sun/eye, S=path, Z=bolt/fold, M=mountain/crown, V=valley/tick). Wrong: forced pairs. Recipe [O]: keep the letter's outer contour intact, spend the picture on the counter or one limb. Params: lookup table letter→compatible objects, picture budget ≤ 30% of area. Refs: Abitibi-Témiscamingue (conifer = A+T), DAVID, Zipline, Hazel.

**F4 Negative-space cut.** A solid mass; the idea is a hole or channel cut from it. Says: clever, calm, premium. Right: almost anywhere; best one-colour performer. Recipe [O/E]: union silhouette first, then subtract a second shape with a mask; channel width 3-5 of 100 at display size but **≥ 7 for small-size variant**; cut exits the edge in 1 place only. Params: host shape, cut shape, cut angle (0/30/45/60°), cut width. Letter: cut the initial's counter into a host shape. Concept: arrow (growth), leaf (nature), path (journey). Refs: Robinhood, Docker, DailyFood, True Anomaly.

**F5 Modular unit grid.** One unit (square, rounded square, bar) repeated on a lattice; some cells empty. Says: systems, building blocks, logistics, data. Wrong: care, luxury. Recipe [O/E]: 3×3 to 5×5 cells; `g` = 0.2-0.3 of cell; 3-17 units; fill ratio 55-80% of cells; unit `r` 0-25% of cell. Params: grid, unit shape, mask pattern, fused vs separate. Letter: render the initial as a bitmap at 3×5 or 5×5 then delete 1-2 cells for character. Concept: blocks = assembly, stair-step = growth. Refs: Idealworks, Replit, Two Blocks, Stage.

**F6 Stripe / bar build.** Form drawn only by parallel bars of varying length. Says: speed, signal, scan, rhythm. Recipe [O/E]: 4-7 bars; `g` = 0.5-0.6·bar; bar ends square or sheared 10-20°; silhouette defined by bar lengths. Params: n, orientation, shear, envelope shape (letter, circle, arrow). Letter: clip bars to the glyph outline. Concept: data, motion, layers. Refs: Phytoca, Dashlane, EUDI Wallet (nested chevrons clipped by a circle).

**F7 Radial burst.** n identical rays round an empty centre. Says: energy, spark, idea, sun, hub. Recipe [O/E]: n ∈ {4,5,6,8,12}; capsule rays length 30-35, width 10-12, inner clearance radius 12-15; or straight slabs meeting at centre with 30°/45° joins (Kickbase states 30° primary, 0° secondary). Params: n, ray shape {capsule, wedge, slab, teardrop}, inner radius, twist 0-20°, one ray altered. Letter: n=4 with one arm removed → K, Y, X, T. Concept: alter one ray = "the one that stands out". Refs: Walmart, Perplexity, Kickbase, Olea.

**F8 Rotational knot / weave.** A band rotated n times with over-under breaks. Says: connection, network, intelligence, continuity. Right: platforms, AI, payments rails. Wrong: needs ≥ 24px, weak as favicon. Recipe [O/E]: n = 3-6; band `s` 6-9; breaks `g` ≈ 0.5·s; lattice variant = two bundles of 3 bands at ±45° inside an octagon. Params: n, band width, loop shape {round, hex, petal}, weave on/off. Letter: only O/Q/X/S naturally. Refs: OpenAI, Plaid, Uniqode, P•TAL.

**F9 Overlap / intersection.** 2-3 simple shapes overlapping; the overlap is the message. Says: partnership, exchange, meeting point. Recipe [O/E]: equal circles, centre distance 0.6-0.65 of diameter; one-colour version needs the overlap knocked out or outlined (`g` ≥ 4). Params: shape, n (2-3), overlap %, axis angle, overlap treatment {tint, knock-out, outline}. Letter: O+O, C+C, lens = eye/leaf. Refs: Mastercard, The Cookies.

**F10 Monoline loop.** One uninterrupted stroke, constant width. Says: ease, flow, care, signature. Right: wellness, beauty, services. Recipe [O/E]: `s` 6-10 (never < 6); 1-2 self-crossings; arcs are true circle segments joined by tangents; ends round, one end may swell to a dot (bud/head). Params: stroke, loop count, end caps, arc radii from a 2-3 value set. Letter: cursive skeleton of the initial (L, O, e, S, C, b, d). Concept: spiral = growth (Avril ships 9 variants of one sprout curl), infinity = continuity (Cloudbees). Refs: L'Occitane, Avril, Cloudbees, MadeForMed.

**F11 Concentric echo.** A form repeated inward at equal steps. Says: signal, depth, focus, resonance. Recipe [O/E]: 2-4 rings; `s = g`; a notch or tail breaks the rings to make a letter (C, G, e, Q). Params: n, s:g ratio 1:1-1:1.5, break angle. Refs: Circuit, EUDI Wallet.

**F12 Quarter-circle tiles.** Squares and quarter-discs on a 2×2/3×3 grid, pinwheel or tetris logic. Says: playful rigour, modern, kit-of-parts. Recipe [O]: every tile is {square, quarter-disc in 4 rotations, empty}; 3-5 tiles; tiles touch at corners only or share full edges, never partial. Params: grid, tile sequence (seeded), rotation rule. Letter: h, n, r, b, p, a, e fall out of 2×2 easily. Refs: Hailr, F-Secure.

**F13 Pictorial reduction.** A real thing in ≤ 4 shapes. Says: literal, friendly, memorable name-link. Right: name is a noun; food, places, consumer. Recipe [O/E]: one enclosing primitive (rounded rect, circle, triangle) = body; 1-2 cuts/additions give the identifying feature (tail, beak, wing-rays); no interior detail smaller than 6. Needs a hand-authored library of ~40 parametrised subjects, not free generation. Refs: Docker, The Linda Hall (swan with 5 tapering rays), Picco, Soya, Aledaño.

**F14 Minimal face.** 2-3 marks read as a face. Says: human, approachable, service. Wrong: finance-serious, B2B infra. Recipe [O/E]: dot/ring above an arc (arc spans 120-150°, `s` ≈ 0.18 of ring diameter, vertical gap ≈ `s`); or two eyes only. Params: eye {dot, ring, letter}, smile angle, tilt ±8°, container on/off. Letter: eyes or mouth made of the initials (o, u, v, c, d). Refs: GoTipMe, Andreas Maris, Henoo, Franki.

**F15 Container / seal.** Any small mark inside a shape, or ring text. Says: established, certified, product-like, app-native. Recipe [O/E]: squircle (`r` ≈ 22-29% of side), circle, decagon, shield; inner mark occupies 50-60% of container width; ring stroke 6-8; seal text cap-height ≈ 8-10% of diameter. Params: container, fill vs outline, inset. Use as the *secondary* lockup for every brand. Refs: Cob, Once, Goodnotes, Calendly, Abitibi-Témiscamingue.

**F16 Soft blob / metaball.** Rounded bars and dots fused with concave fillets. Says: organic, friendly, liquid, biotech, food. Recipe [O/E]: capsules of one width `w` (20-28); fillet radius at joins 0.3-0.5·w; 2-5 lobes. Implement as union → offset out by k → offset in by k. Params: w, lobes, fillet, symmetry. Letter: capsule-built initial. Refs: Stage, Leibniz (letter edged with repeated circles), Mashi, Hazel, Magnolia Bakery.

**F17 Fold / plane.** 2-3 parallelograms read as a folded sheet or ribbon. Says: movement, delivery, transformation, paper. Recipe [O 1 sample / I]: slabs sheared 20-30°; fold join rounded `r` 3-5; in one colour the fold is shown by a `g` 3-4 seam, in two by a 15-20% darker tone. Letter: Z, S, N, M, W, V. Refs: Zipline. **Thin evidence.**

*Not observed:* "sliced/split form" returned zero results; treat a diagonal slice as an operator on F1/F4, not a family. Dot/halftone and ribbon searches were blocked by the cap.

## 2. Professional vs clip-art: checkable rules

1. **Element budget** [O]: ≤ 5 disjoint shapes for a primary mark (repeated-unit families exempt, but then exactly one unit type). Most marks seen used ≤ 4 visually distinct parts (not tallied one by one).
2. **One stroke width, one gap width, ≤ 3 radii** across the whole mark [O in every construction sheet seen].
3. **One colour first** [O]: 58 of 62 marks were a single flat colour on a flat ground. No gradients, shadows or outlines-plus-fills in a primary mark.
4. **Mass** [E]: ink covers 35-65% of the bounding box for solid marks, 14-28% for line marks. Below → spindly; above → blob.
5. **16px test**: render at 16px; every gap and every stroke must be ≥ 1.25px, i.e. ≥ 8 of 100. Hairline cuts (Hazel's ≈ 2) are legitimate only with a simplified small-size variant. Generate both. [O for the hairlines, I for the threshold]
6. **Counters ≥ 0.6·s**; no enclosed white smaller than the stroke.
7. **Angles from a set**: {0, 30, 45, 60, 90} or one custom angle used everywhere [O: Kickbase labels its angles].
8. **Geometry snaps**: all anchor points on grid or on tangent points of construction circles; curves are circle arcs or G1-continuous joins. No near-misses (two edges within 2 units but not aligned → reject).
9. **Optical corrections** [I]: round shapes overshoot flat ones by 1.5-3%; horizontals 4-8% thinner than verticals at equal apparent weight; centre by area centroid, not bbox; acute joins get a notch or ink trap at small size; pointed forms overshoot 3-5%.
10. **Figure/ground**: the inverted mark (white on dark) must read without change; thin positives get +4% stroke in reverse.
11. **Aspect**: bbox between 1:1.25 and 1.4:1, so it fits a square avatar with ≥ 12% margin [E; nearly all marks seen were near-square].
12. **Asymmetry on purpose**: either perfectly symmetric (C2-C6, mirror) or one deliberate break. Random jitter = clip-art.
13. **Idea test**: the generator must be able to print one sentence: "it is a ⟨letter/shape⟩ that also shows ⟨concept⟩". If it cannot, discard.
14. **Distinctness**: reject if the silhouette's shape hash is within threshold of a bare primitive (plain circle, plain hexagon, generic leaf/globe/lightbulb/swoosh).

## 3. Wordmarks **[I throughout — not studied in the catalogue]**

Families: geometric sans; grotesque; humanist sans; condensed/display; high-contrast serif; soft/old-style serif; slab; rounded; mono; stencil; ink-trap grotesque; script (avoid — outlines misbehave).

Programmatic modifications on glyph outlines (opentype.js paths + boolean ops):
- Tracking: lowercase −10 to +20/1000, caps +40 to +120, wide-luxury caps +200-300; then re-kern pairs by sidebearing area.
- Case: lowercase (friendly), CAPS (authority), Title, or single-case with one cap mid-word.
- Dot swap: replace i/j tittle or period with circle→square, the symbol, or accent colour. Safest high-yield move.
- Horizontal slice: subtract a band of height 3-5% em through all glyphs at 45-55% x-height.
- Diagonal terminal cut: clip stroke ends of one family of letters (t, l, k) at the mark's angle.
- Stencil breaks: subtract vertical bars of 0.3·stem at bowl/stem joins.
- Counter fill or counter swap: fill the O/o/a counter, or replace O with the symbol when the symbol is circular and stroke-matched.
- Crossbar removal/shift: A without bar, e/t bar lowered or sheared.
- Ligature: union two glyphs with negative spacing where shapes are compatible (tt, ff, fi, oo, rn-safe list only).
- Corner rounding: offset-in/out by 2-4% em to soften any font into a house style.
- One altered letter only; never more than two operations per wordmark.

Google fonts by feel (avoiding Inter/Poppins/Space Grotesk):
- Precise tech: Geist, Instrument Sans, Hanken Grotesk, Schibsted Grotesk, Onest, Albert Sans.
- Characterful grotesque / ink-trap feel: Bricolage Grotesque, Familjen Grotesk, Funnel Display, Darker Grotesque.
- Geometric: Outfit, Sora, Urbanist, Red Hat Display, Unbounded (wide).
- Humanist warm: Figtree, Plus Jakarta Sans, Rethink Sans, Wix Madefor Display.
- Condensed impact: Big Shoulders Display, Barlow Condensed, Archivo (width axis), Anybody.
- High-contrast serif: Bodoni Moda, Playfair Display, Gloock, Instrument Serif, Italiana.
- Soft / editorial serif: Fraunces, Newsreader, Young Serif, Literata, Cormorant Garamond.
- Slab: Zilla Slab, Bitter, Roboto Slab, Rokkitt, Alfa Slab One.
- Rounded: Nunito, Quicksand, Fredoka, Baloo 2, Rubik.
- Mono: JetBrains Mono, DM Mono, IBM Plex Mono.
- Stencil: Big Shoulders Stencil, Saira Stencil One, Allerta Stencil.
- Expressive: Syne, Climate Crisis, Rubik Mono One.

Pairing rule: wordmark stem weight within ±15% of the symbol's `s`; terminal style (round/square) must match the symbol's.

## 4. Lockups **[I, lightly supported by construction sheets]**

- Horizontal: symbol height = 1.0-1.4 × cap height (lowercase wordmark: 1.6-2.0 × x-height). Gap = 0.5 × symbol width (range 0.4-0.7). Align symbol's optical centre to the midpoint of x-height (lowercase) or cap height (caps).
- Stacked: symbol width = 0.35-0.5 × wordmark width; gap = 0.4-0.5 × symbol height; centre on optical axis.
- Clear space = symbol's `s` × 2 or one cap-height, whichever is larger. One named module ("x") drives every measure.
- Container variant: mark at 52-60% of squircle width, `r` = 22.5% of side.
- Minimum sizes: symbol 16px, horizontal lockup 80px wide, wordmark x-height ≥ 6px.
- Never scale symbol and wordmark independently after lockup; ship horizontal, stacked, symbol-only, wordmark-only.

## 5. Concept → form

Tag: [O] idea visible/captioned in a still; others [I].

| # | Business truth | Metaphor | Family |
|---|---|---|---|
| 1 | Growth | upward arrow cut in a solid [O Robinhood] | F4 |
| 2 | Organic growth | unfurling spiral with bud [O Avril] | F10 |
| 3 | Connection | interlaced loops [O OpenAI, The Cookies] | F8/F9 |
| 4 | Exchange / payment | two overlapping discs [O Mastercard] | F9 |
| 5 | Care | arc cradling a dot | F14/F10 |
| 6 | Human service | dot + smile [O GoTipMe] | F14 |
| 7 | Security | letter inside a squircle, heavy mass [O F-Secure] | F1+F15 |
| 8 | Privacy / access | dashes, masked bars [O Dashlane] | F6 |
| 9 | Building blocks / automation | unit squares assembling [O Idealworks, Replit] | F5 |
| 10 | Continuity / always-on | infinity from two letters [O Cloudbees] | F10/F2 |
| 11 | Idea / spark | n-ray burst [O Walmart, Perplexity] | F7 |
| 12 | Place / nature | conifer that is the initials [O Abitibi] | F3 |
| 13 | Home + land | house and leaf fused in one outline [O Aledaño] | F13+F15 |
| 14 | Fresh grocery | bag with leaf cut-out [O DailyFood] | F4 |
| 15 | Delivery / flight | folding planes forming Z [O Zipline] | F17 |
| 16 | Orbit / precision | V cut by an arc [O True Anomaly] | F4 |
| 17 | Craft / indulgence | swirl-built initial [O Magnolia Bakery] | F16/F10 |
| 18 | Heritage | doubled serif letters [O Rolls-Royce] | F2 |
| 19 | Knowledge / discovery | bird whose wing is light rays [O Linda Hall] | F13+F7 |
| 20 | Data / code | pixel-stepped edges on a knot [O Uniqode] | F8+F5 |
| 21 | Health dosing | chained pill capsules [O Harley Meds] | F16 |
| 22 | Good for planet | face over globe grid in a seal [O Cob] | F15+F14 |
| 23 | Speed | sheared stripes, forward lean 12-20° | F6 |
| 24 | Focus / signal | concentric rings with a break [O Circuit] | F11 |
| 25 | Simplicity | single primitive with one cut [O Epidemic Sound] | F4/F1 |
| 26 | Partnership | two forms sharing an edge | F9/F2 |
| 27 | Protection | enclosing arc/shield around a dot | F15 |
| 28 | Transformation | shape A morphing to B across 3 tiles | F12 |
| 29 | Community | n equal units round a centre | F7 |
| 30 | Balance | mirrored halves with offset | F12/F9 |
| 31 | Direction / guidance | arrow from bar + quarter arcs [O Hailr] | F12 |
| 32 | Layers / depth | stacked offset planes | F17/F6 |
| 33 | Openness | ring with a gap (C/door) | F11/F1 |
| 34 | Playfulness | eyes only [O Henoo] | F14 |
| 35 | Structure / trust | woven lattice [O Plaid] | F8 |

## 6. Frequencies (n = 62 identities; queries were themed, so these are biased)

- Letter-based marks: 30/62 (48%). Excluding the one query that asked for monograms: ~18/50 (36%). Letter marks surfaced in every query regardless of topic — the strongest signal in the sample.
- Abstract geometric (radial, knot, lattice, modular): ~14/62 (23%).
- Pictorial: ~12/62 (19%). Faces/characters: 6/62, almost all from the face query.
- Inside a container: ~10/62 (16%); the squircle is the most common container (4).
- One flat colour: 58/62 (94%). Multi-colour: Mastercard, Cob, Aledaño, KATSEYE.
- Solid-fill vs line-drawn: ~49 vs ~13 (79% / 21%).
- Round terminals or rounded corners somewhere in the mark: roughly two-thirds [E, not counted rigorously].
- Rotational symmetry [E, rough]: 4-fold was the most common order (about 5 marks), then 6-fold (2-3), one 5-fold.
- Construction sheets (10 seen): all 10 showed a square or dotted grid; 7 showed circles as the source of every curve; 2 stated explicit angles or coordinates.
- Industries in sample skew to software/AI/fintech (~40%), then food, health, culture. Legal, real estate, automotive beyond one brand: effectively unsampled.

**Not measurable from this sample:** wordmark typeface class shares, lockup ratios, icon-set conventions, and the stated strategy behind any mark.
