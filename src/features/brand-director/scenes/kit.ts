/**
 * The scenes' drawing kit.
 *
 * Every scene is a string of SVG built from one World, so the same few jobs
 * come up everywhere: place the mark by its real bounds, set a lockup, fit a
 * headline to a box, mirror a layout for a right-to-left name, make a soft
 * shadow. They live here once so a scene file reads as a layout, not plumbing.
 *
 * A `Painter` owns one canvas. Layouts are written left-to-right; the painter
 * mirrors every box and anchor when the brand's name is Arabic, which is how
 * an Arabic world aligns right without a second copy of each layout.
 */
import { path as geoPath, type Box } from '../core/geo';
import { contrast, mix } from '../core/color';
import { rng, type Rng } from '../core/rng';
import { nid, r2 } from '../core/svg';
import { fontFor, hasArabic, setBlock, setLine, type SetBlock } from '../core/typeset';
import type { Couple, FaceUse, Mark, World } from '../core/types';

export interface Rect { x: number; y: number; w: number; h: number }
export type Anchor = 'l' | 'c' | 'r';

/* ── Measured geometry, cached per path ────────────────────────────── */

const boxes = new Map<string, Box>();
/** True bounds of any path. Marks say 0–100, but a layout that trusts a number it can measure is a layout that drifts. */
export function boundsOf(d: string): Box {
  let b = boxes.get(d);
  if (!b) {
    b = geoPath(d, false).box;
    if (boxes.size > 400) boxes.clear();
    boxes.set(d, b);
  }
  return b;
}

/** Transform that puts a path's bounds centred on (cx, cy) with its long side = `size`. */
export function fitT(d: string, cx: number, cy: number, size: number, rot = 0): string {
  const b = boundsOf(d);
  const s = size / Math.max(b.w, b.h, 1e-6);
  return `translate(${r2(cx)} ${r2(cy)})${rot ? ` rotate(${r2(rot)})` : ''} scale(${Math.round(s * 1e5) / 1e5}) translate(${r2(-b.cx)} ${r2(-b.cy)})`;
}
export const shape = (d: string, cx: number, cy: number, size: number, fill: string, rot = 0, extra = ''): string =>
  `<path d="${d}" fill="${fill}" fill-rule="evenodd" transform="${fitT(d, cx, cy, size, rot)}"${extra ? ` ${extra}` : ''}/>`;
/** The mark inside a box, centred, as large as fits. */
export function markIn(m: Mark, x: number, y: number, w: number, h: number, fill: string, rot = 0, extra = ''): string {
  const b = boundsOf(m.d);
  const s = Math.min(w / b.w, h / b.h);
  return shape(m.d, x + w / 2, y + h / 2, s * Math.max(b.w, b.h), fill, rot, extra);
}
/** Size (w, h) of the mark when its long side is `size`. */
export function markSize(m: Mark, size: number): [number, number] {
  const b = boundsOf(m.d);
  const s = size / Math.max(b.w, b.h);
  return [b.w * s, b.h * s];
}

const rasters = new Map<string, Float32Array>();
/** Coverage of a path on an n×n grid over the square around its bounds, 0–1 per cell. */
export function coverage(d: string, n: number): Float32Array {
  const key = `${n}|${d}`;
  let out = rasters.get(key);
  if (out) return out;
  const s = geoPath(d, false);
  const b = s.box;
  const side = Math.max(b.w, b.h), x0 = b.cx - side / 2, y0 = b.cy - side / 2, c = side / n;
  out = new Float32Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let k = 0;
      for (const [ox, oy] of [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]]) if (s.contains(x0 + (i + ox) * c, y0 + (j + oy) * c)) k++;
      out[j * n + i] = k / 4;
    }
  if (rasters.size > 40) rasters.clear();
  rasters.set(key, out);
  return out;
}

