/**
 * The flat scenes: the pages of a case study that show the system itself.
 *
 * Cover, three posters, a social set, then the boards a guideline would hold
 * (type, colour, construction, pattern, lockups). Boards are composed like
 * posters on purpose: a specimen that looks like a template says the brand is
 * one.
 */
import { nid, r2 } from '../core/svg';
import { hasArabic } from '../core/typeset';
import type { World } from '../core/types';
import { hash } from '../core/rng';
import { STAGED } from './device';
import { best, boundsOf, clamp, constructionOf, cp, fitT, markSize, Painter, type Rect } from './kit';
import { bigName, device, layout, longName, posterPlan, type Archetype } from './layouts';

export interface Drawn { w: number; h: number; body: string; defs: string }
const done = (P: Painter, body: string): Drawn => ({ w: P.W, h: P.H, body, defs: P.defs.join('') });

const WORDS: Record<string, string> = {
  Display: 'العناوين', Text: 'النص', Label: 'البيانات', Horizontal: 'أفقي', Stacked: 'عمودي', Symbol: 'الرمز', 'One colour': 'لون واحد',
  Pattern: 'النقش', 'Clear space': 'المساحة الآمنة', Angle: 'الزاوية', Corner: 'الزوايا', Stroke: 'السماكة', Colour: 'الألوان', Type: 'الخط', Identity: 'الهوية',
};
/** A board caption in the world's own script. */
export const say = (P: Painter, w: string): string => (P.rtl ? WORDS[w] ?? w : w);

/* ── Cover ─────────────────────────────────────────────────────────── */

export type Cover = 'side' | 'split' | 'banner' | 'lockup' | 'plate' | 'foot' | 'crown';
/** Which cover a world gets. Its seed decides, so six worlds from one brief do not share a layout. */
export function coverKind(world: World): Cover {
  const all: Cover[] = ['split', 'banner', 'side', 'plate', 'lockup', ...(STAGED.includes(world.device.kind) ? (['foot', 'crown'] as Cover[]) : [])];
  return all[hash(`${world.seed}/cover/${world.school}`) % all.length];
}

/**
 * The cover. Seven compositions, one rule: the name and the device never share
 * ground. Each layout gives the device a region and the name a box outside it.
 */
