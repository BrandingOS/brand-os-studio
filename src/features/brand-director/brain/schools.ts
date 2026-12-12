/**
 * Art-direction schools.
 *
 * A school is a coherent set of habits — colour, type, drawing, layout, voice —
 * that a studio would recognise as one hand. Picking the pieces independently
 * is what makes generated brands look generated: every part is fine and no part
 * has met the others. So a world picks a SCHOOL, and the school decides what
 * its parts are allowed to be.
 *
 * `expectedIn` is as important as `feel`: the cheapest way out of the category
 * template is to prefer a school the category does not expect, as long as the
 * tone still holds (docs/brand-brain/research-systems.md §8).
 */
import type { DrawStyle } from '../core/contracts';
import type { DeviceKind, Feel, MarkFamily, SectorId, WordTreatment } from '../core/types';

export interface School {
  id: string;
  name: string;
  /** How we describe it to the owner. Plain words. */
  says: string;
  feel: Feel;
  palettes: string[];
  types: string[];
  devices: DeviceKind[];
  families: MarkFamily[];
  style: { mode: DrawStyle['mode'][]; stroke: [number, number]; soft: [number, number] };
  treatments: WordTreatment[];
  /** Where this is the obvious answer. */
  expectedIn: SectorId[];
  /** Where it would be wrong rather than surprising. */
  neverIn: SectorId[];
}

const F = (energy: number, gravity: number, order: number, era: number, rank: number): Feel => ({ energy, gravity, order, era, rank });

