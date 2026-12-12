/**
 * The brand out in the world: drawn objects, not photographs.
 *
 * Each scene is a flat-vector illustration with just enough light to believe
 * in it: a ground that falls off towards the edges, a blurred cast shadow, a
 * sheen across paper or glass, a darker side face. The artwork ON the objects
 * is the same layout code the posters use, placed with an affine transform,
 * so an object can never show a design the system would not produce.
 *
 * Colours: the brand appears only in palette couples. Everything that is
 * "the world" (walls, metal, glass, pavement, shadow) is neutral shading.
 *
 * Which objects a brand gets depends on its trade (`worldPlan`): a law firm
 * is shown on a brass plate and a letterhead, not a coffee cup.
 */
import { nid, r2 } from '../core/svg';
import type { Couple, World } from '../core/types';
import type { Drawn } from './flat';
import { best, boundsOf, clamp, cp, dark, fitT, isDark, light, Painter, type Rect } from './kit';
import { bigName, device, layout, posterPlan, schoolKey, type Archetype } from './layouts';

const W = 1600, H = 1100;
const done = (P: Painter, body: string): Drawn => ({ w: P.W, h: P.H, body, defs: P.defs.join('') });
const put = (inner: string, x: number, y: number, rot = 0, sc = 1): string =>
  `<g transform="translate(${r2(x)} ${r2(y)})${rot ? ` rotate(${r2(rot)})` : ''}${sc !== 1 ? ` scale(${r2(sc)})` : ''}">${inner}</g>`;

/** A studio ground: one colour, brighter where the light lands and darker at the edges. */
function studio(P: Painter, col: string, floorY = 0): string {
  let s = `<rect width="${W}" height="${H}" fill="${col}"/>`;
  if (floorY) s += `<rect y="${floorY}" width="${W}" height="${H - floorY}" fill="${dark(col, 0.07)}"/><rect y="${floorY}" width="${W}" height="60" fill="${P.lin([[0, '#000', 0.1], [1, '#000', 0]])}"/>`;
  return s + `<rect width="${W}" height="${H}" fill="${P.rad([[0, '#fff', 0.14], [0.55, '#fff', 0], [1, '#000', 0.2]], 0.42, 0.34, 0.9)}"/>`;
}
/** Artwork on its own canvas, clipped to it. */
function art(P: Painter, w: number, h: number, salt: string, fn: (Q: Painter) => string, rx = 0): string {
  const Q = P.sub(w, h, salt);
  const inner = fn(Q);
  return `<g clip-path="url(#${P.clip(`<rect width="${r2(w)}" height="${r2(h)}"${rx ? ` rx="${r2(rx)}"` : ''}/>`)})">${inner}</g>`;
}
const sheen = (P: Painter, w: number, h: number, rx = 0, k = 1): string =>
  `<rect width="${r2(w)}" height="${r2(h)}"${rx ? ` rx="${r2(rx)}"` : ''} fill="${P.lin([[0, '#fff', 0.2 * k], [0.45, '#fff', 0], [1, '#000', 0.1 * k]], 0, 0, 1, 1)}"/>`;
/** Light across a cylinder, left to right. */
const roundLight = (P: Painter): string => P.lin([[0, '#000', 0.3], [0.16, '#000', 0.06], [0.32, '#fff', 0.22], [0.5, '#fff', 0], [0.84, '#000', 0.12], [1, '#000', 0.34]], 0, 0, 1, 0);
const rectShadow = (P: Painter, w: number, h: number, rx: number, dx: number, dy: number, sd: number, op = 0.32): string =>
  P.shadow(`<rect width="${r2(w)}" height="${r2(h)}" rx="${r2(rx)}" fill="#000"/>`, dx, dy, sd, op);

/* ── Print pieces shared by cards and stationery ───────────────────── */

function cardFront(Q: Painter, c: Couple, st: number): string {
  const d = device(Q, c, st), k = d.clear, lh = Q.H * 0.1;
  return `<rect width="${r2(Q.W)}" height="${r2(Q.H)}" fill="${c.bg}"/>${d.svg}${Q.logo('word', { x: k.x, y: k.y < Q.H * 0.3 ? k.y : k.y + k.h - lh, w: k.w * 0.8, h: lh }, c.fg, 'l', 't').svg}`;
}
function cardBack(Q: Painter, c: Couple): string {
  const { W: w, H: h } = Q, m = h * 0.12, ls = h * 0.04;
  let s = `<rect width="${r2(w)}" height="${r2(h)}" fill="${c.bg}"/>`;
  s += Q.mark(m + h * 0.09, m + h * 0.09, h * 0.18, c.hi);
  s += Q.fit(Q.face.d, Q.world.voice.tagline || Q.world.brief.name, { x: m, y: h * 0.36, w: w * 0.62, h: h * 0.22 }, c.fg, { maxLines: 2 }).svg;
  [0, 1, 2].forEach((i) => { s += Q.lab(Q.label(i + 2), m, h - m - (2 - i) * ls * 1.9, ls, c.fg, 'l'); });
  s += Q.lab(Q.label(1), w - m, m + ls, ls, c.fg, 'r') + Q.rect(w - m - h * 0.14, h - m - h * 0.14, h * 0.14, h * 0.14, c.hi, h * 0.14 * clamp(Q.world.mark.round, 0, 0.5));
  return s;
}

/* ── Business cards ────────────────────────────────────────────────── */

function cards(world: World): Drawn {
  const P = new Painter(world, W, H, 'cards'), a = cp(world, 0), b = cp(world, 1), g = cp(world, 3);
  const cw = 640, ch = 366, rx = 12;
  const card = (inner: string, x: number, y: number, rot: number, layers = 0, sd = 18): string => {
    let s = rectShadow(P, cw, ch, rx, 14 + layers * 3, 26 + layers * 4, sd, 0.36);
    for (let i = layers; i > 0; i--) s += `<rect x="${i * 2.2}" y="${i * 3.4}" width="${cw}" height="${ch}" rx="${rx}" fill="${i % 2 ? dark(a.bg, 0.3) : light(a.bg, 0.12)}"/>`;
    return put(s + inner + sheen(P, cw, ch, rx), x, y, rot);
  };
  let s = studio(P, g.bg);
  s += card(art(P, cw, ch, 'c3', (Q) => cardFront(Q, cp(world, 2), 2), rx), 1010, 760, -17);
  s += card(art(P, cw, ch, 'c1', (Q) => cardFront(Q, a, 0), rx), 170, 300, -9, 5, 22);
  s += card(art(P, cw, ch, 'c2', (Q) => cardBack(Q, b), rx), 800, 250, 7);
  return done(P, s);
}

/* ── Stationery ────────────────────────────────────────────────────── */

function stationery(world: World): Drawn {
  const P = new Painter(world, W, H, 'stationery'), a = cp(world, 0), g = cp(world, 2), pal = world.palette;
  const paper = pal.paper, ink = best(paper, pal.ink, a.bg), brand = best(paper, cp(world, 1).hi, pal.brand) === pal.brand && isDark(pal.brand) ? pal.brand : cp(world, 1).hi;
  const lw = 580, lh = 820;
  let s = studio(P, g.bg);
  // The reverse of the sheet is where the colour lives.
  s += put(rectShadow(P, lw, lh, 3, 10, 18, 16) + art(P, lw, lh, 'rev', (Q) => `<rect width="${lw}" height="${lh}" fill="${a.bg}"/>${device(Q, a, 1).svg}`) + sheen(P, lw, lh, 0, 0.6), 330, 70, 6);
  const letter = art(P, lw, lh, 'letter', (Q) => {
    const m = 62, ls = 10.5;
    let t = `<rect width="${lw}" height="${lh}" fill="${paper}"/>`;
    t += Q.logo('h', { x: m, y: m, w: 230, h: 34 }, ink, 'l', 't', brand).svg;
    [0, 1, 2].forEach((i) => { t += Q.lab(Q.label(i), lw - m, m + 10 + i * 19, ls, ink, 'r'); });
    t += Q.lab(Q.label(3), m, 214, ls, ink, 'l');
    let y = 262;
    for (const para of [world.voice.support, world.brief.about, world.voice.principles[0]?.detail ?? '']) {
      if (!para) continue;
      const b = Q.para(Q.face.t, para, m, y, lw - m * 2 - 70, 15.5, ink, 'l');
      t += b.svg;
      y += b.h + 34;
    }
    t += Q.logo('word', { x: m, y: y + 22, w: 150, h: 20 }, ink, 'l', 't').svg;
    t += Q.rect(m, lh - m - 26, lw - 2 * m, 1.2, ink) + Q.lab(Q.label(4), m, lh - m, ls, ink, 'l') + Q.lab(Q.label(5), lw - m, lh - m, ls, ink, 'r');
    // One stamp of colour: the only brand colour on the front.
    t += `<g transform="translate(${r2(Q.mx(lw - m - 52))} ${lh - m - 100}) rotate(-9)"><circle r="46" fill="${brand}"/>${Q.world.mark.d ? `<path d="${Q.world.mark.d}" fill="${paper}" fill-rule="evenodd" transform="${fitT(Q.world.mark.d, 0, 0, 46)}"/>` : ''}</g>`;
    return t;
  });
  s += put(rectShadow(P, lw, lh, 3, 12, 22, 18, 0.36) + letter + sheen(P, lw, lh, 0, 0.5), 170, 150, -4);
  // Envelope, seen from the back: the flap carries the colour.
  const ew = 640, eh = 300;
  let env = rectShadow(P, ew, eh, 4, 12, 20, 16, 0.34) + `<rect width="${ew}" height="${eh}" rx="4" fill="${paper}"/>`;
  env += `<path d="M0 ${eh}L${ew * 0.42} ${eh * 0.5}M${ew} ${eh}L${ew * 0.58} ${eh * 0.5}" stroke="${dark(paper, 0.14)}" stroke-width="1.5" fill="none"/>`;
  env += P.shadow(`<path d="M2 2H${ew - 2}L${ew / 2 + 20} ${eh * 0.6}Q${ew / 2} ${eh * 0.66} ${ew / 2 - 20} ${eh * 0.6}Z" fill="#000"/>`, 0, 6, 6, 0.22);
  env += `<path d="M2 2H${ew - 2}L${ew / 2 + 20} ${eh * 0.6}Q${ew / 2} ${eh * 0.66} ${ew / 2 - 20} ${eh * 0.6}Z" fill="${a.bg}"/>`;
  env += `<circle cx="${ew / 2}" cy="${eh * 0.56}" r="34" fill="${a.hi}"/><path d="${world.mark.d}" fill="${best(a.hi, a.bg, a.fg)}" fill-rule="evenodd" transform="${fitT(world.mark.d, ew / 2, eh * 0.56, 34)}"/>`;
  s += put(env + sheen(P, ew, eh, 4, 0.5), 850, 190, 5);
  const cw = 380, ch = 217;
  s += put(rectShadow(P, cw, ch, 8, 8, 14, 10) + art(P, cw, ch, 'sc1', (Q) => cardFront(Q, a, 2), 8) + sheen(P, cw, ch, 8), 900, 610, -8);
  s += put(rectShadow(P, cw, ch, 8, 8, 14, 10) + art(P, cw, ch, 'sc2', (Q) => cardBack(Q, cp(world, 1)), 8) + sheen(P, cw, ch, 8), 1150, 760, 9);
  return done(P, s);
}

