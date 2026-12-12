/**
 * The graphic device: the mark's geometry let out of the logo.
 *
 * All 18 kinds read the same five facts off the mark (its drawing, its unit,
 * its angle, its corner radius, its stroke weight) so a device can never be a
 * stock pattern with a brand's colours poured in. `state` changes crop, side
 * and count; the idea stays put, which is how one device makes a series.
 *
 * Every kind answers with `clear`: the calm area a headline can sit in. The
 * loud colour is kept out of it by construction, not by hoping.
 *
 * Plain SVG strings, no booleans: a device is drawn many times per page and a
 * boolean per tile would cost more than the whole scene is allowed.
 */
import type { DeviceArt, DeviceRequest } from '../core/contracts';
import { contrast } from '../core/color';
import { rng } from '../core/rng';
import { nid, r2 } from '../core/svg';
import { fitBlock, fontFor, setArc, setLine } from '../core/typeset';
import type { DeviceKind, FaceUse } from '../core/types';
import { boundsOf, clamp, constructionOf, coverage, fitT, lerp, markSize, shape, tidy, type Rect } from './kit';

export const DEVICE_KINDS: DeviceKind[] = [
  'crop', 'window', 'portal', 'ripple', 'rays', 'stripes', 'mosaic', 'frame', 'facet', 'bars', 'lines', 'halftone', 'stickers', 'orbit', 'gradient', 'march', 'terrain', 'scatter',
];

const rad = (d: number) => (d * Math.PI) / 180;
/** A separator the face really has; a missing glyph would print as an empty box. */
export function sep(face: FaceUse, text = ''): string {
  try {
    const f = fontFor(face.family, face.weight, text), has = ['·', '-', '،'].find((ch) => f.charToGlyph(ch).index > 0);
    return has ? ` ${has} ` : '   ';
  } catch {
    return '   ';
  }
}

export type Side = 't' | 'b' | 'l' | 'r';
/** What a layout may ask for beyond the shared contract: which side stays calm, and how much of the format. */
export interface DeviceAsk extends DeviceRequest { calm?: Side; calmF?: number }
/** The kinds that honour `calm` / `calmF`. */
export const STAGED: DeviceKind[] = ['portal', 'ripple', 'terrain', 'rays', 'stripes', 'bars', 'march', 'facet', 'frame'];

