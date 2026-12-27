/**
 * The written half of the bundle — everything in it that is text.
 *
 * Pure functions from the model to a string, so what the zip SAYS about a brand
 * can be tested without building a zip.
 *
 * One rule runs through all of it: **the files say only what the brand
 * decided.** Every block is guarded by the same `present` flags the page uses,
 * so a brand with no voice gets no "Tone of voice" heading over an empty list —
 * the same reason the page has no empty sections.
 *
 * The bundle used to carry far less than the page it came from. The model held
 * the mission, the vision, the positioning, the audience, the logo rules and
 * the voice examples, and `brand.json` dropped every one of them; someone who
 * downloaded "the complete identity" got the palette and none of the thinking.
 */
import { cmykOf, rgbOf, type IdentityColour, type IdentityModel } from '../identityModel';
import { fileSlug } from './fileNames';

/** What the assembly actually wrote, so the docs can point at real paths. */
export interface BundleManifest {
  logos: Array<{ role: string; label: string; use: string; file: string; png: string[] }>;
  fonts: Array<{
    role: string;
    family: string;
    /** Where the files came from — the brand's own upload, or Google Fonts. */
    source: 'uploaded' | 'google-fonts';
    files: string[];
  }>;
  /** The icons that were drawn, by name — `star`, `chart-line-up`. */
  icons: string[];
  /** Top-level folders that ended up with at least one file in them. */
  folders: string[];
}

export interface BundleSkip {
  /** What is missing, in words a person would use. */
  label: string;
  /**
   * `unreachable` — it exists and could not be read.
   * `unavailable` — there is nothing to fetch (a typeface that was only named).
   * `not-rendered` — the file is there, a derived version of it is not.
   */
  reason: 'unreachable' | 'unavailable' | 'not-rendered';
  /**
   * Why, and what to do about it, when that is known. "Could not be generated"
   * on its own left the reader with nothing to try: the same four words meant
   * a page that needed reloading, a font that dropped in transit, and a name
   * the library does not have.
   */
  detail?: string;
}

export const SKIP_EXPLANATION: Record<BundleSkip['reason'], string> = {
  unreachable: 'could not be downloaded',
  unavailable: 'no files to include — not uploaded, and not on Google Fonts',
  'not-rendered': 'could not be generated',
};

/** One omission as a sentence — the toast and the README print the same one. */
export function explainSkip(skip: BundleSkip): string {
  const said = `${skip.label} — ${SKIP_EXPLANATION[skip.reason]}`;
  return skip.detail ? `${said}: ${skip.detail}` : said;
}

// ── The export palette ────────────────────────────────────────────────────

const HEX = /^#[0-9A-F]{6}$/;
const SEMANTIC_ROLES = [
  ['success', 'Success'],
  ['warning', 'Warning'],
  ['error', 'Error'],
  ['info', 'Info'],
] as const;

/**
 * Every colour the brand holds — not only the ones the page shows.
 *
 * The Identity page presents the colours a brand is RECOGNISED by: primary,
 * secondary, accent, neutrals. A brand also stores the colours its interface
 * signals with (success, warning, error, info), which have no place in a
 * presentation and every place in a developer's stylesheet. An export that
 * left them out would be handing over a palette with holes in it.
 */
export function exportColours(model: IdentityModel): IdentityColour[] {
  const out = [...model.colour.colours];
  const semantic = model.canonical.identity?.colors?.semantic ?? {};
  for (const [key, role] of SEMANTIC_ROLES) {
    const hex = (semantic[key]?.hex ?? '').trim().toUpperCase();
    if (!HEX.test(hex)) continue;
    out.push({ hex, role, rgb: rgbOf(hex), cmyk: cmykOf(hex), lead: false });
  }
  return out;
}

/** What the brand recorded ABOUT a colour, beyond its value. */
function colourNotes(model: IdentityModel, hex: string): { name?: string; pantone?: string; usage?: string } {
  const c = model.canonical.identity?.colors;
  const tokens = [c?.primary, c?.secondary, c?.accent, ...(c?.neutrals ?? []), ...Object.values(c?.semantic ?? {})];
  const found = tokens.find((t) => (t?.hex ?? '').trim().toUpperCase() === hex);
  return compact({ name: found?.name, pantone: found?.pantone, usage: found?.usage });
}

