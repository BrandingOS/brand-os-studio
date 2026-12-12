/**
 * The Director: from a brief to a wall of finished, different brands.
 *
 * The order is a studio's, not a generator's:
 *   1. many IDEAS, cheaply (brain/ideas)
 *   2. each idea is matched with the SCHOOL that would make the most of it —
 *      preferring one the category does not expect
 *   3. the wall is CAST: six ideas that differ in what they are about, how they
 *      are drawn and how they look; a second good idea that resembles the first
 *      is worth less than a fair idea that does not
 *   4. only then is anything drawn, and a world whose mark fails the critic is
 *      replaced by the next in line rather than shown
 *
 * `refine` changes one part and leaves the rest alone, which is what an owner
 * means by "I love it, but another colour".
 */
import type { MarkRequest } from '../core/contracts';
import { contrast, hueGap, lch } from '../core/color';
import { rng, hash, type Rng } from '../core/rng';
import { hasArabic, loadFaces } from '../core/typeset';
import type { Brief, Device, DeviceKind, Feel, Idea, Mark, MarkFamily, Push, SymbolId, World, WordTreatment } from '../core/types';
import { generateMarks } from '../marks';
import { drawWordmark } from '../marks/wordmark';
import { CONCEPTS_BY_ID } from './concepts';
import { imagineIdeas } from './ideas';
import { assemble, buildWorldPalette, chooseHue, leadHue, leadRole, structureById } from './palette';
import { SCHOOLS, schoolById, type School } from './schools';
import { SECTORS_BY_ID } from './sectors';
import { chooseType, facesOf, typeStructureById } from './type';
import { writeVoice } from './voice';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ── Taste ─────────────────────────────────────────────────────────── */

const AXES: Array<keyof Feel> = ['energy', 'gravity', 'order', 'era', 'rank'];
/** Tone must hold on gravity and rank; energy, order and era are where a brand may surprise. */
const AXIS_WEIGHT: Record<keyof Feel, number> = { energy: 0.9, gravity: 1.25, order: 0.6, era: 0.6, rank: 1.1 };

/** Colour at full voice. A discreet firm is not served by a yellow wall, however well drawn. */
const LOUD = new Set(['loud-trio', 'spectrum', 'electric-mono', 'twin-couples', 'primary-charcoal', 'gradient-pair']);
const DARK = ['night-scale', 'heritage-metal', 'dark-acid'];
export const isHushed = (brief: Brief): boolean => brief.push < 2 && (brief.feel.gravity > 0.35 || brief.feel.energy < -0.35);

/** The palettes this school may use for this brand. An idea about the night is dark. */
export function palettesFor(school: School, brief: Brief, idea: Idea): string[] {
  if (idea.concept === 'night') return school.palettes.filter((p) => DARK.includes(p)).concat(DARK.slice(0, 2));
  const ok = isHushed(brief) ? school.palettes.filter((p) => !LOUD.has(p)) : school.palettes;
  return ok.length ? ok : ['paper-ink', 'heritage-metal', 'night-scale'];
}

export function schoolFit(s: School, brief: Brief, idea?: Idea): number {
  if (s.neverIn.includes(brief.sector) && brief.push < 2) return -2;
  let far = 0, w = 0;
  for (const a of AXES) {
    far += AXIS_WEIGHT[a] * Math.abs(s.feel[a] - brief.feel[a]);
    w += AXIS_WEIGHT[a] * 2;
  }
  let score = 1 - far / w;
  // A surprise is welcome; a joke at a funeral is not. Past this gap no bonus buys a school back in.
  if (brief.push < 2) score -= 1.5 * (Math.max(0, Math.abs(s.feel.gravity - brief.feel.gravity) - 0.55) + Math.max(0, Math.abs(s.feel.rank - brief.feel.rank) - 0.65));
  const expected = s.expectedIn.includes(brief.sector);
  score += expected ? [0.16, -0.12, -0.4][brief.push] : [-0.04, 0.06, 0.16][brief.push];
  if (s.neverIn.includes(brief.sector)) score -= 0.5;
  if (idea) {
    const fam = CONCEPTS_BY_ID[idea.concept]?.families ?? [];
    score += 0.05 * fam.filter((f) => s.families.includes(f)).length;
    if (idea.source === 'character' && !idea.symbol) score += s.families.includes('face') ? 0.25 : -0.4;
    if (idea.source === 'letter') score += s.families.slice(0, 4).some((f) => f === 'initial' || f === 'monogram') ? 0.12 : -0.05;
  }
  return score;
}

