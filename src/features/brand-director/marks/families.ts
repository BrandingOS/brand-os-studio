/**
 * The seventeen ways a mark can be constructed.
 *
 * Each family is a list of VARIANTS — small recipes that each draw one mark
 * and say, in one plain sentence, what was drawn. A variant is a thunk, so the
 * caller decides how many to run; nothing is drawn until it is asked for.
 * Recipes hold the proportions from docs/brand-brain/research-marks.md §1 and
 * take every free choice from the seeded rng, so the same brief draws the same
 * marks.
 *
 * A variant returns `null` when its recipe does not suit the name (no letter,
 * no symbol, a pairing that cannot share a stem). That is the normal way to
 * decline, not an error.
 */
import type { DrawStyle, MarkRequest, SymbolDef } from '../core/contracts';
import {
  arc, circle, combine, leaf, line, merge, ngon, path, poly, quarter, rect, ring, stroke,
  type Cap, type Pt, type Shape,
} from '../core/geo';
import type { Rng } from '../core/rng';
import type { MarkFamily, MarkPart, SymbolId } from '../core/types';
import { CUT_HOSTS, drawLetter, drawLower, LOWER, PIXELS, plainLetter, type CutHost, type Letter } from './letters';
import { distance, fingerprint, likeness } from './critic';
import { rasterize } from './pathData';
import { crossings, islands, roundCorners } from './shapeKit';

export interface Draft {
  shape: Shape;
  /** One plain sentence, true to the drawing. */
  idea: string;
  /** One releasable piece of the mark. */
  unit: Shape;
  angle?: number;
  /** Corner radius in units of the drawing (before fitting). */
  round?: number;
  /** Dominant stroke in units of the drawing (before fitting). */
  weight?: number;
  parts?: Array<{ shape: Shape; role: MarkPart['role'] }>;
  small?: Shape;
  letter?: string;
  symbol?: SymbolId;
}
export interface Variant {
  key: string;
  /** 0–1: how well this recipe suits the brief. The caller tries the best first. */
  fit: number;
  make: () => Draft | null;
}
export interface FamilyCtx {
  req: MarkRequest;
  rng: Rng;
  /** First initial, A–Z, or '' when the name does not start with a Latin letter. */
  L: string;
  /** A second letter for a monogram, or ''. */
  L2: string;
  sym?: SymbolDef;
  /** A second subject from the brief, for marks where one drawing does two jobs. */
  sym2?: SymbolDef;
  style: DrawStyle;
  line: boolean;
  /** The school's stroke, 8–16. */
  s: number;
  soft: number;
  cap: Cap;
  /** 1 when the idea's concept is one of these, else 0. */
  fits: (...concepts: string[]) => number;
}

const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const num = (n: number): string => NUM[n] ?? String(n);
const Num = (n: number): string => cap1(num(n));
const cap1 = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const an = (L: string): string => ('AEFHILMNORSX'.includes(L) ? 'an' : 'a');
const An = (L: string): string => cap1(an(L));
const art = (word: string): string => (/^[aeiou]/i.test(word) ? 'an' : 'a');
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const HOST_NAME: Record<CutHost, string> = { square: 'square', squircle: 'rounded square', circle: 'circle', arch: 'arch' };

/** A symbol drawn in the school's style, or null when it cannot be drawn. */
function drawSym(c: FamilyCtx, mode: DrawStyle['mode'] = c.style.mode, strokeW = c.s): Shape | null {
  if (!c.sym) return null;
  try {
    const s = c.sym.draw({ mode, stroke: strokeW, soft: c.soft });
    return s.empty ? null : s;
  } catch {
    return null;
  }
}
/** Places a shape so it is centred on (x, y) and its long side is `size`. */
const place = (s: Shape, x: number, y: number, size: number): Shape => s.fit(x - size / 2, y - size / 2, size, size);
const unitOf = (s: Shape): Shape => s.fit(0, 0, 100, 100);
const quarterUnit = (): Shape => quarter(0, 0, 100, 'bl');
const squareUnit = (r = 0): Shape => rect(0, 0, 100, 100, r);
const barUnit = (r = 0): Shape => rect(0, 36, 100, 28, r);

/* ── 1 initial ─────────────────────────────────────────────────────── */

function initial(c: FamilyCtx): Variant[] {
  if (!c.L) return [];
  const L = c.L;
  const wt = c.rng.range(0.25, 0.72);
  const out: Variant[] = [];
  const blockIdea = c.soft < 0.12 ? `${An(L)} ${L} built from square blocks on a five-row grid.` : `${An(L)} ${L} built from square blocks and quarter circles.`;
  out.push({
    key: 'block', fit: c.line ? 0.35 : 1,
    make: () => {
      const l = drawLetter(L, 'block', { weight: wt, soft: c.soft });
      return l && { shape: l.shape, idea: blockIdea, unit: c.soft < 0.12 ? squareUnit() : quarterUnit(), round: l.radius, weight: l.stroke, letter: L };
    },
  });
  out.push({
    key: 'stroke', fit: c.line ? 1 : 0.7,
    make: () => {
      const st = c.line ? c.s : clamp(c.s * 1.35, 13, 19);
      const l = drawLetter(L, 'stroke', { stroke: st, soft: c.soft });
      return l && { shape: l.shape, idea: `${An(L)} ${L} drawn in one line width, from straight strokes and true circle arcs.`, unit: arc(50, 50, 50 - st, st * 2, 180, 270, c.cap).fit(0, 0, 100, 100), round: l.radius, weight: l.stroke, letter: L };
    },
  });
  const lean = c.rng.pick([8, 10, 12]);
  out.push({
    key: 'lean', fit: 0.3 + 0.6 * c.fits('speed', 'ambition', 'energy', 'future', 'journey', 'freedom'),
    make: () => {
      const l = c.line ? drawLetter(L, 'stroke', { stroke: c.s, soft: c.soft, slant: lean }) : drawLetter(L, 'block', { weight: wt, soft: c.soft, slant: lean });
      return l && { shape: l.shape, idea: `${An(L)} ${L} ${c.line ? 'drawn in one line width' : 'built from blocks and quarter circles'}, leaning ${lean} degrees forward.`, unit: c.line ? barUnit(c.soft > 0.5 ? 14 : 0) : quarterUnit(), angle: lean, round: l.radius, weight: l.stroke, letter: L };
    },
  });
  out.push({
    key: 'slice', fit: c.line ? 0.1 : 0.3 + 0.3 * c.fits('precision', 'clarity', 'simplicity', 'transformation', 'rebellion'),
    make: () => {
      const l = drawLetter(L, 'block', { weight: Math.max(wt, 0.55), soft: c.soft });
      if (!l) return null;
      const g = clamp(c.s * 0.75, 7, 10), W = l.width;
      // The slice takes one corner off; the first corner that leaves two real pieces wins.
      const a = W * 0.56;
      for (const cutLine of [line(W - a - 40, -40, W + 40, a + 40, g), line(-40, 100 - a - 40, a + 40, 140, g)]) {
        const s = l.shape.cut(cutLine);
        const pieces = islands(s);
        if (pieces.length === 2 && pieces[1].area > l.shape.area * 0.07 && pieces[1].area < l.shape.area * 0.4) {
          return { shape: s, idea: `${An(L)} ${L} with one corner sliced off at 45 degrees and set apart.`, unit: pieces[1].fit(0, 0, 100, 100), angle: 45, round: l.radius, weight: l.stroke, letter: L, parts: [{ shape: pieces[0], role: 'main' }, { shape: pieces[1], role: 'accent' }] };
        }
      }
      return null;
    },
  });
  return out;
}

/* ── 2 monogram ────────────────────────────────────────────────────── */

const BLOCK_RIGHT_STEM = 'AHMNUWODQ', BLOCK_LEFT_STEM = 'ABCDEFGHKLMNOPRUWQ';
const LINE_RIGHT_STEM = 'HMNU', LINE_LEFT_STEM = 'BDEFHKLMNPRU';

function monogram(c: FamilyCtx): Variant[] {
  if (!c.L || !c.L2) return [];
  const A = c.L, B = c.L2;
  // Two S or Z forms side by side or interlocked are the double lightning rune. No recipe may draw that pair.
  if ('SZ'.includes(A) && 'SZ'.includes(B)) return [];
  const out: Variant[] = [];
  const wt = c.rng.range(0.35, 0.7);
  if (A === B) {
    out.push({
      key: 'mirror', fit: 0.9,
      make: () => {
        if (!BLOCK_LEFT_STEM.includes(A) || 'AOMWHU'.includes(A)) return null;
        const l = drawLetter(A, 'block', { weight: wt, soft: c.soft });
        if (!l) return null;
        return { shape: l.shape.add(l.shape.flipX(l.stroke / 2)), idea: `Two ${A}s back to back on one shared upright.`, unit: quarterUnit(), round: l.radius, weight: l.stroke, letter: A };
      },
    });
  } else {
    out.push({
      key: 'shared-block', fit: c.line ? 0.3 : 1,
      make: () => {
        if (!BLOCK_RIGHT_STEM.includes(A) || !BLOCK_LEFT_STEM.includes(B)) return null;
        const a = drawLetter(A, 'block', { weight: wt, soft: c.soft }), b = drawLetter(B, 'block', { weight: wt, soft: c.soft });
        if (!a || !b) return null;
        return { shape: a.shape.add(b.shape.move(a.width - a.stroke, 0)), idea: `${An(A)} ${A} and ${an(B)} ${B} that share one upright.`, unit: quarterUnit(), round: a.radius, weight: a.stroke, letter: A };
      },
    });
    out.push({
      key: 'shared-line', fit: c.line ? 1 : 0.6,
      make: () => {
        if (!LINE_RIGHT_STEM.includes(A) || !LINE_LEFT_STEM.includes(B)) return null;
        const st = c.line ? c.s : clamp(c.s * 1.2, 12, 16);
        const a = drawLetter(A, 'stroke', { stroke: st, soft: c.soft }), b = drawLetter(B, 'stroke', { stroke: st, soft: c.soft });
        if (!a || !b) return null;
        return { shape: a.shape.add(b.shape.move(a.width - st, 0)), idea: `${An(A)} ${A} and ${an(B)} ${B} drawn in one line width, sharing one upright.`, unit: barUnit(c.soft > 0.5 ? 14 : 0).rotate(90, 50, 50), round: a.radius, weight: st, letter: A };
      },
    });
  }
  const ROUNDS = 'OCGQDSUBPRJ';
  out.push({
    key: 'interlock', fit: 0.8,
    make: () => {
      // Two straight-sided letters crossing make a thicket; a curve through a straight reads cleanly.
      if (!ROUNDS.includes(A) && !ROUNDS.includes(B)) return null;
      const st = clamp(c.s, 9, 13), g = clamp(st * 0.5, 4, 6);
      const a = drawLetter(A, 'stroke', { stroke: st, soft: c.soft });
      const b = drawLetter(B, 'stroke', { stroke: st, soft: c.soft });
      const halo = drawLetter(B, 'stroke', { stroke: st, soft: c.soft, halo: g * 2 });
      if (!a || !b || !halo) return null;
      // Try a few set positions and keep the first where the letters cross cleanly:
      // the first letter stays whole enough to read and is not chopped into crumbs.
      let under: Shape | null = null, over: Shape | null = null;
      for (const [fx, dy] of [[0.5, 22], [0.42, 26], [0.58, 18], [0.5, 30], [0.36, 22]] as Array<[number, number]>) {
        const dx = a.width * fx;
        const u = a.shape.cut(halo.shape.move(dx, dy));
        const bits = islands(u);
        if (u.area < a.shape.area * 0.78 || bits.length > 3 || bits.some((p) => p.area < 60)) continue;
        if (crossings(a.shape, b.shape.move(dx, dy)).length < 2) continue;
        under = u; over = b.shape.move(dx, dy);
        break;
      }
      if (!under || !over) return null;
      return {
        shape: under.add(over), small: a.shape.add(over), idea: `${An(A)} ${A} and ${an(B)} ${B} in one line width, the ${B} passing over the ${A}.`,
        unit: barUnit(c.soft > 0.5 ? 14 : 0), round: a.radius, weight: st, letter: A, parts: [{ shape: under, role: 'main' }, { shape: over, role: 'second' }],
      };
    },
  });
  out.push({
    key: 'inside', fit: 0.85,
    make: () => {
      if (!'OCGQDU'.includes(A)) return null;
      const st = c.line ? c.s : clamp(c.s * 1.3, 12, 16);
      const a = drawLetter(A, 'stroke', { stroke: st, soft: c.soft });
      const n = a && nestOf(A === 'G' ? 'C' : A, a.width, st);
      if (!a || !n) return null;
      const size = n.size * 0.94;
      const b = drawLetter(B, 'stroke', { stroke: clamp(st * (100 / size) * 0.9, 14, 24), soft: c.soft });
      if (!b) return null;
      const inner = place(b.shape, n.x, n.y, size);
      return { shape: a.shape.add(inner), idea: `${An(A)} ${A} with ${an(B)} ${B} standing inside it.`, unit: unitOf(b.shape), round: a.radius, weight: st, letter: A, parts: [{ shape: a.shape, role: 'main' }, { shape: inner, role: 'second' }] };
    },
  });
  out.push({
    key: 'pair', fit: 0.5,
    make: () => {
      if (c.line) return null;
      const a = drawLetter(A, 'block', { weight: wt, soft: c.soft }), b = drawLetter(B, 'block', { weight: wt, soft: c.soft });
      if (!a || !b) return null;
      const g = clamp(c.s * 0.8, 8, 10);
      return { shape: combine([a.shape, b.shape.move(a.width + g, 0)]), idea: `${An(A)} ${A} and ${an(B)} ${B} in the same blocks and quarter circles, set one gap apart.`, unit: quarterUnit(), round: a.radius, weight: a.stroke, letter: A, parts: [{ shape: a.shape, role: 'main' }, { shape: b.shape.move(a.width + g, 0), role: 'second' }] };
    },
  });
  return out;
}