/* ── Billboard ─────────────────────────────────────────────────────── */

const LOCAL = ['coffee', 'tea', 'bakery', 'restaurant', 'grocery', 'drinks', 'sweets', 'farm', 'flowers', 'hair', 'beauty', 'pets', 'fitness', 'yoga', 'retail', 'fashion', 'automotive', 'real-estate', 'construction', 'hotel', 'travel', 'sports', 'energy', 'logistics'];

/** The billboard's layout: never the one the neighbouring posters use. */
export function billboardArchetype(world: World): Archetype {
  const plan = posterPlan(world.school, world.device.kind);
  const order: Archetype[] = ['dark-precision', 'structural-mono', 'heritage-crest', 'soft-editorial'].includes(schoolKey(world.school)) ? ['zones', 'giant', 'split'] : ['giant', 'zones', 'split'];
  return order.find((a) => a !== plan[1] && a !== plan[2]) ?? 'zones';
}
const person = (x: number, base: number, h: number, fill: string, flip = false): string => {
  const k = h / 400;
  return `<g transform="translate(${r2(x)} ${r2(base)}) scale(${r2(flip ? -k : k)} ${r2(k)})" fill="${fill}"><circle cx="0" cy="-362" r="36"/><path d="M-62 -300Q-64 -318 -40 -318H40Q64 -318 62 -300L70 -150Q70 -132 52 -132H48L40 0H6L0 -120L-6 0H-40L-48 -132H-52Q-70 -132 -70 -150Z"/></g>`;
};

function billboard(world: World): Drawn {
  const P = new Painter(world, W, H, 'billboard'), c = cp(world, 0), bw = 1240, bh = 500;
  const arch = billboardArchetype(world), R = P.rng;
  const words = P.headline(3).split(/\s+/).slice(0, 7).join(' ');
  const face = art(P, bw, bh, 'face', (Q) => layout(Q, arch, { couple: c, state: 1, headline: words }));
  let s = '';
  if (LOCAL.includes(world.brief.sector)) {
    // Street: evening sky, a row of buildings, the board lit from above.
    s += `<rect width="${W}" height="${H}" fill="${P.lin([[0, '#aebccb'], [0.62, '#e9e2d6'], [1, '#f1e6d4']])}"/>`;
    let x = -40;
    while (x < W) { const w = R.range(110, 240), h = R.range(170, 430); s += `<rect x="${r2(x)}" y="${r2(900 - h)}" width="${r2(w)}" height="${r2(h)}" fill="${R.chance(0.5) ? '#a9b4bf' : '#b9c2ca'}"/>`; for (let j = 0; j < Math.floor(h / 46) - 1; j++) for (let i = 0; i < Math.floor(w / 40); i++) if (R.chance(0.6)) s += `<rect x="${r2(x + 12 + i * 40)}" y="${r2(900 - h + 18 + j * 46)}" width="16" height="24" fill="#cfd6dc"/>`; x += w + R.range(-10, 26); }
    x = -60;
    while (x < W) { const w = R.range(160, 320), h = R.range(90, 240); s += `<rect x="${r2(x)}" y="${r2(900 - h)}" width="${r2(w)}" height="${r2(h)}" fill="#8793a0"/>`; x += w + R.range(0, 60); }
    s += `<rect y="900" width="${W}" height="200" fill="#3d424a"/><rect y="900" width="${W}" height="14" fill="#5a606a"/>`;
    for (let i = 0; i < 9; i++) s += `<rect x="${i * 200 + 40}" y="1010" width="110" height="9" fill="#6b717b"/>`;
    s += `<ellipse cx="800" cy="930" rx="560" ry="30" fill="#000" opacity="0.28" filter="url(#${P.blur(16)})"/>`;
    s += '<rect x="560" y="640" width="30" height="290" fill="#2b2e33"/><rect x="1010" y="640" width="30" height="290" fill="#2b2e33"/><rect x="567" y="640" width="8" height="290" fill="#444850"/><rect x="1017" y="640" width="8" height="290" fill="#444850"/>';
    let board = `<path d="M${bw + 14} -14l26 10v${bh + 28}l-26 -10Z" fill="#15171a"/><rect x="-14" y="-14" width="${bw + 28}" height="${bh + 28}" rx="3" fill="#24272b"/>${face}`;
    board += `<rect x="-30" y="${bh + 14}" width="${bw + 60}" height="16" fill="#2b2e33"/><rect x="-30" y="${bh + 30}" width="${bw + 60}" height="5" fill="#15171a"/>`;
    for (let i = 0; i < 4; i++) { const lx = 150 + i * 313; board += `<path d="M${lx} -14v-34h-40v-12h56v46Z" fill="#2b2e33"/><path d="M${lx - 60} -50L${lx - 190} ${bh * 0.6}H${lx + 150}L${lx + 10} -50Z" fill="${P.lin([[0, '#fff', 0.22], [1, '#fff', 0]])}"/>`; }
    board += `<rect width="${bw}" height="${bh}" fill="${P.lin([[0, '#fff', 0.08], [0.5, '#fff', 0], [1, '#000', 0.16]])}"/>`;
    s += `<g transform="matrix(1 -0.035 0 1 180 150)">${board}</g>`;
    s += person(250, 1010, 150, '#23262b') + person(310, 1014, 140, '#2d3137', true);
    s += `<rect x="1420" y="520" width="12" height="400" fill="#2b2e33"/><path d="M1426 524q0 -50 -80 -54v12q62 4 68 42Z" fill="#2b2e33"/><ellipse cx="1340" cy="478" rx="26" ry="9" fill="#fff5d6"/>`;
  } else {
    // Underground: tiled wall, one long poster, the platform edge in front.
    const tid = nid('t');
    P.defs.push(`<pattern id="${tid}" width="96" height="48" patternUnits="userSpaceOnUse"><rect width="96" height="48" fill="#ece8e0"/><path d="M0 0H96M0 24H96M0 0V24M48 24V48" stroke="#d5d0c5" stroke-width="2.5" fill="none"/></pattern>`);
    s += `<rect width="${W}" height="${H}" fill="url(#${tid})"/><rect width="${W}" height="${H}" fill="${P.lin([[0, '#000', 0.22], [0.2, '#fff', 0.08], [0.75, '#000', 0], [1, '#000', 0.22]])}"/>`;
    s += `<rect width="${W}" height="96" fill="#26272b"/><rect x="120" y="60" width="1360" height="14" rx="7" fill="#fffbe9"/><rect x="60" y="40" width="1480" height="60" fill="#fff6d0" opacity="0.5" filter="url(#${P.blur(22)})"/>`;
    s += '<rect y="96" width="1600" height="30" fill="#c9c4b8"/>';
    const fx = 180, fy = 215;
    s += P.shadow(`<rect x="${fx - 16}" y="${fy - 16}" width="${bw + 32}" height="${bh + 32}" fill="#000"/>`, 0, 14, 14, 0.3);
    s += `<rect x="${fx - 16}" y="${fy - 16}" width="${bw + 32}" height="${bh + 32}" rx="4" fill="#2a2b2f"/>${put(face + `<rect width="${bw}" height="${bh}" fill="${P.lin([[0, '#fff', 0.14], [0.4, '#fff', 0], [1, '#000', 0.06]], 0, 0, 1, 1)}"/>`, fx, fy)}`;
    s += `<rect x="${fx + bw + 60}" y="${fy - 16}" width="200" height="${bh + 32}" rx="4" fill="#2a2b2f"/>${put(art(P, 200, bh, 'next', (Q) => layout(Q, 'field', { couple: cp(world, 2), bare: true })), fx + bw + 76, fy)}`;
    s += `<rect y="850" width="${W}" height="250" fill="${P.lin([[0, '#b7b1a5'], [1, '#8e897f']])}"/><rect y="850" width="${W}" height="8" fill="#7d786f"/>`;
    s += put(`<g opacity="0.16" filter="url(#${P.blur(7)})" transform="scale(1 -0.45)"><rect width="${bw}" height="${bh}" fill="${c.bg}"/></g>`, fx, 1090);
    s += `<rect y="1004" width="${W}" height="44" fill="#d8b63c"/><rect y="1048" width="${W}" height="52" fill="#3a3b3f"/>`;
    for (let i = 0; i < 54; i++) s += `<circle cx="${i * 30 + 14}" cy="1026" r="6" fill="#c19f2a"/>`;
    s += '<rect x="230" y="776" width="430" height="22" rx="5" fill="#34363a"/><rect x="262" y="798" width="14" height="60" fill="#27282b"/><rect x="614" y="798" width="14" height="60" fill="#27282b"/>';
    s += `<g filter="url(#${P.blur(2.5)})">${person(1486, 1100, 410, '#1b1c20')}${person(1580, 1124, 380, '#25272c', true)}</g>`;
  }
  return done(P, s);
}