const SOURCE_PRIOR: Record<Idea['source'], number> = { name: 0.3, fusion: 0.26, truth: 0.22, trade: 0.1, letter: 0.1, character: 0.02, abstract: 0 };

/** Pictures that name a trade so loudly that any other trade wearing them looks lost: a note is music, whatever "rhythm" meant. */
const TRADE_BOUND = new Set<SymbolId>(['note', 'tooth', 'needle', 'thread', 'button', 'shirt', 'comb', 'scissors', 'puzzle', 'bean', 'bread', 'spoon', 'bowl', 'pot', 'bottle', 'cup', 'glass', 'camera', 'paw', 'gear', 'play', 'mask', 'ball', 'rocket', 'wheat', 'grape', 'lemon', 'olive', 'fish', 'egg', 'brick', 'bed', 'bag', 'anchor', 'wheel', 'pencil', 'book', 'page', 'boat', 'sail']);
/** Pictures that smile. A serious brand has to have asked for them. */
const SWEET = new Set<SymbolId>(['heart', 'smile', 'cat', 'dog', 'snail', 'bee', 'butterfly', 'paw', 'puzzle', 'rocket', 'fish', 'egg']);

/** Does this picture belong to this brand at all? Its trade, its name or its own words must vouch for it. */
export function belongs(symbol: SymbolId, idea: Idea, brief: Brief): boolean {
  if (idea.source === 'name' || SECTORS_BY_ID[brief.sector]?.symbols.includes(symbol)) return true;
  if (new RegExp(`\\b${symbol}s?\\b`, 'i').test(`${brief.name} ${brief.about}`)) return true;
  return !TRADE_BOUND.has(symbol) && !(SWEET.has(symbol) && brief.feel.gravity > 0.2);
}

function ideaWorth(idea: Idea, brief: Brief): number {
  const truth = brief.truths.find((t) => t.concept === idea.concept);
  const sector = SECTORS_BY_ID[brief.sector];
  let s = SOURCE_PRIOR[idea.source] + (truth ? truth.weight * 0.4 + (truth.evidence ? 0.16 : 0) : 0);
  if (idea.symbol && sector?.clicheSymbols.includes(idea.symbol)) s -= [0, 0.14, 0.3][brief.push];
  if ([idea.symbol, idea.partner].some((x) => x && !belongs(x, idea, brief))) s -= 2;
  if (idea.source === 'character') s -= clamp(brief.feel.gravity, 0, 1) * 0.5;
  return s;
}

const SHOWS_SUBJECT = new Set<MarkFamily>(['picture', 'hybrid', 'cut', 'seal', 'stripe', 'radial', 'echo', 'face']);

/**
 * Does the drawing keep the idea's promise? "Half moon" on the wall over a plain
 * S is the quickest way to lose an owner: the title made a claim and the mark
 * ignored it. So a subject must be IN the mark, and a letter idea must be a letter.
 */
export function keepsPromise(idea: Idea, mark: Mark): boolean {
  if (idea.source === 'character') return idea.symbol ? mark.symbol === idea.symbol : mark.family === 'face';
  if (idea.partner) return mark.symbol === idea.symbol && mark.partner === idea.partner;
  if (idea.symbol) return mark.symbol === idea.symbol;
  if (idea.source === 'letter') return !!mark.letter;
  return true;
}