/* ── 3 hybrid ──────────────────────────────────────────────────────── */

type Nest = { x: number; y: number; size: number; open?: boolean; how: string };
function nestOf(L: string, W: number, st: number): Nest | null {
  const inner = 100 - 2 * st;
  switch (L) {
    case 'O': case 'Q': return { x: W / 2, y: 50, size: inner * 0.58, how: 'held inside it' };
    case 'D': return { x: st + (W - 2 * st) * 0.48, y: 50, size: Math.min(W - 2 * st, inner) * 0.56, how: 'held inside it' };
    case 'C': return { x: W * 0.58, y: 50, size: inner * 0.54, how: 'held in its opening' };
    case 'U': return { x: W / 2, y: 36, size: (W - 2 * st) * 0.7, how: 'resting inside it' };
    case 'A': return { x: W / 2, y: 74, size: 30, open: true, how: 'where its crossbar would be' };
    case 'H': return { x: W / 2, y: 50, size: (W - 2 * st) * 0.78, open: true, how: 'where its crossbar would be' };
    case 'E': return { x: st + (W - st) * 0.56, y: 50, size: 28, open: true, how: 'in place of its middle arm' };
    case 'F': return { x: st + (W - st) * 0.56, y: 56, size: 30, open: true, how: 'in place of its lower arm' };
    case 'L': return { x: st + (W - st) * 0.6, y: 38, size: Math.min(46, (W - st) * 0.95), how: 'standing in its corner' };
    case 'V': return { x: W / 2, y: 22, size: 30, how: 'caught in its opening' };
    default: return null;
  }
}

function hybrid(c: FamilyCtx): Variant[] {
  if (!c.L || !c.sym) return [];
  const L = c.L, sym = c.sym;
  const out: Variant[] = [];
  if (sym.letters?.map(plainLetter).includes(L)) {
    out.push({
      key: 'is-letter', fit: 1,
      make: () => {
        const s = drawSym(c);
        return s && { shape: s, idea: `${cap1(sym.label)}, drawn so that it also reads as the letter ${L}.`, unit: unitOf(islands(s)[0] ?? s), round: c.soft * 8, weight: c.s, letter: L, symbol: sym.id };
      },
    });
  }
  out.push({
    key: 'opening', fit: 0.6,
    make: () => {
      // The letter's own opening, redrawn as the subject: one hole, two readings.
      if (!'DOQ'.includes(L)) return null;
      const l = drawLetter(L, 'block', { weight: 0.22, soft: c.soft });
      const s = drawSym(c, 'solid', 16);
      if (!l || !s) return null;
      const holes = openings(l.shape);
      if (!holes.length) return null;
      const h = holes.reduce((a, b) => (b.box.w * b.box.h > a.box.w * a.box.h ? b : a));
      const filled = l.shape.add(h);
      const hb = h.box, sb = s.box;
      // As much room as the opening had, shaped like the subject, never wider than the walls allow.
      const size = Math.min(hb.w * 1.12, hb.h * 1.12, Math.sqrt((hb.w * hb.h * 1.25) / ((sb.w * sb.h) / (Math.max(sb.w, sb.h) ** 2))));
      const cutout = place(s, hb.cx, hb.cy, size);
      if (filled.and(cutout).area < cutout.area * 0.985) return null;
      return { shape: filled.cut(cutout), idea: `${An(L)} ${L} whose opening is cut in the shape of ${sym.label}.`, unit: unitOf(s), round: l.radius, weight: l.stroke, letter: L, symbol: sym.id };
    },
  });
  out.push({
    key: 'nest', fit: 0.9,
    make: () => {
      const st = c.line ? c.s : clamp(c.s * 1.25, 12, 16);
      const whole = drawLetter(L, 'stroke', { stroke: st, soft: c.soft });
      let n = nestOf(L, whole?.width ?? 0, st);
      if (!n && whole && 'PRB'.includes(L)) {
        // A closed bowl: the subject sits in the letter's own opening.
        const hs = openings(whole.shape);
        const h = hs.length ? hs.reduce((a, b) => (b.box.w * b.box.h > a.box.w * a.box.h ? b : a)).box : null;
        if (h && Math.min(h.w, h.h) > 22) n = { x: h.cx, y: h.cy, size: Math.min(h.w, h.h) * 0.74, how: 'held in its bowl' };
      }
      if (!n) return null;
      const l = drawLetter(L, 'stroke', { stroke: st, soft: c.soft, open: n.open });
      const s = drawSym(c, c.style.mode, clamp(c.s * (100 / n.size) * 0.62, 8, 16));
      if (!l || !s) return null;
      const placed = place(s, n.x, n.y, n.size);
      return {
        shape: l.shape.add(placed), idea: `${An(L)} ${L} with ${sym.label} ${n.how}.`, unit: unitOf(s), round: l.radius, weight: st, letter: L, symbol: sym.id,
        parts: [{ shape: l.shape, role: 'main' }, { shape: placed, role: 'accent' }],
      };
    },
  });
  out.push({
    key: 'shoulder', fit: 0.3,
    make: () => {
      if (c.line) return null;
      const l = drawLetter(L, 'block', { weight: 0.6, soft: c.soft });
      const s = drawSym(c, 'solid', 14);
      if (!l || !s) return null;
      const size = 40, g = clamp(c.s * 0.7, 7, 9), x = l.width + 2, y = 14;
      const body = l.shape.cut(circle(x, y, size / 2 + g));
      if (body.area < l.shape.area * 0.78) return null;
      const placed = place(s, x, y, size);
      return {
        shape: body.add(placed), idea: `${An(L)} ${L} with ${sym.label} set into its shoulder.`, unit: unitOf(s), round: l.radius, weight: l.stroke, letter: L, symbol: sym.id,
        parts: [{ shape: body, role: 'main' }, { shape: placed, role: 'accent' }],
      };
    },
  });
  return out;
}

/* ── 4 cut ─────────────────────────────────────────────────────────── */

const CUTS: Record<string, number> = { A: 2, B: 3, C: 1, D: 1, E: 2, F: 2, G: 2, H: 2, I: 2, J: 1, K: 1, L: 1, M: 2, N: 2, O: 1, P: 2, Q: 2, R: 2, S: 2, T: 2, U: 1, V: 3, W: 2, X: 4, Y: 3, Z: 2 };
const ROUND_OK = 'ACGOQSDPRBUJ';

function cut(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  const L = c.L;
  if (L) {
    const hosts = c.rng.shuffle(CUT_HOSTS.filter((h) => (h !== 'circle' && h !== 'arch') || ROUND_OK.includes(L)));
    hosts.slice(0, 3).forEach((host, i) => {
      out.push({
        key: `letter-${host}`, fit: 1 - i * 0.12,
        make: () => {
          const l = drawLetter(L, 'cut', { weight: 1 - (clamp(c.s, 8, 15) - 8) / 7, soft: c.soft, host });
          const k = CUTS[L] ?? 2;
          return l && { shape: l.shape, idea: `A solid ${HOST_NAME[host]} that ${num(k)} cut${k > 1 ? 's' : ''} turn into ${an(L)} ${L}.`, unit: squareUnit(host === 'circle' ? 50 : host === 'squircle' ? 24 : 4), round: l.radius, weight: 0.5 * 100, letter: L };
        },
      });
    });
  }
  const ang = c.rng.pick([30, 45, 60]);
  out.push({
    key: 'parted', fit: 0.45 + 0.4 * c.fits('simplicity', 'clarity', 'balance', 'openness', 'precision', 'calm', 'focus'),
    make: () => {
      const g = clamp(c.s, 8, 12);
      const host = c.soft > 0.5 ? circle(50, 50, 50) : rect(0, 0, 100, 100, 6 + c.soft * 30);
      const arcCut = ring(50 + 62, 50 - 36, 78, g).rotate(ang - 45, 50, 50);
      const s = host.cut(arcCut);
      const pieces = islands(s);
      if (pieces.length !== 2) return null;
      return { shape: s, idea: `A solid ${c.soft > 0.5 ? 'circle' : 'square'} parted by one curved cut.`, unit: unitOf(pieces[1]), angle: ang, round: c.soft > 0.5 ? 50 : 6 + c.soft * 30, weight: 50, parts: [{ shape: pieces[0], role: 'main' }, { shape: pieces[1], role: 'accent' }] };
    },
  });
  out.push({
    key: 'rise', fit: 0.4 + 0.5 * c.fits('growth', 'ambition', 'future', 'guidance', 'journey', 'speed'),
    make: () => {
      const g = clamp(c.s, 8, 12);
      const host = rect(0, 0, 100, 100, 8 + c.soft * 18);
      // One channel, bent once: a path that climbs and leaves by the top corner.
      const ch = stroke([[-20, 78], [46, 78], [120, 4]], g, 'butt', c.soft > 0.5 ? 'round' : 'miter');
      const s = host.cut(ch);
      return { shape: s, idea: 'A solid square crossed by one cut that runs level, then climbs out through the corner.', unit: unitOf(islands(s)[0] ?? s), angle: 45, round: 8 + c.soft * 18, weight: 50 };
    },
  });
  return out;
}

/* ── 5 grid ────────────────────────────────────────────────────────── */

function cells(rows: string[], kind: 'square' | 'dot', gap: number, r: number): { shape: Shape; n: number; fused: Shape } {
  const R = rows.length, C = rows[0].length, pitch = 100 / Math.max(R, C);
  const list: Shape[] = [], solid: Shape[] = [];
  for (let y = 0; y < R; y++) {
    for (let x = 0; x < C; x++) {
      if (rows[y][x] !== '#') continue;
      const px = x * pitch, py = y * pitch, a = pitch - gap;
      list.push(kind === 'dot' ? circle(px + pitch / 2, py + pitch / 2, a / 2) : rect(px + gap / 2, py + gap / 2, a, a, r));
      solid.push(rect(px - 0.01, py - 0.01, pitch + 0.02, pitch + 0.02));
    }
  }
  return { shape: combine(list), n: list.length, fused: merge(solid) };
}

