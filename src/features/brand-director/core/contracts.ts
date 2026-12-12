/**
 * The seams between the Director's departments. Each folder implements one and
 * imports the others only through these shapes, so a department can be rebuilt
 * without the rest noticing.
 */
import type { Shape } from './geo';
import type { Rng } from './rng';
import type {
  Brief, ConceptId, Couple, Device, FaceUse, Feel, Idea, Mark, MarkFamily, Push, Scene, SectorId, SymbolId, Voice, Wordmark, WordTreatment, World,
} from './types';

/* ── marks/ ────────────────────────────────────────────────────────── */

/** How a school wants its symbols drawn. One setting for every symbol in the library. */
export interface DrawStyle {
  /** Solid silhouettes with cuts, or a constant-width line. */
  mode: 'solid' | 'line';
  /** Line width, or the width of gaps and cuts in solid mode. 8–16 of 100. */
  stroke: number;
  /** 0 hard corners … 1 fully soft. */
  soft: number;
}
export interface SymbolDef {
  id: SymbolId;
  /** "a coffee bean" — reads after "It is". */
  label: string;
  concepts: ConceptId[];
  sectors: SectorId[];
  /** Initials whose skeleton this subject can become, when it can: A = peak. */
  letters?: string[];
  /** Centred in 0 0 100 100, long side ≥ 92. */
  draw(style: DrawStyle): Shape;
}
/** marks/symbols.ts exports `SYMBOLS: Record<SymbolId, SymbolDef>`. */

export interface MarkRequest {
  brief: Brief;
  idea: Idea;
  families: MarkFamily[];
  style: DrawStyle;
  /** The school's display face; its outlines may be cut into marks. */
  face: FaceUse;
  seed: string;
  count: number;
}
/** marks/index.ts exports `generateMarks(req): Mark[]` — critic-passed, best first, never throws, [] when nothing holds up. */
export type GenerateMarks = (req: MarkRequest) => Mark[];
export interface MarkReport { pass: boolean; score: number; problems: string[] }
/** marks/critic.ts exports `inspectMark(mark): MarkReport`. */
export type InspectMark = (mark: Mark) => MarkReport;
/** marks/wordmark.ts exports `drawWordmark`. `symbol` is a mark path for 'swap'/'dot'. Falls back to 'plain'. */
export type DrawWordmark = (name: string, face: FaceUse, treatment: WordTreatment, o: { rng: Rng; angle?: number; symbol?: string }) => Wordmark;

/* ── brain/ words ──────────────────────────────────────────────────── */

export interface SectorDef {
  id: SectorId;
  label: string;
  /** Product INDUSTRY vocabulary id. */
  industry: string;
  /** Lowercase words and phrases that identify it, English and Arabic. */
  words: string[];
  symbols: SymbolId[];
  /** Concepts this trade stands on by default, strongest first. */
  concepts: ConceptId[];
  /** What everyone in it does: hue families to avoid by default, and tired forms. */
  clicheHues: number[];
  clicheSymbols: SymbolId[];
  feel: Feel;
  /** Copy nouns/verbs, grammatical in the templates: {product} {products} {make} {place} {moment}. */
  copy: { product: string; products: string; verb: string; place: string; moment: string; labels: string[] };
}
export interface ConceptDef {
  id: ConceptId;
  label: string;
  words: string[];
  symbols: SymbolId[];
  families: MarkFamily[];
  /** How it moves on a layout: 'rise', 'ripple', 'repeat'… free text used in rationale. */
  motion: string;
  feel: Partial<Feel>;
}
/** brain/read.ts exports `readBrief(input): Brief`. */
export type ReadBrief = (input: { name: string; about: string; push: Push; overrides?: Partial<Pick<Brief, 'sector' | 'truths' | 'feel' | 'audience' | 'positioning' | 'personality'>> }) => Brief;
/** brain/voice.ts exports `writeVoice`. */
export type WriteVoice = (req: { brief: Brief; idea: Idea; school: string; seed: string; /** Concepts the palette contradicts, so the sign-off leaves them alone. */ mute?: string[] }) => Voice;
/** brain/ideas.ts exports `imagineIdeas` — many candidates, unranked by taste, each with all five levels filled. */
export type ImagineIdeas = (brief: Brief, seed: string) => Idea[];

/* ── scenes/ ───────────────────────────────────────────────────────── */

export interface DeviceRequest { world: World; w: number; h: number; couple: Couple; /** Which state of the device: crop, scale and count change, the idea does not. */ state: number; /** 0–1 */ intensity?: number }
/** scenes/device.ts exports `drawDevice(req): { svg: string; defs: string; clear?: {x,y,w,h} }` — `clear` is the area left calm for type. */
export interface DeviceArt { svg: string; defs: string; clear?: { x: number; y: number; w: number; h: number } }
export type DrawDevice = (req: DeviceRequest) => DeviceArt;
/** scenes/index.ts exports `SCENE_IDS`, `drawScene(world, id): Scene`, `heroScenes(world): Scene[]` (3 for a card) and `allScenes(world): Scene[]`. */
export type DrawScene = (world: World, id: string) => Scene;
export type { Device };