/* ── Phone ─────────────────────────────────────────────────────────── */

type ScreenKind = 'shop' | 'money' | 'book' | 'visit' | 'docs' | 'status';
const SCREENS: Record<ScreenKind, string[]> = {
  shop: ['coffee', 'tea', 'bakery', 'restaurant', 'grocery', 'drinks', 'sweets', 'farm', 'flowers', 'craft-goods', 'retail', 'fashion', 'beauty', 'fragrance', 'jewellery', 'home-goods', 'pets'],
  money: ['bank', 'fintech', 'accounting', 'insurance'],
  book: ['dental', 'clinic', 'mental-health', 'fitness', 'yoga', 'hair', 'hotel', 'events', 'kids', 'pharmacy', 'cleaning'],
  visit: ['museum', 'travel', 'film', 'music', 'education', 'kids-education', 'publishing', 'podcast', 'sports', 'nonprofit', 'photography', 'games'],
  docs: ['law', 'consulting', 'recruitment', 'real-estate', 'architecture', 'interiors', 'construction', 'marketing', 'design-studio', 'general'],
  status: ['software', 'ai', 'security', 'data', 'energy', 'logistics', 'automotive', 'manufacturing'],
};
export const screenKind = (sector: string): ScreenKind => (Object.keys(SCREENS) as ScreenKind[]).find((k) => SCREENS[k].includes(sector)) ?? 'docs';

function button(Q: Painter, text: string, x: number, y: number, w: number, h: number, fill: string, ink: string): string {
  const rr = h * clamp(Q.world.mark.round * 2, 0.12, 0.5);
  return Q.rect(x, y, w, h, fill, rr) + Q.fit(Q.face.l, text, { x: x + h * 0.4, y: y + h * 0.36, w: w - h * 0.8, h: h * 0.28 }, ink, { align: 'c', maxLines: 1 }).svg;
}

function screen(Q: Painter, kind: ScreenKind): string {
  const world = Q.world, u = cp(world, 1), a = cp(world, 0), F = Q.face, w = Q.W, h = Q.H, m = 24, rr = clamp(world.mark.round * 2, 0.1, 0.5);
  const lab = (t: string, x: number, y: number, size: number, fill = u.fg, an: 'l' | 'c' | 'r' = 'l') => Q.lab(t, x, y, size, fill, an);
  let s = `<rect width="${w}" height="${h}" fill="${u.bg}"/>`;
  s += Q.line(F.t, '9:41', 34, 44, 15, u.fg, 'l') + Q.rect(w - 62, 32, 28, 13, u.fg, 4) + Q.rect(w - 98, 34, 26, 10, u.fg, 5, 'opacity="0.5"');
  s += Q.logo('h', { x: m, y: 74, w: 190, h: 28 }, u.fg, 'l', 'm', u.hi).svg + Q.rect(w - m - 34, 71, 34, 34, u.lo, 17);
  const cta = world.voice.calls[0] ?? world.voice.tagline;
  const heroCard = (y: number, hh: number) => {
    const r: Rect = { x: m, y, w: w - 2 * m, h: hh };
    const d = device(Q, a, 1, r);
    const id = Q.clip(`<rect x="${m}" y="${y}" width="${r.w}" height="${hh}" rx="${r2(26 * rr * 2)}"/>`);
    const k = d.clear;
    return `<g clip-path="url(#${id})"><rect x="${m}" y="${y}" width="${r.w}" height="${hh}" fill="${a.bg}"/>${d.svg}${Q.fit(F.d, Q.headline(4), { x: k.x, y: k.y, w: k.w, h: k.h }, a.fg, { maxLines: 4, valign: 'm' }).svg}</g>`;
  };
  const row = (y: number, i: number, lead: string, right: string) => Q.rect(m, y + 74, w - 2 * m, 1.2, u.lo) + lead + Q.line(F.t, Q.label(i), m + 74, y + 34, 16.5, u.fg, 'l') + lab(Q.label(i + 3), m + 74, y + 56, 9.5) + right;
  const unitAt = (cx: number, cy: number, size: number, fill: string) => `<path d="${world.mark.unit}" fill="${fill}" fill-rule="evenodd" transform="${fitT(world.mark.unit, Q.mx(cx), cy, size)}"/>`;
  const thumb = (y: number, c: Couple) => Q.rect(m, y + 6, 58, 58, c.bg, 58 * rr * 0.6) + unitAt(m + 29, y + 35, 32, c.hi);
  switch (kind) {
    case 'shop': {
      s += heroCard(128, 236) + lab(Q.label(0), m, 404, 10.5);
      const prices = ['3.20', '4.50', '12.00'];
      [0, 1, 2].forEach((i) => { const y = 420 + i * 84; s += row(y, i + 1, thumb(y, cp(world, [3, 2, 4][i])), Q.rect(w - m - 70, y + 20, 70, 32, u.lo, 16) + Q.line(F.t, prices[i], w - m - 35, y + 42, 15, u.fg, 'c')); });
      break;
    }
    case 'money': {
      s += lab(Q.label(2), m, 150, 10.5) + Q.span(F.d, '4,120.50', m, 168, w - 2 * m - 80, u.fg, 58).svg;
      s += Q.rect(m, 250, 104, 30, u.hi, 15) + Q.line(F.t, '+ 320.00', m + 52, 271, 14, best(u.hi, u.bg, u.fg), 'c');
      const hs = [0.4, 0.62, 0.35, 0.8, 0.55, 0.7, 1];
      hs.forEach((k, i) => { const bh = 120 * k, bw = 36; s += Q.rect(m + i * 51, 430 - bh, bw, bh, i === 6 ? u.hi : u.lo, bw * rr * 0.6); });
      const amt = ['− 42.00', '+ 860.00', '− 12.40'];
      [0, 1, 2].forEach((i) => { const y = 452 + i * 78; s += row(y - 6, i, Q.rect(m, y, 58, 58, u.lo, 29) + unitAt(m + 29, y + 29, 28, u.fg), Q.line(F.t, amt[i], w - m, y + 36, 16, i === 1 ? u.hi : u.fg, 'r')); });
      break;
    }
    case 'book': {
      s += Q.fit(F.d, Q.headline(0), { x: m, y: 134, w: w - 2 * m, h: 116 }, u.fg, { maxLines: 3 }).svg;
      [12, 13, 14, 15, 16].forEach((n, i) => { const x = m + i * 72, on = i === 2; s += Q.rect(x, 282, 62, 82, on ? a.bg : u.lo, 62 * rr * 0.5) + Q.line(F.d, String(n), x + 31, 336, 30, on ? a.fg : u.fg, 'c') + Q.rect(x + 25, 348, 12, 5, on ? a.hi : u.bg, 2.5); });
      const times = ['09:00', '09:30', '10:15', '11:00', '13:30', '14:00', '15:45', '16:30', '17:00'];
      times.forEach((t, i) => { const x = m + (i % 3) * 120, y = 396 + Math.floor(i / 3) * 62, on = i === 4; s += Q.rect(x, y, 108, 48, on ? u.hi : u.bg, 48 * rr, on ? '' : `stroke="${u.lo}" stroke-width="2"`) + Q.line(F.t, t, x + 54, y + 31, 15.5, on ? best(u.hi, u.bg, u.fg) : u.fg, 'c'); });
      s += lab(Q.label(0), m, 612, 10.5) + lab(Q.label(4), w - m, 612, 10.5, u.fg, 'r');
      break;
    }
    case 'visit': {
      s += heroCard(128, 270);
      const times = ['19:30', '20:15', '21:00'];
      [0, 1, 2].forEach((i) => { const y = 418 + i * 82; s += Q.rect(m, y + 74, w - 2 * m, 1.2, u.lo) + Q.line(F.d, times[i], m, y + 48, 30, i === 0 ? u.hi : u.fg, 'l') + Q.line(F.t, Q.label(i + 1), m + 118, y + 34, 16, u.fg, 'l') + lab(Q.label(i + 3), m + 118, y + 56, 9.5) + unitAt(w - m - 14, y + 38, 22, u.fg); });
      break;
    }
    case 'docs': {
      s += Q.fit(F.d, Q.headline(1), { x: m, y: 134, w: w - 2 * m, h: 150 }, u.fg, { maxLines: 4, maxSize: 44 }).svg;
      [0, 1, 2, 3].forEach((i) => { const y = 318 + i * 82, x0 = Q.mx(m, 44); s += row(y, i, `<path d="M${x0} ${y + 8}h30l14 14v36h-44Z" fill="${u.lo}"/><path d="M${x0 + 30} ${y + 8}v14h14Z" fill="${u.fg}" opacity="0.35"/>`, `<circle cx="${Q.mx(w - m - 9)}" cy="${y + 36}" r="7" fill="${i === 1 ? u.hi : u.lo}"/>`); });
      break;
    }
    default: {
      const cx = Q.mx(w / 2), cy = 268, r = 96, c0 = 2 * Math.PI * r;
      s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${u.lo}" stroke-width="20"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${u.hi}" stroke-width="20" stroke-dasharray="${r2(c0 * 0.86)} ${r2(c0)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      s += Q.mark(w / 2, cy, 86, u.fg);
      const nums = ['412', '11', '0'];
      nums.forEach((n, i) => { const x = m + i * 120; s += Q.rect(x, 404, 108, 92, i === 2 ? a.bg : u.lo, 108 * rr * 0.3) + Q.line(F.d, n, x + 14, 462, 36, i === 2 ? a.fg : u.fg, 'l') + Q.rect(x + 14, 474, 30, 5, i === 2 ? a.hi : u.fg, 2.5); });
      [0, 1, 2].forEach((i) => { const y = 530 + i * 44; s += Q.rect(m, y - 10, 9, 9, i === 0 ? u.hi : u.fg, 4.5) + lab(Q.label(i + 1), m + 24, y, 12) + Q.rect(m, y + 16, w - 2 * m, 1, u.lo); });
    }
  }
  s += button(Q, cta, m, h - 172, w - 2 * m, 58, u.hi === u.fg ? a.bg : u.hi, best(u.hi === u.fg ? a.bg : u.hi, u.bg, u.fg));
  s += Q.rect(0, h - 88, w, 88, u.bg) + Q.rect(0, h - 88, w, 1.5, u.lo);
  [0, 1, 2, 3].forEach((i) => { const x = 50 + i * 100, y = h - 52; s += i === 0 ? unitAt(x, y, 26, u.hi) : i === 1 ? Q.rect(x - 11, y - 11, 22, 22, u.fg, 22 * rr * 0.5, 'opacity="0.55"') : i === 2 ? `<circle cx="${Q.mx(x)}" cy="${y}" r="11" fill="none" stroke="${u.fg}" stroke-width="4" opacity="0.55"/>` : Q.rect(x - 12, y - 9, 24, 4, u.fg, 2, 'opacity="0.55"') + Q.rect(x - 12, y - 1, 24, 4, u.fg, 2, 'opacity="0.55"') + Q.rect(x - 12, y + 7, 16, 4, u.fg, 2, 'opacity="0.55"'); });
  s += Q.rect(w / 2 - 66, h - 20, 132, 5, u.fg, 2.5);
  return s;
}