export function hero(world: World, force?: Cover): Drawn {
  const W = 1600, H = 900, P = new Painter(world, W, H, 'hero'), c = cp(world, 0), m = 64, ls = 15;
  const kind = force ?? coverKind(world), staged = STAGED.includes(world.device.kind);
  const other = (i: number, not: string) => (cp(world, i).bg.toLowerCase() !== not.toLowerCase() ? cp(world, i) : cp(world, i === 1 ? 2 : 1));
  const tagline = world.voice.tagline || P.headline(0);
  const tagFill = (q: typeof c) => (q.hi === q.fg ? q.fg : best(q.bg, q.hi, q.fg));
  const eyebrow = P.rtl ? say(P, 'Identity') : `${say(P, 'Identity')} — ${P.label(0)}`;
  let s = `<rect width="${W}" height="${H}" fill="${c.bg}"/>`;
  /** Name, then the line under it, stacked from the top of a box. */
  const stackIn = (box: Rect, q: typeof c, nameShare: number, a: 'l' | 'c' = 'l') => {
    const n = bigName(P, { x: box.x, y: box.y, w: box.w, h: box.h * nameShare }, q.fg, a, 'b');
    const th = Math.min(box.h * (1 - nameShare) - 36, Math.max(n.h * 0.6, box.h * 0.1));
    return n.svg + P.fit(P.face.d, tagline, { x: box.x, y: n.y + n.h + 36, w: box.w * 0.9, h: th }, tagFill(q), { maxLines: 2, align: a }).svg;
  };
  switch (kind) {
    case 'split': {
      // Two grounds. The device owns one and the name the other.
      const swap = hash(`${world.seed}/split`) % 2 === 1, B = other(2, c.bg), A = swap ? B : c, D = swap ? c : B, pw = W * 0.44;
      const d = device(P, D, 0);
      s = `<rect width="${W}" height="${H}" fill="${D.bg}"/>${d.svg}${P.rect(0, 0, pw, H, A.bg)}`;
      s += stackIn({ x: m, y: H * 0.2, w: pw - m * 2, h: H * 0.6 }, A, 0.62);
      s += P.lab(eyebrow, m, m + ls, ls, A.fg, 'l') + P.lab(P.label(1), m, H - m, ls, A.fg, 'l');
      break;
    }
    case 'banner': {
      // The name as wide as the page; the device in a band beneath it, on its own ground.
      const B = other(2, c.bg);
      const n = bigName(P, { x: m, y: m * 1.9, w: W - m * 2, h: H * 0.36 }, c.fg, 'l', 't');
      const y0 = Math.min(n.y + n.h + m * 0.9, H * 0.6), r: Rect = { x: 0, y: y0, w: W, h: H - y0 };
      const d = device(P, B, 0, r), k = d.clear;
      s += n.svg + P.lab(eyebrow, m, m + ls, ls, c.fg, 'l') + P.lab(P.label(1), W - m, m + ls, ls, c.fg, 'r');
      s += P.rect(0, y0, W, H - y0, B.bg) + d.svg;
      s += P.fit(P.face.d, tagline, { x: k.x, y: k.y, w: k.w, h: k.h * 0.6 }, tagFill(B), { maxLines: 3, valign: 'm' }).svg + P.lab(P.label(2), k.x, k.y + k.h, ls, B.fg, 'l');
      break;
    }
    case 'lockup': {
      // The mark alone, as large as the page will take, and the name small beneath it.
      const [w1, h1] = markSize(world.mark, 1), size = Math.min((W * 0.5) / w1, (H * 0.5) / h1);
      s += P.mark(W / 2, H * 0.375, size, c.hi);
      const n = bigName(P, { x: W * 0.2, y: H * 0.7, w: W * 0.6, h: H * 0.115 }, c.fg, 'c', 't');
      s += n.svg + P.fit(P.face.d, tagline, { x: W * 0.25, y: n.y + n.h + 22, w: W * 0.5, h: Math.min(H * 0.045, H - m - ls - (n.y + n.h + 30)) }, tagFill(c), { maxLines: 1, align: 'c' }).svg;
      s += P.lab(eyebrow, m, m + ls, ls, c.fg, 'l') + P.lab(P.label(1), W - m, m + ls, ls, c.fg, 'r') + P.lab(P.label(2), m, H - m, ls, c.fg, 'l') + P.lab(P.label(3), W - m, H - m, ls, c.fg, 'r');
      break;
    }
    case 'plate': {
      // The device takes the whole page; the name sits on a card laid over it.
      const under = staged && !['march', 'stripes', 'bars'].includes(world.device.kind);
      const B = other(1, c.bg), d = device(P, c, 0, undefined, 1, under ? { calm: 'l', calmF: 0.2 } : {}), k = d.clear;
      const pr: Rect = under ? { x: m, y: H * 0.5, w: W * 0.4, h: H * 0.5 - m } : { x: k.x, y: k.y + k.h * 0.2, w: k.w, h: k.h * 0.6 };
      const pad = 44;
      s += d.svg + P.rect(pr.x, pr.y, pr.w, pr.h, B.bg, 40 * clamp(world.mark.round * 2, 0.05, 1));
      s += stackIn({ x: pr.x + pad, y: pr.y + pad * 1.1, w: pr.w - pad * 2, h: pr.h - pad * 2.6 }, B, 0.6);
      s += P.lab(P.label(0), pr.x + pad, pr.y + pr.h - pad * 0.7, ls * 0.9, B.fg, 'l');
      break;
    }
    case 'foot':
    case 'crown': {
      // The device fills the page above (or below) one line of words.
      const top = kind === 'crown', d = device(P, c, 0, undefined, 1, { calm: top ? 't' : 'b', calmF: 0.32 }), k = d.clear;
      const n = bigName(P, { x: k.x, y: k.y, w: k.w * 0.6, h: k.h }, c.fg, 'l', top ? 't' : 'b');
      s += d.svg + n.svg;
      s += P.fit(P.face.d, tagline, { x: k.x + k.w * 0.66, y: k.y, w: k.w * 0.34, h: Math.min(k.h, Math.max(n.h * 0.62, k.h * 0.36)) + (top ? 0 : 0) }, tagFill(c), { maxLines: 3, align: 'r', valign: top ? 't' : 'b' }).svg;
      break;
    }
    default: {
      const d = device(P, c, 0), k = d.clear;
      s += d.svg + stackIn({ x: k.x, y: k.y + k.h * 0.1, w: k.w, h: k.h * 0.74 }, c, 0.6);
      s += P.lab(eyebrow, k.x, m + ls, ls, c.fg, 'l') + P.lab(P.label(1), k.x, H - m, ls, c.fg, 'l') + P.lab(P.label(2), k.x + k.w, H - m, ls, c.fg, 'r');
    }
  }
  return done(P, s);
}

