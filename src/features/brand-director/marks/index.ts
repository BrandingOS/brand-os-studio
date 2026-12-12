/**
 * marks/ — from a request to a short, varied list of marks that hold up.
 *
 * The families propose; the critic disposes. Every candidate is drawn, fitted
 * to the 100 box, looked at as pixels, and kept only if it survives the rules a
 * mark has to survive in use. What comes back is ordered so that the first few
 * are both the strongest AND from different families — six marks of one kind
 * is one idea shown six times.
 */
import { CONCEPTS_BY_ID } from '../brain/concepts';
import type { MarkReport, MarkRequest } from '../core/contracts';
import type { Shape } from '../core/geo';
import { hash, rng } from '../core/rng';
import type { Mark, MarkFamily, Wordmark } from '../core/types';
import { fingerprint, inspectMark, likeness } from './critic';
import { ALL_FAMILIES, FAMILIES, type Draft, type FamilyCtx, type Variant } from './families';
import { plainLetter } from './letters';
import { rasterize, transformPath, type Bitmap } from './pathData';
import { fitBox } from './shapeKit';
import { SYMBOLS } from './symbols';

export { inspectMark } from './critic';
export { drawWordmark } from './wordmark';
export { drawLetter, drawLower, LETTER_SYSTEMS, CUT_HOSTS } from './letters';

export interface Candidate { mark: Mark; report: MarkReport; key: string; fit: number; rank: number }

const VOWELS = 'AEIOU';
/** The two letters a monogram is made of: both initials, or the initial and the next strong consonant. */
function monogramLetters(req: MarkRequest): [string, string] {
  const t = req.brief.nameTraits;
  const name = req.brief.name.trim();
  const first = plainLetter(t.initials?.[0] ?? '') || plainLetter(name);
  // A name that does not begin with a Latin letter has no initial to draw.
  if (!first || !plainLetter(name)) return ['', ''];
  let second = plainLetter(t.initials?.[1] ?? '');
  if (!second) {
    const rest = [...name.slice(1)].map(plainLetter).filter(Boolean);
    second = rest.find((ch) => !VOWELS.includes(ch) && ch !== first) ?? rest.find((ch) => ch !== first) ?? '';
  }
  return [first, second];
}

function context(req: MarkRequest, family: MarkFamily): FamilyCtx {
  const [L, L2] = monogramLetters(req);
  // Subjects this brand can draw, most meant first: the idea's own, the name's, then what its truths stand for.
  const subjects = [...new Set<string>([
    ...(req.idea.symbol ? [req.idea.symbol] : []),
    ...(req.brief.nameTraits.symbols ?? []),
    ...[req.idea.concept, ...req.brief.truths.map((t) => t.concept)].flatMap((k) => CONCEPTS_BY_ID[k]?.symbols ?? []),
  ])].filter((k) => SYMBOLS[k]);
  const id = subjects[0];
  const s = Math.max(8, Math.min(16, req.style.stroke || 10));
  const soft = Math.max(0, Math.min(1, req.style.soft ?? 0.5));
  const concepts = new Set<string>([req.idea.concept, ...req.brief.truths.slice(0, 2).map((t) => t.concept)]);
  return {
    req, rng: rng(`${req.seed}/${family}`), L, L2, sym: id ? SYMBOLS[id] : undefined, sym2: subjects[1] ? SYMBOLS[subjects[1]] : undefined, style: { ...req.style, stroke: s, soft },
    line: req.style.mode === 'line', s, soft, cap: soft > 0.5 ? 'round' : 'butt',
    fits: (...c) => (c.some((x) => concepts.has(x)) ? 1 : 0),
  };
}

function finish(d: Draft, family: MarkFamily, key: string, seed: string): Mark | null {
  if (!d.shape || d.shape.empty) return null;
  const extra: Shape[] = [...(d.parts?.map((p) => p.shape) ?? []), ...(d.small ? [d.small] : [])];
  const b = d.shape.box;
  const k = 100 / Math.max(b.w, b.h);
  const fitted = fitBox(d.shape, 100, extra);
  if (!fitted.width) return null;
  const nParts = d.parts?.length ?? 0;
  return {
    id: `${family}-${key}-${hash(`${seed}/${family}/${key}`).toString(36)}`,
    family,
    d: fitted.main.d,
    parts: d.parts?.map((p, i) => ({ d: fitted.companions[i].d, role: p.role })).filter((p) => p.d),
    small: d.small ? fitted.companions[nParts].d : undefined,
    idea: d.idea,
    unit: d.unit.empty ? fitted.main.d : d.unit.d,
    angle: Math.round(d.angle ?? 0),
    round: Math.round(Math.min(0.5, ((d.round ?? 0) * k) / 100) * 1000) / 1000,
    weight: Math.round((((d.weight ?? 0) * k) / 100) * 1000) / 1000,
    letter: d.letter,
    symbol: d.symbol,
    width: Math.round(fitted.width * 100) / 100,
    height: Math.round(fitted.height * 100) / 100,
  };
}

