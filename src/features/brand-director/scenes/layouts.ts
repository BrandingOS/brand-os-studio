/**
 * Layout archetypes: the handful of ways this department composes a brand
 * onto a rectangle.
 *
 * They are separate from the scenes because the same composition is needed at
 * many sizes: a poster is an archetype at 2:3, a billboard the same thing at
 * 3:1, a social tile at 1:1, a tote print at whatever the bag allows. Each one
 * paints its own ground and clips to its rectangle, so a scene can drop the
 * result onto an object and transform it.
 *
 * What stays fixed across archetypes is the system (margin, type roles, tiny
 * print from the brand's own labels). What moves is the ground, the device
 * state and where the logo sits: that is the difference between a series and
 * a template.
 */
import { drawDevice } from './device';
import { hasArabic, setArc } from '../core/typeset';
import { r2 } from '../core/svg';
import type { Side } from './device';
import type { Couple, DeviceKind } from '../core/types';
import { best, boundsOf, clamp, markSize, type Painter, type Rect } from './kit';

export type Archetype = 'device' | 'field' | 'split' | 'stack' | 'giant' | 'frame' | 'list' | 'arc' | 'vertical' | 'zones';

export interface ArtOptions {
  couple: Couple;
  state?: number;
  headline?: string;
  /** Leave out the tiny print (for artwork that will be shown very small). */
  bare?: boolean;
  /** Corner radius of the clipping rectangle. */
  rx?: number;
}

const TEXT_DEVICES: DeviceKind[] = ['stickers', 'orbit'];

/** The device on this painter's canvas (or a region of it). `clear` comes back in the painter's left-to-right terms. */
export function device(P: Painter, couple: Couple, state: number, region?: Rect, intensity = 1, ask: { calm?: Side; calmF?: number } = {}): { svg: string; clear: Rect } {
  const r = region ?? { x: 0, y: 0, w: P.W, h: P.H };
  const art = drawDevice({ world: P.world, w: r.w, h: r.h, couple, state, intensity, ...ask });
  if (art.defs) P.defs.push(art.defs);
  const c = art.clear ?? { x: r.w * 0.06, y: r.h * 0.06, w: r.w * 0.88, h: r.h * 0.3 };
  // Abstract devices are mirrored for right-to-left worlds; ones that carry words are not, so their calm area is.
  const mirrorArt = P.rtl && !TEXT_DEVICES.includes(P.world.device.kind);
  const lx = P.rtl && !mirrorArt ? r.w - c.x - c.w : c.x;
  const rx = P.rtl ? P.W - r.x - r.w : r.x;
  // The calm area is not a hope: whatever the device draws is cut away there (and at the region's edge),
  // so words placed in it can never have ink under them. A soft wash is the one thing allowed to pass.
  const soft = P.world.device.kind === 'gradient' || intensity < 0.5;
  const pad = Math.min(r.w, r.h) * 0.012, hx = (P.rtl && mirrorArt ? r.w - c.x - c.w : c.x) - pad, hy = c.y - pad, hw = c.w + pad * 2, hh = c.h + pad * 2;
  const cut = P.clip(`<path clip-rule="evenodd" d="M0 0H${r2(r.w)}V${r2(r.h)}H0Z${soft ? '' : `M${r2(hx)} ${r2(hy)}H${r2(hx + hw)}V${r2(hy + hh)}H${r2(hx)}Z`}"/>`);
  const svg = `<g transform="translate(${r2(rx)} ${r2(r.y)})"><g clip-path="url(#${cut})">${mirrorArt ? `<g transform="translate(${r2(r.w)} 0) scale(-1 1)">${art.svg}</g>` : art.svg}</g></g>`;
  return { svg, clear: { x: r.x + lx, y: r.y + c.y, w: c.w, h: c.h } };
}

/** True when the wordmark is too long to be used as one giant line. */
export const longName = (P: Painter): boolean => { const b = boundsOf(P.world.wordmark.d); return b.w / b.h > 6.2; };