/* ── Posters ───────────────────────────────────────────────────────── */

export function poster(world: World, i: 0 | 1 | 2): Drawn & { archetype: Archetype } {
  const P = new Painter(world, 1000, 1500, `poster${i}`);
  const plan = posterPlan(world.school, world.device.kind);
  // One system: the series changes ground and archetype, never the type roles or the margin.
  const couple = cp(world, [0, 2, 3][i]);
  return { ...done(P, layout(P, plan[i], { couple, state: i, headline: P.headline(i) })), archetype: plan[i] };
}

/* ── Social set ────────────────────────────────────────────────────── */

export function socialSet(world: World): Drawn {
  const P = new Painter(world, 1500, 1020, 'social'), g = 24, T = (1500 - g * 4) / 3, rx = T * 0.035;
  const ground = cp(world, 1).lo;
  let s = `<rect width="1500" height="1020" fill="${ground}"/>`;
  const tile = (col: number, row: number, inner: (Q: Painter) => string) => {
    const Q = P.sub(T, T, `tile${col}${row}`);
    s += `<g transform="translate(${r2(g + col * (T + g))} ${r2(g + row * (T + g))})">${inner(Q)}</g>`;
  };
  const plan = posterPlan(world.school, world.device.kind);
  tile(0, 0, (Q) => layout(Q, 'stack', { couple: cp(world, 0), headline: Q.headline(1), rx }));
  tile(1, 0, (Q) => layout(Q, 'device', { couple: cp(world, 2), state: 1, headline: Q.headline(2), rx }));
  tile(2, 0, (Q) => layout(Q, 'field', { couple: cp(world, 3), rx }));
  tile(0, 1, (Q) => {
    const c = cp(world, 1), m = T * 0.08;
    const id = Q.clip(`<rect width="${r2(T)}" height="${r2(T)}" rx="${r2(rx)}"/>`);
    const call = world.voice.calls[0] ?? world.voice.tagline;
    let t = `<rect width="${r2(T)}" height="${r2(T)}" fill="${c.bg}"/>`;
    t += Q.lab(Q.label(3), m, m + 10, 11, c.fg, 'l') + Q.lab(Q.label(4), T - m, m + 10, 11, c.fg, 'r');
    t += Q.fit(Q.face.d, world.voice.support, { x: m, y: m * 2.2, w: T - 2 * m, h: T * 0.46 }, c.fg, { maxLines: 6, maxSize: T * 0.1 }).svg;
    const bh = T * 0.15, f = Q.fit(Q.face.l, call, { x: m + bh * 0.5, y: T - m - bh + bh * 0.34, w: T * 0.5, h: bh * 0.3 }, best(c.hi, c.bg, c.fg), { maxLines: 1 });
    t += Q.rect(m, T - m - bh, f.w + bh, bh, c.hi, bh * clamp(world.mark.round * 2, 0.08, 0.5)) + f.svg;
    t += Q.mark(T - m - bh * 0.5, T - m - bh * 0.5, bh, c.fg);
    return `<g clip-path="url(#${id})">${t}</g>`;
  });
  tile(1, 1, (Q) => {
    const c = cp(world, 0), id = Q.clip(`<rect width="${r2(T)}" height="${r2(T)}" rx="${r2(rx)}"/>`);
    const d = device(Q, c, 3);
    return `<g clip-path="url(#${id})"><rect width="${r2(T)}" height="${r2(T)}" fill="${c.bg}"/>${d.svg}${Q.logo('h', { x: d.clear.x, y: d.clear.y, w: d.clear.w * 0.7, h: T * 0.09 }, c.fg, 'l', d.clear.y < T * 0.3 ? 't' : 'b').svg}</g>`;
  });
  tile(2, 1, (Q) => layout(Q, plan[1] === 'stack' ? 'split' : plan[1] === 'frame' || plan[1] === 'vertical' ? 'list' : plan[1], { couple: cp(world, 4), state: 2, headline: Q.headline(3), rx, bare: plan[1] === 'list' }));
  return done(P, s);
}

