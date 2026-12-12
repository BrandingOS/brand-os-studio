/**
 * Colour structures.
 *
 * A palette is a STRUCTURE (how many colours, how light, how loud, who leads)
 * carried by a hue — not five hues picked to match. Each structure below is a
 * rule in OKLCH, where lightness means what the eye means, so "a loud colour on
 * a tinted dark" is a pair of ranges that works at any hue.
 *
 * Scenes never combine colours themselves: they take a COUPLE, a ground whose
 * text, graphic and quiet colours were proven against it here.
 *
 * Ranges come from docs/brand-brain/research-systems.md §3.
 */
import { contrast, hueGap, lch, mix, oklch } from '../core/color';
import type { Rng } from '../core/rng';
import type { Couple, Push, WorldPalette } from '../core/types';

type Role = 'brand' | 'second' | 'accent' | 'paper' | 'ink';
type Five = Record<Role, string>;
interface Structure {
  id: string;
  /** For the rationale: "a near-black green with one acid note". */
  says: string;
  build(h: number, r: Rng): Five;
  /** Signature ground, quiet ground, dark ground, then the rest. `bg:hi`. */
  grounds: Array<[Role, Role]>;
  ratio: Record<Role, number>;
  /** Hues this structure is built around, when it is not free. */
  hues?: number[];
}

const wrapHue = (h: number) => ((h % 360) + 360) % 360;
/** Yellow-ish hues carry chroma high up the lightness scale; blues carry it low. */
const loudL = (h: number) => {
  const d = hueGap(h, 105);
  return d < 25 ? 0.87 : d < 55 ? 0.78 : d < 76 ? 0.7 : 0.62;
};
const paperOf = (h: number, r: Rng, c = 0.018) => oklch(r.range(0.955, 0.972), c, h);

