/**
 * Type structures: a display voice, a text voice, a label voice.
 *
 * Structures rather than pairs, because what makes a setting feel designed is
 * the CONTRAST between the three jobs — a tall shout over a plain sentence over
 * a small machine-set label — and the tracking and leading each size needs.
 * Every family is self-hosted in public/brand-fonts and open-licensed, so the
 * customer can install exactly what they see.
 */
import type { Rng } from '../core/rng';
import type { FaceUse, TypeSystem } from '../core/types';

const D = (family: string, weight: number, c: FaceUse['case'] = 'as-is', tracking = -0.02, leading = 0.98): FaceUse => ({ family, weight, case: c, tracking, leading });
const T = (family: string, weight = 400): FaceUse => ({ family, weight, case: 'as-is', tracking: 0, leading: 1.42 });
const L = (family: string, weight: number, c: FaceUse['case'] = 'upper', tracking = 0.06): FaceUse => ({ family, weight, case: c, tracking, leading: 1.35 });

interface TypeStructure {
  id: string;
  says: string;
  sets: Array<Omit<TypeSystem, 'structure'>>;
}
const hanken = T('Hanken Grotesk'), figtree = T('Figtree'), dmsans = T('DM Sans'), instrument = T('Instrument Sans'), geist = T('Geist'), host = T('Host Grotesk'), jakarta = T('Plus Jakarta Sans');
const monoL = L('DM Mono', 400), jet = L('JetBrains Mono', 500), geistMono = L('Geist Mono', 500);