/* ── Type ──────────────────────────────────────────────────────────── */

export function typeBoard(world: World): Drawn {
  const P = new Painter(world, 1600, 1000, 'type'), a = cp(world, 0), b = cp(world, 1), F = P.face, m = 64, ls = 15;
  const pw = 640, arabic = hasArabic(world.brief.name);
  let s = `<rect width="1600" height="1000" fill="${b.bg}"/>`;
  const id = P.clip(`<rect x="${r2(P.mx(0, pw))}" width="${pw}" height="1000"/>`);
  const big = P.fit(F.d, P.headline(0), { x: m, y: m * 2.2, w: pw - m * 2, h: 1000 - m * 4 }, a.fg, { maxLines: 5, valign: 't' });
  s += `<g clip-path="url(#${id})">${P.rect(0, 0, pw, 1000, a.bg)}${P.mark(pw * 0.78, 880, 520, a.lo)}${big.svg}${P.lab(say(P, 'Type'), m, m + ls, ls, a.fg, 'l')}</g>`;
  const x = pw + m, w = 1600 - pw - 2 * m;
  const rule = (y: number) => P.rect(x, y, w, 2, b.fg);
  const cap = (y: number, role: string, f: { family: string; weight: number }) => P.lab(say(P, role), x, y, ls, b.fg, 'l') + P.lab(`${f.family} ${f.weight}`, x + w, y, ls, b.fg, 'r');
  s += rule(m) + cap(m + 34, 'Display', F.d);
  s += P.fit(F.d, world.voice.tagline || world.brief.name, { x, y: m + (arabic ? 80 : 66), w, h: arabic ? 96 : 150 }, b.fg, { maxLines: arabic ? 1 : 2, valign: 't' }).svg;
  const set = arabic ? 'أ ب ج د هـ و ز ح ط ي' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  s += P.span(F.d, set, x, m + (arabic ? 236 : 250), w, b.hi, arabic ? 40 : 46).svg;
  s += P.span(F.d, hasArabic(world.brief.name) ? '٠١٢٣٤٥٦٧٨٩ ؟ ! ، .' : 'abcdefghijklmnopqrstuvwxyz 0123456789 &?!', x, m + 318, w, b.fg, 40).svg;
  s += rule(470) + cap(504, 'Text', F.t);
  const para = P.para(F.t, world.voice.support.length > 110 ? world.voice.support : `${world.voice.support} ${world.brief.about}`, x, 536, w * 0.74, 30, b.fg, 'l');
  s += para.svg;
  s += P.fit(F.d, world.voice.calls[0] ?? '', { x: x + w * 0.8, y: 536, w: w * 0.2, h: 120 }, b.hi, { maxLines: 3, align: 'r' }).svg;
  s += rule(760) + cap(794, 'Label', F.l);
  const labels = world.voice.labels;
  labels.slice(0, 6).forEach((l, i) => { s += P.lab(l, x + (i % 2) * (w / 2), 842 + Math.floor(i / 2) * 38, 20, b.fg, 'l'); });
  return done(P, s);
}