/** One row of the palette, as data. Shared by `palette.json` and `brand.json`. */
function colourRows(model: IdentityModel) {
  return colourTokens(exportColours(model)).map(({ colour, token }) => ({
    role: colour.role,
    token,
    hex: colour.hex,
    rgb: colour.rgb,
    cmyk: colour.cmyk,
    ...colourNotes(model, colour.hex),
  }));
}

// ── Colour tokens ─────────────────────────────────────────────────────────

export interface ColourToken {
  colour: IdentityColour;
  /** `primary`, `neutral-2` — the stem of every variable name. */
  token: string;
}

/**
 * One stable name per colour.
 *
 * A role held once is just the role; a role held several times (neutrals,
 * usually) is numbered in palette order, ALL of them — `neutral` beside
 * `neutral-2` reads as though the first were more important than the second.
 */
export function colourTokens(colours: readonly IdentityColour[]): ColourToken[] {
  const count = new Map<string, number>();
  for (const c of colours) {
    const base = fileSlug(c.role, 'colour');
    count.set(base, (count.get(base) ?? 0) + 1);
  }
  const seen = new Map<string, number>();
  return colours.map((colour) => {
    const base = fileSlug(colour.role, 'colour');
    if ((count.get(base) ?? 0) < 2) return { colour, token: base };
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { colour, token: `${base}-${n}` };
  });
}

