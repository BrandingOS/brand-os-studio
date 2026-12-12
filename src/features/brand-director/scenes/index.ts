/**
 * Scenes: one World in, a case study out.
 *
 * `SCENE_IDS` is the full set in presentation order. `allScenes` shows every
 * flat scene and the handful of in-the-world scenes that suit the sector: a
 * law firm gets a brass sign and stationery, not a coffee cup. `sceneMeta`
 * gives the same list without drawing, so a page can lay itself out first and
 * draw each scene as it scrolls into view.
 *
 * Each scene is a complete SVG: outlines only, palette colours only (plus
 * neutral shading on objects), ids unique per page.
 */
import { svgDoc } from '../core/svg';
import type { Scene, World } from '../core/types';
import { colourBoard, construction, hero, lockups, pattern, poster, socialSet, typeBoard, type Drawn } from './flat';
import { WORLD_SCENES, worldPlan } from './inworld';

export type SceneGroup = 'hero' | 'system' | 'poster' | 'world';
export interface SceneMeta { id: string; title: string; note: string; w: number; h: number; group: SceneGroup }

interface Def { title: string; note: string; w: number; h: number; group: SceneGroup; draw: (world: World) => Drawn }

const DEFS: Record<string, Def> = {
  hero: { title: 'Cover', note: 'The whole idea in one picture.', w: 1600, h: 900, group: 'hero', draw: hero },
  construction: { title: 'How the mark is built', note: 'The grid, circles and clear space behind the symbol.', w: 1600, h: 1000, group: 'system', draw: construction },
  lockups: { title: 'Logo versions', note: 'Wide, stacked, symbol alone and one colour.', w: 1600, h: 1000, group: 'system', draw: lockups },
  colour: { title: 'Colour', note: 'How much of each colour, and which go together.', w: 1600, h: 1000, group: 'system', draw: colourBoard },
  type: { title: 'Type', note: 'The three voices: headlines, reading text and labels.', w: 1600, h: 1000, group: 'system', draw: typeBoard },
  'poster-a': { title: 'Poster one', note: 'The graphic device doing the talking.', w: 1000, h: 1500, group: 'poster', draw: (w) => poster(w, 0) },
  billboard: { title: 'Billboard', note: 'Seven words or fewer, read from across the street.', ...WORLD_SCENES.billboard },
  'poster-b': { title: 'Poster two', note: 'Same system, a second layout.', w: 1000, h: 1500, group: 'poster', draw: (w) => poster(w, 1) },
  cards: { title: 'Business cards', note: 'Pattern on one side, details on the other.', ...WORLD_SCENES.cards },
  pattern: { title: 'Pattern', note: 'One piece of the mark, repeated in three colourways.', w: 1600, h: 1000, group: 'system', draw: pattern },
  app: { title: 'On a phone', note: 'The brand at thumb size.', ...WORLD_SCENES.app },
  'social-set': { title: 'Social posts', note: 'Six posts that belong together.', w: 1500, h: 1020, group: 'poster', draw: socialSet },
  pack: { title: 'Packaging', note: 'The thing a customer takes home.', ...WORLD_SCENES.pack },
  'poster-c': { title: 'Poster three', note: 'A third layout, still one family.', w: 1000, h: 1500, group: 'poster', draw: (w) => poster(w, 2) },
  signage: { title: 'Sign', note: 'How people find the door.', ...WORLD_SCENES.signage },
  bag: { title: 'Bag', note: 'Carried down the street.', ...WORLD_SCENES.bag },
  stationery: { title: 'Stationery', note: 'Letter, envelope and card: the quiet version.', ...WORLD_SCENES.stationery },
  badge: { title: 'To wear', note: 'Small things people keep.', ...WORLD_SCENES.badge },
  web: { title: 'Website', note: 'The first screen of the site.', ...WORLD_SCENES.web },
};

/** Every scene id, in presentation order. */
export const SCENE_IDS: string[] = Object.keys(DEFS);

export function drawScene(world: World, id: string): Scene {
  const def = DEFS[id];
  if (!def) throw new Error(`Unknown scene: ${id}`);
  const d = def.draw(world);
  return { id, title: def.title, note: def.note, w: d.w, h: d.h, svg: svgDoc(d.w, d.h, d.body, d.defs) };
}

/** The ids `allScenes` draws: every flat scene plus the in-the-world scenes that suit this sector. */
function idsFor(world: World): string[] {
  const keep = new Set(worldPlan(world));
  return SCENE_IDS.filter((id) => DEFS[id].group !== 'world' || keep.has(id));
}

/** The same list and order as `allScenes`, without drawing anything. */
export function sceneMeta(world: World): SceneMeta[] {
  return idsFor(world).map((id) => { const d = DEFS[id]; return { id, title: d.title, note: d.note, w: d.w, h: d.h, group: d.group }; });
}

/** The three scenes a card shows: the cover, the device poster and the most telling object. */
export function heroIds(world: World): string[] {
  return ['hero', 'poster-a', worldPlan(world)[0]];
}
export const heroScenes = (world: World): Scene[] => heroIds(world).map((id) => drawScene(world, id));
export const allScenes = (world: World): Scene[] => idsFor(world).map((id) => drawScene(world, id));

export { drawDevice, DEVICE_KINDS } from './device';
