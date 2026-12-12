/** Buildings and the things in a room. Flat-sided subjects: the gap does the drawing. */
import { circle, poly, rect, sector, type Shape } from '../../core/geo';
import { hull, sym } from './kit';

export const PLACES = [
  sym('house', 'a house', { c: ['home', 'protection', 'warmth', 'trust', 'place', 'building'], s: ['real-estate', 'home-goods', 'interiors', 'insurance', 'construction', 'cleaning'], l: ['A', 'M'], fit: 'point' }, (k) => {
    const roof = k.pl([[4, 48], [50, 8], [96, 48]], k.s + 3, false, 'butt');
    const walls = poly([[16, 96], [16, 40], [50, 12], [84, 40], [84, 96]], [k.r(4), 0, 0, 0, k.r(4)]);
    const door = rect(40, 62, 20, 40, k.r(10));
    if (k.line) return roof.add(k.o(walls).cut(k.grow(roof, 0.01)), k.o(door).and(walls));
    return k.over(roof, walls.cut(door));
  }),

  sym('door', 'an open door', { c: ['openness', 'home', 'discovery', 'future', 'trust'], s: ['real-estate', 'hotel', 'interiors', 'recruitment', 'consulting', 'security'], l: ['D', 'O', 'I'], fit: 'flat' }, (k) => {
    const s = k.s;
    const frame = rect(14, 2, 72, 96).cut(rect(14 + s, 2 + s, 72 - 2 * s, 96));
    const leafPts: Array<[number, number]> = [[86 - s, 2 + s], [86 - s, 98], [47, 86], [47, 24]];
    const leaf = poly(leafPts);
    const knob = circle(57, 58, 5);
    return k.solid ? frame.add(leaf.cut(knob)) : frame.add(k.o(leaf), knob);
  }),

  sym('window', 'a window', { c: ['light', 'openness', 'clarity', 'home', 'discovery'], s: ['interiors', 'architecture', 'real-estate', 'cleaning', 'photography', 'home-goods'], l: ['H', 'B'], fit: 'flat' }, (k) => {
    const pane = poly([[16, 84], [16, 40], [84, 40], [84, 84]], 0).add(sector(50, 40, 34, 0, 180, 360));
    const bars = rect(50 - k.s / 2, 0, k.s, 100).add(rect(0, 46 - k.s / 2, 100, k.s));
    const sill = rect(6, 84 + k.s, 88, k.s, k.r(k.s / 2));
    return k.make(pane, bars, sill);
  }),

  sym('key', 'a key', { c: ['trust', 'protection', 'discovery', 'home', 'openness'], s: ['real-estate', 'security', 'hotel', 'automotive', 'insurance', 'bank'], l: ['P', 'F', 'Q'], fit: 'point' }, (k) => {
    const w = k.s + 3;
    const bow = circle(40, 27, 26).cut(circle(40, 27, 10));
    const shaft = rect(40 - w / 2, 50, w, 48, k.r(3));
    const teeth = rect(40, 66, 24, w - 2).add(rect(40, 66 + w - 2 + Math.max(7, k.s * 0.8), 18, w - 2));
    return bow.add(shaft, teeth);
  }),

  sym('arch', 'an arch within an arch', { c: ['heritage', 'openness', 'strength', 'place', 'building', 'journey'], s: ['architecture', 'museum', 'hotel', 'travel', 'real-estate', 'events'], l: ['A', 'N', 'U'], fit: 'flat' }, (k) => {
    const w = k.line ? k.s : 15;
    const one = (r: number): Shape => sector(50, 50, r, r - w, 180, 360).add(rect(50 - r, 50, w, 48), rect(50 + r - w, 50, w, 48));
    return one(47).add(one(47 - w - k.s));
  }),

  sym('bridge', 'a bridge', { c: ['connection', 'journey', 'trust', 'exchange', 'building', 'strength'], s: ['consulting', 'logistics', 'construction', 'nonprofit', 'fintech', 'travel'], l: ['M', 'H', 'N'], fit: 'flat' }, (k) => {
    const deck = rect(2, 26, 96, 54);
    const holes = circle(50, 80, 30).add(circle(3, 80, 9), circle(97, 80, 9));
    const water = rect(2, 80 + k.s, 96, k.s, k.r(k.s / 2));
    if (k.line) return k.o(deck.cut(holes)).add(water);
    return deck.cut(holes).add(water);
  }),

  sym('tower', 'a tower', { c: ['strength', 'protection', 'heritage', 'ambition', 'guidance', 'place'], s: ['security', 'real-estate', 'games', 'museum', 'insurance', 'construction'], l: ['T', 'I', 'A'], fit: 'flat' }, (k) => {
    const g = Math.max(7, k.s), w = (60 - 2 * g) / 3;
    const body = poly([[26, 98], [32, 30], [68, 30], [74, 98]]).add(rect(20, 4, 60, 28));
    const notches = rect(20 + w, 0, g, 16).add(rect(20 + 2 * w + g, 0, g, 16));
    return k.make(body, notches.add(rect(42, 72, 16, 30, 8)));
  }),

  sym('column', 'a column', { c: ['heritage', 'strength', 'trust', 'knowledge', 'balance', 'building'], s: ['law', 'bank', 'museum', 'education', 'architecture', 'accounting'], l: ['I', 'T', 'H'], fit: 'flat' }, (k) => {
    const g = Math.max(7, k.s * 0.85), w = 30 + 2 * g;
    const body = rect(50 - w / 2, 18, w, 64).add(rect(12, 2, 76, 16, k.r(4)), rect(12, 82, 76, 16, k.r(4)));
    return k.make(body, rect(45 - g, 26, g, 48).add(rect(55, 26, g, 48)));
  }),

  sym('bed', 'a bed', { c: ['calm', 'home', 'night', 'care', 'patience'], s: ['hotel', 'home-goods', 'interiors', 'mental-health', 'clinic'], l: ['H', 'L'], fit: 'flat' }, (k) => {
    const s = k.s;
    const frame = rect(2, 20, 12, 70, k.r(4)).add(rect(2, 58, 96, 16), rect(86, 58, 12, 32, k.r(4)));
    const pillow = rect(14 + s, 58 - s - 16, 28, 16, 8);
    const cover = poly([[14 + s + 28 + s, 58 - s], [14 + s + 28 + s, 58 - s - 16], [98, 58 - s - 16], [98, 58 - s]], [0, 8, 8, 0]);
    return k.fill(frame).add(k.fill(pillow), k.fill(cover));
  }),

  sym('lamp', 'a lamp', { c: ['light', 'warmth', 'home', 'focus', 'knowledge', 'calm'], s: ['interiors', 'home-goods', 'design-studio', 'hotel', 'education'], l: ['A', 'T', 'I'], fit: 'flat' }, (k) => {
    const shade = poly([[30, 4], [70, 4], [90, 50], [10, 50]], [k.r(6), k.r(6), k.r(3), k.r(3)]);
    const stem = rect(50 - (k.s + 2) / 2, 50 + k.s, k.s + 2, 40 - k.s);
    const foot = rect(24, 86, 52, 12, k.r(6));
    return k.fill(shade).add(stem, foot);
  }),

  sym('candle', 'a candle', { c: ['warmth', 'calm', 'light', 'patience', 'heritage', 'night'], s: ['home-goods', 'fragrance', 'events', 'restaurant', 'yoga', 'craft-goods'], l: ['I', 'J'], fit: 'point' }, (k) => {
    const flame = hull(50, 2 + k.r(3), 0.5 + k.r(3), 50, 27, 13);
    const wax = rect(31, 40 + k.s, 38, 40 - k.s, k.r(4));
    const dish = rect(16, 80 + k.s, 68, 100 - 80 - k.s, k.r(5));
    return k.fill(flame).add(k.fill(wax), dish);
  }),

  sym('book', 'an open book', { c: ['knowledge', 'discovery', 'heritage', 'voice', 'patience', 'guidance'], s: ['education', 'publishing', 'kids-education', 'law', 'museum', 'nonprofit'], l: ['B', 'M', 'V', 'W'], fit: 'flat' }, (k) => {
    const page = (dir: 1 | -1): Shape => poly([[50 + dir * (k.s / 2), 26], [50 + dir * 48, 14], [50 + dir * 48, 74], [50 + dir * (k.s / 2), 86]], [0, k.r(5), k.r(5), 0]);
    const cover = k.pl([[2, 74 + k.s + 4], [50, 86 + k.s + 4], [98, 74 + k.s + 4]], k.s, false, 'butt');
    const text = k.ln(64, 42, 88, 36, k.s, 'round').add(k.ln(36, 42, 12, 36, k.s, 'round'));
    return k.make(page(1).add(page(-1)), text, cover);
  }),

  sym('page', 'a page', { c: ['knowledge', 'clarity', 'simplicity', 'voice', 'trust'], s: ['publishing', 'law', 'accounting', 'software', 'education', 'consulting'], l: ['P', 'L', 'I'], fit: 'flat' }, (k) => {
    const c = 30;
    const sheet = poly([[16, 2], [84 - c, 2], [84, 2 + c], [84, 98], [16, 98]], [k.r(5), 0, 0, k.r(5), k.r(5)]);
    const fold = poly([[84 - c - k.s, 2], [84 - c - k.s, 2 + c + k.s], [84, 2 + c + k.s]]);
    const lines = rect(28, 46, 44, k.s, k.r(k.s / 2)).add(rect(28, 46 + k.s * 2, 44, k.s, k.r(k.s / 2)), rect(28, 46 + k.s * 4, 26, k.s, k.r(k.s / 2)));
    if (k.line) return k.o(sheet).add(k.pl([[84 - c, 2], [84 - c, 2 + c], [84, 2 + c]], k.s, false, 'butt').and(sheet), lines);
    return sheet.cut(k.pl([[84 - c - k.s / 2, -6], [84 - c - k.s / 2, 2 + c + k.s / 2], [92, 2 + c + k.s / 2]], k.s, false, 'butt'), lines).add(poly([[84 - c, 2], [84, 2 + c], [84 - c, 2 + c]]));
  }),

  sym('pencil', 'a pencil', { c: ['craft', 'knowledge', 'play', 'precision', 'building'], s: ['design-studio', 'education', 'kids-education', 'publishing', 'architecture', 'marketing'], l: ['I', 'L'], fit: 'point' }, (k) => {
    const g = Math.max(7, k.s), h = 34;
    const rubber = rect(0, 50 - h / 2, 20, h, k.r(8)).cut(rect(10, 0, 20, 100).cut(rect(0, 0, 20, 100).cut(rect(10, 0, 10, 100)))).add(rect(10, 50 - h / 2, 10, h));
    const barrel = rect(20 + g, 50 - h / 2, 62, h);
    const tip = poly([[82 + g * 2, 50 - h / 2], [82 + g * 2 + 30, 50], [82 + g * 2, 50 + h / 2]], [0, k.r(3), 0]);
    const all = k.fill(rubber).add(k.fill(barrel), k.fill(tip));
    return all.rotate(-45, 50, 50);
  }),

  sym('speech', 'a speech bubble', { c: ['voice', 'connection', 'sharing', 'exchange', 'openness', 'community'], s: ['marketing', 'software', 'podcast', 'consulting', 'recruitment', 'mental-health'], l: ['Q', 'O', 'D'] }, (k) => {
    const bubble = poly([[4, 6], [96, 6], [96, 76], [34, 76], [4, 98]], [22, 22, 22, 0, k.r(2)]);
    const dots = circle(26, 41, 9).add(circle(50, 41, 9), circle(74, 41, 9));
    return k.make(bubble, dots);
  }),

  sym('sound', 'a sound wave', { c: ['voice', 'rhythm', 'signal', 'energy', 'play'], s: ['podcast', 'music', 'software', 'ai', 'events', 'film'], l: ['M', 'W', 'I'] }, (k) => {
    const g = Math.max(7, k.s), w = (96 - 4 * g) / 5;
    const hs = [34, 68, 96, 68, 34];
    return hs.map((h, i) => rect(2 + i * (w + g), 50 - h / 2, w, h, k.r(w / 2))).reduce((a, b) => a.add(b));
  }),

  sym('play', 'a play button', { c: ['play', 'energy', 'joy', 'future', 'speed'], s: ['film', 'music', 'games', 'podcast', 'software', 'kids'], l: ['D', 'O'] }, (k) => {
    const tri = poly([[35, 24], [78, 50], [35, 76]], 2 + k.r(5));
    if (k.line) return circle(50, 50, 48).cut(circle(50, 50, 48 - k.s)).add(tri);
    return circle(50, 50, 48).cut(tri);
  }),

  sym('note', 'a pair of notes', { c: ['rhythm', 'joy', 'play', 'voice', 'craft'], s: ['music', 'events', 'podcast', 'kids', 'education'], l: ['N', 'J'] }, (k) => {
    const w = Math.max(8, k.s);
    const heads = circle(20, 80, 17).scale(1, 0.8, 20, 80).rotate(-18).add(circle(72, 70, 17).scale(1, 0.8, 72, 70).rotate(-18));
    const stems = rect(37 - w, 16, w, 62).add(rect(89 - w, 6, w, 62));
    const beam = poly([[37 - w, 14], [89, 4], [89, 22], [37 - w, 32]]);
    return heads.add(stems, beam);
  }),

  sym('camera', 'a camera', { c: ['focus', 'discovery', 'craft', 'clarity', 'time'], s: ['photography', 'film', 'events', 'marketing', 'travel', 'fashion'], l: ['O', 'Q'], fit: 'flat' }, (k) => {
    const body = rect(3, 24, 94, 68, 6 + k.r(10)).add(poly([[26, 26], [33, 6], [63, 6], [70, 26]], [0, k.r(4), k.r(4), 0]));
    const lens = circle(48, 59, 27);
    const flash = rect(76, 34, 13, 9, 4);
    if (k.line) return k.o(body).add(k.o(lens), flash);
    return body.cut(lens, flash).add(circle(48, 59, 26 - k.s - 2));
  }),

  sym('compass', 'a compass', { c: ['guidance', 'discovery', 'journey', 'precision', 'focus', 'trust'], s: ['travel', 'consulting', 'logistics', 'education', 'architecture', 'sports'], l: ['O', 'N'] }, (k) => {
    const ring = circle(50, 50, 48).cut(circle(50, 50, 48 - k.s));
    const needle = poly([[50, 18], [62, 50], [50, 82], [38, 50]], [k.r(2), 0, k.r(2), 0]).cut(circle(50, 50, 4.5)).rotate(38, 50, 50);
    return ring.add(needle);
  }),
];
