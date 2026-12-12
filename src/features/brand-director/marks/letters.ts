/**
 * An original modular alphabet, drawn as geometry in three construction systems.
 *
 *   block   squares and quarter discs on a small grid — round outside, square inside
 *   stroke  one constant-width line built from straight pieces and true circle arcs
 *   cut     a heavy host shape; the letter is what one or two cuts leave behind
 *
 * No font is involved, so a mark made from these belongs to nobody else's
 * typeface, and every letter of one system shares one stroke, one gap and one
 * radius — the rule that separates a drawn mark from a typed one.
 *
 * Every letter stands on y = 100 with its top at y = 0 and its left edge at x = 0.
 */
import { arc, circle, line, path, poly, rect, ring, stroke, type Cap, type Pt, type Shape } from '../core/geo';
import { roundCorners, roundedLoop } from './shapeKit';

export type LetterSystem = 'block' | 'stroke' | 'cut';
export type CutHost = 'square' | 'squircle' | 'circle' | 'arch';
export const LETTER_SYSTEMS: LetterSystem[] = ['block', 'stroke', 'cut'];
export const CUT_HOSTS: CutHost[] = ['squircle', 'square', 'circle', 'arch'];

export interface LetterOptions {
  /** 0 light … 1 heavy. Default 0.5. */
  weight?: number;
  /** 0 hard corners and flat ends … 1 fully soft. Default 0.6. */
  soft?: number;
  /** Degrees of forward lean, 0–14. */
  slant?: number;
  /** Cut system only: the solid the letter is cut from. */
  host?: CutHost;
  /** Stroke system only: the exact line width, 6–26. Overrides `weight`. */
  stroke?: number;
  /** Stroke system only: draw the same skeleton this much wider (for breaks where two letters cross). */
  halo?: number;
  /** Stroke system only: leave out the crossbar (A, H) or the middle arm (E, F) so something else can take its place. */
  open?: boolean;
}
export interface Letter {
  shape: Shape;
  width: number;
  /** The width of the strokes (block, stroke) or of the cuts (cut), in units of a 100-high letter. */
  stroke: number;
  system: LetterSystem;
  /** The corner radius used, in the same units. */
  radius: number;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const cache = new Map<string, Letter | null>();

export const isLetter = (ch: string): boolean => /^[A-Z]$/.test(ch);

/** A–Z from any first character: accents are dropped, anything else gives ''. */
export function plainLetter(ch: string): string {
  const c = (ch ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').charAt(0).toUpperCase();
  return isLetter(c) ? c : '';
}

export function drawLetter(ch: string, system: LetterSystem, o: LetterOptions = {}): Letter | null {
  const c = plainLetter(ch);
  if (!c) return null;
  const weight = clamp(o.weight ?? 0.5), soft = clamp(o.soft ?? 0.6), slant = clamp(o.slant ?? 0, 0, 14);
  const key = `${c}|${system}|${weight.toFixed(3)}|${soft.toFixed(3)}|${slant}|${o.host ?? ''}|${o.stroke ?? ''}|${o.halo ?? ''}|${o.open ? 1 : 0}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  let out: Letter | null = null;
  try {
    out = system === 'block' ? block(c, weight, soft) : system === 'stroke' ? strokeLetter(c, o.stroke ?? lerp(9, 21, weight), soft, o.halo ?? 0, !!o.open) : cut(c, weight, soft, o.host ?? 'squircle');
    if (out && slant) {
      const s = out.shape.skewX(-slant, 0, 100);
      const b = s.box;
      out = { ...out, shape: s.move(-b.x, 0), width: b.w };
    }
    if (out && out.shape.empty) out = null;
  } catch {
    out = null;
  }
  if (cache.size > 600) cache.clear();
  cache.set(key, out);
  return out;
}

/* ── block ─────────────────────────────────────────────────────────── */

/**
 * Rows are stroke · counter · stroke · counter · stroke. Cells: # full, . empty,
 * a b c d = full with its top-left / top-right / bottom-right / bottom-left
 * corner turned into a quarter disc.
 */
type Grid = { cols: (w: number, cw: number) => number[]; rows: string[] };
const std = (w: number, cw: number): number[] => [w, cw, w];
const GRID: Record<string, Grid> = {
  A: { cols: std, rows: ['a#b', '#.#', '###', '#.#', '#.#'] },
  B: { cols: std, rows: ['##b', '#.#', '###', '#.#', '##c'] },
  C: { cols: std, rows: ['a##', '#..', '#..', '#..', 'd##'] },
  D: { cols: std, rows: ['##b', '#.#', '#.#', '#.#', '##c'] },
  E: { cols: (w, cw) => [w, cw * 0.8, w * 0.72], rows: ['###', '#..', '##.', '#..', '###'] },
  F: { cols: (w, cw) => [w, cw * 0.8, w * 0.72], rows: ['###', '#..', '##.', '#..', '#..'] },
  G: { cols: (w, cw) => [w, cw * 0.5, cw * 0.6, w], rows: ['a###', '#...', '#.##', '#..#', 'd##c'] },
  H: { cols: std, rows: ['#.#', '#.#', '###', '#.#', '#.#'] },
  I: { cols: (w) => [w * 0.44, w, w * 0.44], rows: ['###', '.#.', '.#.', '.#.', '###'] },
  J: { cols: (w, cw) => [w * 0.9, cw * 0.8, w], rows: ['..#', '..#', '..#', '#.#', 'd#c'] },
  L: { cols: (w, cw) => [w, cw * 0.8, w * 0.7], rows: ['#..', '#..', '#..', '#..', '###'] },
  M: { cols: (w, cw) => [w, cw * 0.66, w, cw * 0.66, w], rows: ['a###b', '#.#.#', '#.#.#', '#.#.#', '#.#.#'] },
  O: { cols: std, rows: ['a#b', '#.#', '#.#', '#.#', 'd#c'] },
  P: { cols: std, rows: ['##b', '#.#', '##c', '#..', '#..'] },
  Q: { cols: (w, cw) => [w, cw, w, w * 0.5], rows: ['a#b.', '#.#.', '#.#.', '#.#.', 'd###'] },
  R: { cols: std, rows: ['##b', '#.#', '##c', '#..', '#..'] },
  S: { cols: std, rows: ['a##', '#..', 'd#b', '..#', '##c'] },
  T: { cols: (w, cw) => [(w + cw) / 2, w, (w + cw) / 2], rows: ['###', '.#.', '.#.', '.#.', '.#.'] },
  U: { cols: std, rows: ['#.#', '#.#', '#.#', '#.#', 'd#c'] },
  W: { cols: (w, cw) => [w, cw * 0.66, w, cw * 0.66, w], rows: ['#.#.#', '#.#.#', '#.#.#', '#.#.#', 'd###c'] },
};

function block(ch: string, weight: number, soft: number): Letter {
  const w = lerp(20, 27, weight);
  const c = (100 - 3 * w) / 2;
  const cw = Math.max(c * 1.4, 15);
  const W = 2 * w + cw;
  // Hard schools get pure blocks; everyone else gets the quarter disc that names the system.
  const big = soft < 0.12 ? 0 : w * lerp(0.62, 1, clamp((soft - 0.12) / 0.6));
  const minor = Math.max(0, soft - 0.45) * w * 0.3;
  const g = GRID[ch];
  let shape: Shape;
  let width = W;
  if (g) {
    const cols = g.cols(w, cw);
    shape = traceGrid(g.rows, cols, [w, c, w, c, w], big, minor);
    width = cols.reduce((a, b) => a + b, 0);
    if (ch === 'B') {
      // The waist: without it a B is an 8 with a flat back.
      const n = w * 0.36;
      shape = shape.cut(poly([[width + 2, 50 - n], [width - n * 1.5, 50], [width + 2, 50 + n]], [0, minor + 1.5, 0]));
    }
    if (ch === 'R') {
      const t = w * 1.08, y = 2 * w + c, x = w + cw * 0.15;
      shape = shape.add(poly([[x, y - 2], [x + t, y - 2], [width, 100], [width - t, 100]], [0, 0, minor, minor]));
    }
  } else {
    const t = w * 1.08;
    const P = (pts: Pt[]): Shape => poly(pts, minor);
    switch (ch) {
      case 'K': {
        const xm = w + t * 0.5;
        const y1 = (50 * (W - t - w)) / (W - xm);
        shape = P([[0, 0], [w, 0], [w, y1], [W - t, 0], [W, 0], [xm, 50], [W, 100], [W - t, 100], [w, 100 - y1], [w, 100], [0, 100]]);
        break;
      }
      case 'N': {
        width = W * 1.06;
        const yb = (100 * (width - w - t)) / (width - t);
        shape = P([[0, 100], [0, 0], [t, 0], [width - w, yb], [width - w, 0], [width, 0], [width, 100], [width - t, 100], [w, 100 - yb], [w, 100]]);
        break;
      }
      case 'V': {
        width = W * 1.14;
        const b = t * 0.55, h = width / 2;
        const yv = (100 * (h - t)) / (h - b / 2);
        shape = P([[0, 0], [t, 0], [h, yv], [width - t, 0], [width, 0], [h + b / 2, 100], [h - b / 2, 100]]);
        break;
      }
      case 'X': {
        width = W * 1.1;
        const yc = (100 * (width / 2 - t)) / (width - t);
        shape = P([[0, 0], [t, 0], [width / 2, yc], [width - t, 0], [width, 0], [(width + t) / 2, 50], [width, 100], [width - t, 100], [width / 2, 100 - yc], [t, 100], [0, 100], [(width - t) / 2, 50]]);
        break;
      }
      case 'Y': {
        width = W * 1.12;
        const ym = 54, h = width / 2;
        const ya = (ym * (h - t)) / (h - w / 2);
        shape = P([[0, 0], [t, 0], [h, ya], [width - t, 0], [width, 0], [h + w / 2, ym], [h + w / 2, 100], [h - w / 2, 100], [h - w / 2, ym]]);
        break;
      }
      default: // Z
        shape = P([[0, 0], [W, 0], [W, w], [t, 100 - w], [W, 100 - w], [W, 100], [0, 100], [0, 100 - w], [W - t, w], [0, w]]);
    }
  }
  return { shape, width, stroke: w, system: 'block', radius: big || minor };
}

/** The outline of a grid of cells as one compound path: no booleans, so only the anchors a designer would place. */
function traceGrid(rows: string[], cols: number[], rowH: number[], big: number, minor: number): Shape {
  const xs = [0], ys = [0];
  cols.forEach((c) => xs.push(xs[xs.length - 1] + c));
  rowH.forEach((r) => ys.push(ys[ys.length - 1] + r));
  const R = rows.length, C = cols.length;
  const full = (c: number, r: number): boolean => r >= 0 && r < R && c >= 0 && c < C && rows[r][c] !== '.';
  const flagged = new Set<string>();
  const edges = new Map<string, Array<[number, number]>>();
  const add = (ax: number, ay: number, bx: number, by: number) => {
    const k = `${ax},${ay}`;
    edges.set(k, [...(edges.get(k) ?? []), [bx, by]]);
  };
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      if (!full(c, r)) continue;
      const ch = rows[r][c];
      if (ch === 'a') flagged.add(`${c},${r}`);
      if (ch === 'b') flagged.add(`${c + 1},${r}`);
      if (ch === 'c') flagged.add(`${c + 1},${r + 1}`);
      if (ch === 'd') flagged.add(`${c},${r + 1}`);
      if (!full(c, r - 1)) add(c, r, c + 1, r);
      if (!full(c + 1, r)) add(c + 1, r, c + 1, r + 1);
      if (!full(c, r + 1)) add(c + 1, r + 1, c, r + 1);
      if (!full(c - 1, r)) add(c, r + 1, c, r);
    }
  }
  let d = '';
  for (const [start] of edges) {
    while (edges.get(start)?.length) {
      const loop: Array<[number, number]> = [];
      let cur = start.split(',').map(Number) as [number, number];
      let dir: [number, number] = [0, 0];
      for (;;) {
        const outs = edges.get(`${cur[0]},${cur[1]}`);
        if (!outs?.length) break;
        // Where two cells meet only at a corner, turn right: the ink stays two pieces, not a bow-tie.
        let pick = 0;
        if (outs.length > 1) {
          let best = -Infinity;
          outs.forEach((o, i) => {
            const v: [number, number] = [o[0] - cur[0], o[1] - cur[1]];
            const turn = dir[0] * v[1] - dir[1] * v[0];
            if (turn > best) { best = turn; pick = i; }
          });
        }
        const next = outs.splice(pick, 1)[0];
        loop.push(cur);
        dir = [next[0] - cur[0], next[1] - cur[1]];
        cur = next;
        if (cur[0] === loop[0][0] && cur[1] === loop[0][1]) break;
      }
      const pts: Pt[] = [], radii: number[] = [];
      const L = loop.length;
      for (let i = 0; i < L; i++) {
        const a = loop[(i + L - 1) % L], p = loop[i], b = loop[(i + 1) % L];
        if ((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) === 0) continue;
        pts.push([xs[p[0]], ys[p[1]]]);
        radii.push(flagged.has(`${p[0]},${p[1]}`) ? big : minor);
      }
      if (pts.length >= 3) d += roundedLoop(pts, radii);
    }
  }
  return path(d);
}

/* ── stroke ────────────────────────────────────────────────────────── */

/** Centre-line width ÷ centre-line height. Round letters come from their circle instead. */
const WIDE: Record<string, number> = {
  A: 0.8, B: 0.56, D: 0.76, E: 0.5, F: 0.48, H: 0.68, I: 0.34, J: 0.42, K: 0.62, L: 0.48, M: 0.9, N: 0.72, P: 0.54, R: 0.58,
  T: 0.66, U: 0.66, V: 0.78, W: 1.12, X: 0.7, Y: 0.74, Z: 0.66,
};

function strokeLetter(ch: string, s0: number, soft: number, halo: number, open = false): Letter {
  const raw = strokeRaw(ch, s0, soft, halo, open);
  // The halo keeps the skeleton where the plain letter has it, so the two register.
  const base = halo ? strokeRaw(ch, s0, soft, 0, open).box : raw.box;
  return { shape: raw.move(-base.x, 0), width: base.w, stroke: s0, system: 'stroke', radius: soft > 0.5 ? s0 / 2 : 0 };
}

function strokeRaw(ch: string, s0: number, soft: number, halo: number, open: boolean): Shape {
  const s = s0 + halo;
  const round = soft > 0.5;
  const cap: Cap = round ? 'round' : 'butt';
  const T = s0 / 2, B = 100 - s0 / 2, h = B - T, l = s0 / 2;
  const W = (WIDE[ch] ?? 1) * h + s0;
  const r = W - s0 / 2, mid = W / 2;
  // Flat ends reach the edge of the letter; round ends stop half a stroke short and swell to it.
  const eT = round ? T : 0, eB = round ? B : 100, eL = round ? l : 0, eR = round ? r : W;
  const ln = (x1: number, y1: number, x2: number, y2: number): Shape => line(x1, y1, x2, y2, s, cap);
  const ar = (cx: number, cy: number, rad: number, a0: number, a1: number): Shape => arc(cx, cy, rad, s, a0, a1, cap);
  const far = (from: Pt, to: Pt): Pt => {
    if (round) return to;
    const d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    return [to[0] + ((to[0] - from[0]) / d) * s * 1.5, to[1] + ((to[1] - from[1]) / d) * s * 1.5];
  };
  /** A bent line whose open ends are carried past the cap line and trimmed flat on it. */
  const pl = (pts: Pt[], open: [boolean, boolean] = [true, true]): Shape => {
    const p = pts.slice();
    if (open[0]) p[0] = far(p[1], p[0]);
    if (open[1]) p[p.length - 1] = far(p[p.length - 2], p[p.length - 1]);
    return stroke(p, s, cap, round ? 'round' : 'miter');
  };
  const stem = (x: number, y0 = eT, y1 = eB): Shape => ln(x, y0, x, y1);
  const bar = (y: number, x0 = eL, x1 = eR): Shape => ln(x0, y, x1, y);
  const R = h / 2, cx = l + R;
  let parts: Shape[];
  let diagonal = false;
  switch (ch) {
    case 'A': {
      const yb = T + h * 0.68;
      const xb = l + ((mid - l) * (B - yb)) / h;
      parts = open ? [pl([[l, B], [mid, T], [r, B]])] : [pl([[l, B], [mid, T], [r, B]]), ln(xb, yb, W - xb, yb)];
      diagonal = true;
      break;
    }
    case 'B': {
      const rt = h * 0.24, rb = h * 0.26, m = T + 2 * rt, xc = r - rb;
      parts = [stem(l), ln(l, T, xc, T), ln(l, m, xc, m), ln(l, B, xc, B), ar(xc, T + rt, rt, -90, 90), ar(xc, m + rb, rb, -90, 90)];
      break;
    }
    case 'C': parts = [ar(cx, 50, R, 44, 316)]; break;
    case 'D': {
      const xc = Math.max(l + 1, r - R);
      parts = [stem(l), ln(l, T, xc, T), ln(l, B, xc, B), ar(xc, 50, R, -90, 90)];
      break;
    }
    case 'E': parts = open ? [stem(l), bar(T, l), bar(B, l)] : [stem(l), bar(T, l), bar(T + h * 0.48, l, l + (eR - l) * 0.84), bar(B, l)]; break;
    case 'F': parts = open ? [stem(l), bar(T, l)] : [stem(l), bar(T, l), bar(T + h * 0.5, l, l + (eR - l) * 0.82)]; break;
    case 'G': parts = [ar(cx, 50, R, 0, 316), ln(cx + R * 0.1, 50, cx + R + (round ? 0 : s0 / 2), 50)]; break;
    case 'H': parts = open ? [stem(l), stem(r)] : [stem(l), stem(r), bar(50, l, r)]; break;
    case 'I': parts = [stem(mid), bar(T), bar(B)]; break;
    case 'J': {
      const rj = (r - l) / 2;
      parts = [stem(r, eT, B - rj), ar(l + rj, B - rj, rj, 0, 152)];
      break;
    }
    case 'K': parts = [stem(l), pl([[r, T], [l + s0 * 0.55, T + h * 0.52], [r, B]])]; diagonal = true; break;
    case 'L': parts = [stem(l), bar(B, l)]; break;
    case 'M': parts = [pl([[l, eB], [l, T], [mid, T + h * 0.64], [r, T], [r, eB]], [false, false])]; diagonal = true; break;
    case 'N': parts = [pl([[l, eB], [l, T], [r, B], [r, eT]], [false, false])]; diagonal = true; break;
    case 'O': parts = [ring(cx, 50, R, s)]; break;
    case 'P': {
      const rp = h * 0.27, xc = r - rp;
      parts = [stem(l), ln(l, T, xc, T), ln(l, T + 2 * rp, xc, T + 2 * rp), ar(xc, T + rp, rp, -90, 90)];
      break;
    }
    // The tail is trimmed along the middle of the ring's band, so the two overlap squarely: a ring and a stroke that only graze each other do not always unite.
    case 'Q': parts = [ring(cx, 50, R, s), pl([[cx + R * 0.4, 50 + R * 0.4], [cx + R * 0.9, 50 + R * 0.9]], [false, true]).cut(circle(cx, 50, R))]; diagonal = true; break;
    case 'R': {
      const rp = h * 0.27, xc = r - rp, m = T + 2 * rp;
      parts = [stem(l), ln(l, T, xc, T), ln(l, m, xc, m), ar(xc, T + rp, rp, -90, 90), pl([[l + (xc - l) * 0.5, m], [r, B]], [false, true])];
      diagonal = true;
      break;
    }
    case 'S': {
      const rs = h / 4, sx = l + rs;
      parts = [ar(sx, T + rs, rs, 90, 324), ar(sx, B - rs, rs, -90, 144)];
      break;
    }
    case 'T': parts = [bar(T), stem(mid, T)]; break;
    case 'U': {
      const ru = (r - l) / 2;
      parts = [stem(l, eT, B - ru), stem(r, eT, B - ru), ar(l + ru, B - ru, ru, 0, 180)];
      break;
    }
    case 'V': parts = [pl([[l, T], [mid, B], [r, T]])]; diagonal = true; break;
    case 'W': parts = [pl([[l, T], [l + (r - l) * 0.26, B], [mid, T + h * 0.3], [l + (r - l) * 0.74, B], [r, T]])]; diagonal = true; break;
    case 'X': parts = [pl([[l, T], [r, B]]), pl([[r, T], [l, B]])]; diagonal = true; break;
    case 'Y': parts = [pl([[l, T], [mid, T + h * 0.54], [r, T]]), stem(mid, T + h * 0.54)]; diagonal = true; break;
    default: parts = [pl([[eL, T], [r, T], [l, B], [eR, B]], [false, false])]; diagonal = true; // Z
  }
  let shape = parts[0].add(...parts.slice(1));
  if (diagonal && !round) shape = shape.and(rect(-200, -halo / 2, 500, 100 + halo));
  return shape;
}

/* ── cut ───────────────────────────────────────────────────────────── */

function hostShape(kind: CutHost, soft: number, shapeFor?: 'right' | 'top' | 'bottom'): Shape {
  const small = 2 + soft * 9;
  const corners = (tl: number, tr: number, br: number, bl: number): Shape => poly([[0, 0], [100, 0], [100, 100], [0, 100]], [tl, tr, br, bl]);
  if (shapeFor === 'right') {
    // A flat back and a round front: the host a B, D, P or R is cut from.
    const rr = kind === 'square' ? 26 : kind === 'squircle' ? 38 : 50;
    return corners(small, rr, rr, small);
  }
  if (shapeFor === 'bottom') {
    const rr = kind === 'square' ? 20 : kind === 'squircle' ? 36 : 50;
    return corners(small, small, rr, rr);
  }
  if (shapeFor === 'top') {
    const rr = kind === 'square' ? 20 : kind === 'squircle' ? 36 : 50;
    return corners(rr, rr, small, small);
  }
  switch (kind) {
    case 'circle': return circle(50, 50, 50);
    case 'arch': return corners(50, 50, small, small);
    case 'squircle': return rect(0, 0, 100, 100, 24);
    default: return rect(0, 0, 100, 100, small);
  }
}

function cut(ch: string, weight: number, soft: number, host: CutHost): Letter {
  const g = lerp(17, 10.5, weight);
  const rEnd = soft > 0.4 ? g / 2 : 0;
  const tip = soft * 5;
  /** A channel from (x0,y) to (x1,y); the end inside the ink is rounded on soft settings. */
  const slotH = (x0: number, x1: number, y: number, t = g): Shape => rect(Math.min(x0, x1), y - t / 2, Math.abs(x1 - x0), t, soft > 0.4 ? t / 2 : 0);
  const slotV = (x: number, y0: number, y1: number, t = g): Shape => rect(x - t / 2, Math.min(y0, y1), t, Math.abs(y1 - y0), soft > 0.4 ? t / 2 : 0);
  const wedge = (pts: Pt[]): Shape => poly(pts, tip);
  const bite = (x: number, y: number, w: number, h: number): Shape => rect(x, y, w, h, tip);
  const hole = (x: number, y: number, r: number): Shape => circle(x, y, r);
  const H = (side?: 'right' | 'top' | 'bottom'): Shape => hostShape(host, soft, side);
  const eye = Math.max(g * 0.66, 7);
  let base: Shape, cuts: Shape[];
  switch (ch) {
    case 'A': base = H('top'); cuts = [wedge([[50 - 19 - g * 0.3, 108], [50, 62], [50 + 19 + g * 0.3, 108]]), poly([[50 - eye * 1.25, 46], [50, 46 - eye * 2.6], [50 + eye * 1.25, 46]], soft > 0.4 ? 1.6 : 0)]; break;
    case 'B': base = H('right'); cuts = [slotH(32, 64, 28, g * 1.1), slotH(32, 66, 72, g * 1.1), wedge([[110, 34], [70, 50], [110, 66]])]; break;
    case 'C': base = H(); cuts = [slotH(44, 140, 50, g * 2 + 6)]; break;
    case 'D': base = H('right'); cuts = [slotV(47, 26, 74, g + 4)]; break;
    case 'E': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [slotH(36, 140, 33), slotH(36, 140, 67)]; break;
    case 'F': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [slotH(36, 140, 34), bite(42, 62, 80, 60)]; break;
    case 'G': base = H(); cuts = [slotH(40, 140, 40, g + 5), slotV(40 + g / 2 + (soft > 0.4 ? 0 : 0), 40, 64, g)]; break;
    case 'H': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [slotV(50, -30, 38), slotV(50, 62, 130)]; break;
    case 'I': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [bite(-30, 28, 60, 44), bite(70, 28, 60, 44)]; break;
    case 'J': base = H('bottom'); cuts = [bite(-30, -30, 30 + 54, 30 + 58)]; break;
    case 'K': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [wedge([[112, 12], [44, 50], [112, 88]])]; break;
    case 'L': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [bite(42, -30, 90, 30 + 60)]; break;
    case 'M': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [wedge([[26, -6], [50, 50], [74, -6]]), slotV(50, 70, 130)]; break;
    case 'N': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [wedge([[38, -6], [68, -6], [68, 60]]), wedge([[32, 106], [62, 106], [32, 40]])]; break;
    case 'O': base = H(); cuts = [hole(50, 50, 14 + g * 0.45)]; break;
    case 'P': base = H('right'); cuts = [hole(52, 33, eye + 2), bite(46, 66, 90, 60)]; break;
    case 'Q': base = H(); cuts = [hole(50, 50, 14 + g * 0.45), line(64, 64, 112, 112, g)]; break;
    case 'R': base = H('right'); cuts = [slotH(34, 64, 29, g * 1.1), wedge([[36, 108], [50, 58], [72, 108]]), wedge([[110, 44], [78, 56], [110, 68]])]; break;
    case 'S': base = H(); cuts = [slotH(30, 140, 35), slotH(-40, 70, 65)]; break;
    case 'T': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [bite(-30, 34, 30 + 31, 100), bite(69, 34, 60, 100)]; break;
    case 'U': base = H('bottom'); cuts = [slotV(50, -40, 64, g + 8)]; break;
    case 'V': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [wedge([[22, -8], [50, 72], [78, -8]]), wedge([[-6, 40], [-6, 106], [30, 106]]), wedge([[106, 40], [106, 106], [70, 106]])]; break;
    case 'W': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [wedge([[20, -8], [32, 54], [44, -8]]), wedge([[56, -8], [68, 54], [80, -8]]), wedge([[36, 108], [50, 46], [64, 108]])]; break;
    case 'X': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [wedge([[26, -6], [50, 36], [74, -6]]), wedge([[26, 106], [50, 64], [74, 106]]), wedge([[-6, 26], [36, 50], [-6, 74]]), wedge([[106, 26], [64, 50], [106, 74]])]; break;
    case 'Y': base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [wedge([[24, -8], [50, 44], [76, -8]]), bite(-30, 60, 30 + 33, 70), bite(67, 60, 70, 70)]; break;
    default: base = host === 'circle' ? hostShape('squircle', soft) : H(); cuts = [wedge([[-8, 28], [54, 28], [-8, 76]]), wedge([[108, 72], [46, 72], [108, 24]])]; // Z
  }
  void rEnd;
  const shape = base.cut(...cuts);
  return { shape, width: 100, stroke: g, system: 'cut', radius: host === 'circle' ? 50 : host === 'squircle' ? 24 : 2 + soft * 9 };
}

/* ── lowercase, one line ───────────────────────────────────────────── */

/** The lowercase letters that are one circle or half circle and one straight line: the natural single-line initials. */
export const LOWER = 'abdehmnpqrtuf';

/** A lowercase letter as one line of width `s`. Same box as `drawLetter`. Null when the letter has no such form. */
export function drawLower(ch: string, s: number, soft = 0.8): Letter | null {
  const c = (ch ?? '').toLowerCase();
  if (!c || !LOWER.includes(c)) return null;
  const round = soft > 0.5;
  const cap: Cap = round ? 'round' : 'butt';
  const T = s / 2, B = 100 - s / 2, h = B - T, l = s / 2;
  const eT = round ? T : 0, eB = round ? B : 100;
  const ln = (x1: number, y1: number, x2: number, y2: number): Shape => line(x1, y1, x2, y2, s, cap);
  const ar = (cx: number, cy: number, r: number, a0: number, a1: number): Shape => arc(cx, cy, r, s, a0, a1, cap);
  const R = h / 2, rr = h * 0.31;
  let parts: Shape[];
  switch (c) {
    case 'a': parts = [ring(l + R, 50, R, s), ln(l + 2 * R, eT, l + 2 * R, eB)]; break;
    case 'b': parts = [ln(l, eT, l, eB), ring(l + rr, B - rr, rr, s)]; break;
    case 'd': parts = [ln(l + 2 * rr, eT, l + 2 * rr, eB), ring(l + rr, B - rr, rr, s)]; break;
    case 'p': parts = [ln(l, eT, l, eB), ring(l + rr, T + rr, rr, s)]; break;
    case 'q': parts = [ln(l + 2 * rr, eT, l + 2 * rr, eB), ring(l + rr, T + rr, rr, s)]; break;
    case 'e': parts = [ar(l + R, 50, R, 38, 360), ln(l + (round ? 0 : -s / 2) + 0, 50, l + 2 * R, 50)]; break;
    case 'h': {
      const r2 = h * 0.3, yx = T + h * 0.4;
      parts = [ln(l, eT, l, eB), ar(l + r2, yx + r2, r2, 180, 360), ln(l + 2 * r2, yx + r2, l + 2 * r2, eB)];
      break;
    }
    case 'n': case 'u': {
      const rn = h * 0.38;
      parts = [ln(l, eT, l, eB), ar(l + rn, T + rn, rn, 180, 360), ln(l + 2 * rn, T + rn, l + 2 * rn, eB)];
      break;
    }
    case 'm': {
      const rm = h * 0.25;
      parts = [ln(l, eT, l, eB), ar(l + rm, T + rm, rm, 180, 360), ln(l + 2 * rm, T + rm, l + 2 * rm, eB), ar(l + 3 * rm, T + rm, rm, 180, 360), ln(l + 4 * rm, T + rm, l + 4 * rm, eB)];
      break;
    }
    case 'r': {
      const rn = h * 0.4;
      parts = [ln(l, eT, l, eB), ar(l + rn, T + rn, rn, 180, 292)];
      break;
    }
    case 't': {
      const rt = h * 0.24, x = l + h * 0.2, yb = T + h * 0.3;
      parts = [ln(x, eT, x, B - rt), ar(x + rt, B - rt, rt, 82, 180), ln(round ? l : 0, yb, x + h * 0.34, yb)];
      break;
    }
    default: { // f
      const rf = h * 0.24, x = l + h * 0.16, yb = T + h * 0.42;
      parts = [ar(x + rf, T + rf, rf, 180, 292), ln(x, T + rf, x, eB), ln(round ? l : 0, yb, x + h * 0.32, yb)];
    }
  }
  let shape = parts[0].add(...parts.slice(1));
  if (c === 'u') shape = shape.flipY(50).flipX();
  const b = shape.box;
  return { shape: shape.move(-b.x, 0), width: b.w, stroke: s, system: 'stroke', radius: round ? s / 2 : 0 };
}

/** A 5 × 5 bitmap of each letter, for marks built from one repeated unit. '#' is a filled cell. */
export const PIXELS: Record<string, string[]> = {
  A: ['.###.', '#...#', '#####', '#...#', '#...#'],
  B: ['####.', '#...#', '####.', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '####.', '#....', '#####'],
  F: ['#####', '#....', '####.', '#....', '#....'],
  G: ['.####', '#....', '#..##', '#...#', '.####'],
  H: ['#...#', '#...#', '#####', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '....#', '....#', '#...#', '.###.'],
  K: ['#...#', '#..#.', '###..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '####.', '#....', '#....'],
  Q: ['.###.', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '####.', '#..#.', '#...#'],
  S: ['.####', '#....', '.###.', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'],
  Z: ['#####', '...#.', '..#..', '.#...', '#####'],
};
