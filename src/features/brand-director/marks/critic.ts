/**
 * The critic: the checkable half of an art director's eye.
 *
 * It cannot tell whether a mark is a good idea, but it can tell whether it
 * survives being used — at 16px, in one colour, reversed, in a square avatar.
 * Every rule is from docs/brand-brain/research-marks.md §2 and is measured on
 * a 1-unit-per-pixel bitmap of the mark, because "does a 1.25px gap survive"
 * is a question about pixels, not about anchor points. The bitmap comes from
 * our own scanline fill, so one inspection costs a millisecond or two.
 */
import type { MarkReport } from '../core/contracts';
import type { Mark, MarkFamily } from '../core/types';
import { overlap, pathBox, rasterize, type Bitmap } from './pathData';

/** Families made of one repeated unit: the five-shape budget does not apply to them. */
const UNIT_FAMILIES: MarkFamily[] = ['grid', 'stripe', 'radial', 'tiles', 'echo', 'knot', 'fold'];
const PAD = 8;
const N = 100 + PAD * 2;
/** Smallest stroke and gap that survive at 16px, as a disc radius in units. Nominal rule is 8 wide; 6.5 allows for the bitmap. */
const R_MIN = 3.2;

export interface MarkMetrics {
  /** Ink ÷ bounding box. */
  mass: number;
  /** Separate pieces of ink. */
  pieces: number;
  holes: number;
  smallestHole: number;
  /** Share of the ink thinner than the 16px minimum. */
  thin: number;
  /** Narrow gaps, as a share of the ink. */
  tight: number;
  aspect: number;
  /** Long side of the ink, 0–100. */
  reach: number;
  /** Edge pixels ÷ √ink: how busy the outline is. */
  busy: number;
  /** Closest plain shape and how close, 0–1. */
  plain: { name: string; match: number };
  /** Centre of mass off the box centre, ÷ size. */
  lean: number;
}

/** Two-pass chamfer distance to the nearest pixel where `src` is 0. */
export function distance(src: Uint8Array, n: number): Float32Array {
  const INF = 1e6, A = 1, B = Math.SQRT2;
  const d = new Float32Array(n * n);
  for (let i = 0; i < d.length; i++) d[i] = src[i] ? INF : 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      if (!d[i]) continue;
      let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + A);
      if (y > 0) {
        v = Math.min(v, d[i - n] + A);
        if (x > 0) v = Math.min(v, d[i - n - 1] + B);
        if (x < n - 1) v = Math.min(v, d[i - n + 1] + B);
      }
      d[i] = v;
    }
  }
  for (let y = n - 1; y >= 0; y--) {
    for (let x = n - 1; x >= 0; x--) {
      const i = y * n + x;
      if (!d[i]) continue;
      let v = d[i];
      if (x < n - 1) v = Math.min(v, d[i + 1] + A);
      if (y < n - 1) {
        v = Math.min(v, d[i + n] + A);
        if (x < n - 1) v = Math.min(v, d[i + n + 1] + B);
        if (x > 0) v = Math.min(v, d[i + n - 1] + B);
      }
      d[i] = v;
    }
  }
  return d;
}

/** Pixels of `src` that no disc of radius `r` lying wholly inside `src` can reach. */
function unreachable(src: Uint8Array, n: number, r: number): number {
  const inside = distance(src, n);
  // Pixels at the bitmap edge count as "inside" for the background test, so pad distances there.
  const far = new Uint8Array(n * n);
  for (let i = 0; i < far.length; i++) far[i] = src[i] && inside[i] >= r ? 0 : 1;
  const toCore = distance(far, n);
  let lost = 0;
  for (let i = 0; i < far.length; i++) if (src[i] && toCore[i] > r + 0.75) lost++;
  return lost;
}

function components(src: Uint8Array, n: number, value: number): Array<{ size: number; edge: boolean }> {
  const seen = new Uint8Array(n * n);
  const out: Array<{ size: number; edge: boolean }> = [];
  const stack: number[] = [];
  for (let s = 0; s < src.length; s++) {
    if (seen[s] || src[s] !== value) continue;
    let size = 0, edge = false;
    stack.push(s);
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      size++;
      const x = i % n, y = (i - x) / n;
      if (x === 0 || y === 0 || x === n - 1 || y === n - 1) edge = true;
      if (x > 0 && !seen[i - 1] && src[i - 1] === value) { seen[i - 1] = 1; stack.push(i - 1); }
      if (x < n - 1 && !seen[i + 1] && src[i + 1] === value) { seen[i + 1] = 1; stack.push(i + 1); }
      if (y > 0 && !seen[i - n] && src[i - n] === value) { seen[i - n] = 1; stack.push(i - n); }
      if (y < n - 1 && !seen[i + n] && src[i + n] === value) { seen[i + n] = 1; stack.push(i + n); }
    }
    out.push({ size, edge });
  }
  return out;
}