export const TYPE_STRUCTURES: TypeStructure[] = [
  { id: 'soft-serif', says: 'a warm serif that sounds like a person', sets: [
    { display: D('Fraunces', 600, 'as-is', -0.03, 0.98), text: hanken, label: L('Hanken Grotesk', 600, 'as-is', 0) },
    { display: D('Newsreader', 500, 'as-is', -0.03, 0.96), text: instrument, label: L('Instrument Sans', 600, 'as-is', 0) },
    { display: D('Young Serif', 400, 'as-is', -0.02, 1), text: figtree, label: L('Figtree', 600, 'as-is', 0) },
    { display: D('Instrument Serif', 400, 'as-is', -0.025, 0.94), text: geist, label: L('Geist', 600, 'as-is', 0) },
    { display: D('Gloock', 400, 'as-is', -0.015, 1), text: dmsans, label: L('DM Sans', 600, 'as-is', 0) },
  ] },
  { id: 'contrast-serif', says: 'a sharp serif with thick and thin, set large', sets: [
    { display: D('Playfair Display', 700, 'as-is', -0.025, 0.98), text: dmsans, label: L('DM Sans', 600) },
    { display: D('Bodoni Moda', 600, 'as-is', -0.02, 0.98), text: host, label: L('Host Grotesk', 600) },
    { display: D('DM Serif Display', 400, 'as-is', -0.02, 0.98), text: hanken, label: L('Hanken Grotesk', 600) },
    { display: D('Abril Fatface', 400, 'as-is', -0.015, 1), text: figtree, label: L('Figtree', 600) },
    { display: D('Cormorant Garamond', 600, 'as-is', -0.025, 0.92), text: instrument, label: L('Instrument Sans', 600) },
  ] },
  { id: 'caps-serif', says: 'spaced capitals, like a good label', sets: [
    { display: D('Cormorant Garamond', 600, 'upper', 0.03, 1.02), text: instrument, label: monoL },
    { display: D('Italiana', 400, 'upper', 0.04, 1.06), text: hanken, label: L('Hanken Grotesk', 600, 'upper', 0.1) },
    { display: D('Gloock', 400, 'upper', 0.01, 1.04), text: dmsans, label: monoL },
    { display: D('Bodoni Moda', 600, 'upper', 0.02, 1.04), text: host, label: L('Host Grotesk', 600, 'upper', 0.1) },
  ] },
  { id: 'condensed', says: 'tall, tight capitals that fill a wall', sets: [
    { display: D('Anton', 400, 'upper', -0.005, 0.98), text: hanken, label: L('Hanken Grotesk', 600) },
    { display: D('Big Shoulders Display', 800, 'upper', -0.01, 0.9), text: instrument, label: jet },
    { display: D('League Gothic', 400, 'upper', 0, 0.92), text: figtree, label: L('Figtree', 600) },
    { display: D('Barlow Condensed', 700, 'upper', -0.01, 0.9), text: geist, label: geistMono },
    { display: D('Sofia Sans Extra Condensed', 800, 'upper', -0.005, 0.88), text: dmsans, label: monoL },
  ] },
  { id: 'chunky', says: 'fat, friendly letters that do the smiling', sets: [
    { display: D('Bagel Fat One', 400, 'as-is', -0.02, 0.96), text: figtree, label: L('Figtree', 600, 'as-is', 0) },
    { display: D('Gabarito', 800, 'as-is', -0.03, 0.94), text: jakarta, label: L('Plus Jakarta Sans', 700, 'as-is', 0) },
    { display: D('Lilita One', 400, 'as-is', -0.01, 0.98), text: dmsans, label: L('DM Sans', 600, 'as-is', 0) },
    { display: D('Rubik', 800, 'as-is', -0.035, 0.96), text: figtree, label: L('Figtree', 600, 'as-is', 0) },
    { display: D('Fredoka', 600, 'lower', -0.025, 0.94), text: jakarta, label: L('Plus Jakarta Sans', 700, 'as-is', 0) },
    { display: D('Bowlby One', 400, 'as-is', -0.02, 1), text: hanken, label: L('Hanken Grotesk', 600, 'as-is', 0) },
    { display: D('Baloo 2', 700, 'as-is', -0.025, 0.9), text: dmsans, label: L('DM Sans', 600, 'as-is', 0) },
  ] },
  { id: 'chunky-serif', says: 'a round, generous serif with some appetite', sets: [
    { display: D('Caprasimo', 400, 'as-is', -0.02, 0.98), text: figtree, label: L('Figtree', 600, 'as-is', 0) },
    { display: D('Fraunces', 900, 'as-is', -0.035, 0.94), text: hanken, label: L('Hanken Grotesk', 600, 'as-is', 0) },
    { display: D('Calistoga', 400, 'as-is', -0.015, 0.98), text: dmsans, label: L('DM Sans', 600, 'as-is', 0) },
    { display: D('Shrikhand', 400, 'as-is', -0.01, 1), text: jakarta, label: L('Plus Jakarta Sans', 700, 'as-is', 0) },
  ] },
  { id: 'heavy-grotesk', says: 'a heavy, plain sans that gets to the point', sets: [
    { display: D('Bricolage Grotesque', 800, 'as-is', -0.035, 0.92), text: hanken, label: L('Hanken Grotesk', 600, 'as-is', 0) },
    { display: D('Hanken Grotesk', 800, 'as-is', -0.04, 0.94), text: hanken, label: monoL },
    { display: D('Figtree', 800, 'as-is', -0.04, 0.96), text: figtree, label: L('Figtree', 600, 'as-is', 0) },
    { display: D('Red Hat Display', 800, 'as-is', -0.035, 0.98), text: dmsans, label: L('DM Sans', 600, 'as-is', 0) },
    { display: D('Schibsted Grotesk', 700, 'as-is', -0.035, 0.98), text: T('Schibsted Grotesk'), label: geistMono },
  ] },
  { id: 'soft-grotesk', says: 'an open, easy sans with a little character', sets: [
    { display: D('Bricolage Grotesque', 600, 'as-is', -0.03, 0.96), text: instrument, label: L('Instrument Sans', 600, 'as-is', 0) },
    { display: D('Familjen Grotesk', 600, 'as-is', -0.03, 0.98), text: T('Outfit'), label: L('Outfit', 600, 'as-is', 0) },
    { display: D('Funnel Display', 700, 'as-is', -0.03, 1), text: figtree, label: L('Figtree', 600, 'as-is', 0) },
    { display: D('Nunito', 800, 'as-is', -0.025, 1), text: dmsans, label: L('DM Sans', 600, 'as-is', 0) },
    { display: D('Outfit', 600, 'as-is', -0.03, 0.98), text: T('Outfit'), label: monoL },
  ] },
  { id: 'neutral', says: 'one clear sans, where size does all the talking', sets: [
    { display: D('Instrument Sans', 600, 'as-is', -0.04, 0.98), text: instrument, label: L('Instrument Sans', 600, 'as-is', 0) },
    { display: D('Host Grotesk', 600, 'as-is', -0.045, 0.98), text: host, label: monoL },
    { display: D('Geist', 600, 'as-is', -0.045, 0.98), text: geist, label: geistMono },
    { display: D('DM Sans', 600, 'as-is', -0.045, 0.98), text: dmsans, label: L('DM Sans', 600, 'as-is', 0) },
    { display: D('Onest', 700, 'as-is', -0.035, 1), text: T('Onest'), label: L('Onest', 700, 'as-is', 0) },
  ] },
  { id: 'grotesk-mono', says: 'a clean sans with machine-set labels', sets: [
    { display: D('Geist', 600, 'as-is', -0.045, 0.98), text: geist, label: geistMono },
    { display: D('Familjen Grotesk', 600, 'as-is', -0.035, 0.96), text: hanken, label: jet },
    { display: D('Funnel Display', 700, 'as-is', -0.03, 1), text: host, label: monoL },
    { display: D('Hanken Grotesk', 600, 'as-is', -0.04, 0.96), text: hanken, label: L('Space Mono', 700) },
  ] },
  { id: 'wide-mono', says: 'wide letters that take up room on purpose', sets: [
    { display: D('Syne', 800, 'as-is', -0.03, 0.98), text: host, label: geistMono },
    { display: D('Unbounded', 700, 'as-is', -0.045, 1.04), text: figtree, label: jet },
    { display: D('Krona One', 400, 'as-is', -0.05, 1.08), text: geist, label: geistMono },
    { display: D('Dela Gothic One', 400, 'as-is', -0.03, 1.04), text: hanken, label: monoL },
    { display: D('Syncopate', 700, 'upper', -0.05, 1.1), text: instrument, label: jet },
  ] },
  { id: 'slab', says: 'a sturdy slab with its sleeves rolled up', sets: [
    { display: D('Zilla Slab', 700, 'as-is', -0.025, 0.96), text: hanken, label: monoL },
    { display: D('Besley', 700, 'as-is', -0.03, 1), text: instrument, label: L('Instrument Sans', 600) },
    { display: D('Alfa Slab One', 400, 'as-is', -0.015, 1.02), text: dmsans, label: L('DM Sans', 600) },
    { display: D('Rokkitt', 700, 'as-is', -0.02, 0.9), text: figtree, label: L('Figtree', 600) },
  ] },
  { id: 'mixed', says: 'a serif that answers a sans', sets: [
    { display: D('Instrument Serif', 400, 'as-is', -0.025, 0.96), text: T('Figtree', 400), label: L('Figtree', 600, 'as-is', 0) },
    { display: D('Newsreader', 500, 'as-is', -0.03, 0.96), text: T('Geist', 400), label: geistMono },
    { display: D('Young Serif', 400, 'as-is', -0.02, 1), text: T('Host Grotesk', 400), label: monoL },
  ] },
  { id: 'script-accent', says: 'a serif with a handwritten aside', sets: [
    { display: D('Cormorant Garamond', 600, 'as-is', -0.02, 0.94), text: hanken, label: D('Caveat', 600, 'as-is', 0, 1.1) },
    { display: D('Gloock', 400, 'as-is', -0.015, 1), text: figtree, label: D('Caveat', 600, 'as-is', 0, 1.1) },
    { display: D('Newsreader', 500, 'as-is', -0.03, 0.96), text: dmsans, label: D('Yellowtail', 400, 'as-is', 0, 1.1) },
  ] },
];