function symmetricMask(rng: Rng, size: number): { rows: string[]; rule: string } | null {
  // Mirror symmetry only. A quarter turned four times makes a pinwheel, and a pinwheel of blocks is a hooked cross.
  const mode = rng.pick(['mirror', 'both'] as const);
  for (let tries = 0; tries < 30; tries++) {
    const g = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!rng.chance(0.42)) continue;
        const pts: Array<[number, number]> = mode === 'mirror' ? [[x, y], [size - 1 - x, y]] : [[x, y], [size - 1 - x, y], [x, size - 1 - y], [size - 1 - x, size - 1 - y]];
        pts.forEach(([a, b]) => (g[b][a] = true));
      }
    }
    const n = g.flat().filter(Boolean).length, ratio = n / (size * size);
    const edges = g[0].some(Boolean) && g[size - 1].some(Boolean) && g.some((r) => r[0]) && g.some((r) => r[size - 1]);
    if (ratio < 0.5 || ratio > 0.78 || !edges || n > 17) continue;
    // One connected figure, corners touching not counted: scattered cells read as noise.
    const seen = new Set<string>();
    const start = g.flatMap((r, y) => r.map((v, x) => (v ? [x, y] : null))).find(Boolean) as [number, number];
    const stack = [start];
    while (stack.length) {
      const [x, y] = stack.pop()!;
      const k = `${x},${y}`;
      if (seen.has(k) || !g[y]?.[x]) continue;
      seen.add(k);
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    if (seen.size !== n) continue;
    return { rows: g.map((r) => r.map((v) => (v ? '#' : '.')).join('')), rule: mode === 'mirror' ? 'the left half mirrored on the right' : 'mirrored left to right and top to bottom' };
  }
  return null;
}

function grid(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  const gap = clamp(c.s * 0.5, 4, 6);
  const r = c.soft * (20 - gap) * 0.32;
  const unitName = (dot: boolean): string => (dot ? 'dot' : r > 1.5 ? 'rounded square' : 'square');
  if (c.L) {
    const L = c.L;
    for (const dot of c.soft > 0.7 ? [true, false] : [false, true]) {
      out.push({
        key: dot ? 'letter-dots' : 'letter-squares', fit: dot === c.soft > 0.7 ? 1 : 0.7,
        make: () => {
          const g = cells(PIXELS[L], dot ? 'dot' : 'square', gap, r);
          return { shape: g.shape, small: g.fused, idea: `${An(L)} ${L} set in ${num(g.n)} ${unitName(dot)}s on a five-by-five grid.`, unit: dot ? circle(50, 50, 50) : squareUnit(r * 5), round: dot ? 10 - gap / 2 : r, weight: 20 - gap, letter: L };
        },
      });
    }
  }
  out.push({
    key: 'pattern', fit: 0.5 + 0.4 * c.fits('building', 'layers', 'precision', 'trust', 'community', 'knowledge'),
    make: () => {
      const m = symmetricMask(c.rng.fork('mask'), 4);
      if (!m) return null;
      const g = cells(m.rows, 'square', gap * 1.25, r * 1.25);
      return { shape: g.shape, small: g.fused, idea: `${Num(g.n)} ${unitName(false)}s on a four-by-four grid, ${m.rule}.`, unit: squareUnit(r * 5), round: r * 1.25, weight: 25 - gap * 1.25 };
    },
  });
  out.push({
    key: 'steps', fit: 0.3 + 0.65 * c.fits('growth', 'ambition', 'building', 'future', 'strength'),
    make: () => {
      const rows = ['...#', '..##', '.###', '####'];
      const g = cells(rows, c.soft > 0.7 ? 'dot' : 'square', gap * 1.25, r * 1.25);
      return { shape: g.shape, small: g.fused, idea: `Ten ${unitName(c.soft > 0.7)}s stepping up from left to right, one more in each column.`, unit: c.soft > 0.7 ? circle(50, 50, 50) : squareUnit(r * 5), round: r * 1.25, weight: 25 - gap * 1.25 };
    },
  });
  return out;
}

/* ── 6 stripe ──────────────────────────────────────────────────────── */

/** `n` level bars filling a height, gap = `ratio` × bar. Returned with the bar thickness. */
function bars(n: number, ratio: number, x: number, y: number, w: number, h: number, r = 0): { shape: Shape; bar: number; gap: number } {
  const b = h / (n + (n - 1) * ratio);
  return { shape: combine(Array.from({ length: n }, (_, i) => rect(x, y + i * b * (1 + ratio), w, b, r))), bar: b, gap: b * ratio };
}

function stripe(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  const n = c.rng.pick([4, 5, 5]);
  if (c.L) {
    const L = c.L;
    out.push({
      key: 'letter', fit: 1,
      make: () => {
        const l = drawLetter(L, 'block', { weight: 1, soft: c.soft });
        if (!l) return null;
        const b = bars(n, 0.58, -10, 0, l.width + 20, 100);
        return { shape: l.shape.and(b.shape), small: l.shape, idea: `${An(L)} ${L} drawn with nothing but ${num(n)} level bars.`, unit: barUnit(), round: l.radius, weight: b.bar, letter: L };
      },
    });
    const lean = c.rng.pick([12, 16, 20]);
    out.push({
      key: 'letter-lean', fit: 0.4 + 0.55 * c.fits('speed', 'energy', 'ambition', 'future', 'signal', 'rhythm'),
      make: () => {
        const l = drawLetter(L, 'block', { weight: 1, soft: c.soft, slant: lean });
        if (!l) return null;
        const b = bars(n, 0.58, -10, 0, l.width + 20, 100);
        return { shape: l.shape.and(b.shape), small: l.shape, idea: `${An(L)} ${L} drawn with ${num(n)} level bars, leaning ${lean} degrees as if moving.`, unit: barUnit().skewX(-lean), angle: lean, round: l.radius, weight: b.bar, letter: L };
      },
    });
  }
  if (c.sym) {
    const sym = c.sym;
    out.push({
      key: 'symbol', fit: 0.8,
      make: () => {
        const s = drawSym(c, 'solid', 14);
        if (!s) return null;
        const k = n + 1, bx = s.box;
        const b = bars(k, 0.5, bx.x - 5, bx.y, bx.w + 10, bx.h);
        return { shape: s.and(b.shape), small: s, idea: `${cap1(sym.label)} drawn with nothing but ${num(k)} level bars.`, unit: barUnit(), weight: b.bar, symbol: sym.id };
      },
    });
  }
  out.push({
    key: 'thinning', fit: 0.4 + 0.5 * c.fits('light', 'calm', 'time', 'signal', 'rhythm', 'layers', 'night', 'flow'),
    make: () => {
      // Bars that thin as they rise, held in a circle: the gap grows by what the bar loses.
      const k = 5, pitch = 100 / k;
      const list = Array.from({ length: k }, (_, i) => {
        const t = pitch * (0.3 + 0.5 * (i / (k - 1)));
        return rect(-5, i * pitch + (pitch - t) / 2, 110, t);
      });
      return { shape: circle(50, 50, 50).and(combine(list)), small: circle(50, 50, 50), idea: 'A circle made of five level bars that thin toward the top.', unit: barUnit(), round: 50, weight: pitch * 0.55 };
    },
  });
  out.push({
    key: 'arrow', fit: 0.35 + 0.6 * c.fits('speed', 'guidance', 'journey', 'ambition', 'future', 'growth'),
    make: () => {
      const b = bars(5, 0.58, -5, 0, 110, 100);
      const head = poly([[0, 0], [46, 0], [100, 50], [46, 100], [0, 100], [50, 50]], c.soft * 6);
      return { shape: head.and(b.shape), small: head, idea: 'Five level bars cut to the outline of an arrowhead pointing forward.', unit: barUnit(), angle: 45, weight: b.bar };
    },
  });
  return out;
}

/* ── 7 radial ──────────────────────────────────────────────────────── */

const SYMMETRIC = 'AHIMOTUVWXY';
/** True when a shape is, near enough, its own left-right mirror image. */
const mirrored = (s: Shape): boolean => likeness(fingerprint(s.d), fingerprint(s.flipX(s.box.cx).d)) > 0.82;

function radial(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  // Never six: six rays around a gap is a mark people already know.
  const n = c.rng.pick([8, 8, 10, 7]);
  out.push({
    key: 'rays', fit: 0.6 + 0.35 * c.fits('energy', 'light', 'discovery', 'joy', 'warmth', 'community', 'focus'),
    make: () => {
      const w = n === 12 ? 9 : clamp(c.s * 1.05, 10, 13), len = 33, inner = 50 - len;
      const ray = rect(50 - w / 2, 0, w, len, c.soft > 0.35 ? w / 2 : 0);
      const odd = c.rng.chance(0.5);
      const list = ray.around(n);
      if (odd) list[1] = circle(...([50 + (inner + len * 0.62) * Math.sin(((360 / n) * Math.PI) / 180), 50 - (inner + len * 0.62) * Math.cos(((360 / n) * Math.PI) / 180)] as [number, number]), w * 0.85);
      return { shape: combine(list), idea: odd ? `${Num(n)} rays around an open centre, one of them drawn as a dot.` : `${Num(n)} equal rays around an open centre.`, unit: unitOf(ray), angle: 360 / n, round: c.soft > 0.35 ? w / 2 : 0, weight: w };
    },
  });
  const pn = c.rng.pick([5, 6, 8]);
  out.push({
    key: 'petals', fit: 0.55 + 0.4 * c.fits('nature', 'beauty', 'care', 'growth', 'freshness', 'calm', 'joy'),
    make: () => {
      const petal = leaf(50, 0, 50, 43, pn === 8 ? 0.42 : pn === 6 ? 0.56 : 0.66);
      return { shape: merge(petal.around(pn)), idea: `${Num(pn)} petals around a centre left open.`, unit: unitOf(petal), angle: 360 / pn, round: 20, weight: 22 };
    },
  });
  const bn = c.rng.pick([3, 4, 5, 6]);
  out.push({
    key: 'fan', fit: 0.5 + 0.45 * c.fits('energy', 'transformation', 'play', 'exchange', 'flow', 'rhythm', 'light'),
    make: () => {
      // Long and short petals in turn. Every petal is its own mirror image, so the figure cannot spin.
      const long = leaf(50, 0, 50, 44, bn >= 5 ? 0.42 : 0.5), short = leaf(50, 20, 50, 44, bn >= 5 ? 0.42 : 0.5).rotate(180 / bn, 50, 50);
      return { shape: merge([...long.around(bn), ...short.around(bn)]), idea: `${Num(bn)} long petals and ${num(bn)} short ones, taking turns around a centre.`, unit: unitOf(long), angle: 180 / bn, round: 16, weight: 20 };
    },
  });
  // Only letters that are their own mirror image may be turned around a centre.
  // Any other letter, turned, becomes a pinwheel with hooked arms: Z, S, N, L, F, J and G draw a swastika or a triskele.
  if (c.L && SYMMETRIC.includes(c.L)) {
    const L = c.L;
    const k = c.rng.pick([3, 4, 5]);
    out.push({
      key: 'letter-turn', fit: 0.75,
      make: () => {
        const l = c.line ? drawLetter(L, 'stroke', { stroke: clamp(c.s * 2.2, 18, 24), soft: c.soft }) : drawLetter(L, 'block', { weight: 0.5, soft: c.soft });
        if (!l) return null;
        const h = k === 3 ? 44 : k === 4 ? 40 : 36, sc = h / 100, w = l.width * sc;
        const one = l.shape.scale(sc, sc, 0, 0).move(50 - w / 2, 50 - h - (k === 3 ? 5 : 8));
        return { shape: merge(one.around(k)), idea: `${Num(k)} copies of the letter ${L}, each turned around the same centre.`, unit: unitOf(l.shape), angle: 360 / k, round: l.radius * sc, weight: l.stroke * sc, letter: L };
      },
    });
  }
  if (c.sym) {
    const sym = c.sym;
    const k = c.rng.pick([3, 4, 5, 6]);
    out.push({
      key: 'symbol-turn', fit: 0.6,
      make: () => {
        const s = drawSym(c, 'solid', 16);
        // The same rule as for letters: a subject that is not its own mirror image must not be spun.
        if (!s || !mirrored(s)) return null;
        const size = k <= 3 ? 46 : k === 4 ? 42 : 36;
        const one = place(s, 50, size / 2 + 1, size);
        const all = merge(one.around(k));
        return { shape: all, idea: `${cap1(sym.label)}, repeated ${num(k)} times around one centre.`, unit: unitOf(s), angle: 360 / k, weight: 16 * (size / 100), symbol: sym.id };
      },
    });
  }
  return out;
}

