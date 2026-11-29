/**
 * From a coverage field to outlines, and the curve-fitting core.
 *
 * This file holds the two mechanical halves:
 *
 *  - marching squares, which finds where a 0–1 field crosses one half — a
 *    contour placed to a fraction of a pixel, with no pixel staircase in it;
 *  - Schneider's cubic Bézier fit ("An Algorithm for Automatically Fitting
 *    Digitized Curves", Graphics Gems 1990).
 *
 * What an outline MEANS — which parts are straight lines, arcs, free curves,
 * sharp corners — is decided in `shape.ts`.
 */

export interface Point {
  x: number;
  y: number;
}

// ─── 1 · the field ───────────────────────────────────────────────────────────

/**
 * A 0/1 mask, padded by one sample of zero on every side (so every contour
 * closes) and blurred by a small binomial kernel. Returns the padded field.
 */
export function softenMask(mask: ArrayLike<number>, width: number, height: number, passes = 2): Float32Array {
  const W = width + 2;
  const H = height + 2;
  const a = new Float32Array(W * H);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    const out = (y + 1) * W + 1;
    for (let x = 0; x < width; x++) a[out + x] = mask[row + x];
  }
  const b = new Float32Array(W * H);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < H; y++) {
      const r = y * W;
      for (let x = 0; x < W; x++) {
        const l = x > 0 ? a[r + x - 1] : 0;
        const rr = x < W - 1 ? a[r + x + 1] : 0;
        b[r + x] = (l + 2 * a[r + x] + rr) * 0.25;
      }
    }
    for (let y = 0; y < H; y++) {
      const r = y * W;
      for (let x = 0; x < W; x++) {
        const u = y > 0 ? b[r - W + x] : 0;
        const d = y < H - 1 ? b[r + W + x] : 0;
        a[r + x] = (u + 2 * b[r + x] + d) * 0.25;
      }
    }
  }
  return a;
}

const SATURATED = 0.01;

/**
 * How far inside the shape a pixel's centre is, given how much of the pixel
 * the shape covers and which way its edge faces — EXACTLY, for a straight
 * edge at any angle.
 *
 * A pixel 30% covered by a horizontal edge has its centre 0.2 px outside. The
 * same 30% under a diagonal edge puts it somewhere else, because the edge
 * clips a corner of the pixel rather than a slab. Treating every edge as
 * axis-aligned (the first version) misplaced edges by up to 0.07 px, in a
 * slow wave along any edge that was neither straight-on nor diagonal — enough
 * to make gentle arcs read as runs of short straight lines.
 *
 * (nx, ny) is the unit normal pointing into the shape.
 */
export function insideDistance(coverage: number, nx: number, ny: number): number {
  const a = Math.abs(nx);
  const b = Math.abs(ny);
  const m = a > b ? a : b;
  const k = a > b ? b : a;
  const h = (m + k) / 2;
  if (k < 1e-6) return (coverage - 0.5) * m;
  const linear = (m - k) / (2 * m);
  if (Math.abs(coverage - 0.5) <= linear) return (coverage - 0.5) * m;
  return coverage > 0.5
    ? h - Math.sqrt(2 * m * k * (1 - coverage))
    : -h + Math.sqrt(2 * m * k * coverage);
}

/**
 * The coverage field turned into signed distance-to-edge, padded by one
 * sample on every side. Its zero contour, read with plain linear
 * interpolation, is the edge.
 *
 * Each partly covered pixel knows its own edge: a line with the pixel's
 * gradient as normal, at `insideDistance` from its centre. Its fully covered
 * and fully empty neighbours take the distance THAT line gives them, so the
 * crossing between the two lands exactly on it.
 */