function phone(P: Painter, inner: string, x: number, y: number, rot: number, sc: number): string {
  const bw = 430, bh = 880;
  let s = rectShadow(P, bw, bh, 66, 26, 44, 30, 0.42);
  s += `<rect x="-4" y="190" width="6" height="64" rx="3" fill="#0d0e10"/><rect x="${bw - 2}" y="230" width="6" height="110" rx="3" fill="#0d0e10"/>`;
  s += `<rect width="${bw}" height="${bh}" rx="66" fill="#16171a"/><rect x="2.5" y="2.5" width="${bw - 5}" height="${bh - 5}" rx="63.5" fill="none" stroke="#4a4d54" stroke-width="2"/>`;
  s += `<g transform="translate(15 15)">${inner}</g>`;
  s += `<rect x="${bw / 2 - 56}" y="30" width="112" height="30" rx="15" fill="#08090a"/>`;
  s += `<path d="M15 81Q15 15 81 15H${bw * 0.62}L${bw * 0.28} ${bh - 15}H81Q15 ${bh - 15} 15 ${bh - 81}Z" fill="${P.lin([[0, '#fff', 0.11], [1, '#fff', 0]], 0, 0, 1, 1)}"/>`;
  return put(s, x, y, rot, sc);
}

function app(world: World): Drawn {
  const P = new Painter(world, W, H, 'app'), a = cp(world, 0), sw = 400, sh = 850;
  let s = studio(P, a.bg) + P.mark(360, 700, 1150, a.lo);
  s += `<rect width="${W}" height="${H}" fill="${P.rad([[0, '#fff', 0.1], [0.6, '#fff', 0], [1, '#000', 0.22]], 0.5, 0.4, 0.8)}"/>`;
  const splash = art(P, sw, sh, 'splash', (Q) => { const c = cp(world, 3); return `<rect width="${sw}" height="${sh}" fill="${c.bg}"/>${Q.logo('v', { x: 80, y: 250, w: 240, h: 300 }, c.fg, 'c', 'm').svg}${Q.lab(Q.label(0), sw / 2, sh - 60, 11, c.fg, 'c')}`; }, 50);
  const second = art(P, sw, sh, 'second', (Q) => { const c = cp(world, 2); const d = device(Q, c, 0); return `<rect width="${sw}" height="${sh}" fill="${c.bg}"/>${d.svg}${Q.fit(Q.face.d, Q.headline(2), { x: d.clear.x, y: d.clear.y + 40, w: d.clear.w, h: d.clear.h - 40 }, c.fg, { maxLines: 4, valign: 'm' }).svg}`; }, 50);
  s += phone(P, second, 250, 260, -9, 0.84) + phone(P, splash, 1010, 300, 9, 0.84);
  s += phone(P, art(P, sw, sh, 'main', (Q) => screen(Q, screenKind(world.brief.sector)), 50), 585, 100, 0, 1);
  return done(P, s);
}

/* ── Website ───────────────────────────────────────────────────────── */

function web(world: World): Drawn {
  const P = new Painter(world, W, H, 'web'), a = cp(world, 0), b = cp(world, 1), g = cp(world, 2);
  const ww = 1380, wh = 900, bar = 50, ph = wh - bar;
  let s = studio(P, g.bg === a.bg ? b.lo : g.bg);
  const page = art(P, ww, ph, 'page', (Q) => {
    const F = Q.face, m = 56, navH = 88, heroH = 560;
    let t = `<rect width="${ww}" height="${ph}" fill="${b.bg}"/><rect width="${ww}" height="${navH + heroH}" fill="${a.bg}"/>`;
    const d = device(Q, a, 0, { x: 0, y: navH, w: ww, h: heroH });
    t += d.svg;
    t += Q.logo('h', { x: m, y: 28, w: 260, h: 32 }, a.fg, 'l', 'm').svg;
    const calls = world.voice.calls;
    let nx = ww - m - 170;
    t += button(Q, calls[0] ?? '', nx, 22, 170, 44, a.hi, best(a.hi, a.bg, a.fg));
    for (const cTxt of calls.slice(1, 3).reverse()) { const tw = Q.width(F.t, cTxt, 16); nx -= tw + 40; t += Q.line(F.t, cTxt, nx, 50, 16, a.fg, 'l'); }
    const k = d.clear;
    const f = Q.fit(F.d, Q.headline(0), { x: k.x, y: k.y + 10, w: k.w, h: k.h * 0.5 }, a.fg, { maxLines: 4, valign: 'b' });
    t += f.svg;
    const p = Q.para(F.t, world.voice.support, k.x, f.y + f.h + 40, Math.min(k.w, 470), 20, a.fg, 'l');
    t += p.svg + button(Q, calls[0] ?? '', k.x, p.y + p.h + 38, 210, 56, a.fg, a.bg);
    // Below the fold: three plain promises, cut off by the window.
    const cw = (ww - 2 * m - 48) / 3, y0 = navH + heroH + 44;
    [0, 1, 2].forEach((i) => {
      const x = m + i * (cw + 24);
      t += Q.rect(x, y0, cw, 260, b.lo, 20 * clamp(world.mark.round * 2, 0.2, 1));
      t += `<path d="${world.mark.unit}" fill="${b.hi}" fill-rule="evenodd" transform="${fitT(world.mark.unit, Q.mx(x + 52), y0 + 56, 40)}"/>`;
      t += Q.lab(Q.label(i), x + cw - 28, y0 + 60, 12, b.fg, 'r');
      t += Q.fit(F.d, Q.headline(i + 3), { x: x + 28, y: y0 + 106, w: cw - 56, h: 62 }, b.fg, { maxLines: 2, maxSize: 30 }).svg;
    });
    return t;
  });
  let win = rectShadow(P, ww, wh, 16, 0, 40, 36, 0.42);
  win += `<rect width="${ww}" height="${wh}" rx="16" fill="#e9e7e2"/><circle cx="30" cy="25" r="7" fill="#c9c5bd"/><circle cx="54" cy="25" r="7" fill="#c9c5bd"/><circle cx="78" cy="25" r="7" fill="#c9c5bd"/><rect x="${ww / 2 - 280}" y="11" width="560" height="28" rx="14" fill="#fbfaf8"/><circle cx="${ww / 2 - 258}" cy="25" r="5" fill="#c9c5bd"/><rect x="${ww / 2 - 240}" y="21" width="150" height="8" rx="4" fill="#dcd9d2"/>`;
  win += `<g clip-path="url(#${P.clip(`<path d="M0 ${bar}H${ww}V${wh - 16}Q${ww} ${wh} ${ww - 16} ${wh}H16Q0 ${wh} 0 ${wh - 16}Z"/>`)})"><g transform="translate(0 ${bar})">${page}</g></g>`;
  s += put(win, 110, 120);
  return done(P, s);
}

/* ── Bag ───────────────────────────────────────────────────────────── */

const PAPER_BAG = ['fashion', 'jewellery', 'retail', 'beauty', 'fragrance', 'home-goods', 'sweets', 'bakery', 'craft-goods', 'flowers', 'kids'];