export const STRUCTURES: Structure[] = [
  {
    id: 'dark-acid', says: 'a tinted near-black with one acid note',
    build: (h, r) => {
      const acid = r.pick([112, 120, 128, 100, 150]);
      const dark = hueGap(h, acid) < 40 ? wrapHue(acid + 35) : h;
      return { brand: oklch(r.range(0.2, 0.27), 0.05, dark), second: oklch(0.62, 0.09, dark), accent: oklch(r.range(0.87, 0.92), 0.21, acid), paper: paperOf(acid, r), ink: oklch(0.16, 0.025, dark) };
    },
    grounds: [['brand', 'accent'], ['paper', 'brand'], ['ink', 'accent'], ['accent', 'brand'], ['second', 'ink']],
    ratio: { brand: 50, paper: 20, ink: 12, accent: 12, second: 6 },
  },
  {
    id: 'mono-ramp', says: 'one hue taken from light to deep, drifting as it darkens',
    build: (h, r) => {
      const drift = r.range(25, 42) * (r.chance(0.5) ? 1 : -1);
      return { brand: oklch(0.52, 0.18, h + drift * 0.6), second: oklch(0.72, 0.13, h + drift * 0.2), accent: oklch(0.87, 0.075, h), paper: paperOf(h, r, 0.012), ink: oklch(0.23, 0.07, h + drift) };
    },
    grounds: [['brand', 'accent'], ['paper', 'brand'], ['ink', 'second'], ['accent', 'brand'], ['second', 'ink']],
    ratio: { brand: 36, second: 18, accent: 16, paper: 20, ink: 10 },
  },
  {
    id: 'owned-hue', says: 'one colour, owned outright',
    build: (h, r) => ({ brand: oklch(loudL(h) + 0.02, 0.21, h), second: oklch(0.92, 0.045, h + 8), accent: oklch(r.range(0.8, 0.86), 0.11, h + r.range(150, 205)), paper: paperOf(h, r), ink: oklch(0.25, 0.075, h + r.range(150, 205)) }),
    grounds: [['brand', 'ink'], ['paper', 'brand'], ['ink', 'brand'], ['second', 'brand'], ['accent', 'ink']],
    ratio: { brand: 58, paper: 20, ink: 10, second: 8, accent: 4 },
  },
  {
    id: 'loud-trio', says: 'three loud colours held together by one dark',
    build: (h, r) => {
      const a = wrapHue(h + r.range(95, 135)), b = wrapHue(h - r.range(95, 135));
      return { brand: oklch(loudL(h) + 0.04, 0.2, h), second: oklch(Math.min(0.86, loudL(a) + 0.12), 0.16, a), accent: oklch(Math.min(0.9, loudL(b) + 0.14), 0.16, b), paper: paperOf(h, r, 0.014), ink: oklch(0.22, 0.05, b) };
    },
    grounds: [['brand', 'ink'], ['paper', 'brand'], ['ink', 'accent'], ['second', 'ink'], ['accent', 'ink']],
    ratio: { brand: 34, second: 18, accent: 18, ink: 16, paper: 14 },
  },
  {
    id: 'heritage-metal', says: 'a deep, old colour with a tan that behaves like brass',
    build: (h, r) => ({ brand: oklch(r.range(0.29, 0.34), 0.095, h), second: oklch(0.73, 0.085, r.range(72, 86)), accent: oklch(0.62, 0.15, h + r.range(-20, 20) + (hueGap(h, 30) < 40 ? 0 : 180)), paper: oklch(0.955, 0.022, 85), ink: oklch(0.19, 0.04, h) }),
    grounds: [['brand', 'second'], ['paper', 'brand'], ['ink', 'second'], ['second', 'brand'], ['accent', 'paper']],
    ratio: { brand: 45, paper: 28, second: 12, ink: 11, accent: 4 },
    hues: [12, 22, 155, 170, 255, 265, 345],
  },
  {
    id: 'pastel-ink', says: 'quiet pastels and one serious ink',
    build: (h, r) => ({ brand: oklch(r.range(0.87, 0.91), 0.07, h), second: oklch(0.89, 0.065, h + r.range(70, 130)), accent: oklch(0.63, 0.17, h + r.range(170, 215)), paper: paperOf(h, r, 0.014), ink: oklch(0.24, 0.055, h + r.range(170, 200)) }),
    grounds: [['brand', 'ink'], ['paper', 'accent'], ['ink', 'brand'], ['second', 'ink'], ['accent', 'ink']],
    ratio: { brand: 44, paper: 22, second: 18, ink: 12, accent: 4 },
  },
  {
    id: 'twin-couples', says: 'colours that only ever travel in pairs: a light one and its own deep twin',
    build: (h, r) => {
      const b = wrapHue(h + r.pick([75, 110, 150, -90]));
      return { brand: oklch(0.86, hueGap(h, 115) < 40 ? 0.2 : 0.11, h), second: oklch(0.84, 0.105, b), accent: oklch(0.36, 0.12, b), paper: paperOf(h, r, 0.012), ink: oklch(0.29, 0.085, h) };
    },
    grounds: [['brand', 'ink'], ['paper', 'ink'], ['ink', 'brand'], ['second', 'accent'], ['accent', 'second']],
    ratio: { brand: 40, ink: 20, second: 16, paper: 14, accent: 10 },
  },
  {
    id: 'neutral-signal', says: 'stone and charcoal, with a single signal colour used like a switch',
    build: (h, r) => ({ brand: oklch(0.26, 0.018, h), second: oklch(0.8, 0.018, h), accent: oklch(loudL(h), 0.22, h), paper: oklch(r.range(0.92, 0.945), 0.012, h), ink: oklch(0.18, 0.016, h) }),
    grounds: [['paper', 'accent'], ['second', 'ink'], ['ink', 'accent'], ['accent', 'ink'], ['brand', 'paper']],
    ratio: { paper: 52, second: 18, ink: 15, brand: 10, accent: 5 },
  },
  {
    id: 'electric-mono', says: 'black, white and one colour at full voltage',
    build: (h) => ({ brand: oklch(loudL(h), 0.25, h), second: oklch(0.9, 0.01, h), accent: oklch(Math.min(0.93, loudL(h) + 0.2), 0.09, h), paper: oklch(0.975, 0.006, h), ink: oklch(0.17, 0.016, h) }),
    grounds: [['brand', 'ink'], ['paper', 'brand'], ['ink', 'brand'], ['second', 'ink'], ['accent', 'ink']],
    ratio: { brand: 45, ink: 25, paper: 20, second: 7, accent: 3 },
  },
  {
    id: 'primary-charcoal', says: 'poster primaries grounded by charcoal',
    build: (h, r) => {
      const set = r.pick([[28, 262, 90], [262, 32, 88], [90, 255, 25], [150, 32, 90]]);
      return { brand: oklch(loudL(set[0]) - 0.02, 0.2, set[0]), second: oklch(loudL(set[1]) - 0.04, 0.17, set[1]), accent: oklch(loudL(set[2]), 0.17, set[2]), paper: oklch(0.955, 0.014, 88), ink: oklch(0.23, 0.02, h) };
    },
    grounds: [['brand', 'ink'], ['paper', 'brand'], ['ink', 'accent'], ['accent', 'ink'], ['second', 'paper']],
    ratio: { brand: 32, paper: 26, ink: 18, accent: 14, second: 10 },
  },
  {
    id: 'earth-sky', says: 'dark earth set against one pastel nobody expects',
    build: (h, r) => {
      const earth = r.range(28, 58);
      const sky = hueGap(h, earth) > 110 ? h : wrapHue(earth + r.pick([170, 200, 230, 255]));
      return { brand: oklch(r.range(0.27, 0.32), 0.062, earth), second: oklch(r.range(0.82, 0.87), 0.08, sky), accent: oklch(0.66, 0.16, earth + 8), paper: oklch(0.955, 0.02, 75), ink: oklch(0.2, 0.04, earth) };
    },
    grounds: [['second', 'brand'], ['paper', 'brand'], ['brand', 'second'], ['accent', 'ink'], ['ink', 'second']],
    ratio: { second: 38, brand: 28, paper: 22, accent: 7, ink: 5 },
  },
  {
    id: 'two-greens', says: 'a deep leaf and a fresh one, a step apart in hue',
    build: (h, r) => {
      const base = hueGap(h, 145) < 60 ? h : r.pick([150, 162, 140, 175]);
      return { brand: oklch(r.range(0.31, 0.36), 0.08, base), second: oklch(0.86, 0.17, base - r.range(22, 38)), accent: oklch(0.78, 0.12, r.pick([45, 355, 250])), paper: oklch(0.96, 0.024, 105), ink: oklch(0.21, 0.045, base) };
    },
    grounds: [['second', 'brand'], ['paper', 'brand'], ['brand', 'second'], ['accent', 'ink'], ['ink', 'second']],
    ratio: { second: 36, brand: 28, paper: 22, accent: 8, ink: 6 },
  },
  {
    id: 'gradient-pair', says: 'two neighbouring hues that melt into each other',
    build: (h, r) => {
      const d = r.range(55, 88) * (r.chance(0.5) ? 1 : -1);
      return { brand: oklch(0.68, 0.17, h), second: oklch(0.79, 0.14, h + d), accent: oklch(0.89, 0.09, h + d * 1.4), paper: paperOf(h + d, r, 0.014), ink: oklch(0.22, 0.075, h - d * 0.3) };
    },
    grounds: [['brand', 'accent'], ['paper', 'brand'], ['ink', 'second'], ['accent', 'ink'], ['second', 'ink']],
    ratio: { brand: 34, second: 24, accent: 16, paper: 14, ink: 12 },
  },
  {
    id: 'spectrum', says: 'a shelf of equal brights, one at a time',
    build: (h, r) => {
      const s = r.pick([72, -72, 95]);
      return { brand: oklch(0.75, 0.15, h), second: oklch(0.75, 0.15, h + s), accent: oklch(0.8, 0.15, h + s * 2), paper: paperOf(h, r), ink: oklch(0.24, 0.055, h - s) };
    },
    grounds: [['brand', 'ink'], ['paper', 'ink'], ['ink', 'accent'], ['second', 'ink'], ['accent', 'ink']],
    ratio: { brand: 30, second: 20, accent: 20, paper: 18, ink: 12 },
  },
  {
    id: 'night-scale', says: 'one hue from midnight to the first light',
    build: (h, r) => ({ brand: oklch(0.36, 0.15, h), second: oklch(0.6, 0.18, h + 12), accent: oklch(0.9, 0.085, h + r.range(90, 190)), paper: paperOf(h, r, 0.014), ink: oklch(0.17, 0.065, h - 6) }),
    grounds: [['ink', 'accent'], ['paper', 'brand'], ['brand', 'accent'], ['second', 'ink'], ['accent', 'ink']],
    ratio: { ink: 40, brand: 25, second: 14, paper: 13, accent: 8 },
    hues: [265, 285, 300, 250, 200, 325, 170],
  },
  {
    id: 'paper-ink', says: 'cream paper, a coloured ink, and one spot colour for the stamp',
    build: (h, r) => ({ brand: oklch(r.range(0.33, 0.4), 0.1, h), second: oklch(0.885, 0.04, r.range(80, 92)), accent: oklch(0.65, 0.19, r.pick([32, 25, 45, 350, 85])), paper: oklch(0.96, 0.024, 88), ink: oklch(0.23, 0.05, h) }),
    grounds: [['paper', 'brand'], ['second', 'brand'], ['brand', 'second'], ['accent', 'paper'], ['ink', 'second']],
    ratio: { paper: 56, brand: 18, second: 14, ink: 7, accent: 5 },
  },
];