/** Arabic has its own display voices; structure → the face that plays the same part. */
const ARABIC_DISPLAY: Record<string, FaceUse[]> = {
  'soft-serif': [D('El Messiri', 700, 'as-is', 0, 1.3)], 'contrast-serif': [D('El Messiri', 700, 'as-is', 0, 1.3)], 'caps-serif': [D('El Messiri', 700, 'as-is', 0, 1.3)],
  'chunky-serif': [D('Lalezar', 400, 'as-is', 0, 1.2)], chunky: [D('Rubik', 800, 'as-is', 0, 1.25), D('Lalezar', 400, 'as-is', 0, 1.2)], condensed: [D('Lalezar', 400, 'as-is', 0, 1.2), D('Cairo', 800, 'as-is', 0, 1.3)],
  'wide-mono': [D('Alexandria', 700, 'as-is', 0, 1.35)], slab: [D('Cairo', 800, 'as-is', 0, 1.3)], 'script-accent': [D('El Messiri', 700, 'as-is', 0, 1.3)],
};
const ARABIC_DEFAULT = [D('Readex Pro', 700, 'as-is', 0, 1.35), D('Alexandria', 700, 'as-is', 0, 1.35), D('Tajawal', 800, 'as-is', 0, 1.3), D('Cairo', 800, 'as-is', 0, 1.3)];
const ARABIC_TEXT = [T('Readex Pro'), T('Tajawal'), T('Alexandria')];

export const typeStructureById = (id: string): TypeStructure => TYPE_STRUCTURES.find((t) => t.id === id) ?? TYPE_STRUCTURES[0];

export function chooseType(structure: string, r: Rng, o: { taken?: string[]; arabic?: boolean } = {}): TypeSystem {
  const s = typeStructureById(structure);
  if (o.arabic) {
    const all = [...(ARABIC_DISPLAY[structure] ?? []), ...r.shuffle(ARABIC_DEFAULT)];
    const display = all.find((f) => !o.taken?.includes(f.family)) ?? all[0];
    const text = ARABIC_TEXT.find((f) => f.family !== display.family) ?? ARABIC_TEXT[0];
    return { structure: s.id, display, text: { ...text, leading: 1.6 }, label: { ...text, leading: 1.5 } };
  }
  const order = r.shuffle(s.sets);
  const set = order.find((x) => !o.taken?.includes(x.display.family)) ?? order[0];
  return { structure: s.id, ...set };
}
export const facesOf = (t: TypeSystem): FaceUse[] => [t.display, t.text, { ...t.text, weight: 600 }, t.label];