/* ── 8 knot ────────────────────────────────────────────────────────── */

interface Loop { centre: Shape; mid: Pt; draw: (w: number) => Shape }
const ringLoop = (x: number, y: number, r: number): Loop => ({ centre: circle(x, y, r), mid: [x, y], draw: (w) => ring(x, y, r, w) });
const squareLoop = (x: number, y: number, a: number, rad: number, turn: number): Loop => ({
  centre: rect(x - a / 2, y - a / 2, a, a, rad).rotate(turn, x, y), mid: [x, y],
  draw: (w) => rect(x - a / 2 - w / 2, y - a / 2 - w / 2, a + w, a + w, rad + w / 2).cut(rect(x - a / 2 + w / 2, y - a / 2 + w / 2, a - w, a - w, Math.max(0, rad - w / 2))).rotate(turn, x, y),
});

/** Closed loops woven over and under each other, alternating along every loop. */
function weave(loops: Loop[], w: number, g: number): { woven: Shape; flat: Shape } {
  type X = { p: Pt; a: number; b: number; over: number };
  const xs: X[] = [];
  for (let i = 0; i < loops.length; i++) {
    for (let j = i + 1; j < loops.length; j++) {
      for (const p of crossings(loops[i].centre, loops[j].centre)) xs.push({ p, a: i, b: j, over: -1 });
    }
  }
  const along = (k: number): X[] => xs.filter((x) => x.a === k || x.b === k).sort((m, n) => Math.atan2(m.p[1] - loops[k].mid[1], m.p[0] - loops[k].mid[0]) - Math.atan2(n.p[1] - loops[k].mid[1], n.p[0] - loops[k].mid[0]));
  // Walk each loop from a crossing that is already decided; alternate from there.
  const queue = [0];
  const done = new Set<number>();
  while (queue.length) {
    const k = queue.shift()!;
    if (done.has(k)) continue;
    done.add(k);
    const list = along(k);
    if (!list.length) continue;
    let start = list.findIndex((x) => x.over >= 0);
    let isOver = start >= 0 ? list[start].over === k : true;
    if (start < 0) start = 0;
    for (let i = 0; i < list.length; i++) {
      const x = list[(start + i) % list.length];
      const other = x.a === k ? x.b : x.a;
      if (x.over < 0) x.over = isOver ? k : other;
      isOver = !isOver;
      if (!done.has(other)) queue.push(other);
    }
  }
  const bands = loops.map((l) => l.draw(w));
  const cutBands = bands.map((band, k) => {
    const under = xs.filter((x) => (x.a === k || x.b === k) && x.over !== k);
    if (!under.length) return band;
    return band.cut(...under.map((x) => loops[x.over].draw(w + 2 * g).and(circle(x.p[0], x.p[1], w * 0.8 + g))));
  });
  return { woven: merge(cutBands), flat: merge(bands) };
}

function knot(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  const w = clamp(c.s * 0.85, 7, 10), g = clamp(w * 0.5, 3.5, 5);
  const k = c.rng.pick([3, 3, 4, 5]);
  const squareRings = c.rng.chance(0.4), spread = c.rng.pick([0.5, 0.62, 0.74]);
  out.push({
    key: 'rings', fit: 0.6 + 0.35 * c.fits('connection', 'community', 'sharing', 'trust', 'exchange', 'balance'),
    make: () => {
      const ratio = k === 3 ? spread : Math.max(0.62, spread);
      const r = (50 - w / 2) / (1 + ratio), d = r * ratio;
      const loops = Array.from({ length: k }, (_, i) => {
        const deg = -90 + (360 / k) * i, a = (deg * Math.PI) / 180;
        const x = 50 + d * Math.cos(a), y = 50 + d * Math.sin(a);
        return squareRings ? squareLoop(x, y, r * 1.7, r * 0.5, deg + 45) : ringLoop(x, y, r);
      });
      const { woven, flat } = weave(loops, w, g);
      return { shape: woven, small: flat, idea: `${Num(k)} ${squareRings ? 'rounded squares' : 'rings'} woven over and under one another.`, unit: squareRings ? unitOf(loops[0].draw(w)) : ring(50, 50, 50 - w, w * 2), angle: 360 / k, round: squareRings ? r * 0.5 : 50, weight: w };
    },
  });
  const chainRound = c.rng.chance(0.5);
  // Two rings side by side is a mark people already know, so rings come in threes and on the diagonal.
  const chainN = chainRound ? 3 : c.rng.pick([2, 3]), chainTurn = chainN === 3 ? c.rng.pick([-45, 45]) : c.rng.pick([0, -45, 90, 45]);
  out.push({
    key: 'chain', fit: 0.55 + 0.4 * c.fits('connection', 'trust', 'strength', 'exchange', 'journey', 'sharing'),
    make: () => {
      const ww = w * 1.15, r = chainN === 2 ? 27 : 20, step = r * 1.25;
      const loops = Array.from({ length: chainN }, (_, i) => {
        const x = 50 + (i - (chainN - 1) / 2) * step;
        return chainRound ? ringLoop(x, 50, r) : squareLoop(x, 50, r * 1.8, r * 0.45, 45);
      });
      const { woven, flat } = weave(loops, ww, g);
      const what = chainRound ? 'rings' : 'diamonds';
      return { shape: woven.rotate(chainTurn, 50, 50), small: flat.rotate(chainTurn, 50, 50), idea: `${Num(chainN)} ${what} linked in a row like a chain${chainTurn % 90 ? ', set on the diagonal' : ''}.`, unit: unitOf(loops[0].draw(ww)), angle: Math.abs(chainTurn), round: chainRound ? 50 : r * 0.45, weight: ww };
    },
  });
  out.push({
    key: 'links', fit: 0.55 + 0.4 * c.fits('connection', 'trust', 'strength', 'protection', 'exchange'),
    make: () => {
      const a = 46, rad = 6 + c.soft * 16, off = 17, dir = c.rng.pick([1, -1]);
      const loops = [squareLoop(50 - off, 50 - off * dir, a, rad, 0), squareLoop(50 + off, 50 + off * dir, a, rad, 0)];
      const { woven, flat } = weave(loops, w * 1.15, g);
      return { shape: woven, small: flat, idea: 'Two square links passing through each other.', unit: unitOf(loops[0].draw(w * 1.15)), angle: 45, round: rad, weight: w * 1.15 };
    },
  });
  // Three bands each way. Two each way, woven, is four arms turning round a centre.
  const latticeN = 3, latticeHost = c.rng.pick(['circle', 'octagon', 'square'] as const) as 'circle' | 'octagon' | 'square' | 'diamond';
  const latticeTurn = latticeHost === 'diamond' ? 0 : c.rng.pick([45, 45, 0]);
  out.push({
    key: 'lattice', fit: 0.5 + 0.45 * c.fits('trust', 'building', 'craft', 'strength', 'precision', 'knowledge'),
    make: () => {
      const n = latticeN, bw = clamp(c.s * 0.95, 8, 11), pitch = bw * 2.3;
      const pos = Array.from({ length: n }, (_, i) => 50 + (i - (n - 1) / 2) * pitch);
      const reach = 90, gap = clamp(bw * 0.45, 3.5, 5);
      const pieces: Shape[] = [], flat: Shape[] = [];
      // A band is a row of pieces: where it passes under, a length is simply left out.
      for (let dir = 0; dir < 2; dir++) {
        pos.forEach((at, i) => {
          const stops = pos.filter((_, j) => (i + j + dir) % 2 === 1);
          let from = 50 - reach;
          const segs: Array<[number, number]> = [];
          for (const s of stops) { segs.push([from, s - bw / 2 - gap]); from = s + bw / 2 + gap; }
          segs.push([from, 50 + reach]);
          for (const [a, b] of segs) pieces.push(dir ? rect(at - bw / 2, a, bw, b - a) : rect(a, at - bw / 2, b - a, bw));
          flat.push(dir ? rect(at - bw / 2, 50 - reach, bw, reach * 2) : rect(50 - reach, at - bw / 2, reach * 2, bw));
        });
      }
      const host = latticeHost === 'circle' ? circle(50, 50, 50) : latticeHost === 'octagon' ? ngon(50, 50, 54, 8, 22.5, c.soft * 10) : latticeHost === 'diamond' ? rect(8, 8, 84, 84, 4 + c.soft * 14).rotate(45, 50, 50) : rect(0, 0, 100, 100, 6 + c.soft * 20);
      return {
        shape: combine(pieces).rotate(latticeTurn, 50, 50).and(host), small: merge(flat).rotate(latticeTurn, 50, 50).and(host),
        idea: `${Num(latticeN * 2)} bands woven into a lattice inside ${latticeHost === 'octagon' ? 'an' : 'a'} ${latticeHost === 'square' ? 'rounded square' : latticeHost}.`, unit: barUnit().rotate(latticeTurn, 50, 50), angle: latticeTurn, round: 0, weight: bw,
      };
    },
  });
  return out;
}

/* ── 9 overlap ─────────────────────────────────────────────────────── */

