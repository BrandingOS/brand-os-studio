/**
 * The wordmark: a name set in the school's display face, with ONE thing done
 * to it — or nothing, when nothing suits.
 *
 * Each treatment is a single precise operation on real glyph outlines, sized
 * from the face itself: the slice is a share of the cap height, a stencil
 * bridge is a share of the stem, a softened corner never exceeds a third of
 * the stem. That is what keeps an alteration looking like the type designer's
 * decision and not like damage. When a treatment has nothing to act on (no i
 * to dot, no o to swap) the answer is the plain setting, spaced properly, and
 * `treatment` says so.
 *
 * Output is in cap-height units: baseline y = 0, cap line y = −100, ink starts at x = 0.
 */
import type { DrawWordmark } from '../core/contracts';
import { circle, glyph, path, poly, rect, type Shape } from '../core/geo';
import { hasArabic, setLine, type SetLine } from '../core/typeset';
import type { FaceUse, Wordmark, WordTreatment } from '../core/types';
import { pathBox, transformPath } from './pathData';
import { islands, roundCorners } from './shapeKit';

interface Metrics { size: number; cap: number; x: number; stem: number }
const metricCache = new Map<string, Metrics>();

/** The size at which this face's capitals are 100 tall, and what its stems and x-height measure there. */
function metrics(face: FaceUse): Metrics {
  const key = `${face.family}|${face.weight}`;
  const hit = metricCache.get(key);
  if (hit) return hit;
  const probe = { ...face, case: 'as-is' as const, tracking: 0 };
  const hBox = pathBox(setLine(probe, 'H', 1000).d);
  const size = hBox.h > 0 ? (1000 * 100) / hBox.h : 140;
  const xBox = pathBox(setLine(probe, 'x', size).d);
  let stem = 12;
  try {
    const l = glyph(setLine(probe, 'I', size).d);
    const band = l.and(rect(-500, -56, 1000, 12));
    if (!band.empty) stem = band.box.w;
    const lo = glyph(setLine(probe, 'l', size).d).and(rect(-500, -56, 1000, 12));
    if (!lo.empty) stem = Math.min(stem, lo.box.w);
  } catch {
    /* keep the default */
  }
  const m = { size, cap: 100, x: xBox.h || 68, stem: Math.max(4, Math.min(40, stem)) };
  metricCache.set(key, m);
  return m;
}

/** Capitals need air; lowercase is set a little tight. The school's own tracking is the starting point. */
function trackingFor(face: FaceUse, text: string): number {
  const shown = face.case === 'upper' ? text.toUpperCase() : face.case === 'lower' ? text.toLowerCase() : text;
  const caps = shown === shown.toUpperCase() && /[A-Z]/.test(shown);
  if (caps) return Math.max(0.035, Math.min(0.14, face.tracking + 0.05));
  return Math.max(-0.02, Math.min(0.03, face.tracking));
}

interface Piece { char: string; shape: Shape; x: number; advance: number }

function holesOf(s: Shape): Array<{ x: number; y: number; w: number; h: number; d: string }> {
  const item = s.item as unknown as { children?: Array<{ area: number; pathData: string; bounds: { x: number; y: number; width: number; height: number } }> };
  const kids = item.children ?? [];
  if (kids.length < 2) return [];
  const sign = Math.sign(kids.reduce((a, k) => (Math.abs(k.area) > Math.abs(a.area) ? k : a)).area);
  return kids.filter((k) => Math.sign(k.area) !== sign && Math.abs(k.area) > 4).map((k) => ({ x: k.bounds.x, y: k.bounds.y, w: k.bounds.width, h: k.bounds.height, d: k.pathData }));
}

type Result = { pieces: Piece[]; accent?: Shape } | null;

function dot(pieces: Piece[], m: Metrics, symbol?: string): Result {
  const i = pieces.findIndex((p) => p.char === 'i' || p.char === 'j');
  if (i < 0) return null;
  const parts = islands(pieces[i].shape);
  if (parts.length < 2) return null;
  const tittle = parts.reduce((a, b) => (b.box.cy < a.box.cy ? b : a));
  if (tittle.box.y + tittle.box.h > -m.x * 0.98) return null;
  const rest = parts.filter((p) => p !== tittle);
  const b = tittle.box;
  let fresh: Shape;
  if (symbol) {
    const side = Math.max(b.w, b.h) * 1.5;
    // It stands where the dot stood: same foot, same centre line.
    fresh = path(symbol).fit(b.cx - side / 2, b.y + b.h - side, side, side);
  } else {
    const roundDot = tittle.area / (b.w * b.h) < 0.9;
    // Same optical weight in the other shape: a square needs ~89% of the circle's width to weigh the same.
    fresh = roundDot ? rect(b.cx - b.w * 0.445, b.y + b.h - b.w * 0.89, b.w * 0.89, b.w * 0.89) : circle(b.cx, b.cy, (Math.max(b.w, b.h) * 1.13) / 2);
  }
  const next = pieces.slice();
  next[i] = { ...pieces[i], shape: rest.reduce((a, s) => a.add(s)).add(fresh) };
  return { pieces: next, accent: fresh };
}