/** Which mark families to try for an idea in a school, best first. */
export function familiesFor(idea: Idea, school: School): MarkFamily[] {
  const bySource: Record<Idea['source'], MarkFamily[]> = {
    name: idea.symbol ? ['picture', 'hybrid', 'seal', 'cut'] : ['initial', 'hybrid'],
    truth: idea.symbol ? ['hybrid', 'picture', 'seal', 'cut'] : [],
    trade: ['picture', 'hybrid', 'cut', 'seal'],
    fusion: ['picture', 'hybrid', 'cut', 'seal'],
    letter: ['initial', 'monogram', 'stripe', 'tiles', 'grid'],
    character: idea.symbol ? ['picture', 'hybrid', 'seal'] : ['face'],
    abstract: ['radial', 'knot', 'echo', 'overlap', 'tiles', 'fold', 'loop'],
  };
  const concept = CONCEPTS_BY_ID[idea.concept]?.families ?? [];
  const score = new Map<MarkFamily, number>();
  const add = (list: MarkFamily[], w: number) => list.forEach((f, i) => score.set(f, (score.get(f) ?? 0) + w * (1 - i / (list.length + 3))));
  add(bySource[idea.source], 1.5);
  add(concept, 0.8);
  add(school.families, 0.9);
  // An idea with a subject is drawn by families that can SHOW a subject.
  if (idea.symbol) for (const f of [...score.keys()]) if (!SHOWS_SUBJECT.has(f)) score.delete(f);
  return [...score].sort((a, b) => b[1] - a[1]).map(([f]) => f).slice(0, 6);
}

/* ── Parts ─────────────────────────────────────────────────────────── */

const CONCEPT_DEVICES: Partial<Record<string, DeviceKind[]>> = {
  growth: ['march', 'terrain', 'crop'], signal: ['ripple', 'bars'], voice: ['ripple', 'orbit'], light: ['rays', 'gradient', 'halftone'], energy: ['rays', 'halftone'],
  night: ['gradient', 'halftone', 'portal'], journey: ['terrain', 'lines', 'portal'], layers: ['stripes', 'facet', 'terrain'], building: ['mosaic', 'march'], community: ['march', 'scatter', 'stickers'],
  rhythm: ['march', 'bars', 'stripes'], speed: ['stripes', 'facet', 'bars'], openness: ['window', 'portal'], discovery: ['portal', 'window'], focus: ['ripple', 'portal'],
  connection: ['orbit', 'lines', 'march'], flow: ['terrain', 'ripple'], craft: ['lines', 'frame'], precision: ['lines', 'mosaic'], joy: ['stickers', 'scatter', 'rays'], calm: ['gradient', 'terrain', 'ripple'],
  patience: ['ripple', 'march', 'terrain'], home: ['window', 'frame'], heritage: ['frame', 'stripes'], play: ['scatter', 'mosaic', 'stickers'], exchange: ['facet', 'march'],
};