export interface Construction { box: Box; circles: Array<{ cx: number; cy: number; r: number }>; anchors: Array<[number, number]> }
const built = new Map<string, Construction>();
/** The circles a mark was really drawn with: every curved edge is tested for being an arc, and arcs give up their circle. */
export function constructionOf(d: string): Construction {
  const hit = built.get(d);
  if (hit) return hit;
  const s = geoPath(d, false);
  interface Pt { x: number; y: number }
  interface Curve { isStraight(): boolean; getPointAtTime(t: number): Pt; length: number }
  interface Sub { curves?: Curve[]; segments?: Array<{ point: Pt }>; children?: Sub[] }
  const item = s.item as unknown as Sub;
  const subs = item.children?.length ? item.children : [item];
  const circles: Construction['circles'] = [];
  const anchors: Construction['anchors'] = [];
  for (const sub of subs) {
    for (const g of sub.segments ?? []) anchors.push([g.point.x, g.point.y]);
    for (const c of sub.curves ?? []) {
      if (c.isStraight() || c.length < 3) continue;
      const a = c.getPointAtTime(0), m = c.getPointAtTime(0.5), b = c.getPointAtTime(1);
      const det = 2 * (a.x * (m.y - b.y) + m.x * (b.y - a.y) + b.x * (a.y - m.y));
      if (Math.abs(det) < 1e-3) continue;
      const sq = (q: Pt) => q.x * q.x + q.y * q.y;
      const cx = (sq(a) * (m.y - b.y) + sq(m) * (b.y - a.y) + sq(b) * (a.y - m.y)) / det;
      const cy = (sq(a) * (b.x - m.x) + sq(m) * (a.x - b.x) + sq(b) * (m.x - a.x)) / det;
      const r = Math.hypot(a.x - cx, a.y - cy);
      if (r < 3 || r > 90) continue;
      const ok = [0.25, 0.75].every((t) => { const q = c.getPointAtTime(t); return Math.abs(Math.hypot(q.x - cx, q.y - cy) - r) < 0.35; });
      if (ok && !circles.some((o) => Math.abs(o.cx - cx) < 1 && Math.abs(o.cy - cy) < 1 && Math.abs(o.r - r) < 1)) circles.push({ cx, cy, r });
    }
  }
  circles.sort((p, q) => q.r - p.r);
  const out = { box: s.box, circles: circles.slice(0, 7), anchors: anchors.slice(0, 80) };
  if (built.size > 60) built.clear();
  built.set(d, out);
  return out;
}

/* ── Colour ────────────────────────────────────────────────────────── */

export const couples = (w: World): Couple[] => w.palette.couples;
export const cp = (w: World, i: number): Couple => w.palette.couples[((i % w.palette.couples.length) + w.palette.couples.length) % w.palette.couples.length];
/** Whichever of the candidates reads best on `bg`. */
export const best = (bg: string, ...c: string[]): string => c.reduce((a, b) => (contrast(b, bg) > contrast(a, bg) ? b : a));
/** Object shading only: a colour pushed towards black or white. Never used as a brand colour. */
export const dark = (hex: string, k: number): string => mix(hex, '#000000', k);
export const light = (hex: string, k: number): string => mix(hex, '#ffffff', k);
export const isDark = (hex: string): boolean => contrast(hex, '#ffffff') > contrast(hex, '#000000');

/* ── Lockups ───────────────────────────────────────────────────────── */

export type LockupKind = 'h' | 'v' | 'mark' | 'word';
interface Lockup { inner: (fill: string, markFill?: string) => string; w: number; h: number }

function lockup(world: World, kind: LockupKind, rtl: boolean): Lockup {
  const m = world.mark, wm = world.wordmark;
  const wb = boundsOf(wm.d);
  const word = (x: number, y: number, fill: string) => `<path d="${wm.d}" fill="${fill}" transform="translate(${r2(x - wb.x)} ${r2(y - wb.y)})"/>`;
  if (kind === 'word') return { inner: (f) => word(0, 0, f), w: wb.w, h: wb.h };
  if (kind === 'mark') {
    const [mw, mh] = markSize(m, 100);
    return { inner: (f, mf) => markIn(m, 0, 0, mw, mh, mf ?? f), w: mw, h: mh };
  }
  if (kind === 'h') {
    const ms = Math.max(150, wb.h * 1.02);
    const [mw, mh] = markSize(m, ms);
    const gap = ms * 0.3;
    // The mark centres on the middle of the capitals, which is what the eye lines up.
    const capMid = -50 - wb.y;
    const top = Math.min(capMid - mh / 2, 0), bottom = Math.max(capMid + mh / 2, wb.h);
    const h = bottom - top, w = mw + gap + wb.w;
    return {
      w, h,
      inner: (f, mf) => (rtl
        ? word(0, -top, f) + markIn(m, wb.w + gap, capMid - mh / 2 - top, mw, mh, mf ?? f)
        : markIn(m, 0, capMid - mh / 2 - top, mw, mh, mf ?? f) + word(mw + gap, -top, f)),
    };
  }
  const ms = Math.max(170, Math.min(wb.w * 0.5, 300));
  const [mw, mh] = markSize(m, ms);
  const gap = 64, w = Math.max(wb.w, mw);
  return { w, h: mh + gap + wb.h, inner: (f, mf) => markIn(m, (w - mw) / 2, 0, mw, mh, mf ?? f) + word((w - wb.w) / 2, mh + gap, f) };
}