function overlapF(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  const split = (a: Shape, b: Shape): Draft['parts'] => [{ shape: a, role: 'main' }, { shape: b.cut(a), role: 'second' }, { shape: a.and(b), role: 'accent' }];
  out.push({
    key: 'squares', fit: 0.6 + 0.35 * c.fits('exchange', 'sharing', 'connection', 'layers', 'building', 'balance'),
    make: () => {
      const a = 62, rad = 4 + c.soft * 20;
      const A = rect(0, 0, a, a, rad), B = rect(100 - a, 100 - a, a, a, rad);
      return { shape: A.xor(B), idea: 'Two squares overlapping corner to corner; the part they share is left open.', unit: squareUnit(rad * (100 / a)), angle: 45, round: rad, weight: a, parts: split(A, B) };
    },
  });
  out.push({
    key: 'circles', fit: 0.35 + 0.55 * c.fits('connection', 'care', 'sharing', 'community', 'balance', 'exchange'),
    make: () => {
      const R = 33, r = 23, tilt = c.rng.pick([-90, -45, -135]);
      const A = circle(50, 50, R);
      const d = (R + r) * 0.62;
      const B = circle(50 + d * Math.cos((tilt * Math.PI) / 180), 50 + d * Math.sin((tilt * Math.PI) / 180), r);
      return { shape: A.xor(B), idea: 'A large circle and a small one overlapping; the part they share is left open.', unit: circle(50, 50, 50), angle: Math.abs(tilt) % 90, round: 50, weight: R * 2, parts: split(A, B) };
    },
  });
  out.push({
    key: 'three', fit: 0.5 + 0.45 * c.fits('community', 'sharing', 'connection', 'balance', 'joy'),
    make: () => {
      const r = 27, d = 17;
      const cs = [-90, 30, 150].map((a) => circle(50 + d * Math.cos((a * Math.PI) / 180), 50 + d * Math.sin((a * Math.PI) / 180), r));
      const s = cs[0].xor(cs[1], cs[2]);
      return { shape: s, idea: 'Three circles meeting: open where two overlap, solid again where all three do.', unit: circle(50, 50, 50), angle: 120, round: 50, weight: r * 2, parts: [{ shape: cs[0], role: 'main' }, { shape: cs[1].cut(cs[0]), role: 'second' }, { shape: cs[2].cut(cs[0]).cut(cs[1]), role: 'accent' }] };
    },
  });
  out.push({
    key: 'round-square', fit: 0.5 + 0.4 * c.fits('balance', 'transformation', 'exchange', 'openness', 'craft', 'play'),
    make: () => {
      const A = rect(0, 26, 62, 62, 3 + c.soft * 10), B = circle(64, 36, 36);
      return { shape: A.xor(B), idea: 'A circle and a square overlapping; the part they share is left open.', unit: circle(50, 50, 50), angle: 0, round: 3 + c.soft * 10, weight: 62, parts: split(A, B) };
    },
  });
  type Form = { name: string; make: (x: number, y: number, a: number) => Shape };
  const FORMS: Form[] = [
    { name: 'circle', make: (x, y, a) => circle(x, y, a / 2) },
    { name: 'square', make: (x, y, a) => rect(x - a / 2, y - a / 2, a, a, 3 + c.soft * a * 0.16) },
    { name: 'diamond', make: (x, y, a) => rect(x - a * 0.37, y - a * 0.37, a * 0.74, a * 0.74, 2 + c.soft * 8).rotate(45, x, y) },
    { name: 'triangle', make: (x, y, a) => ngon(x, y + a * 0.08, a * 0.6, 3, -90, 2 + c.soft * 8) },
    { name: 'arch', make: (x, y, a) => poly([[x - a * 0.4, y + a / 2], [x - a * 0.4, y - a / 2], [x + a * 0.4, y - a / 2], [x + a * 0.4, y + a / 2]], [2, a * 0.4, a * 0.4, 2]) },
    { name: 'pill', make: (x, y, a) => rect(x - a * 0.3, y - a / 2, a * 0.6, a, a * 0.3) },
    { name: 'leaf', make: (x, y, a) => leaf(x, y - a / 2, x, y + a / 2, 0.62) },
  ];
  for (const tag of ['pair', 'pair-2']) {
    const r = c.rng.fork(tag);
    const fa = r.pick(FORMS), fb = r.pick(FORMS);
    const dirDeg = r.pick([0, 45, 90, -45]), reach = r.pick([0.3, 0.38, 0.46]), second = r.pick([1, 0.78, 0.62]);
    out.push({
      key: tag, fit: 0.62,
      make: () => {
        // A circle beside an equal circle on the level is a mark people already know.
        if (fa.name === 'circle' && fb.name === 'circle' && dirDeg === 0) return null;
        const a = 64, rad = (dirDeg * Math.PI) / 180, d = a * reach;
        const A = fa.make(50 - d * Math.cos(rad), 50 - d * Math.sin(rad), a), B = fb.make(50 + d * Math.cos(rad), 50 + d * Math.sin(rad), a * second);
        const shared = A.and(B);
        if (shared.area < A.area * 0.08 || shared.area > B.area * 0.7) return null;
        const same = fa.name === fb.name;
        const what = same ? `Two ${fa.name === 'leaf' ? 'leaves' : fa.name === 'arch' ? 'arches' : fa.name + 's'}${second < 1 ? ', one larger than the other,' : ''}` : `${cap1(art(fa.name))} ${fa.name} and ${art(fb.name)} ${fb.name}`;
        return { shape: A.xor(B), idea: `${what} overlapping; the part they share is left open.`, unit: unitOf(fa.make(50, 50, 100)), angle: Math.abs(dirDeg), round: c.soft * 10, weight: a, parts: split(A, B) };
      },
    });
  }
  out.push({
    key: 'arches', fit: 0.5 + 0.45 * c.fits('home', 'place', 'protection', 'heritage', 'openness', 'guidance'),
    make: () => {
      const g = clamp(c.s * 0.75, 7, 9);
      const archAt = (x: number, y: number, w: number, h: number): Shape => poly([[x, y + h], [x, y], [x + w, y], [x + w, y + h]], [0, w / 2, w / 2, 0]);
      const front = archAt(0, 22, 56, 78), back = archAt(34, 0, 56, 100);
      const grown = archAt(-g, 22 - g, 56 + 2 * g, 78 + g + 20);
      const behind = back.cut(grown);
      return { shape: front.add(behind), idea: 'Two arches, the shorter one standing in front of the taller.', unit: unitOf(front), angle: 0, round: 28, weight: 56, parts: [{ shape: front, role: 'main' }, { shape: behind, role: 'second' }] };
    },
  });
  return out;
}

/* ── 10 loop ───────────────────────────────────────────────────────── */

function loop(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  const s = clamp(c.s, 8, 11);
  out.push({
    key: 'spiral', fit: 0.5 + 0.45 * c.fits('growth', 'nature', 'patience', 'time', 'craft', 'flow', 'calm'),
    make: () => {
      // Half circles on two alternating centres: every curve a true arc, the pitch constant.
      const step = (s + 8.5) / 2, turns = 4;
      const list: Shape[] = [];
      for (let i = 0; i < turns; i++) {
        const r = step * (i + 1.5), cx = 50 + (i % 2 ? step / 2 : -step / 2);
        list.push(arc(cx, 50, r, s, i % 2 ? 0 : 180, i % 2 ? 180 : 360, 'butt'));
      }
      const endR = step * (turns + 0.5), endX = 50 + (turns % 2 ? -step / 2 : step / 2) + (turns % 2 ? endR : -endR);
      list.push(circle(50 - step / 2 + step * 1.5, 50, s * 0.95), circle(endX, 50, s / 2));
      return { shape: merge(list), idea: 'One line of one width curling outward from a bud at its centre.', unit: arc(50, 50, 40, 20, 180, 360, 'round').fit(0, 0, 100, 100), angle: 0, round: s / 2, weight: s };
    },
  });
  out.push({
    key: 'eight', fit: 0.45 + 0.5 * c.fits('connection', 'exchange', 'balance', 'flow', 'trust', 'time', 'sharing'),
    make: () => {
      const r = 20, a = 29, g = clamp(s * 0.5, 4, 5.5);
      const th = Math.asin(r / a), len = Math.sqrt(a * a - r * r);
      const tp = (sx: number, sy: number): Pt => [50 + sx * len * Math.cos(th), 50 + sy * len * Math.sin(th)];
      const deg = (p: Pt, cx: number): number => (Math.atan2(p[1] - 50, p[0] - cx) * 180) / Math.PI;
      const lu = tp(-1, -1), ld = tp(-1, 1), ru = tp(1, -1), rd = tp(1, 1);
      const left = arc(50 - a, 50, r, s, deg(ld, 50 - a), deg(lu, 50 - a) + 360), right = arc(50 + a, 50, r, s, deg(ru, 50 + a), deg(rd, 50 + a) + 360);
      const over = line(lu[0], lu[1], rd[0], rd[1], s), under = line(ld[0], ld[1], ru[0], ru[1], s);
      const broken = under.cut(line(lu[0], lu[1], rd[0], rd[1], s + 2 * g));
      return { shape: merge([left, right, over, broken]).rotate(-45, 50, 50), small: merge([left, right, over, under]).rotate(-45, 50, 50), idea: 'One line that crosses itself once to make a figure of eight, set on the diagonal.', unit: ring(50, 50, 40, 20), angle: Math.round((th * 180) / Math.PI), round: s / 2, weight: s };
    },
  });
  // [arc from, arc to, dot x, dot y, dot radius]: the same idea held four different ways.
  const cradle = c.rng.pick([[20, 232, 5, -4, 15], [-30, 210, 0, 0, 17], [45, 315, 6, 0, 14], [110, 340, -2, 6, 16], [0, 180, 0, -14, 18]]);
  out.push({
    key: 'cradle', fit: 0.3 + 0.6 * c.fits('care', 'protection', 'warmth', 'home', 'calm', 'patience'),
    make: () => {
      const r = 50 - s / 2;
      const cup = arc(50, 50, r, s, cradle[0], cradle[1], 'round'), dot = circle(50 + cradle[2], 50 + cradle[3], cradle[4]);
      return { shape: cup.add(dot), idea: 'An open curve holding a single dot.', unit: circle(50, 50, 50), angle: 0, round: s / 2, weight: s, parts: [{ shape: cup, role: 'main' }, { shape: dot, role: 'accent' }] };
    },
  });
  if (c.L && LOWER.includes(c.L.toLowerCase())) {
    const L = c.L, low = L.toLowerCase();
    out.push({
      key: 'letter', fit: 0.9,
      make: () => {
        const l = drawLower(L, clamp(c.s * 1.2, 10, 15), Math.max(c.soft, 0.6));
        if (!l) return null;
        const how = 'abdpqe'.includes(low) ? 'one circle and one straight line' : 'straight lines and half circles';
        return { shape: l.shape, idea: `A lowercase ${low} made of ${how}, the same width throughout.`, unit: ring(50, 50, 40, 20), round: l.radius, weight: l.stroke, letter: L };
      },
    });
  } else if (c.L) {
    const L = c.L;
    out.push({
      key: 'letter', fit: 0.7,
      make: () => {
        const l = drawLetter(L, 'stroke', { stroke: clamp(c.s * 1.1, 9, 13), soft: 1 });
        return l && { shape: l.shape, idea: `${An(L)} ${L} written as a single round-ended line of one width.`, unit: barUnit(14), round: l.radius, weight: l.stroke, letter: L };
      },
    });
  }
  return out;
}

/* ── 11 echo ───────────────────────────────────────────────────────── */

function echo(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  const s = clamp(c.s, 8, 10.5);
  const cap: Cap = c.soft > 0.5 ? 'round' : 'butt';
  const at = c.rng.pick([0, -45, 45, -90]);
  const letterC = c.L === 'C' || c.L === 'G';
  const ringN = c.rng.pick([3, 3, 2]), ringGap = c.rng.pick([34, 60, 90]);
  out.push({
    key: 'rings', fit: letterC ? 1 : 0.5 + 0.45 * c.fits('signal', 'focus', 'voice', 'openness', 'calm', 'rhythm', 'discovery'),
    make: () => {
      const open = letterC ? 0 : at, gapDeg = letterC ? 34 : ringGap;
      const list = (ringN === 2 && !letterC ? [0, 1] : [0, 1, 2]).map((i) => {
        const r = 50 - s / 2 - i * 2 * s;
        const half = (gapDeg / 2) * (1 + i * 0.5);
        return arc(50, 50, r, s, open + half, open + 360 - half, cap);
      });
      return { shape: combine(list), idea: letterC ? 'Three rings, one inside the next, all opened on the right so they read as a C.' : `${ringN === 2 ? 'Two' : 'Three'} rings, one inside the next, all opened at the same place.`, unit: arc(50, 50, 40, 20, 30, 330, cap), angle: Math.abs(open), round: cap === 'round' ? s / 2 : 0, weight: s, letter: letterC ? c.L : undefined };
    },
  });
  out.push({
    key: 'arches', fit: 0.5 + 0.45 * c.fits('home', 'place', 'voice', 'signal', 'openness', 'heritage', 'protection', 'calm'),
    make: () => {
      const list = [0, 1, 2].map((i) => {
        const r = 50 - s / 2 - i * 2 * s;
        return merge([arc(50, 50, r, s, 180, 360), rect(50 - r - s / 2, 50, s, 50, 0), rect(50 + r - s / 2, 50, s, 50, 0)]);
      });
      return { shape: combine(list), idea: 'Three arches standing one inside the next.', unit: unitOf(list[0]), angle: 0, round: 50, weight: s };
    },
  });
  const tangentAt = c.rng.pick([90, 180, 135, 45]), tangentN = c.rng.pick([3, 3, 4]);
  out.push({
    key: 'tangent', fit: 0.55 + 0.4 * c.fits('growth', 'layers', 'time', 'focus', 'flow', 'night', 'discovery'),
    make: () => {
      // Circles of falling size that all touch at one point, drawn solid and open in turn.
      const st = tangentN === 4 ? 8.4 : s * 1.15, R = 50;
      const a = (tangentAt * Math.PI) / 180;
      const discs = Array.from({ length: tangentN * 2 - 1 }, (_, i) => { const r = R - i * st; return circle(50 + (R - r) * Math.cos(a), 50 + (R - r) * Math.sin(a), r); });
      let shape = discs[0];
      for (let i = 1; i < discs.length; i++) shape = i % 2 ? shape.cut(discs[i]) : shape.add(discs[i]);
      return { shape, idea: `${Num(tangentN)} circles of falling size, one inside the next, all touching at one point.`, unit: circle(50, 50, 50), angle: tangentAt % 90, round: 50, weight: st };
    },
  });
  const sides = c.rng.pick([3, 6, 8, 4]);
  out.push({
    key: 'facets', fit: 0.5 + 0.4 * c.fits('precision', 'strength', 'protection', 'building', 'craft', 'layers', 'trust'),
    make: () => {
      const turn = sides === 3 ? -90 : sides === 4 ? 0 : sides === 6 ? 0 : 22.5, name = sides === 3 ? 'triangles' : sides === 4 ? 'diamonds' : sides === 6 ? 'hexagons' : 'octagons';
      const st = sides === 3 ? 9 : s, R = sides === 3 ? 62 : sides === 4 ? 54 : 52, cy = sides === 3 ? 62 : 50;
      const shrink = st / Math.cos(Math.PI / sides);
      const rings = [0, 1, 2].map((i) => {
        const r = R - i * 2 * shrink;
        return i === 2 ? ngon(50, cy, r, sides, turn, c.soft * 4) : ngon(50, cy, r, sides, turn, c.soft * 8).cut(ngon(50, cy, r - shrink, sides, turn, c.soft * 5));
      });
      return { shape: combine(rings), idea: `Three ${name}, one inside the next, with equal space between them.`, unit: unitOf(rings[0]), angle: 180 / sides, round: c.soft * 8, weight: st };
    },
  });
  out.push({
    key: 'squares', fit: 0.45 + 0.45 * c.fits('focus', 'precision', 'trust', 'layers', 'protection', 'building'),
    make: () => {
      const rad = 4 + c.soft * 20;
      const list = [0, 1, 2].map((i) => {
        const o = i * 2 * s, a = 100 - 2 * o, r = Math.max(0, rad - o * 0.6);
        return i === 2 ? rect(o, o, a, a, r) : rect(o, o, a, a, r).cut(rect(o + s, o + s, a - 2 * s, a - 2 * s, Math.max(0, r - s)));
      });
      const open = rect(50 - s * 0.6, -5, s * 1.2, 2 * s + 5 + s * 0.1);
      const shape = merge(list.slice(0, 2)).cut(open).add(list[2]);
      return { shape, idea: 'A square inside two square rings, both rings opened at the top.', unit: squareUnit(rad), angle: 0, round: rad, weight: s };
    },
  });
  if (c.L && 'CLUVJSTIZNO7'.includes(c.L)) {
    const L = c.L;
    out.push({
      key: 'letter', fit: 0.6,
      make: () => {
        const core = 9, gap = 8.5, band = 8.5;
        const a = drawLetter(L, 'stroke', { stroke: core, soft: c.soft });
        const h1 = drawLetter(L, 'stroke', { stroke: core, soft: c.soft, halo: 2 * gap });
        const h2 = drawLetter(L, 'stroke', { stroke: core, soft: c.soft, halo: 2 * (gap + band) });
        if (!a || !h1 || !h2) return null;
        return { shape: h2.shape.cut(h1.shape).add(a.shape), idea: `${An(L)} ${L} with its own outline echoed once around it.`, unit: barUnit(c.soft > 0.5 ? 14 : 0), round: a.radius, weight: core, letter: L };
      },
    });
  }
  return out;
}