type Plain = (u: number, v: number) => boolean;
/** Plain shapes in a unit box (u, v from −1 to 1). A mark that is nearly one of these is not a mark yet. */
const PLAIN: Record<string, Plain> = {
  circle: (u, v) => u * u + v * v <= 1,
  square: () => true,
  'rounded square': (u, v) => {
    const a = Math.abs(u), b = Math.abs(v), r = 0.48, k = 1 - r;
    return a <= k || b <= k || (a - k) ** 2 + (b - k) ** 2 <= r * r;
  },
  triangle: (u, v) => Math.abs(u) <= (v + 1) / 2,
  diamond: (u, v) => Math.abs(u) + Math.abs(v) <= 1,
  hexagon: (u, v) => Math.abs(v) <= 0.866 && Math.abs(u) + Math.abs(v) * 0.577 <= 1,
};

function plainMatch(bm: Bitmap, filled: Uint8Array): { name: string; match: number; inkMatch: number } {
  const { n, x0, y0, x1, y1 } = bm;
  const cx = (x0 + x1 + 1) / 2, cy = (y0 + y1 + 1) / 2, hw = (x1 - x0 + 1) / 2, hh = (y1 - y0 + 1) / 2;
  let best = { name: '', match: 0, inkMatch: 0 };
  for (const [name, fn] of Object.entries(PLAIN)) {
    let and = 0, or = 0, andInk = 0, orInk = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const p = fn((x + 0.5 - cx) / hw, (y + 0.5 - cy) / hh) ? 1 : 0;
        const f = filled[y * n + x], k = bm.data[y * n + x];
        if (p | f) or++;
        if (p & f) and++;
        if (p | k) orInk++;
        if (p & k) andInk++;
      }
    }
    const m = or ? and / or : 0;
    if (m > best.match) best = { name, match: m, inkMatch: orInk ? andInk / orInk : 0 };
  }
  return best;
}

export function measure(d: string): MarkMetrics | null {
  const bm = rasterize(d, N, [-PAD, -PAD, N]);
  if (bm.ink < 40) return null;
  const { n, data } = bm;
  const w = bm.x1 - bm.x0 + 1, h = bm.y1 - bm.y0 + 1;
  const inv = new Uint8Array(n * n);
  for (let i = 0; i < inv.length; i++) inv[i] = data[i] ? 0 : 1;
  const ink = components(data, n, 1).filter((c) => c.size >= 5);
  const bg = components(data, n, 0).filter((c) => !c.edge);
  const holes = bg.filter((c) => c.size >= 3);
  // The silhouette: ink plus everything it encloses.
  const filled = new Uint8Array(data);
  if (holes.length) {
    const outside = new Uint8Array(n * n);
    const stack = [0];
    outside[0] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % n, y = (i - x) / n;
      for (const j of [x > 0 ? i - 1 : -1, x < n - 1 ? i + 1 : -1, y > 0 ? i - n : -1, y < n - 1 ? i + n : -1]) {
        if (j >= 0 && !outside[j] && !data[j]) { outside[j] = 1; stack.push(j); }
      }
    }
    for (let i = 0; i < filled.length; i++) if (!outside[i]) filled[i] = 1;
  }
  let edge = 0, sx = 0, sy = 0;
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      const i = y * n + x;
      if (!data[i]) continue;
      sx += x; sy += y;
      if (!data[i - 1] || !data[i + 1] || !data[i - n] || !data[i + n]) edge++;
    }
  }
  const thin = unreachable(data, n, R_MIN) / bm.ink;
  // Gaps only matter between pieces of the mark, so the background is tested inside the mark's own box.
  const gapSrc = new Uint8Array(inv);
  const tightAll = unreachableWithin(gapSrc, n, R_MIN, bm);
  const plain = plainMatch(bm, filled);
  // A plain ring is as bare as a plain disc: one centred hole that is itself a plain shape.
  let bareRing = false;
  if (holes.length === 1 && ink.length === 1 && plain.match > 0.9) {
    const hb: Bitmap = { data: new Uint8Array(n * n), n, ink: 0, x0: n, y0: n, x1: -1, y1: -1 };
    for (let y = bm.y0; y <= bm.y1; y++) {
      for (let x = bm.x0; x <= bm.x1; x++) {
        const i = y * n + x;
        if (filled[i] && !data[i]) {
          hb.data[i] = 1; hb.ink++;
          if (x < hb.x0) hb.x0 = x;
          if (x > hb.x1) hb.x1 = x;
          if (y < hb.y0) hb.y0 = y;
          if (y > hb.y1) hb.y1 = y;
        }
      }
    }
    const off = Math.hypot((hb.x0 + hb.x1) / 2 - (bm.x0 + bm.x1) / 2, (hb.y0 + hb.y1) / 2 - (bm.y0 + bm.y1) / 2);
    bareRing = hb.ink > 0 && off < 5 && plainMatch(hb, hb.data).match > 0.9;
  }
  return {
    mass: bm.ink / (w * h),
    pieces: ink.length,
    holes: holes.length,
    smallestHole: holes.length ? Math.min(...holes.map((c) => c.size)) : Infinity,
    thin,
    tight: tightAll / bm.ink,
    aspect: w / h,
    reach: Math.max(w, h),
    busy: edge / Math.sqrt(bm.ink),
    plain: { name: bareRing ? `${plain.name} ring` : plain.name, match: bareRing ? plain.match : holes.length || ink.length > 1 ? Math.min(plain.match, plain.inkMatch + 0.02) : plain.match },
    lean: Math.hypot(sx / bm.ink - (bm.x0 + bm.x1 + 1) / 2, sy / bm.ink - (bm.y0 + bm.y1 + 1) / 2) / Math.max(w, h),
  };
}

