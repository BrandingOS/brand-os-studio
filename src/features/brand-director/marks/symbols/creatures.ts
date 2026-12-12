/**
 * Fruit, animals and people. Animals are reductions, never portraits: a face
 * seen from the front or one strong profile, two to four primitives, and the
 * one feature that names the animal (ears, tail, flukes) left the largest.
 */
import { circle, ellipse, leaf, merge, poly, rect, sector } from '../../core/geo';
import { hull, sym } from './kit';

export const CREATURES = [
  sym('lemon', 'a lemon', { c: ['freshness', 'energy', 'joy', 'clarity'], s: ['drinks', 'grocery', 'restaurant', 'cleaning', 'sweets'], l: ['O'] }, (k) => {
    const body = ellipse(50, 62, 35, 30).add(hull(22, 62, 12, 6, 62, 5), hull(78, 62, 12, 94, 62, 5));
    const top = leaf(50, 34, 82, 8, 0.62);
    return k.make(body, k.ar(50, 62, 16, 100, 185), k.solid ? top : k.o(top).cut(body));
  }),

  sym('grape', 'a bunch of grapes', { c: ['indulgence', 'nature', 'heritage', 'sharing', 'patience'], s: ['drinks', 'grocery', 'farm', 'restaurant'], l: ['V'], fit: 'point' }, (k) => {
    const r = 15 - Math.max(7, k.s) / 2 + 1;
    const at: Array<[number, number]> = [[20, 34], [50, 34], [80, 34], [35, 60], [65, 60], [50, 86]];
    const top = k.ln(50, 22, 50, 4, k.s, 'butt').add(leaf(52, 10, 86, 0, 0.7));
    return merge(at.map(([x, y]) => k.disc(x, y, r))).add(top);
  }),

  sym('olive', 'an olive on its twig', { c: ['nature', 'heritage', 'calm', 'craft', 'freshness'], s: ['restaurant', 'grocery', 'farm', 'beauty'], l: ['O', 'Q'] }, (k) => {
    const fruit = ellipse(36, 64, 27, 33).rotate(24);
    const twig = k.cv('M44 40C46 26 54 14 66 6', k.s, k.s, 'butt').add(leaf(54, 26, 98, 16, 0.5));
    return k.make(fruit, circle(34, 50, 7), twig);
  }),

  sym('fish', 'a fish', { c: ['flow', 'freshness', 'nature', 'freedom', 'calm'], s: ['restaurant', 'grocery', 'travel', 'pets', 'sports'], l: ['O', 'D'] }, (k) => {
    const body = leaf(2, 50, 74, 50, 0.72);
    const tail = poly([[62, 50], [98, 22], [98, 78]], k.r(4)).cut(circle(118, 50, 26));
    return k.make(body.add(tail), k.ar(-4, 50, 38, -60, 60, k.s, 'butt').add(circle(20, 44, 5)));
  }),

  sym('bird', 'a small bird', { c: ['freedom', 'joy', 'voice', 'nature', 'openness'], s: ['kids', 'travel', 'music', 'nonprofit', 'publishing', 'pets'], l: ['Q'] }, (k) => {
    const body = hull(40, 62, 30, 96, 34, 1.5 + k.r(3)).add(circle(27, 32, 18), poly([[12, 24], [0, 32], [13, 39]], k.r(2)));
    return k.make(body, k.cv('M36 56C42 72 62 74 72 56', k.s, k.s).add(circle(24, 29, 4.5)));
  }),

  sym('cat', 'a sitting cat', { c: ['calm', 'home', 'play', 'patience', 'freedom'], s: ['pets', 'kids', 'home-goods', 'publishing'], l: ['J', 'C'], fit: 'point' }, (k) => {
    const head = circle(44, 26, 18).add(poly([[27, 22], [27, 0], [44, 10]], k.r(3)), poly([[61, 22], [61, 0], [44, 10]], k.r(3)));
    const body = hull(44, 46, 14, 44, 72, 26);
    const tail = k.ar(48, 62, 32, -50, 90, k.s, 'round').add(rect(44, 89.5, 6, k.s));
    return k.fill(head.add(body)).add(tail);
  }),

  sym('dog', 'a dog', { c: ['trust', 'care', 'play', 'home', 'joy', 'protection'], s: ['pets', 'kids', 'security', 'insurance'], l: ['U'] }, (k) => {
    const head = hull(50, 38, 27, 50, 72, 19);
    const ear = hull(17, 24, 13, 12, 56, 13);
    const ears = ear.add(ear.flipX(50));
    const face = ellipse(50, 74, 10, 7).add(circle(39, 42, 4.5), circle(61, 42, 4.5));
    if (k.line) return k.o(head).add(k.o(ears).cut(head), face);
    return k.over(head.cut(face), ears);
  }),

  sym('horse', 'a horse', { c: ['strength', 'speed', 'freedom', 'heritage', 'ambition'], s: ['sports', 'farm', 'automotive', 'logistics', 'games'], l: ['N', 'H'], fit: 'point' }, (k) => {
    const head = poly([[64, 0], [74, 16], [90, 52], [94, 98], [32, 98], [48, 62], [22, 72], [6, 64], [3, 47], [52, 12]], [k.r(2), 6, 20, 0, 0, 10, 4, 5, 5, 3]);
    const mane = k.ln(100, 34, 72, 44, k.s, 'butt').add(k.ln(100, 56, 74, 64, k.s, 'butt'));
    return k.make(head, mane.add(circle(44, 32, 4.5)));
  }),

  sym('bee', 'a bee', { c: ['community', 'craft', 'energy', 'nature', 'sharing', 'building'], s: ['farm', 'grocery', 'sweets', 'kids', 'beauty', 'nonprofit'], l: ['B'] }, (k) => {
    const body = ellipse(50, 56, 23, 40);
    const bands = rect(0, 38, 100, k.s).add(rect(0, 38 + k.s * 2.4, 100, k.s));
    const wing = ellipse(21, 30, 22, 14).rotate(28);
    const wings = wing.add(wing.flipX(50));
    if (k.line) return k.o(body).add(bands.and(body), k.o(wings).cut(body));
    return k.over(body.cut(bands), wings);
  }),

  sym('butterfly', 'a butterfly', { c: ['transformation', 'beauty', 'freedom', 'joy', 'nature'], s: ['beauty', 'kids', 'mental-health', 'flowers', 'events', 'fashion'], l: ['B', 'M', 'X'] }, (k) => {
    const side = circle(25, 40, 24).add(circle(32, 74, 17));
    const wings = side.add(side.flipX(50));
    const body = rect(50 - k.s / 2, 20, k.s, 72, k.s / 2);
    const feelers = k.ln(50, 24, 38, 6, 7, 'round').add(k.ln(50, 24, 62, 6, 7, 'round'));
    const spots = circle(25, 40, 8).add(circle(75, 40, 8));
    if (k.line) return k.o(wings).add(body, feelers, circle(25, 40, 5), circle(75, 40, 5));
    return k.make(wings.add(body), spots, feelers);
  }),

  sym('snail', 'a snail', { c: ['patience', 'home', 'calm', 'time', 'journey'], s: ['kids', 'farm', 'mental-health', 'craft-goods', 'restaurant'], l: ['S', 'G', 'Q'] }, (k) => {
    const shell = circle(60, 40, 36);
    const coil = k.ar(60, 40, 18, 100, 360, k.s, 'butt');
    const foot = hull(20, 86, 12, 92, 92, 6).add(hull(20, 84, 12, 13, 66, 9));
    const horn = k.ln(11, 62, 5, 44, 7, 'round').add(k.ln(17, 62, 23, 44, 7, 'round'));
    return k.make(shell, coil).add(foot, horn);
  }),

  sym('fox', 'a fox', { c: ['discovery', 'play', 'speed', 'freedom', 'rebellion'], s: ['software', 'games', 'kids', 'design-studio', 'marketing'], l: ['V', 'W', 'Y'], fit: 'point' }, (k) => {
    const face = poly([[10, 0], [40, 24], [60, 24], [90, 0], [86, 40], [100, 56], [50, 100], [0, 56], [14, 40]], [k.r(3), 0, 0, k.r(3), 0, k.r(3), k.r(3), k.r(3), 0]);
    const cheeks = k.ln(20, 46, 46, 104, k.s, 'butt').add(k.ln(80, 46, 54, 104, k.s, 'butt'));
    return k.make(face, cheeks.add(circle(37, 44, 4.5), circle(63, 44, 4.5)));
  }),

  sym('owl', 'an owl', { c: ['knowledge', 'night', 'focus', 'guidance', 'patience'], s: ['education', 'publishing', 'consulting', 'kids-education', 'security', 'law'], l: ['O', 'M'], fit: 'flat' }, (k) => {
    const body = poly([[8, 2], [50, 16], [92, 2], [92, 58], [8, 58]]).add(circle(50, 58, 42)).and(rect(8, 0, 84, 100));
    const eyes = circle(30, 40, 15).add(circle(70, 40, 15));
    const pupils = circle(30, 40, 15 - k.s).add(circle(70, 40, 15 - k.s));
    const beak = poly([[42, 56], [58, 56], [50, 72]]);
    if (k.line) return k.o(body).add(k.o(eyes), beak);
    return body.cut(eyes, beak).add(pupils);
  }),

  sym('whale', 'a whale', { c: ['calm', 'strength', 'freedom', 'nature', 'journey'], s: ['travel', 'kids', 'nonprofit', 'logistics', 'data', 'publishing'], l: ['Q', 'J'] }, (k) => {
    const body = hull(36, 60, 34, 82, 50, 7);
    const flukes = leaf(84, 52, 100, 14, 0.62).add(leaf(84, 52, 60, 18, 0.62));
    return k.make(body.add(flukes), k.ar(36, 60, 21, 25, 150, k.s).add(circle(20, 50, 4.5)));
  }),

  sym('eye', 'an eye', { c: ['focus', 'discovery', 'clarity', 'trust', 'knowledge', 'protection'], s: ['security', 'photography', 'film', 'clinic', 'design-studio', 'data', 'ai'], l: ['O'] }, (k) => {
    const lid = leaf(1, 50, 99, 50, 0.64);
    if (k.line) return k.o(lid).add(circle(50, 50, 13));
    return lid.cut(circle(50, 50, 13 + k.s)).add(circle(50, 50, 13));
  }),

  sym('hand', 'an open hand', { c: ['care', 'craft', 'sharing', 'trust', 'community', 'openness'], s: ['nonprofit', 'clinic', 'craft-goods', 'beauty', 'cleaning', 'mental-health'], l: ['W', 'M'] }, (k) => {
    const g = Math.max(7, k.s * 0.8), w = (70 - g * 3) / 4;
    const tops = [16, 4, 9, 24];
    const fingers = merge(tops.map((y, i) => rect(28 + i * (w + g), y, w, 60, w / 2)));
    const palm = poly([[28, 54], [98, 54], [98, 74], [74, 98], [50, 98], [28, 78]], [0, 0, 8, 14, 14, 8]);
    const thumb = hull(30, 74, 9, 9, 48, 7.5);
    return k.fill(fingers.add(palm, thumb));
  }),

  sym('heart', 'a heart', { c: ['care', 'warmth', 'community', 'joy', 'trust', 'sharing'], s: ['nonprofit', 'clinic', 'events', 'pets', 'kids', 'sweets', 'mental-health'], l: ['V', 'M'] }, (k) =>
    k.fill(hull(28, 32, 26, 50, 92 - k.r(2), 1 + k.r(3)).add(hull(72, 32, 26, 50, 92 - k.r(2), 1 + k.r(3))))),

  sym('smile', 'a smile', { c: ['joy', 'play', 'care', 'openness', 'warmth'], s: ['kids', 'dental', 'retail', 'sweets', 'recruitment', 'general', 'clinic'], l: ['O', 'U'] }, (k) => {
    const eyes = rect(33 - k.s / 2, 28, k.s, 20, k.s / 2).add(rect(67 - k.s / 2, 28, k.s, 20, k.s / 2));
    return k.make(circle(50, 50, 48), eyes.add(k.ar(50, 50, 27, 25, 155, k.s, 'round')));
  }),

  sym('person', 'a person', { c: ['community', 'care', 'trust', 'guidance', 'openness'], s: ['recruitment', 'consulting', 'clinic', 'education', 'nonprofit', 'general'], l: ['I', 'A'] }, (k) => {
    const body = sector(50, 98, 40, 0, 180, 360);
    return k.disc(50, 27, 21).add(k.fill(body));
  }),

  sym('people', 'three people', { c: ['community', 'sharing', 'connection', 'trust', 'exchange'], s: ['recruitment', 'nonprofit', 'events', 'education', 'consulting', 'general'], l: ['M', 'W'] }, (k) => {
    const one = circle(50, 27, 21).add(sector(50, 98, 40, 0, 180, 360).move(0, 0)).cut(rect(0, 48.01, 100, 9.98));
    const front = one.fit(22, 22, 56, 76);
    const back = one.fit(0, 12, 40, 54).add(one.fit(60, 12, 40, 54));
    if (k.line) return k.o(front, k.s * 0.9).add(k.o(back, k.s * 0.9).cut(front));
    return k.over(front, back);
  }),

  sym('tooth', 'a tooth', { c: ['care', 'clarity', 'trust', 'strength', 'freshness'], s: ['dental', 'clinic', 'pharmacy', 'insurance'], l: ['M', 'W'] }, (k) => {
    const crown = rect(10, 4, 80, 56, 26).cut(circle(50, -10, 22));
    const roots = hull(30, 50, 17, 30, 92, 6).add(hull(70, 50, 17, 70, 92, 6));
    return k.make(crown.add(roots), k.ar(38, 34, 15, 175, 285));
  }),
];