export function signedField(values: ArrayLike<number>, width: number, height: number): Float32Array {
  const W = width + 2;
  const H = height + 2;
  const c = new Float32Array(W * H);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    const out = (y + 1) * W + 1;
    for (let x = 0; x < width; x++) c[out + x] = values[row + x];
  }
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : c[y * W + x]);

  const sd = new Float32Array(W * H);
  const nxs = new Float32Array(W * H);
  const nys = new Float32Array(W * H);
  const partial = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const v = c[i];
      if (v <= SATURATED) {
        sd[i] = -1;
        continue;
      }
      if (v >= 1 - SATURATED) {
        sd[i] = 1;
        continue;
      }
      // Sobel gradient: points toward more coverage, i.e. into the shape.
      const gx =
        at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const gy =
        at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      const g = Math.hypot(gx, gy);
      partial[i] = 1;
      if (g < 1e-6) {
        sd[i] = v - 0.5;
        nxs[i] = 1;
        nys[i] = 0;
      } else {
        nxs[i] = gx / g;
        nys[i] = gy / g;
        sd[i] = insideDistance(v, nxs[i], nys[i]);
      }
    }
  }

  // Saturated pixels beside an edge take their distance from that edge's line.
  const out = Float32Array.from(sd);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (partial[i]) continue;
      let sum = 0;
      let count = 0;
      let opposite = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const j = yy * W + xx;
        if (partial[j]) {
          // The neighbour's edge line, evaluated here (one step back from it).
          sum += sd[j] - (nxs[j] * dx + nys[j] * dy);
          count++;
        } else if (sd[j] * sd[i] < 0) opposite = true;
      }
      if (count > 0) {
        const v = sum / count;
        // It must stay on its own side: a full pixel is inside, an empty one out.
        out[i] = sd[i] > 0 ? Math.max(v, 0.02) : Math.min(v, -0.02);
      } else if (opposite) out[i] = sd[i] > 0 ? 0.5 : -0.5; // a hard edge on the pixel boundary
    }
  }
  return out;
}

// ─── 2 · marching squares ────────────────────────────────────────────────────

function crossing(v1: number, v2: number, iso: number): number {
  const t = (iso - v1) / (v2 - v1);
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

/**
 * Closed contours of `field` at `iso`, in pixel coordinates (the padded
 * field's sample (i, j) sits at the centre of pixel (i-1, j-1)).
 */
export function marchingSquares(field: Float32Array, W: number, H: number, iso = 0.5): Point[][] {
  // Edge ids: horizontal edge from sample (x,y) to (x+1,y) → 2*(y*W+x);
  // vertical edge from (x,y) to (x,y+1) → 2*(y*W+x)+1.
  const points = new Map<number, Point>();
  const links = new Map<number, number[]>();

  const pointOn = (id: number): Point => {
    let pt = points.get(id);
    if (pt) return pt;
    const cell = id >> 1;
    const x = cell % W;
    const y = (cell - x) / W;
    const v1 = field[cell];
    const v2 = (id & 1) === 0 ? field[cell + 1] : field[cell + W];
    const t = crossing(v1, v2, iso);
    pt = (id & 1) === 0 ? { x: x + t - 0.5, y: y - 0.5 } : { x: x - 0.5, y: y + t - 0.5 };
    points.set(id, pt);
    return pt;
  };
  const link = (e1: number, e2: number) => {
    pointOn(e1);
    pointOn(e2);
    const a = links.get(e1);
    if (a) a.push(e2);
    else links.set(e1, [e2]);
    const b = links.get(e2);
    if (b) b.push(e1);
    else links.set(e2, [e1]);
  };

  for (let y = 0; y < H - 1; y++) {
    for (let x = 0; x < W - 1; x++) {
      const i = y * W + x;
      const a = field[i];
      const b = field[i + 1];
      const c = field[i + 1 + W];
      const d = field[i + W];
      const code = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (c > iso ? 2 : 0) | (d > iso ? 1 : 0);
      if (code === 0 || code === 15) continue;
      const top = 2 * i;
      const bottom = 2 * (i + W);
      const left = 2 * i + 1;
      const right = 2 * (i + 1) + 1;
      switch (code) {
        case 1: case 14: link(left, bottom); break;
        case 2: case 13: link(bottom, right); break;
        case 3: case 12: link(left, right); break;
        case 4: case 11: link(top, right); break;
        case 6: case 9: link(top, bottom); break;
        case 7: case 8: link(top, left); break;
        case 5: {
          // b and d inside.
          if ((a + b + c + d) / 4 > iso) { link(top, left); link(bottom, right); }
          else { link(top, right); link(left, bottom); }
          break;
        }
        case 10: {
          // a and c inside.
          if ((a + b + c + d) / 4 > iso) { link(top, right); link(left, bottom); }
          else { link(top, left); link(bottom, right); }
          break;
        }
      }
    }
  }

  // Walk the links into loops. Every edge has exactly two neighbours.
  const loops: Point[][] = [];
  const seen = new Set<number>();
  for (const start of links.keys()) {
    if (seen.has(start)) continue;
    const loop: Point[] = [];
    let prev = -1;
    let cur = start;
    while (!seen.has(cur)) {
      seen.add(cur);
      loop.push(points.get(cur)!);
      const next = links.get(cur)!;
      const step = next[0] !== prev ? next[0] : next[1];
      if (step === undefined) break;
      prev = cur;
      cur = step;
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}

export function signedArea(loop: readonly Point[]): number {
  let s = 0;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    s += (loop[j].x - loop[i].x) * (loop[j].y + loop[i].y);
  }
  return s / 2;
}

// ─── vectors ─────────────────────────────────────────────────────────────────

export const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
export const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
export const mul = (a: Point, s: number): Point => ({ x: a.x * s, y: a.y * s });
export const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
export const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;
export const len = (a: Point) => Math.hypot(a.x, a.y);
export const norm = (a: Point): Point => {
  const l = len(a);
  return l > 1e-12 ? { x: a.x / l, y: a.y / l } : { x: 0, y: 0 };
};
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Resample a closed loop to points about `step` apart (marching squares is uneven). */
export function resampleLoop(loop: readonly Point[], step: number): Point[] {
  const out: Point[] = [loop[0]];
  let carry = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i];
    const b = loop[(i + 1) % loop.length];
    const l = dist(a, b);
    if (l < 1e-12) continue;
    let t = step - carry;
    while (t <= l) {
      out.push(add(a, mul(sub(b, a), t / l)));
      t += step;
    }
    carry = l - (t - step);
  }
  if (out.length > 1 && dist(out[out.length - 1], out[0]) < step * 0.5) out.pop();
  return out;
}

