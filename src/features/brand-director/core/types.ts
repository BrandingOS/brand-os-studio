/**
 * Brand Director — the model.
 *
 *   Brief   what the owner said, read into facts with evidence
 *   Idea    one transformable noun, and what it does at every level
 *   World   the idea carried out: mark, colour, type, device, voice
 *
 * Scenes and exports read a `World` and nothing else.
 */

export type Script = 'latin' | 'arabic';
/** How far from the category the owner is willing to go. */
export type Push = 0 | 1 | 2;

/* ── Brief ─────────────────────────────────────────────────────────── */

/** A concept the brand can stand on: 'growth', 'care', 'speed'… (`brain/concepts.ts`). */
export type ConceptId = string;
/** A trade, finer than the product's INDUSTRY vocabulary: 'coffee', 'dental'… (`brain/sectors.ts`). */
export type SectorId = string;
/** A drawable subject: 'bean', 'bridge', 'moon'… (`marks/symbols.ts`). */
export type SymbolId = string;

export interface Truth {
  concept: ConceptId;
  /** 0–1. */
  weight: number;
  /** The owner's own word that says so; absent when the sector implies it. */
  evidence?: string;
  from: 'words' | 'name' | 'sector';
}

/** Each −1…1. */
export interface Feel {
  /** quiet ↔ loud */
  energy: number;
  /** playful ↔ serious */
  gravity: number;
  /** organic ↔ engineered */
  order: number;
  /** heritage ↔ future */
  era: number;
  /** everyday ↔ precious */
  rank: number;
}

export interface NameTraits {
  words: string[];
  /** Uppercase initial(s); one per word, at most two. */
  initials: string;
  letters: number;
  /** A letter that appears twice side by side: 'oo', 'll'. */
  double?: string;
  /** Holds a round letter (o, O, 0) that a symbol could replace. */
  hasRound: boolean;
  /** Holds an i or j, whose dot can become the idea. */
  hasDot: boolean;
  /** A subject the name literally names: "Moonwell" → 'moon'. */
  symbols: SymbolId[];
}

export interface Brief {
  name: string;
  about: string;
  script: Script;
  push: Push;
  sector: SectorId;
  /** Product vocabulary ids, so Setup reads them back as-is. */
  industry?: string;
  audience?: string;
  positioning?: string;
  personality: string[];
  truths: Truth[];
  feel: Feel;
  nameTraits: NameTraits;
}

/* ── Idea ──────────────────────────────────────────────────────────── */

export type IdeaSource = 'name' | 'truth' | 'trade' | 'letter' | 'fusion' | 'character' | 'abstract';

export interface Idea {
  id: string;
  source: IdeaSource;
  /** "The long pour" — what a studio would call it on the wall. */
  title: string;
  /** One sentence: business truth → form. */
  line: string;
  concept: ConceptId;
  symbol?: SymbolId;
  /** A fusion's other half. Both must be in the mark. */
  partner?: SymbolId;
  /** An idea with no picture: what its geometry stands for. The line is finished once the mark exists. */
  about?: string;
  /** What the idea does at each level; every one must be non-empty. */
  levels: { mark: string; device: string; layout: string; look: string; voice: string };
}

/* ── Mark ──────────────────────────────────────────────────────────── */

export type MarkFamily =
  | 'initial' | 'monogram' | 'hybrid' | 'cut' | 'grid' | 'stripe' | 'radial' | 'knot' | 'overlap'
  | 'loop' | 'echo' | 'tiles' | 'picture' | 'face' | 'seal' | 'blob' | 'fold';

export interface MarkPart {
  d: string;
  role: 'main' | 'second' | 'accent';
}

export interface Mark {
  id: string;
  family: MarkFamily;
  /** ONE compound path in a 0 0 100 100 box, even-odd safe, the long side filling 100. */
  d: string;
  /** The same drawing split for colour. `main` alone must still read. Optional. */
  parts?: MarkPart[];
  /** A simplified cut for 16–24px when `d` has gaps under 8. */
  small?: string;
  /** "An S that is also the bend of a river." */
  idea: string;
  /** Releasable geometry: one unit of the mark, 0 0 100 100, for patterns and devices. */
  unit: string;
  /** The mark's signature angle in degrees, 0 when it has none. */
  angle: number;
  /** Corner radius ÷ mark size. 0 sharp … 0.5 round. */
  round: number;
  /** Dominant stroke ÷ mark size. */
  weight: number;
  letter?: string;
  symbol?: SymbolId;
  /** The second subject, when one drawing holds two. */
  partner?: SymbolId;
  width: number;
  height: number;
}

