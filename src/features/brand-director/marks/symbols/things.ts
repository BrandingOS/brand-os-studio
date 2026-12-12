/** Movement, safekeeping and things worn. Where two strands cross, one passes under with a gap. */
import { circle, ellipse, leaf, merge, path, poly, polar, rect, sector, type Shape } from '../../core/geo';
import { hull, sym } from './kit';

export const THINGS = [
  sym('path', 'a way to a place', { c: ['journey', 'guidance', 'future', 'discovery', 'place', 'focus'], s: ['travel', 'logistics', 'consulting', 'automotive', 'real-estate', 'recruitment'], l: ['J', 'P'] }, (k) => {
    const pin = hull(64, 30, 28, 64, 78 - k.r(2), 1 + k.r(3));
    const steps = circle(46, 92, 7).add(circle(25, 84, 6.5), circle(10, 68, 6));
    return k.make(pin, circle(64, 30, 11), steps);
  }),

  sym('arrow', 'an arrow', { c: ['growth', 'ambition', 'speed', 'future', 'guidance', 'focus'], s: ['fintech', 'consulting', 'logistics', 'marketing', 'recruitment', 'accounting'], l: ['A', 'V', 'L'], fit: 'point' }, (k) => {
    const w = k.line ? k.s : 17;
    const head = k.pl([[26, 4 + w / 2], [96 - w / 2, 4 + w / 2], [96 - w / 2, 74]], w, false, 'butt');
    const reach = 96 - w - Math.max(7, k.s) * 1.2;
    const shaft = k.ln(8, 92, reach, 100 - reach, w, 'butt');
    return head.add(shaft);
  }),

  sym('wheel', 'a wheel', { c: ['speed', 'journey', 'rhythm', 'building', 'transformation', 'craft'], s: ['automotive', 'logistics', 'sports', 'manufacturing', 'travel'], l: ['O'] }, (k) => {
    const w = Math.max(8, k.s);
    const spokes = merge(Array.from({ length: 5 }, (_, i) => {
      const [x, y] = polar(50, 50, 42, -90 + i * 72);
      return k.ln(50, 50, x, y, w, 'butt');
    }));
    return circle(50, 50, 48).cut(circle(50, 50, 48 - w - 1)).add(circle(50, 50, 14), spokes);
  }),

  sym('wing', 'a wing', { c: ['freedom', 'speed', 'ambition', 'protection', 'transformation'], s: ['travel', 'logistics', 'sports', 'automotive', 'fashion', 'insurance'], l: ['E', 'F'], solidOnly: true }, (k) => {
    const f1 = k.cv('M12 32C40 50 76 38 99 2', 30, 1, 'butt');
    const f2 = k.cv('M12 57C36 70 62 62 82 36', 26, 1, 'butt');
    const f3 = k.cv('M14 78C32 88 50 82 62 64', 22, 1, 'butt');
    return k.over(f1, k.over(f2, f3)).add(ellipse(15, 54, 14, 39).rotate(-6));
  }),

  sym('boat', 'a paper boat', { c: ['journey', 'play', 'discovery', 'freedom', 'craft'], s: ['travel', 'kids', 'logistics', 'publishing', 'design-studio', 'sports'], l: ['A', 'V'], fit: 'point' }, (k) => {
    const hullShape = poly([[2, 52], [98, 52], [76, 90], [24, 90]], [k.r(3), k.r(3), k.r(5), k.r(5)]);
    const peak = poly([[26, 52 - k.s], [50, 8], [74, 52 - k.s]], k.r(3));
    return k.fill(hullShape).add(k.fill(peak));
  }),

  sym('rocket', 'a rocket', { c: ['ambition', 'speed', 'future', 'growth', 'energy', 'discovery'], s: ['software', 'ai', 'marketing', 'fintech', 'kids-education', 'games'], l: ['A', 'I'], fit: 'point' }, (k) => {
    const body = leaf(50, 0, 50, 110, 0.44).and(rect(0, 0, 100, 74));
    const fin = poly([[34, 46], [10, 82], [34, 74]], k.r(3));
    const fins = fin.add(fin.flipX(50));
    const fire = hull(50, 98 - k.r(2), 0.5 + k.r(2), 50, 74 + k.s + 5, 7);
    return k.make(body.add(fins), circle(50, 36, 8.5), fire);
  }),

  sym('anchor', 'an anchor', { c: ['trust', 'strength', 'calm', 'heritage', 'protection', 'place'], s: ['travel', 'logistics', 'hotel', 'insurance', 'restaurant', 'fashion'], l: ['T', 'J', 'U'] }, (k) => {
    const w = Math.max(9, k.s) + 1;
    const top = circle(50, 14, 13).cut(circle(50, 14, 5));
    const post = rect(50 - w / 2, 24, w, 70).add(rect(28, 34, 44, w, k.r(w / 2)));
    const arms = k.ar(50, 54, 38, 15, 165, w, 'butt');
    const fluke = poly([[98, 46], [98, 72], [74, 64]], k.r(2));
    return top.add(post, arms, fluke, fluke.flipX(50));
  }),

  sym('flag', 'a flag', { c: ['ambition', 'place', 'guidance', 'community', 'heritage', 'voice'], s: ['sports', 'travel', 'nonprofit', 'events', 'education', 'consulting'], l: ['P', 'F'], fit: 'flat' }, (k) => {
    const pole = rect(8, 2, k.s + 1, 96, k.r(4));
    const cloth = path(`M${9 + k.s * 2} 10C40 0 58 22 94 10L94 58C58 70 40 48 ${9 + k.s * 2} 58Z`);
    return pole.add(k.fill(cloth));
  }),

  sym('shield', 'a shield', { c: ['protection', 'trust', 'strength', 'heritage', 'care'], s: ['security', 'insurance', 'bank', 'law', 'clinic', 'software'], l: ['U', 'V', 'D'] }, (k) => {
    const outer = path('M8 6L92 6L92 46C92 72 74 88 50 98C26 88 8 72 8 46Z');
    if (k.line) return k.o(outer).add(k.inset(outer, k.s * 2.2));
    return outer.cut(k.inset(outer, k.s)).add(k.inset(outer, k.s * 2));
  }),

  sym('lock', 'a padlock', { c: ['protection', 'trust', 'strength', 'focus'], s: ['security', 'software', 'bank', 'fintech', 'data', 'insurance'], l: ['A', 'O'], fit: 'flat' }, (k) => {
    const w = Math.max(10, k.s + 1);
    const body = rect(12, 44, 76, 54, 4 + k.r(8));
    const loop = sector(50, 30, 28, 28 - w, 180, 360).add(rect(22, 30, w, 16), rect(78 - w, 30, w, 16));
    const hole = circle(50, 66, 7).add(rect(46.5, 66, 7, 16, k.r(3)));
    return k.make(body, hole, loop);
  }),

  sym('knot', 'a knot', { c: ['connection', 'strength', 'trust', 'craft', 'patience', 'community'], s: ['craft-goods', 'events', 'nonprofit', 'consulting', 'fashion', 'sports'], l: ['E', 'L', 'Q'], solidOnly: true }, (k) => {
    const w = 15;
    const rope = k.cv('M0 90C40 90 80 72 80 42C80 12 20 12 20 42C20 72 60 90 100 90', w, w, 'butt');
    const over = 'M28 84C38 81 46 77 56 70';
    return rope.cut(k.cv(over, w + 2 * k.s, w + 2 * k.s, 'butt')).add(k.cv(over, w, w, 'butt')).and(rect(3, 0, 94, 100));
  }),

  sym('link', 'two linked rings', { c: ['connection', 'trust', 'exchange', 'community', 'strength', 'sharing'], s: ['software', 'consulting', 'logistics', 'recruitment', 'nonprofit', 'fintech'], l: ['O', 'B'] }, (k) => {
    const w = k.line ? k.s : 13, r = 27;
    const ringAt = (x: number, grow = 0): Shape => circle(x, 50, r + w / 2 + grow).cut(circle(x, 50, r - w / 2 - grow));
    const a = ringAt(33.5), b = ringAt(66.5);
    return a.cut(ringAt(66.5, k.s).and(rect(0, 50, 100, 50))).add(b.cut(ringAt(33.5, k.s).and(rect(0, 0, 100, 50))));
  }),

  sym('orbit', 'a planet and its ring', { c: ['future', 'discovery', 'focus', 'rhythm', 'balance', 'ambition'], s: ['ai', 'software', 'data', 'education', 'games', 'energy'], l: ['O', 'Q'] }, (k) => {
    const w = Math.max(8, k.s);
    const globe = circle(50, 50, 25);
    const loop = ellipse(50, 50, 48, 17).cut(ellipse(50, 50, 48 - w, 17 - w));
    const front = loop.and(rect(0, 50, 100, 50)), back = loop.and(rect(0, 0, 100, 50));
    const halo = ellipse(50, 50, 48 + k.s, 17 + k.s).cut(ellipse(50, 50, 48 - w - k.s, Math.max(1, 17 - w - k.s))).and(rect(0, 50, 100, 50));
    return k.fill(globe).cut(halo).add(front, back.cut(circle(50, 50, 25 + k.s))).rotate(-22, 50, 50);
  }),

  sym('ring', 'a ring with a stone', { c: ['beauty', 'trust', 'craft', 'indulgence', 'heritage', 'connection'], s: ['jewellery', 'events', 'fashion', 'craft-goods'], l: ['O', 'Q'], fit: 'point' }, (k) => {
    const w = Math.max(9, k.s) + 1;
    const band = circle(50, 64, 34).cut(circle(50, 64, 34 - w));
    const stone = poly([[36, 2], [64, 2], [76, 15], [50, 40], [24, 15]], k.r(2));
    return k.over(k.fill(stone), band);
  }),

  sym('gem', 'a cut stone', { c: ['beauty', 'precision', 'indulgence', 'clarity', 'craft', 'strength'], s: ['jewellery', 'fashion', 'fintech', 'beauty', 'games', 'fragrance'], l: ['V', 'Y'], fit: 'point' }, (k) => {
    const stone = poly([[24, 8], [76, 8], [98, 36], [50, 96], [2, 36]], k.r(3));
    const facets = rect(0, 36 - k.s / 2, 100, k.s).add(k.pl([[30, 36], [50, 70], [70, 36]], k.s, false, 'butt'));
    return k.make(stone, facets);
  }),

  sym('crown', 'a crown', { c: ['ambition', 'heritage', 'strength', 'indulgence', 'trust', 'beauty'], s: ['jewellery', 'hotel', 'fashion', 'games', 'drinks', 'events'], l: ['M', 'W'], fit: 'point' }, (k) => {
    const top = poly([[8, 70], [3, 24], [29, 46], [50, 10], [71, 46], [97, 24], [92, 70]], [0, k.r(3), 0, k.r(3), 0, k.r(3), 0]);
    const band = rect(8, 70 + k.s, 84, 96 - 70 - k.s, k.r(4));
    return k.fill(top).add(band);
  }),

  sym('needle', 'a needle and thread', { c: ['craft', 'precision', 'patience', 'care', 'building'], s: ['fashion', 'craft-goods', 'clinic', 'interiors', 'design-studio'], l: ['I', 'J', 'S'], fit: 'point' }, (k) => {
    const pin = hull(44, 14, 12, 26, 98, 0.6 + k.r(2)).cut(rect(40.5, 5, 7, 20, 3.5).rotate(12, 44, 14));
    const yarn = k.cv('M44 14C74 6 92 30 76 48C62 62 60 80 84 94', 8, 8, 'round');
    return pin.add(yarn);
  }),

  sym('thread', 'a spool of thread', { c: ['craft', 'connection', 'patience', 'heritage', 'building'], s: ['fashion', 'craft-goods', 'interiors', 'design-studio', 'manufacturing'], l: ['I', 'H'], fit: 'flat' }, (k) => {
    const g = Math.max(7, k.s * 0.85);
    const ends = rect(14, 2, 72, 15, k.r(5)).add(rect(14, 83, 72, 15, k.r(5)));
    const core = rect(24, 17, 52, 66);
    const wraps = merge([0, 1, 2].map((i) => k.ln(20, 40 + i * (g * 2.2), 80, 26 + i * (g * 2.2), g, 'butt')));
    return k.make(core.add(ends), wraps.and(core));
  }),

  sym('button', 'a button', { c: ['craft', 'simplicity', 'connection', 'play', 'care'], s: ['fashion', 'craft-goods', 'kids', 'design-studio', 'retail'], l: ['O'] }, (k) => {
    const holes = merge([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => circle(50 + x * 11, 50 + y * 11, 6)));
    if (k.line) return circle(50, 50, 48).cut(circle(50, 50, 48 - k.s)).add(holes);
    return circle(50, 50, 48).cut(circle(50, 50, 39).cut(circle(50, 50, 39 - k.s)), holes);
  }),

  sym('shirt', 'a T-shirt', { c: ['simplicity', 'play', 'community', 'craft', 'freedom'], s: ['fashion', 'retail', 'sports', 'cleaning', 'kids', 'marketing'], l: ['T', 'Y'], fit: 'flat' }, (k) => {
    const tee = poly([[30, 4], [70, 4], [98, 24], [86, 46], [74, 38], [74, 96], [26, 96], [26, 38], [14, 46], [2, 24]], [0, 0, k.r(4), k.r(3), 0, k.r(5), k.r(5), 0, k.r(3), k.r(4)]);
    return k.fill(tee.cut(circle(50, 2, 14)));
  }),
];