export function chooseDevice(school: School, idea: Idea, mark: Mark, r: Rng, not: DeviceKind[] = []): Device {
  const want = CONCEPT_DEVICES[idea.concept] ?? [];
  const pool = [...new Set([...school.devices, ...want])];
  const kind = pool
    .map((k) => {
      let s = (school.devices.includes(k) ? 1 - school.devices.indexOf(k) * 0.08 : 0.35) + (want.includes(k) ? 0.6 : 0) + r() * 0.5;
      // A window needs a mark broad enough to see through; a hairline mark cannot hold a picture.
      if (k === 'window' && mark.weight < 0.14) s -= 1.2;
      // Construction circles over two hanging pans draw a sad face.
      if (k === 'lines' && mark.symbol === 'scale') s -= 1.6;
      // A hand seen through a window is a skyline.
      if (k === 'window' && mark.symbol === 'hand') s -= 1.2;
      if (k === 'facet' && mark.angle === 0) s -= 0.4;
      // Cropped hard, a face is a dot and a curve: the one mark that has to be seen whole.
      if (mark.family === 'face' && (k === 'crop' || k === 'window' || k === 'gradient' || k === 'scatter')) s -= 1.6;
      if (not.includes(k)) s -= 1.4;
      return { k, s };
    })
    .sort((a, b) => b.s - a.s)[0].k;
  const angle = mark.angle || r.pick([0, 0, 45, 30, -20]);
  const rule: Record<DeviceKind, string> = {
    crop: 'The mark grows until it no longer fits, and the crop becomes the layout.',
    window: 'The mark is a window: the brand’s world is seen through it.',
    portal: 'One curve from the mark opens across every layout at the same tilt.',
    ripple: 'The mark sends out rings, evenly spaced, as far as the page goes.',
    rays: 'Lines leave the mark’s centre and light up the whole page.',
    stripes: 'The mark’s stroke is drawn out into a fixed set of stripes.',
    mosaic: 'The mark comes apart into tiles that rebuild into anything.',
    frame: 'The mark’s edge becomes a frame, and the message sits inside it.',
    facet: 'The mark’s angle slices the page into flat planes.',
    bars: 'Bars as thick as the mark’s stroke carry the words.',
    lines: 'The lines used to draw the mark stay visible and run on.',
    halftone: 'The mark is printed in dots that swell and shrink.',
    stickers: 'Small round seals, cut from the mark, land where they like.',
    orbit: 'Words travel around the mark on its own curve.',
    gradient: 'Colour pools inside the mark’s shape and spills out of it.',
    march: 'One piece of the mark repeats in rows, changing a little each step.',
    terrain: 'The mark’s outline echoes outwards like the lines on a map.',
    scatter: 'Pieces of the mark fall across the page like confetti.',
  };
  return { kind, angle, count: r.int(4, 9), scale: r.range(0.45, 0.9), rule: rule[kind] };
}

/** Families round and simple enough to stand where a letter or a dot stood. Anything else breaks the word. */
const LETTER_SIZED = new Set<MarkFamily>(['radial', 'echo', 'overlap', 'face']);
const standsIn = (m: Mark): string | undefined => (LETTER_SIZED.has(m.family) && !m.letter && Math.abs(m.width - m.height) < 12 ? (m.small ?? m.d) : undefined);

function treatmentFor(school: School, brief: Brief, idea: Idea, mark: Mark, r: Rng): WordTreatment {
  const t = brief.nameTraits;
  // The idea IS the joined pair, so the name has to show it.
  if (idea.id.startsWith('letter:double')) return 'join';
  const ok = school.treatments.filter((x) => (x === 'swap' && !standsIn(mark) ? false : x === 'dot' ? t.hasDot : x === 'swap' || x === 'counter' ? t.hasRound : x === 'join' ? !!t.double || t.letters <= 9 : true));
  // A strong symbol wants a quiet name beside it.
  if (idea.source !== 'letter' && r.chance(0.55)) return 'plain';
  return ok.length ? r.pick(ok) : 'plain';
}

/* ── Reasons ───────────────────────────────────────────────────────── */

const hueWord = (h: number): string => {
  const table: Array<[number, string]> = [[12, 'pink'], [40, 'red'], [75, 'orange'], [110, 'yellow'], [160, 'green'], [215, 'teal'], [275, 'blue'], [315, 'purple'], [361, 'pink']];
  return table.find(([m]) => h < m)![1];
};