export type WordTreatment = 'plain' | 'dot' | 'slice' | 'stencil' | 'counter' | 'shear' | 'swap' | 'join' | 'soft';

export interface Wordmark {
  /** Outlines; baseline at y = 0, left edge x = 0, cap height = 100 units (y goes negative upwards). */
  d: string;
  /** The altered piece alone, when it can take the accent colour. */
  accent?: string;
  width: number;
  /** Extents around the baseline: ascent above, descent below (both positive). */
  ascent: number;
  descent: number;
  xHeight: number;
  treatment: WordTreatment;
  text: string;
}

/* ── Colour ────────────────────────────────────────────────────────── */

/** A ground with colours guaranteed to work on it. */
export interface Couple {
  id: string;
  bg: string;
  /** Text and logo: ≥ 4.5:1 on `bg`. */
  fg: string;
  /** Graphic colour: clearly visible on `bg` (≥ 1.6:1), not for small text. */
  hi: string;
  /** Quiet graphic colour on `bg` (about 1.15–1.6:1), for supergraphics behind type. */
  lo: string;
}

export interface WorldPalette {
  structure: string;
  brand: string;
  second: string;
  accent: string;
  /** Tinted near-white and tinted near-black. */
  paper: string;
  ink: string;
  names: Record<'brand' | 'second' | 'accent' | 'paper' | 'ink', string>;
  /** Share of a layout, %. */
  ratio: Record<'brand' | 'second' | 'accent' | 'paper' | 'ink', number>;
  /** At least four; [0] is the signature ground, [1] the quiet one, [2] the dark one. */
  couples: Couple[];
}

/* ── Type ──────────────────────────────────────────────────────────── */

export interface FaceUse {
  family: string;
  weight: number;
  case: 'as-is' | 'upper' | 'lower';
  /** em */
  tracking: number;
  leading: number;
}
export interface TypeSystem {
  structure: string;
  display: FaceUse;
  text: FaceUse;
  label: FaceUse;
}

/* ── Device ────────────────────────────────────────────────────────── */

export type DeviceKind =
  | 'crop' | 'window' | 'portal' | 'ripple' | 'rays' | 'stripes' | 'mosaic' | 'frame' | 'facet'
  | 'bars' | 'lines' | 'halftone' | 'stickers' | 'orbit' | 'gradient' | 'march' | 'terrain' | 'scatter';

export interface Device {
  kind: DeviceKind;
  /** Degrees; the one angle the whole identity uses. */
  angle: number;
  count: number;
  /** 0–1: how much of a layout it takes. */
  scale: number;
  /** Plain words: how it comes out of the mark. */
  rule: string;
}

/* ── Voice ─────────────────────────────────────────────────────────── */

export interface Voice {
  /** TONE vocabulary id. */
  tone: string;
  tagline: string;
  /** At most 7 words each; 6–10 of them. [0] is the hero line. */
  headlines: string[];
  /** One supporting sentence, ≤ 16 words. */
  support: string;
  /** 2–4 words: buttons and labels. */
  calls: string[];
  /** Short factual label copy: "Est. 2026", "No. 01", product words. */
  labels: string[];
  principles: Array<{ title: string; detail: string }>;
  doList: string[];
  dontList: string[];
}

/* ── World ─────────────────────────────────────────────────────────── */

export interface World {
  id: string;
  seed: string;
  brief: Brief;
  idea: Idea;
  school: string;
  mark: Mark;
  wordmark: Wordmark;
  palette: WorldPalette;
  type: TypeSystem;
  device: Device;
  voice: Voice;
  /** Why this, for this brand: every line names something the owner said. */
  why: string[];
  /** Critic notes that did not fail the world. */
  notes: string[];
}

export interface Scene {
  id: string;
  title: string;
  /** What it proves, one short line. */
  note: string;
  w: number;
  h: number;
  /** Complete, self-contained `<svg>` — outlines only, no live text, no external refs. */
  svg: string;
}