export function drawDevice(req: DeviceAsk): DeviceArt {
  const ask = req;
  const { world, w: W, h: H, couple: c, state: st } = req;
  const dev = world.device, m = world.mark;
  const S = Math.min(W, H), tall = H >= W * 1.12, m0 = S * 0.07;
  const R = rng(`${world.seed}/device/${dev.kind}/${st}`);
  const quiet = (req.intensity ?? 1) < 0.5;
  const hi = quiet ? c.lo : c.hi, lo = c.lo, fg = quiet ? c.lo : c.fg, bg = c.bg;
  const flip = st % 2 === 1, alt = st % 4 >= 2;
  const defs: string[] = [];
  const round = clamp(m.round, 0, 0.5), weight = clamp(m.weight || 0.15, 0.04, 0.5);
  const count = dev.count || 5;

  /** The calm band on one side, inside the margin. `f` is the fraction of the format it takes. */
  const band = (side: 't' | 'b' | 'l' | 'r', f: number): Rect =>
    side === 't' ? { x: m0, y: m0, w: W - 2 * m0, h: H * f - m0 * 1.4 }
      : side === 'b' ? { x: m0, y: H * (1 - f) + m0 * 0.4, w: W - 2 * m0, h: H * f - m0 * 1.4 }
        : side === 'l' ? { x: m0, y: m0, w: W * f - m0 * 1.4, h: H - 2 * m0 }
          : { x: W * (1 - f) + m0 * 0.4, y: m0, w: W * f - m0 * 1.4, h: H - 2 * m0 };
  /** The calm side for this state: top or bottom on tall formats, left or right on wide ones. */
  const side: 't' | 'b' | 'l' | 'r' = tall ? (flip ? 'b' : 't') : flip ? 'r' : 'l';
  /** The quietest of the four bands, measured against what the device really covers. */
  const quietest = (covered: (x: number, y: number) => boolean, f = tall ? 0.34 : 0.42): Rect => {
    const cands: Rect[] = (tall ? ['t', 'b', 'l', 'r'] : ['l', 'r', 't', 'b']).map((s) => band(s as 't', s === 't' || s === 'b' ? (tall ? f : 0.36) : tall ? 0.46 : f));
    let bestR = cands[0], bestS = Infinity;
    cands.forEach((r, i) => {
      let k = 0;
      for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) if (covered(r.x + ((a + 0.5) / 6) * r.w, r.y + ((b + 0.5) / 6) * r.h)) k++;
      const score = k + i * 0.5;
      if (score < bestS) { bestS = score; bestR = r; }
    });
    return bestR;
  };

  const unitId = nid('u');
  let usedUnit = false;
  const U = (cx: number, cy: number, size: number, fill: string, rot = 0, extra = ''): string => {
    usedUnit = true;
    return `<use href="#${unitId}" fill="${fill}" transform="${fitT(m.unit, cx, cy, size, rot)}"${extra ? ` ${extra}` : ''}/>`;
  };
  const M = (cx: number, cy: number, size: number, fill: string, rot = 0, extra = ''): string => shape(m.d, cx, cy, size, fill, rot, extra);
  const [aw, ah] = markSize(m, 1);
  /** Long-side size that gives the mark this width / height. */
  const byW = (w: number) => w / aw, byH = (h: number) => h / ah;

  /* The stage for the kinds that carry the whole mark: a calm band on one side, the mark and
     what it sends out on the other. Written along / across the stage, so one drawing serves a
     poster (band above or below) and a cover (band left or right). */
  const cs: Side = ask.calm ?? side;
  const cf = ask.calmF ?? (cs === 't' || cs === 'b' ? (tall ? 0.36 : 0.34) : tall ? 0.46 : 0.44);
  const calm = band(cs, Math.max(cf, 0.12));
  const vert = cs === 't' || cs === 'b', fwd = cs === 't' || cs === 'l' ? 1 : -1;
  const zone: Rect = cs === 't' ? { x: 0, y: H * cf, w: W, h: H * (1 - cf) } : cs === 'b' ? { x: 0, y: 0, w: W, h: H * (1 - cf) } : cs === 'l' ? { x: W * cf, y: 0, w: W * (1 - cf), h: H } : { x: 0, y: 0, w: W * (1 - cf), h: H };
  const zs = Math.min(zone.w, zone.h);
  const v = (Math.floor(rng(`${world.seed}/stage/${dev.kind}`)() * 3) + st) % 3;
  /** A point on the stage: `a` runs from the calm side (0) to the far edge (1), `c` across. */
  const at = (a: number, c2: number): [number, number] =>
    vert ? [zone.x + zone.w * c2, zone.y + zone.h * (fwd > 0 ? a : 1 - a)] : [zone.x + zone.w * (fwd > 0 ? a : 1 - a), zone.y + zone.h * c2];
  const sizeIn = (w: number, h: number) => Math.min(byW(w), byH(h));
  /** How far the mark may send things towards the words before it reaches them. */
  const room = (cx: number, cy: number, size: number): number => {
    const mw = aw * size, mh = ah * size;
    const gap = vert ? (fwd > 0 ? cy - mh / 2 - zone.y : zone.y + zone.h - (cy + mh / 2)) : fwd > 0 ? cx - mw / 2 - zone.x : zone.x + zone.w - (cx + mw / 2);
    return Math.max(gap - S * 0.03, 0);
  };
  const markId = nid('m'), mLong = Math.max(boundsOf(m.d).w, boundsOf(m.d).h, 1e-6), uLong = Math.max(boundsOf(m.unit).w, boundsOf(m.unit).h, 1e-6);
  let usedMark = false;
  const ref = (id: string, d: string, long: number) => (cx: number, cy: number, size: number, fill: string, stroke = '', sw = 0): string =>
    `<use href="#${id}" transform="${fitT(d, cx, cy, size)}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${r2((sw * long) / size)}" stroke-linejoin="round"` : ''}/>`;
  /** The mark by reference; a stroke width is given in canvas pixels. */
  const MU = (...a: Parameters<ReturnType<typeof ref>>): string => { usedMark = true; return ref(markId, m.d, mLong)(...a); };
  const UU = (...a: Parameters<ReturnType<typeof ref>>): string => { usedUnit = true; return ref(unitId, m.unit, uLong)(...a); };
  /** The mark standing clear of whatever runs behind it. */
  const stand = (cx: number, cy: number, size: number, fill: string): string => (quiet ? '' : MU(cx, cy, size, bg, bg, S * 0.045) + MU(cx, cy, size, fill));

  let svg = '';
  let clear: Rect = band(side, tall ? 0.34 : 0.42);

  switch (dev.kind) {
    case 'crop': {
      // 180–400% of the short edge, bleeding two or three sides, never the whole mark.
      if (tall) {
        const size = byW(W * lerp(1.2, 1.7, dev.scale) * (alt ? 1.2 : 1));
        const mh = ah * size, cx = W * (0.5 + (alt ? -0.17 : 0.17));
        const cy = flip ? H * 0.6 - mh / 2 : H * 0.4 + mh / 2;
        svg = M(cx, cy, size, hi);
        clear = band(flip ? 'b' : 't', 0.4);
      } else {
        const size = byH(H * lerp(1.1, 1.45, dev.scale) * (alt ? 1.15 : 1));
        const mw = aw * size, cy = H * (0.5 + (alt ? -0.15 : 0.15));
        const cx = flip ? W * 0.5 - mw / 2 : W * 0.5 + mw / 2;
        svg = M(cx, cy, size, hi);
        clear = band(flip ? 'r' : 'l', 0.5);
      }
      break;
    }
    case 'window': {
      const size = tall ? byW(W * 1.06) : Math.min(byH(H * 0.86), byW(W * 0.56));
      const mw = aw * size, mh = ah * size;
      const cx = tall ? W * 0.5 : flip ? W * 0.3 : W * 0.7;
      const cy = tall ? (flip ? H * 0.62 - mh / 2 : H * 0.38 + mh / 2) : H * 0.5;
      const x0 = cx - mw / 2, y0 = cy - mh / 2, id = nid('c');
      defs.push(`<clipPath id="${id}"><path d="${m.d}" clip-rule="evenodd" transform="${fitT(m.d, cx, cy, size)}"/></clipPath>`);
      const a = Math.abs(dev.angle) < 5 ? 35 : dev.angle;
      let inner = `<rect x="${r2(x0)}" y="${r2(y0)}" width="${r2(mw)}" height="${r2(mh)}" fill="${hi}"/>`;
      const v = st % 3;
      if (v === 0) {
        const step = Math.max(mw, mh) / 9;
        for (let i = -9; i < 18; i++) inner += `<rect x="${r2(cx - mw - mh)}" y="${r2(y0 + i * step)}" width="${r2((mw + mh) * 2)}" height="${r2(step * 0.42)}" fill="${fg}" transform="rotate(${r2(a)} ${r2(cx)} ${r2(cy)})"/>`;
        inner += `<circle cx="${r2(x0 + mw * 0.26)}" cy="${r2(y0 + mh * 0.72)}" r="${r2(Math.min(mw, mh) * 0.3)}" fill="${bg}"/>`;
      } else if (v === 1) {
        const o = [x0 + mw * 0.12, y0 + mh * 0.95], g = Math.max(mw, mh) / 7;
        for (let i = 9; i >= 1; i--) inner += `<circle cx="${r2(o[0])}" cy="${r2(o[1])}" r="${r2(i * g)}" fill="${i % 2 ? fg : hi}"/>`;
      } else {
        const n = 6, cs = Math.max(mw, mh) / n;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) inner += U(x0 + (i + 0.5) * cs, y0 + (j + 0.5) * cs, cs * 0.78, (i + j) % 3 ? fg : bg, (i + j) * 90);
      }
      svg = `<g clip-path="url(#${id})">${inner}</g>`;
      clear = tall ? band(flip ? 'b' : 't', 0.38) : band(flip ? 'r' : 'l', 0.42);
      break;
    }
    case 'mosaic': {
      const n = clamp(count, 3, 6);
      const cols = tall ? n : Math.max(n, Math.round((W / H) * n)), rows = tall ? Math.max(n, Math.round((H / W) * n)) : n;
      const cw = W / cols, ch = H / rows, cs = Math.min(cw, ch), gap = cs * 0.035;
      const kr = tall ? Math.max(1, Math.round(rows * 0.34)) : rows, kc = tall ? cols : Math.max(1, Math.round(cols * 0.42));
      const r0 = tall && flip ? rows - kr : 0, c0 = !tall && flip ? cols - kc : 0;
      const rr = cs * round * 0.36;
      let filled = 0;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const calm = tall ? j >= r0 && j < r0 + kr : i >= c0 && i < c0 + kc;
          const t = R();
          if (calm || t > 0.76) continue;
          const x = i * cw + gap, y = j * ch + gap, w = cw - gap * 2, h = ch - gap * 2, s = Math.min(w, h);
          const px = x + (w - s) / 2, py = y + (h - s) / 2;
          filled++;
          if (t < 0.3) {
            const on = R.chance(0.5);
            svg += `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(rr)}" fill="${on ? hi : lo}"/>` + U(x + w / 2, y + h / 2, s * 0.66, on ? bg : hi, R.int(0, 3) * 90);
          } else if (t < 0.56) {
            const q = R.int(0, 3), col = R.chance(0.7) ? hi : fg;
            const d = [`M${r2(px)} ${r2(py)}h${r2(s)}A${r2(s)} ${r2(s)} 0 0 1 ${r2(px)} ${r2(py + s)}Z`, `M${r2(px + s)} ${r2(py)}v${r2(s)}A${r2(s)} ${r2(s)} 0 0 1 ${r2(px)} ${r2(py)}Z`, `M${r2(px + s)} ${r2(py + s)}h${r2(-s)}A${r2(s)} ${r2(s)} 0 0 1 ${r2(px + s)} ${r2(py)}Z`, `M${r2(px)} ${r2(py + s)}v${r2(-s)}A${r2(s)} ${r2(s)} 0 0 1 ${r2(px + s)} ${r2(py + s)}Z`][q];
            svg += `<path d="${d}" fill="${col}"/>`;
          } else svg += `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(rr)}" fill="${R.chance(0.55) ? lo : hi}"/>`;
        }
      if (!filled) svg += U(W * 0.5, H * 0.7, S * 0.5, hi);
      if (!quiet) {
        // One tile is twice the size of the rest and holds the mark itself.
        const bi = tall ? R.int(0, cols - 2) : flip ? R.int(0, Math.max(0, cols - kc - 2)) : R.int(Math.min(kc, cols - 2), cols - 2);
        const bj = tall ? (flip ? R.int(0, Math.max(0, rows - kr - 2)) : R.int(Math.min(kr, rows - 2), rows - 2)) : R.int(0, rows - 2);
        const bx = bi * cw + gap, by = bj * ch + gap, bw = cw * 2 - gap * 2, bh = ch * 2 - gap * 2, ink = contrast(bg, hi) >= contrast(fg, hi) ? bg : fg;
        svg += `<rect x="${r2(bx - gap * 2)}" y="${r2(by - gap * 2)}" width="${r2(bw + gap * 4)}" height="${r2(bh + gap * 4)}" fill="${bg}"/><rect x="${r2(bx)}" y="${r2(by)}" width="${r2(bw)}" height="${r2(bh)}" rx="${r2(rr * 2)}" fill="${hi}"/>` + MU(bx + bw / 2, by + bh / 2, sizeIn(bw * 0.66, bh * 0.66), ink);
      }
      clear = { x: c0 * cw + m0, y: r0 * ch + m0, w: kc * cw - 2 * m0, h: kr * ch - 2 * m0 };
      break;
    }
    case 'lines': {
      const size = tall ? byW(W * 0.96) : Math.min(byH(H * 0.9), byW(W * 0.5));
      const cx = tall ? W * 0.55 : flip ? W * 0.3 : W * 0.7, cy = tall ? (flip ? H * 0.36 : H * 0.64) : H * 0.52;
      const k = constructionOf(m.d), b = k.box, sd = Math.max(b.w, b.h), sw = S * 0.0032;
      const ne = 'vector-effect="non-scaling-stroke"';
      let inner = '';
      const x0 = b.cx - sd * 0.9, x1 = b.cx + sd * 0.9, y0 = b.cy - sd * 0.9, y1 = b.cy + sd * 0.9;
      let grid = '';
      for (let i = 0; i <= 18; i++) { const v = i * (sd / 10); grid += `M${r2(x0 + v)} ${r2(y0)}V${r2(y1)}M${r2(x0)} ${r2(y0 + v)}H${r2(x1)}`; }
      inner += `<path d="${grid}" fill="none" stroke="${lo}" stroke-width="${r2(sw)}" ${ne}/>`;
      inner += `<path d="${m.d}" fill="${hi}" fill-opacity="0.16" fill-rule="evenodd" stroke="${hi}" stroke-width="${r2(sw * 2.6)}" ${ne}/>`;
      for (const q of k.circles.slice(0, 5)) inner += `<circle cx="${r2(q.cx)}" cy="${r2(q.cy)}" r="${r2(q.r)}" fill="none" stroke="${fg}" stroke-width="${r2(sw)}" ${ne}/>`;
      inner += `<rect x="${r2(b.x)}" y="${r2(b.y)}" width="${r2(b.w)}" height="${r2(b.h)}" fill="none" stroke="${fg}" stroke-width="${r2(sw)}" stroke-dasharray="${r2(S * 0.008)} ${r2(S * 0.008)}" ${ne}/>`;
      inner += `<path d="M${r2(b.cx)} ${r2(y0)}V${r2(y1)}M${r2(x0)} ${r2(b.cy)}H${r2(x1)}" fill="none" stroke="${hi}" stroke-width="${r2(sw)}" ${ne}/>`;
      if (Math.abs(m.angle) > 2) {
        const a = rad(m.angle), L = sd * 0.95;
        inner += `<path d="M${r2(b.cx - L * Math.cos(a))} ${r2(b.cy - L * Math.sin(a))}L${r2(b.cx + L * Math.cos(a))} ${r2(b.cy + L * Math.sin(a))}" fill="none" stroke="${hi}" stroke-width="${r2(sw * 1.6)}" ${ne}/>`;
        const ar = sd * 0.3;
        inner += `<path d="M${r2(b.cx + ar)} ${r2(b.cy)}A${r2(ar)} ${r2(ar)} 0 0 ${m.angle > 0 ? 1 : 0} ${r2(b.cx + ar * Math.cos(a))} ${r2(b.cy + ar * Math.sin(a))}" fill="none" stroke="${fg}" stroke-width="${r2(sw * 1.6)}" ${ne}/>`;
      }
      for (const [ax, ay] of k.anchors.slice(0, 40)) inner += `<rect x="${r2(ax - 0.7)}" y="${r2(ay - 0.7)}" width="1.4" height="1.4" fill="${bg}" stroke="${fg}" stroke-width="${r2(sw)}" ${ne}/>`;
      // The grid reaches past the mark, so it is trimmed where the words begin.
      const gid = nid('c');
      if (!tall) defs.push(`<clipPath id="${gid}"><rect x="${r2(flip ? 0 : W * 0.43)}" width="${r2(W * 0.57)}" height="${r2(H)}"/></clipPath>`);
      svg = `<g${tall ? '' : ` clip-path="url(#${gid})"`}><g transform="${fitT(m.d, cx, cy, size)}">${inner}</g></g>`;
      let ticks = '';
      const ts = S * 0.02;
      for (let i = 1; i * ts < W; i++) ticks += `M${r2(i * ts)} ${r2(H)}v${r2(-(i % 5 ? S * 0.012 : S * 0.026))}`;
      for (let i = 1; i * ts < H; i++) ticks += `M${r2(flip && !tall ? 0 : W)} ${r2(i * ts)}h${r2((flip && !tall ? 1 : -1) * (i % 5 ? S * 0.012 : S * 0.026))}`;
      svg += `<path d="${ticks}" fill="none" stroke="${fg}" stroke-width="${r2(sw)}"/>`;
      clear = tall ? band(flip ? 'b' : 't', 0.3) : band(flip ? 'r' : 'l', 0.4);
      break;
    }
    case 'halftone': {
      const N = clamp(count, 26, 50), cov = coverage(m.d, N);
      const size = tall ? W * 1.22 : H * 1.3, cs = size / N;
      const cx = tall ? W * (alt ? 0.4 : 0.6) : flip ? W * 0.28 : W * 0.72, cy = tall ? (flip ? H * 0.32 : H * 0.68) : H * (alt ? 0.42 : 0.58);
      const a = rad(Math.abs(dev.angle) < 3 ? 60 : dev.angle), ca = Math.cos(a), sa = Math.sin(a);
      clear = tall ? band(flip ? 'b' : 't', 0.36) : band(flip ? 'r' : 'l', 0.44);
      const buckets: string[] = new Array(9).fill('');
      let field = '';
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const x = cx - size / 2 + (i + 0.5) * cs, y = cy - size / 2 + (j + 0.5) * cs;
          if (x < -cs || y < -cs || x > W + cs || y > H + cs) continue;
          if (x > clear.x - cs * 2 && x < clear.x + clear.w + cs * 2 && y > clear.y - cs * 2 && y < clear.y + clear.h + cs * 2) continue;
          const v = cov[j * N + i];
          if (v <= 0) { field += `M${r2(x)} ${r2(y)}h0`; continue; }
          const t = clamp(((i - N / 2) * ca + (j - N / 2) * sa) / N + 0.5, 0, 1);
          const q = clamp(Math.round((0.3 + 0.7 * t) * Math.sqrt(v) * 8), 1, 8);
          buckets[q] += `M${r2(x)} ${r2(y)}h0`;
        }
      svg = `<path d="${field}" fill="none" stroke="${lo}" stroke-width="${r2(cs * 0.2)}" stroke-linecap="round"/>`;
      buckets.forEach((d, q) => { if (d) svg += `<path d="${d}" fill="none" stroke="${hi}" stroke-width="${r2(cs * 0.98 * (q / 8))}" stroke-linecap="round"/>`; });
      clear = tall ? band(flip ? 'b' : 't', 0.36) : band(flip ? 'r' : 'l', 0.44);
      break;
    }
    case 'stickers': {
      const n = clamp(count, 3, 7);
      const slots = tall
        ? [[0.3, 0.55, 0.2], [0.72, 0.5, 0.17], [0.54, 0.74, 0.25], [0.13, 0.8, 0.15], [0.9, 0.76, 0.16], [0.3, 0.97, 0.17], [0.76, 0.98, 0.19]]
        : [[0.62, 0.3, 0.21], [0.86, 0.36, 0.17], [0.74, 0.7, 0.26], [0.53, 0.8, 0.14], [0.97, 0.8, 0.17], [0.92, 0.04, 0.15], [0.6, 1.02, 0.15]];
      const kinds = R.shuffle(['seal', 'mark', 'pill', 'burst', 'unit', 'seal', 'pill']);
      const lf = world.type.label, df = world.type.display, v = world.voice;
      const paints: Array<[string, string]> = [[hi, contrast(bg, hi) > contrast(fg, hi) ? bg : fg], [fg, bg], [bg, fg], [hi, contrast(bg, hi) > contrast(fg, hi) ? bg : fg]];
      const edge = S * 0.007;
      for (let i = 0; i < n; i++) {
        const [sx, sy, sr] = slots[i];
        const fx = tall ? sx : flip ? 1 - sx : sx, fy = tall && flip ? 1 - sy : sy;
        const x = W * (fx + R.range(-0.02, 0.02)), y = H * (fy + R.range(-0.015, 0.015)), r = S * sr;
        const [fill, ink] = paints[i % paints.length];
        const rim = fill === bg ? `stroke="${fg}" stroke-width="${r2(edge * 0.7)}"` : `stroke="${bg}" stroke-width="${r2(edge)}"`;
        const rot = clamp(dev.angle, -12, 12) * 0.5 + R.range(4, 12) * (R.chance(0.5) ? 1 : -1);
        let inner = '';
        const kind = kinds[i % kinds.length];
        if (kind === 'seal') {
          const text = `${v.tagline || world.brief.name}${sep(lf)}${v.labels[i % Math.max(1, v.labels.length)] ?? ''}${sep(lf)}`;
          const rt = r * 0.76, probe = setLine(lf, text, 100).width || 1;
          const size = Math.min(((2 * Math.PI * rt) / probe) * 100, r * 0.24);
          inner = `<circle r="${r2(r)}" fill="${fill}" ${rim}/><g fill="${ink}">${setArc(lf, text, size, 0, 0, rt)}</g>` + shape(m.d, 0, 0, r * 0.78, ink);
        } else if (kind === 'mark') {
          inner = `<circle r="${r2(r)}" fill="${fill}" ${rim}/>` + shape(m.d, 0, 0, r * 1.08, ink);
        } else if (kind === 'unit') {
          inner = `<rect x="${r2(-r * 0.86)}" y="${r2(-r * 0.86)}" width="${r2(r * 1.72)}" height="${r2(r * 1.72)}" rx="${r2(r * 0.2 + r * round * 0.7)}" fill="${fill}" ${rim}/>` + U(0, 0, r * 1.02, ink);
        } else if (kind === 'pill') {
          const pw = r * 2.5, ph = r * 0.86, text = v.labels[(i + st) % Math.max(1, v.labels.length)] ?? world.brief.name;
          const b = fitBlock(lf, text, { x: -pw * 0.38, y: -ph * 0.2, w: pw * 0.76, h: ph * 0.4, align: 'center', maxLines: 1 });
          inner = `<rect x="${r2(-pw / 2)}" y="${r2(-ph / 2)}" width="${r2(pw)}" height="${r2(ph)}" rx="${r2((ph / 2) * clamp(round * 2 + 0.25, 0.2, 1))}" fill="${fill}" ${rim}/><path d="${b.d}" fill="${ink}" transform="translate(0 ${r2((ph * 0.4 - b.height) / 2)})"/>`;
        } else {
          const pts = 18, d = Array.from({ length: pts * 2 }, (_, q) => { const rr = q % 2 ? r * 0.86 : r, an = (Math.PI * q) / pts; return `${q ? 'L' : 'M'}${r2(rr * Math.cos(an))} ${r2(rr * Math.sin(an))}`; }).join('');
          const text = v.calls[i % Math.max(1, v.calls.length)] ?? world.brief.name, bw = r * 1.16, bh = r * 0.8;
          const b = fitBlock(df, text, { x: -bw / 2, y: -bh / 2, w: bw, h: bh, align: 'center', maxLines: 3 });
          inner = `<path d="${d}Z" fill="${fill}" ${rim} stroke-linejoin="round"/><path d="${b.d}" fill="${ink}" transform="translate(0 ${r2((bh - b.height) / 2)})"/>`;
        }
        svg += `<g transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(rot)})">${inner}</g>`;
      }
      clear = tall ? band(flip ? 'b' : 't', 0.36) : band(flip ? 'r' : 'l', 0.42);
      break;
    }
    case 'orbit': {
      const cx = tall ? W * (alt ? 0.36 : 0.64) : flip ? W * 0.24 : W * 0.76, cy = tall ? (flip ? H * 0.2 : H * 0.8) : H * 0.66;
      const df = world.type.display, v = world.voice;
      const texts = [v.tagline || world.brief.name, v.headlines[st % Math.max(1, v.headlines.length)] ?? world.brief.name, world.brief.name].map((t) => tidy(df, t));
      const n = clamp(count, 2, 3), radii = [0.31, 0.47, 0.63];
      for (let i = 0; i < n; i++) {
        const r = S * radii[i], unit = `${texts[i]}${sep(df, texts[i])}`, target = S * 0.082 * (1 - i * 0.12);
        const w = setLine(df, unit, target).width || 1, reps = Math.max(1, Math.round((2 * Math.PI * r) / w));
        const size = (target * 2 * Math.PI * r) / (reps * w);
        // One copy of the phrase is drawn; the rest of the ring reuses it, which keeps a ring of words small.
        const gid = nid('o'), start = -90 + i * 41 + st * 23;
        defs.push(`<g id="${gid}">${setArc(df, unit, size, cx, cy, r, 0)}</g>`);
        let ring = '';
        for (let q = 0; q < reps; q++) ring += `<use href="#${gid}" transform="rotate(${r2(start + (360 / reps) * q)} ${r2(cx)} ${r2(cy)})"/>`;
        svg += `<g fill="${i === 0 ? fg : i === 1 ? hi : lo}">${ring}</g>`;
      }
      svg += M(cx, cy, S * 0.34, hi, 0);
      clear = tall ? band(flip ? 'b' : 't', 0.3) : band(flip ? 'r' : 'l', 0.4);
      break;
    }
    case 'gradient': {
      // The glow has the mark's own outline, and sits off-centre: never a blob in the middle.
      const size = tall ? byW(W * 1.5) : byH(H * 1.6);
      const cx = tall ? W * (alt ? 0.34 : 0.66) : flip ? W * 0.26 : W * 0.74, cy = tall ? (flip ? H * 0.26 : H * 0.74) : H * 0.62;
      const fid = nid('f'), gid = nid('g'), hid = nid('g');
      const a = rad(Math.abs(dev.angle) < 3 ? -70 : dev.angle), ux = Math.cos(a) / 2, uy = Math.sin(a) / 2;
      defs.push(`<filter id="${fid}" filterUnits="userSpaceOnUse" x="${r2(-W * 0.2)}" y="${r2(-H * 0.2)}" width="${r2(W * 1.4)}" height="${r2(H * 1.4)}"><feGaussianBlur stdDeviation="${r2(S * 0.075)}"/></filter>`);
      defs.push(`<linearGradient id="${gid}" x1="${r2(0.5 - ux)}" y1="${r2(0.5 - uy)}" x2="${r2(0.5 + ux)}" y2="${r2(0.5 + uy)}"><stop offset="0" stop-color="${hi}"/><stop offset="0.62" stop-color="${lo}"/><stop offset="1" stop-color="${bg}"/></linearGradient>`);
      defs.push(`<linearGradient id="${hid}" x1="0" y1="${flip && tall ? 1 : 0}" x2="0" y2="${flip && tall ? 0 : 1}"><stop offset="0" stop-color="${bg}" stop-opacity="0"/><stop offset="1" stop-color="${hi}" stop-opacity="0.5"/></linearGradient>`);
      svg = `<rect width="${r2(W)}" height="${r2(H)}" fill="url(#${hid})"/>`;
      svg += `<g filter="url(#${fid})" opacity="0.9">${M(cx - S * 0.05, cy - S * 0.07, size * 1.04, hi)}</g>`;
      svg += M(cx, cy, size, `url(#${gid})`);
      clear = tall ? band(flip ? 'b' : 't', 0.34) : band(flip ? 'r' : 'l', 0.4);
      break;
    }
    /* ── Kinds that carry the whole mark. Each has three compositions; the world's seed picks
          where the series starts and `state` walks on from there. ── */
    case 'portal': {
      // A clean doorway in the brand's own corner radius, with the mark standing in it.
      const ink = contrast(bg, hi) >= contrast(fg, hi) ? bg : fg, rr = clamp(round * 2 + 0.12, 0.12, 1);
      const base = zone.y + zone.h >= H - 1 ? H : zone.y + zone.h - S * 0.05;
      const door = (cx: number, w: number, h: number, fill: string) => {
        const x = cx - w / 2, y = base - h, r = (w / 2) * rr;
        return `<path d="M${r2(x)} ${r2(base)}V${r2(y + r)}a${r2(r)} ${r2(r)} 0 0 1 ${r2(r)} ${r2(-r)}H${r2(x + w - r)}a${r2(r)} ${r2(r)} 0 0 1 ${r2(r)} ${r2(r)}V${r2(base)}Z" fill="${fill}"/>`;
      };
      const cx = at(0.54, 0.5)[0], top = Math.max(zone.y, 0) + S * 0.06;
      if (v === 0) {
        const dw = zs * 0.54, dh = Math.min(base - top, dw * 1.5);
        svg = door(cx + fwd * (vert ? 0 : dw * 0.16), dw * 1.24, Math.min(base - top * 0.4, dh * 1.14), lo) + door(cx, dw, dh, hi);
        if (!quiet) svg += MU(cx, base - dh * 0.54, sizeIn(dw * 0.62, dh * 0.5), ink);
      } else if (v === 1) {
        const r = zs * 0.37, [px, py] = at(0.56, 0.5), o = r * 0.42;
        const plate = (x: number, y: number, fill: string) => `<rect x="${r2(x - r)}" y="${r2(y - r)}" width="${r2(r * 2)}" height="${r2(r * 2)}" rx="${r2(r * rr)}" fill="${fill}"/>`;
        svg = plate(px + (vert ? 0 : fwd * o), py + (vert ? fwd * o : 0), lo) + plate(px, py, hi);
        if (!quiet) svg += MU(px, py, sizeIn(r * 1.14, r * 1.14), ink);
      } else {
        const w0 = Math.min(zs * 0.9, zone.w * 0.92), h0 = base - top * 0.5;
        svg = door(cx, w0, h0, lo) + door(cx, w0 * 0.76, h0 * 0.84, hi) + door(cx, w0 * 0.52, h0 * 0.68, bg);
        if (!quiet) svg += MU(cx, base - h0 * 0.36, sizeIn(w0 * 0.34, h0 * 0.36), fg);
      }
      clear = calm;
      break;
    }
    case 'ripple': {
      // The mark's own outline, sent outwards: every ring is its silhouette, a step further away.
      const big = v === 2, [cx, cy] = v === 1 ? at(0.64, 0.62) : at(0.56, 0.5);
      const size = sizeIn(zs * (big ? 0.5 : 0.34), zs * (big ? 0.5 : 0.34));
      const reach = Math.min(room(cx, cy, size), zs * (big ? 0.2 : 0.5)), n = big ? 2 : clamp(Math.round(count * 0.7), 3, 5), g = reach / (n * 2);
      for (let j = n * 2; j >= 1; j--) svg += MU(cx, cy, size, 'none', j % 2 ? bg : j > n * 2 - 2 && n > 2 ? lo : hi, j * g * 2);
      if (!quiet) svg += MU(cx, cy, size, fg);
      clear = calm;
      break;
    }
    case 'terrain': {
      // A map of the mark: contour lines drawn at even steps from its edge, merging around smaller hills.
      const [cx, cy] = v === 1 ? at(0.6, 0.42) : v === 2 ? at(0.56, 0.56) : at(0.56, 0.5);
      const size = sizeIn(zs * 0.32, zs * 0.32), levels = v === 2 ? 9 : 7;
      const hills: Array<[number, number, number]> = (v === 0 ? [[0.93, 0.16]] : v === 1 ? [[0.96, 0.86], [0.84, 0.08]] : []).map(([a, c2]) => [...at(a, c2), size * 0.42] as [number, number, number]);
      const reach = Math.min(room(cx, cy, size), zs * 0.56), t = Math.max(S * 0.0042, 1.1);
      for (let j = levels; j >= 1; j--) {
        const o = reach * (j / levels) ** 1.25, tt = j % 3 === 0 ? t * 2 : t;
        svg += MU(cx, cy, size, 'none', hi, o * 2 + tt) + hills.map(([x, y, s]) => UU(x, y, s, 'none', hi, o * 2 + tt)).join('');
        svg += MU(cx, cy, size, bg, bg, Math.max(o * 2 - tt, 0)) + hills.map(([x, y, s]) => UU(x, y, s, bg, bg, Math.max(o * 2 - tt, 0))).join('');
      }
      svg += hills.map(([x, y, s]) => UU(x, y, s, quiet ? lo : hi)).join('') + (quiet ? '' : MU(cx, cy, size, fg));
      clear = calm;
      break;
    }
    case 'rays': {
      // The mark is the sun: rays leave from behind it and stop short of the words.
      const [cx, cy] = v === 1 ? at(0.7, 0.66) : at(0.56, 0.5);
      const size = sizeIn(zs * 0.32, zs * 0.32), mw = aw * size, mh = ah * size;
      const rMax = room(cx, cy, size) + (vert ? mh : mw) / 2, r0 = Math.hypot(mw, mh) * 0.56 + S * 0.012;
      const n = clamp(count * 2, 8, 16), half = (Math.PI / n) * (v === 2 ? 0.62 : 0.5);
      let dd = '', d2 = '';
      for (let i = 0; i < n; i++) {
        const a = rad(dev.angle) + (i / n) * Math.PI * 2, r1 = v === 2 && i % 2 ? lerp(r0, rMax, 0.62) : rMax;
        const pt = (r: number, t: number) => `${r2(cx + Math.cos(t) * r)} ${r2(cy + Math.sin(t) * r)}`;
        const seg = `M${pt(r0, a - half)}L${pt(r1, a - half)}A${r2(r1)} ${r2(r1)} 0 0 1 ${pt(r1, a + half)}L${pt(r0, a + half)}A${r2(r0)} ${r2(r0)} 0 0 0 ${pt(r0, a - half)}Z`;
        if (v === 2 && i % 2) d2 += seg; else dd += seg;
      }
      svg = (d2 ? `<path d="${d2}" fill="${lo}"/>` : '') + `<path d="${dd}" fill="${hi}"/>` + (quiet ? '' : MU(cx, cy, size, fg));
      clear = calm;
      break;
    }
    case 'stripes': {
      const n = clamp(count, 3, 6), rxf = clamp(round * 2, 0, 1) * 0.5;
      const far = vert ? (fwd > 0 ? H : 0) : fwd > 0 ? W : 0;
      /** A rectangle given along the stage (a0–a1) and across it (c0–c1). */
      const bar = (a0: number, a1: number, c0: number, c1: number, fill: string) => {
        const x = vert ? c0 : Math.min(a0, a1), y = vert ? Math.min(a0, a1) : c0, w = vert ? c1 - c0 : Math.abs(a1 - a0), h = vert ? Math.abs(a1 - a0) : c1 - c0;
        return `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(Math.min(w, h) * rxf)}" fill="${fill}"/>`;
      };
      if (v === 0) {
        // The mark's own height, drawn out to the edge it is heading for.
        const size = sizeIn(zs * 0.42, zs * 0.42), [cx, cy] = at(0.3, 0.5), mw = aw * size, mh = ah * size;
        const c0 = vert ? cx - mw / 2 : cy - mh / 2, span = vert ? mw : mh, ws = Array.from({ length: n }, () => R.range(0.5, 1.5)), tot = ws.reduce((p, q) => p + q, 0) + (n - 1) * 0.5;
        let c = c0;
        ws.forEach((wgt, i) => {
          const th = (wgt / tot) * span;
          svg += bar(vert ? cy : cx, far + fwd * th, c, c + th, i === n - 2 && n > 3 ? lo : hi);
          c += th + (0.5 / tot) * span;
        });
        svg += stand(cx, cy, size, fg);
      } else if (v === 1) {
        // A striped field on the brand's angle; the mark sits in a plate cut out of it.
        const id = nid('c'), pad = S * 0.035, a = (Math.abs(dev.angle) < 12 ? 38 : clamp(Math.abs(dev.angle), 24, 62)) * (R.chance(0.5) ? 1 : -1);
        const zr: Rect = vert ? { x: 0, y: fwd > 0 ? zone.y + pad : zone.y, w: W, h: zone.h - pad } : { x: fwd > 0 ? zone.x + pad : zone.x, y: 0, w: zone.w - pad, h: H };
        defs.push(`<clipPath id="${id}"><rect x="${r2(zr.x)}" y="${r2(zr.y)}" width="${r2(zr.w)}" height="${r2(zr.h)}"/></clipPath>`);
        const zx = zr.x + zr.w / 2, zy = zr.y + zr.h / 2, D = Math.hypot(zr.w, zr.h), p = zs / (n * 1.6);
        let rows = '';
        for (let k = -Math.ceil(D / p / 2); k <= Math.ceil(D / p / 2); k++) rows += `<rect x="${r2(zx - D)}" y="${r2(zy + k * p)}" width="${r2(D * 2)}" height="${r2(p * 0.56)}" fill="${(k + 99) % 3 === 2 ? lo : hi}"/>`;
        svg = `<g clip-path="url(#${id})"><g transform="rotate(${r2(a)} ${r2(zx)} ${r2(zy)})">${rows}</g></g>`;
        const pr = zs * 0.27, size = sizeIn(pr * 1.16, pr * 1.16);
        svg += `<rect x="${r2(zx - pr)}" y="${r2(zy - pr)}" width="${r2(pr * 2)}" height="${r2(pr * 2)}" rx="${r2(pr * clamp(round * 2 + 0.08, 0.08, 1))}" fill="${bg}"/>` + (quiet ? '' : MU(zx, zy, size, fg));
      } else {
        // Steps: the mark stands at the top of a flight of lines that lengthen as they fall.
        const size = sizeIn(zs * 0.4, zone.h * 0.4), mh = ah * size;
        const [cx] = at(0.6, 0.5), cy = zone.y + Math.max(zone.y > 0 ? S * 0.04 : S * 0.1, S * 0.06) + mh / 2;
        const y0 = cy + mh / 2 + S * 0.05, y1 = zone.y + zone.h >= H - 1 ? H + 1 : zone.y + zone.h - S * 0.04, pitch = (y1 - y0) / n, th = pitch * 0.62;
        const edge = vert ? (alt ? 0 : W) : far, dir = edge > 0 ? -1 : 1, maxL = vert ? W * 0.9 : zone.w - S * 0.05;
        for (let i = 0; i < n; i++) {
          const L = maxL * lerp(0.42, 1, n > 1 ? i / (n - 1) : 1), x0 = edge + dir * L;
          svg += `<rect x="${r2(Math.min(x0, edge) - (dir > 0 ? th : 0))}" y="${r2(y0 + i * pitch)}" width="${r2(L + th)}" height="${r2(th)}" rx="${r2(th * rxf)}" fill="${i === 1 && n > 3 ? lo : hi}"/>`;
        }
        svg += quiet ? '' : MU(cx, cy, size, fg);
      }
      clear = calm;
      break;
    }
    case 'bars': {
      // The mark is drawn IN bars; the same bars run on past it, quieter, towards the far edge.
      const size = sizeIn(zs * 0.6, zs * 0.62), [cx, cy] = at(0.5, 0.5), mw = aw * size, mh = ah * size;
      const th = v === 0 ? 0 : v === 1 ? 90 : vert ? 35 : -35, dirn = v === 1 ? (vert ? fwd : 1) : v === 0 ? (vert ? (alt ? -1 : 1) : fwd) : fwd;
      const span = v === 0 ? mh : v === 1 ? mw : Math.hypot(mw, mh), rows = clamp(count + 4, 7, 11), pitch = span / rows, t = pitch * 0.7, D = W + H;
      const id = nid('c'), zid = nid('c'), pad = S * 0.035;
      const zr: Rect = vert ? { x: 0, y: fwd > 0 ? zone.y + pad : zone.y, w: W, h: zone.h - pad } : { x: fwd > 0 ? zone.x + pad : zone.x, y: 0, w: zone.w - pad, h: H };
      usedMark = true;
      defs.push(`<clipPath id="${id}"><use href="#${markId}" transform="${fitT(m.d, cx, cy, size)}"/></clipPath><clipPath id="${zid}"><rect x="${r2(zr.x)}" y="${r2(zr.y)}" width="${r2(zr.w)}" height="${r2(zr.h)}"/></clipPath>`);
      let inMark = '', beyond = '';
      for (let k = 0; k < rows; k++) {
        const y = cy - span / 2 + k * pitch + (pitch - t) / 2;
        inMark += `<rect x="${r2(cx - D)}" y="${r2(y)}" width="${r2(D * 2)}" height="${r2(t)}"/>`;
        beyond += `<rect x="${r2(dirn > 0 ? cx : cx - D)}" y="${r2(y)}" width="${r2(D)}" height="${r2(t)}" rx="${r2(t * clamp(round * 2, 0, 1) * 0.5)}"/>`;
      }
      const turn = `transform="rotate(${th} ${r2(cx)} ${r2(cy)})"`;
      svg = `<g clip-path="url(#${zid})"><g ${turn} fill="${lo}">${beyond}</g></g><g clip-path="url(#${id})"><g ${turn} fill="${quiet ? lo : hi}">${inMark}</g></g>`;
      clear = calm;
      break;
    }
    case 'march': {
      // A row of the mark's smallest piece, stepping; the last step is the mark itself.
      const step = Math.abs(dev.angle) < 8 ? 90 : dev.angle, top = hi === fg ? fg : hi;
      const last = (x: number, y: number, s: number) => (quiet ? U(x, y, s * 0.6, lo) : MU(x, y, s, top));
      if (v === 0) {
        // A grid of steps; the mark takes a block of four.
        const pad = S * 0.07, gw = zone.w - pad * 2, gh = zone.h - pad * 2, rows = gw / gh > 1.5 ? 2 : 3, cell = Math.min(gh / rows, gw / 3), cols = clamp(Math.floor(gw / cell), 3, rows * 2 + 1);
        const x0 = vert ? zone.x + (zone.w - cols * cell) / 2 : fwd > 0 ? zone.x + zone.w - pad - cols * cell : zone.x + pad, y0 = zone.y + (zone.h - rows * cell) / 2;
        const bi = fwd > 0 || vert ? cols - 2 : 0, bj = rows > 2 ? R.int(0, 1) : 0;
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < cols; i++) {
            if (i >= bi && i < bi + 2 && j >= bj && j < bj + 2) continue;
            svg += U(x0 + (i + 0.5) * cell, y0 + (j + 0.5) * cell, cell * 0.66, (i + j) % 4 === 3 ? lo : fg, (i + j * cols) * step);
          }
        svg += last(x0 + (bi + 1) * cell, y0 + (bj + 1) * cell, sizeIn(cell * 1.62, cell * 1.62));
      } else {
        // One row: three steps, each larger, and then the mark.
        const stair = v === 1, ms = Math.min((zone.w * 0.92) / 2.72, zone.h * 0.66), sizes = [ms * 0.3, ms * 0.42, ms * 0.58, ms], gap = ms * 0.14;
        const total = sizes.reduce((p, q) => p + q, 0) + gap * 3, k = Math.min(1, (zone.w * 0.9) / total), dirn = vert ? 1 : fwd;
        const cy0 = zone.y + zone.h / 2, base = cy0 + (ms * k) / 2;
        let x = vert ? zone.x + (zone.w - total * k) / 2 : fwd > 0 ? zone.x + zone.w - S * 0.05 - total * k : zone.x + zone.w * 0 + S * 0.05 + total * k;
        sizes.forEach((sz, i) => {
          const s2 = sz * k, cx = x + (dirn * s2) / 2, cy = stair ? base - s2 / 2 : cy0;
          svg += i < 3 ? U(cx, cy, s2 * 0.9, i === 1 ? lo : fg, i * step) : last(cx, cy, sizeIn(s2, s2));
          x += dirn * (s2 + gap * k);
        });
      }
      clear = calm;
      break;
    }
    case 'facet': {
      // A cut stone turned to the brand's angle, with the mark set in its table.
      const size = sizeIn(zs * 0.32, zs * 0.32), [cx, cy] = at(0.56, 0.5), mw = aw * size, mh = ah * size;
      const rMax = room(cx, cy, size) + (vert ? mh : mw) / 2, a0 = Math.abs(dev.angle) < 8 ? 22 : dev.angle, k = v === 1 ? 6 : 4;
      const ngon = (r: number, rot: number, sides: number) => Array.from({ length: sides }, (_, i) => { const t = rad(rot) + (i / sides) * Math.PI * 2; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r] as [number, number]; });
      const poly = (pts: Array<[number, number]>, fill: string) => `<path d="M${pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}Z" fill="${fill}"/>`;
      if (v === 2) svg = poly(ngon(rMax, a0 + 45, 4), lo) + poly(ngon(rMax, a0, 4), hi);
      else {
        const pts = ngon(rMax, a0, k);
        pts.forEach((p, i) => { const tone = k === 6 ? [hi, lo, bg][i % 3] : i % 2 ? lo : hi; if (tone !== bg) svg += poly([[cx, cy], p, pts[(i + 1) % k]], tone); });
      }
      const pr = Math.hypot(mw, mh) * 0.5 * (k === 6 ? 1.2 : 1.42);
      svg += poly(ngon(Math.min(pr, rMax * 0.7), a0 + (v === 2 ? 22.5 : 180 / k), v === 2 ? 8 : k), bg) + (quiet ? '' : MU(cx, cy, size, fg));
      clear = calm;
      break;
    }
    case 'frame': {
      // A border that the mark is too big to stay behind.
      const t = S * clamp(weight * 0.3, 0.026, 0.048), rr = S * round * 0.16, ink = contrast(bg, hi) >= contrast(fg, hi) ? bg : fg;
      svg = `<path fill-rule="evenodd" fill="${hi}" d="M0 0H${r2(W)}V${r2(H)}H0ZM${r2(t + rr)} ${r2(t)}H${r2(W - t - rr)}a${r2(rr)} ${r2(rr)} 0 0 1 ${r2(rr)} ${r2(rr)}V${r2(H - t - rr)}a${r2(rr)} ${r2(rr)} 0 0 1 ${r2(-rr)} ${r2(rr)}H${r2(t + rr)}a${r2(rr)} ${r2(rr)} 0 0 1 ${r2(-rr)} ${r2(-rr)}V${r2(t + rr)}a${r2(rr)} ${r2(rr)} 0 0 1 ${r2(rr)} ${r2(-rr)}Z"/>`;
      if (v === 0) {
        const p = Math.min(S * 0.8, zs * 0.9), px = vert ? (alt ? t - 1 : W - t - p + 1) : fwd > 0 ? W - t - p + 1 : t - 1, py = vert && fwd < 0 ? t - 1 : H - t - p + 1;
        svg += `<rect x="${r2(px)}" y="${r2(py)}" width="${r2(p)}" height="${r2(p)}" rx="${r2(rr)}" fill="${quiet ? lo : hi}"/>` + (quiet ? '' : MU(px + p / 2, py + p / 2, sizeIn(p * 0.6, p * 0.6), ink));
      } else if (v === 1) {
        const r = zs * 0.31, [px, py] = at(0.56, 0.5);
        svg += `<rect x="${r2(px - r)}" y="${r2(py - r)}" width="${r2(r * 2)}" height="${r2(r * 2)}" rx="${r2(r * clamp(round * 2 + 0.1, 0.1, 1))}" fill="${quiet ? lo : hi}"/>` + (quiet ? '' : MU(px, py, sizeIn(r * 1.16, r * 1.16), ink));
      } else {
        const [px, py] = at(0.56, 0.5), i2 = t * 2.1, sw = Math.max(t * 0.14, 1);
        svg += `<rect x="${r2(i2)}" y="${r2(i2)}" width="${r2(W - i2 * 2)}" height="${r2(H - i2 * 2)}" rx="${r2(Math.max(rr - t, 0))}" fill="none" stroke="${hi}" stroke-width="${r2(sw)}"/>` + (quiet ? '' : MU(px, py, sizeIn(zs * 0.58, zs * 0.6), hi));
      }
      const i0 = t * (v === 2 ? 2.1 : 1) + m0 * 0.55;
      const x0 = Math.max(calm.x, i0), y0 = Math.max(calm.y, i0);
      clear = { x: x0, y: y0, w: Math.min(calm.x + calm.w, W - i0) - x0, h: Math.min(calm.y + calm.h, H - i0) - y0 };
      break;
    }
    default: {
      // scatter
      const ax = tall ? (alt ? 0 : W) : flip ? 0 : W, ay = tall ? (flip ? 0 : H) : alt ? 0 : H;
      const cs = S / clamp(count, 5, 9), cols = Math.ceil(W / cs), rows = Math.ceil(H / cs), far = Math.hypot(W, H) * (tall ? 0.74 : 0.6);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = (i + 0.5 + R.range(-0.28, 0.28)) * cs, y = (j + 0.5 + R.range(-0.28, 0.28)) * cs;
          const d = Math.hypot(x - ax, y - ay) / far, t = R(), rot = dev.angle + R.int(0, 3) * 90 + R.range(-14, 14);
          if (R() > 1.08 - d * 1.15) continue;
          svg += U(x, y, cs * lerp(1.5, 0.3, clamp(d, 0, 1)), t < 0.12 ? fg : t < 0.3 ? lo : hi, rot);
        }
      {
        // The pieces are the mark's; the mark itself stands among them, whole.
        const [sx, sy] = tall ? [W * (alt ? 0.36 : 0.64), flip ? H * 0.3 : H * 0.68] : [flip ? W * 0.3 : W * 0.7, H * (alt ? 0.6 : 0.42)];
        svg += stand(sx, sy, sizeIn(S * 0.4, S * 0.4), fg);
      }
      clear = tall ? band(flip ? 'b' : 't', 0.3) : band(flip ? 'r' : 'l', 0.36);
    }
  }
  if (usedUnit) defs.push(`<path id="${unitId}" d="${m.unit}" fill-rule="evenodd"/>`);
  if (usedMark) defs.push(`<path id="${markId}" d="${m.d}" fill-rule="evenodd" clip-rule="evenodd"/>`);
  return { svg, defs: defs.join(''), clear };
}