function unreachableWithin(bg: Uint8Array, n: number, r: number, bm: Bitmap): number {
  const inside = distance(bg, n);
  const far = new Uint8Array(n * n);
  for (let i = 0; i < far.length; i++) far[i] = bg[i] && inside[i] >= r ? 0 : 1;
  const toCore = distance(far, n);
  let lost = 0;
  for (let y = bm.y0; y <= bm.y1; y++) {
    for (let x = bm.x0; x <= bm.x1; x++) {
      const i = y * n + x;
      if (bg[i] && toCore[i] > r + 0.75) lost++;
    }
  }
  return lost;
}

const band = (v: number, lo: number, hi: number, soft: number): number => (v < lo ? Math.max(0, 1 - (lo - v) / soft) : v > hi ? Math.max(0, 1 - (v - hi) / soft) : 1);

export interface Turning {
  /** 3, 4 or 5 when the drawing looks the same after that many equal turns; else 0. */
  fold: number;
  /** How closely it matches its own best mirror image, 0–1. */
  mirror: number;
  /** How closely it matches itself turned, 0–1. */
  turn: number;
  /** How far, in share of one arm's sector, the arms bend sideways between their root and their tip. */
  hook: number;
}

/**
 * Does the drawing spin? A form with arms that turns onto itself but has no
 * mirror image is a pinwheel, and a pinwheel with bent arms is a hooked cross
 * or a triskele — shapes this product must never hand to a client, whatever
 * letter or symbol they happened to be built from. Measured on pixels, so it
 * holds for every recipe, present and future.
 */
export function turning(d: string): Turning {
  const b = pathBox(d);
  const S = 64, size = Math.max(b.w, b.h) * 1.08 || 1;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const bm = rasterize(d, S, [cx - size / 2, cy - size / 2, size]);
  const none: Turning = { fold: 0, mirror: 1, turn: 0, hook: 0 };
  if (bm.ink < 30) return none;
  const px = bm.data;
  // Turn about the centre of the ink, not of the box: a three-armed form does not sit in the middle of its box.
  let mx = 0, my = 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (px[y * S + x]) { mx += x + 0.5; my += y + 0.5; }
  const ox = mx / bm.ink, oy = my / bm.ink;
  // 2×2 matrix applied about the centre; returns intersection-over-union with the original.
  const match = (m00: number, m01: number, m10: number, m11: number): number => {
    let inter = 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      if (!px[y * S + x]) continue;
      const dx = x + 0.5 - ox, dy = y + 0.5 - oy;
      const u = Math.floor(ox + m00 * dx + m01 * dy), v = Math.floor(oy + m10 * dx + m11 * dy);
      if (u >= 0 && v >= 0 && u < S && v < S && px[v * S + u]) inter++;
    }
    return inter / (2 * bm.ink - inter);
  };
  let fold = 0, turn = 0;
  for (const k of [4, 3, 5]) {
    const a = (2 * Math.PI) / k, t = match(Math.cos(a), -Math.sin(a), Math.sin(a), Math.cos(a));
    if (t > 0.74 && t > turn) { fold = k; turn = t; }
  }
  if (!fold) return none;
  let mirror = 0;
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 36; // the mirror line's angle; reflection matrix uses 2a
    mirror = Math.max(mirror, match(Math.cos(2 * a), Math.sin(2 * a), Math.sin(2 * a), -Math.cos(2 * a)));
  }
  // Where each arm points near the centre and near its tip, folded onto one sector.
  let rMax = 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (px[y * S + x]) rMax = Math.max(rMax, Math.hypot(x + 0.5 - ox, y + 0.5 - oy));
  const sum = [[0, 0], [0, 0]];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (!px[y * S + x]) continue;
    const dx = x + 0.5 - ox, dy = y + 0.5 - oy, r = Math.hypot(dx, dy) / rMax;
    const band = r > 0.2 && r < 0.5 ? 0 : r > 0.72 ? 1 : -1;
    if (band < 0) continue;
    const a = Math.atan2(dy, dx) * fold;
    sum[band][0] += Math.cos(a); sum[band][1] += Math.sin(a);
  }
  let diff = Math.atan2(sum[1][1], sum[1][0]) - Math.atan2(sum[0][1], sum[0][0]);
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  return { fold, mirror, turn, hook: Math.abs(diff) / (2 * Math.PI) };
}