/* ── Colour ────────────────────────────────────────────────────────── */

export function colourBoard(world: World): Drawn {
  const P = new Painter(world, 1600, 1000, 'colour'), pal = world.palette, F = P.face;
  type Key = 'brand' | 'second' | 'accent' | 'paper' | 'ink';
  const keys = (['brand', 'second', 'accent', 'paper', 'ink'] as Key[]).filter((k) => pal[k]).sort((p, q) => (pal.ratio[q] ?? 0) - (pal.ratio[p] ?? 0));
  // Two colours may share a hex (paper doubling as accent); a block is shown once.
  const seen = new Set<string>();
  const uniq = keys.filter((k) => (seen.has(pal[k].toLowerCase()) ? false : (seen.add(pal[k].toLowerCase()), true)));
  const total = uniq.reduce((t, k) => t + (pal.ratio[k] || 1), 0);
  const share = (k: Key) => (pal.ratio[k] || 1) / total;
  const stripH = 150, H = 1000 - stripH;
  let s = '';
  const block = (k: Key, r: Rect, big: boolean) => {
    const col = pal[k], ink = best(col, pal.paper, pal.ink), pad = Math.min(48, r.w * 0.12);
    s += P.rect(r.x, r.y, r.w + 0.6, r.h + 0.6, col);
    if (big) {
      const cc = world.palette.couples.find((q) => q.bg.toLowerCase() === col.toLowerCase());
      s += `<g clip-path="url(#${P.clip(`<rect x="${r2(P.mx(r.x, r.w))}" y="${r2(r.y)}" width="${r2(r.w)}" height="${r2(r.h)}"/>`)})">${P.mark(r.x + r.w * 0.72, r.y + r.h * 0.78, r.h * 0.95, cc ? cc.lo : ink, 0, cc ? '' : 'opacity="0.08"')}</g>`;
    }
    const ns = clamp(Math.min(r.w / 5, r.h / 4), 22, big ? 96 : 54);
    s += P.fit(F.d, pal.names[k] ?? k, { x: r.x + pad, y: r.y + pad, w: r.w - 2 * pad, h: ns * 2.1 }, ink, { maxLines: 2, maxSize: ns }).svg;
    const ls = clamp(r.w / 16, 11, 16);
    s += P.lab(col.toUpperCase(), r.x + pad, r.y + r.h - pad, ls, ink, 'l');
    if (r.w > 190) s += P.lab(`${Math.round(share(k) * 100)}%`, r.x + r.w - pad, r.y + r.h - pad, ls, ink, 'r');
  };
  // Uneven on purpose: the biggest block takes its share of the width, the next its share of the height.
  const w0 = 1600 * clamp(share(uniq[0]), 0.36, 0.6);
  block(uniq[0], { x: 0, y: 0, w: w0, h: H }, true);
  const rest = uniq.slice(1), rw = 1600 - w0;
  if (rest.length) {
    const restT = rest.reduce((t, k) => t + share(k), 0);
    const h1 = rest.length === 1 ? H : H * clamp(share(rest[0]) / restT, 0.4, 0.62);
    block(rest[0], { x: w0, y: 0, w: rw, h: h1 }, false);
    const tail = rest.slice(1), tt = tail.reduce((t, k) => t + share(k), 0);
    const widths = tail.map((k) => Math.max(0.26, share(k) / tt)), ws = widths.reduce((p, q) => p + q, 0);
    let x = w0;
    tail.forEach((k, i) => { const bw = (rw * widths[i]) / ws; block(k, { x, y: h1, w: bw, h: H - h1 }, false); x += bw; });
  }
  // The couples: grounds with the colours that are allowed on them.
  const cs = world.palette.couples.slice(0, 6), cw = 1600 / cs.length;
  cs.forEach((c, i) => {
    const x = i * cw;
    s += P.rect(x, H, cw + 0.6, stripH, c.bg) + P.mark(x + 62, H + stripH / 2, 58, c.fg);
    s += P.rect(x + 112, H + stripH / 2 - 20, cw - 150, 12, c.hi, 6) + P.rect(x + 112, H + stripH / 2 + 8, (cw - 150) * 0.62, 12, c.lo, 6);
  });
  return done(P, s);
}