// ─── Bézier fitting (Schneider) ──────────────────────────────────────────────

export type Bezier = [Point, Point, Point, Point];

export function bezierAt(b: Bezier, t: number): Point {
  const mt = 1 - t;
  const a = mt * mt * mt;
  const c = 3 * mt * mt * t;
  const d = 3 * mt * t * t;
  const e = t * t * t;
  return {
    x: a * b[0].x + c * b[1].x + d * b[2].x + e * b[3].x,
    y: a * b[0].y + c * b[1].y + d * b[2].y + e * b[3].y,
  };
}

function chordParams(pts: readonly Point[]): number[] {
  const u = [0];
  for (let i = 1; i < pts.length; i++) u.push(u[i - 1] + dist(pts[i], pts[i - 1]));
  const total = u[u.length - 1] || 1;
  return u.map((v) => v / total);
}

function generateBezier(pts: readonly Point[], u: readonly number[], t1: Point, t2: Point): Bezier {
  const first = pts[0];
  const last = pts[pts.length - 1];
  let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
  for (let i = 0; i < pts.length; i++) {
    const t = u[i];
    const mt = 1 - t;
    const b0 = mt * mt * mt;
    const b1 = 3 * mt * mt * t;
    const b2 = 3 * mt * t * t;
    const b3 = t * t * t;
    const a1 = mul(t1, b1);
    const a2 = mul(t2, b2);
    c00 += dot(a1, a1);
    c01 += dot(a1, a2);
    c11 += dot(a2, a2);
    const tmp = sub(pts[i], add(mul(first, b0 + b1), mul(last, b2 + b3)));
    x0 += dot(a1, tmp);
    x1 += dot(a2, tmp);
  }
  const det = c00 * c11 - c01 * c01;
  let alpha1 = det !== 0 ? (x0 * c11 - x1 * c01) / det : 0;
  let alpha2 = det !== 0 ? (c00 * x1 - c01 * x0) / det : 0;
  const segLen = dist(first, last);
  const eps = 1e-6 * segLen;
  if (alpha1 < eps || alpha2 < eps) {
    alpha1 = segLen / 3;
    alpha2 = segLen / 3;
  }
  // A handle longer than most of the stretch it describes is how a short,
  // noisy run turns into a hook or a loop. No smooth stretch needs one.
  let travelled = 0;
  for (let i = 1; i < pts.length; i++) travelled += dist(pts[i], pts[i - 1]);
  const cap = 0.6 * travelled;
  if (alpha1 > cap || alpha2 > cap) {
    alpha1 = Math.min(alpha1, cap, travelled / 3);
    alpha2 = Math.min(alpha2, cap, travelled / 3);
  }
  return [first, add(first, mul(t1, alpha1)), add(last, mul(t2, alpha2)), last];
}