/** The name as big as a box allows: the wordmark when it is short, the name broken over lines when it is long. */
export function bigName(P: Painter, box: Rect, fill: string, a: 'l' | 'c' | 'r' = 'l', valign: 't' | 'm' | 'b' = 't') {
  const wide = box.w / box.h;
  if (!longName(P) || wide > 5) return P.logo('word', box, fill, a, valign);
  return P.fit(P.face.d, P.world.brief.name, box, fill, { align: a, valign, maxLines: 3 });
}

export function layout(P: Painter, kind: Archetype, o: ArtOptions): string {
  const { W, H } = P, c = o.couple, S = Math.min(W, H), m = S * 0.065, tall = H >= W * 1.12, wide = W >= H * 1.6;
  const st = o.state ?? 0, ls = Math.max(S * 0.0165, 7), F = P.face;
  const head = o.headline ?? P.headline(st);
  const tiny = (i: number, x: number, y: number, a: 'l' | 'c' | 'r' = 'l', fill = c.fg) => (o.bare ? '' : P.lab(P.label(i + st), x, y, ls, fill, a));
  let s = `<rect width="${r2(W)}" height="${r2(H)}" fill="${c.bg}"/>`;

  switch (kind) {
    case 'device': {
      // The device makes its statement; one line sits in the calm it leaves.
      const d = device(P, c, st);
      const k = d.clear;
      s += d.svg;
      const top = k.y < H * 0.2, logoH = clamp(S * 0.05, 14, k.h * 0.16), row = o.bare ? 0 : ls * 2.4;
      const hb: Rect = { x: k.x, y: k.y + row, w: k.w * (wide ? 1 : 0.94), h: k.h - row - logoH - S * 0.05 };
      const f = P.fit(F.d, head, hb, c.fg, { valign: tall ? (top ? 't' : 'b') : 'm', maxLines: 5, maxSize: S * 0.26 });
      // A hamza rises above the headline, exactly where this label would sit.
      s += (P.rtl ? '' : tiny(0, k.x, k.y + ls, 'l')) + tiny(1, k.x + k.w, k.y + ls, 'r');
      s += f.svg + P.logo('h', { x: k.x, y: k.y + k.h - logoH, w: k.w * 0.6, h: logoH }, c.fg, 'l', 'b').svg;
      break;
    }
    case 'field': {
      // One flat colour, the mark tilted at the brand's angle, a single line at the foot.
      const rot = clamp(P.world.device.angle || P.world.mark.angle, -32, 32);
      let size = S * (tall ? 1.04 : 0.92);
      const [, h0] = markSize(P.world.mark, size), maxH = H * (tall ? 0.68 : 0.92);
      if (h0 > maxH) size *= maxH / h0;
      const [mw] = markSize(P.world.mark, size);
      // Pushed off the far edge: an eighth of the mark is cropped, and the logo's corner stays clear.
      s += P.mark(tall ? W - mw * 0.38 : W * 0.66, tall ? H * 0.56 : H * 0.52, size, c.hi, rot);
      s += tiny(0, m, H - m, 'l') + tiny(1, W - m, H - m, 'r');
      s += P.logo('word', { x: m, y: m, w: W * 0.4, h: S * 0.05 }, c.fg, 'l', 't').svg;
      break;
    }
    case 'split': {
      // Two fields that break along the brand's angle: words on one, the mark on the other.
      const a = clamp(P.world.device.angle || P.world.mark.angle || -9, -14, 14), ink = best(c.hi, c.bg, c.fg);
      if (tall) {
        const y0 = H * 0.56, dy = Math.tan((a * Math.PI) / 180) * W;
        const ya = y0 - dy / 2, yb = y0 + dy / 2;
        s += `<path d="M0 ${r2(P.rtl ? yb : ya)}L${r2(W)} ${r2(P.rtl ? ya : yb)}V${r2(H)}H0Z" fill="${c.hi}"/>`;
        s += P.mark(W * 0.66, H * 0.86, S * 0.86, ink, clamp(a, -12, 12));
        s += P.fit(F.d, head, { x: m, y: m * 2.4, w: W - 2 * m, h: Math.min(ya, yb) - m * 3.6 }, c.fg, { maxLines: 4, valign: 'm' }).svg;
        s += P.logo('word', { x: m, y: m, w: W * 0.42, h: S * 0.045 }, c.fg, 'l', 't').svg + tiny(0, W - m, m + ls, 'r');
        s += tiny(1, m, H - m, 'l', ink);
      } else {
        const x0 = W * 0.6, dx = Math.tan((a * Math.PI) / 180) * H;
        const xa = P.mx(x0 + dx / 2), xb = P.mx(x0 - dx / 2), edge = P.rtl ? 0 : W;
        s += `<path d="M${r2(xa)} 0L${r2(xb)} ${r2(H)}H${r2(edge)}V0Z" fill="${c.hi}"/>`;
        s += P.mark(W * 0.86, H * 0.56, H * 1.02, ink, clamp(a, -12, 12));
        s += P.fit(F.d, head, { x: m, y: m * 2.6, w: x0 - Math.abs(dx) / 2 - m * 2.2, h: H - m * 5.6 }, c.fg, { maxLines: 4, valign: 'm' }).svg;
        s += P.logo('word', { x: m, y: m, w: W * 0.3, h: S * 0.06 }, c.fg, 'l', 't').svg + tiny(0, m, H - m, 'l');
      }
      break;
    }
    case 'stack': {
      // A stacked headline with the mark laid over its last line like a sticker.
      const hb: Rect = wide ? { x: m, y: m * 2.4, w: W * 0.54, h: H - m * 5.2 } : { x: m, y: m * 2.6, w: W - 2 * m, h: H * (tall ? 0.5 : 0.42) };
      const f = P.fit(F.d, head, hb, c.fg, { maxLines: 5, valign: 't' });
      s += f.svg;
      // The mark takes what the words leave: beside them on a wide format, under them otherwise. It may leave the page; it may not touch a letter.
      const rot = clamp((P.world.device.angle || -8) * 0.6, -18, 18) || -8, t = Math.abs(rot) * (Math.PI / 180), [w1, h1] = markSize(P.world.mark, 1);
      const ew = w1 * Math.cos(t) + h1 * Math.sin(t), eh = h1 * Math.cos(t) + w1 * Math.sin(t);
      const gap = S * 0.05, yT = f.y + f.h + gap;
      const size = wide ? Math.min((W * 0.47) / ew, (H * 0.84) / eh) : Math.min((W * 0.62) / ew, (H - yT) / 0.86 / eh);
      const cx = wide ? W - (ew * size) * 0.36 : W - (ew * size) * 0.38, cy = wide ? H * 0.5 : yT + (eh * size) / 2;
      s += P.mark(cx, cy, size, c.hi, rot);
      s += P.logo('h', { x: m, y: H - m - S * 0.05, w: W * 0.5, h: S * 0.05 }, c.fg, 'l', 'b').svg + tiny(0, m, m + ls, 'l') + tiny(1, W - m, m + ls, 'r');
      break;
    }
    case 'giant': {
      // The name as large as the format allows, captions in opposite corners, the mark breaking through.
      if (tall) {
        const band = W * 0.5, b = boundsOf(P.world.wordmark.d);
        const len = H * 0.94; // the name is never cropped: a lost letter is a different name
        // Rotated to run up the long edge, edge to edge.
        const sc = Math.min(len / b.w, band / b.h);
        const x = P.mx(m * 0.7, b.h * sc);
        s += `<path d="${P.world.wordmark.d}" fill="${c.fg}" transform="translate(${r2(x - b.y * sc)} ${r2(H - m * 0.7 + b.x * sc)}) rotate(-90) scale(${r2(sc)})"/>`;
        const cx0 = m * 0.7 + b.h * sc + m, cw = W - cx0 - m;
        s += P.mark(cx0 + cw * 0.5, H * 0.3, cw * 0.96, c.hi, 0);
        s += P.fit(F.d, head, { x: cx0, y: H * 0.56, w: cw, h: H * 0.3 }, c.fg, { maxLines: 5, valign: 'b', maxSize: S * 0.1 }).svg;
        s += tiny(0, cx0, H - m, 'l') + tiny(1, W - m, m + ls, 'r');
      } else {
        // The name fills its side; the mark has the other, cropped by the far edge.
        const [w1, h1] = markSize(P.world.mark, 1), size = Math.min((W * 0.3) / w1, (H * 0.74) / h1), mw = w1 * size;
        const n = bigName(P, { x: m, y: H * 0.22, w: W - m * 2.4 - mw * 0.82, h: H * 0.56 }, c.fg, 'l', 'm');
        s += n.svg + P.mark(W - mw * 0.32, H * 0.5, size, c.hi);
        s += P.lab(P.world.voice.tagline, m, m + ls * 1.3, ls * 1.3, c.fg, 'l') + tiny(0, W - m, m + ls, 'r') + tiny(1, m, H - m, 'l') + tiny(2, W - m, H - m, 'r');
      }
      break;
    }
    case 'frame': {
      // A frame of the ground colour; inside, the device panel above and the words below.
      const t = S * 0.07, pr = S * P.world.mark.round * 0.12;
      const ph = tall ? (H - 2 * t) * 0.6 : H - 2 * t, pw = tall ? W - 2 * t : (W - 2 * t) * 0.54;
      const pid = P.clip(`<rect x="${r2(P.mx(t, pw))}" y="${r2(t)}" width="${r2(pw)}" height="${r2(ph)}" rx="${r2(pr)}"/>`);
      const inner: Couple = { ...c, bg: c.lo, lo: c.bg };
      // The words live outside the panel, so the device is asked to keep only a sliver of it calm.
      const d = device(P, inner, st + 1, { x: t, y: t, w: pw, h: ph }, 1, { calm: 'b', calmF: 0.12 });
      s += `<g clip-path="url(#${pid})"><rect x="${r2(P.mx(t, pw))}" y="${r2(t)}" width="${r2(pw)}" height="${r2(ph)}" fill="${c.lo}"/>${d.svg}</g>`;
      const tb: Rect = tall ? { x: t, y: t + ph + m * 0.8, w: W - 2 * t, h: H - t - ph - m * 0.8 - t - S * 0.07 } : { x: t + pw + m, y: t + m * 0.4, w: W - 2 * t - pw - m, h: H - 2 * t - S * 0.12 };
      s += P.fit(F.d, head, tb, c.fg, { maxLines: 4, valign: tall ? 't' : 'm' }).svg;
      s += P.logo('h', { x: tb.x, y: H - t - S * 0.045, w: tb.w * 0.6, h: S * 0.045 }, c.fg, 'l', 'b').svg + tiny(0, tb.x + tb.w, H - t, 'r');
      s += tiny(1, t, t * 0.62, 'l') + tiny(2, W - t, t * 0.62, 'r');
      break;
    }
    case 'list': {
      // Lines of one size, one of them marked with the mark's own smallest piece. Nothing sits behind the words.
      const lines = P.world.voice.headlines.slice(0, tall ? 5 : wide ? 3 : 4);
      const top = m * 2.8, rowH = (H - top - m * 2.4) / Math.max(1, lines.length), gutter = S * 0.1;
      const pick = st % Math.max(1, lines.length);
      const boxOf = (i: number): Rect => ({ x: m + gutter, y: top + i * rowH + rowH * 0.2, w: W - 2 * m - gutter, h: rowH * 0.6 });
      // One size for every line: the size the longest of them can take, on two lines if it must.
      const size = Math.min(...lines.map((l, i) => P.fitSize(F.d, l, boxOf(i), { maxLines: 2 })));
      lines.forEach((l, i) => {
        const y = top + i * rowH;
        s += P.rect(m, y, W - 2 * m, Math.max(1, S * 0.0022), c.fg);
        if (i === pick) s += `<path d="${P.world.mark.unit}" fill="${c.hi}" fill-rule="evenodd" transform="${unitT(P, m + gutter * 0.3, y + rowH * 0.5, gutter * 0.5)}"/>`;
        else if (!o.bare) s += P.lab(`0${i + 1}`, m, y + rowH * 0.2 + ls, ls, c.fg, 'l');
        s += P.fit(F.d, l, boxOf(i), i === pick ? c.hi : c.fg, { maxLines: 2, maxSize: size, valign: 'm' }).svg;
      });
      s += P.logo('h', { x: m, y: m, w: W * 0.5, h: S * 0.05 }, c.fg, 'l', 't').svg + tiny(0, W - m, m + ls, 'r') + tiny(1, m, H - m, 'l') + tiny(2, W - m, H - m, 'r');
      break;
    }
    case 'arc': {
      // A line on an arc over the mark, which sits on a disc that the format crops.
      const cx = W / 2, cy = tall ? H * 0.58 : H * 0.64, R = tall ? W * 0.39 : H * 0.44;
      s += `<circle cx="${r2(cx)}" cy="${r2(cy + R * 0.5)}" r="${r2(R * 1.5)}" fill="${c.lo}"/>`;
      const line = [P.world.voice.tagline, ...P.world.voice.headlines].filter(Boolean).find((l) => l.length <= 24) ?? P.world.brief.name;
      if (hasArabic(line)) s += P.fit(F.d, line, { x: m, y: m * 2.4, w: W - 2 * m, h: cy - R * 0.62 - m * 3 }, c.fg, { align: 'c', valign: 'm', maxLines: 2 }).svg;
      else {
        const probe = P.width(F.d, line, 100) || 1, span = 2 * Math.PI * R * (128 / 360);
        const size = Math.min((span / probe) * 100, R * 0.3);
        s += `<g fill="${c.fg}">${setArc(F.d, line, size, cx, cy, R)}</g>`;
      }
      s += P.mark(P.mx(cx), cy + R * 0.1, R * 1.06, c.hi, 0);
      s += P.logo('word', { x: m, y: H - m - S * 0.05, w: W * 0.4, h: S * 0.05 }, c.fg, 'l', 'b').svg + tiny(0, W - m, H - m, 'r') + tiny(1, m, m + ls, 'l') + tiny(2, W - m, m + ls, 'r');
      break;
    }
    case 'vertical': {
      // The device full bleed, the name turned to run up the edge, details in a small panel.
      const b = boundsOf(P.world.wordmark.d), capH = S * 0.11, sc = Math.min(capH / b.h, (H - 2 * m) / b.w), strip = b.h * sc + m * 1.7;
      // The name has the edge strip to itself; the device stops where the strip starts.
      const d = device(P, c, st + 2, { x: 0, y: 0, w: W - strip, h: H });
      s += d.svg;
      const x = P.mx(W - m * 0.85 - b.h * sc, b.h * sc);
      s += `<path d="${P.world.wordmark.d}" fill="${c.fg}" transform="translate(${r2(x - b.y * sc)} ${r2(H - m + b.x * sc)}) rotate(-90) scale(${r2(sc)})"/>`;
      const k = d.clear, pw = Math.min(k.w * 0.74, W * 0.6), ph = Math.min(k.h, S * 0.42), py = k.y < H * 0.2 ? k.y : k.y + k.h - ph, pad = S * 0.035;
      s += P.rect(k.x, py, pw, ph, c.fg, S * P.world.mark.round * 0.06);
      s += P.fit(F.d, head, { x: k.x + pad, y: py + pad, w: pw - 2 * pad, h: ph - 2 * pad - ls * 2.4 }, c.bg, { maxLines: 4 }).svg;
      if (!o.bare) s += P.lab(P.label(st), k.x + pad, py + ph - pad, ls, c.bg, 'l') + P.lab(P.label(st + 1), k.x + pw - pad, py + ph - pad, ls, c.bg, 'r');
      break;
    }
    default: {
      // zones: name on one side, the mark standing on a horizon, the line on the other. Seven words at most.
      const hz = H * 0.76;
      s += `<rect y="${r2(hz)}" width="${r2(W)}" height="${r2(H - hz)}" fill="${c.lo}"/>`;
      // The mark stands on the horizon and is taller than the board: the top edge crops it.
      const size = Math.min(H * 1.25, (W * 0.34) / (markSize(P.world.mark, 1)[0] || 1));
      const [mw, mh] = markSize(P.world.mark, size);
      s += P.mark(W * 0.5, hz - mh / 2 + H * 0.05, size, c.hi, 0);
      const side = (W - mw) / 2 - m * 1.6;
      s += bigName(P, { x: m, y: H * 0.2, w: side, h: H * 0.42 }, c.fg, 'l', 'm').svg;
      s += P.fit(F.d, head.split(/\s+/).slice(0, 7).join(' '), { x: W - m - side, y: H * 0.2, w: side, h: H * 0.42 }, c.fg, { maxLines: 4, valign: 'm', align: 'r' }).svg;
      s += tiny(0, m, H - m, 'l') + tiny(1, W - m, H - m, 'r');
    }
  }
  const id = P.clip(`<rect width="${r2(W)}" height="${r2(H)}"${o.rx ? ` rx="${r2(o.rx)}"` : ''}/>`);
  return `<g clip-path="url(#${id})">${s}</g>`;
}