/* ── Construction ──────────────────────────────────────────────────── */

export function construction(world: World): Drawn {
  const P = new Painter(world, 1600, 1000, 'construction'), c = cp(world, 1), F = P.face, m = 64, ls = 15;
  const mk = world.mark, k = constructionOf(mk.d), b = k.box, sd = Math.max(b.w, b.h);
  const panelW = 1000, size = 520, cx = panelW / 2, cy = 500, u = size / sd;
  // Clear space is one module: the mark's own stroke, never an arbitrary number.
  const xm = clamp((mk.weight || 0.15) * 100, 8, 26);
  const ne = 'vector-effect="non-scaling-stroke"';
  let g = '';
  const lo = b.cx - sd * 0.5 - xm * 2, hiV = b.cx + sd * 0.5 + xm * 2;
  let grid = '';
  for (let v = Math.ceil((b.cx - sd) / 10) * 10; v <= b.cx + sd; v += 10) grid += `M${r2(v)} ${r2(b.cy - sd)}V${r2(b.cy + sd)}`;
  for (let v = Math.ceil((b.cy - sd) / 10) * 10; v <= b.cy + sd; v += 10) grid += `M${r2(b.cx - sd)} ${r2(v)}H${r2(b.cx + sd)}`;
  g += `<path d="${grid}" fill="none" stroke="${c.lo}" stroke-width="1.5" ${ne}/>`;
  g += `<path d="${mk.d}" fill="${c.fg}" fill-rule="evenodd"/>`;
  // Edges of the mark carried right across the page: where things line up.
  g += `<path d="M${r2(b.x)} ${r2(b.cy - sd)}V${r2(b.cy + sd)}M${r2(b.x + b.w)} ${r2(b.cy - sd)}V${r2(b.cy + sd)}M${r2(b.cx - sd)} ${r2(b.y)}H${r2(b.cx + sd)}M${r2(b.cx - sd)} ${r2(b.y + b.h)}H${r2(b.cx + sd)}" fill="none" stroke="${c.hi}" stroke-width="1.5" ${ne}/>`;
  for (const q of k.circles) g += `<circle cx="${r2(q.cx)}" cy="${r2(q.cy)}" r="${r2(q.r)}" fill="none" stroke="${c.hi}" stroke-width="2" ${ne}/><path d="M${r2(q.cx - 1.6)} ${r2(q.cy)}h3.2M${r2(q.cx)} ${r2(q.cy - 1.6)}v3.2" fill="none" stroke="${c.hi}" stroke-width="1.5" ${ne}/>`;
  if (Math.abs(mk.angle) > 2) {
    const a = (mk.angle * Math.PI) / 180, L = sd * 0.86, ar = sd * 0.34;
    g += `<path d="M${r2(b.cx - L * Math.cos(a))} ${r2(b.cy - L * Math.sin(a))}L${r2(b.cx + L * Math.cos(a))} ${r2(b.cy + L * Math.sin(a))}M${r2(b.cx)} ${r2(b.cy)}h${r2(L)}" fill="none" stroke="${c.hi}" stroke-width="1.5" stroke-dasharray="6 5" ${ne}/>`;
    g += `<path d="M${r2(b.cx + ar)} ${r2(b.cy)}A${r2(ar)} ${r2(ar)} 0 0 ${mk.angle > 0 ? 1 : 0} ${r2(b.cx + ar * Math.cos(a))} ${r2(b.cy + ar * Math.sin(a))}" fill="none" stroke="${c.hi}" stroke-width="2.5" ${ne}/>`;
  }
  g += `<rect x="${r2(b.x - xm)}" y="${r2(b.y - xm)}" width="${r2(b.w + 2 * xm)}" height="${r2(b.h + 2 * xm)}" fill="none" stroke="${c.fg}" stroke-width="1.5" stroke-dasharray="7 6" ${ne}/>`;
  for (const [qx, qy] of [[b.x - xm, b.y - xm], [b.x + b.w, b.y - xm], [b.x - xm, b.y + b.h], [b.x + b.w, b.y + b.h]]) g += `<rect x="${r2(qx)}" y="${r2(qy)}" width="${r2(xm)}" height="${r2(xm)}" fill="${c.hi}" opacity="0.32"/>`;
  void lo; void hiV;
  let s = `<rect width="1600" height="1000" fill="${c.bg}"/>`;
  const pid = P.clip(`<rect x="${r2(P.mx(0, panelW))}" width="${panelW}" height="1000"/>`);
  s += `<g clip-path="url(#${pid})"><g transform="${fitT(mk.d, P.mx(cx), cy, size)}">${g}</g></g>`;
  // Measurements, set beside the thing they measure.
  s += P.lab(`${Math.round(b.w)} × ${Math.round(b.h)}`, cx, cy + (b.h / 2 + xm) * u + 38, ls, c.fg, 'c');
  s += P.lab('x', cx - (b.w / 2 + xm / 2) * u, cy - (b.h / 2 + xm) * u - 12, ls, c.fg, 'c') + P.lab('x', cx + (b.w / 2 + xm / 2) * u, cy - (b.h / 2 + xm) * u - 12, ls, c.fg, 'c');
  if (Math.abs(mk.angle) > 2) s += P.lab(`${Math.round(Math.abs(mk.angle))}°`, cx + sd * 0.4 * u, cy + (mk.angle > 0 ? 1 : -1) * sd * 0.1 * u + 5, ls, c.hi, 'l');
  s += P.rect(panelW, 0, 2, 1000, c.fg);
  const x = panelW + m, w = 1600 - panelW - 2 * m;
  s += P.lab(P.label(0), x, m + ls, ls, c.fg, 'l') + P.lab(world.brief.name, x + w, m + ls, ls, c.fg, 'r');
  const idea = P.fit(F.d, P.rtl ? P.headline(1) : mk.idea || world.idea.line, { x, y: 150, w, h: 300 }, c.fg, { maxLines: 6, maxSize: 62 });
  s += idea.svg;
  const rows: Array<[string, string]> = [
    [say(P, 'Angle'), `${Math.round(mk.angle)}°`], [say(P, 'Corner'), `${Math.round(mk.round * 100)} / 100`],
    [say(P, 'Stroke'), `${Math.round((mk.weight || 0) * 100)} / 100`], [say(P, 'Clear space'), `x = ${Math.round(xm)}`],
  ];
  rows.forEach(([a, v], i) => { const y = 520 + i * 52; s += P.rect(x, y, w, 2, c.fg) + P.lab(a, x, y + 33, ls, c.fg, 'l') + P.lab(v, x + w, y + 33, ls, c.fg, 'r'); });
  // The same drawing at the sizes it has to survive.
  const sizes = [120, 64, 32, 16];
  let sx = x;
  sizes.forEach((z) => { const d = z <= 24 && mk.small ? mk.small : mk.d; s += `<path d="${d}" fill="${c.fg}" fill-rule="evenodd" transform="${fitT(d, P.mx(sx + z / 2), 1000 - m - 30 - z / 2, z)}"/>` + P.lab(String(z), sx + z / 2, 1000 - m, 12, c.fg, 'c'); sx += z + 44; });
  return done(P, s);
}

