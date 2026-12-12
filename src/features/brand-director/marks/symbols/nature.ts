/** Plants, weather, land and water. Mostly one round body with one cut that names it. */
import { circle, ellipse, leaf, merge, path, poly, rect, sector, star, polar, type Shape } from '../../core/geo';
import { hull, sym } from './kit';

export const NATURE = [
  sym('bean', 'a coffee bean', { c: ['warmth', 'craft', 'energy', 'indulgence'], s: ['coffee'], l: ['O', 'S'] }, (k) =>
    k.make(ellipse(50, 50, 35, 47), k.cv('M55 0 C 24 30 76 70 45 100', k.s, k.s, 'butt')).rotate(28)),

  sym('cup', 'a cup on its saucer', { c: ['warmth', 'calm', 'sharing', 'patience'], s: ['coffee', 'tea', 'restaurant', 'bakery'], l: ['U', 'D'], fit: 'flat' }, (k) => {
    const body = poly([[10, 26], [68, 26], [68, 80], [10, 80]], [k.r(5), k.r(5), 27, 27]);
    const handle = k.ar(68, 48, 15, -90, 90, k.s, 'butt');
    const saucer = rect(3, 80 + k.s, 72, k.s, k.r(k.s / 2));
    return (k.solid ? body : k.o(body)).add(handle, saucer);
  }),

  sym('leaf', 'a leaf', { c: ['nature', 'growth', 'freshness', 'care', 'calm'], s: ['tea', 'farm', 'grocery', 'beauty', 'pharmacy', 'yoga', 'energy'], l: ['O', 'D'] }, (k) =>
    k.make(leaf(10, 90, 90, 10, 0.64), k.ln(2, 98, 62, 38, k.s))),

  sym('sprout', 'a sprout', { c: ['growth', 'nature', 'future', 'care', 'patience'], s: ['farm', 'nonprofit', 'kids-education', 'education', 'fintech', 'grocery'], l: ['Y', 'V', 'T'] }, (k) => {
    const leaves = leaf(50, 60, 4, 34, 0.86).add(leaf(50, 50, 97, 6, 0.8));
    const stem = k.ln(50, 98, 50, 50, k.s + 1, 'butt');
    return k.solid ? leaves.add(stem) : k.o(leaves).add(stem.cut(leaves));
  }),

  sym('tree', 'a tree', { c: ['growth', 'nature', 'heritage', 'strength', 'patience', 'community'], s: ['farm', 'nonprofit', 'education', 'real-estate', 'insurance', 'bank'], l: ['T', 'Y', 'I'] }, (k) => {
    const s = k.s;
    const twigs = k.ln(50, 57, 32, 39).add(k.ln(50, 46, 66, 30));
    if (k.line) return circle(50, 38, 37).cut(circle(50, 38, 37 - s)).add(k.ln(50, 98, 50, 26, s, 'butt'), twigs);
    return circle(50, 38, 37).cut(k.ln(50, 66, 50, 26), twigs).add(rect(50 - s * 0.7, 72, s * 1.4, 26));
  }),

  sym('flower', 'a flower', { c: ['beauty', 'nature', 'joy', 'care', 'freshness'], s: ['flowers', 'beauty', 'fragrance', 'events', 'kids', 'yoga'], l: ['O'] }, (k) => {
    const petals = merge(circle(50, 21, 20).around(5));
    const eye = circle(50, 50, 9);
    return k.solid ? petals.cut(circle(50, 50, 9 + k.s)).add(eye) : k.o(petals).add(eye);
  }),

  sym('petal', 'three petals', { c: ['beauty', 'calm', 'care', 'openness', 'balance'], s: ['beauty', 'yoga', 'fragrance', 'flowers', 'mental-health', 'clinic'], l: ['W', 'V'] }, (k) => {
    const one = leaf(50, 96, 50, 6, 0.62);
    const sides = one.rotate(-44, 50, 96).add(one.rotate(44, 50, 96));
    if (k.line) return k.o(one).add(k.o(sides).cut(k.grow(one, 0.01)));
    return k.over(one, sides);
  }),

  sym('wheat', 'an ear of wheat', { c: ['craft', 'heritage', 'nature', 'growth', 'warmth'], s: ['bakery', 'farm', 'grocery', 'restaurant', 'drinks'], l: ['I', 'Y'], fit: 'point' }, (k) => {
    const grain = (y: number, dir: 1 | -1): Shape => leaf(50 + dir * 4, y, 50 + dir * 31, y - 21, 0.44);
    const grains = merge([44, 69, 94].flatMap((y) => [grain(y, 1), grain(y, -1)])).add(leaf(50, 34, 50, 0, 0.52));
    return grains.add(k.ln(50, 100, 50, 28, Math.max(7, k.s * 0.8), 'butt'));
  }),

  sym('drop', 'a drop', { c: ['freshness', 'clarity', 'care', 'simplicity', 'flow'], s: ['drinks', 'cleaning', 'beauty', 'energy', 'pharmacy', 'coffee'], l: ['O', 'A'], fit: 'point' }, (k) =>
    k.make(hull(50, 3 + k.r(4), 0.5 + k.r(4), 50, 63, 35), k.ar(50, 63, 19, 95, 180))),

  sym('wave', 'two waves', { c: ['flow', 'energy', 'freedom', 'calm', 'rhythm'], s: ['travel', 'sports', 'drinks', 'hotel', 'energy', 'yoga'], l: ['W', 'M', 'S'], solidOnly: true }, (k) => {
    const w = 17;
    const one = k.cv('M0 30C14 6 34 6 50 30S86 54 100 30', w, w, 'butt');
    return one.add(one.move(0, w + k.s)).and(rect(2, 0, 96, 100));
  }),

  sym('flame', 'a flame', { c: ['energy', 'warmth', 'transformation', 'rebellion', 'light'], s: ['restaurant', 'energy', 'fitness', 'events', 'coffee'], l: ['A', 'O'], fit: 'point' }, (k) => {
    // One tongue bent like an S: the tip leans right over a hollowed right flank, the left flank swells.
    const tongue = (x: number, y: number, r: number): Shape =>
      path(`M${x + r * 0.62} ${y - r * 1.72}C${x + r * 0.5} ${y - r * 1.2} ${x + r * 0.05} ${y - r * 1.0} ${x + r * 0.62} ${y - r * 0.62}C${x + r * 0.9} ${y - r * 0.42} ${x + r} ${y - r * 0.2} ${x + r} ${y}A${r} ${r} 0 0 1 ${x - r} ${y}C${x - r} ${y - r * 0.85} ${x - r * 0.1} ${y - r * 1.0} ${x + r * 0.62} ${y - r * 1.72}Z`);
    const outer = tongue(47, 63, 36);
    const inner = tongue(47, 78, 13).flipX().move(-3, 0);
    return k.make(outer, k.solid ? inner : k.o(inner));
  }),

  sym('sun', 'the sun', { c: ['light', 'energy', 'warmth', 'joy', 'openness'], s: ['travel', 'energy', 'hotel', 'kids', 'farm', 'drinks'], l: ['O'] }, (k) => {
    const rays = merge(Array.from({ length: 8 }, (_, i) => {
      const [a, b] = [polar(50, 50, 23 + k.s, i * 45), polar(50, 50, 49, i * 45)];
      return k.ln(a[0], a[1], b[0], b[1], k.s);
    }));
    return k.disc(50, 50, 23).add(rays);
  }),

  sym('moon', 'a crescent moon', { c: ['night', 'calm', 'time', 'patience', 'transformation'], s: ['hotel', 'mental-health', 'fragrance', 'yoga', 'kids', 'home-goods'], l: ['C', 'D'] }, (k) => {
    const m = circle(50, 50, 48).cut(circle(69, 39, 39));
    return k.solid ? m : k.o(m);
  }),

  sym('star', 'a star', { c: ['ambition', 'guidance', 'joy', 'night', 'trust'], s: ['events', 'kids', 'education', 'hotel', 'sports', 'film'], l: ['A'], fit: 'point' }, (k) => {
    const st = star(50, 53, 50, 25, 5, -90, k.r(7));
    return k.solid ? st : k.o(st);
  }),

  sym('spark', 'a spark', { c: ['light', 'discovery', 'energy', 'future', 'clarity', 'joy'], s: ['ai', 'software', 'cleaning', 'beauty', 'dental', 'design-studio'], l: ['X'], fit: 'point' }, (k) => {
    const one = rect(0, 0, 100, 100).cut(circle(0, 0, 46), circle(100, 0, 46), circle(100, 100, 46), circle(0, 100, 46));
    const both = one.fit(0, 12, 88, 88).add(one.fit(62, 0, 38, 38));
    return k.solid ? both : k.o(both, k.s * 0.8);
  }),

  sym('cloud', 'two clouds', { c: ['calm', 'freedom', 'simplicity', 'openness', 'future'], s: ['software', 'data', 'ai', 'kids', 'travel', 'mental-health'], l: ['B', 'M'] }, (k) => {
    const c = circle(29, 62, 21).add(circle(54, 46, 27), circle(75, 62, 21), rect(29, 60, 46, 23));
    const front = c.fit(0, 34, 80, 60), back = c.fit(44, 8, 56, 42);
    return k.line ? k.o(front).add(k.o(back).cut(front)) : k.over(front, back);
  }),

  sym('mountain', 'two peaks', { c: ['ambition', 'strength', 'journey', 'nature', 'discovery', 'place'], s: ['travel', 'sports', 'fitness', 'drinks', 'consulting', 'hotel'], l: ['M', 'A', 'N'], fit: 'point' }, (k) => {
    const big = poly([[0, 90], [37, 10], [74, 90]], k.r(5));
    const small = poly([[40, 90], [70, 34], [100, 90]], k.r(5));
    const snow = k.pl([[10, 36], [27, 50], [37, 40], [47, 50], [64, 36]], k.s, false, 'butt');
    if (k.line) return k.o(big).add(k.o(small).cut(big), snow.and(big));
    return k.over(big.cut(snow), small);
  }),

  sym('river', 'a river', { c: ['flow', 'journey', 'nature', 'patience', 'freshness', 'place'], s: ['travel', 'drinks', 'farm', 'energy', 'logistics', 'hotel'], l: ['S', 'Z'] }, (k) =>
    k.make(circle(50, 50, 48), k.cv('M56 -2C56 10 74 14 70 26C66 40 30 40 28 58C26 74 52 80 44 104', 5, 36, 'butt'))),

  sym('seed', 'an acorn', { c: ['growth', 'future', 'patience', 'nature', 'heritage', 'strength'], s: ['farm', 'nonprofit', 'fintech', 'education', 'kids-education', 'bank', 'insurance'], l: ['O', 'Q'], fit: 'point' }, (k) => {
    const s = k.s;
    const cap = sector(50, 40, 40, 0, 180, 360).scale(1, 0.72, 50, 40).add(k.ln(50, 14, 56, 1, s, 'butt'));
    const nut = hull(50, 40 + s + 4, 33, 50, 92, 5 + k.r(3)).and(rect(0, 40 + s, 100, 80));
    return k.fill(cap).add(k.fill(nut));
  }),

  sym('fruit', 'a pear', { c: ['freshness', 'nature', 'indulgence', 'joy', 'warmth'], s: ['grocery', 'drinks', 'farm', 'restaurant', 'sweets', 'kids'], l: ['O', 'A'] }, (k) => {
    const body = hull(46, 38, 15, 46, 68, 30);
    const top = k.ln(46, 26, 50, 8, k.s, 'butt').add(leaf(50, 16, 88, 4, 0.8));
    return (k.solid ? body : k.o(body)).add(top);
  }),
];
