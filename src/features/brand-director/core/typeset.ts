/**
 * Typesetting as geometry.
 *
 * Text is set from the font file into outlines, so a headline can be measured
 * and fitted exactly, cut by the mark, and opened anywhere without the font.
 * It is also why previews and exports are the same bytes: no live text, no
 * waiting for a web font, no fallback face painting itself into a PNG.
 *
 * Faces load asynchronously ONCE (`loadFaces`); everything after is synchronous.
 */
import * as opentypeNs from 'opentype.js';
import type { Font, Glyph } from 'opentype.js';
import manifest from './fontManifest.json';
import type { FaceUse, Script } from './types';

const opentype = ((opentypeNs as unknown as { default?: typeof opentypeNs }).default ?? opentypeNs) as typeof opentypeNs;
type Manifest = Record<string, Partial<Record<Script, Record<string, string>>>>;
const FILES = manifest as Manifest;
const fonts = new Map<string, Font>();
const inflight = new Map<string, Promise<void>>();

/** Where font bytes come from. Node scripts and tests replace it. */
let fetchBytes = async (file: string): Promise<ArrayBuffer> => {
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  const r = await fetch(`${base}brand-fonts/${file}`);
  if (!r.ok) throw new Error(`Typeface ${file} could not be loaded (${r.status})`);
  return r.arrayBuffer();
};
export function setFontSource(fn: (file: string) => Promise<ArrayBuffer>): void {
  fetchBytes = fn;
}

export const ARABIC_FALLBACK = { family: 'Cairo', weight: 800 };
export const hasArabic = (s: string): boolean => /[؀-ۿݐ-ݿ]/.test(s);
export const families = (): string[] => Object.keys(FILES);

/** The nearest weight we hold for a family. Throws on an unknown family — a typo, not a runtime state. */
function resolve(family: string, weight: number, script: Script): { key: string; file: string } | null {
  const cuts = FILES[family]?.[script];
  if (!cuts) return null;
  const w = Object.keys(cuts).map(Number).reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a));
  return { key: `${family}|${w}|${script}`, file: cuts[String(w)] };
}

async function loadOne(family: string, weight: number, script: Script): Promise<void> {
  const hit = resolve(family, weight, script);
  if (!hit || fonts.has(hit.key)) return;
  let p = inflight.get(hit.key);
  if (!p) {
    p = fetchBytes(hit.file).then((b) => {
      fonts.set(hit.key, opentype.parse(b));
    });
    p.catch(() => inflight.delete(hit.key));
    inflight.set(hit.key, p);
  }
  await p;
}

export async function loadFaces(uses: Array<Pick<FaceUse, 'family' | 'weight'>>, arabic = false): Promise<void> {
  const jobs = uses.flatMap((u) => [loadOne(u.family, u.weight, 'latin'), ...(arabic ? [loadOne(u.family, u.weight, 'arabic')] : [])]);
  if (arabic) jobs.push(loadOne(ARABIC_FALLBACK.family, ARABIC_FALLBACK.weight, 'arabic'), loadOne(ARABIC_FALLBACK.family, 400, 'arabic'));
  await Promise.all(jobs);
}

export function fontFor(family: string, weight: number, text = ''): Font {
  const script: Script = hasArabic(text) ? 'arabic' : 'latin';
  const hit = resolve(family, weight, script) ?? resolve(ARABIC_FALLBACK.family, weight, script);
  const f = hit && fonts.get(hit.key);
  if (!f) throw new Error(`Typeface not loaded: ${family} ${weight} (${script})`);
  return f;
}

/* ── One line ──────────────────────────────────────────────────────── */

export interface SetGlyph {
  char: string;
  d: string;
  x: number;
  advance: number;
}
export interface SetLine {
  d: string;
  width: number;
  ascent: number;
  descent: number;
  capHeight: number;
  xHeight: number;
  glyphs: SetGlyph[];
}

const applyCase = (s: string, c: FaceUse['case']): string => (hasArabic(s) ? s : c === 'upper' ? s.toUpperCase() : c === 'lower' ? s.toLowerCase() : s);
const num = (v: number) => String(Math.round(v * 100) / 100);