export const SCHOOLS: School[] = [
  {
    id: 'dark-precision', name: 'Dark Precision', says: 'near-black, exact and quietly confident, with one electric colour',
    feel: F(0.1, 0.6, 0.9, 0.8, 0.4),
    palettes: ['dark-acid', 'neutral-signal', 'night-scale'], types: ['grotesk-mono', 'wide-mono', 'neutral'],
    devices: ['lines', 'crop', 'mosaic', 'terrain', 'halftone'], families: ['initial', 'cut', 'grid', 'knot', 'echo', 'stripe', 'fold'],
    style: { mode: ['solid', 'solid', 'line'], stroke: [8, 11], soft: [0, 0.25] }, treatments: ['plain', 'shear', 'slice', 'plain'],
    expectedIn: ['software', 'ai', 'security', 'data', 'fintech', 'games'], neverIn: ['kids', 'kids-education', 'mental-health', 'flowers', 'nonprofit'],
  },
  {
    id: 'soft-editorial', name: 'Soft Editorial', says: 'paper, ink and a warm serif: considered, human, well read',
    feel: F(-0.6, 0.35, -0.2, -0.3, 0.45),
    palettes: ['paper-ink', 'pastel-ink', 'owned-hue'], types: ['soft-serif', 'mixed', 'soft-serif'],
    devices: ['frame', 'window', 'crop', 'terrain', 'march'], families: ['picture', 'hybrid', 'loop', 'cut', 'overlap', 'monogram'],
    style: { mode: ['solid', 'line'], stroke: [7, 9], soft: [0.3, 0.7] }, treatments: ['plain', 'dot', 'join', 'swap'],
    expectedIn: ['publishing', 'interiors', 'hotel', 'tea', 'museum'], neverIn: ['games'],
  },
  {
    id: 'chunky-pop', name: 'Chunky Pop', says: 'big, round and cheerful, with type you could bite into',
    feel: F(0.85, -0.85, -0.1, 0.3, -0.6),
    palettes: ['twin-couples', 'electric-mono', 'owned-hue', 'loud-trio'], types: ['chunky', 'chunky-serif', 'chunky'],
    devices: ['crop', 'stickers', 'march', 'scatter', 'mosaic'], families: ['face', 'blob', 'picture', 'initial', 'tiles', 'hybrid'],
    style: { mode: ['solid'], stroke: [9, 13], soft: [0.6, 1] }, treatments: ['swap', 'counter', 'dot', 'plain', 'soft'],
    expectedIn: ['kids', 'sweets', 'games', 'kids-education', 'pets'], neverIn: ['law'],
  },
  {
    id: 'poster-modernist', name: 'Poster Modernist', says: 'flat primaries, hard geometry and tall type, like a great exhibition poster',
    feel: F(0.7, 0.15, 0.6, -0.1, 0),
    palettes: ['primary-charcoal', 'loud-trio', 'electric-mono'], types: ['condensed', 'neutral', 'condensed'],
    devices: ['portal', 'facet', 'mosaic', 'window', 'stripes', 'bars'], families: ['tiles', 'initial', 'overlap', 'cut', 'radial', 'fold', 'echo'],
    style: { mode: ['solid'], stroke: [8, 12], soft: [0, 0.15] }, treatments: ['plain', 'slice', 'counter', 'stencil'],
    expectedIn: ['museum', 'architecture', 'design-studio', 'events'], neverIn: [],
  },
  {
    id: 'institutional-neon', name: 'Institutional Neon', says: 'a serious institution that just turned the lights on',
    feel: F(0.8, 0.3, 0.3, 0.6, 0),
    palettes: ['dark-acid', 'loud-trio', 'twin-couples'], types: ['condensed', 'heavy-grotesk', 'grotesk-mono'],
    devices: ['ripple', 'orbit', 'march', 'halftone', 'bars'], families: ['radial', 'echo', 'initial', 'grid', 'stripe', 'picture'],
    style: { mode: ['solid', 'line'], stroke: [8, 12], soft: [0, 0.4] }, treatments: ['plain', 'stencil', 'counter', 'slice'],
    expectedIn: ['events', 'music', 'sports', 'education'], neverIn: ['jewellery', 'fragrance', 'mental-health'],
  },
  {
    id: 'heritage-crest', name: 'New Heritage', says: 'the manners of an old house with the dust taken off',
    feel: F(-0.2, 0.7, 0.1, -0.9, 0.8),
    palettes: ['heritage-metal', 'paper-ink', 'earth-sky'], types: ['contrast-serif', 'slab', 'contrast-serif'],
    devices: ['march', 'frame', 'crop', 'stripes', 'orbit'], families: ['monogram', 'seal', 'picture', 'radial', 'hybrid'],
    style: { mode: ['solid', 'line'], stroke: [7, 9], soft: [0, 0.35] }, treatments: ['plain', 'join', 'plain', 'dot'],
    expectedIn: ['law', 'bank', 'jewellery', 'hotel', 'drinks', 'real-estate'], neverIn: ['ai', 'games'],
  },
  {
    id: 'illustrated-world', name: 'Illustrated World', says: 'a small world of flat shapes with its own weather',
    feel: F(0.35, -0.5, -0.5, 0, -0.2),
    palettes: ['two-greens', 'owned-hue', 'twin-couples', 'spectrum'], types: ['soft-grotesk', 'chunky-serif', 'condensed'],
    devices: ['terrain', 'scatter', 'portal', 'orbit', 'window'], families: ['picture', 'face', 'hybrid', 'cut', 'radial'],
    style: { mode: ['solid'], stroke: [7, 10], soft: [0.4, 0.8] }, treatments: ['plain', 'swap', 'dot', 'soft'],
    expectedIn: ['travel', 'farm', 'kids', 'nonprofit', 'pets'], neverIn: ['security', 'law'],
  },
  {
    id: 'dream-gradient', name: 'Afterglow', says: 'colour like the sky at one particular hour',
    feel: F(-0.2, 0, -0.1, 0.8, 0.4),
    palettes: ['gradient-pair', 'night-scale', 'gradient-pair'], types: ['neutral', 'mixed', 'soft-grotesk'],
    devices: ['gradient', 'window', 'portal', 'ripple'], families: ['overlap', 'echo', 'radial', 'loop', 'blob', 'cut'],
    style: { mode: ['solid', 'line'], stroke: [7, 10], soft: [0.5, 1] }, treatments: ['plain', 'dot', 'soft'],
    expectedIn: ['ai', 'mental-health', 'yoga', 'music', 'beauty'], neverIn: ['construction', 'law', 'accounting'],
  },
  {
    id: 'earth-collage', name: 'Earth & Sky', says: 'deep earth, one unexpected pastel, and a serif with a pulse',
    feel: F(-0.1, 0.4, -0.4, -0.2, 0.6),
    palettes: ['earth-sky', 'earth-sky', 'heritage-metal'], types: ['contrast-serif', 'soft-serif', 'chunky-serif'],
    devices: ['facet', 'halftone', 'window', 'terrain', 'crop'], families: ['hybrid', 'cut', 'picture', 'monogram', 'overlap'],
    style: { mode: ['solid'], stroke: [7, 10], soft: [0.15, 0.55] }, treatments: ['plain', 'swap', 'join'],
    expectedIn: ['interiors', 'fragrance', 'farm', 'architecture'], neverIn: ['kids', 'games'],
  },
  {
    id: 'structural-mono', name: 'Structural Mono', says: 'black, white, one colour, no decoration — the structure is the style',
    feel: F(0.2, 0.7, 0.9, 0.2, 0.2),
    palettes: ['electric-mono', 'neutral-signal'], types: ['neutral', 'heavy-grotesk', 'wide-mono'],
    devices: ['mosaic', 'bars', 'crop', 'stripes', 'lines'], families: ['initial', 'grid', 'stripe', 'cut', 'tiles', 'fold'],
    style: { mode: ['solid'], stroke: [8, 13], soft: [0, 0.05] }, treatments: ['plain', 'slice', 'stencil', 'shear'],
    expectedIn: ['architecture', 'photography', 'design-studio', 'fashion', 'manufacturing'], neverIn: ['kids', 'flowers', 'pets'],
  },
  {
    id: 'apothecary', name: 'Modern Apothecary', says: 'a label worth keeping: botanical, precise, a little old-world',
    feel: F(-0.5, 0.2, -0.1, -0.6, 0.6),
    palettes: ['pastel-ink', 'earth-sky', 'two-greens', 'paper-ink'], types: ['caps-serif', 'soft-serif', 'script-accent'],
    devices: ['orbit', 'frame', 'march', 'stickers', 'scatter'], families: ['seal', 'picture', 'radial', 'loop', 'hybrid'],
    style: { mode: ['line', 'solid'], stroke: [6, 8], soft: [0.3, 0.8] }, treatments: ['plain', 'dot', 'join'],
    expectedIn: ['pharmacy', 'beauty', 'tea', 'fragrance', 'drinks'], neverIn: ['software', 'games', 'construction'],
  },
  {
    id: 'stripe-heritage', name: 'House Stripes', says: 'a fixed set of stripes that signs everything, from the van to the ribbon',
    feel: F(0.35, 0.1, 0.6, -0.5, 0),
    palettes: ['mono-ramp', 'heritage-metal', 'primary-charcoal'], types: ['heavy-grotesk', 'slab', 'soft-grotesk'],
    devices: ['stripes', 'stripes', 'facet', 'bars'], families: ['stripe', 'initial', 'fold', 'seal', 'picture', 'radial'],
    style: { mode: ['solid'], stroke: [8, 12], soft: [0, 0.35] }, treatments: ['slice', 'plain', 'shear'],
    expectedIn: ['retail', 'sports', 'logistics', 'automotive'], neverIn: ['mental-health'],
  },
  {
    id: 'kinetic-civic', name: 'In Motion', says: 'simple parts that never sit still; built to be used by everyone',
    feel: F(0.45, 0, 0.45, 0.4, -0.4),
    palettes: ['two-greens', 'spectrum', 'twin-couples', 'mono-ramp'], types: ['heavy-grotesk', 'soft-grotesk', 'neutral'],
    devices: ['bars', 'portal', 'march', 'ripple', 'mosaic'], families: ['tiles', 'overlap', 'fold', 'knot', 'radial', 'grid', 'echo'],
    style: { mode: ['solid'], stroke: [8, 12], soft: [0.1, 0.6] }, treatments: ['plain', 'counter', 'soft', 'shear'],
    expectedIn: ['nonprofit', 'logistics', 'recruitment', 'travel'], neverIn: ['jewellery'],
  },
];

export const schoolById = (id: string): School => SCHOOLS.find((s) => s.id === id) ?? SCHOOLS[0];