/* ── Pattern ───────────────────────────────────────────────────────── */

export function pattern(world: World): Drawn {
  const P = new Painter(world, 1600, 1000, 'pattern'), mk = world.mark, cell = 125, cols = 13, rows = 8;
  // One drawing, three colourways: the geometry runs straight through the joins.
  const bands: Array<[number, number, number]> = [[0, 7, 0], [7, 10, 3], [10, 13, 2]];
  const ub = boundsOf(mk.unit), tall = ub.h > ub.w * 1.6, wide = ub.w > ub.h * 1.6;
  const turn = Math.abs(world.device.angle) > 4 ? world.device.angle : 0;
  let s = '', units = '';
  const uid = nid('u');
  P.defs.push(`<path id="${uid}" d="${mk.unit}" fill-rule="evenodd"/>`);
  for (const [c0, c1, ci] of bands) {
    const c = cp(world, ci);
    s += `<rect x="${c0 * cell - (c0 ? 0 : 20)}" width="${(c1 - c0) * cell + 20}" height="1000" fill="${c.bg}"/>`;
    for (let j = 0; j < rows; j++)
      for (let i = c0; i < c1; i++) {
        const k = (i * 2 + j * 3) % 7, x = (i + 0.5) * cell - 12, y = (j + 0.5) * cell;
        if (k === 3) { units += `<circle cx="${x}" cy="${y}" r="${cell * 0.16}" fill="${c.fg}"/>`; continue; }
        // Long units alternate direction like a weave; compact ones quarter-turn.
        const rot = tall || wide ? ((i + j) % 2) * 90 + turn : ((i + j * 2) % 4) * 90 + turn;
        units += `<use href="#${uid}" fill="${k === 5 ? c.fg : k === 0 ? c.lo : c.hi}" transform="${fitT(mk.unit, x, y, cell * 0.78, rot)}"/>`;
      }
  }
  s += units;
  const c = cp(world, 1), pw = 430, ph = 190, px = 64, py = 1000 - 64 - ph;
  s += P.rect(px, py, pw, ph, c.bg, 190 * clamp(mk.round, 0, 0.5) * 0.3);
  s += P.logo('h', { x: px + 34, y: py + 34, w: pw - 68, h: 52 }, c.fg, 'l', 't').svg;
  s += P.lab(`${say(P, 'Pattern')} 01`, px + 34, py + ph - 34, 14, c.fg, 'l') + P.lab(P.label(1), px + pw - 34, py + ph - 34, 14, c.fg, 'r');
  return done(P, s);
}