function bag(world: World): Drawn {
  const P = new Painter(world, W, H, 'bag'), a = cp(world, 0), g = cp(world, 4), b = cp(world, 1);
  let s = '';
  if (PAPER_BAG.includes(world.brief.sector)) {
    s = studio(P, g.bg === a.bg ? b.bg : g.bg, 800);
    const one = (c: Couple, x: number, y: number, k: number, salt: string, st: number) => {
      const fw = 500, fh = 620, dx = 130, dy = -46;
      let t = `<path d="M0 ${fh + 6}L${fw} ${fh + 6}L${fw + dx + 80} ${fh + dy + 30}L${dx + 60} ${fh + dy - 10}Z" fill="#000" opacity="0.3" filter="url(#${P.blur(18)})"/>`;
      t += `<path d="M${fw} 0L${fw + dx} ${dy}V${fh + dy}L${fw} ${fh}Z" fill="${dark(c.bg, 0.3)}"/><path d="M${fw} 0L${fw + dx} ${dy}L${fw + dx / 2} ${fh * 0.5}Z" fill="${dark(c.bg, 0.42)}"/>`;
      t += `<path d="M0 0L${dx} ${dy}H${fw + dx}L${fw} 0Z" fill="${dark(c.bg, 0.5)}"/>`;
      const rope = (ox: number, oy: number, col: string) => `<path d="M${ox + 150} ${oy + 6}C${ox + 150} ${oy - 190} ${ox + 350} ${oy - 190} ${ox + 350} ${oy + 6}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round"/>`;
      t += rope(dx * 0.7, dy * 0.7, dark(c.fg, 0.35));
      t += art(P, fw, fh, salt, (Q) => { const d = device(Q, c, st), k = d.clear; return `<rect width="${fw}" height="${fh}" fill="${c.bg}"/>${d.svg}${Q.logo('v', { x: k.x + k.w * 0.2, y: k.y + k.h * 0.14, w: k.w * 0.6, h: k.h * 0.72 }, c.fg, 'c', 'm').svg}`; });
      t += `<rect width="${fw}" height="${fh}" fill="${P.lin([[0, '#fff', 0.1], [0.5, '#fff', 0], [1, '#000', 0.12]], 0, 0, 1, 0)}"/><rect width="${fw}" height="26" fill="#000" opacity="0.07"/>`;
      t += rope(0, 0, c.fg) + `<circle cx="150" cy="30" r="9" fill="${dark(c.bg, 0.45)}"/><circle cx="350" cy="30" r="9" fill="${dark(c.bg, 0.45)}"/>`;
      return put(t, x, y, 0, k);
    };
    s += one(cp(world, 3), 250, 420, 0.72, 'bag2', 2) + one(a, 640, 300, 1, 'bag1', 0);
  } else {
    s = studio(P, g.bg === a.bg ? b.bg : g.bg);
    const tote = (c: Couple, x: number, y: number, rot: number, salt: string, inner: (Q: Painter) => string) => {
      const tw = 600, th = 680, body = `M10 0H${tw - 10}L${tw} ${th - 14}Q${tw} ${th} ${tw - 16} ${th}H16Q0 ${th} 0 ${th - 14}Z`;
      const strap = (ox: number, col: string) => `<path d="M${150 + ox} 8C${150 + ox} -330 ${tw - 150 + ox} -330 ${tw - 150 + ox} 8" fill="none" stroke="${col}" stroke-width="40"/>`;
      let t = P.shadow(`<path d="${body}" fill="#000"/>`, 22, 30, 24, 0.34);
      t += strap(14, dark(c.bg, 0.3)) + `<path d="${body}" fill="${c.bg}"/>`;
      t += `<g clip-path="url(#${P.clip(`<path d="${body}"/>`)})">${art(P, tw, th, salt, inner)}`;
      // Cloth: soft folds, a stitched hem, light from the left.
      t += `<rect width="${tw}" height="${th}" fill="${P.lin([[0, '#fff', 0.1], [0.22, '#000', 0.05], [0.4, '#fff', 0.06], [0.63, '#000', 0.06], [0.8, '#fff', 0.04], [1, '#000', 0.16]], 0, 0, 1, 0)}"/>`;
      t += `<rect y="${th - 90}" width="${tw}" height="90" fill="${P.lin([[0, '#000', 0], [1, '#000', 0.14]])}"/></g>`;
      t += `<path d="M14 34H${tw - 14}" stroke="${dark(c.bg, 0.3)}" stroke-width="2.5" stroke-dasharray="9 7" fill="none"/>`;
      t += strap(0, c.bg) + strap(0, P.lin([[0, '#fff', 0.12], [1, '#000', 0.14]], 0, 0, 1, 0)) + `<rect x="128" y="4" width="44" height="52" fill="${dark(c.bg, 0.12)}"/><rect x="${tw - 172}" y="4" width="44" height="52" fill="${dark(c.bg, 0.12)}"/>`;
      return put(t, x, y, rot);
    };
    const plan = posterPlan(world.school, world.device.kind);
    s += tote(cp(world, 3), 110, 420, -8, 'tote2', (Q) => `<rect width="600" height="680" fill="${cp(world, 3).bg}"/>${Q.mark(300, 300, 360, cp(world, 3).fg)}${bigName(Q, { x: 120, y: 520, w: 360, h: 70 }, cp(world, 3).fg, 'c', 'm').svg}`);
    s += tote(a, 760, 350, 5, 'tote1', (Q) => layout(Q, plan[1] === 'frame' || plan[1] === 'vertical' ? 'stack' : plan[1], { couple: a, state: 1, headline: Q.headline(4) }));
  }
  return done(P, s);
}

/* ── Packaging ─────────────────────────────────────────────────────── */

type PackKind = 'cup' | 'bottle' | 'pouch' | 'box';
export function packKind(sector: string): PackKind {
  if (['coffee', 'restaurant'].includes(sector)) return 'cup';
  if (['drinks', 'beauty', 'hair', 'fragrance', 'pharmacy', 'cleaning', 'fitness', 'yoga', 'energy'].includes(sector)) return 'bottle';
  if (['tea', 'farm', 'grocery', 'sweets'].includes(sector)) return 'pouch';
  return 'box';
}