function reasons(brief: Brief, idea: Idea, school: School, palette: World['palette'], type: World['type']): string[] {
  const out: string[] = [];
  const sector = SECTORS_BY_ID[brief.sector];
  const truth = brief.truths.find((t) => t.concept === idea.concept && t.evidence);
  const concept = CONCEPTS_BY_ID[idea.concept]?.label.toLowerCase() ?? idea.concept;
  if (truth?.from === 'name') out.push(`Your name already says it: “${truth.evidence}” points to ${concept}.`);
  else if (truth?.evidence) out.push(`You wrote “${truth.evidence}”. We heard ${concept}, and built everything on that.`);
  else if (idea.source === 'letter') out.push(`“${brief.nameTraits.initials[0] ?? brief.name[0]}” is the first thing people will learn about you, so it carries the idea.`);
  const trade = sector && sector.id !== 'general' ? sector.label.toLowerCase() : '';
  const lead = leadHue(palette);
  if (trade && sector.clicheHues.length) {
    const away = Math.min(...sector.clicheHues.map((h) => hueGap(h, lead)));
    const usual = hueWord(sector.clicheHues[0]);
    const near = hueWord([...sector.clicheHues].sort((a, b) => hueGap(a, lead) - hueGap(b, lead))[0]);
    const name = palette.names[leadRole(palette)];
    if (away > 50 && usual !== hueWord(lead)) out.push(`Most ${trade} brands reach for ${usual}. Leading with ${palette.names[leadRole(palette)].toLowerCase()} makes you easy to find.`);
    else if (away > 25 && near !== hueWord(lead)) out.push(`${name} stands a clear step away from the ${near} you expect in ${trade}: ${structureById(palette.structure).says}.`);
    else out.push(`${name} feels at home in ${trade}. What keeps it yours is how it is used: ${structureById(palette.structure).says}.`);
  }
  out.push(`The look is ${school.says}${trade && !school.expectedIn.includes(brief.sector) ? ` — which nobody expects from ${trade}` : ''}.`);
  out.push(`It speaks in ${type.display.family}: ${hasArabic(brief.name) ? 'an Arabic face with Latin letters to match, clear at any size' : typeStructureById(type.structure).says}.`);
  return out.slice(0, 4);
}

/**
 * How much colour the brand can carry, 0.45 hushed … 1 full. The brief's own
 * temperature counts for more than the school's: a skincare line in a poster
 * school is still skincare.
 */
export function voltage(brief: Brief, school: School): number {
  const { energy, rank, gravity } = brief.feel;
  const lively = energy * 0.6 + school.feel.energy * 0.28 - Math.max(0, rank) * 0.3 - Math.max(0, gravity) * 0.12;
  return clamp(0.8 + lively * 0.5 + (brief.push - 1) * 0.1, 0.45, 1);
}

/**
 * "One idea, everywhere" describes THIS world, so it is written from the parts
 * that were drawn. The idea's own notes are intentions: "near-black grounds" is
 * a fine intention and a false caption under a pale green brand.
 */
const LAYOUTS: Partial<Record<DeviceKind, string>> = {
  crop: 'One enormous piece of the mark, and one short line beside it.', window: 'The mark takes half the page; the words take the calm half.', portal: 'The shape opens on one side and the message waits on the other.',
  ripple: 'Everything sits on the rings; the mark is always their centre.', rays: 'One starting point, and everything radiates from it.', stripes: 'The stripes always run the same way, and the words start where they stop.',
  mosaic: 'A strict grid: some tiles hold pieces of the mark, some stay empty.', frame: 'A frame around everything, with the mark set into it.', facet: 'One straight cut divides the page between picture and words.',
  bars: 'Words line up with the bars, flush to one side.', lines: 'The construction grid stays visible and everything snaps to it.', halftone: 'The mark fills one side in dots; the type stays sharp on the other.',
  stickers: 'A calm line of type, then seals dropped around it off the grid.', orbit: 'The mark in the middle, the words circling it.', gradient: 'One glowing shape, and a quiet place for the words.',
  march: 'Rows of one shape, growing, with the words kept clear of them.', terrain: 'Contours fill the page and leave a level place for the words.', scatter: 'Pieces gather in one corner and thin out towards the words.',
};
function captioned(w: World): World {
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const drawn = w.mark.idea.replace(/\.$/, '');
  return {
    ...w,
    idea: {
      ...w.idea,
      // With no picture to name, the line describes what was drawn, never what might have been.
      ...(w.idea.source === 'abstract' && w.idea.about ? { line: `No picture, only geometry. ${cap(drawn)}: ${w.idea.about}, with everything else taken away.` } : {}),
      levels: {
        mark: w.mark.idea, device: w.device.rule, layout: LAYOUTS[w.device.kind] ?? w.idea.levels.layout,
        look: `${cap(structureById(w.palette.structure).says)}.${hasArabic(w.brief.name) ? '' : ` ${cap(typeStructureById(w.type.structure).says)}.`}`, voice: w.idea.levels.voice,
      },
    },
  };
}