/* ── Painter ───────────────────────────────────────────────────────── */

export interface FitOptions { align?: Anchor; valign?: 't' | 'm' | 'b'; maxLines?: number; maxSize?: number }
export interface Placed extends Rect { svg: string }

export class Painter {
  readonly world: World;
  readonly rtl: boolean;
  readonly rng: Rng;
  readonly defs: string[] = [];
  constructor(world: World, readonly W: number, readonly H: number, salt: string, defs?: string[]) {
    this.world = world;
    this.rtl = hasArabic(world.brief.name);
    this.rng = rng(`${world.seed}/${salt}`);
    if (defs) this.defs = defs;
  }
  /** A painter for a sub-canvas (artwork that will be transformed onto an object). Shares defs. */
  sub(w: number, h: number, salt: string): Painter {
    return new Painter(this.world, w, h, salt, this.defs);
  }
  get face(): { d: FaceUse; t: FaceUse; l: FaceUse } {
    const t = this.world.type;
    return { d: t.display, t: t.text, l: t.label };
  }
  /** Mirrors an x-range for right-to-left worlds. */
  mx(x: number, w = 0): number {
    return this.rtl ? this.W - x - w : x;
  }
  private ma(a: Anchor): Anchor {
    return !this.rtl ? a : a === 'l' ? 'r' : a === 'r' ? 'l' : 'c';
  }
  rect(x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = ''): string {
    return `<rect x="${r2(this.mx(x, w))}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" fill="${fill}"${rx ? ` rx="${r2(rx)}"` : ''}${extra ? ` ${extra}` : ''}/>`;
  }
  /** One line; `x` is the anchor point, `y` the baseline. */
  line(face: FaceUse, text: string, x: number, y: number, size: number, fill: string, a: Anchor = 'l', extra = ''): string {
    const an = this.ma(a), px = this.mx(x);
    const w = setLine(face, tidy(face, text), size).width;
    const l = setLine(face, tidy(face, text), size, an === 'l' ? px : an === 'c' ? px - w / 2 : px - w, y);
    return `<path d="${slim(l.d, size < 48 ? 1 : 2)}" fill="${fill}"${extra ? ` ${extra}` : ''}/>`;
  }
  lab(text: string, x: number, y: number, size: number, fill: string, a: Anchor = 'l', extra = ''): string {
    return this.line(this.face.l, text, x, y, size, fill, a, extra);
  }
  width(face: FaceUse, text: string, size: number): number {
    return setLine(face, tidy(face, text), size).width;
  }
  /** One line scaled to exactly fill a width (and no taller than `maxH` of capitals). */
  span(face: FaceUse, text: string, x: number, y: number, w: number, fill: string, maxH = Infinity, a: Anchor = 'l'): Placed {
    const probe = setLine(face, tidy(face, text), 100);
    const size = Math.min((w / probe.width) * 100, (maxH / probe.capHeight) * 100);
    const tw = (probe.width * size) / 100, cap = (probe.capHeight * size) / 100;
    const ax = a === 'l' ? x : a === 'c' ? x + w / 2 : x + w;
    return { svg: this.line(face, text, ax, y + cap, size, fill, a), x: this.mx(a === 'l' ? x : a === 'c' ? x + (w - tw) / 2 : x + w - tw, tw), y, w: tw, h: cap };
  }
  /** The largest setting that fits the box. Returns the block and its true placed bounds. */
  fit(face: FaceUse, text: string, box: Rect, fill: string, o: FitOptions = {}): Placed & { block: SetBlock } {
    const a = this.ma(o.align ?? 'l');
    const bx = this.mx(box.x, box.w);
    const b = quickFit(face, tidy(face, text), { x: bx, y: box.y, w: box.w, h: box.h, align: a === 'l' ? 'left' : a === 'c' ? 'center' : 'right', maxLines: o.maxLines ?? 5, maxSize: o.maxSize });
    const dy = o.valign === 'm' ? (box.h - b.height) / 2 : o.valign === 'b' ? box.h - b.height : 0;
    const x = a === 'l' ? bx : a === 'c' ? bx + (box.w - b.width) / 2 : bx + box.w - b.width;
    return { svg: `<path d="${slim(b.d, b.size < 48 ? 1 : 2)}" fill="${fill}"${dy ? ` transform="translate(0 ${r2(dy)})"` : ''}/>`, block: b, x, y: box.y + dy, w: b.width, h: b.height };
  }
  /** The size `fit` would choose, without drawing anything. */
  fitSize(face: FaceUse, text: string, box: Rect, o: FitOptions = {}): number {
    return quickFit(face, tidy(face, text), { x: 0, y: 0, w: box.w, h: box.h, maxLines: o.maxLines ?? 5, maxSize: o.maxSize, dry: true }).size;
  }
  /** Running text at a fixed size, wrapped. */
  para(face: FaceUse, text: string, x: number, y: number, w: number, size: number, fill: string, a: Anchor = 'l'): Placed {
    const an = this.ma(a);
    const bx = this.mx(x, w);
    const b = setBlock(face, tidy(face, text), { x: an === 'l' ? bx : an === 'c' ? bx + w / 2 : bx + w, y, size, maxWidth: w, align: an === 'l' ? 'left' : an === 'c' ? 'center' : 'right' });
    // Reading text is the heaviest thing on a page and the smallest: one decimal is plenty.
    return { svg: `<path d="${slim(b.d, 1)}" fill="${fill}"/>`, x: bx, y, w: b.width, h: b.height };
  }
  /** A lockup fitted inside a box. */
  logo(kind: LockupKind, box: Rect, fill: string, a: Anchor = 'l', valign: 't' | 'm' | 'b' = 'm', markFill?: string): Placed {
    const L = lockup(this.world, kind, this.rtl);
    const s = Math.min(box.w / L.w, box.h / L.h);
    const w = L.w * s, h = L.h * s, an = this.ma(a), bx = this.mx(box.x, box.w);
    const x = an === 'l' ? bx : an === 'c' ? bx + (box.w - w) / 2 : bx + box.w - w;
    const y = valign === 't' ? box.y : valign === 'm' ? box.y + (box.h - h) / 2 : box.y + box.h - h;
    return { svg: `<g transform="translate(${r2(x)} ${r2(y)}) scale(${Math.round(s * 1e5) / 1e5})">${L.inner(fill, markFill)}</g>`, x, y, w, h };
  }
  /** Width ÷ height of a lockup, for sizing a box before placing it. */
  aspect(kind: LockupKind): number {
    const L = lockup(this.world, kind, this.rtl);
    return L.w / L.h;
  }
  /** The mark by centre and long side. Mirrored position, never a mirrored drawing. */
  mark(cx: number, cy: number, size: number, fill: string, rot = 0, extra = ''): string {
    return shape(this.world.mark.d, this.mx(cx), cy, size, fill, rot, extra);
  }
  label(i: number): string {
    const l = this.world.voice.labels;
    return l.length ? l[((i % l.length) + l.length) % l.length] : this.world.brief.name;
  }
  headline(i: number): string {
    const h = this.world.voice.headlines;
    return h.length ? h[((i % h.length) + h.length) % h.length] : this.world.voice.tagline || this.world.brief.name;
  }

