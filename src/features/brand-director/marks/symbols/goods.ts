/** Things made, carried, cooked and kept. Where a handle or stem enters a body it turns from ink to gap. */
import { circle, ellipse, leaf, merge, path, poly, polar, rect, sector, type Shape } from '../../core/geo';
import { hull, sym } from './kit';

export const GOODS = [
  sym('bag', 'a shopping bag', { c: ['exchange', 'joy', 'indulgence', 'sharing', 'simplicity'], s: ['retail', 'fashion', 'grocery', 'marketing', 'sweets'], l: ['A', 'O', 'U'], fit: 'flat' }, (k) => {
    const body = poly([[14, 32], [86, 32], [92, 98], [8, 98]], [k.r(3), k.r(3), k.r(6), k.r(6)]);
    const w = Math.max(8, k.s);
    const up = sector(50, 32, 21 + w / 2, 21 - w / 2, 180, 360);
    const down = sector(50, 32, 21 + w / 2, 21 - w / 2, 0, 180);
    return k.make(body, down, up);
  }),

  sym('box', 'a box', { c: ['building', 'simplicity', 'trust', 'exchange', 'layers', 'precision'], s: ['logistics', 'retail', 'software', 'manufacturing', 'construction', 'data'], l: ['Y', 'O'] }, (k) => {
    const hex = poly([-90, -30, 30, 90, 150, 210].map((a) => polar(50, 50, 50, a)), k.r(4));
    const seams = merge([-30, 90, 210].map((a) => k.ln(50, 50, ...polar(50, 50, 56, a), k.s, 'butt')));
    return k.make(hex, seams);
  }),

  sym('stack', 'a stack of layers', { c: ['layers', 'building', 'growth', 'simplicity', 'knowledge', 'precision'], s: ['software', 'data', 'design-studio', 'architecture', 'publishing', 'manufacturing'], l: ['E', 'Z', 'S'], fit: 'point' }, (k) => {
    const top = poly([[50, 3], [97, 27], [50, 51], [3, 27]], k.r(4));
    const d1 = (k.s * 1.5) / 0.887, d2 = (k.s * 2) / 0.887;
    const vee = (dy: number): Shape => k.pl([[3, 27 + dy], [50, 51 + dy], [97, 27 + dy]], k.s, false, 'butt');
    return k.fill(top).add(vee(d1).add(vee(d1 + d2)).and(rect(3, 0, 94, 120)));
  }),

  sym('brick', 'a brick wall', { c: ['building', 'strength', 'craft', 'patience', 'trust', 'layers'], s: ['construction', 'architecture', 'real-estate', 'manufacturing', 'interiors'], l: ['E', 'H', 'B'], fit: 'flat' }, (k) => {
    const g = Math.max(7, k.s), h = (76 - 2 * g) / 3;
    const wall = rect(2, 12, 96, 76, k.r(4));
    const beds = rect(0, 12 + h, 100, g).add(rect(0, 12 + 2 * h + g, 100, g));
    const heads = rect(50 - g / 2, 12 - 1, g, h + 1).add(rect(50 - g / 2, 12 + 2 * h + 2 * g, g, h + 1), rect(28 - g / 2, 12 + h + g, g, h), rect(72 - g / 2, 12 + h + g, g, h));
    return k.make(wall, beds.add(heads));
  }),

  sym('gear', 'a gear', { c: ['precision', 'building', 'craft', 'rhythm', 'strength', 'transformation'], s: ['manufacturing', 'automotive', 'software', 'construction', 'energy', 'consulting'], l: ['O'] }, (k) => {
    const teeth = merge(rect(41, 1, 18, 24, k.r(4)).around(8));
    const wheel = circle(50, 50, 37).add(teeth);
    return k.solid ? wheel.cut(circle(50, 50, 16)) : k.o(wheel).add(circle(50, 50, 16).cut(circle(50, 50, 16 - k.s)));
  }),

  sym('bolt', 'a bolt of lightning', { c: ['energy', 'speed', 'transformation', 'rebellion', 'signal', 'ambition'], s: ['energy', 'fitness', 'software', 'automotive', 'games', 'sports'], l: ['Z', 'N', 'S'], fit: 'point' }, (k) =>
    k.fill(poly([[64, 2], [14, 58], [45, 58], [34, 98], [86, 40], [55, 40]], [k.r(3), k.r(3), 0, k.r(3), k.r(3), 0]))),

  sym('bulb', 'a light bulb', { c: ['discovery', 'light', 'clarity', 'knowledge', 'energy', 'future'], s: ['education', 'consulting', 'energy', 'design-studio', 'marketing', 'ai'], l: ['O', 'Q'], fit: 'point' }, (k) => {
    const glass = circle(50, 36, 34).add(poly([[27, 60], [73, 60], [64, 76], [36, 76]]));
    const g = Math.max(7, k.s * 0.8);
    const foot = rect(36, 76 + g, 28, 9, k.r(4)).add(rect(42, 76 + g + 9, 16, 6, k.r(3)));
    return k.make(glass, k.ar(50, 36, 19, 190, 280), foot);
  }),

  sym('scale', 'a pair of scales', { c: ['balance', 'trust', 'precision', 'exchange', 'clarity'], s: ['law', 'accounting', 'bank', 'consulting', 'insurance', 'pharmacy'], l: ['T', 'M'], fit: 'flat' }, (k) => {
    const w = Math.max(8, k.s);
    const post = rect(50 - w / 2, 8, w, 84).add(rect(4, 8, 92, w, k.r(w / 2)), rect(28, 88, 44, 10, k.r(5)));
    const pan = (x: number): Shape => k.ln(x, 12, x - 15, 56, 7, 'butt').add(k.ln(x, 12, x + 15, 56, 7, 'butt'), sector(x, 54, 19, 0, 0, 180));
    return post.add(pan(21), pan(79));
  }),

  sym('bowl', 'a warm bowl', { c: ['warmth', 'sharing', 'care', 'indulgence', 'craft', 'home'], s: ['restaurant', 'grocery', 'pets', 'home-goods', 'craft-goods', 'nonprofit'], l: ['U', 'D'] }, (k) => {
    const rim = rect(2, 44, 96, k.s + 1, k.r(5));
    const dish = sector(50, 44 + k.s * 2 + 1, 40, 0, 0, 180).and(rect(0, 0, 100, 90)).add(rect(32, 89, 36, 8, k.r(3)));
    const steam = (x: number): Shape => k.cv(`M${x} 34C${x - 10} 26 ${x + 10} 14 ${x} 4`, 8, 8, 'round');
    return rim.add(k.fill(dish), steam(36), steam(64));
  }),

  sym('spoon', 'a spoon', { c: ['care', 'indulgence', 'warmth', 'craft', 'sharing'], s: ['restaurant', 'sweets', 'bakery', 'coffee', 'kids', 'tea'], l: ['I', 'P', 'Q'], fit: 'point' }, (k) => {
    const cup = ellipse(50, 26, 21, 26);
    const w = Math.max(9, k.s) + 2;
    const stem = rect(50 - w / 2, 50, w, 48, k.r(w / 2));
    return k.make(cup, k.ln(50, 60, 50, 34, k.s, 'round'), stem).rotate(35);
  }),

  sym('bread', 'a loaf of bread', { c: ['warmth', 'craft', 'heritage', 'sharing', 'home', 'patience'], s: ['bakery', 'restaurant', 'grocery', 'farm'], l: ['B', 'D', 'M'] }, (k) => {
    const loaf = rect(3, 14, 94, 46, 23).add(rect(13, 40, 74, 46, 4 + k.r(6)));
    const cuts = merge([23, 41, 59, 77].map((x) => k.ln(x + 6, 24, x - 6, 50, k.s, 'round')));
    return k.make(loaf, cuts);
  }),

  sym('bottle', 'a bottle', { c: ['indulgence', 'craft', 'heritage', 'freshness', 'sharing'], s: ['drinks', 'restaurant', 'beauty', 'fragrance', 'grocery', 'pharmacy'], l: ['I', 'L'], fit: 'point' }, (k) => {
    const g = Math.max(7, k.s * 0.85);
    const glass = rect(27, 40, 46, 58, 4 + k.r(6)).add(poly([[42, 22], [58, 22], [73, 46], [27, 46]]), rect(42, 2 + 8 + g, 16, 20));
    const cap = rect(40, 2, 20, 8, k.r(3));
    return k.make(glass, rect(27 + g, 58, 46 - 2 * g, 22, k.r(3)), cap);
  }),

  sym('glass', 'a glass of wine', { c: ['indulgence', 'sharing', 'joy', 'craft', 'night', 'heritage'], s: ['drinks', 'restaurant', 'events', 'hotel'], l: ['Y', 'T', 'V'], fit: 'point' }, (k) => {
    const cup = path('M20 3L80 3C80 40 68 56 50 56C32 56 20 40 20 3Z');
    const w = Math.max(8, k.s);
    const stem = rect(50 - w / 2, 54, w, 36).add(rect(26, 88, 48, 9, k.r(4.5)));
    return k.make(cup, rect(0, 17, 100, k.s), stem);
  }),

  sym('pot', 'a cooking pot', { c: ['warmth', 'sharing', 'craft', 'home', 'patience', 'care'], s: ['restaurant', 'home-goods', 'grocery', 'nonprofit', 'craft-goods'], l: ['U', 'O'], fit: 'flat' }, (k) => {
    const s = k.s;
    const body = poly([[14, 44], [86, 44], [86, 92], [14, 92]], [0, 0, 16, 16]);
    const ears = rect(2, 50, 14, s + 1, k.r(4)).add(rect(84, 50, 14, s + 1, k.r(4)));
    const lid = rect(8, 44 - s - 10, 84, 10, k.r(5)).add(rect(42, 44 - s - 10 - 9, 16, 10, k.r(4)));
    return k.fill(body).add(ears, lid);
  }),

  sym('scissors', 'a pair of scissors', { c: ['craft', 'precision', 'transformation', 'beauty', 'simplicity'], s: ['hair', 'fashion', 'craft-goods', 'beauty', 'design-studio'], l: ['X', 'A'], fit: 'point' }, (k) => {
    const half = circle(24, 80, 17).cut(circle(24, 80, 7.5)).add(hull(34, 68, 10, 86, 4, 1 + k.r(2)));
    const front = half.cut(circle(50, 49, 3.6));
    return k.over(front, half.flipX(50));
  }),

  sym('comb', 'a comb', { c: ['care', 'beauty', 'precision', 'craft', 'simplicity'], s: ['hair', 'beauty', 'pets', 'fashion'], l: ['E', 'M'], fit: 'flat' }, (k) => {
    const w = Math.max(8, k.s), n = 5, g = (92 - n * w) / (n - 1);
    const teeth = merge(Array.from({ length: n }, (_, i) => rect(4 + i * (w + g), 30, w, 52, k.r(w / 2))));
    return rect(4, 18, 92, 20, 4 + k.r(6)).add(teeth);
  }),

  sym('hourglass', 'an hourglass', { c: ['time', 'patience', 'heritage', 'balance', 'transformation', 'focus'], s: ['consulting', 'museum', 'law', 'fintech', 'games', 'craft-goods'], l: ['X', 'Z', 'I'], fit: 'flat' }, (k) => {
    const s = k.s;
    const caps = rect(14, 2, 72, 10, k.r(5)).add(rect(14, 88, 72, 10, k.r(5)));
    const sand = poly([[20, 12 + s], [80, 12 + s], [80, 22 + s], [54.5, 50], [80, 78 - s], [80, 88 - s], [20, 88 - s], [20, 78 - s], [45.5, 50], [20, 22 + s]], [k.r(4), k.r(4), 0, 0, 0, k.r(4), k.r(4), 0, 0, 0]);
    return caps.add(k.fill(sand));
  }),

  sym('bell', 'a bell', { c: ['signal', 'voice', 'time', 'joy', 'heritage', 'community'], s: ['education', 'hotel', 'software', 'events', 'nonprofit', 'kids-education'], l: ['A', 'O'] }, (k) => {
    const dome = path('M50 10C30 10 23 28 23 50C23 64 14 72 6 80L94 80C86 72 77 64 77 50C77 28 70 10 50 10Z').add(circle(50, 9, 7));
    const tongue = sector(50, 80 + k.s, 12, 0, 0, 180);
    return k.fill(dome).add(tongue);
  }),

  sym('feather', 'a feather', { c: ['freedom', 'craft', 'voice', 'calm', 'simplicity', 'heritage'], s: ['publishing', 'fashion', 'mental-health', 'yoga', 'law', 'design-studio'], l: ['I', 'J', 'L'], fit: 'point' }, (k) => {
    const vane = leaf(26, 84, 88, 4, 0.56);
    const w = Math.max(7, k.s * 0.85);
    const quillIn = k.ln(26, 84, 64, 35, w, 'butt');
    const quillOut = k.ln(8, 107, 28.5, 81, w, 'butt');
    const nicks = k.ln(28, 28, 38.3, 53.5, w, 'butt').add(k.ln(42.5, 9, 52.6, 35.1, w, 'butt'));
    return k.make(vane, quillIn.add(nicks), quillOut);
  }),

  sym('shell', 'a spiral shell', { c: ['beauty', 'protection', 'nature', 'calm', 'discovery', 'time'], s: ['jewellery', 'beauty', 'hotel', 'travel', 'restaurant', 'fragrance'], l: ['C', 'G', 'Q'], solidOnly: true }, (k) => {
    const turns = 1.55, grow = Math.log(2.25) / (Math.PI * 2);
    const pts = Array.from({ length: 80 }, (_, i) => {
      const a = (i / 79) * turns * Math.PI * 2;
      const r = 42 * Math.exp(-grow * a);
      return `${(50 + r * Math.cos(-a + 0.5)).toFixed(2)} ${(52 + r * Math.sin(-a + 0.5)).toFixed(2)}`;
    });
    const end = pts[pts.length - 1].split(' ').map(Number);
    return k.cv(`M${pts.join('L')}`, 23, 10, 'butt').add(circle(end[0], end[1], 9));
  }),
];