/* ── One world ─────────────────────────────────────────────────────── */

interface Cast { idea: Idea; school: School }
interface Wall { hues: number[]; faces: string[]; families: MarkFamily[]; devices: DeviceKind[] }

function markRequest(brief: Brief, idea: Idea, school: School, type: World['type'], seed: string): MarkRequest {
  const r = rng(`${seed}/style`);
  return {
    brief, idea, families: familiesFor(idea, school), face: type.display, seed, count: 8,
    style: { mode: r.pick(school.style.mode), stroke: r.range(...school.style.stroke), soft: r.range(...school.style.soft) },
  };
}

export async function buildWorld(brief: Brief, { idea, school }: Cast, seed: string, wall: Wall): Promise<World | null> {
  const r = rng(seed);
  const arabic = hasArabic(brief.name);
  const type = chooseType(r.fork('type').pick(school.types), r.fork('face'), { taken: wall.faces, arabic });
  await loadFaces(facesOf(type), arabic);
  const marks = generateMarks(markRequest(brief, idea, school, type, seed));
  const honest = marks.filter((m) => keepsPromise(idea, m));
  // A different kind of drawing from its neighbours when there is one nearly as good; never a worse mark for variety's sake.
  const mark = honest.slice(0, 4).find((m) => !wall.families.includes(m.family)) ?? honest[0];
  if (!mark) return null;

  const pr = r.fork('palette');
  const structures = palettesFor(school, brief, idea);
  const hue = chooseHue({ concepts: [idea.concept, ...brief.truths.map((t) => t.concept)], cliche: SECTORS_BY_ID[brief.sector]?.clicheHues ?? [], push: brief.push, taken: wall.hues, r: pr });
  // Two structures tried, the one whose remembered colour stands furthest from its siblings kept.
  const palette = [pr.pick(structures), pr.pick(structures)]
    .map((s, i) => buildWorldPalette(s, hue, pr.fork(`p${i}`), voltage(brief, school)))
    .sort((a, b) => apart(b, wall.hues) - apart(a, wall.hues))[0];

  const device = chooseDevice(school, idea, mark, r.fork('device'), wall.devices);
  // "After dark" under a pale pink brand is a slip anyone would catch.
  const light = lch(palette.brand).l > 0.5;
  const voice = writeVoice({ brief, idea, school: school.id, seed, mute: light ? ['night'] : [] });
  const wordmark = drawWordmark(brief.name, type.display, treatmentFor(school, brief, idea, mark, r.fork('word')), { rng: r.fork('wordmark'), angle: mark.angle, symbol: standsIn(mark) });
  return captioned({
    id: `w${hash(`${seed}|${idea.id}|${school.id}`).toString(36)}`, seed, brief, idea, school: school.id, mark, wordmark, palette, type, device, voice,
    why: reasons(brief, idea, school, palette, type), notes: [],
  });
}
const apart = (p: World['palette'], hues: number[]): number => (hues.length ? Math.min(...hues.map((h) => hueGap(h, leadHue(p)))) : 180);

/* ── The wall ──────────────────────────────────────────────────────── */

export interface ImagineRequest {
  brief: Brief;
  count?: number;
  /** Increments with "show me more". */
  round?: number;
  /** Already shown, so a new round is new. */
  seen?: World[];
  onWorld?(world: World): void;
  signal?: AbortSignal;
}

