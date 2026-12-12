# Brand Brain — research: how identity systems work

Research for the deterministic brand-creation engine. Principles only; no identity, artwork or write-up is reproduced. Brands are named as references.

## 0. Evidence and its limits (read first)

- **Source:** Rebrand catalog via MCP. **The account's daily search cap (20) was hit after 9 successful calls** (2 further calls refused). The planned 30-40 calls, the 25+ full slug loads, and every `search_shots` query did **not** run.
- **Sample:** 42 identities seen as a result card: a cover still or bento board, taxonomy tags, a short write-up excerpt, and (for 20 of them) one matched shot caption. Finance 8, Tech/AI 7, Culture/Education/Non-profit 10, Retail/Hospitality/Restaurant 10, Travel/Sport 3, Health 2, Food & Beverage 2.
- **No brand was loaded in full**, so there are no full hex palettes and no full write-ups. **Hex values measured: 5** (four Nordstrom Rack blues and one NHM black, quoted in excerpts).
- Tags used below:
  - **[O]** observed in stills, tags or excerpts (n given).
  - **[M]** measured from catalog colour-family or type tags (n=41 with colour tags, n=41 type).
  - **[I]** inferred: my own design rule, calibrated by eye to the stills. **All numeric OKLCH ranges in section 3 are [I]** and should be re-fitted once real palettes are loaded.
- To close the gap: re-run with slug loads (8 per call) for the 42 names here, plus `search_shots` for poster, billboard, social-post, stationery, label-sleeve, signage, color-palette, typography.

## 1. Anatomy: one idea, propagated

**[O, n=42]** Every strong identity in the sample can be stated as *one transformable noun*: a thing that can be drawn, cropped, repeated, animated and spoken. It then shows up at five levels:

1. **Mark**: the idea at its most compressed.
2. **Device**: the mark's geometry released from the logo (ellipse, stripe, ring, corner, facet).
3. **Layout**: the device becomes the grid, frame or crop rule.
4. **Type and colour**: chosen to carry the same attitude (doughy, precise, archival).
5. **Voice**: the same idea as a sentence pattern.

Test for the engine: *can the idea name generate a rule at each level?* If a level gets no rule, the idea is decoration.

Propagation examples [O]: Jodrell Bank: dish angle becomes tilted ellipses ("portals") that crop photos and tilt headlines. NHM: ripple rings become rings of words, patterns and membership cards. Toledo: isometric T becomes facets that cut paintings, maps and coasters. Fusebox: a corner-shaped wordmark becomes the frame of every poster. Wada: an equals sign becomes flexing bars that organise text. Domino's: the stretched "mmm" in the name is logo, pattern, sound and copy at once. Dallas Trinity: a three-part mark becomes numerals and kit typography.

### Idea types (16) and the business truth each needs