function pack(world: World): Drawn {
  const P = new Painter(world, W, H, 'pack'), a = cp(world, 0), b = cp(world, 1), kind = packKind(world.brief.sector), floor = 860;
  let s = studio(P, b.bg, floor - 110);
  const contact = (cx: number, w: number) => `<ellipse cx="${cx}" cy="${floor}" rx="${w * 0.62}" ry="${w * 0.09}" fill="#000" opacity="0.32" filter="url(#${P.blur(14)})"/>`;
  const wordUp = (Q: Painter, x: number, y0: number, y1: number, capH: number, fill: string) => {
    // The name runs up the side, larger than the panel: it never reads whole from one angle.
    const wb = boundsOf(world.wordmark.d), sc = Math.min(capH / wb.h, ((y1 - y0) * 1.0) / wb.w);
    return `<path d="${world.wordmark.d}" fill="${fill}" transform="translate(${r2(x - wb.y * sc)} ${r2(y1 + wb.x * sc)}) rotate(-90) scale(${r2(sc)})"/>`;
  };
  if (kind === 'cup') {
    const cup = (c: Couple, sl: Couple, cx: number, k: number, salt: string) => {
      const tw = 330, bw = 236, h = 450, body = `M${-tw / 2} 0H${tw / 2}L${bw / 2} ${h - 10}Q${bw / 2 - 2} ${h} ${bw / 2 - 14} ${h}H${-bw / 2 + 14}Q${-bw / 2 + 2} ${h} ${-bw / 2} ${h - 10}Z`;
      const id = P.clip(`<path d="${body}"/>`);
      let t = `<g clip-path="url(#${id})"><rect x="${-tw / 2}" width="${tw}" height="${h}" fill="${c.bg}"/>`;
      t += put(art(P, tw, h, salt, (Q) => `${Q.mark(tw * 0.62, h * 0.42, tw * 1.1, c.lo)}`), -tw / 2, 0);
      t += `<rect x="${-tw / 2}" y="${h * 0.34}" width="${tw}" height="${h * 0.4}" fill="${sl.bg}"/><rect x="${-tw / 2}" y="${h * 0.34}" width="${tw}" height="5" fill="#000" opacity="0.12"/><rect x="${-tw / 2}" y="${h * 0.74}" width="${tw}" height="7" fill="#000" opacity="0.18"/>`;
      t += put(art(P, tw * 0.6, h * 0.3, `${salt}s`, (Q) => Q.logo('v', { x: 0, y: 0, w: tw * 0.6, h: h * 0.3 }, sl.fg, 'c', 'm', sl.hi).svg), -tw * 0.3, h * 0.39);
      t += `<rect x="${-tw / 2}" width="${tw}" height="${h}" fill="${roundLight(P)}"/></g>`;
      const lw = tw + 26;
      t += `<rect x="${-lw / 2}" y="-34" width="${lw}" height="40" rx="10" fill="${c.fg}"/><rect x="${-lw / 2 + 22}" y="-66" width="${lw - 44}" height="36" rx="12" fill="${c.fg}"/><rect x="${-lw / 2}" y="-66" width="${lw}" height="72" rx="12" fill="${roundLight(P)}"/><rect x="${lw / 2 - 110}" y="-58" width="46" height="10" rx="5" fill="#000" opacity="0.3"/>`;
      return contact(cx, tw * k) + put(t, cx, floor - h * k, 0, k);
    };
    s += cup(cp(world, 3), a, 1050, 0.78, 'cupb') + cup(a, b, 640, 1.12, 'cupa');
  } else if (kind === 'bottle') {
    const bottle = (c: Couple, cx: number, k: number, salt: string, tall: boolean) => {
      const w = 250, h = tall ? 560 : 420, neck = 86, sh = 80;
      const body = `M${-w / 2 + 34} ${sh}Q${-w / 2} ${sh} ${-w / 2} ${sh + 40}V${h - 30}Q${-w / 2} ${h} ${-w / 2 + 30} ${h}H${w / 2 - 30}Q${w / 2} ${h} ${w / 2} ${h - 30}V${sh + 40}Q${w / 2} ${sh} ${w / 2 - 34} ${sh}Q${neck / 2} ${sh - 10} ${neck / 2} 0H${-neck / 2}Q${-neck / 2} ${sh - 10} ${-w / 2 + 34} ${sh}Z`;
      const ly = sh + 70, lh = h - sh - 130;
      let t = `<g clip-path="url(#${P.clip(`<path d="${body}"/>`)})"><rect x="${-w / 2}" width="${w}" height="${h}" fill="${c.bg}"/>`;
      t += put(art(P, w, lh, salt, (Q) => `<rect width="${w}" height="${lh}" fill="${c.hi}"/>${Q.mark(w * 0.62, lh * 0.36, w * 0.56, best(c.hi, c.bg, c.fg))}${wordUp(Q, 26, 20, lh - 20, 44, best(c.hi, c.bg, c.fg))}${Q.lab(Q.label(4), w - 24, lh - 44, 9.5, best(c.hi, c.bg, c.fg), 'r')}${Q.lab(Q.label(3), w - 24, lh - 24, 9.5, best(c.hi, c.bg, c.fg), 'r')}`), -w / 2, ly);
      t += `<rect x="${-w / 2}" width="${w}" height="${h}" fill="${roundLight(P)}"/></g>`;
      t += `<rect x="${-neck / 2 - 10}" y="-74" width="${neck + 20}" height="78" rx="10" fill="${c.fg}"/><rect x="${-neck / 2 - 10}" y="-74" width="${neck + 20}" height="78" rx="10" fill="${roundLight(P)}"/>`;
      return contact(cx, w * k) + put(t, cx, floor - h * k, 0, k);
    };
    s += bottle(cp(world, 3), 1090, 0.86, 'bot2', false) + bottle(cp(world, 2), 380, 0.8, 'bot3', false) + bottle(a, 730, 1, 'bot1', true);
  } else if (kind === 'pouch') {
    const pouch = (c: Couple, cx: number, k: number, rot: number, salt: string) => {
      const w = 400, h = 580, body = `M${-w / 2 + 8} 0H${w / 2 - 8}Q${w / 2} 0 ${w / 2} 10C${w / 2 + 14} ${h * 0.4} ${w / 2 + 16} ${h * 0.8} ${w / 2 - 6} ${h - 26}Q${w / 2 - 20} ${h} ${w / 2 - 60} ${h}H${-w / 2 + 60}Q${-w / 2 + 20} ${h} ${-w / 2 + 6} ${h - 26}C${-w / 2 - 16} ${h * 0.8} ${-w / 2 - 14} ${h * 0.4} ${-w / 2} 10Q${-w / 2} 0 ${-w / 2 + 8} 0Z`;
      let t = `<g clip-path="url(#${P.clip(`<path d="${body}"/>`)})"><rect x="${-w / 2 - 20}" width="${w + 40}" height="${h}" fill="${c.bg}"/>`;
      t += put(art(P, w, h, salt, (Q) => {
        let q = Q.mark(w / 2, h * 0.42, w * 0.56, c.hi) + Q.logo('word', { x: w * 0.2, y: h * 0.65, w: w * 0.6, h: 42 }, c.fg, 'c', 'm').svg;
        q += Q.rect(0, h - 104, w, 104, c.lo) + Q.lab(Q.label(3), 40, h - 58, 11, c.fg, 'l') + Q.lab(Q.label(4), w - 40, h - 58, 11, c.fg, 'r') + Q.lab(Q.label(1), w / 2, 108, 11, c.fg, 'c');
        return q;
      }), -w / 2, 0);
      t += `<rect x="${-w / 2 - 20}" width="${w + 40}" height="62" fill="#000" opacity="0.12"/><path d="M${-w / 2} 44H${w / 2}" stroke="#000" stroke-opacity="0.25" stroke-width="3" stroke-dasharray="3 5"/>`;
      t += `<rect x="${-w / 2 - 20}" width="${w + 40}" height="${h}" fill="${P.lin([[0, '#000', 0.24], [0.14, '#fff', 0.14], [0.3, '#000', 0.03], [0.55, '#fff', 0.1], [0.8, '#000', 0.05], [1, '#000', 0.28]], 0, 0, 1, 0)}"/><rect x="${-w / 2 - 20}" y="${h - 70}" width="${w + 40}" height="70" fill="${P.lin([[0, '#000', 0], [1, '#000', 0.22]])}"/></g>`;
      return contact(cx, w * k) + put(t, cx, floor - h * k + (rot ? 12 : 0), rot, k);
    };
    s += pouch(cp(world, 3), 1090, 0.78, 4, 'po2') + pouch(a, 660, 1.1, 0, 'po1');
  } else {
    // A box seen from above its front corner: three faces, three amounts of light.
    const box = (c: Couple, ox: number, oy: number, bw: number, bd: number, bh: number, salt: string, st: number) => {
      const ex = [0.86, 0.36], ey = [-0.86, 0.36];
      const O = [ox, oy], L = [ox + bd * ey[0], oy + bd * ey[1]], F = [L[0] + bw * ex[0], L[1] + bw * ex[1]];
      const hull = `M${O[0]} ${O[1]}L${O[0] + bw * ex[0]} ${O[1] + bw * ex[1]}V${O[1] + bw * ex[1] + bh}L${F[0]} ${F[1] + bh}L${L[0]} ${L[1] + bh}V${L[1]}Z`;
      let t = P.shadow(`<path d="${hull}" fill="#000"/>`, 30, 34, 22, 0.36);
      const top = art(P, bw, bd, `${salt}t`, (Q) => `<rect width="${bw}" height="${bd}" fill="${c.bg}"/>${device(Q, c, st, undefined, 0.3).svg}${Q.mark(bw / 2, bd / 2, bd * 0.56, c.hi)}`);
      const left = art(P, bw, bh, `${salt}l`, (Q) => `<rect width="${bw}" height="${bh}" fill="${c.bg}"/>${bigName(Q, { x: bw * 0.1, y: bh * 0.34, w: bw * 0.56, h: bh * 0.3 }, c.fg, 'l', 'm').svg}${Q.lab(Q.label(1), bw * 0.9, bh * 0.56, 11, c.fg, 'r')}<rect width="${bw}" height="${bh}" fill="#000" opacity="0.12"/><rect y="${bh * 0.2}" width="${bw}" height="3" fill="#000" opacity="0.22"/>`);
      const right = art(P, bd, bh, `${salt}r`, (Q) => `<rect width="${bd}" height="${bh}" fill="${c.bg}"/>${Q.mark(bd / 2, bh * 0.6, bh * 0.42, c.fg)}<rect width="${bd}" height="${bh}" fill="#000" opacity="0.3"/><rect y="${bh * 0.2}" width="${bd}" height="3" fill="#000" opacity="0.25"/>`);
      t += `<g transform="matrix(${ex[0]} ${ex[1]} ${ey[0]} ${ey[1]} ${O[0]} ${O[1]})">${top}<rect width="${bw}" height="${bd}" fill="${P.lin([[0, '#fff', 0.14], [1, '#fff', 0]], 0, 0, 1, 1)}"/></g>`;
      t += `<g transform="matrix(${ex[0]} ${ex[1]} 0 1 ${L[0]} ${L[1]})">${left}</g><g transform="matrix(${-ey[0]} ${-ey[1]} 0 1 ${F[0]} ${F[1]})">${right}</g>`;
      return t;
    };
    s = studio(P, b.bg);
    s += box(cp(world, 3), 1150, 250, 300, 250, 120, 'bx2', 2) + box(a, 760, 330, 600, 470, 190, 'bx1', 0);
  }
  return done(P, s);
}

/* ── Sign ──────────────────────────────────────────────────────────── */

type SignKind = 'shopfront' | 'lobby' | 'blade';
export function signKind(sector: string): SignKind {
  if (['coffee', 'tea', 'bakery', 'restaurant', 'grocery', 'drinks', 'sweets', 'flowers', 'fashion', 'jewellery', 'retail', 'beauty', 'hair', 'fragrance', 'home-goods', 'craft-goods', 'kids'].includes(sector)) return 'shopfront';
  if (['law', 'bank', 'fintech', 'insurance', 'accounting', 'consulting', 'recruitment', 'software', 'ai', 'security', 'data', 'marketing', 'design-studio', 'architecture', 'energy', 'logistics', 'manufacturing', 'general'].includes(sector)) return 'lobby';
  return 'blade';
}