/** Casts idea × school pairs so that neighbours differ. Pure. */
export function cast(brief: Brief, ideas: Idea[], seen: World[], seed: string): Cast[] {
  const r = rng(`${seed}/cast`);
  const used = { concept: new Map<string, number>(), source: new Map<string, number>(), school: new Map<string, number>(), symbol: new Set<string>(), idea: new Set<string>() };
  const bump = (m: Map<string, number>, k: string, by = 1) => m.set(k, (m.get(k) ?? 0) + by);
  for (const w of seen) {
    used.idea.add(w.idea.title);
    if (w.idea.symbol) used.symbol.add(w.idea.symbol);
    bump(used.school, w.school, 0.6);
    bump(used.concept, w.idea.concept, 0.4);
  }
  const left = ideas.filter((i) => !used.idea.has(i.title));
  const pairs = left.flatMap((idea) => SCHOOLS.map((school) => ({ idea, school, base: ideaWorth(idea, brief) + schoolFit(school, brief, idea) * 1.15 + r() * 0.22 })));
  const out: Cast[] = [];
  while (out.length < Math.min(16, left.length)) {
    let best: (typeof pairs)[number] | null = null, top = -Infinity;
    for (const p of pairs) {
      if (used.idea.has(p.idea.title)) continue;
      const s = p.base
        - (used.school.get(p.school.id) ?? 0) * [0.5, 0.85, 1][brief.push]
        - (used.concept.get(p.idea.concept) ?? 0) * 0.3
        - (used.source.get(p.idea.source) ?? 0) * 0.2
        - (p.idea.symbol && used.symbol.has(p.idea.symbol) ? 0.7 : 0);
      if (s > top) { top = s; best = p; }
    }
    if (!best) break;
    out.push({ idea: best.idea, school: best.school });
    used.idea.add(best.idea.title);
    if (best.idea.symbol) used.symbol.add(best.idea.symbol);
    bump(used.school, best.school.id);
    bump(used.concept, best.idea.concept);
    bump(used.source, best.idea.source);
  }
  return out;
}

/** Lets the page paint between worlds; a no-op cost in Node. */
const breathe = () => new Promise<void>((ok) => setTimeout(ok, 0));

export async function imagineWorlds({ brief, count = 6, round = 0, seen = [], onWorld, signal }: ImagineRequest): Promise<World[]> {
  const seed = `${brief.name}|${brief.sector}|${brief.about}|${brief.push}|${brief.truths.map((t) => t.concept).join()}|${round}`;
  const line = cast(brief, imagineIdeas(brief, seed), seen, seed);
  const wall: Wall = { hues: [], faces: seen.slice(-6).map((w) => w.type.display.family), families: [], devices: [] };
  const out: World[] = [];
  for (const [i, c] of line.entries()) {
    if (out.length >= count || signal?.aborted) break;
    let world: World | null = null;
    try {
      world = await buildWorld(brief, c, `${seed}/${i}`, wall);
    } catch (err) {
      // One idea failing to draw must not empty the wall; the next in line takes its place.
      console.warn('[brand-director] an idea could not be drawn', c.idea.title, err);
    }
    if (signal?.aborted) break;
    if (!world || !reviewWorld(world).pass) continue;
    out.push(world);
    wall.hues.push(leadHue(world.palette));
    wall.faces.push(world.type.display.family);
    wall.families.push(world.mark.family);
    wall.devices.push(world.device.kind);
    onWorld?.(world);
    await breathe();
  }
  return out;
}

/* ── The last look ─────────────────────────────────────────────────── */

/** The checks a world must pass before anyone sees it. */
export function reviewWorld(w: World): { pass: boolean; problems: string[] } {
  const problems: string[] = [];
  if (w.palette.couples.some((c) => contrast(c.fg, c.bg) < 4.5)) problems.push('text does not read on a ground');
  if (lch(w.palette.ink).c < 0.01) problems.push('the dark is a dead black');
  if (Math.max(...Object.values(w.palette.ratio)) < 30) problems.push('no colour leads');
  if (Object.values(w.idea.levels).some((l) => !l?.trim())) problems.push('the idea does nothing at some level');
  if (!w.voice.headlines.length || w.voice.headlines.some((h) => h.split(/\s+/).length > 8)) problems.push('a headline is too long');
  if (!w.mark.d || !w.wordmark.d) problems.push('the logo is missing');
  return { pass: problems.length === 0, problems };
}