/* ── Names ─────────────────────────────────────────────────────────── */

const HUE_NAMES: Array<[number, [string, string, string, string]]> = [
  // up to hue, [deep, mid, bright, pale]
  [12, ['Damson', 'Rosewood', 'Rhubarb', 'Blush']],
  [35, ['Oxblood', 'Brick', 'Poppy', 'Shell']],
  [58, ['Bark', 'Terracotta', 'Persimmon', 'Apricot']],
  [78, ['Walnut', 'Ochre', 'Marigold', 'Oat']],
  [102, ['Umber', 'Brass', 'Sunflower', 'Butter']],
  [126, ['Olive', 'Moss', 'Citron', 'Pear']],
  [150, ['Pine', 'Fern', 'New leaf', 'Pistachio']],
  [175, ['Deep fir', 'Jade', 'Mint', 'Sea glass']],
  [205, ['Harbour', 'Teal', 'Lagoon', 'Mist']],
  [235, ['Deep water', 'Lake', 'Clear sky', 'Morning']],
  [262, ['Navy', 'Cobalt', 'Cornflower', 'Powder']],
  [288, ['Midnight', 'Ultramarine', 'Iris', 'Haze']],
  [315, ['Aubergine', 'Violet', 'Orchid', 'Lilac']],
  [340, ['Blackcurrant', 'Plum', 'Fuchsia', 'Petal']],
  [361, ['Damson', 'Raspberry', 'Peony', 'Blush']],
];
export function colourName(hex: string, role?: Role): string {
  const { l, c, h } = lch(hex);
  if (role === 'paper' || (l > 0.9 && c < 0.035)) return c < 0.009 ? 'Chalk' : hueGap(h, 85) < 40 ? 'Cream' : hueGap(h, 150) < 40 ? 'Rice paper' : hueGap(h, 250) < 60 ? 'Porcelain' : 'Bone';
  if (c < 0.022) return l < 0.22 ? 'Carbon' : l < 0.35 ? 'Charcoal' : l < 0.7 ? 'Slate' : 'Stone';
  const row = HUE_NAMES.find(([max]) => h < max) ?? HUE_NAMES[0];
  return row[1][l < 0.38 ? 0 : l < 0.6 ? 1 : l < 0.84 || c > 0.14 ? 2 : 3];
}