function newtonRoot(b: Bezier, p: Point, t: number): number {
  const d = sub(bezierAt(b, t), p);
  const q1: Point[] = [
    mul(sub(b[1], b[0]), 3),
    mul(sub(b[2], b[1]), 3),
    mul(sub(b[3], b[2]), 3),
  ];
  const q2: Point[] = [mul(sub(q1[1], q1[0]), 2), mul(sub(q1[2], q1[1]), 2)];
  const mt = 1 - t;
  const d1 = add(add(mul(q1[0], mt * mt), mul(q1[1], 2 * mt * t)), mul(q1[2], t * t));
  const d2 = add(mul(q2[0], mt), mul(q2[1], t));
  const num = dot(d, d1);
  const den = dot(d1, d1) + dot(d, d2);
  if (Math.abs(den) < 1e-12) return t;
  const next = t - num / den;
  return Math.max(0, Math.min(1, next));
}

function maxError(pts: readonly Point[], b: Bezier, u: readonly number[]): { error: number; index: number } {
  let error = 0;
  let index = Math.floor(pts.length / 2);
  for (let i = 1; i < pts.length - 1; i++) {
    const d = dist(bezierAt(b, u[i]), pts[i]);
    if (d > error) {
      error = d;
      index = i;
    }
  }
  return { error, index };
}

export function fitCubic(pts: readonly Point[], t1: Point, t2: Point, tolerance: number, out: Bezier[], depth = 0): void {
  if (pts.length === 2) {
    const l = dist(pts[0], pts[1]) / 3;
    out.push([pts[0], add(pts[0], mul(t1, l)), add(pts[1], mul(t2, l)), pts[1]]);
    return;
  }
  let u = chordParams(pts);
  let bez = generateBezier(pts, u, t1, t2);
  let { error, index } = maxError(pts, bez, u);
  if (error < tolerance) {
    out.push(bez);
    return;
  }
  if (error < tolerance * 4) {
    for (let it = 0; it < 6; it++) {
      u = u.map((t, i) => newtonRoot(bez, pts[i], t));
      bez = generateBezier(pts, u, t1, t2);
      ({ error, index } = maxError(pts, bez, u));
      if (error < tolerance) {
        out.push(bez);
        return;
      }
    }
  }
  if (depth > 24 || pts.length < 4) {
    out.push(bez);
    return;
  }
  // Split at the worst point, with a shared tangent so the join is smooth.
  // The tangent is read across a few points either side: from the immediate
  // neighbours (half a pixel apart) it carries the edge's sampling noise, and a
  // noisy tangent at a join is a visible kink once the SVG is enlarged.
  index = Math.max(1, Math.min(pts.length - 2, index));
  const w = Math.max(1, Math.min(4, index, pts.length - 1 - index));
  const centre = norm(sub(pts[index - w], pts[index + w]));
  fitCubic(pts.slice(0, index + 1), t1, centre, tolerance, out, depth + 1);
  fitCubic(pts.slice(index), mul(centre, -1), t2, tolerance, out, depth + 1);
}

/** Ramer–Douglas–Peucker, for polygon mode and for straight runs. */
export function simplifyLine(pts: readonly Point[], tolerance: number): Point[] {
  if (pts.length < 3) return [...pts];
  const a = pts[0];
  const b = pts[pts.length - 1];
  const ab = sub(b, a);
  const l = len(ab) || 1;
  let worst = 0;
  let index = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(ab.x * (a.y - pts[i].y) - (a.x - pts[i].x) * ab.y) / l;
    if (d > worst) {
      worst = d;
      index = i;
    }
  }
  if (worst <= tolerance) return [a, b];
  const left = simplifyLine(pts.slice(0, index + 1), tolerance);
  const right = simplifyLine(pts.slice(index), tolerance);
  return [...left.slice(0, -1), ...right];
}