/* ── Changing one part ─────────────────────────────────────────────── */

export type Change = 'mark' | 'colour' | 'type' | 'device' | 'words' | 'louder' | 'quieter';

/** `turn` is how many times this change has been asked for, so each press is new and repeatable. */
export async function refine(world: World, change: Change, turn: number): Promise<World> {
  const { brief, idea } = world;
  const school = schoolById(world.school);
  const seed = `${world.seed}/${change}${turn}`;
  const r = rng(seed);
  const arabic = hasArabic(brief.name);
  const finish = (w: World): World => captioned({ ...w, why: reasons(brief, idea, schoolById(w.school), w.palette, w.type) });
  const redrawName = (w: World): World => ({
    ...w,
    wordmark: drawWordmark(brief.name, w.type.display, change === 'type' || change === 'mark' ? treatmentFor(schoolById(w.school), brief, idea, w.mark, r.fork('word')) : w.wordmark.treatment, { rng: r.fork('wordmark'), angle: w.mark.angle, symbol: standsIn(w.mark) }),
  });

  switch (change) {
    case 'mark': {
      const req = markRequest(brief, idea, school, world.type, seed);
      // Walk the families so the second press is a different kind of drawing, not a nudge.
      const start = turn % req.families.length;
      const families = [...req.families.slice(start), ...req.families.slice(0, start)];
      const next = generateMarks({ ...req, families }).find((m) => m.d !== world.mark.d && keepsPromise(idea, m));
      return next ? finish(redrawName({ ...world, mark: next })) : world;
    }
    case 'colour': {
      const list = school.palettes;
      const hue = leadHue(world.palette) + [105, 215, 50, 160, 270, 25][(turn - 1) % 6] + r.range(-10, 10);
      return finish({ ...world, palette: buildWorldPalette(list[turn % list.length], hue, r, voltage(brief, school)) });
    }
    case 'type': {
      const type = chooseType(school.types[turn % school.types.length], r, { taken: [world.type.display.family], arabic });
      await loadFaces(facesOf(type), arabic);
      return finish(redrawName({ ...world, type }));
    }
    case 'device':
      return finish({ ...world, device: chooseDevice(school, idea, world.mark, r, [world.device.kind]) });
    case 'words':
      return { ...world, voice: writeVoice({ brief, idea, school: world.school, seed }) };
    case 'louder':
    case 'quieter': {
      const dir = change === 'louder' ? 1 : -1;
      const now = school.feel.energy;
      const next = SCHOOLS.filter((s) => s.id !== school.id && (s.feel.energy - now) * dir > 0.08 && !s.neverIn.includes(brief.sector))
        .sort((a, b) => schoolFit(b, brief, idea) - Math.abs(b.feel.energy - now) * 0.5 - (schoolFit(a, brief, idea) - Math.abs(a.feel.energy - now) * 0.5))[0];
      if (!next) return world;
      const built = await buildWorld(brief, { idea, school: next }, seed, { hues: [], faces: [], families: [], devices: [] });
      if (!built) return world;
      // Same idea and same mark: the volume changes, the brand does not.
      return finish(redrawName({ ...built, mark: world.mark }));
    }
  }
}

/** An owner's own colour in one role; the couples are re-proven around it. */
export function recolour(world: World, role: 'brand' | 'second' | 'accent', hex: string): World {
  const p = world.palette;
  const five = { brand: p.brand, second: p.second, accent: p.accent, paper: p.paper, ink: p.ink, [role]: hex };
  return { ...world, palette: assemble(structureById(p.structure), five) };
}

export type { Push };
