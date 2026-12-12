/**
 * Path data as numbers.
 *
 * The critic has to LOOK at a mark, and it has to do so in a millisecond or
 * two, many times per request, with no canvas. So this module reads any SVG
 * path string, flattens it to polylines and fills a small bitmap by scanline.
 * The same parser moves and scales a path without a geometry engine, which is
 * what lets a lockup be assembled from strings.
 */

export type Contour = number[]; // x0 y0 x1 y1 …

type Cmd =
  | { c: 'M' | 'L'; x: number; y: number }
  | { c: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
  | { c: 'Q'; x1: number; y1: number; x: number; y: number }
  | { c: 'A'; rx: number; ry: number; rot: number; large: number; sweep: number; x: number; y: number }
  | { c: 'Z' };

const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
const TOKEN = /([MLHVCSQTAZmlhvcsqtaz])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/gi;

/** Every command made absolute and explicit: only M L C Q A Z come out. */
export function parsePath(d: string): Cmd[] {
  const out: Cmd[] = [];
  let cmd = '';
  let nums: number[] = [];
  let x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0;
  let last = '';
  const flush = () => {
    if (!cmd) return;
    const up = cmd.toUpperCase();
    const rel = cmd !== up;
    const need = ARGS[up];
    if (need === 0) {
      out.push({ c: 'Z' });
      x = sx; y = sy; last = 'Z';
      return;
    }
    for (let i = 0; i + need <= nums.length; i += need) {
      const a = nums.slice(i, i + need);
      const ox = rel ? x : 0, oy = rel ? y : 0;
      let kind = up;
      if (up === 'M' && i > 0) kind = 'L';
      switch (kind) {
        case 'M': x = a[0] + ox; y = a[1] + oy; sx = x; sy = y; out.push({ c: 'M', x, y }); break;
        case 'L': x = a[0] + ox; y = a[1] + oy; out.push({ c: 'L', x, y }); break;
        case 'H': x = a[0] + ox; out.push({ c: 'L', x, y }); break;
        case 'V': y = a[0] + oy; out.push({ c: 'L', x, y }); break;
        case 'C': {
          const c = { c: 'C' as const, x1: a[0] + ox, y1: a[1] + oy, x2: a[2] + ox, y2: a[3] + oy, x: a[4] + ox, y: a[5] + oy };
          out.push(c); px = c.x2; py = c.y2; x = c.x; y = c.y; break;
        }
        case 'S': {
          const rx = last === 'C' ? 2 * x - px : x, ry = last === 'C' ? 2 * y - py : y;
          const c = { c: 'C' as const, x1: rx, y1: ry, x2: a[0] + ox, y2: a[1] + oy, x: a[2] + ox, y: a[3] + oy };
          out.push(c); px = c.x2; py = c.y2; x = c.x; y = c.y; kind = 'C'; break;
        }
        case 'Q': {
          const c = { c: 'Q' as const, x1: a[0] + ox, y1: a[1] + oy, x: a[2] + ox, y: a[3] + oy };
          out.push(c); px = c.x1; py = c.y1; x = c.x; y = c.y; break;
        }
        case 'T': {
          const rx = last === 'Q' ? 2 * x - px : x, ry = last === 'Q' ? 2 * y - py : y;
          const c = { c: 'Q' as const, x1: rx, y1: ry, x: a[0] + ox, y: a[1] + oy };
          out.push(c); px = rx; py = ry; x = c.x; y = c.y; kind = 'Q'; break;
        }
        case 'A':
          x = a[5] + ox; y = a[6] + oy;
          out.push({ c: 'A', rx: Math.abs(a[0]), ry: Math.abs(a[1]), rot: a[2], large: a[3] ? 1 : 0, sweep: a[4] ? 1 : 0, x, y });
          break;
      }
      last = kind;
    }
  };
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(d))) {
    if (m[1]) {
      flush();
      cmd = m[1];
      nums = [];
      if (cmd === 'Z' || cmd === 'z') { flush(); cmd = ''; }
    } else nums.push(Number(m[2]));
  }
  flush();
  return out;
}

const f = (v: number): string => String(Math.round(v * 100) / 100);