  /* defs */
  blur(sd: number): string {
    const id = nid('f');
    this.defs.push(`<filter id="${id}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${r2(sd)}"/></filter>`);
    return id;
  }
  lin(stops: Array<[number, string, number?]>, x1 = 0, y1 = 0, x2 = 0, y2 = 1, units: 'objectBoundingBox' | 'userSpaceOnUse' = 'objectBoundingBox'): string {
    const id = nid('g');
    this.defs.push(`<linearGradient id="${id}" gradientUnits="${units}" x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`);
    return `url(#${id})`;
  }
  rad(stops: Array<[number, string, number?]>, cx = 0.5, cy = 0.5, r = 0.5): string {
    const id = nid('g');
    this.defs.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</radialGradient>`);
    return `url(#${id})`;
  }
  clip(inner: string): string {
    const id = nid('c');
    this.defs.push(`<clipPath id="${id}">${inner}</clipPath>`);
    return id;
  }
  /** A soft cast shadow: the same silhouette, blurred, dropped and thinned. */
  shadow(silhouette: string, dx: number, dy: number, sd: number, opacity = 0.28): string {
    return `<g filter="url(#${this.blur(sd)})" opacity="${opacity}" transform="translate(${r2(dx)} ${r2(dy)})">${silhouette}</g>`;
  }
}

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const inset = (r: Rect, m: number): Rect => ({ x: r.x + m, y: r.y + m, w: r.w - 2 * m, h: r.h - 2 * m });

/**
 * The same outline in fewer bytes: relative coordinates at `dp` decimals.
 * Text outlines are most of every file. Each step is measured from the
 * ROUNDED point before it, so the rounding never adds up along a contour.
 */
export function slim(d: string, dp = 2): string {
  const k = 10 ** dp, out: string[] = [];
  const fmt = (v: number) => { const t = String(Math.round(v * k) / k); return t.startsWith('0.') ? t.slice(1) : t.startsWith('-0.') ? `-${t.slice(2)}` : t; };
  const join = (a: string[]) => a.map((t, i) => (i && t[0] !== '-' ? ` ${t}` : t)).join('');
  let cx = 0, cy = 0, sx = 0, sy = 0;
  const re = /([MLQCZHV])([^MLQCZHV]*)/g;
  for (let m = re.exec(d); m; m = re.exec(d)) {
    const c = m[1], n = m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/g)?.map(Number) ?? [];
    if (c === 'Z') { out.push('z'); cx = sx; cy = sy; continue; }
    if (c === 'M') { cx = Math.round(n[0] * k) / k; cy = Math.round(n[1] * k) / k; sx = cx; sy = cy; out.push(`M${cx} ${cy}`); continue; }
    if (c === 'H' || c === 'V') { const v = Math.round(n[0] * k) / k; out.push(c === 'H' ? `h${fmt(v - cx)}` : `v${fmt(v - cy)}`); if (c === 'H') cx = v; else cy = v; continue; }
    const step = c === 'L' ? 2 : c === 'Q' ? 4 : 6;
    for (let i = 0; i + step <= n.length; i += step) {
      const p = n.slice(i, i + step).map((v) => Math.round(v * k) / k), ex = p[step - 2], ey = p[step - 1];
      if (c === 'L' && ex === cx && ey === cy) continue;
      out.push(c.toLowerCase() + join(p.map((v, j) => fmt(v - (j % 2 ? cy : cx)))));
      cx = ex; cy = ey;
    }
  }
  return out.join('');
}