/* ── Lockups ───────────────────────────────────────────────────────── */

export function lockups(world: World): Drawn {
  const P = new Painter(world, 1600, 1000, 'lockups'), ls = 14, m = 44;
  const xs = 940, ys = 560;
  const cells: Array<[Rect, number, 'h' | 'v' | 'mark' | 'word', string]> = [
    [{ x: 0, y: 0, w: xs, h: ys }, 0, 'h', 'Horizontal'], [{ x: xs, y: 0, w: 1600 - xs, h: ys }, 1, 'v', 'Stacked'],
    [{ x: 0, y: ys, w: 1600 - xs, h: 1000 - ys }, 3, 'mark', 'Symbol'], [{ x: 1600 - xs, y: ys, w: xs, h: 1000 - ys }, 2, 'h', 'One colour'],
  ];
  let s = '';
  cells.forEach(([r, ci, kind, name], i) => {
    const c = cp(world, ci), padX = r.w * (kind === 'h' ? (longName(P) ? 0.08 : 0.16) : 0.26), padY = r.h * (kind === 'mark' ? 0.24 : 0.3);
    s += P.rect(r.x, r.y, r.w + 0.6, r.h + 0.6, c.bg);
    // Full colour puts the brand colour on the symbol; the one-colour cut is a single ink throughout.
    s += P.logo(kind, { x: r.x + padX, y: r.y + padY, w: r.w - 2 * padX, h: r.h - 2 * padY }, c.fg, 'c', 'm', i === 0 || i === 1 ? c.hi : undefined).svg;
    s += P.lab(`0${i + 1}`, r.x + m, r.y + m + ls, ls, c.fg, 'l') + P.lab(say(P, name), r.x + r.w - m, r.y + m + ls, ls, c.fg, 'r');
  });
  return done(P, s);
}