function unitT(P: Painter, cx: number, cy: number, size: number): string {
  const b = boundsOf(P.world.mark.unit), k = size / Math.max(b.w, b.h);
  return `translate(${r2(P.mx(cx))} ${r2(cy)}) scale(${Math.round(k * 1e5) / 1e5}) translate(${r2(-b.cx)} ${r2(-b.cy)})`;
}

/** A school's name as a key: "Stripe Heritage Retail", "stripe-heritage" and "Stripe heritage" are one school. */
export const schoolKey = (school: string): string => { const w = school.toLowerCase().split(/[^a-z]+/).filter(Boolean); return w[0] === 'apothecary' ? 'apothecary' : w.slice(0, 2).join('-'); };

/** Which three archetypes a world's posters use: the device poster first, then two the school favours. */
export function posterPlan(school: string, kind: DeviceKind): [Archetype, Archetype, Archetype] {
  const bySchool: Record<string, [Archetype, Archetype]> = {
    'dark-precision': ['list', 'giant'], 'soft-editorial': ['list', 'arc'], 'chunky-pop': ['stack', 'split'], 'poster-modernist': ['field', 'vertical'],
    'institutional-neon': ['split', 'giant'], 'heritage-crest': ['frame', 'field'], 'illustrated-world': ['stack', 'arc'], 'dream-gradient': ['giant', 'vertical'],
    'earth-collage': ['giant', 'arc'], 'structural-mono': ['list', 'field'], 'apothecary': ['arc', 'frame'], 'stripe-heritage': ['zones', 'split'],
    'kinetic-civic': ['arc', 'split'],
  };
  let [b, c] = bySchool[schoolKey(school)] ?? ['stack', 'field'];
  // A frame device already is a frame poster; a text ring already is an arc.
  if (kind === 'frame' && b === 'frame') b = 'stack';
  if (kind === 'frame' && c === 'frame') c = 'stack';
  if (kind === 'orbit' && b === 'arc') b = 'split';
  if (kind === 'orbit' && c === 'arc') c = 'field';
  if (b === c) c = b === 'field' ? 'stack' : 'field';
  return ['device', b, c];
}
