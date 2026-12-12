/** The last shelf: eggs and nests, games and tools, and the sea's edge. */
import { circle, ellipse, leaf, merge, poly, rect, sector, type Shape } from '../../core/geo';
import { hull, sym } from './kit';

export const EXTRAS = [
  sym('egg', 'an egg cracking open', { c: ['future', 'care', 'transformation', 'simplicity', 'patience', 'protection'], s: ['farm', 'grocery', 'kids', 'restaurant', 'bakery', 'kids-education'], l: ['O'] }, (k) => {
    const egg = hull(50, 36, 27, 50, 62, 35);
    const crack = k.pl([[8, 48], [26, 58], [40, 44], [56, 58], [72, 44], [92, 56]], k.s, false, 'butt');
    return k.make(egg, crack);
  }),

  sym('nest', 'a nest with eggs', { c: ['home', 'care', 'protection', 'community', 'future', 'patience'], s: ['real-estate', 'kids', 'insurance', 'nonprofit', 'home-goods', 'kids-education'], l: ['U', 'W'] }, (k) => {
    const s = k.s;
    const bowl = sector(50, 54, 47, 0, 0, 180).scale(1, 0.86, 50, 54);
    const straw = merge([18, 42, 66].map((x) => k.ln(x, 100, x + 30, 50, s, 'butt')));
    const eggOne = (x: number, y: number): Shape => ellipse(x, y, 13.5, 19).and(rect(0, 0, 100, 54 - s));
    const eggs = eggOne(22, 42).add(eggOne(50, 34), eggOne(78, 42));
    return k.make(bowl, straw, k.fill(eggs));
  }),

  sym('paw', 'a paw print', { c: ['care', 'play', 'trust', 'nature', 'journey', 'home'], s: ['pets', 'kids', 'nonprofit', 'sports'], l: ['M', 'W'] }, (k) => {
    const pad = circle(50, 66, 21).add(circle(33, 78, 15), circle(67, 78, 15));
    const toe = (x: number, y: number, a: number): Shape => ellipse(x, y, 11.5, 15).rotate(a);
    return k.fill(pad).add(k.fill(toe(14, 46, -24)), k.fill(toe(37, 22, -8)), k.fill(toe(63, 22, 8)), k.fill(toe(86, 46, 24)));
  }),

  sym('ball', 'a ball', { c: ['play', 'energy', 'joy', 'community', 'rhythm', 'strength'], s: ['sports', 'kids', 'games', 'fitness', 'pets'], l: ['O'] }, (k) => {
    const seams = rect(50 - k.s / 2, 0, k.s, 100).add(rect(0, 50 - k.s / 2, 100, k.s), k.ar(-12, 50, 46, -60, 60, k.s, 'butt'), k.ar(112, 50, 46, 120, 240, k.s, 'butt'));
    return k.make(circle(50, 50, 48), seams);
  }),

  sym('mask', 'a stage mask', { c: ['play', 'voice', 'transformation', 'joy', 'rebellion', 'night'], s: ['events', 'film', 'games', 'museum', 'kids', 'music'], l: ['U', 'D'] }, (k) => {
    const face = poly([[8, 4], [92, 4], [92, 46], [8, 46]], [k.r(8), k.r(8), 0, 0]).add(sector(50, 46, 42, 0, 0, 180).scale(1, 1.2, 50, 46));
    const eye = sector(0, 0, 14, 14 - Math.max(7, k.s * 0.85), 200, 340);
    const eyes = eye.move(29, 40).add(eye.move(71, 40));
    const mouth = sector(50, 55, 29, 0, 0, 180);
    return k.make(face, eyes.add(mouth));
  }),

  sym('mirror', 'a table mirror', { c: ['beauty', 'clarity', 'focus', 'care', 'discovery'], s: ['beauty', 'hair', 'interiors', 'fashion', 'photography', 'home-goods'], l: ['O', 'Q'], fit: 'point' }, (k) => {
    const w = Math.max(9, k.s) + 1;
    const frame = ellipse(50, 41, 35, 39).cut(ellipse(50, 41, 35 - w, 39 - w));
    const stand = rect(50 - w / 2, 78, w, 12).add(rect(24, 88, 52, 10, k.r(5)));
    const glint = k.ln(38, 46, 54, 28, 7.5, 'round').add(k.ln(52, 52, 62, 41, 7.5, 'round'));
    return frame.add(stand, glint);
  }),

  sym('ladder', 'a ladder', { c: ['ambition', 'growth', 'building', 'journey', 'guidance', 'future'], s: ['recruitment', 'education', 'construction', 'consulting', 'fintech', 'cleaning'], l: ['H', 'A', 'E'], fit: 'flat' }, (k) => {
    const w = Math.max(8, k.s);
    const rails = k.ln(30, 2, 18, 98, w, 'butt').add(k.ln(70, 2, 82, 98, w, 'butt'));
    const rungs = merge([18, 40, 62, 84].map((y) => rect(18, y - w / 2, 64, w))).and(poly([[30, 0], [70, 0], [82, 100], [18, 100]]));
    return rails.add(rungs);
  }),

  sym('puzzle', 'a puzzle piece', { c: ['connection', 'play', 'building', 'discovery', 'precision', 'community'], s: ['games', 'kids-education', 'software', 'consulting', 'mental-health', 'recruitment'], l: ['P', 'Q'] }, (k) => {
    const tile = rect(4, 30, 66, 66, k.r(6));
    const piece = tile.add(circle(37, 22, 13), circle(78, 63, 13)).cut(circle(37, 88, 13), circle(12, 63, 13));
    return k.fill(piece);
  }),

  sym('root', 'a root and its shoot', { c: ['heritage', 'growth', 'strength', 'nature', 'patience', 'place'], s: ['farm', 'nonprofit', 'pharmacy', 'grocery', 'education', 'beauty'], l: ['T', 'Y'] }, (k) => {
    const s = k.s;
    const soil = sector(50, 40, 48, 0, 0, 180);
    const roots = k.cv('M50 36L50 82', s + 1, 5, 'butt').add(k.cv('M50 46C46 58 34 58 22 64', s, 5, 'butt'), k.cv('M50 46C54 58 66 58 78 64', s, 5, 'butt'));
    const shoot = rect(50 - (s + 1) / 2, 14, s + 1, 26 - s).add(leaf(50, 20, 22, 2, 0.8), leaf(50, 14, 82, 0, 0.8));
    return k.make(soil, roots, shoot.cut(rect(0, 40 - s, 100, s)));
  }),

  sym('sail', 'a sailing boat', { c: ['freedom', 'journey', 'discovery', 'calm', 'ambition', 'flow'], s: ['travel', 'sports', 'hotel', 'consulting', 'insurance', 'fintech'], l: ['A', 'V'], fit: 'point' }, (k) => {
    const s = k.s;
    const main = poly([[50 + s / 2, 2], [50 + s / 2, 72], [94, 72]], [k.r(2), 0, k.r(3)]);
    const jib = poly([[50 - s / 2, 22], [50 - s / 2, 72], [10, 72]], [k.r(2), 0, k.r(3)]);
    const deck = poly([[3, 72 + s], [97, 72 + s], [84, 96], [20, 96]], [k.r(2), k.r(2), k.r(6), k.r(6)]);
    return k.fill(main).add(k.fill(jib), k.fill(deck));
  }),

  sym('lighthouse', 'a lighthouse', { c: ['guidance', 'protection', 'trust', 'light', 'signal', 'place'], s: ['insurance', 'consulting', 'travel', 'education', 'security', 'mental-health'], l: ['I', 'A', 'T'], fit: 'point' }, (k) => {
    const s = k.s;
    const shaft = poly([[24, 98], [37, 40], [63, 40], [76, 98]], [k.r(3), 0, 0, k.r(3)]);
    const bands = rect(0, 54, 100, s).add(rect(0, 54 + s * 2.4, 100, s));
    const head = rect(31, 40 - s - 8, 38, 8, k.r(3)).add(poly([[37, 40 - s - 8], [37, 15], [50, 2], [63, 15], [63, 40 - s - 8]], [0, 0, k.r(2), 0, 0]));
    const ray = k.ln(29, 14, 3, 4, 7.5, 'round').add(k.ln(29, 24, 3, 34, 7.5, 'round'));
    return k.make(shaft, bands, head.add(ray, ray.flipX(50)));
  }),
];