function run(v: Variant, family: MarkFamily, seed: string): Candidate | null {
  try {
    const d = v.make();
    const mark = d && finish(d, family, v.key, seed);
    if (!mark) return null;
    const report = inspectMark(mark);
    return { mark, report, key: v.key, fit: v.fit, rank: report.score * 0.45 + v.fit * 0.55 };
  } catch {
    return null;
  }
}

/** Every candidate the requested families can draw, passed or not — for the bench and for tests. */
export function proposeMarks(req: MarkRequest, perFamily = 99): Candidate[] {
  const families = [...new Set(req.families.length ? req.families : ALL_FAMILIES)].filter((f) => FAMILIES[f]);
  const out: Candidate[] = [];
  for (const f of families) {
    const variants = FAMILIES[f](context(req, f)).sort((a, b) => b.fit - a.fit).slice(0, perFamily);
    for (const v of variants) {
      const c = run(v, f, req.seed);
      if (c) out.push(c);
    }
  }
  return out;
}

export function generateMarks(req: MarkRequest): Mark[] {
  try {
    const want = Math.max(1, req.count);
    const families = [...new Set(req.families.length ? req.families : ALL_FAMILIES)].filter((f) => FAMILIES[f]);
    const pools = new Map<MarkFamily, Variant[]>(families.map((f) => [f, FAMILIES[f](context(req, f)).sort((a, b) => b.fit - a.fit)]));
    const kept: Array<Candidate & { print: Bitmap }> = [];
    const take = (c: Candidate | null) => {
      if (!c || !c.report.pass) return;
      const print = fingerprint(c.mark.d);
      const twin = kept.findIndex((k) => likeness(k.print, print) > 0.8);
      if (twin < 0) kept.push({ ...c, print });
      else if (kept[twin].rank < c.rank) kept[twin] = { ...c, print };
    };
    // Round by round, one more variant from every family, until there is enough to choose from.
    const per = Math.max(2, Math.min(4, Math.ceil((want * 2.4) / families.length)));
    for (let round = 0; round < 8 && kept.length < want + (round < per ? Math.ceil(want * 0.5) : 0); round++) {
      let any = false;
      for (const f of families) {
        const v = pools.get(f)![round];
        if (!v) continue;
        any = true;
        take(run(v, f, req.seed));
      }
      if (!any) break;
    }
    // Nothing held up in the families asked for: any mark that passes is better than none.
    if (!kept.length) {
      for (const f of ALL_FAMILIES.filter((x) => !families.includes(x))) {
        for (const v of FAMILIES[f](context(req, f)).sort((a, b) => b.fit - a.fit).slice(0, 2)) take(run(v, f, req.seed));
        if (kept.length >= want) break;
      }
    }
    // Best first, but each family gives its best before any family gives its second.
    const byFamily = new Map<MarkFamily, Candidate[]>();
    for (const c of kept.sort((a, b) => b.rank - a.rank)) byFamily.set(c.mark.family, [...(byFamily.get(c.mark.family) ?? []), c]);
    const out: Mark[] = [];
    for (let depth = 0; out.length < want; depth++) {
      const row = [...byFamily.values()].map((l) => l[depth]).filter(Boolean).sort((a, b) => b.rank - a.rank);
      if (!row.length) break;
      out.push(...row.map((c) => c.mark));
    }
    return out.slice(0, want);
  } catch {
    return [];
  }
}

/* ── lockup ────────────────────────────────────────────────────────── */

export interface Lockup {
  layout: 'horizontal' | 'stacked';
  /** The symbol, already placed. Fill with even-odd. */
  mark: string;
  /** The wordmark, already placed. Fill with non-zero. */
  word: string;
  accent?: string;
  width: number;
  height: number;
  markBox: { x: number; y: number; w: number; h: number };
  wordBox: { x: number; y: number; w: number; h: number };
  /** y of the wordmark's baseline. */
  baseline: number;
  /** The clear space to keep around the lockup. */
  clear: number;
}
export interface LockupOptions {
  /** Multiplies the symbol's size. 1 = the standard proportion. */
  scale?: number;
  /** Multiplies the gap between symbol and wordmark. */
  gap?: number;
}