function signage(world: World): Drawn {
  const P = new Painter(world, W, H, 'signage'), a = cp(world, 0), b = cp(world, 1), kind = signKind(world.brief.sector), R = P.rng;
  let s = '';
  if (kind === 'shopfront') {
    const f = a.bg, trim = dark(f, 0.28);
    s += `<rect width="${W}" height="${H}" fill="#d9d3c8"/>`;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 18; i++) s += `<rect x="${i * 96 - (j % 2) * 48}" y="${j * 34}" width="90" height="28" fill="${R.chance(0.3) ? '#cfc8bb' : '#d3ccc0'}"/>`;
    s += `<rect y="150" width="${W}" height="30" fill="${trim}"/><rect y="180" width="${W}" height="180" fill="${f}"/><rect y="180" width="${W}" height="180" fill="${P.lin([[0, '#000', 0.16], [0.3, '#000', 0], [1, '#000', 0.08]])}"/><rect y="360" width="${W}" height="16" fill="${trim}"/>`;
    const fascia = P.logo('h', { x: 300, y: 222, w: 1000, h: 96 }, a.fg, 'c', 'm');
    s += `<g transform="translate(3 4)" opacity="0.22">${P.logo('h', { x: 300, y: 222, w: 1000, h: 96 }, '#000', 'c', 'm').svg}</g>${fascia.svg}`;
    s += `<rect y="376" width="${W}" height="620" fill="${f}"/><rect y="376" width="${W}" height="620" fill="${P.lin([[0, '#000', 0.2], [0.12, '#000', 0.02], [1, '#000', 0.1]])}"/>`;
    // Window: dark glass, the sky across it. Lamps hang over somewhere you sit and eat; a shop shows its shelves.
    const eats = ['coffee', 'tea', 'bakery', 'restaurant', 'drinks'].includes(world.brief.sector);
    const wx = 120, wy = 420, ww = 860, wh = 480;
    s += `<rect x="${wx - 16}" y="${wy - 16}" width="${ww + 32}" height="${wh + 32}" fill="${trim}"/><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="${P.lin([[0, '#27313a'], [1, '#4d5b63']])}"/>`;
    let inside = '';
    if (!eats) for (let j = 0; j < 2; j++) {
      const sy = wy + 170 + j * 130, tones = [a.hi, b.bg, cp(world, 3).bg, a.lo];
      inside += `<rect x="${wx + 330}" y="${sy}" width="${ww - 370}" height="7" fill="#14181c"/>`;
      for (let x = wx + 344, i = j; x < wx + ww - 90; i++) { const bw = R.int(26, 58), bh = R.int(38, 84); inside += `<rect x="${x}" y="${sy - bh}" width="${bw}" height="${bh}" rx="${r2(bw * world.mark.round * 0.5)}" fill="${tones[i % 4]}" opacity="0.62"/>`; x += bw + R.int(8, 34); }
    }
    if (eats) for (let i = 0; i < 4; i++) { const lx = wx + 130 + i * 200; inside += `<rect x="${lx - 1.5}" y="${wy}" width="3" height="${90 + (i % 2) * 40}" fill="#14181c"/><circle cx="${lx}" cy="${wy + 100 + (i % 2) * 40}" r="60" fill="#ffd9a0" opacity="0.28" filter="url(#${P.blur(18)})"/><path d="M${lx - 30} ${wy + 112 + (i % 2) * 40}q30 -52 60 0Z" fill="${a.hi}"/>`; }
    inside += `<rect x="${wx}" y="${wy + wh - 150}" width="${ww}" height="150" fill="#1b2227" opacity="0.8"/><rect x="${wx + 60}" y="${wy + wh - 190}" width="${ww - 300}" height="40" fill="#39444b"/>`;
    inside += `<path d="M${wx + 220} ${wy}L${wx + 420} ${wy}L${wx + 150} ${wy + wh}L${wx - 50} ${wy + wh}Z M${wx + 520} ${wy}L${wx + 590} ${wy}L${wx + 320} ${wy + wh}L${wx + 250} ${wy + wh}Z" fill="#fff" opacity="0.07"/>`;
    s += `<g clip-path="url(#${P.clip(`<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}"/>`)})">${inside}${P.mark(wx + 170, wy + wh - 190, 210, b.bg, 0, 'opacity="0.92"')}${[0, 1, 2].map((i) => P.lab(P.label(i + 3), wx + ww - 40, wy + wh - 96 + i * 26, 14, b.bg, 'r')).join('')}</g>`;
    s += `<rect x="${wx + ww / 2 - 6}" y="${wy}" width="12" height="${wh}" fill="${trim}"/><rect x="${wx - 30}" y="${wy + wh + 16}" width="${ww + 60}" height="18" fill="${dark(f, 0.4)}"/>`;
    // Door.
    const dx = 1090, dw = 330;
    s += `<rect x="${dx - 16}" y="${wy - 16}" width="${dw + 32}" height="592" fill="${trim}"/><rect x="${dx}" y="${wy}" width="${dw}" height="576" fill="${dark(f, 0.12)}"/><rect x="${dx + 40}" y="${wy + 40}" width="${dw - 80}" height="330" fill="${P.lin([[0, '#27313a'], [1, '#4d5b63']])}"/><path d="M${dx + 150} ${wy + 40}h70l-110 330h-70Z" fill="#fff" opacity="0.07"/>`;
    s += P.mark(dx + dw / 2, wy + 210, 96, b.bg, 0, 'opacity="0.9"') + `<rect x="${dx + dw - 54}" y="${wy + 300}" width="12" height="120" rx="6" fill="#c9b48a"/>`;
    // Pavement and a board on it.
    s += `<rect y="996" width="${W}" height="104" fill="#b3ada2"/><rect y="996" width="${W}" height="10" fill="#8f8a80"/>`;
    for (let i = 0; i < 8; i++) s += `<rect x="${i * 220 + 40}" y="1006" width="2" height="94" fill="#a39d92"/>`;
    const aw = 190, ah = 280, plan = posterPlan(world.school, world.device.kind);
    s += `<ellipse cx="1462" cy="1052" rx="140" ry="16" fill="#000" opacity="0.18" filter="url(#${P.blur(8)})"/><path d="M1354 1052l24 -300h${aw - 20}l40 300Z" fill="${dark(f, 0.5)}"/>`;
    s += `<g transform="matrix(1 0 -0.07 1 1398 762)">${art(P, aw, ah, 'aboard', (Q) => layout(Q, plan[2] === 'frame' || plan[2] === 'vertical' ? 'stack' : plan[2], { couple: cp(world, 3), headline: Q.headline(5), bare: true }), 4)}</g>`;
  } else if (kind === 'lobby') {
    s += `<rect width="${W}" height="${H}" fill="#e3ded5"/><rect width="${W}" height="820" fill="${P.lin([[0, '#000', 0.2], [0.35, '#fff', 0.1], [1, '#000', 0.06]])}"/>`;
    for (let i = 1; i < 6; i++) s += `<rect x="${i * 267}" width="2" height="820" fill="#000" opacity="0.05"/>`;
    s += `<ellipse cx="800" cy="330" rx="640" ry="300" fill="#fff" opacity="0.5" filter="url(#${P.blur(70)})"/>`;
    const box: Rect = { x: 320, y: 200, w: 960, h: 250 };
    // Raised letters: a soft shadow below, a hard one right beneath.
    s += `<g filter="url(#${P.blur(12)})" opacity="0.16" transform="translate(6 18)">${P.logo('h', box, '#000', 'c', 'm').svg}</g><g opacity="0.22" transform="translate(1.5 4)">${P.logo('h', box, '#000', 'c', 'm').svg}</g>`;
    s += P.logo('h', box, b.fg, 'c', 'm', best('#e3ded5', b.hi, a.bg)).svg;
    s += P.lab(world.voice.tagline, 800, 520, 17, b.fg, 'c');
    s += `<rect y="820" width="${W}" height="280" fill="${P.lin([[0, '#b9b2a6'], [1, '#d2ccc1']])}"/><rect y="820" width="${W}" height="6" fill="#8c867b"/>`;
    // Desk in the brand colour.
    const dx = 400, dw = 800, dy = 640, dh = 250;
    s += `<rect x="${dx - 20}" y="${dy + dh - 10}" width="${dw + 40}" height="60" fill="#000" opacity="0.16" filter="url(#${P.blur(22)})"/>`;
    s += put(art(P, dw, dh, 'desk', (Q) => `<rect width="${dw}" height="${dh}" fill="${a.bg}"/>${device(Q, a, 2, undefined, 0.3).svg}${Q.mark(dw - 110, dh / 2 + 10, 96, a.hi)}<rect width="${dw}" height="${dh}" fill="${P.lin([[0, '#fff', 0.1], [0.5, '#fff', 0], [1, '#000', 0.2]])}"/>`), dx, dy);
    s += `<rect x="${dx - 24}" y="${dy - 22}" width="${dw + 48}" height="26" rx="3" fill="#f4f1ea"/><rect x="${dx - 24}" y="${dy + 2}" width="${dw + 48}" height="6" fill="#000" opacity="0.2"/>`;
    s += put(`<g opacity="0.14" transform="scale(1 -0.5)"><rect width="${dw}" height="${dh}" fill="${a.bg}"/></g>`, dx, dy + dh + 128);
    for (const lx of [250, 800, 1350]) s += `<rect x="${lx - 1.5}" width="3" height="110" fill="#3a3d42"/><path d="M${lx - 46} 150q46 -70 92 0Z" fill="#2b2e33"/><ellipse cx="${lx}" cy="156" rx="40" ry="8" fill="#fff3cf"/>`;
    // A plant, for scale.
    s += `<path d="M1392 890l14 150h76l14 -150Z" fill="#8f877a"/>${[-50, -22, 6, 34, 58].map((an, i) => `<ellipse cx="1444" cy="760" rx="26" ry="${120 + (i % 2) * 24}" fill="${i % 2 ? '#5d6b5c' : '#6f7d6c'}" transform="rotate(${an} 1444 890)"/>`).join('')}`;
    s += `<rect x="150" y="860" width="170" height="120" rx="${20 + 60 * world.mark.round}" fill="${cp(world, 3).bg}"/><rect x="150" y="930" width="170" height="60" rx="14" fill="${dark(cp(world, 3).bg, 0.18)}"/>`;
  } else {
    // A sign hung off the wall: the mark on both faces, its shadow on the plaster.
    s += `<rect width="${W}" height="${H}" fill="#ddd7cd"/>`;
    for (let i = 0; i < 260; i++) s += `<rect x="${r2(R.range(0, W))}" y="${r2(R.range(0, H))}" width="${r2(R.range(20, 90))}" height="2" fill="#000" opacity="${r2(R.range(0.015, 0.04))}"/>`;
    s += `<rect width="${W}" height="${H}" fill="${P.rad([[0, '#fff', 0.3], [0.5, '#fff', 0], [1, '#000', 0.22]], 0.3, 0.25, 0.95)}"/><rect y="930" width="${W}" height="170" fill="#b9b2a5"/><rect y="930" width="${W}" height="12" fill="#000" opacity="0.14"/>`;
    const roundSign = world.mark.round >= 0.3, sz = 460, cx = 620, cy = 520;
    const plate = (fill: string, ox = 0) => (roundSign ? `<ellipse cx="${cx + ox}" cy="${cy}" rx="${(sz / 2) * 0.93}" ry="${sz / 2}" fill="${fill}"/>` : `<rect x="${cx + ox - (sz / 2) * 0.93}" y="${cy - sz / 2}" width="${sz * 0.93}" height="${sz}" rx="${sz * (0.04 + world.mark.round * 0.3)}" fill="${fill}"/>`);
    s += `<g filter="url(#${P.blur(34)})" opacity="0.16" transform="translate(84 60)">${plate('#000')}<rect x="250" y="220" width="400" height="18" fill="#000"/></g>`;
    s += `<rect x="232" y="180" width="30" height="150" rx="4" fill="#2a2c30"/><rect x="250" y="230" width="520" height="24" rx="3" fill="#2a2c30"/><path d="M262 316L430 252h30L262 344Z" fill="#2a2c30"/><circle cx="770" cy="242" r="16" fill="#2a2c30"/><rect x="514" y="250" width="12" height="${cy - sz / 2 - 236}" fill="#2a2c30"/><rect x="704" y="250" width="12" height="${cy - sz / 2 - 236}" fill="#2a2c30"/>`;
    s += plate(dark(a.bg, 0.45), 20) + plate(a.bg);
    const fid = P.clip(plate('#000'));
    s += `<g clip-path="url(#${fid})">${device(P, a, 0, { x: cx - sz / 2, y: cy - sz / 2, w: sz, h: sz }, 0.3).svg}</g>`;
    s += P.mark(cx, cy - (roundSign ? 0 : 30), sz * 0.5, a.fg);
    if (!roundSign) s += bigName(P, { x: cx - sz * 0.36, y: cy + sz * 0.28, w: sz * 0.72, h: sz * 0.1 }, a.fg, 'c', 'm').svg;
    s += `<g clip-path="url(#${fid})"><rect x="${cx - sz / 2}" y="${cy - sz / 2}" width="${sz}" height="${sz}" fill="${P.lin([[0, '#fff', 0.2], [0.5, '#fff', 0], [1, '#000', 0.16]], 0, 0, 1, 1)}"/></g>`;
    // The door it points to.
    const dx = 1080, dw = 380, top = 300, arch = dw / 2 * clamp(world.mark.round * 2.2, 0, 1);
    const door = `M${dx} ${H - 170}V${top + arch}${arch > 1 ? `A${arch} ${arch} 0 0 1 ${dx + arch} ${top}H${dx + dw - arch}A${arch} ${arch} 0 0 1 ${dx + dw} ${top + arch}` : `H${dx + dw}`}V${H - 170}Z`;
    s += `<path d="${door}" fill="${dark(a.bg, 0.3)}" transform="translate(-14 -14) scale(1.0)" stroke="${dark(a.bg, 0.3)}" stroke-width="28" stroke-linejoin="round"/><path d="${door}" fill="${a.bg}"/>`;
    s += `<rect x="${dx + 60}" y="${top + Math.max(arch, 60)}" width="${dw - 120}" height="300" fill="${P.lin([[0, '#27313a'], [1, '#4d5b63']])}"/><path d="M${dx + 170} ${top + Math.max(arch, 60)}h70l-100 300h-70Z" fill="#fff" opacity="0.08"/>`;
    [0, 1, 2].forEach((i) => { s += P.lab(P.label(i), dx + dw / 2, top + Math.max(arch, 60) + 200 + i * 26, 13, b.bg, 'c'); });
    s += P.mark(dx + dw / 2, top + Math.max(arch, 60) + 96, 86, b.bg) + `<rect x="${dx + dw - 46}" y="${H - 420}" width="12" height="110" rx="6" fill="${a.hi}"/>`;
  }
  return done(P, s);
}

/* ── To wear ───────────────────────────────────────────────────────── */

function badge(world: World): Drawn {
  const P = new Painter(world, W, H, 'badge'), a = cp(world, 0), b = cp(world, 1), R = world.mark.round;
  let s = studio(P, b.bg === a.bg ? cp(world, 2).bg : b.bg);
  const tee = 'M250 0C320 62 480 62 550 0L640 26L800 190L690 320L620 262V860H180V262L110 320L0 190L160 26Z';
  let t = P.shadow(`<path d="${tee}" fill="#000"/>`, 22, 30, 24, 0.32) + `<path d="${tee}" fill="${a.bg}"/>`;
  t += `<g clip-path="url(#${P.clip(`<path d="${tee}"/>`)})">`;
  t += art(P, 800, 860, 'tee', (Q) => `${Q.mark(400, 400, 250, a.hi)}${Q.fit(Q.face.d, Q.headline(2), { x: 250, y: 560, w: 300, h: 110 }, a.fg, { align: 'c', maxLines: 3 }).svg}${Q.lab(Q.label(0), 400, 720, 11, a.fg, 'c')}`);
  t += `<rect width="800" height="860" fill="${P.lin([[0, '#000', 0.16], [0.24, '#fff', 0.06], [0.5, '#000', 0.02], [0.78, '#fff', 0.05], [1, '#000', 0.2]], 0, 0, 1, 0)}"/>`;
  t += `<path d="M180 262L250 420M620 262L550 420M180 600Q400 660 620 590" stroke="#000" stroke-opacity="0.09" stroke-width="14" fill="none" filter="url(#${P.blur(8)})"/></g>`;
  t += `<path d="M250 0C320 62 480 62 550 0L574 8C500 96 300 96 226 8Z" fill="${dark(a.bg, 0.16)}"/><path d="M186 838H614" stroke="${dark(a.bg, 0.3)}" stroke-width="2.5" stroke-dasharray="9 7"/>`;
  s += put(t, 110, 150, -3);
  // Enamel pins: metal rim, flat colour, one highlight.
  const metal = () => P.lin([[0, '#f6ecc6'], [0.45, '#b9954a'], [0.6, '#f3e3b0'], [1, '#9c7a35']], 0, 0, 1, 1);
  const pin = (c: Couple, x: number, y: number, r: number, kind: 'round' | 'square' | 'pill', rot: number, inner: string) => {
    const rx = kind === 'round' ? r : kind === 'pill' ? r * 0.42 : r * (0.12 + R * 0.6), w = kind === 'pill' ? r * 2.4 : r * 2, h = kind === 'pill' ? r * 0.84 : r * 2;
    const sh = (pad: number, fill: string) => `<rect x="${-w / 2 - pad}" y="${-h / 2 - pad}" width="${w + pad * 2}" height="${h + pad * 2}" rx="${rx + pad}" fill="${fill}"/>`;
    return put(P.shadow(sh(10, '#000'), 10, 16, 10, 0.38) + sh(10, metal()) + sh(0, c.bg) + inner + `<path d="M${-w / 2 + rx * 0.5} ${-h / 2 + 8}H${w / 2 - rx * 0.5}" stroke="#fff" stroke-opacity="0.38" stroke-width="7" stroke-linecap="round" fill="none"/>`, x, y, rot);
  };
  const c3 = cp(world, 3), c2 = cp(world, 2);
  s += pin(c3, 1200, 340, 170, 'round', -6, `<path d="${world.mark.d}" fill="${c3.fg}" fill-rule="evenodd" transform="${fitT(world.mark.d, 0, 0, 190)}"/>`);
  s += pin(c2, 1360, 660, 120, 'square', 9, `<path d="${world.mark.unit}" fill="${c2.hi}" fill-rule="evenodd" transform="${fitT(world.mark.unit, 0, 0, 140)}"/>`);
  const Q = P.sub(360, 120, 'pill');
  s += pin(a, 1150, 820, 150, 'pill', -11, `<g transform="translate(-180 -60)">${Q.fit(Q.face.l, Q.label(1), { x: 40, y: 44, w: 280, h: 32 }, a.fg, { align: 'c', maxLines: 1, valign: 'm' }).svg}</g>`);
  return done(P, s);
}

/* ── Registry ──────────────────────────────────────────────────────── */

type WorldDef = { w: number; h: number; group: 'world'; draw: (world: World) => Drawn };
const def = (draw: (world: World) => Drawn): WorldDef => ({ w: W, h: H, group: 'world', draw });
export const WORLD_SCENES: Record<'billboard' | 'cards' | 'app' | 'pack' | 'signage' | 'bag' | 'stationery' | 'badge' | 'web', WorldDef> = {
  billboard: def(billboard), cards: def(cards), app: def(app), pack: def(pack), signage: def(signage), bag: def(bag), stationery: def(stationery), badge: def(badge), web: def(web),
};

const PLANS: Array<[string[], string[]]> = [
  [['coffee', 'tea', 'bakery', 'restaurant', 'grocery', 'drinks', 'sweets', 'farm', 'flowers'], ['pack', 'signage', 'bag', 'billboard']],
  [['beauty', 'fragrance', 'fashion', 'jewellery', 'home-goods', 'craft-goods', 'retail', 'pets', 'kids'], ['bag', 'pack', 'signage', 'cards']],
  [['bank', 'fintech', 'insurance', 'accounting'], ['app', 'billboard', 'cards', 'web']],
  [['software', 'ai', 'security', 'data', 'games'], ['web', 'app', 'billboard', 'badge']],
  [['law', 'consulting', 'recruitment', 'real-estate', 'architecture', 'interiors', 'construction', 'marketing', 'design-studio'], ['stationery', 'signage', 'cards', 'web']],
  [['dental', 'clinic', 'mental-health', 'pharmacy', 'fitness', 'yoga', 'hair', 'cleaning'], ['signage', 'app', 'cards', 'badge']],
  [['museum', 'education', 'kids-education', 'publishing', 'podcast', 'film', 'photography', 'music', 'events', 'sports', 'nonprofit', 'travel', 'hotel'], ['billboard', 'signage', 'bag', 'app']],
  [['energy', 'logistics', 'automotive', 'manufacturing'], ['billboard', 'web', 'stationery', 'badge']],
];
/** The four in-the-world scenes that suit a trade, most telling first. */
export function worldPlan(world: World): string[] {
  return (PLANS.find(([sectors]) => sectors.includes(world.brief.sector)) ?? [[], ['cards', 'billboard', 'web', 'bag']])[1];
}