/* ── Couples ───────────────────────────────────────────────────────── */

function couple(id: string, bg: string, want: string, five: Five): Couple {
  const ranked = [five.ink, five.paper, '#ffffff'].sort((a, b) => contrast(b, bg) - contrast(a, bg));
  // A mid-tone can defeat all three; a deeper ink of the same hue always clears it.
  const deep = oklch(0.13, 0.03, lch(five.ink).h);
  const fg = [five.ink, five.paper].find((c) => contrast(c, bg) >= 4.5) ?? [...ranked, deep].sort((a, b) => contrast(b, bg) - contrast(a, bg))[0];
  let hi = want;
  if (contrast(hi, bg) < 1.6) {
    const options = [five.accent, five.second, five.brand, five.paper, five.ink].filter((c) => c !== bg && contrast(c, bg) >= 1.6);
    hi = options.sort((a, b) => lch(b).c - lch(a).c)[0] ?? fg;
  }
  // Quiet: the ground leaning a little towards its own graphic colour.
  let lo = mix(bg, hi, 0.16);
  for (let k = 0.2; contrast(lo, bg) < 1.14 && k < 0.6; k += 0.05) lo = mix(bg, hi, k);
  for (let k = 0.14; contrast(lo, bg) > 1.6 && k > 0.02; k -= 0.02) lo = mix(bg, hi, k);
  return { id, bg, fg, hi, lo };
}

/** Assembles the couples for any five colours — also used when an owner edits one. */
export function assemble(structure: Pick<Structure, 'id' | 'grounds' | 'ratio'>, five: Five): WorldPalette {
  const names = Object.fromEntries((Object.keys(five) as Role[]).map((k) => [k, colourName(five[k], k)])) as WorldPalette['names'];
  // Two roles that land on one name read as a mistake on the palette sheet.
  const seen = new Set<string>();
  for (const k of ['brand', 'accent', 'second', 'ink', 'paper'] as Role[]) {
    if (seen.has(names[k])) names[k] = `${lch(five[k]).l < 0.45 ? 'Deep' : 'Light'} ${names[k].toLowerCase()}`;
    seen.add(names[k]);
  }
  return { structure: structure.id, ...five, names, ratio: structure.ratio, couples: structure.grounds.map(([bg, hi]) => couple(bg, five[bg], five[hi], five)) };
}

export const structureById = (id: string): Structure => STRUCTURES.find((s) => s.id === id) ?? STRUCTURES[0];