/** Where the eye puts the middle of a drawing: half way between the centre of its box and its centre of mass. */
function opticalCentre(d: string): { x: number; y: number } {
  const bm = rasterize(d, 50, [0, 0, 100]);
  if (!bm.ink) return { x: 50, y: 50 };
  let sx = 0, sy = 0;
  for (let y = bm.y0; y <= bm.y1; y++) for (let x = bm.x0; x <= bm.x1; x++) if (bm.data[y * 50 + x]) { sx += x + 0.5; sy += y + 0.5; }
  const mx = (sx / bm.ink) * 2, my = (sy / bm.ink) * 2;
  const bx = (bm.x0 + bm.x1 + 1), by = (bm.y0 + bm.y1 + 1);
  return { x: (mx + bx) / 2, y: (my + by) / 2 };
}

/**
 * Symbol and wordmark set together. Proportions from the research report §4:
 * beside a wordmark the symbol stands 1.25 cap heights tall (1.8 x-heights for
 * lowercase) and is centred on the middle of the letters, not of the line box;
 * above one it is 0.42 of the wordmark's width.
 */
export function lockup(mark: Mark, wordmark: Wordmark, layout: 'horizontal' | 'stacked', opts: LockupOptions = {}): Lockup {
  const cap = 100;
  const lower = wordmark.text === wordmark.text.toLowerCase() && /[a-z]/.test(wordmark.text);
  const body = lower ? wordmark.xHeight : cap;
  const oc = opticalCentre(mark.d);
  const mw = mark.width || 100, mh = mark.height || 100;
  const top = -Math.max(wordmark.ascent, 0), bottom = Math.max(wordmark.descent, 0);
  let k: number, mx: number, my: number, wx: number;
  if (layout === 'horizontal') {
    const target = Math.max(lower ? body * 1.8 : cap * 1.25, cap * 1.05) * (opts.scale ?? 1);
    k = target / Math.max(mh, Math.min(100, mw * 0.8));
    const gap = Math.max(target * 0.3, Math.min(target * 0.6, mw * k * 0.44)) * (opts.gap ?? 1);
    mx = -(50 - mw / 2) * k;
    my = -body / 2 - oc.y * k;
    wx = mw * k + gap;
  } else {
    const target = Math.max(cap * 1.15, Math.min(cap * 2.6, wordmark.width * 0.42 * (100 / mw))) * (opts.scale ?? 1);
    k = target / 100;
    const gap = Math.max(cap * 0.45, mh * k * 0.42) * (opts.gap ?? 1);
    const total = Math.max(wordmark.width, mw * k);
    wx = (total - wordmark.width) / 2;
    mx = total / 2 - oc.x * k;
    // The cap line, not the ascender line, is what the gap is measured to.
    my = -cap - gap - (50 + mh / 2) * k;
  }
  const mTop = my + (50 - mh / 2) * k, mLeft = mx + (50 - mw / 2) * k;
  const x0 = Math.min(mLeft, wx), y0 = Math.min(mTop, layout === 'stacked' ? mTop : Math.min(top, -cap));
  const yMin = Math.min(mTop, -cap, top > -cap ? -cap : Math.max(top, -cap * 1.02));
  const yTop = layout === 'stacked' ? mTop : Math.min(mTop, yMin);
  const yBot = Math.max(mTop + mh * k, bottom > 0 ? Math.min(bottom, cap * 0.32) : 0);
  void y0;
  const dx = -x0, dy = -yTop;
  const width = Math.max(mLeft + mw * k, wx + wordmark.width) - x0;
  return {
    layout,
    mark: transformPath(mark.d, k, mx + dx, my + dy),
    word: transformPath(wordmark.d, 1, wx + dx, dy),
    accent: wordmark.accent ? transformPath(wordmark.accent, 1, wx + dx, dy) : undefined,
    width: Math.round(width * 100) / 100,
    height: Math.round((yBot - yTop) * 100) / 100,
    markBox: { x: mLeft + dx, y: mTop + dy, w: mw * k, h: mh * k },
    wordBox: { x: wx + dx, y: -cap + dy, w: wordmark.width, h: cap },
    baseline: dy,
    clear: Math.max(cap, mark.weight * 100 * k * 2),
  };
}