const tidied = new Map<string, string>();
/**
 * Arabic text with the characters its typeface cannot draw taken out. The
 * Arabic cuts we hold have no Latin full stop, and a missing glyph prints as
 * an empty box at the end of every sentence.
 */
export function tidy(face: FaceUse, text: string): string {
  if (!hasArabic(text)) return text;
  const key = `${face.family}/${face.weight}/${text}`, hit = tidied.get(key);
  if (hit !== undefined) return hit;
  let out = text;
  try {
    const f = fontFor(face.family, face.weight, text);
    // Vowel marks land on top of the letters in most of these cuts, and display Arabic does without them.
    out = [...text.replace(/[\u064B-\u0652]/g, '')].filter((ch) => /\s/.test(ch) || f.charToGlyph(ch).index > 0).join('').replace(/\s+/g, ' ').trim();
  } catch { /* an unloaded face fails loudly where it is set, not here */ }
  if (tidied.size > 600) tidied.clear();
  tidied.set(key, out);
  return out;
}

/* ── Fitting text without drawing it five times ─────────────────────── */

const measured = new Map<string, { w: number; cap: number }>();
/** A word's width and the face's capital height at size 100. Measured once per face and word. */
function measure(face: FaceUse, word: string): { w: number; cap: number } {
  const key = `${face.family}/${face.weight}/${face.case}/${face.tracking}|${word}`;
  let hit = measured.get(key);
  if (!hit) {
    const l = setLine(face, word, 100);
    hit = { w: l.width, cap: l.capHeight };
    if (measured.size > 4000) measured.clear();
    measured.set(key, hit);
  }
  return hit;
}