/** Uniform scale about the origin, then a move. Returns absolute path data. */
export function transformPath(d: string, k: number, tx = 0, ty = 0): string {
  const X = (v: number) => f(v * k + tx), Y = (v: number) => f(v * k + ty);
  let out = '';
  for (const c of parsePath(d)) {
    switch (c.c) {
      case 'M': case 'L': out += `${c.c}${X(c.x)} ${Y(c.y)}`; break;
      case 'C': out += `C${X(c.x1)} ${Y(c.y1)} ${X(c.x2)} ${Y(c.y2)} ${X(c.x)} ${Y(c.y)}`; break;
      case 'Q': out += `Q${X(c.x1)} ${Y(c.y1)} ${X(c.x)} ${Y(c.y)}`; break;
      case 'A': out += `A${f(c.rx * k)} ${f(c.ry * k)} ${f(c.rot)} ${c.large} ${c.sweep} ${X(c.x)} ${Y(c.y)}`; break;
      default: out += 'Z';
    }
  }
  return out;
}

function arcPoints(x0: number, y0: number, a: Extract<Cmd, { c: 'A' }>, step: number, out: number[]): void {
  let { rx, ry } = a;
  if (rx < 1e-6 || ry < 1e-6) { out.push(a.x, a.y); return; }
  const phi = (a.rot * Math.PI) / 180, cos = Math.cos(phi), sin = Math.sin(phi);
  const dx = (x0 - a.x) / 2, dy = (y0 - a.y) / 2;
  const x1 = cos * dx + sin * dy, y1 = -sin * dx + cos * dy;
  const lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const co = (a.large === a.sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / (den || 1)));
  const cxp = (co * rx * y1) / ry, cyp = (-co * ry * x1) / rx;
  const cx = cos * cxp - sin * cyp + (x0 + a.x) / 2, cy = sin * cxp + cos * cyp + (y0 + a.y) / 2;
  const ang = (ux: number, uy: number) => Math.atan2(uy, ux);
  const t0 = ang((x1 - cxp) / rx, (y1 - cyp) / ry);
  let dt = ang((-x1 - cxp) / rx, (-y1 - cyp) / ry) - t0;
  if (a.sweep && dt < 0) dt += 2 * Math.PI;
  if (!a.sweep && dt > 0) dt -= 2 * Math.PI;
  const n = Math.max(2, Math.ceil((Math.abs(dt) * Math.max(rx, ry)) / step));
  for (let i = 1; i <= n; i++) {
    const t = t0 + (dt * i) / n;
    const ex = rx * Math.cos(t), ey = ry * Math.sin(t);
    out.push(cos * ex - sin * ey + cx, sin * ex + cos * ey + cy);
  }
}

/** Closed polylines. `step` is the longest chord allowed on a curve, in path units. */
export function flatten(d: string, step = 1.5): Contour[] {
  const out: Contour[] = [];
  let cur: number[] = [];
  let x = 0, y = 0;
  const close = () => {
    if (cur.length >= 6) out.push(cur);
    cur = [];
  };
  for (const c of parsePath(d)) {
    switch (c.c) {
      case 'M': close(); cur = [c.x, c.y]; break;
      case 'L': cur.push(c.x, c.y); break;
      case 'C': {
        const len = Math.hypot(c.x1 - x, c.y1 - y) + Math.hypot(c.x2 - c.x1, c.y2 - c.y1) + Math.hypot(c.x - c.x2, c.y - c.y2);
        const n = Math.max(2, Math.min(40, Math.ceil(len / step)));
        for (let i = 1; i <= n; i++) {
          const t = i / n, u = 1 - t;
          cur.push(u * u * u * x + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x, u * u * u * y + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y);
        }
        break;
      }
      case 'Q': {
        const len = Math.hypot(c.x1 - x, c.y1 - y) + Math.hypot(c.x - c.x1, c.y - c.y1);
        const n = Math.max(2, Math.min(40, Math.ceil(len / step)));
        for (let i = 1; i <= n; i++) {
          const t = i / n, u = 1 - t;
          cur.push(u * u * x + 2 * u * t * c.x1 + t * t * c.x, u * u * y + 2 * u * t * c.y1 + t * t * c.y);
        }
        break;
      }
      case 'A': arcPoints(x, y, c, step, cur); break;
      default: close(); continue;
    }
    x = c.x; y = c.y;
  }
  close();
  return out;
}