export function inspectMark(mark: Mark): MarkReport {
  const problems: string[] = [];
  const m = mark.d ? measure(mark.d) : null;
  if (!m) return { pass: false, score: 0, problems: ['There is almost nothing drawn.'] };
  let fail = false;
  const bad = (msg: string) => { problems.push(msg); fail = true; };
  const unit = UNIT_FAMILIES.includes(mark.family);
  const lineLike = mark.weight > 0 && mark.weight < 0.165;

  if (m.reach < 88) bad('It does not fill its box.');
  if (m.mass < 0.11) bad('Too thin: it would disappear at small sizes.');
  if (m.mass > 0.88) bad('Too heavy: it reads as a blot.');
  if (m.aspect < 0.58 || m.aspect > 1.5) bad(m.aspect < 1 ? 'Too tall and narrow for a square avatar.' : 'Too wide for a square avatar.');
  if (!unit && m.pieces > 5) bad(`It is made of ${m.pieces} separate pieces; five is the most a mark can carry.`);
  if (unit && m.pieces > 26) bad(`It is made of ${m.pieces} pieces, which is too many to read.`);
  if (m.thin > 0.16) bad('Parts of it are too thin to survive at 16 pixels.');
  const small = mark.small ? measure(mark.small) : null;
  if (m.tight > 0.07) {
    if (!small) bad('Its gaps close up at 16 pixels and it has no simpler small version.');
    else if (small.tight > 0.07 || small.thin > 0.16) bad('Even its small version closes up at 16 pixels.');
    else problems.push('Needs its small version under 24 pixels.');
  }
  if (m.smallestHole < 26 && !small) bad('A small opening fills in when the mark is reversed out of a dark ground.');
  if (m.plain.match > 0.9) bad(`It is too close to a plain ${m.plain.name}.`);
  if (m.busy > 30) bad('The outline is too busy.');
  // A woven knot is judged by its silhouette: the breaks that show which band passes over are not arms.
  const spin = turning(mark.family === 'knot' && mark.small ? mark.small : mark.d);
  if (spin.fold && spin.mirror < spin.turn - 0.1) bad('Its arms all turn the same way. A spinning form like this can be read as a hooked cross or a triskele.');

  const massScore = lineLike ? band(m.mass, 0.14, 0.34, 0.14) : band(m.mass, 0.33, 0.7, 0.24);
  const score =
    0.2 +
    0.8 *
      (0.24 * massScore +
        0.18 * band(m.thin, 0, 0.035, 0.14) +
        0.16 * band(m.tight, 0, 0.02, 0.07) +
        0.12 * band(m.aspect, 0.74, 1.22, 0.3) +
        0.12 * band(m.plain.match, 0, 0.72, 0.2) +
        0.1 * band(m.busy, 0, 17, 14) +
        0.08 * band(m.lean, 0, 0.07, 0.12));
  if (m.lean > 0.16) problems.push('It sits off-centre in its box.');
  return { pass: !fail, score: fail ? Math.min(0.3, score * 0.4) : Math.round(score * 1000) / 1000, problems };
}

/** A small bitmap for telling two marks apart at a glance. */
export function fingerprint(d: string): Bitmap {
  return rasterize(d, 36, [0, 0, 100]);
}
/** 0 different … 1 the same drawing. */
export const likeness = (a: Bitmap, b: Bitmap): number => overlap(a, b);