/** Numbers and Latin words, which still read left to right inside an Arabic line. */
const LTR = /[0-9\u0660-\u0669A-Za-z\u00C0-\u024F]+(?:[ .,:%&+'-]+[0-9\u0660-\u0669A-Za-z\u00C0-\u024F]+)*/g;

/**
 * An Arabic line, in the order it is drawn. The shaper turns Arabic words around
 * but leaves a number or a Latin word where it was typed, so "رقم ٠١" came out
 * as "٠١ رقم". Each run is shaped alone and the runs are laid from the right.
 */
function shapeArabic(font: Font, text: string): Glyph[] {
  if (text.search(LTR) >= 0) {
    const runs: Glyph[][] = [];
    const plain = (s: string) => { for (const part of s.split(/( +)/)) if (part) runs.push(part.trim() ? shapeArabic(font, part) : [...part].map((c) => font.charToGlyph(c))); };
    let at = 0;
    for (const m of text.matchAll(LTR)) {
      plain(text.slice(at, m.index));
      runs.push([...m[0]].map((c) => font.charToGlyph(c)));
      at = m.index! + m[0].length;
    }
    plain(text.slice(at));
    return runs.reverse().flat();
  }
  try {
    return font.stringToGlyphs(text);
  } catch {
    const safe = fonts.get(`${ARABIC_FALLBACK.family}|${ARABIC_FALLBACK.weight}|arabic`);
    if (safe && safe !== font) return safe.stringToGlyphs(text);
    throw new Error('This Arabic typeface cannot be shaped');
  }
}

/** Sets one line with its baseline at y and its left edge at x. */
export function setLine(face: FaceUse, raw: string, size: number, x = 0, y = 0): SetLine {
  const text = applyCase(raw, face.case);
  const font = fontFor(face.family, face.weight, text);
  const arabic = hasArabic(text);
  const k = size / font.unitsPerEm;
  // Letterspacing breaks Arabic joins, so it is never applied there.
  const track = arabic ? 0 : face.tracking * size;
  // Latin maps character by character: opentype.js throws on contextual lookups
  // several of these faces carry, and display setting needs none of them.
  const list = arabic ? shapeArabic(font, text) : [...text].map((c) => font.charToGlyph(c));
  let pen = x;
  let d = '';
  const glyphs: SetGlyph[] = [];
  list.forEach((g, i) => {
    const adv = (g.advanceWidth ?? 0) * k;
    const kern = i < list.length - 1 ? font.getKerningValue(g, list[i + 1]) * k : 0;
    const gd = g.getPath(pen, y, size).commands
      .map((c) => {
        switch (c.type) {
          case 'M': case 'L': return `${c.type}${num(c.x)} ${num(c.y)}`;
          case 'C': return `C${num(c.x1)} ${num(c.y1)} ${num(c.x2)} ${num(c.y2)} ${num(c.x)} ${num(c.y)}`;
          case 'Q': return `Q${num(c.x1)} ${num(c.y1)} ${num(c.x)} ${num(c.y)}`;
          default: return 'Z';
        }
      })
      .join('');
    d += gd;
    glyphs.push({ char: arabic ? '' : text[i] ?? '', d: gd, x: pen, advance: adv });
    pen += adv + kern + (i < list.length - 1 ? track : 0);
  });
  const os2 = font.tables.os2 as { sCapHeight?: number; sxHeight?: number } | undefined;
  return {
    d,
    width: pen - x,
    ascent: font.ascender * k,
    descent: -font.descender * k,
    capHeight: (os2?.sCapHeight || font.unitsPerEm * 0.7) * k,
    xHeight: (os2?.sxHeight || font.unitsPerEm * 0.5) * k,
    glyphs,
  };
}

/* ── Blocks ────────────────────────────────────────────────────────── */

export type Align = 'left' | 'center' | 'right';
export interface SetBlock {
  d: string;
  width: number;
  /** Cap-top of the first line to baseline of the last — what the eye measures. */
  height: number;
  size: number;
  lines: string[];
  baselines: number[];
}

function wrap(face: FaceUse, words: string[], size: number, max: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (cur && setLine(face, t, size).width > max) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Breaks into exactly `n` lines with the widest line as narrow as possible. */
function balance(face: FaceUse, words: string[], n: number): string[] {
  if (n >= words.length) return words;
  const w = words.map((x) => setLine(face, x, 100).width);
  const sp = setLine(face, 'n n', 100).width - 2 * setLine(face, 'n', 100).width;
  const L = words.length;
  const cost = Array.from({ length: n + 1 }, () => new Array<number>(L + 1).fill(Infinity));
  const cut = Array.from({ length: n + 1 }, () => new Array<number>(L + 1).fill(0));
  cost[0][0] = 0;
  for (let k = 1; k <= n; k++)
    for (let j = k; j <= L; j++)
      for (let i = k - 1; i < j; i++) {
        const len = w.slice(i, j).reduce((a, b) => a + b, 0) + sp * (j - i - 1);
        const c = Math.max(cost[k - 1][i], len);
        if (c < cost[k][j]) { cost[k][j] = c; cut[k][j] = i; }
      }
  const out: string[] = [];
  for (let k = n, j = L; k > 0; k--) { out.unshift(words.slice(cut[k][j], j).join(' ')); j = cut[k][j]; }
  return out;
}

export interface BlockOptions {
  x: number;
  /** Cap-top of the first line. */
  y: number;
  align?: Align;
  size: number;
  /** Wrap width. Lines in `text` separated by \n are always kept. */
  maxWidth?: number;
}

function place(face: FaceUse, lines: string[], size: number, o: { x: number; y: number; align?: Align }): SetBlock {
  const arabic = lines.some(hasArabic);
  const lead = (arabic ? Math.max(1.25, face.leading) : face.leading) * size;
  let d = '', width = 0;
  const baselines: number[] = [];
  let cap = 0;
  lines.forEach((l, i) => {
    const m = setLine(face, l, size);
    if (!i) cap = m.capHeight;
    const x = o.align === 'center' ? o.x - m.width / 2 : o.align === 'right' ? o.x - m.width : o.x;
    const y = o.y + cap + i * lead;
    d += setLine(face, l, size, x, y).d;
    width = Math.max(width, m.width);
    baselines.push(y);
  });
  return { d, width, height: cap + (lines.length - 1) * lead, size, lines, baselines };
}

/** Running text at a fixed size. */
export function setBlock(face: FaceUse, text: string, o: BlockOptions): SetBlock {
  const lines = text.split('\n').flatMap((l) => (o.maxWidth ? wrap(face, l.split(/\s+/).filter(Boolean), o.size, o.maxWidth) : [l]));
  return place(face, lines, o.size, o);
}

/** The largest setting of `text` that fills a box, breaking lines where it helps. */
export function fitBlock(face: FaceUse, text: string, box: { x: number; y: number; w: number; h: number; align?: Align; maxLines?: number; maxSize?: number }): SetBlock {
  const words = text.split(/\s+/).filter(Boolean);
  let best: { lines: string[]; size: number } | null = null;
  for (let n = 1; n <= Math.min(words.length, box.maxLines ?? 6); n++) {
    const lines = balance(face, words, n);
    const probe = place(face, lines, 100, { x: 0, y: 0 });
    const size = Math.min((box.w / probe.width) * 100, (box.h / probe.height) * 100, box.maxSize ?? Infinity);
    if (!best || size > best.size * 1.02) best = { lines, size };
  }
  const x = box.align === 'center' ? box.x + box.w / 2 : box.align === 'right' ? box.x + box.w : box.x;
  return place(face, best!.lines, best!.size, { x, y: box.y, align: box.align });
}

/** Text set around a circle, reading clockwise, centred on `at` degrees (−90 = top). */
export function setArc(face: FaceUse, raw: string, size: number, cx: number, cy: number, r: number, at = -90, inside = false): string {
  const line = setLine(face, raw, size);
  const start = -line.width / 2;
  return line.glyphs
    .filter((g) => g.d)
    .map((g) => {
      const mid = start + g.x + g.advance / 2;
      const deg = at + ((inside ? -mid : mid) / (2 * Math.PI * r)) * 360;
      const a = (deg * Math.PI) / 180;
      const px = cx + r * Math.cos(a), py = cy + r * Math.sin(a);
      return `<path d="${g.d}" transform="translate(${num(px)} ${num(py)}) rotate(${num(deg + (inside ? -90 : 90))}) translate(${num(-g.x - g.advance / 2)} 0)"/>`;
    })
    .join('');
}