export interface Bitmap {
  /** 1 = ink. Row-major, `n` × `n`. */
  data: Uint8Array;
  n: number;
  ink: number;
  /** Ink bounds in pixels, inclusive; x1 < x0 when empty. */
  x0: number; y0: number; x1: number; y1: number;
}

/**
 * Fills a path into an n × n bitmap covering `view` (x, y, size), by non-zero
 * winding. Marks are even-odd safe, so both rules agree on them; glyph
 * outlines overlap by design and need non-zero.
 */
export function rasterize(d: string, n = 100, view: [number, number, number] = [0, 0, 100]): Bitmap {
  const [vx, vy, vs] = view;
  const k = n / vs;
  const contours = flatten(d, Math.max(0.4, 1.2 / k));
  const data = new Uint8Array(n * n);
  // Edges bucketed by the first scanline they touch.
  const ex: number[] = [], ey0: number[] = [], ey1: number[] = [], slope: number[] = [], dir: number[] = [];
  for (const c of contours) {
    const L = c.length / 2;
    for (let i = 0; i < L; i++) {
      const ax = (c[i * 2] - vx) * k, ay = (c[i * 2 + 1] - vy) * k;
      const j = (i + 1) % L;
      const bx = (c[j * 2] - vx) * k, by = (c[j * 2 + 1] - vy) * k;
      if (ay === by) continue;
      const down = by > ay;
      const x0 = down ? ax : bx, y0 = down ? ay : by, y1 = down ? by : ay, x1 = down ? bx : ax;
      ex.push(x0); ey0.push(y0); ey1.push(y1); slope.push((x1 - x0) / (y1 - y0)); dir.push(down ? 1 : -1);
    }
  }
  const E = ex.length;
  const xs = new Float64Array(E), ws = new Int8Array(E), order = new Int32Array(E);
  let ink = 0, bx0 = n, by0 = n, bx1 = -1, by1 = -1;
  for (let row = 0; row < n; row++) {
    const y = row + 0.5;
    let m = 0;
    for (let e = 0; e < E; e++) {
      if (y >= ey0[e] && y < ey1[e]) {
        xs[m] = ex[e] + (y - ey0[e]) * slope[e];
        ws[m] = dir[e];
        order[m] = m;
        m++;
      }
    }
    if (m < 2) continue;
    const idx = Array.from(order.subarray(0, m)).sort((a, b) => xs[a] - xs[b]);
    let wind = 0;
    for (let i = 0; i < m - 1; i++) {
      wind += ws[idx[i]];
      if (wind === 0) continue;
      const a = Math.max(0, Math.ceil(xs[idx[i]] - 0.5)), b = Math.min(n - 1, Math.floor(xs[idx[i + 1]] - 0.5));
      for (let col = a; col <= b; col++) {
        if (!data[row * n + col]) {
          data[row * n + col] = 1;
          ink++;
          if (col < bx0) bx0 = col;
          if (col > bx1) bx1 = col;
        }
      }
      if (b >= a) { if (row < by0) by0 = row; by1 = row; }
    }
  }
  return { data, n, ink, x0: bx0, y0: by0, x1: bx1, y1: by1 };
}

/** Bounds of a path, from its flattened outline. */
export function pathBox(d: string): { x: number; y: number; w: number; h: number } {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of flatten(d, 2)) {
    for (let i = 0; i < c.length; i += 2) {
      if (c[i] < x0) x0 = c[i];
      if (c[i] > x1) x1 = c[i];
      if (c[i + 1] < y0) y0 = c[i + 1];
      if (c[i + 1] > y1) y1 = c[i + 1];
    }
  }
  return x1 < x0 ? { x: 0, y: 0, w: 0, h: 0 } : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Overlap ÷ union of two bitmaps of the same size. */
export function overlap(a: Bitmap, b: Bitmap): number {
  let and = 0, or = 0;
  for (let i = 0; i < a.data.length; i++) {
    if (a.data[i] | b.data[i]) or++;
    if (a.data[i] & b.data[i]) and++;
  }
  return or ? and / or : 0;
}