/* ── Choosing the hue ──────────────────────────────────────────────── */

/** Where a concept naturally lives, in OKLCH hue degrees. Several, so a break is possible. */
const CONCEPT_HUES: Record<string, number[]> = {
  growth: [140, 120, 60], nature: [145, 125, 70], freshness: [130, 190, 100], energy: [45, 95, 25], light: [92, 70, 285], warmth: [45, 30, 75],
  calm: [215, 165, 300], care: [20, 345, 175], night: [285, 300, 255], time: [60, 270, 20], patience: [55, 160, 285], joy: [95, 350, 50],
  play: [350, 95, 285], indulgence: [10, 40, 330], heritage: [20, 160, 260], craft: [50, 75, 150], trust: [255, 165, 30], protection: [165, 265, 50],
  speed: [30, 115, 255], journey: [235, 50, 170], discovery: [285, 195, 80], knowledge: [265, 85, 160], community: [50, 340, 175], home: [40, 85, 155],
  beauty: [355, 320, 60], exchange: [145, 295, 45], future: [290, 120, 200], rebellion: [25, 335, 110], strength: [28, 265, 85], flow: [210, 180, 320],
  openness: [195, 80, 340], signal: [115, 25, 255], voice: [340, 45, 275], rhythm: [330, 265, 50], clarity: [225, 100, 180], focus: [30, 285, 160],
};

export interface HueRequest {
  /** What it stands for, the idea's own concept first. */
  concepts: string[];
  cliche: number[];
  push: Push;
  /** Hues other worlds on the wall already took. */
  taken: number[];
  r: Rng;
}
/** The hue that says the idea while standing clear of the category and of its siblings. */
export function chooseHue({ concepts, cliche, push, taken, r }: HueRequest): number {
  // Meaning first, then (for an owner who wants to feel familiar) the trade's own colours, then anywhere.
  const own = concepts.slice(0, 4).flatMap((c, rank) => (CONCEPT_HUES[c] ?? []).map((h, i) => ({ h, w: 1.5 - rank * 0.22 - i * 0.14 })));
  const home = push === 0 ? cliche.map((h) => ({ h, w: 1.5 })) : [];
  const pool = [...own, ...home, ...Array.from({ length: 24 }, (_, i) => ({ h: i * 15, w: 0 }))];
  const need = [0, 45, 80][push];
  return pool
    .map(({ h, w }) => {
      const away = cliche.length ? Math.min(...cliche.map((c) => hueGap(c, h))) : 180;
      const sibling = taken.length ? Math.min(...taken.map((c) => hueGap(c, h))) : 180;
      const score = w + (away >= need ? 0.5 : -1.2 * (1 - away / (need || 1))) + Math.min(1, sibling / 45) * [0.7, 1, 1.2][push] + r() * 0.45;
      return { h: wrapHue(h + r.range(-6, 6)), score };
    })
    .sort((a, b) => b.score - a.score)[0].h;
}

/** Turns the volume down: less chroma, and brights drawn towards the tone of a painted wall. */
function hush(hex: string, v: number): string {
  const { l, c, h } = lch(hex);
  if (v >= 1 || c < 0.05) return hex;
  const bright = l > 0.5 && c > 0.12;
  // A pastel is already quiet; hushing it again leaves a grey.
  const k = bright ? v : (2 + v) / 3;
  return oklch(bright ? l + (0.74 - l) * (1 - v) * 0.5 : l, c * k, h);
}

/** `voltage` 1 is the structure at full colour; a calm brand wears the same idea at half of it. */
export function buildWorldPalette(structure: string, hue: number, r: Rng, voltage = 1): WorldPalette {
  const s = structureById(structure);
  const h = s.hues ? s.hues.reduce((a, b) => (hueGap(b, hue) < hueGap(a, hue) ? b : a)) : hue;
  const five = s.build(h, r);
  for (const k of ['brand', 'second', 'accent'] as const) five[k] = hush(five[k], k === 'accent' ? (1 + voltage) / 2 : voltage);
  return assemble(s, five);
}

/** The colour people will remember: the loudest of those that cover real area. */
export function leadRole(p: WorldPalette): 'brand' | 'second' | 'accent' {
  return (['brand', 'second', 'accent'] as const).map((k) => ({ k, s: (lch(p[k]).c + 0.02) * Math.sqrt(p.ratio[k]) })).sort((a, b) => b.s - a.s)[0].k;
}

/** The hue people will remember: the loudest of the colours that cover real area. */
export const leadHue = (p: WorldPalette): number => lch(p[leadRole(p)]).h;