/* ── 12 tiles ──────────────────────────────────────────────────────── */

/** S square · 1 2 3 4 quarter disc with its centre at the cell's top-left / top-right / bottom-right / bottom-left · . empty */
function tileShape(rows: string[], r = 0): { shape: Shape; n: number; t: number } {
  const R = rows.length, C = rows[0].length, t = 100 / Math.max(R, C);
  const corner = { 1: 'tl', 2: 'tr', 3: 'br', 4: 'bl' } as const;
  const list: Shape[] = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === 'S') list.push(rect(x * t, y * t, t, t, r));
    else if (ch !== '.') list.push(quarter(x * t, y * t, t, corner[Number(ch) as 1 | 2 | 3 | 4]));
  }));
  return { shape: merge(list), n: list.length, t };
}
const TILE_LETTERS: Record<string, { rows: string[]; says: string }> = {
  P: { rows: ['S4', 'S1', 'S.'], says: 'three squares and two quarter circles' },
  D: { rows: ['S4', 'S1'], says: 'two squares and two quarter circles' },
  R: { rows: ['S4', 'S1', 'S4'], says: 'three squares and three quarter circles' },
  U: { rows: ['S.S', 'S.S', '2S1'], says: 'five squares and two quarter circles' },
  C: { rows: ['3S', 'S.', '2S'], says: 'three squares and two quarter circles' },
  N: { rows: ['3S4', 'S.S', 'S.S'], says: 'five squares and two quarter circles' },
  A: { rows: ['3S4', 'SSS', 'S.S'], says: 'six squares and two quarter circles' },
  J: { rows: ['.S', '.S', '21'], says: 'two squares and two quarter circles' },
  B: { rows: ['S4', 'S1', 'S4', 'S1'], says: 'four squares and four quarter circles' },
};

function tiles(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  const qUnit = quarterUnit();
  const add = (key: string, fit: number, rows: string[], idea: string, angle = 0, letter?: string) => out.push({
    key, fit,
    make: () => {
      const t = tileShape(rows);
      return { shape: t.shape, idea, unit: qUnit, angle, round: t.t, weight: t.t, letter };
    },
  });
  const tl = c.L && TILE_LETTERS[c.L];
  if (tl) add('letter', 1, tl.rows, `${An(c.L)} ${c.L} assembled from ${tl.says} on one grid.`, 0, c.L);
  for (const tag of ['pattern', 'pattern-2', 'pattern-3']) {
    const r = c.rng.fork(tag);
    out.push({
      key: tag, fit: 0.6,
      make: () => {
        // Half a grid is drawn at random and mirrored, so the figure always stands upright and never spins.
        const size = r.pick([2, 3, 3]), half = Math.ceil(size / 2);
        const flip: Record<string, string> = { S: 'S', '.': '.', 1: '2', 2: '1', 3: '4', 4: '3' };
        for (let tries = 0; tries < 12; tries++) {
          const rows = Array.from({ length: size }, () => {
            const left = Array.from({ length: half }, () => r.pick(['S', 'S', '.', '1', '2', '3', '4', '3', '4']));
            const right = left.slice(0, size - half).reverse().map((ch) => flip[ch]);
            return [...left, ...right].join('');
          });
          const flat = rows.join('');
          const q = [...flat].filter((ch) => '1234'.includes(ch)).length, sq = [...flat].filter((ch) => ch === 'S').length;
          if (q < 2 || q + sq < size * size * 0.55 || q + sq > size * size - (size === 2 ? 0 : 1)) continue;
          const t = tileShape(rows);
          if (islands(t.shape).length > 2 || t.shape.area > 8600 || t.shape.area < 4200) continue;
          const b = t.shape.box;
          if (b.w < 99 || b.h < 99) continue;
          return { shape: t.shape, idea: `${Num(q)} quarter circles${sq ? ` and ${num(sq)} square${sq > 1 ? 's' : ''}` : ''} on a ${num(size)}-by-${num(size)} grid, the left half mirrored on the right.`, unit: qUnit, angle: 0, round: t.t, weight: t.t };
        }
        return null;
      },
    });
  }
  add('hourglass', 0.45 + 0.4 * c.fits('time', 'balance', 'patience', 'exchange', 'transformation'), ['21', '34'], 'Two half circles meeting at their crowns, built from four quarter circles.');
  add('star', 0.5 + 0.45 * c.fits('light', 'discovery', 'energy', 'clarity', 'precision', 'night'), ['12', '43'], 'Four quarter circles in the corners of a square; the space left between them is a four-point star.', 45);
  add('steps', 0.4 + 0.55 * c.fits('growth', 'ambition', 'building', 'journey', 'future'), ['..3', '.3S', '3SS'], 'Three rounded steps climbing to the right, built from squares and quarter circles.', 45);
  return out;
}

/* ── 13 picture ────────────────────────────────────────────────────── */

/** The openings of a shape, as shapes. */
function openings(s: Shape): Shape[] {
  const item = s.item as unknown as { children?: Array<{ area: number; pathData: string }> };
  const kids = item.children ?? [];
  if (kids.length < 2) return [];
  const sign = Math.sign(kids.reduce((a, k) => (Math.abs(k.area) > Math.abs(a.area) ? k : a)).area);
  return kids.filter((k) => Math.sign(k.area) !== sign && Math.abs(k.area) > 12).map((k) => path(k.pathData));
}

/** The biggest circle that fits inside a silhouette: where a second subject can live, and how large. */
function roomInside(s: Shape): { x: number; y: number; r: number } {
  const n = 72, b = s.box, size = Math.max(b.w, b.h) * 1.06;
  const vx = b.cx - size / 2, vy = b.cy - size / 2;
  const bm = rasterize(s.d, n, [vx, vy, size]);
  const dist = distance(bm.data, n);
  let best = 0, at = 0;
  for (let i = 0; i < dist.length; i++) {
    // Between equals, prefer the seat nearest the middle of the silhouette.
    const x = (i % n) - n / 2, y = Math.floor(i / n) - n / 2;
    const v = dist[i] - Math.hypot(x, y) * 0.02;
    if (v > best) { best = v; at = i; }
  }
  const k = size / n;
  return { x: vx + ((at % n) + 0.5) * k, y: vy + (Math.floor(at / n) + 0.5) * k, r: dist[at] * k };
}

/** Subjects whose silhouette is one calm mass with room in it. */
const HOSTS = ['drop', 'shield', 'heart', 'egg', 'speech', 'house', 'leaf', 'arch', 'page', 'bag', 'box', 'cup', 'tooth', 'bulb', 'bell', 'bottle', 'pot', 'bowl', 'flame', 'cloud', 'shell', 'seed', 'lemon', 'fruit', 'book', 'door', 'lock', 'gem', 'shirt', 'moon', 'sun', 'ball', 'button', 'mirror', 'bean', 'bread', 'fish', 'whale', 'mountain', 'tree', 'hand', 'bird'];
const hostRank = (s?: SymbolDef): number => (s ? (HOSTS.indexOf(s.id) + 1 || 99) : 99);

/** Subjects still themselves with their foot cut off. A lamp becomes a toaster, a key a blob. */
const SURVIVES_CROP = new Set(['eye', 'flower', 'petal', 'leaf', 'owl', 'cat', 'dog', 'fox', 'fish', 'star', 'wheel', 'ball', 'shell', 'tree', 'wheat', 'feather', 'butterfly', 'mountain', 'bird', 'crown', 'smile', 'moon']);