/** Exactly `n` lines with the widest as narrow as possible. The same rule the type department uses. */
function balanced(words: string[], w: number[], sp: number, n: number): { lines: string[]; width: number } {
  const L = words.length;
  const cost = Array.from({ length: n + 1 }, () => new Array<number>(L + 1).fill(Infinity));
  const cut = Array.from({ length: n + 1 }, () => new Array<number>(L + 1).fill(0));
  const run = [0];
  w.forEach((x, i) => run.push(run[i] + x));
  cost[0][0] = 0;
  for (let k = 1; k <= n; k++)
    for (let j = k; j <= L; j++)
      for (let i = k - 1; i < j; i++) {
        const c = Math.max(cost[k - 1][i], run[j] - run[i] + sp * (j - i - 1));
        if (c < cost[k][j]) { cost[k][j] = c; cut[k][j] = i; }
      }
  const lines: string[] = [];
  for (let k = n, j = L; k > 0; k--) { lines.unshift(words.slice(cut[k][j], j).join(' ')); j = cut[k][j]; }
  return { lines, width: cost[n][L] };
}

/**
 * The largest setting of `text` that fills a box. It answers what `fitBlock` answers, but decides the
 * breaks and the size from word widths and only then draws the letters, once. Drawing every candidate
 * was most of the time a scene took.
 */
export function quickFit(face: FaceUse, text: string, box: { x: number; y: number; w: number; h: number; align?: 'left' | 'center' | 'right'; maxLines?: number; maxSize?: number; dry?: boolean }): SetBlock {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return { d: '', width: 0, height: 0, size: 0, lines: [], baselines: [] };
  const w = words.map((x) => measure(face, x).w), cap = measure(face, words[0]).cap || 70;
  const sp = Math.max(0, measure(face, 'n n').w - 2 * measure(face, 'n').w);
  const lead = (hasArabic(text) ? Math.max(1.25, face.leading) : face.leading) * 100;
  let best: { lines: string[]; size: number } | null = null;
  for (let n = 1; n <= Math.min(words.length, box.maxLines ?? 6); n++) {
    const b = balanced(words, w, sp, n);
    const size = Math.min((box.w / b.width) * 100, (box.h / (cap + (n - 1) * lead)) * 100, box.maxSize ?? Infinity);
    if (!best || size > best.size * 1.02) best = { lines: b.lines, size };
  }
  if (box.dry) return { d: '', width: 0, height: 0, size: best.size, lines: best.lines, baselines: [] };
  const set = (size: number) => {
    const k = size / 100, baselines: number[] = [];
    let d = '', width = 0;
    best!.lines.forEach((l, i) => {
      const y = box.y + cap * k + i * lead * k;
      const m = setLine(face, l, size, 0, y);
      const x = box.align === 'center' ? box.x + (box.w - m.width) / 2 : box.align === 'right' ? box.x + box.w - m.width : box.x;
      d += x ? shift(m.d, x) : m.d;
      width = Math.max(width, m.width);
      baselines.push(y);
    });
    return { d, width, height: cap * k + (best!.lines.length - 1) * lead * k, size, lines: best!.lines, baselines };
  };
  let out = set(best.size);
  // Kerning can make a real line a hair wider than its words; when it matters, set once more, smaller.
  if (out.width > box.w * 1.004) out = set((best.size * box.w) / out.width);
  return out;
}

/** Moves an absolute outline sideways. */
function shift(d: string, dx: number): string {
  return d.replace(/([MLCQ])([^MLCQZ]*)/g, (_, c: string, rest: string) => {
    const n = rest.trim().split(/[\s,]+/).map(Number);
    for (let i = 0; i < n.length; i += 2) n[i] = Math.round((n[i] + dx) * 100) / 100;
    return c + n.join(' ');
  });
}