/** Text that is safe inside a CSS or SCSS comment. */
const commentSafe = (s: string) => s.replace(/\*\//g, '* /').replace(/[\r\n]+/g, ' ');

export function paletteCss(model: IdentityModel): string {
  const lines = [`/* ${commentSafe(model.name)} — brand colours */`, ':root {'];
  for (const { colour, token } of colourTokens(exportColours(model))) {
    lines.push(`  --brand-${token}: ${colour.hex};`);
    // The bare triplet, so `rgb(var(--brand-primary-rgb) / 50%)` works.
    if (colour.rgb) lines.push(`  --brand-${token}-rgb: ${colour.rgb};`);
  }
  lines.push('}', '');
  return lines.join('\n');
}

export function paletteScss(model: IdentityModel): string {
  const lines = [`// ${commentSafe(model.name)} — brand colours`];
  for (const { colour, token } of colourTokens(exportColours(model))) {
    lines.push(`$brand-${token}: ${colour.hex};`);
  }
  lines.push('');
  return lines.join('\n');
}

export function paletteJson(model: IdentityModel): string {
  return JSON.stringify(colourRows(model), null, 2);
}

const xml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** One colour as a file. Carries its hex as text so it survives a rename. */
export function colourSvgMarkup(colour: IdentityColour): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <title>${xml(colour.hex)}</title>
  <rect width="512" height="512" fill="${xml(colour.hex)}"/>
</svg>`;
}

/**
 * The whole palette on one sheet — the file someone drops into a deck.
 *
 * Labels sit under each swatch on the sheet's own white ground rather than on
 * the colour, so no label ever has to be legible against a brand colour we did
 * not choose.
 */
export function paletteSheetSvg(model: IdentityModel): string {
  const colours = exportColours(model);
  const perRow = Math.min(6, Math.max(1, colours.length));
  const rows = Math.ceil(colours.length / perRow);
  const [cardW, swatchH, cardH, gap, pad] = [220, 180, 250, 20, 32];
  const width = pad * 2 + perRow * cardW + (perRow - 1) * gap;
  const height = pad * 2 + rows * cardH + (rows - 1) * gap;
  const font = `font-family="Inter, 'Helvetica Neue', Arial, sans-serif"`;

  const cards = colours
    .map((c, i) => {
      const x = pad + (i % perRow) * (cardW + gap);
      const y = pad + Math.floor(i / perRow) * (cardH + gap);
      return `  <rect x="${x}" y="${y}" width="${cardW}" height="${swatchH}" rx="12" fill="${xml(c.hex)}" stroke="#00000014"/>
  <text x="${x}" y="${y + swatchH + 28}" ${font} font-size="15" font-weight="600" fill="#111113">${xml(c.role)}</text>
  <text x="${x}" y="${y + swatchH + 50}" ${font} font-size="13" fill="#5B5B63">${xml(c.hex)}${c.rgb ? `  ·  RGB ${xml(c.rgb)}` : ''}</text>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <title>${xml(model.name)} — palette</title>
  <rect width="${width}" height="${height}" fill="#FFFFFF"/>
${cards}
</svg>`;
}

// ── brand.json ────────────────────────────────────────────────────────────

/** `obj` without the keys whose value is empty — absent, `''`, `[]`, `{}`. */
function compact<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value == null || value === '') continue;
    if (Array.isArray(value) && value.length === 0) continue;
    if (typeof value === 'object' && !Array.isArray(value) && Object.keys(value as object).length === 0) continue;
    out[key] = value;
  }
  return out as Partial<T>;
}

/** The business behind the brand — facts, not decisions. */
function businessOf(model: IdentityModel) {
  const b = model.canonical.businessInfo ?? {};
  return compact({
    legalName: b.legalName,
    displayName: b.displayName && b.displayName !== model.name ? b.displayName : undefined,
    // Setup's "Products / Services" answer.
    products: b.description,
    founded: b.foundedYear,
    contact: compact({
      website: b.contact?.website,
      email: b.contact?.email,
      phone: b.contact?.phone,
      address: compact({ ...(b.contact?.address ?? {}) }),
    }),
    links: (b.links ?? []).filter((l) => l?.url).map((l) => compact({ kind: l.kind, url: l.url, label: l.label })),
  });
}

/** The free-form sections the eleven strategy answers cannot hold. */
function aboutOf(model: IdentityModel): Array<{ title: string; content: string }> {
  return (model.canonical.identity?.strategy?.aboutSections ?? [])
    .filter((s) => s?.content?.trim())
    .map((s) => ({ title: s.title, content: s.content.trim() }));
}

/**
 * The machine-readable half. Only what the brand actually decided — and ALL of
 * what it decided.
 *
 * The page model is a presentation: it carries what a visitor is shown. A brand
 * holds more than that (its market, its rules, its type scale, the business
 * behind it), and "the complete identity" has to mean the brand, not the page.
 * So this reads the canonical brand directly for everything the page leaves
 * out. A test fills every field with a unique word and fails if any one of
 * them is missing from this file — the export cannot fall behind the model
 * without somebody being told.
 */
export function brandJson(model: IdentityModel, manifest: BundleManifest): string {
  const { introduction, purpose, personality, logoUsage, voice } = model;
  const identity = model.canonical.identity;
  const { descriptors: _shown, ...styleDetails } = identity?.visualStyle ?? {};
  void _shown;

  return JSON.stringify(
    compact({
      name: model.name,
      tagline: model.tagline,
      summary: introduction.summary,
      industry: introduction.industry,
      style: introduction.descriptors,
      visualStyle: compact(styleDetails),
      purpose: compact({
        mission: purpose.mission,
        vision: purpose.vision,
        positioning: purpose.positioning,
        audience: purpose.audience,
      }),
      market: compact({ ...(identity?.positioning ?? {}) }),
      personality: personality.traits,
      values: personality.values,
      business: businessOf(model),
      about: aboutOf(model),
      logos: manifest.logos,
      logoUsage: logoUsage.present
        ? compact({
            clearSpace: logoUsage.clearSpace,
            minSize: logoUsage.minSize,
            rules: logoUsage.rules.map((r) => compact({ do: r.do, dont: r.dont, example: r.example })),
          })
        : undefined,
      colours: colourRows(model),
      typography: model.typography.fonts.map((f) => {
        const written = manifest.fonts.find((m) => m.family === f.token.family);
        return compact({
          role: f.role,
          family: f.token.family,
          weights: f.token.weights ?? [],
          fallbacks: f.token.fallbacks ?? [],
          usage: f.token.usage,
          url: f.token.url,
          source: written?.source,
          files: written?.files ?? [],
        });
      }),
      typeScale: compact({ ...(identity?.typography?.scale ?? {}) }),
      voice: voice.present
        ? compact({
            tone: voice.tone,
            do: voice.doList,
            dont: voice.dontList,
            examples: voice.examples,
          })
        : undefined,
      rules: compact({
        logo: compact({ ...(identity?.rules?.logo ?? {}) }),
        color: compact({ ...(identity?.rules?.color ?? {}) }),
        type: compact({ ...(identity?.rules?.type ?? {}) }),
        voice: compact({ ...(identity?.rules?.voice ?? {}) }),
      }),
      icons:
        manifest.icons.length > 0
          ? { set: ICON_SOURCE, folder: 'icons/', formats: ['svg', 'png', 'jpg'], names: manifest.icons }
          : undefined,
    }),
    null,
    2,
  );
}

/** Where the icon artwork comes from. Said in the files, not just known here. */
export const ICON_SOURCE = 'Flaticon UICONS — Regular Rounded';

// ── README.txt ────────────────────────────────────────────────────────────

const FOLDER_NOTE: Record<string, string> = {
  logos: 'Every logo variant as uploaded, with PNG sizes in logos/png/',
  colours: 'Every colour as SVG, PNG and JPG, plus the palette sheet and palette.css / .scss / .json',
  icons: 'The brand icon set as SVG, PNG and JPG',
  fonts: 'The typefaces, one folder per family',
  photography: 'Brand photography',
  assets: 'Everything else in the library, by folder',
};

/** A plain-text summary, for anyone who opens the zip before the files. */
export function readme(model: IdentityModel, manifest: BundleManifest, skipped: readonly BundleSkip[]): string {
  const lines = [`${model.name} — Brand identity`, ''];
  if (model.tagline) lines.push(model.tagline, '');
  if (model.introduction.summary) lines.push(model.introduction.summary, '');

  lines.push('IN THIS FOLDER');
  lines.push('  brand.json      The whole identity as data, for code');
  lines.push('  brand-guide.md  Strategy, voice and logo rules, to read');
  for (const folder of manifest.folders) {
    lines.push(`  ${`${folder}/`.padEnd(16)}${FOLDER_NOTE[folder] ?? ''}`.trimEnd());
  }
  lines.push('');

  if (model.logo.present) {
    lines.push('LOGOS', ...model.logo.variants.map((v) => `  ${v.def.label} — ${v.def.hint}`), '');
  }
  const colours = exportColours(model);
  if (colours.length > 0) {
    lines.push('COLOUR', ...colours.map((c) => `  ${c.role}  ${c.hex}  rgb(${c.rgb})`), '');
  }
  if (model.typography.present) {
    lines.push('TYPOGRAPHY', ...model.typography.fonts.map((f) => `  ${f.role}  ${f.token.family}`), '');
  }
  if (manifest.icons.length > 0) {
    lines.push('ICONS', `  ${manifest.icons.length} icons — ${ICON_SOURCE}`, '');
  }
  const business = businessOf(model);
  const contact = (business.contact ?? {}) as { website?: string; email?: string; phone?: string };
  const links = (business.links ?? []) as Array<{ kind?: string; url?: string }>;
  if (contact.website || contact.email || contact.phone || links.length > 0) {
    lines.push('FIND US');
    if (contact.website) lines.push(`  Website: ${contact.website}`);
    if (contact.email) lines.push(`  Email: ${contact.email}`);
    if (contact.phone) lines.push(`  Phone: ${contact.phone}`);
    for (const l of links) lines.push(`  ${l.kind ?? 'link'}: ${l.url}`);
    lines.push('');
  }
  if (model.voice.present) {
    lines.push('VOICE');
    if (model.voice.tone) lines.push(`  Tone: ${model.voice.tone}`);
    for (const d of model.voice.doList) lines.push(`  Always: ${d}`);
    for (const d of model.voice.dontList) lines.push(`  Never: ${d}`);
    lines.push('');
  }

  // A zip that knows what it is missing. The person who receives this file was
  // not there to see the warning on the screen that exported it.
  if (skipped.length > 0) {
    lines.push('NOT INCLUDED', ...skipped.map((s) => `  ${explainSkip(s)}`), '');
  }
  return lines.join('\n');
}

// ── brand-guide.md ────────────────────────────────────────────────────────

/** A value in a Markdown table cell. */
const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ');

/** The brand in words: what it is for, how it speaks, how its mark is used. */
export function brandGuide(model: IdentityModel, manifest: BundleManifest): string {
  const { introduction, purpose, personality, logoUsage, voice } = model;
  const out: string[] = [`# ${model.name} — Brand guide`, ''];
  const section = (title: string, body: string | undefined, level = 3) => {
    if (body) out.push(`${'#'.repeat(level)} ${title}`, '', body, '');
  };
  const list = (title: string, items: readonly string[], level = 3) => {
    if (items.length > 0) out.push(`${'#'.repeat(level)} ${title}`, '', ...items.map((i) => `- ${i}`), '');
  };

  if (model.tagline) out.push(`> ${model.tagline}`, '');
  if (introduction.summary) out.push(introduction.summary, '');
  if (introduction.industry) out.push(`**Industry:** ${introduction.industry}`, '');
  if (introduction.descriptors.length > 0) {
    out.push(`**Visual style:** ${introduction.descriptors.join(', ')}`, '');
  }

  if (purpose.present) {
    out.push('## Purpose', '');
    section('Mission', purpose.mission);
    section('Vision', purpose.vision);
    section('Positioning', purpose.positioning);
    section('Audience', purpose.audience);
  }

  const market = model.canonical.identity?.positioning;
  if (market && (market.category || market.differentiator || market.audiences?.length || market.competitors?.length)) {
    out.push('## Market', '');
    if (market.category) out.push(`**Category:** ${market.category}`, '');
    if (market.differentiator) out.push(`**Differentiator:** ${market.differentiator}`, '');
    list(
      'Audiences',
      (market.audiences ?? []).map((a) => `${a.label} (${a.priority})${a.descriptor ? ` — ${a.descriptor}` : ''}`),
    );
    list(
      'Competitors',
      (market.competitors ?? []).map((c) => `${c.name}${c.note ? ` — ${c.note}` : ''}`),
    );
  }

  const business = businessOf(model);
  if (Object.keys(business).length > 0) {
    const contact = (business.contact ?? {}) as { website?: string; email?: string; phone?: string; address?: Record<string, string> };
    const links = (business.links ?? []) as Array<{ kind?: string; url?: string; label?: string }>;
    out.push('## The business', '');
    if (business.legalName) out.push(`**Legal name:** ${business.legalName}`, '');
    if (business.founded) out.push(`**Founded:** ${business.founded}`, '');
    section('Products and services', business.products as string | undefined);
    const reach = [
      contact.website && `Website — ${contact.website}`,
      contact.email && `Email — ${contact.email}`,
      contact.phone && `Phone — ${contact.phone}`,
      contact.address && Object.keys(contact.address).length > 0 && `Address — ${Object.values(contact.address).join(', ')}`,
      ...links.map((l) => `${l.label || l.kind || 'Link'} — ${l.url}`),
    ].filter((x): x is string => Boolean(x));
    list('Where to find it', reach);
  }

  for (const about of aboutOf(model)) section(about.title, about.content, 2);

  if (personality.present) {
    out.push('## Personality', '');
    list('Traits', personality.traits);
    list('Values', personality.values);
  }

  if (model.logo.present || logoUsage.present) {
    out.push('## Logo', '');
    if (model.logo.present) {
      out.push('| Variant | Use |', '| --- | --- |');
      for (const v of model.logo.variants) out.push(`| ${cell(v.def.label)} | ${cell(v.def.hint)} |`);
      out.push('');
    }
    if (logoUsage.clearSpace) out.push(`**Clear space:** ${logoUsage.clearSpace}`, '');
    if (logoUsage.minSize) out.push(`**Minimum size:** ${logoUsage.minSize}`, '');
    list('Do', logoUsage.rules.map((r) => r.do).filter(Boolean));
    list('Don’t', logoUsage.rules.map((r) => r.dont).filter(Boolean));
  }

  const colours = exportColours(model);
  if (colours.length > 0) {
    out.push('## Colour', '', '| Role | HEX | RGB | CMYK |', '| --- | --- | --- | --- |');
    for (const c of colours) out.push(`| ${cell(c.role)} | ${c.hex} | ${c.rgb} | ${c.cmyk} |`);
    out.push('');
  }

  if (model.typography.present) {
    out.push('## Typography', '');
    for (const f of model.typography.fonts) {
      const weights = f.token.weights?.length ? ` (${f.token.weights.join(', ')})` : '';
      out.push(`- **${f.role}** — ${f.token.family}${weights}`);
    }
    out.push('');
    const scale = Object.entries(model.canonical.identity?.typography?.scale ?? {}).filter(([, v]) => Boolean(v));
    if (scale.length > 0) {
      out.push('### Type scale', '', '| Style | Size |', '| --- | --- |');
      for (const [style, size] of scale) out.push(`| ${cell(style)} | ${cell(String(size))} |`);
      out.push('');
    }
  }

  const look = model.canonical.identity?.visualStyle;
  const lookRows = (
    [
      ['Corners', look?.cornerStyle],
      ['Density', look?.density],
      ['Contrast', look?.contrast],
      ['Imagery', look?.imageryStyle],
      ['Motion', look?.motion],
    ] as const
  ).filter(([, v]) => Boolean(v));
  if (lookRows.length > 0) {
    out.push('## Visual style', '', ...lookRows.map(([k, v]) => `- **${k}:** ${v}`), '');
  }

  if (manifest.icons.length > 0) {
    out.push(
      '## Iconography',
      '',
      `${manifest.icons.length} icons from ${ICON_SOURCE}, in \`icons/\` as SVG, PNG and JPG.`,
      '',
    );
  }

  if (voice.present) {
    out.push('## Tone of voice', '');
    if (voice.tone) out.push(`**Tone:** ${voice.tone}`, '');
    list('Always', voice.doList);
    list('Never', voice.dontList);
    if (voice.examples.length > 0) {
      out.push('### Examples', '');
      for (const e of voice.examples) out.push(`- **${e.context}** — ${e.text}`);
      out.push('');
    }
  }

  const rules = model.canonical.identity?.rules;
  const ruleLines = [
    rules?.logo?.prohibited?.length && `Never ${rules.logo.prohibited.join(', ')} the logo`,
    rules?.logo?.allowedBackgrounds?.length && `Logo backgrounds: ${rules.logo.allowedBackgrounds.join(', ')}`,
    rules?.logo?.minSizePx && `Logo minimum size: ${rules.logo.minSizePx}px`,
    rules?.logo?.clearSpaceRatio && `Logo clear space: ${rules.logo.clearSpaceRatio}× its height`,
    rules?.color?.requireContrastRatio && `Minimum contrast ratio: ${rules.color.requireContrastRatio}:1`,
    ...(rules?.color?.neverPair ?? []).map(([a, b]) => `Never pair ${a} with ${b}`),
    rules?.type?.minBodySizePx && `Minimum body size: ${rules.type.minBodySizePx}px`,
    rules?.type?.allowedWeights?.length && `Allowed weights: ${rules.type.allowedWeights.join(', ')}`,
    rules?.voice?.preferTerms?.length && `Prefer: ${rules.voice.preferTerms.join(', ')}`,
    rules?.voice?.avoidTerms?.length && `Avoid: ${rules.voice.avoidTerms.join(', ')}`,
  ].filter((x): x is string => Boolean(x));
  list('Rules', ruleLines, 2);

  return out.join('\n');
}