function slice(pieces: Piece[], m: Metrics, lower: boolean): Result {
  const h = Math.max(4, Math.min(m.stem * 0.5, 7));
  const y = lower ? -m.x * 0.5 : -m.cap * 0.5;
  const band = rect(-1e4, y - h / 2, 2e4, h);
  return { pieces: pieces.map((p) => ({ ...p, shape: p.shape.cut(band) })) };
}

function stencil(pieces: Piece[], m: Metrics): Result {
  const w = Math.max(4.6, m.stem * 0.42);
  let any = false;
  const next = pieces.map((p) => {
    const holes = holesOf(p.shape);
    if (!holes.length) return p;
    any = true;
    const b = p.shape.box;
    // One bridge per counter, on its centre line. An A is opened through its bar only, never its point.
    const cuts = holes.map((h) => ('A4'.includes(p.char) ? rect(h.x + h.w / 2 - w / 2, h.y + h.h * 0.6, w, b.y + b.h - h.y) : rect(h.x + h.w / 2 - w / 2, b.y - 2, w, b.h + 4)));
    return { ...p, shape: p.shape.cut(...cuts) };
  });
  return any ? { pieces: next } : null;
}

function counter(pieces: Piece[]): Result {
  const order = 'oO0QaedbpqgDPRAB469';
  let best = -1, rank = 99;
  pieces.forEach((p, i) => {
    const r = order.indexOf(p.char);
    if (r >= 0 && r < rank && holesOf(p.shape).length) { best = i; rank = r; }
  });
  if (best < 0) return null;
  const holes = holesOf(pieces[best].shape);
  const big = holes.reduce((a, b) => (b.w * b.h > a.w * a.h ? b : a));
  const fill = path(big.d);
  const next = pieces.slice();
  next[best] = { ...pieces[best], shape: pieces[best].shape.add(fill) };
  return { pieces: next, accent: fill };
}

function shear(pieces: Piece[], m: Metrics, angle: number): Result {
  const a = Math.max(14, Math.min(34, angle || 24));
  const bandH = Math.max(4, m.cap * 0.05);
  const tops = pieces.filter((p) => !p.shape.empty).map((p) => p.shape.box.y);
  if (!tops.length) return null;
  const peak = Math.min(...tops);
  let any = false;
  const next = pieces.map((p) => {
    if (p.shape.empty) return p;
    const b = p.shape.box;
    // Only the tallest strokes of the word are cut, so the rule reads as one decision.
    if (b.y > peak + m.cap * 0.035) return p;
    const cuts: Shape[] = [];
    for (const isl of islands(p.shape.and(rect(b.x - 1, b.y - 1, b.w + 2, bandH + 1)))) {
      const ib = isl.box;
      const flat = isl.area > ib.w * ib.h * 0.86 && ib.h > bandH * 0.8;
      if (!flat || ib.w < m.stem * 0.7 || ib.w > m.stem * 1.6) continue;
      const drop = ib.w * Math.tan((a * Math.PI) / 180);
      cuts.push(poly([[ib.x - 0.5, b.y - 1], [ib.x + ib.w + 0.5, b.y - 1], [ib.x - 0.5, b.y + drop]]));
    }
    if (!cuts.length) return p;
    any = true;
    return { ...p, shape: p.shape.cut(...cuts) };
  });
  return any ? { pieces: next } : null;
}