function picture(c: FamilyCtx): Variant[] {
  if (!c.sym) return [];
  const sym = c.sym, other = c.sym2;
  const out: Variant[] = [];
  const lineW = clamp(c.s, 8, 12);
  const draw = (def: SymbolDef, mode: DrawStyle['mode'], w = 14): Shape | null => {
    try { const s = def.draw({ mode, stroke: w, soft: c.soft }); return s.empty ? null : s; } catch { return null; }
  };

  if (other) {
    // Whichever of the two has the calmer silhouette holds the other.
    const [host, guest] = hostRank(other) < hostRank(sym) ? [other, sym] : [sym, other];
    // Anything round set into an open palm reads as an amulet, which has a meaning of its own.
    if (host.id !== 'hand') out.push({
      key: 'inside', fit: hostRank(host) < 99 ? 1 : 0.55,
      make: () => {
        const H = draw(host, 'solid'), G = draw(guest, 'solid', 16);
        if (!H || !G) return null;
        const body = openings(H).reduce((a, h) => a.add(h), H);
        const room = roomInside(body);
        if (room.r < 20) return null;
        if (c.line) {
          const outline = draw(host, 'line', lineW), g = draw(guest, 'line', clamp(lineW * (100 / (room.r * 1.25)), 8, 16));
          if (!outline || !g) return null;
          const placed = place(g, room.x, room.y, room.r * 1.25);
          if (outline.and(placed).area > placed.area * 0.04) return null;
          return { shape: outline.add(placed), idea: `${cap1(guest.label)} inside ${host.label}, both drawn with one line.`, unit: unitOf(g), round: c.soft * 8, weight: lineW, symbol: sym.id, partner: other.id };
        }
        for (const k of [1.5, 1.3, 1.12]) {
          const placed = place(G, room.x, room.y, room.r * k);
          if (body.and(placed).area < placed.area * 0.99) continue;
          return { shape: body.cut(placed), idea: `${cap1(guest.label)} cut out of ${host.label}: two subjects, one shape.`, unit: unitOf(G), round: c.soft * 8, weight: 40, symbol: sym.id, partner: other.id };
        }
        return null;
      },
    });
    const [upper, lower] = c.rng.chance(0.5) ? [sym, other] : [other, sym];
    out.push({
      key: 'horizon', fit: 0.5,
      make: () => {
        const mode = c.line ? 'line' : 'solid';
        const U = draw(upper, mode, lineW * 1.2), D = draw(lower, mode, lineW * 1.2);
        if (!U || !D) return null;
        const g = clamp(c.s * 0.8, 7, 9);
        // Each is cut where it is widest near its middle, then scaled so the two cut edges are the same length.
        const cutW = (s: Shape, f: number): number => { const b = s.box; const band = s.and(rect(b.x - 1, b.y + b.h * f - 1, b.w + 2, 2)); return band.empty ? 0 : band.box.w; };
        const fu = 0.56, fd = 0.44;
        const wu = cutW(U, fu), wd = cutW(D, fd);
        if (wu < U.box.w * 0.72 || wd < D.box.w * 0.72) return null;
        const top0 = U.and(rect(U.box.x - 1, U.box.y - 1, U.box.w + 2, U.box.h * fu + 1));
        const bot0 = D.and(rect(D.box.x - 1, D.box.y + D.box.h * fd, D.box.w + 2, D.box.h + 1));
        const ku = 80 / wu, kd = 80 / wd;
        const top = top0.scale(ku, ku, 0, 0), bot = bot0.scale(kd, kd, 0, 0);
        const tb = top.box, bb = bot.box;
        const topAt = top.move(-tb.cx, -(tb.y + tb.h) - g / 2), botAt = bot.move(-bb.cx, -bb.y + g / 2);
        return { shape: combine([topAt, botAt]), idea: `The top of ${upper.label} and the bottom of ${lower.label}, meeting along one level line.`, unit: unitOf(topAt), angle: 0, round: c.soft * 8, weight: c.line ? lineW : 40, symbol: sym.id, partner: other.id, parts: [{ shape: topAt, role: 'main' }, { shape: botAt, role: 'second' }] };
      },
    });
  }

  // A disc in a rounded square is the camera app everybody already has on their phone.
  const disc = ['sun', 'eye', 'ring', 'ball', 'wheel', 'orbit', 'button', 'flower', 'moon', 'camera'].includes(sym.id);
  const windowKind = c.rng.pick(['arch', disc ? 'circle' : 'rounded square', 'circle', 'arch'] as const);
  if (SURVIVES_CROP.has(sym.id)) out.push({
    key: 'window', fit: 0.72,
    make: () => {
      const s = draw(sym, 'solid', 16);
      if (!s) return null;
      const win = windowKind === 'arch' ? poly([[0, 100], [0, 0], [100, 0], [100, 100]], [5, 50, 50, 5]) : windowKind === 'circle' ? circle(50, 50, 50) : rect(0, 0, 100, 100, 24);
      // The subject is larger than its window and runs off the lower edge, so only its most telling part shows.
      const big = place(s, 50, 62, 92);
      const seen = win.and(big);
      if (seen.area < win.area * 0.2 || seen.area > win.area * 0.62) return null;
      if (c.line) {
        const w = clamp(c.s * 0.85, 7, 9);
        const frame = win.cut(win.scale((100 - 2 * w) / 100, (100 - 2 * w) / 100, 50, 50));
        const inner = win.scale((100 - 4 * w) / 100, (100 - 4 * w) / 100, 50, 50).and(big);
        return { shape: frame.add(inner), idea: `A close view of ${sym.label} through ${windowKind === 'arch' ? 'an' : 'a'} ${windowKind}.`, unit: unitOf(s), round: 24, weight: w, symbol: sym.id };
      }
      return { shape: win.cut(big), idea: `A close view of ${sym.label}, cut out of a solid ${windowKind} and running off its edge.`, unit: unitOf(s), round: 24, weight: 50, symbol: sym.id };
    },
  });
  out.push({
    key: 'reflection', fit: 0.74,
    make: () => {
      const s = draw(sym, c.style.mode, lineW * 1.3);
      if (!s) return null;
      const b = s.box;
      if (b.w / b.h < 0.75) return null; // a tall subject with its reflection is a pole
      const g = 7, k = 0.5;
      const refl = s.flipY(b.y + b.h).scale(1, k, b.cx, b.y + b.h).move(0, g);
      // The reflection is drawn as two bars, the lower one thinner, the way water breaks an image.
      const rb = refl.box, pitch = rb.h / 2;
      const water = combine([0, 1].map((i) => rect(rb.x - 1, rb.y + i * pitch, rb.w + 2, pitch * (0.7 - i * 0.16))));
      const below = refl.and(water);
      return { shape: combine([s, below]), small: s, idea: `${cap1(sym.label)} above its own reflection in water, the reflection broken into two bars.`, unit: unitOf(s), round: c.soft * 8, weight: c.line ? lineW : 40, symbol: sym.id, parts: [{ shape: s, role: 'main' }, { shape: below, role: 'second' }] };
    },
  });
  out.push({
    key: 'twin', fit: 0.7,
    make: () => {
      const s = draw(sym, c.style.mode, lineW * 1.4);
      if (!s || mirrored(s)) return null;
      const b = s.box;
      if (b.w / b.h > 0.8) return null; // two wide subjects side by side are a strip
      const pair = s.add(s.flipX(b.x + b.w - b.w * 0.04));
      return { shape: pair, idea: `${cap1(sym.label)} and its mirror image, joined into one even shape.`, unit: unitOf(s), round: c.soft * 8, weight: c.line ? lineW : 40, symbol: sym.id };
    },
  });
  const nb = c.rng.pick([3, 4, 4, 5]);
  out.push({
    key: 'bars', fit: c.line ? 0.3 : 0.68,
    make: () => {
      const s = draw(sym, 'solid', 16);
      if (!s) return null;
      const b = s.box, tilt = 0;
      const cutter = bars(nb, 0.34, b.cx - 100, b.y - (tilt ? b.h * 0.25 : 0), 200, b.h * (tilt ? 1.5 : 1)).shape.rotate(tilt, b.cx, b.cy);
      return { shape: s.and(cutter), small: s, idea: `${cap1(sym.label)}, sliced into ${tilt ? 'slanting' : 'level'} bars.`, unit: barUnit(), angle: Math.abs(tilt), round: 0, weight: (b.h / nb) * 0.75, symbol: sym.id };
    },
  });
  const plain = (mode: DrawStyle['mode'], fit: number): Variant => ({
    key: mode, fit,
    make: () => {
      const s = draw(sym, mode, mode === 'line' ? lineW : c.s);
      if (!s) return null;
      const pieces = islands(s);
      const idea = mode === 'line' ? `${cap1(sym.label)}, drawn with one line of one width.` : pieces.length <= 1 ? `${cap1(sym.label)}, reduced to one flat shape.` : `${cap1(sym.label)}, reduced to ${num(Math.min(pieces.length, 12))} flat shapes.`;
      return { shape: s, idea, unit: unitOf(pieces[0] ?? s), round: c.soft * 8, weight: mode === 'line' ? lineW : 40, symbol: sym.id };
    },
  });
  out.push(plain(c.style.mode, 0.66), plain(c.line ? 'solid' : 'line', 0.5));
  return out;
}

/* ── 14 face ───────────────────────────────────────────────────────── */

function face(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  const s = clamp(c.s * 1.1, 10, 14);
  const tilt = c.rng.pick([-8, -5, 0, 5, 8]);
  const say = tilt ? `, tipped ${Math.abs(tilt)} degrees to one side` : '';
  out.push({
    key: 'smile', fit: 0.75,
    make: () => {
      const e = s * 0.72;
      const shape = merge([circle(27, 22, e), circle(73, 22, e), arc(50, 34, 44, s, 24, 156, 'round')]).rotate(tilt, 50, 50);
      return { shape, idea: `Two dots and one curve: a smiling face${say}.`, unit: circle(50, 50, 50), angle: Math.abs(tilt), round: s / 2, weight: s };
    },
  });
  out.push({
    key: 'wink', fit: 0.6 + 0.3 * c.fits('play', 'joy', 'rebellion', 'warmth'),
    make: () => {
      const e = s * 0.72;
      const shape = merge([circle(27, 22, e), line(63, 22, 83, 22, s, 'round'), arc(50, 34, 44, s, 24, 156, 'round')]).rotate(tilt, 50, 50);
      return { shape, idea: `A dot, a dash and one curve: a face that is winking${say}.`, unit: circle(50, 50, 50), angle: Math.abs(tilt), round: s / 2, weight: s };
    },
  });
  out.push({
    key: 'badge', fit: c.line ? 0.3 : 0.65,
    make: () => {
      const host = c.rng.pick(['arch', 'squircle'] as const);
      const body = host === 'arch' ? poly([[0, 100], [0, 0], [100, 0], [100, 100]], [4 + c.soft * 10, 50, 50, 4 + c.soft * 10]) : rect(0, 0, 100, 100, 26);
      const e = 7.5;
      const shape = body.cut(circle(33, 40, e), circle(67, 40, e), arc(50, 46, 26, 9, 35, 145, 'round'));
      return { shape, idea: `A solid ${host === 'arch' ? 'arch' : 'rounded square'} with two eyes and a smile cut into it.`, unit: unitOf(body), angle: 0, round: host === 'arch' ? 50 : 26, weight: 50 };
    },
  });
  if (c.L) {
    const L = c.L;
    if ('UVCD'.includes(L)) {
      out.push({
        key: 'letter-smile', fit: 0.95,
        make: () => {
          const st = s;
          const l = drawLetter(L, 'stroke', { stroke: st, soft: 1 });
          if (!l) return null;
          const turned = L === 'C' ? l.shape.rotate(-90) : L === 'D' ? l.shape.rotate(90) : l.shape;
          const mouth = turned.fit(8, 42, 84, 58);
          const e = st * 0.6;
          return { shape: merge([circle(30, 18, e), circle(70, 18, e), mouth]), idea: `Two dots over ${an(L)} ${L}${L === 'C' || L === 'D' ? ' lying on its back' : ''}: the letter is the smile.`, unit: circle(50, 50, 50), angle: 0, round: st / 2, weight: st * 0.6, letter: L };
        },
      });
    }
    out.push({
      key: 'letter-eyes', fit: c.line ? 0.4 : 0.8,
      make: () => {
        const l = drawLetter(L, 'block', { weight: 0.6, soft: Math.max(c.soft, 0.5) });
        if (!l) return null;
        const R = 15, pr = 6, W = l.width, look = c.rng.pick([-3, 3]);
        const xs = [W / 2 - R - 1, W / 2 + R + 1];
        const g = 6;
        const body = l.shape.cut(...xs.map((x) => circle(x, 2, R + g)));
        const eyes = xs.map((x) => circle(x, 2, R).cut(circle(x + look, 4, pr)));
        return { shape: body.add(...eyes), idea: `${An(L)} ${L} with a pair of eyes on top, so the letter becomes a character.`, unit: unitOf(eyes[0]), angle: 0, round: l.radius, weight: l.stroke, letter: L, parts: [{ shape: body, role: 'main' }, { shape: combine(eyes), role: 'accent' }] };
      },
    });
  }
  return out;
}

/* ── 15 seal ───────────────────────────────────────────────────────── */