| # | Idea type | Business truth that triggers it | What it generates |
|---|---|---|---|
| 1 | **Geometry of the place/object** | a physical site, building, instrument | angle/ellipse/facet as crop and tilt (Jodrell Bank, Toledo) |
| 2 | **Name play** | name contains a sound, repeat, pun or stretchable letter | elastic wordmark, copy pattern (Domino's, Wabi) |
| 3 | **Letter as container** | initial with a strong counter or bowl | window/mask from the letterform (School of Fashion & Textiles) |
| 4 | **Ripple / radiate** | influence spreads: education, advocacy, media | concentric rings, radial text (NHM, Leeum, Linda Hall) |
| 5 | **Connection / join** | two parties, marketplace, merger, routes | link, star, line between points (Eurostar, Etsy) |
| 6 | **Equality / balance sign** | regulator, fairness, comparison | math symbol as layout bar (Wada) |
| 7 | **Layer / stack** | infrastructure, data, "adds to what you have" | stacked strata, contour lines (Spade, Calendly) |
| 8 | **Metaphor world** | abstract software with no object | a consistent surreal illustrated world (Zero, Jupi, MachineX) |
| 9 | **Character / mascot** | needs warmth, community, high frequency | figure with poses per message (Qoqa, Immersy, Ellis Butchers) |
| 10 | **Material truth** | product has a texture or process | material rendered large: fabric, paper, cream (SFT, Velvet, Amperos) |
| 11 | **Archive / heritage reframe** | old institution, collection, founding date | old artefact cut by a modern shape (Linda Hall, Magnolia, Sommerro) |
| 12 | **Currency of the category** | category has universal glyphs | symbols as supergraphic ($ £ ¥ €; numerals) (Nuvion, Dallas Trinity) |
| 13 | **Everyday object recast** | democratising a serious category | humble object shot like a monument (Robinhood, Shine) |
| 14 | **Terrain as letterform** | destination, land, origin | found shapes spelling the name (Amazonia) |
| 15 | **Ritual / time of day** | product tied to a moment | sky, moon, gradient of that hour (Zentra, Klaro) |
| 16 | **System as stripes/flag** | long heritage, many departments | fixed stripe set as badge and divider (The Bay, Nordstrom Rack) |

Engine rule [I]: choose the idea type from inputs, not at random. Score each type against: has a place, name features (repeats, stretchable vowels, strong initial), category glyphs, physical product, age, two-sidedness.

## 2. Graphic devices (16 families)

Parameters are [I] unless marked. "Mark-derived" says how the device is computed from the logo geometry.

1. **Supergraphic crop.** Mark scaled 180-400% of the short edge, bleeding 2 or 3 sides, 25-60% of it visible. Derive: the mark itself. Fails when the visible part has no recognisable feature; require the crop to include the mark's most distinctive node. [O: Dallas Trinity, Wise]
2. **Window / mask.** Image shown only inside the mark or a primitive from it. Aperture 35-70% of format area; image focal point inside the aperture. Fails with thin strokes (stroke under 12% of mark width cannot hold an image). [O: Jodrell Bank, Eurostar]
3. **Tilted ellipse / portal.** One angle from the mark (5-35°) reused for ellipses, headline rotation and photo tilt. Fails if more than one angle is used.
4. **Concentric rings / ripple.** 3-9 rings, constant gap or 1.15-1.35 ratio; may be made of repeated letters. Fails when ring count is high and stroke thin (moiré at small size). [O: NHM, Leeum]
5. **Radial rays / sunburst.** 8-32 rays from a corner or behind the subject, 2 alternating tones under 0.12 lightness apart for calm, over 0.4 for loud. [O: Fusebox, Linda Hall]
6. **Stripes / flag.** 3-5 bands, fixed order, fixed proportions (equal, or 1:1:2). Used as edge band 4-10% of the format. Fails when stripe order changes between pieces. [O: The Bay, Nordstrom Rack floor bars]
7. **Modular grid tiles.** Format divided 2x2 to 6x6, tiles filled colour / image / type / empty in ratio about 40/25/20/15, corner radius constant (0, or 3-6% of tile). Fails when every tile is filled. [O: every bento board; Calendly]
8. **Frame / corner bracket.** Mark or wordmark fragments occupy 1-2 corners or the full border, 6-12% of the short edge thick; content sits inside. [O: Fusebox, Etsy focus frame]
9. **Facet / plane cut.** Diagonal planes from the mark's angles cut through an image; 1-3 planes, flat colour, 20-45% coverage. [O: Toledo, Linda Hall]
10. **Bar / math-sign blocks.** Horizontal bars whose length encodes text length or data; height = cap height or 2x. Fails when bars are only decoration; tie each bar to a line of content. [O: Wada]
11. **Data lines / wireframe.** Hairlines (0.15-0.4% of short edge), dotted paths, tick rulers at the edges, small arrowheads, mono labels. 1 accent colour only. Fails when it reads as a generic "tech grid"; lines must trace the subject or the mark's construction. [O: Spade, Superhuman, Calendly construction grid]
12. **Halftone / grain.** Dot screen 40-90 lpi equivalent or noise 4-10% on photos and gradients; duotone to two brand colours. Fails on small text areas and faces under 15% of frame. [O: Kikin, Amperos, Klaro]
13. **Stickers / badges / patches.** 3-8 round or shield units, each one word or one icon, rotated ±4-12°, overlapping the image edge. Max 2 per layout. [O: Kikin, Jodrell Bank, Ellis, Magnolia]
14. **Curved / orbital text.** Headline on an arc of the mark's own radius; 1 arc per layout, tracking +2-6%. Fails on lines longer than about 22 characters. [O: Leeum, Center Parcs, Ceria, NHM]
15. **Soft gradient field.** 2-3 hues within 90° of each other, blurred to a horizon; grain 4-8%; type in white or the dark anchor. Fails as a full rainbow, and when it is the only device (this is the most generic look in the tech sample). [O: Klaro, MachineX, Ideogram, Nuvion, MS 50th]
16. **Collage / torn cut-out.** Cut-out subject plus 1-2 paper shapes, hard shadow off or under 4%; 1 flat ground. [O: Amperos, Track & Field, Fusebox]

Also seen: **icon/pictogram family** drawn at the mark's stroke and radius (Shine, Calendly, Sommerro), **pill/toggle shapes** from UI (Wise, Calendly), **pixel/dot matrix** (Zero, MS 50th).

Device selection rule [I]: one **primary** device (derived from the mark), at most one **secondary** texture (halftone, grain, hairline). Three or more devices in a piece is the main cause of incoherence.

## 3. Colour

### What the sample shows

**[M, n=41, catalog colour-family tags, which over-count because they include photography]**

- Families per identity: median 6, range 2-16. 13 use 4 or fewer; 21 use 5-8; 7 use more than 8 (all museums, plus one bento and a bakery).
- **Dark anchor: 39 of 41.** A *tinted* dark (forest, navy, aubergine, burgundy, brown, indigo, olive) in 28; in 14 the tinted dark replaces black entirely.
- **Warm or tinted neutral** (cream, off-white, stone, beige, sand): 25 of 41, and 22 of those carry no white tag. White tagged in only 14.
- Acid note (lime, chartreuse, yellow): 19. Pastel family present: 28. Most frequent non-neutral families: sky blue 14, forest 13, burgundy/aubergine 14, blue 12, orange 11, yellow 11, lavender 10, red 9.

**[M, n=5 hex]** Nordstrom Rack's four blues are a **two-hue ramp**: L 0.82 / 0.71 / 0.55 / 0.50, C 0.11-0.16, hue 209-217° for the two lights and 254-255° for the two deeps (lights lean cyan, deeps lean royal: a hue shift of about 40° down the ramp). NHM's "black" is 111111 (L 0.18, C 0), not 000000.

**[O]** Recurrent moves: one loud colour on a near-black tinted ground (Spade, Robinhood, Kikin, Zentra); dark-plus-"loud trio" for multi-colour institutions (NHM excerpt); one hue owned outright (Etsy orange, Qoqa pink, Domino's red+blue); neutral brand with colour supplied by imagery (Wabi, Ideogram, The Gund).

### Palette structures as generative rules (17)

All ranges **[I]**, OKLCH (L 0-1, C 0-0.37, H degrees). `A` = brand hue chosen upstream.

1. **Dark + acid.** Ground L 0.16-0.24, C 0.02-0.05, hue = accent ±30°. Accent L 0.86-0.93, C 0.19-0.26, H 105-135. Neutral: L 0.95, C 0.02 same hue. Use 70/20/10.
2. **Mono-hue ramp with hue drift.** 4 steps of one hue, L 0.85 / 0.70 / 0.55 / 0.45, C rising 0.10 to 0.17, hue drifting 25-45° toward blue or red as it darkens. Plus black and white. (Measured shape: Nordstrom Rack.)
3. **Owned single hue.** One colour L 0.62-0.72, C 0.19-0.24 on 50-70% of surfaces; tinted neutral L 0.95-0.97, C 0.01-0.02; one deep complement L 0.22-0.30, C 0.05-0.09 at H = A+150 to A+210 for text.
4. **Dark anchor + loud trio.** Dark L 0.18-0.28, C 0.03-0.08. Three brights L 0.75-0.90, C 0.17-0.24, hues at least 70° apart, equal weight; never two brights touching without the dark between.
5. **Heritage pair + metal.** Deep L 0.25-0.33, C 0.08-0.12 (burgundy, forest, navy) and a "gold" that is really tan: L 0.70-0.76, C 0.07-0.10, H 75-90. Cream L 0.95, C 0.02.
6. **Pastel field + ink.** 3-4 pastels L 0.86-0.93, C 0.04-0.08, any hues; one ink L 0.18-0.25. Brightness comes only from imagery.
7. **Pastel + one saturated twin.** Each pastel has a deep twin, same hue, L 0.25-0.35, C 0.08-0.12; always used as a pair (pale pink on aubergine, lime on forest). Yields 3-4 fixed couples; never mix across couples. [O: Wise]
8. **Tinted-neutral monochrome + one signal.** Stone L 0.88-0.92, C 0.01-0.02; charcoal L 0.22-0.28; signal L 0.6-0.7, C over 0.2, used on under 5% of area.
9. **Black, white, and one electric.** Pure-ish black L 0.15-0.18, white L 0.98-1; one colour C over 0.22. Structural, poster-like. [O: Qoqa, Ellis]
10. **Primary triad on charcoal.** Red, blue, yellow at C 0.18-0.24 with L 0.55-0.62 / 0.50-0.58 / 0.86-0.90, grounded by charcoal and a grey L 0.6-0.7. [O: Fusebox, Toledo, Jodrell Bank]
11. **Earth + sky.** Brown or mahogany L 0.22-0.30, C 0.04-0.07 with one cool pastel (lavender or sky, L 0.80-0.88, C 0.06-0.10) at a hue 150-210° away. The "wrong" pastel is the brand's ownable note. [O: Amperos, Velvet, Nuvion]
12. **Two greens.** Forest L 0.25-0.32 + a yellow-green L 0.85-0.92, same family, hue split 15-35°; cream neutral. [O: Kikin, Wada, Center Parcs]
13. **Gradient pair.** Two or three hues within 60-110°, L all within 0.65-0.80, C 0.14-0.20, blended; solid colours used are the gradient's endpoints plus a dark.
14. **Sector pastel + sector dark, inverted.** Take the category's expected hue but move it to the *dark* (L 0.22-0.3) and give the brightness to an unexpected hue.
15. **Museum spectrum.** 8-12 hues at one shared L (0.72-0.80) and C (0.14-0.18), one per department or season, never more than one plus the dark and the neutral on a single piece.
16. **Night scale.** One hue from L 0.10 to 0.80 in 5 steps, C peaking mid-ramp (0.15-0.2), plus a glow highlight L 0.92. [O: Zentra]
17. **Paper and ink duotone.** Cream L 0.94-0.96, C 0.02-0.035, H 80-95; ink is a tinted dark, never black; one spot colour for stamps and stickers.

Shared rules [I]: neutrals take the anchor's hue (C 0.008-0.03) and pure white appears only as a text colour on dark; the dark anchor is hue-tinted in roughly two of three palettes [M-supported]; area ratio is never even: 60-75 / 15-30 / 3-10; body-text contrast at least 7:1 and display at least 3:1; adjacent colours need a lightness gap of at least 0.25 or a hairline of the dark.

### Category cliché and the deliberate break

| Sector | Cliché | Break seen in the sample [O] |
|---|---|---|
| Finance | navy, trust blue, green tick | acid lime on forest (Wise, Spade, Robinhood), hot pink (Nuvion), yellow (Shine) |
| Health | teal, white, soft blue | mahogany + lavender (Amperos), near-black + violet (Zentra) |
| Tech / AI | blue-violet gradient on black | cream paper and serif (Jupi, Ideogram), yellow + burgundy desert (Zero), black/white only (Wabi) |
| Food | red, appetite brown | sky blue ice cream (Velvet), black-only butcher (Ellis) |
| Museum | black + white | neon yellow-green (NHM), full spectrum (Linda Hall) |
| Sport | primary red/blue | burgundy + tan gold (Dallas Trinity) |
| Retail | red sale tags | one blue ramp (Nordstrom Rack) |
| Non-profit | institutional blue | green + peach + sky (Wada) |

Break rule: move hue at least 90° from the category centroid **or** keep the hue and change the lightness role (make it the dark, or the pastel). Do not break both colour and type conventions at full strength in a regulated sector; break one, quote the other.

## 4. Typography

**[M, n=41 type tags]** Serif + sans pairing 17; sans only 11; display + sans 9; monospace present 4; script present 3; other 4. **[O]** Custom or adapted display faces are common in wordmarks; body is almost always a neutral grotesk. A mono appears as the *label voice* in technical and sport systems.

Structures [I for numbers], with open Google Fonts stand-ins:

| Structure | Display settings | Text | Google stand-ins |
|---|---|---|---|
| **Soft editorial serif + grotesk** (Robinhood, Ideogram, Jupi, Etsy) | sentence case, weight 400, tracking -1 to -2.5%, leading 0.95-1.05 | sans 400, leading 1.4-1.5 | Fraunces, Newsreader, Instrument Serif + Inter, Geist, Hanken Grotesk |
| **High-contrast serif wordmark** (Amperos, Zentra) | tight, large, optical size high | light sans | Playfair Display, Bodoni Moda, DM Serif Display + DM Sans |
| **Condensed caps poster** (Jodrell Bank, Immersy, Kikin, Linda Hall) | all caps, weight 600-900, tracking 0 to +1%, leading 0.82-0.92 | grotesk | Anton, Oswald, Barlow Condensed, Big Shoulders Display, Archivo (width axis) + Plus Jakarta Sans |
| **Chunky rounded display** (Qoqa, Domino's, Wise) | caps or lower, weight 800-900, tracking -2 to -4%, leading 0.85-0.95 | rounded or plain sans | Rubik, Bricolage Grotesque, Fredoka, Unbounded + Nunito Sans |
| **Wide extended grotesk** (MachineX, Nordstrom Rack) | caps, italic or expanded | mono labels | Archivo Expanded, Syne, Familjen Grotesk + JetBrains Mono |
| **Neutral grotesk only** (Wabi, The Bay, Wada, Track & Field) | one family, two weights, size contrast does the work | same | Inter, Manrope, Schibsted Grotesk, Space Grotesk |
| **Grotesk + mono labels** (Spade, Dallas Trinity, The Gund) | display sans; mono caps 9-11 px equivalent, tracking +4-8% | sans | Geist + Geist Mono, IBM Plex Sans + Plex Mono, Space Grotesk + Space Mono |
| **Script accent** (Velvet, Ceria, Amperos) | script for under 10% of words, never body | serif or sans | Caveat, Homemade Apple, Playwrite; brush: Yellowtail |
| **Slab / Ionic archival** (The Gund, Sommerro) | slab at display, wide tracking small caps | serif text | Roboto Slab, Zilla Slab, Besley + Source Serif 4 |
| **Mixed-font headline** (Calendly, Superhuman) | serif word inside a sans line, same x-height | sans | Instrument Serif + Inter (scale serif 1.06-1.1x) |

Scale rules [I]: display to body ratio at least 6:1 on posters, 3.5:1 on cards, 2.5:1 in UI. Two sizes do most of the work; a third (label) at 0.7x body. Tracking tightens as size grows: about -0.5% per doubling above 24 px. Caps labels +4-8%. Line length for display 8-18 characters per line, 2-5 lines.

## 5. Layout archetypes

Units: `S` = short edge. Margin `m` = 4-7% S unless stated. All [I] recipes fitted to [O] stills.

1. **Field + tilted mark** (poster). One flat colour; mark 55-80% S, rotated at the brand angle; no other content but a 1.5% S footer line.
2. **Mono photo + vertical word** (poster). B&W image full bleed; one word rotated 90° or at brand angle, cap height 8-12% S, in the accent; details block bottom-left, 30% width. [Jodrell Bank]
3. **Arc headline over object** (poster). Top 40%: headline on an arc; centre: object in a 45-55% S box; mark bottom corner 8% S. [Leeum]
4. **Split ground** (poster/social). Two colour fields 50/50 or 62/38; headline on one, image or character on the other; fields may break at the brand angle. [Immersy, The Bay]
5. **Stacked headline, object overlaps** (social 4:5). Headline 3-4 lines, cap height 9-13% S, centre or left; product cut-out overlaps 15-30% of the type. [The Bay sale cards, Nuvion]
6. **Supergraphic crop + small line** (card back, billboard). Mark cropped per device 1; one line of type at 2.5-3.5% S opposite the visible mass.
7. **Three-zone billboard.** Logo left third at 6-9% of height; hero object centre, grounded on a horizon at 70-78% height; line right at 5-7% of height; at most 7 words. Black or single-colour field. [Robinhood]
8. **Giant wordmark + corner captions** (billboard/screen). Wordmark 80-90% width; two captions in opposite corners at 1.6-2.2% S; one small object breaking the wordmark. [Amperos]
9. **Tile bento** (social carousel, web hero). 3x3 or 4x3 grid, gutters 1.5-2.5% S, tiles merged into 5-8 cells: 1 logo, 2 image, 2 type, 1 colour, 1 UI. 
10. **Frame poster.** Wordmark fragments in corners; inside, 2-3 stacked image blocks with colour overlays; details in a white box bottom-left 40% width. [Fusebox]
11. **Pattern side / info side** (card, membership, tag). One face is 100% device pattern; other is accent field with left-aligned mono or sans data, mark top-left 12-16% of width, barcode or number as texture. [NHM card]
12. **Wrapped script** (packaging cylinder/pouch). Wordmark set vertically or diagonally at 85-110% of panel height so it never reads fully from one side; info band 12-18% at the lid or base in small caps. [Velvet, Zentra]
13. **Badge front** (label/can). Centred illustration or crest 45-60% of panel width; wordmark vertical on the seam; colour changes per variant, layout fixed. [Ceria]
14. **Box-top emblem** (packaging). Device alone, no name, 50-70% of the lid; name on the side panel. [Domino's]
15. **Typographic list** (web, tote, poster). 6-10 left-aligned lines at one size; one line marked by an arrow or colour. [Etsy]
16. **Stationery quiet system.** White or cream stock; mark 9-12 mm top-left; text in 2 sizes; a single colour "stamp" (2-3% area) as the only brand colour; full colour reserved for the reverse. [Toledo]
17. **Hoarding rhythm** (signage). Alternating panels: illustration on colour / white condensed type on dark, strict A-B-A-B. [Immersy, Center Parcs]

**Varying without losing itself** [I, from O]: fix 3 constants and rotate 3 variables. Constants: mark position rule, margin, type pairing and case. Variables: ground colour (from the palette's allowed couples), device state (crop, scale, count), image type. A campaign of 4 uses the same archetype with a different colour each (Leeum, SFT posters), or A-B alternation of two archetypes (Immersy). Never change archetype, colour *and* device state together.

## 6. Voice

Templates of rhetoric, abstracted from headlines seen in stills [O, about 35 lines read]. `{}` are slots.

1. **Imperative of three**: `{Verb} {object} {adverb}.` Short, capped. (activist/finance)
2. **Category overturn**: `{Thing everyone does}, {zero / never again}.`
3. **Value pair with comma**: `{Benefit}, {built in / by default}.`
4. **Scale claim, literal**: `All the {category noun} in the {world}.`
5. **Single adjective**: one word that fits both the subject and the brand, repeated across a series with different words.
6. **Question as invitation**: `What will you {verb}?`
7. **Product is better than a serious thing** (playful sectors): `{Product}: better than {therapy / plan B}.`
8. **Tired of X? Try Y**: mock-infomercial for whimsical brands.
9. **Rhyme or sound play**: three monosyllables; or the name's sound stretched.
10. **Progressive build**: one sentence delivered a word per panel.
11. **Dual credit**: `{Done by machine}. {Owned by people}.` Two captions, two corners.
12. **Manifesto short form**: `{Noun} first. {Noun} second.`
13. **Welcome frame**: `You are free to {verb}.` / `This is where {noun} starts.`
14. **Plain label voice**: mono caps metadata as copy: size, date, number, place.
15. **Place-led**: `{Verb} yourself in {place}` / `{Noun} in progress`.

Tone moves [I]: serious sector takes one plain-spoken joke per piece, never two; playful sector takes one precise fact. Length caps: billboard 7 words, poster 12, social 9 plus a 14-word support line. Avoid the generic trio: "seamless", "empower", "reimagine".

## 7. Tensions and anti-generic checks

Productive tensions [O with the brands that show it]:

- Serious sector + chunky or playful type (Wise, Qoqa, Domino's).
- Tech + paper, serif and hand-made image (Jupi, Ideogram, Amperos).
- Institution + neon or acid (NHM, SFT).
- Finance + humble object shot grandly (Robinhood).
- Food + cool colour (Velvet).
- Heritage + flat cartoon (Sommerro, Magnolia, Ellis).
- Precise wireframe + organic 3D object (Spade).
- Minimal black/white system + maximal imagery (Wabi, The Gund).

Correlations to encode [I]: loud colour pairs with quiet type or the reverse, not both loud unless the feel is "Loud/Chunky"; more hues means fewer typefaces and simpler device; illustration-heavy systems use flat colour and no gradient; gradient systems use one typeface.

**Checks a program can run (18):**

1. The primary device shares at least one measurable parameter with the mark (angle, radius ratio, stroke ratio, count).
2. Palette is not {navy or blue, white, grey} only, unless a "wrong" accent is at least 90° away in hue.
3. Dark anchor chroma over 0.015 unless school = Structural Mono.
4. Neutral is not FFFFFF as a ground; C between 0.008 and 0.035.
5. Area shares are uneven: largest at least 55%, smallest at most 10%.
6. Accent hue is at least 60° from the sector centroid, or its lightness role is inverted.
7. Not more than 2 type families (+1 mono label). Display to body ratio at least 3.5 on print formats.
8. Headline is not centred sans at weight 500-600 over a blurred gradient (the default-tech signature); reject this combination.
9. At most 1 primary device + 1 texture per piece.
10. At least one element bleeds or crops on 1+ edge in poster, social and billboard.
11. Logo is not top-left at the same size on every application; position follows the archetype table.
12. Across a set of 4, exactly 1-2 variables change.
13. Billboard copy at most 7 words; no headline has more than 5 lines.
14. Banned word list and banned openers ("Welcome to the future of", "Your {x}, reimagined").
15. Icon stroke width = mark stroke ratio ±15%; corner radius consistent across icons, tiles and buttons.
16. Any two touching colours differ by L at least 0.25 or are separated by the dark.
17. Idea-type has a non-empty rule at all five levels (mark, device, layout, type/colour, voice).
18. Distance from sibling outputs: a new brand's (school, structure, device, type structure) tuple may not equal that of the last N generated brands in the same sector.

## 8. Art-direction schools (13)

Each is a parameter preset. Colour = structure number from section 3; type = row from section 4; device = number from section 2.

| School | Reference feel | Colour | Type | Devices | Layout | Voice |
|---|---|---|---|---|---|---|
| **1 Dark Precision** | Spade, Robinhood | 1 or 8 | grotesk + mono | 11, 7 | 7, 9 | 3, 14 |
| **2 Soft Editorial** | Jupi, Ideogram, Etsy | 17 or 6 | soft serif + grotesk | 16, 8 | 15, 16 | 12, 13 |
| **3 Chunky Pop** | Qoqa, Domino's, Wise | 9, 7 or 3 | chunky rounded | 1, 13 | 5, 14 | 9, 4 |
| **4 Poster Modernist** | Jodrell Bank, Fusebox | 10 | condensed caps | 3, 2, 8 | 1, 2, 10 | 5 |
| **5 Institutional Neon** | NHM, SFT | 4 | friendly grotesk, heavy caps | 4, 14 | 11, 4 | 1, 6 |
| **6 Heritage Crest** | Dallas Trinity, Magnolia, Sommerro | 5 | slab or high-contrast serif + mono | 1, 13, pattern | 6, 16 | 14 |
| **7 Illustrated World** | Zero, Center Parcs, Immersy | 12 or 3 + sky | condensed or plain sans | mascot, 14 | 4, 17 | 2, 15 |
| **8 Dream Gradient** | Klaro, Zentra, MS 50th | 13 or 16 | neutral grotesk (or 1 serif) | 15, 12 | 9, 12 | 13 |
| **9 Earth Collage** | Amperos, Amazonia | 11 | high-contrast serif + script accent | 16, 12 | 8 | 11 |
| **10 Structural Mono** | Wabi, The Gund, Ellis | 9 or 8 | grotesk only, or slab | 7, 10 | 15, 16 | 14, 5 |
| **11 Apothecary Botanic** | Ceria, Velvet | 6 or 11 | serif caps + script | 14, 13 | 13, 12 | 7, 8 |
| **12 Stripe Heritage Retail** | The Bay, Nordstrom Rack | 2 or 5 | neutral or wide grotesk | 6 | 5, 4 | 14 |
| **13 Kinetic Civic** | Wada, Eurostar, Leeum | 12 or 15 | grotesk | 10, 2, 14 | 3, 4 | 1, 15 |

School choice [I]: map inputs (sector, tone picks, audience, age of business) to 2-3 candidate schools, then prefer the candidate **least expected for the sector** that still satisfies the tone constraint. That single rule is the cheapest way to avoid generic output.