function swap(pieces: Piece[], symbol?: string): Result {
  if (!symbol) return null;
  const i = pieces.findIndex((p) => 'oO0'.includes(p.char) && p.char !== '' && !p.shape.empty);
  if (i < 0) return null;
  const sym = path(symbol);
  const sb = sym.box;
  if (sb.w / sb.h < 0.72 || sb.w / sb.h > 1.38) return null;
  const b = pieces[i].shape.box;
  // Same height as the letter it replaces, overshoot included, on the same centre line.
  const k = b.h / sb.h;
  const fresh = sym.scale(k, k, sb.cx, sb.cy).move(b.cx - sb.cx, b.cy - sb.cy);
  const grow = fresh.box.w - b.w;
  const next = pieces.map((p, j) => (j < i ? p : j === i ? { ...p, shape: fresh.move(grow / 2, 0) } : { ...p, shape: p.shape.move(grow, 0) }));
  return { pieces: next, accent: fresh.move(grow / 2, 0) };
}

const ROUND_PAIRS = ['oo', 'OO', '00', 'oc', 'co', 'ee', 'OC', 'CO', 'OG', 'OQ'];
const BAR_PAIRS = ['tt', 'ff', 'ft', 'tf', 'TT', 'FT', 'TF', 'rt', 'ET', 'TY', 'LT'];
function join(pieces: Piece[], m: Metrics): Result {
  for (let i = 0; i < pieces.length - 1; i++) {
    const pair = pieces[i].char + pieces[i + 1].char;
    const round = ROUND_PAIRS.includes(pair), bar = BAR_PAIRS.includes(pair);
    if (!round && !bar) continue;
    const a = pieces[i].shape.box, b = pieces[i + 1].shape.box;
    const gap = b.x - (a.x + a.w);
    // Round letters share one stroke; barred letters share the bar.
    const pull = gap + (round ? m.stem * 0.92 : m.stem * 0.3);
    if (pull <= 0) continue;
    const next = pieces.map((p, j) => (j <= i ? p : { ...p, shape: p.shape.move(-pull, 0) }));
    const fused = next[i].shape.add(next[i + 1].shape);
    next[i] = { ...next[i], shape: fused };
    next[i + 1] = { ...next[i + 1], shape: path('') };
    return { pieces: next };
  }
  return null;
}

function soft(pieces: Piece[], m: Metrics): Result {
  const r = Math.max(2.2, Math.min(m.stem * 0.34, 6));
  return { pieces: pieces.map((p) => ({ ...p, shape: roundCorners(p.shape, r, 'all', 30) })) };
}

function finish(d: string, accent: string | undefined, line: SetLine, m: Metrics, treatment: WordTreatment, text: string): Wordmark {
  const b = pathBox(d);
  return {
    d: transformPath(d, 1, -b.x, 0),
    accent: accent ? transformPath(accent, 1, -b.x, 0) : undefined,
    width: Math.round(b.w * 100) / 100,
    ascent: Math.round(Math.max(-b.y, 0) * 100) / 100,
    descent: Math.round(Math.max(b.y + b.h, 0) * 100) / 100,
    xHeight: Math.round(m.x * 100) / 100,
    treatment,
    text,
  };
}

export const drawWordmark: DrawWordmark = (name, face, treatment, o) => {
  const raw = name.trim().replace(/\s+/g, ' ');
  const m = metrics(face);
  const set: FaceUse = { ...face, tracking: trackingFor(face, raw) };
  const line = setLine(set, raw, m.size, 0, 0);
  const text = hasArabic(raw) ? raw : face.case === 'upper' ? raw.toUpperCase() : face.case === 'lower' ? raw.toLowerCase() : raw;
  const plain = (): Wordmark => finish(line.d, undefined, line, m, 'plain', text);
  if (treatment === 'plain' || hasArabic(raw) || !line.d) return plain();
  try {
    const pieces: Piece[] = line.glyphs.map((g) => ({ char: g.char, shape: g.d ? glyph(g.d) : path(''), x: g.x, advance: g.advance }));
    const lower = text === text.toLowerCase() && /[a-z]/.test(text);
    let res: Result = null;
    switch (treatment) {
      case 'dot': res = dot(pieces, m, o.symbol); break;
      case 'slice': res = slice(pieces, m, lower); break;
      case 'stencil': res = stencil(pieces, m); break;
      case 'counter': res = counter(pieces); break;
      case 'shear': res = shear(pieces, m, o.angle ?? 24); break;
      case 'swap': res = swap(pieces, o.symbol); break;
      case 'join': res = join(pieces, m); break;
      case 'soft': res = soft(pieces, m); break;
    }
    if (!res) return plain();
    const d = res.pieces.filter((p) => !p.shape.empty).map((p) => p.shape.d).join('');
    if (!d) return plain();
    return finish(d, res.accent?.d, line, m, treatment, text);
  } catch {
    return plain();
  }
};