type Holder = 'rounded square' | 'circle' | 'ten-sided badge' | 'shield' | 'arch';
function holder(kind: Holder, grow = 0): Shape {
  const a = -grow, b = 100 + grow, z = b - a;
  switch (kind) {
    case 'circle': return circle(50, 50, 50 + grow);
    case 'ten-sided badge': return ngon(50, 50, 51.5 + grow, 10, -90, 5);
    case 'shield': return poly([[a, a], [b, a], [b, 50], [50, b + 2], [a, 50]], [10, 10, 44, 16, 44]);
    case 'arch': return poly([[a, b], [a, a], [b, a], [b, b]], [6, z / 2, z / 2, 6]);
    default: return rect(a, a, z, z, 24 * (z / 100));
  }
}

function seal(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  const kinds = c.rng.shuffle<Holder>(['rounded square', 'circle', 'ten-sided badge', 'shield', 'arch']);
  const centreY: Record<Holder, number> = { 'rounded square': 50, circle: 50, 'ten-sided badge': 50, shield: 44, arch: 54 };
  const inner = (kind: Holder): number => (kind === 'rounded square' ? 58 : kind === 'shield' ? 46 : 52);
  const ringOf = (kind: Holder, w: number): Shape => holder(kind).cut(holder(kind, -w));
  if (c.L) {
    const L = c.L;
    // A ring inside a disc is a target, and a famous one; R, C or P in a circle is a legal notice.
    kinds.filter((k) => !('OQ'.includes(L) && (k === 'circle' || k === 'ten-sided badge')) && !('RCP'.includes(L) && k === 'circle')).slice(0, 2).forEach((kind, i) => {
      out.push({
        key: `letter-${kind}`, fit: 1 - i * 0.1,
        make: () => {
          const size = inner(kind);
          const l = drawLetter(L, 'stroke', { stroke: clamp((c.line ? c.s * 1.1 : 9.5) * (100 / size), 14, 21), soft: c.soft });
          if (!l) return null;
          const placed = place(l.shape, 50, centreY[kind], size);
          const w = clamp(c.s * 0.85, 7, 9);
          return c.line
            ? { shape: ringOf(kind, w).add(placed), idea: `${An(L)} ${L} standing inside ${kind === 'arch' ? 'an' : 'a'} ${kind} drawn as one line.`, unit: unitOf(l.shape), round: kind === 'circle' ? 50 : 24, weight: w, letter: L }
            : { shape: holder(kind).cut(placed), idea: `${An(L)} ${L} cut out of a solid ${kind}.`, unit: unitOf(l.shape), round: kind === 'circle' ? 50 : 24, weight: 50, letter: L };
        },
      });
    });
  }
  if (c.sym) {
    const sym = c.sym;
    kinds.slice(1, 3).forEach((kind, i) => {
      out.push({
        key: `symbol-${kind}`, fit: 0.9 - i * 0.1,
        make: () => {
          const size = inner(kind) + 2;
          const s = drawSym(c, c.line ? 'line' : 'solid', clamp(9.5 * (100 / size), 12, 16));
          if (!s) return null;
          const placed = place(s, 50, centreY[kind], size);
          const w = clamp(c.s * 0.85, 7, 9);
          return c.line
            ? { shape: ringOf(kind, w).add(placed), idea: `${cap1(sym.label)} inside ${kind === 'arch' ? 'an' : 'a'} ${kind} drawn as one line.`, unit: unitOf(s), round: kind === 'circle' ? 50 : 24, weight: w, symbol: sym.id }
            : { shape: holder(kind).cut(placed), idea: `${cap1(sym.label)} cut out of a solid ${kind}.`, unit: unitOf(s), round: kind === 'circle' ? 50 : 24, weight: 50, symbol: sym.id };
        },
      });
    });
  }
  return out;
}

/* ── 16 blob ───────────────────────────────────────────────────────── */

function blob(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  // Soft by nature: in a hard-edged school these recipes wait at the back of the queue.
  const suit = 0.45 + 0.55 * c.soft;
  const w = c.rng.pick([20, 22, 24]);
  if (c.L) {
    const L = c.L;
    out.push({
      key: 'letter', fit: suit,
      make: () => {
        const l = drawLetter(L, 'stroke', { stroke: w, soft: 1 });
        if (!l) return null;
        return { shape: roundCorners(l.shape, w * 0.36, 'concave'), idea: `${An(L)} ${L} made of soft bars that melt into each other where they meet.`, unit: rect(30, 0, 40, 100, 20), round: w / 2, weight: w, letter: L };
      },
    });
  }
  out.push({
    key: 'bars', fit: suit * 0.5 + 0.45 * c.fits('growth', 'rhythm', 'voice', 'play', 'joy', 'freshness', 'signal'),
    make: () => {
      const hs = c.rng.shuffle([56, 100, 76]);
      const bw = 38, step = 31;
      const list = hs.map((h, i) => rect(i * step, 100 - h, bw, h, bw / 2));
      return { shape: roundCorners(merge(list), 9, 'concave'), idea: 'Three soft bars of different heights, fused into one shape.', unit: rect(30, 0, 40, 100, 20), round: bw / 2, weight: bw };
    },
  });
  const lobes = c.rng.pick([3, 4, 5]);
  out.push({
    key: 'lobes', fit: suit * 0.5 + 0.45 * c.fits('community', 'care', 'nature', 'warmth', 'sharing', 'indulgence', 'beauty'),
    make: () => {
      const r = lobes === 3 ? 27 : lobes === 4 ? 24 : 21, d = 50 - r;
      const list = Array.from({ length: lobes }, (_, i) => {
        const a = ((-90 + (360 / lobes) * i) * Math.PI) / 180;
        return circle(50 + d * Math.cos(a), 50 + d * Math.sin(a), r);
      });
      return { shape: roundCorners(merge([...list, circle(50, 50, d * 0.8)]), r * 0.42, 'concave'), idea: `${Num(lobes)} round lobes fused into one soft shape.`, unit: circle(50, 50, 50), angle: 360 / lobes, round: r, weight: r * 2 };
    },
  });
  out.push({
    key: 'cross', fit: suit * 0.4 + 0.5 * c.fits('balance', 'exchange', 'connection', 'energy', 'play'),
    make: () => {
      const bw = 30;
      const a = rect(50 - bw / 2, 0, bw, 100, bw / 2).rotate(45, 50, 50), b = rect(50 - bw / 2, 14, bw, 72, bw / 2).rotate(-45, 50, 50);
      return { shape: roundCorners(a.add(b), 9, 'concave'), idea: 'A long soft bar and a short one crossing, fused where they meet.', unit: rect(30, 0, 40, 100, 20), angle: 45, round: bw / 2, weight: bw };
    },
  });
  return out;
}

/* ── 17 fold ───────────────────────────────────────────────────────── */

/** One plane of a folded ribbon: left edge, right edge, top at each, and how tall the plane is. Fold lines are vertical. */
type Plane = [x0: number, x1: number, topL: number, topR: number, thick: number];
type FoldPlan = { planes: Plane[]; turn?: number; flip?: boolean };
const FOLD: Record<string, FoldPlan> = {
  N: { planes: [[0, 28, 0, 0, 100], [28, 72, 0, 56, 44], [72, 100, 0, 0, 100]] },
  M: { planes: [[0, 22, 0, 0, 100], [22, 50, 0, 52, 48], [50, 78, 52, 0, 48], [78, 100, 0, 0, 100]] },
  W: { planes: [[0, 25, 0, 56, 44], [25, 50, 56, 14, 44], [50, 75, 14, 56, 44], [75, 100, 56, 0, 44]] },
  V: { planes: [[0, 50, 0, 56, 44], [50, 100, 56, 0, 44]] },
  A: { planes: [[0, 50, 56, 0, 44], [50, 100, 0, 56, 44]] },
};

function foldPlanes(p: FoldPlan, seam: number): Shape[] {
  const last = p.planes.length - 1;
  return p.planes.map(([x0, x1, tl, tr, th], i) => {
    const a = x0 + (i ? seam / 2 : 0), b = x1 - (i < last ? seam / 2 : 0);
    const k = (tr - tl) / (x1 - x0);
    const ya = tl + k * (a - x0), yb = tl + k * (b - x0);
    let o = poly([[a, ya], [b, yb], [b, yb + th], [a, ya + th]]);
    if (p.turn) o = o.rotate(p.turn, 50, 50);
    if (p.flip) o = o.flipX(50);
    return o;
  });
}

function fold(c: FamilyCtx): Variant[] {
  const out: Variant[] = [];
  const seam = clamp(c.s * 0.4, 3.5, 4.5);
  const build = (planes: (g: number) => Shape[], idea: string, angle: number, letter?: string): Draft => {
    const fine = planes(seam), wide = planes(8.5);
    return {
      shape: combine(fine), small: combine(wide), idea, unit: unitOf(fine[Math.min(1, fine.length - 1)]), angle, round: 0, weight: 44, letter,
      parts: [{ shape: combine(fine.filter((_, i) => i % 2 === 0)), role: 'main' }, { shape: combine(fine.filter((_, i) => i % 2 === 1)), role: 'second' }],
    };
  };
  const plan = c.L && FOLD[c.L];
  if (plan) {
    const L = c.L, n = plan.planes.length;
    out.push({ key: 'letter', fit: 1, make: () => build((g) => foldPlanes(plan, g), `${An(L)} ${L} folded from one ribbon in ${num(n)} flat planes.`, 52, L) });
  }
  if (c.L === 'Z') {
    out.push({
      key: 'letter', fit: 1,
      make: () => build((g) => [rect(0, 0, 100, 27), poly([[58, 27 + g], [100, 27 + g], [42, 73 - g], [0, 73 - g]]), rect(0, 73, 100, 27)], 'A Z folded from one ribbon in three flat planes.', 38, 'Z'),
    });
  }
  if (c.L === 'K') {
    out.push({
      key: 'letter', fit: 1,
      make: () => build((g) => [rect(0, 0, 30, 100), poly([[30 + g, 50 - g / 2], [62, 0], [100, 0], [68 + g, 50 - g / 2]]), poly([[30 + g, 50 + g / 2], [68 + g, 50 + g / 2], [100, 100], [62, 100]])], 'A K folded from one ribbon: an upright and two planes that open from its middle.', 53, 'K'),
    });
  }
  const arrowTurn = c.rng.pick([-90, 180, -135]);
  out.push({
    key: 'arrow', fit: 0.45 + 0.5 * c.fits('speed', 'guidance', 'journey', 'future', 'ambition', 'transformation'),
    make: () => build((g) => foldPlanes({ planes: [[0, 50, 0, 56, 44], [50, 100, 56, 0, 44]], turn: arrowTurn }, g), `Two planes folded into an arrow that points ${arrowTurn === -90 ? 'forward' : arrowTurn === 180 ? 'up' : 'up and forward'}.`, 48),
  });
  out.push({
    key: 'ribbon', fit: 0.45 + 0.45 * c.fits('flow', 'rhythm', 'journey', 'transformation', 'layers', 'exchange'),
    make: () => {
      const n = c.rng.pick([3, 4, 4]), w = 100 / n, lo = c.rng.pick([56, 44]), start = c.rng.chance(0.5);
      // A strip folded back and forth: its top edge runs high, low, high across the fold lines.
      const tops = Array.from({ length: n + 1 }, (_, i) => ((i % 2 === 0) === start ? 0 : lo));
      const planes: Plane[] = Array.from({ length: n }, (_, i) => [i * w, (i + 1) * w, tops[i], tops[i + 1], 100 - lo]);
      return build((g) => foldPlanes({ planes }, g), `${Num(n)} planes of one strip, folded back and forth like a concertina.`, Math.round((Math.atan2(lo, w) * 180) / Math.PI));
    },
  });
  return out;
}

export const FAMILIES: Record<MarkFamily, (c: FamilyCtx) => Variant[]> = {
  initial, monogram, hybrid, cut, grid, stripe, radial, knot, overlap: overlapF, loop, echo, tiles, picture, face, seal, blob, fold,
};
export const ALL_FAMILIES = Object.keys(FAMILIES) as MarkFamily[];
/** Families that can draw something for a name with no Latin initial and no symbol. */
export const ABSTRACT_FAMILIES: MarkFamily[] = ['cut', 'grid', 'stripe', 'radial', 'knot', 'overlap', 'loop', 'echo', 'tiles', 'face', 'blob', 'fold'];

export type { Letter };
