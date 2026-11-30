/**
 * What an outline IS — straight lines, arcs, free curves and corners.
 *
 * The first fitter treated an outline as a string of points to stay close to.
 * Staying close to points is not the same as being the right shape: pushed to
 * match pixels it produced edges made of dozens of tiny straight pieces,
 * stems that leaned, corners cut off at an angle. A logo is not points. It is
 * a small number of clean things, and this module looks for THOSE:
 *
 *  - a STRAIGHT LINE is found as a line (least squares over its whole length,
 *    checked for bow) and emitted as exactly two points — snapped to exactly
 *    horizontal or vertical when it is within half a degree of it;
 *  - a CIRCLE or an ARC is found as a circle and emitted as one;
 *  - anything else is a smooth cubic Bézier, tangent-continuous along its
 *    length and tangent to the line it grows out of;
 *  - a CORNER is where two of those meet, and it is placed where they would
 *    meet if each kept going — not where the antialiased pixels, which round
 *    every corner off, happen to put it. The pointed tip of a stroke is the
 *    same thing: two curves, continued until they cross.
 *
 * Nothing here ever emits a run of short segments to chase pixels. When the
 * picture and the model disagree at a corner (a small rounded corner looks
 * like a sharp one), both versions are kept and `pipeline.ts` draws each and
 * keeps the one the pixels support.
 */
import {
  type Bezier,
  type Point,
  add,
  cross,
  dist,
  dot,
  fitCubic,
  len,
  marchingSquares,
  mul,
  norm,
  resampleLoop,
  signedArea,
  signedField,
  simplifyLine,
  softenMask,
  sub,
} from './contour';

/** Spacing, in pixels, the outline is resampled to. */
const H = 0.5;
/** A straight run shorter than this is left to the curve fitter. */
const LINE_MIN_PX = 5;
/** A line at least this long is a line beyond doubt. */
const LINE_STRONG_PX = 12;

export interface OutlineOptions {
  /** Degrees. How much sharper than its surroundings a turn must be to be a corner. */
  cornerThreshold: number;
  /** Tolerance, px: how far a curve may stray from the traced edge. */
  maxError: number;
  /** Straight segments only. */
  polygon: boolean;
  /** Loops enclosing less area than this (px²) are noise. */
  minArea: number;
  /** Softening passes for a hard 0/1 mask; 0 for a field that is already soft. */
  smoothing?: number;
}

export interface ShapeStats {
  lines: number;
  arcs: number;
  circles: number;
  curves: number;
  corners: number;
  /** Corners the pixels showed to be rounded, not sharp. */
  rounded: number;
  nodes: number;
}

export const emptyStats = (): ShapeStats => ({ lines: 0, arcs: 0, circles: 0, curves: 0, corners: 0, rounded: 0, nodes: 0 });

/** A corner with two readings — which one is right is asked of the pixels. */
export interface KnotInfo {
  x: number;
  y: number;
  /** Radius, px, of the neighbourhood the two readings differ in. */
  radius: number;
}

// ─── small geometry ──────────────────────────────────────────────────────────

const signedAngle = (a: Point, b: Point) => Math.atan2(cross(a, b), dot(a, b));
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const fmt = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
};
const pt = (p: Point) => `${fmt(p.x)} ${fmt(p.y)}`;

interface LineFit {
  cx: number;
  cy: number;
  dx: number;
  dy: number;
  rms: number;
}

const lineOffset = (f: LineFit, p: Point) => (p.x - f.cx) * -f.dy + (p.y - f.cy) * f.dx;
const projectOn = (f: LineFit, p: Point): Point => {
  const t = (p.x - f.cx) * f.dx + (p.y - f.cy) * f.dy;
  return { x: f.cx + f.dx * t, y: f.cy + f.dy * t };
};

/**
 * The outline with O(1) least-squares line fits over any window, including
 * windows that wrap past the start (indices are "unwrapped": any integer).
 */
class Track {
  readonly n: number;
  private readonly ox: number;
  private readonly oy: number;
  private readonly sx: Float64Array;
  private readonly sy: Float64Array;
  private readonly sxx: Float64Array;
  private readonly sxy: Float64Array;
  private readonly syy: Float64Array;

  constructor(readonly pts: readonly Point[]) {
    const n = pts.length;
    this.n = n;
    let ox = 0;
    let oy = 0;
    for (const p of pts) {
      ox += p.x;
      oy += p.y;
    }
    this.ox = ox / n;
    this.oy = oy / n;
    const N = 2 * n;
    this.sx = new Float64Array(N + 1);
    this.sy = new Float64Array(N + 1);
    this.sxx = new Float64Array(N + 1);
    this.sxy = new Float64Array(N + 1);
    this.syy = new Float64Array(N + 1);
    for (let i = 0; i < N; i++) {
      const p = pts[i % n];
      const x = p.x - this.ox;
      const y = p.y - this.oy;
      this.sx[i + 1] = this.sx[i] + x;
      this.sy[i + 1] = this.sy[i] + y;
      this.sxx[i + 1] = this.sxx[i] + x * x;
      this.sxy[i + 1] = this.sxy[i] + x * y;
      this.syy[i + 1] = this.syy[i] + y * y;
    }
  }

  at(i: number): Point {
    const n = this.n;
    return this.pts[((i % n) + n) % n];
  }

  /** Least-squares line through points a..b (inclusive), pointing from a to b. */
  fit(a: number, b: number): LineFit {
    const n = this.n;
    const shift = Math.floor(a / n) * n;
    const A = a - shift;
    const B = Math.min(b - shift, A + n - 1);
    const N = B - A + 1;
    const mx = (this.sx[B + 1] - this.sx[A]) / N;
    const my = (this.sy[B + 1] - this.sy[A]) / N;
    const vxx = (this.sxx[B + 1] - this.sxx[A]) / N - mx * mx;
    const vyy = (this.syy[B + 1] - this.syy[A]) / N - my * my;
    const vxy = (this.sxy[B + 1] - this.sxy[A]) / N - mx * my;
    const theta = 0.5 * Math.atan2(2 * vxy, vxx - vyy);
    let dx = Math.cos(theta);
    let dy = Math.sin(theta);
    const pa = this.at(a);
    const pb = this.at(b);
    if ((pb.x - pa.x) * dx + (pb.y - pa.y) * dy < 0) {
      dx = -dx;
      dy = -dy;
    }
    const lambda = (vxx + vyy) / 2 - Math.hypot((vxx - vyy) / 2, vxy);
    return { cx: mx + this.ox, cy: my + this.oy, dx, dy, rms: Math.sqrt(Math.max(0, lambda)) };
  }
}

/** Largest distance from the line, and its bow (the sagitta of a best-fit parabola). */
function deviation(tr: Track, f: LineFit, a: number, b: number): { max: number; bow: number } {
  const N = b - a + 1;
  let max = 0;
  let num = 0;
  let den = 0;
  for (let i = a; i <= b; i++) {
    const e = lineOffset(f, tr.at(i));
    if (Math.abs(e) > max) max = Math.abs(e);
    const t = N > 1 ? (2 * (i - a)) / (N - 1) - 1 : 0;
    const q = t * t - 1 / 3;
    num += e * q;
    den += q * q;
  }
  return { max, bow: den > 0 ? Math.abs(num / den) : 0 };
}

interface Circle {
  cx: number;
  cy: number;
  r: number;
}

/** Algebraic least-squares circle (Kåsa). `null` for collinear points. */
function fitCircle(pts: readonly Point[]): Circle | null {
  const n = pts.length;
  if (n < 3) return null;
  let mx = 0;
  let my = 0;
  for (const p of pts) {
    mx += p.x;
    my += p.y;
  }
  mx /= n;
  my /= n;
  let suu = 0, suv = 0, svv = 0, suz = 0, svz = 0, sz = 0;
  for (const p of pts) {
    const u = p.x - mx;
    const v = p.y - my;
    const z = u * u + v * v;
    suu += u * u;
    suv += u * v;
    svv += v * v;
    suz += u * z;
    svz += v * z;
    sz += z;
  }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-9 * (suu + svv) * (suu + svv) + 1e-12) return null;
  const a = (suz * svv - svz * suv) / det;
  const b = (svz * suu - suz * suv) / det;
  const r2 = sz / n + (a * a + b * b) / 4;
  if (!(r2 > 0)) return null;
  return { cx: mx + a / 2, cy: my + b / 2, r: Math.sqrt(r2) };
}

/**
 * How far points may sit from a circle and still be that circle. Grows with
 * the radius: exporters draw curves as short straight segments, and on a big
 * circle those stand a tenth of a pixel or two off the true arc.
 */
const roundTolerance = (r: number, T: number) => Math.max(0.6 * T, 0.07 + 0.0015 * r);

function circleResidual(c: Circle, pts: readonly Point[]): number {
  let max = 0;
  for (const p of pts) {
    const e = Math.abs(Math.hypot(p.x - c.cx, p.y - c.cy) - c.r);
    if (e > max) max = e;
  }
  return max;
}

// ─── 1 · straight lines ──────────────────────────────────────────────────────

interface Line extends LineFit {
  /** First and last supporting point (unwrapped, a ≤ b). */
  a: number;
  b: number;
}

function snapAxis(f: LineFit, lengthPx: number, T: number): void {
  const angle = Math.atan2(f.dy, f.dx);
  const nearest = Math.round(angle / (Math.PI / 2)) * (Math.PI / 2);
  const off = Math.abs(angle - nearest);
  // Within half a degree, and the whole length agrees with the snap.
  if (off < 0.01 && lengthPx * Math.sin(off) * 0.5 <= 0.6 * T) {
    f.dx = Math.round(Math.cos(nearest));
    f.dy = Math.round(Math.sin(nearest));
  }
}

function findLines(tr: Track, T: number): Line[] {
  const n = tr.n;
  const minPts = Math.round(LINE_MIN_PX / H);
  if (n < minPts * 2) return [];
  const half = minPts >> 1;
  const tauRms = 0.3 * T;
  const tauPt = 0.7 * T;
  const tauBow = Math.max(0.2 * T, 0.025);
  const covered = new Uint8Array(n);
  const isCovered = (i: number) => covered[((i % n) + n) % n] === 1;
  const lines: Line[] = [];

  for (let s = 0; s < n; s++) {
    if (isCovered(s)) continue;
    let a = s - half;
    let b = s + half;
    if (isCovered(a) || isCovered(b)) continue;
    let f = tr.fit(a, b);
    if (f.rms > tauRms * 0.8) continue;
    if (deviation(tr, f, a, b).max > tauPt) continue;

    // Grow both ways while every new point still lies on the line.
    for (let round = 0; round < 4; round++) {
      let grew = false;
      while (b - a + 2 < n - 1 && !isCovered(b + 1)) {
        if (Math.abs(lineOffset(f, tr.at(b + 1))) > tauPt) break;
        const g = tr.fit(a, b + 1);
        if (g.rms > tauRms) break;
        b++;
        f = g;
        grew = true;
      }
      while (b - a + 2 < n - 1 && !isCovered(a - 1)) {
        if (Math.abs(lineOffset(f, tr.at(a - 1))) > tauPt) break;
        const g = tr.fit(a - 1, b);
        if (g.rms > tauRms) break;
        a--;
        f = g;
        grew = true;
      }
      if (!grew) break;
    }

    // The last points of a grown line sit in the rounding of the corner it
    // ends at; they are not part of the line.
    for (let guard = 0; guard < 12 && b - a + 1 > minPts; guard++) {
      f = tr.fit(a, b);
      const ea = Math.abs(lineOffset(f, tr.at(a)));
      const eb = Math.abs(lineOffset(f, tr.at(b)));
      if (Math.max(ea, eb) <= 0.4 * T) break;
      if (ea >= eb) a++;
      else b--;
    }
    // A real line has no bow. A little may be given back at each end (the
    // approach to a corner); a stretch that only passes once it has been cut
    // to a fraction of itself is a piece of a curve, not a line.
    let ok = false;
    for (let tries = 0; tries < 5; tries++) {
      f = tr.fit(a, b);
      const d = deviation(tr, f, a, b);
      if (d.max <= tauPt * 1.15 && d.bow <= tauBow) {
        ok = true;
        break;
      }
      const cut = Math.max(1, Math.round((b - a + 1) * 0.03));
      a += cut;
      b -= cut;
      if (b - a + 1 < minPts) break;
    }
    if (!ok || b - a + 1 < minPts) continue;

    for (let i = a; i <= b; i++) covered[((i % n) + n) % n] = 1;
    const shift = Math.floor(a / n) * n;
    lines.push({ ...f, a: a - shift, b: b - shift });
    if (b >= n) break;
    s = Math.max(s, b);
  }

  lines.sort((p, q) => p.a - q.a);

  for (const l of lines) snapAxis(l, (l.b - l.a) * H, T);
  return lines;
}

/**
 * Facets are not lines.
 *
 * A curve passes the tests above in pieces — a big arc reads as a chain of
 * short "lines" a few degrees apart, and the flat part of an oval as one. Left
 * in, they are exactly the flat spots and faint kinks this fitter exists to
 * avoid. A line is kept only when something says it really is one: it is long,
 * or it ends at a corner or at another line it makes a real angle with.
 */
function keepRealLines(tr: Track, lines: Line[], corners: readonly Corner[]): Line[] {
  const n = tr.n;
  if (lines.length === 0) return lines;
  const strong = LINE_STRONG_PX / H;
  const veryStrong = 40 / H;
  const drop = new Uint8Array(lines.length);
  const size = (l: Line) => l.b - l.a;
  const mod = (v: number) => ((v % n) + n) % n;
  const L = lines.length;
  const cornerNear = (idx: number) => corners.some((c) => Math.min(mod(c.i - idx), mod(idx - c.i)) <= 4);

  for (let i = 0; i < L; i++) {
    const li = lines[i];
    const nextIdx = (i + 1) % L;
    const prevIdx = (i - 1 + L) % L;
    let anchoredStart = cornerNear(li.a);
    let anchoredEnd = cornerNear(li.b);
    for (const [j, gap, atEnd] of [
      [nextIdx, mod(lines[nextIdx].a - li.b), true],
      [prevIdx, mod(li.a - lines[prevIdx].b), false],
    ] as [number, number, boolean][]) {
      if (j === i || gap > 8) continue;
      const lj = lines[j];
      const turn = Math.abs(signedAngle({ x: li.dx, y: li.dy }, { x: lj.dx, y: lj.dy }));
      const cornerBetween = cornerNear(atEnd ? li.b : li.a) || cornerNear(atEnd ? lj.a : lj.b);
      if (turn < (5 * Math.PI) / 180) {
        // Two "lines" continuing each other: the shorter is a facet.
        if (size(li) <= size(lj) && size(li) < veryStrong) drop[i] = 1;
      } else if (turn < (12 * Math.PI) / 180) {
        if (size(li) < strong) drop[i] = 1;
      } else if (turn < (25 * Math.PI) / 180 && !cornerBetween) {
        // A shallow bend with no corner in it is where a curve begins.
        if (size(li) <= size(lj) && size(li) < strong) drop[i] = 1;
      } else if (atEnd) anchoredEnd = true;
      else anchoredStart = true;
    }
    // Where the outline goes next. A real straight side flows into a real
    // bend (the stem of a "b" into its bowl); a flat piece of a gentle arc
    // flows into more of the same arc, turning only a few degrees.
    //
    // This matters more than it sounds: the program that exported the PNG
    // drew its curves as short straight segments, so a gentle arc in the
    // pixels really IS a chain of flat pieces — each straight to a few
    // hundredths of a pixel. Read literally they come out as a polygon.
    const bendsAway = (end: number, dir: 1 | -1) => {
      const far = tr.fit(dir === 1 ? end + 12 : end - 20, dir === 1 ? end + 20 : end - 12);
      return Math.abs(signedAngle({ x: li.dx, y: li.dy }, { x: far.dx, y: far.dy })) >= (20 * Math.PI) / 180;
    };
    if (size(li) < veryStrong && n >= 60) {
      const real = anchoredStart || anchoredEnd || bendsAway(li.b, 1) || bendsAway(li.a, -1);
      if (!real) drop[i] = 1;
    } else if (size(li) < strong && !anchoredStart && !anchoredEnd) drop[i] = 1;
  }
  return lines.filter((_, i) => !drop[i]);
}

// ─── 2 · corners ─────────────────────────────────────────────────────────────

interface Corner {
  i: number;
  /** Signed turn across the corner, radians. */
  alpha: number;
  strength: number;
}

/**
 * A corner is a turn far sharper than the curve around it.
 *
 * The direction just before a point and just after it are each read from a
 * short line fit that SKIPS the point's immediate neighbours (antialiasing
 * rounds every corner over about a pixel). On a smooth curve those two
 * directions differ too — by exactly what the curvature either side predicts —
 * so that prediction is subtracted: a small circle has a large turn everywhere
 * and no corners, a square has four.
 */
function findCorners(tr: Track, thresholdDeg: number): Corner[] {
  const n = tr.n;
  const thr = (thresholdDeg * Math.PI) / 180;
  const scales: { g: number; m: number; thr: number }[] = [];
  if (n >= 44) scales.push({ g: 2, m: 5, thr });
  if (n >= 26) scales.push({ g: 1, m: 3, thr: thr + (10 * Math.PI) / 180 });
  if (scales.length === 0) return [];

  const strength = new Float32Array(n);
  const alphaOf = new Float32Array(n);
  for (const { g, m, thr: t } of scales) {
    for (let i = 0; i < n; i++) {
      const L = tr.fit(i - g - m, i - g);
      const R = tr.fit(i + g, i + g + m);
      const dL = { x: L.dx, y: L.dy };
      const dR = { x: R.dx, y: R.dy };
      const alpha = signedAngle(dL, dR);
      const LL = tr.fit(i - g - 2 * m - 1, i - g - m - 1);
      const RR = tr.fit(i + g + m + 1, i + g + 2 * m + 1);
      const kL = signedAngle({ x: LL.dx, y: LL.dy }, dL) / ((m + 1) * H);
      const kR = signedAngle(dR, { x: RR.dx, y: RR.dy }) / ((m + 1) * H);
      let predicted = 0;
      if (kL * alpha > 0 && kR * alpha > 0) {
        predicted = Math.sign(alpha) * Math.min(Math.abs(kL), Math.abs(kR)) * (2 * g + m) * H;
      }
      // Normalised so every scale is compared against the same threshold.
      const s = Math.abs(alpha - predicted) - (t - thr);
      if (s > strength[i]) {
        strength[i] = s;
        alphaOf[i] = alpha;
      }
    }
  }

  const out: Corner[] = [];
  for (let i = 0; i < n; i++) {
    if (strength[i] < thr) continue;
    let isMax = true;
    for (let j = -3; j <= 3 && isMax; j++) {
      if (j === 0) continue;
      const s = strength[(((i + j) % n) + n) % n];
      if (s > strength[i] || (s === strength[i] && j < 0)) isMax = false;
    }
    if (!isMax) continue;
    // The apex: the point furthest from a chord laid across the corner. The
    // windows above skip the corner's neighbours, so they place it only to
    // within a few points — further when a second corner is close by — and
    // the chord is wide enough to take that in.
    const p0 = tr.at(i - 5);
    const chord = norm(sub(tr.at(i + 5), p0));
    let best = i;
    let bestD = -1;
    for (let j = -4; j <= 4; j++) {
      const d = Math.abs(cross(sub(tr.at(i + j), p0), chord));
      if (d > bestD + 1e-9) {
        bestD = d;
        best = i + j;
      }
    }
    out.push({ i: ((best % n) + n) % n, alpha: alphaOf[i], strength: strength[i] });
  }
  out.sort((p, q) => p.i - q.i);
  return out.filter((c, k) => k === 0 || c.i - out[k - 1].i >= 2);
}

/** Taubin smoothing: takes the sampling noise out without shrinking curves. */
function taubin(pts: readonly Point[], held: Uint8Array, iterations = 6): Point[] {
  const n = pts.length;
  let cur = pts.map((p) => ({ x: p.x, y: p.y }));
  const pass = (src: Point[], f: number): Point[] =>
    src.map((p, i) => {
      if (held[i]) return p;
      const a = src[(i - 1 + n) % n];
      const b = src[(i + 1) % n];
      return { x: p.x + f * ((a.x + b.x) / 2 - p.x), y: p.y + f * ((a.y + b.y) / 2 - p.y) };
    });
  for (let k = 0; k < iterations; k++) {
    cur = pass(cur, 0.5);
    cur = pass(cur, -0.53);
  }
  return cur;
}

// ─── 3 · the structure of a loop ─────────────────────────────────────────────

type Seg = { kind: 'line'; line: Line } | { kind: 'curve'; i0: number; i1: number };

/** How a knot is drawn, for one of its readings. */
interface Res {
  pIn: Point;
  pOut: Point;
  /** A rounded join between pIn and pOut (a fillet), when the reading has one. */
  fillet?: Bezier | null;
  /** Tangent for the segment ARRIVING, pointing back into it (Schneider's t2). */
  tanIn?: Point;
  /** Tangent for the segment LEAVING, pointing into it (Schneider's t1). */
  tanOut?: Point;
  /** The arriving curve's own points stop at index i − cutIn. */
  cutIn: number;
  /** The leaving curve's own points start at index i + cutOut. */
  cutOut: number;
  /** Continuation samples between the arriving curve's last point and pIn. */
  extraIn: Point[];
  extraOut: Point[];
  sharp: boolean;
  /**
   * A smooth join onto this line: the join may slide along it, to the exact
   * point where the curve it meets is tangent.
   */
  slide?: LineFit;
}

interface Knot {
  /** No corner was actually detected here: only the rounded reading exists. */
  roundOnly?: boolean;
  kind: 'smooth' | 'corner';
  /** Position on the outline (unwrapped index). */
  i: number;
  alpha: number;
  res: [Res, Res];
  hasAlt: boolean;
  radius: number;
  /** Index into the layer's list of two-reading knots, when it has two. */
  id: number;
}

interface LoopModel {
  P: Point[];
  S: Point[];
  T: number;
  /** segs[k] runs from ends[k−1] to ends[k]. Empty for a loop with no knots. */
  segs: Seg[];
  ends: Knot[];
  polygon: boolean;
}

function circumradius(a: Point, b: Point, c: Point): number {
  const area2 = Math.abs(cross(sub(b, a), sub(c, a)));
  if (area2 < 1e-9) return Infinity;
  return (dist(a, b) * dist(b, c) * dist(c, a)) / (2 * area2);
}

/**
 * A curve continued past its last clean point: a circle through its final
 * stretch (a line when that stretch is straight), sampled every quarter pixel.
 * `clean` is ordered so its LAST point is the one nearest the corner.
 */
function extrapolate(clean: readonly Point[], tmax: number, T: number): Point[] | null {
  if (clean.length < 2) return null;
  const w = clean.slice(-Math.min(12, clean.length));
  const last = w[w.length - 1];
  const steps = Math.ceil(tmax / 0.25);
  const asLine = (): Point[] => {
    const d = norm(sub(last, w[0]));
    const out: Point[] = [];
    for (let k = 0; k <= steps; k++) out.push(add(last, mul(d, k * 0.25)));
    return out;
  };
  if (w.length < 5) return asLine();
  const chord = norm(sub(last, w[0]));
  let bow = 0;
  for (const p of w) bow = Math.max(bow, Math.abs(cross(sub(p, w[0]), chord)));
  if (bow <= 0.35 * T) return asLine();
  const c = fitCircle(w);
  if (!c || c.r > 400 || c.r < 0.75) return asLine();
  const centre = { x: c.cx, y: c.cy };
  const mid = w[w.length >> 1];
  const sign = cross(sub(mid, centre), sub(last, centre)) >= 0 ? 1 : -1;
  const theta0 = Math.atan2(last.y - c.cy, last.x - c.cx);
  const dTheta = (0.25 / c.r) * sign;
  const out: Point[] = [];
  for (let k = 0; k <= steps; k++) {
    if (Math.abs(k * dTheta) > Math.PI) break;
    const th = theta0 + k * dTheta;
    out.push({ x: c.cx + c.r * Math.cos(th), y: c.cy + c.r * Math.sin(th) });
  }
  return out.length >= 2 ? out : asLine();
}

interface Hit {
  p: Point;
  ia: number;
  ib: number;
  /** Distance along A, and along B, to the crossing. */
  ta: number;
  tb: number;
}

function intersectPolys(A: readonly Point[], B: readonly Point[]): Hit | null {
  let ta = 0;
  for (let i = 0; i + 1 < A.length; i++) {
    const a0 = A[i];
    const a1 = A[i + 1];
    const r = sub(a1, a0);
    const la = len(r);
    let tb = 0;
    for (let j = 0; j + 1 < B.length; j++) {
      const b0 = B[j];
      const b1 = B[j + 1];
      const s = sub(b1, b0);
      const lb = len(s);
      const den = cross(r, s);
      if (Math.abs(den) > 1e-12) {
        const t = cross(sub(b0, a0), s) / den;
        const u = cross(sub(b0, a0), r) / den;
        if (t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) {
          return { p: add(a0, mul(r, t)), ia: i, ib: j, ta: ta + la * t, tb: tb + lb * u };
        }
      }
      tb += lb;
    }
    ta += la;
  }
  return null;
}

/**
 * Calm the stretches of an outline nobody will see.
 *
 * Where a lower ink runs on underneath an upper one, its edge there is hidden
 * — but it is still an outline in the file, and it is a rough one: it follows
 * the upper ink's edge pixel by pixel, two pixels in. Fitted as it stands it
 * costs hundreds of points per logo and looks like a saw to anyone who opens
 * the SVG in an editor. It can be ANY curve that stays under the upper ink, so
 * it is smoothed hard along its length (σ ≈ 3 px) into a few gentle curves.
 * Visible stretches are not touched, and the change fades in over a few
 * points so the two meet without a step.
 */
function calmHidden(P: Point[], isHidden: (p: Point) => boolean): Point[] {
  const n = P.length;
  const flag = new Float32Array(n);
  let any = false;
  for (let i = 0; i < n; i++) {
    if (isHidden(P[i])) {
      flag[i] = 1;
      any = true;
    }
  }
  if (!any) return P;
  // Only points well inside a hidden stretch move fully; its ends ease in.
  const weight = new Float32Array(n);
  const EASE = 6;
  for (let i = 0; i < n; i++) {
    let min = 1;
    for (let j = -EASE; j <= EASE; j++) min = Math.min(min, flag[(((i + j) % n) + n) % n]);
    let sum = 0;
    for (let j = -EASE; j <= EASE; j++) sum += flag[(((i + j) % n) + n) % n];
    weight[i] = min === 1 ? 1 : flag[i] ? Math.max(0, (sum / (2 * EASE + 1) - 0.5) * 2) : 0;
  }
  const SIGMA = 6; // points → 3 px
  const R = SIGMA * 3;
  const kernel: number[] = [];
  for (let j = -R; j <= R; j++) kernel.push(Math.exp(-(j * j) / (2 * SIGMA * SIGMA)));
  return P.map((p, i) => {
    const w = weight[i];
    if (w <= 0) return p;
    let sx = 0, sy = 0, sw = 0;
    for (let j = -R; j <= R; j++) {
      const k = (((i + j) % n) + n) % n;
      // Never average visible points in: the blend stays inside the hidden run.
      if (!flag[k]) continue;
      const g = kernel[j + R];
      sx += P[k].x * g;
      sy += P[k].y * g;
      sw += g;
    }
    if (sw <= 0) return p;
    return { x: p.x * (1 - w) + (sx / sw) * w, y: p.y * (1 - w) + (sy / sw) * w };
  });
}

function analyseLoop(loop: readonly Point[], opts: OutlineOptions, isHidden?: (p: Point) => boolean): LoopModel {
  const sampled = resampleLoop(loop, H);
  const P = isHidden && sampled.length >= 12 ? calmHidden(sampled, isHidden) : sampled;
  const n = P.length;
  const empty = (S: Point[], T: number): LoopModel => ({ P, S, T, segs: [], ends: [], polygon: opts.polygon });
  if (n < 6) return empty(P, opts.maxError);

  // Sampling noise: a clean antialiased edge has almost none; a JPEG has
  // plenty, and its curves must not be asked to follow it.
  const second: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n];
    const b = P[(i + 1) % n];
    second.push(Math.hypot((a.x + b.x) / 2 - P[i].x, (a.y + b.y) / 2 - P[i].y));
  }
  second.sort((x, y) => x - y);
  const noise = second[n >> 1];
  const T = clamp(Math.max(opts.maxError, 6 * noise), opts.maxError, 4 * opts.maxError);

  const tr = new Track(P);
  if (opts.polygon) return empty(P, T);

  const rawCorners = findCorners(tr, opts.cornerThreshold);
  const found = n >= 24 ? findLines(tr, T) : [];
  const lines = keepRealLines(tr, found, rawCorners);

  const held = new Uint8Array(n);
  for (const c of rawCorners) held[c.i] = 1;
  const S = taubin(P, held);
  const Sat = (i: number) => S[((i % n) + n) % n];
  const Pat = (i: number) => P[((i % n) + n) % n];

  if (lines.length === 0 && rawCorners.length === 0) return empty(S, T);

  // Everything is laid out from one starting index r0, going once round.
  const r0 = lines.length > 0 ? lines[0].a : rawCorners[0].i;
  const corners = rawCorners
    .map((c) => ({ ...c, i: c.i < r0 ? c.i + n : c.i }))
    .sort((p, q) => p.i - q.i);
  // A corner well inside a line's support is noise on the line.
  const cornerList = corners.filter((c) => !lines.some((l) => inside(c.i, l.a + 3, l.b - 3, n)));

  const segs: Seg[] = [];
  const ends: Knot[] = [];
  const blank: Res = { pIn: P[0], pOut: P[0], cutIn: 1, cutOut: 1, extraIn: [], extraOut: [], sharp: false };
  const knot = (kind: Knot['kind'], i: number, alpha = 0): Knot => ({
    kind,
    i,
    alpha,
    res: [blank, blank],
    hasAlt: false,
    radius: 3,
    id: -1,
  });
  const minKeep = Math.round(LINE_MIN_PX / H / 2);

  /** How far a line gives way to the curve it flows into, in points. */
  const backoff = (idx: number, dir: 1 | -1, room: number, linePts: number): number => {
    const step = clamp(Math.floor(room / 3), 1, 4);
    if (room < 3) return 0;
    const r = circumradius(Sat(idx + dir * step), Sat(idx + dir * 2 * step), Sat(idx + dir * 3 * step));
    const s = Number.isFinite(r) ? Math.sqrt(2 * r * 0.7 * T) : 3;
    return clamp(Math.round(clamp(s, 0, 3) / H), 0, Math.max(0, linePts - minKeep));
  };

  if (lines.length > 0) {
    const L = lines.length;
    // Backoff trims a line's support, so work on copies.
    const ls = lines.map((l) => ({ ...l }));
    for (let j = 0; j < L; j++) {
      const A = ls[j];
      const B = ls[(j + 1) % L];
      const b = A.b;
      const a2 = j + 1 < L ? B.a : B.a + n;
      segs.push({ kind: 'line', line: A });
      const cs = cornerList.filter((c) => inside(c.i, b - 2, a2 + 2, n)).map((c) => ({ ...c, i: unwrapNear(c.i, b, n) }));
      cs.sort((p, q) => p.i - q.i);
      const gap = a2 - b;
      const turn = Math.abs(signedAngle({ x: A.dx, y: A.dy }, { x: B.dx, y: B.dy }));

      if (L > 1 && cs.length <= 1 && gap <= 8 && turn > (10 * Math.PI) / 180) {
        // Two lines meeting: one corner between them.
        const kn = knot('corner', cs[0]?.i ?? Math.round((b + a2) / 2), cs[0]?.alpha ?? turn);
        // Two lines with no corner found between them meet in a small curve.
        kn.roundOnly = cs.length === 0;
        ends.push(kn);
        continue;
      }

      // A curved stretch between the two lines.
      const first = cs[0];
      const last = cs[cs.length - 1];
      const startsAtCorner = first !== undefined && first.i - b <= 4;
      const endsAtCorner = last !== undefined && a2 - last.i <= 4 && !(startsAtCorner && last === first);
      const inner = cs.filter((c) => !(startsAtCorner && c === first) && !(endsAtCorner && c === last));

      const stretchKnots: Knot[] = [];
      if (startsAtCorner) stretchKnots.push(knot('corner', first.i, first.alpha));
      else {
        const back = backoff(b, 1, gap, A.b - A.a);
        A.b -= back;
        stretchKnots.push(knot('smooth', A.b));
      }
      for (const c of inner) stretchKnots.push(knot('corner', c.i, c.alpha));
      if (endsAtCorner) stretchKnots.push(knot('corner', last.i, last.alpha));
      else {
        const back = backoff(a2, -1, gap, B.b - B.a);
        if (j + 1 < L) B.a += back;
        else ls[0].a += back;
        stretchKnots.push(knot('smooth', a2 + back));
      }
      ends.push(stretchKnots[0]);
      for (let k = 1; k < stretchKnots.length; k++) {
        segs.push({ kind: 'curve', i0: stretchKnots[k - 1].i, i1: stretchKnots[k].i });
        ends.push(stretchKnots[k]);
      }
    }
  } else {
    const m = cornerList.length;
    for (let k = 0; k < m; k++) {
      const c0 = cornerList[k];
      const c1 = cornerList[(k + 1) % m];
      segs.push({ kind: 'curve', i0: c0.i, i1: k + 1 < m ? c1.i : c1.i + n });
      ends.push(knot('corner', c1.i, c1.alpha));
    }
  }

  const K = segs.length;
  const startKnot = (k: number) => ends[(k - 1 + K) % K];

  // A short straight edge between two corners is a line too — just one too
  // short for the line finder (the foot of a serif, the end of a stroke).
  for (let k = 0; k < K; k++) {
    const seg = segs[k];
    if (seg.kind !== 'curve') continue;
    if (startKnot(k).kind !== 'corner' || ends[k].kind !== 'corner') continue;
    const span = seg.i1 - seg.i0;
    if (span > 12 || span < 3) continue;
    const pad = span >= 7 ? 2 : 1;
    const a = seg.i0 + pad;
    const b = seg.i1 - pad;
    if (b - a < 1) continue;
    const f = tr.fit(a, b);
    const dev = deviation(tr, f, a, b);
    if (dev.max > 0.5 * T) continue;
    snapAxis(f, (b - a) * H, T);
    segs[k] = { kind: 'line', line: { ...f, a, b } };
  }

  // Each knot's two readings.
  for (let k = 0; k < K; k++) {
    const kn = ends[k];
    const prev = segs[k];
    const next = segs[(k + 1) % K];
    if (kn.kind === 'smooth') resolveSmooth(kn, prev, next, Pat);
    else resolveCorner(kn, prev, next, Pat, Sat, T, n);
  }

  return { P, S, T, segs, ends, polygon: false };
}

function inside(i: number, a: number, b: number, n: number): boolean {
  if (b < a) return false;
  const k = ((((i - a) % n) + n) % n) + a;
  return k <= b;
}

/** The copy of index `i` (mod n) that lies at or just after `near − 2`. */
function unwrapNear(i: number, near: number, n: number): number {
  const base = near - 2;
  return ((((i - base) % n) + n) % n) + base;
}

function resolveSmooth(kn: Knot, prev: Seg, next: Seg, Pat: (i: number) => Point): void {
  const line = prev.kind === 'line' ? prev.line : next.kind === 'line' ? next.line : null;
  const J = line ? projectOn(line, Pat(kn.i)) : Pat(kn.i);
  const res: Res = { pIn: J, pOut: J, cutIn: 1, cutOut: 1, extraIn: [], extraOut: [], sharp: false, slide: line ?? undefined };
  if (line && prev.kind === 'line') res.tanOut = { x: line.dx, y: line.dy };
  if (line && next.kind === 'line') res.tanIn = { x: -line.dx, y: -line.dy };
  kn.res = [res, res];
}

function resolveCorner(
  kn: Knot,
  prev: Seg,
  next: Seg,
  Pat: (i: number) => Point,
  Sat: (i: number) => Point,
  T: number,
  n: number,
): void {
  const i = kn.i;
  const apex = Pat(i);
  // The sharper the corner, the further antialiasing eats into it.
  const phi = Math.PI - Math.min(Math.PI, Math.abs(kn.alpha));
  const trimPx = clamp(0.6 + 0.3 / Math.tan(Math.max(phi, 0.2) / 2), 1, 4);
  const tmax = 2 + 3 * trimPx;
  kn.radius = 2 + trimPx;

  // ── the reading as NOT a corner: the outline runs smoothly through ──
  let traced: Res;
  if (prev.kind === 'line' && next.kind === 'line') {
    const eA = projectOn(prev.line, Pat(prev.line.b));
    const sB = projectOn(next.line, Pat(next.line.a));
    let fillet: Bezier | null = null;
    if (dist(eA, sB) > 0.05) {
      const pts: Point[] = [eA];
      const from = prev.line.b + 1;
      const to = unwrapNear(next.line.a, from, n) - 1;
      for (let k = from; k <= to && k - from < 64; k++) pts.push(Pat(k));
      pts.push(sB);
      const out: Bezier[] = [];
      fitCubic(pts, { x: prev.line.dx, y: prev.line.dy }, { x: -next.line.dx, y: -next.line.dy }, 1e9, out);
      fillet = out[0] ?? null;
    }
    traced = { pIn: eA, pOut: sB, fillet, cutIn: 1, cutOut: 1, extraIn: [], extraOut: [], sharp: false };
  } else if (prev.kind === 'line' || next.kind === 'line') {
    // A curve flowing out of (or into) a line: tangent to it.
    const line = prev.kind === 'line' ? prev.line : (next as { line: Line }).line;
    const J = projectOn(line, apex);
    traced = { pIn: J, pOut: J, cutIn: 1, cutOut: 1, extraIn: [], extraOut: [], sharp: false, slide: line };
    if (prev.kind === 'line') traced.tanOut = { x: line.dx, y: line.dy };
    else traced.tanIn = { x: -line.dx, y: -line.dy };
  } else {
    // Two curves: one tangent shared by both, so the join has no kink.
    const t = norm(sub(Sat(i + 2), Sat(i - 2)));
    // The join sits on the smoothed outline, like the points either side of
    // it — the raw point would be a bump a tenth of a pixel high.
    const a = Sat(i - 1);
    const b = Sat(i + 1);
    const V = { x: 0.5 * apex.x + 0.25 * (a.x + b.x), y: 0.5 * apex.y + 0.25 * (a.y + b.y) };
    traced = { pIn: V, pOut: V, cutIn: 1, cutOut: 1, extraIn: [], extraOut: [], sharp: false };
    if (len(t) > 0) {
      traced.tanIn = mul(t, -1);
      traced.tanOut = t;
    }
  }

  // ── the reading as a true corner: both sides continued until they cross ──
  let sharp: Res | null = null;
  const g = Math.round(trimPx / H);

  const side = (seg: Seg, dir: 1 | -1): { poly: Point[] | null; cut: number; line: boolean } => {
    if (seg.kind === 'line') {
      const l = seg.line;
      const E = projectOn(l, Pat(dir === 1 ? l.b : l.a));
      const u = { x: l.dx * dir, y: l.dy * dir };
      return { poly: [add(E, mul(u, -0.75)), add(E, mul(u, tmax))], cut: 0, line: true };
    }
    // Points of the curve available on this side of the corner.
    const span = seg.i1 - seg.i0;
    let cut = g;
    if (span - cut < 4) cut = Math.max(1, span - 4);
    const count = Math.min(12, span - cut);
    if (count < 3) return { poly: null, cut, line: false };
    const clean: Point[] = [];
    // Ordered far → near, so the last point is the one next to the corner.
    for (let k = count - 1; k >= 0; k--) clean.push(Sat(i - dir * (cut + k)));
    return { poly: extrapolate(clean, tmax, T), cut, line: false };
  };

  const A = side(prev, 1);
  const B = side(next, -1);
  if (!kn.roundOnly && A.poly && B.poly) {
    const hit = intersectPolys(A.poly, B.poly);
    if (hit && dist(hit.p, apex) <= 1.2 + 2.2 * trimPx) {
      const outA = norm(sub(A.poly[hit.ia + 1], A.poly[hit.ia]));
      const outB = norm(sub(B.poly[hit.ib + 1], B.poly[hit.ib]));
      // Nearly parallel sides have no trustworthy crossing.
      if (Math.abs(cross(outA, outB)) > Math.sin((6 * Math.PI) / 180)) {
        const extraIn: Point[] = [];
        const extraOut: Point[] = [];
        if (!A.line) for (let k = 2; k < A.poly.length && k * 0.25 < hit.ta - 0.3; k += 2) extraIn.push(A.poly[k]);
        if (!B.line) {
          for (let k = 2; k < B.poly.length && k * 0.25 < hit.tb - 0.3; k += 2) extraOut.push(B.poly[k]);
          extraOut.reverse();
        }
        sharp = {
          pIn: hit.p,
          pOut: hit.p,
          cutIn: A.line ? 1 : A.cut,
          cutOut: B.line ? 1 : B.cut,
          extraIn,
          extraOut,
          tanIn: A.line ? undefined : mul(outA, -1),
          tanOut: B.line ? undefined : mul(outB, -1),
          sharp: true,
        };
      }
    }
  }

  kn.res = [sharp ?? traced, traced];
  kn.hasAlt = sharp !== null;
}

// ─── 4 · drawing a loop ──────────────────────────────────────────────────────

const bez = (b: Bezier) => `C${pt(b[1])} ${pt(b[2])} ${pt(b[3])}`;

/** A circular arc as cubic Béziers, each a quarter turn at most. */
function arcBeziers(c: Circle, theta0: number, sweep: number, start: Point, end: Point): Bezier[] {
  const pieces = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 2) - 1e-9));
  const d = sweep / pieces;
  const k = (4 / 3) * Math.tan(d / 4) * c.r;
  const out: Bezier[] = [];
  for (let j = 0; j < pieces; j++) {
    const a0 = theta0 + j * d;
    const a1 = a0 + d;
    const p0 = { x: c.cx + c.r * Math.cos(a0), y: c.cy + c.r * Math.sin(a0) };
    const p3 = { x: c.cx + c.r * Math.cos(a1), y: c.cy + c.r * Math.sin(a1) };
    const t0 = { x: -Math.sin(a0), y: Math.cos(a0) };
    const t1 = { x: -Math.sin(a1), y: Math.cos(a1) };
    out.push([p0, add(p0, mul(t0, k)), sub(p3, mul(t1, k)), p3]);
  }
  // Land exactly on the neighbours' points (they are within tolerance).
  const first = out[0];
  const dStart = sub(start, first[0]);
  first[0] = start;
  first[1] = add(first[1], dStart);
  const lastB = out[out.length - 1];
  const dEnd = sub(end, lastB[3]);
  lastB[3] = end;
  lastB[2] = add(lastB[2], dEnd);
  return out;
}

/** Signed angle the points sweep around a centre; `null` if they double back. */
function sweepAround(c: Circle, pts: readonly Point[]): number | null {
  let total = 0;
  let abs = 0;
  let prev = Math.atan2(pts[0].y - c.cy, pts[0].x - c.cx);
  for (let k = 1; k < pts.length; k++) {
    const a = Math.atan2(pts[k].y - c.cy, pts[k].x - c.cx);
    let d = a - prev;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    total += d;
    abs += Math.abs(d);
    prev = a;
  }
  return Math.abs(total) >= 0.95 * abs ? total : null;
}

function estimateTangent(data: readonly Point[], fromStart: boolean): Point {
  const k = Math.min(data.length - 1, 4);
  return fromStart
    ? norm(sub(data[k], data[0]))
    : norm(sub(data[data.length - 1 - k], data[data.length - 1]));
}

interface RunFit {
  d: string;
  /** Where the run really starts and ends (a tangent point may have slid). */
  start: Point;
  end: Point;
}

/** One run of curve between two knots: a line, an arc, or Béziers. */
function fitRun(
  data: Point[],
  t1: Point | undefined,
  t2: Point | undefined,
  T: number,
  stats: ShapeStats,
  slideStart?: LineFit,
  slideEnd?: LineFit,
): RunFit {
  const n = data.length;
  const start = data[0];
  const end = data[n - 1];
  const done = (d: string, s = start, e = end): RunFit => ({ d, start: s, end: e });
  if (n < 2) return done('');
  // A tangent handed in from a continuation is trusted only while it agrees
  // with the points it is a tangent TO. One that points across them (a
  // continuation built from too few points) is what makes a hook.
  const agree = (given: Point | undefined, seen: Point): Point => {
    if (!given) return seen;
    return dot(given, seen) > Math.cos((70 * Math.PI) / 180) ? given : seen;
  };
  const a1 = agree(t1, estimateTangent(data, true));
  const a2 = agree(t2, estimateTangent(data, false));
  const chord = sub(end, start);
  const L = len(chord);
  if (n === 2 || L < 1e-6) {
    if (L < 1e-6 && n > 2) {
      // A run that returns to where it began (a teardrop): Béziers only.
      const curves: Bezier[] = [];
      fitCubic(data, a1, a2, T, curves);
      stats.curves += curves.length;
      return done(curves.map(bez).join(''));
    }
    stats.lines++;
    return done(`L${pt(end)}`);
  }

  // Straight?
  const u = mul(chord, 1 / L);
  let bow = 0;
  for (const p of data) bow = Math.max(bow, Math.abs(cross(sub(p, start), u)));
  const along = (t: Point) => Math.abs(cross(t, u)) < Math.sin((10 * Math.PI) / 180) && dot(t, u) > 0;
  if (bow <= 0.5 * T && along(a1) && along(mul(a2, -1))) {
    stats.lines++;
    return done(`L${pt(end)}`);
  }

  // An arc of a circle?
  if (n >= 8) {
    // Where the run grows out of a line, its first points may still be ON the
    // line (the join is only known to about a pixel). The circle is read from
    // the part that is surely curve, and the join is then placed exactly.
    const q0 = slideStart ? Math.floor(n * 0.2) : 0;
    const q1 = slideEnd ? Math.floor(n * 0.2) : 0;
    const core = data.slice(q0, n - q1);
    const c = core.length >= 6 ? fitCircle(core) : null;
    if (c && c.r < 2000 && c.r > 1 && circleResidual(c, core) <= roundTolerance(c.r, T)) {
      const sweep = sweepAround(c, core);
      if (sweep !== null && Math.abs(sweep) >= 0.3) {
        const s = Math.sign(sweep);
        const centre = { x: c.cx, y: c.cy };
        const tanAt = (p: Point): Point => {
          const r = norm({ x: p.x - c.cx, y: p.y - c.cy });
          return { x: -r.y * s, y: r.x * s };
        };
        const limit = Math.sin((5 * Math.PI) / 180);
        // An arc growing out of a line touches it at ONE point: the foot of
        // the perpendicular from the arc's centre. A free end must simply lie
        // on the circle and leave it in the right direction.
        const endpoint = (line: LineFit | undefined, near: Point, t: Point | undefined, back: boolean): Point | null => {
          if (line) {
            const foot = projectOn(line, centre);
            return dist(foot, near) <= 4 && Math.abs(dist(foot, centre) - c.r) <= 0.6 * T ? foot : null;
          }
          if (Math.abs(dist(near, centre) - c.r) > 0.6 * T) return null;
          if (!t) return near;
          const tg = tanAt(near);
          return Math.abs(cross(tg, t)) < limit && dot(tg, t) * (back ? -1 : 1) > 0 ? near : null;
        };
        const s0 = endpoint(slideStart, start, t1, false);
        const e0 = endpoint(slideEnd, end, t2, true);
        if (s0 && e0) {
          const th0 = Math.atan2(s0.y - c.cy, s0.x - c.cx);
          const th1 = Math.atan2(e0.y - c.cy, e0.x - c.cx);
          let sw = th1 - th0;
          while (s > 0 && sw <= 0) sw += 2 * Math.PI;
          while (s < 0 && sw >= 0) sw -= 2 * Math.PI;
          if (Math.abs(sw) >= 0.3 && Math.abs(sw) <= 6.1 && Math.abs(Math.abs(sw) - Math.abs(sweep)) < 1.2) {
            const arcs = arcBeziers(c, th0, sw, s0, e0);
            stats.arcs++;
            stats.curves += arcs.length;
            return done(arcs.map(bez).join(''), s0, e0);
          }
        }
      }
    }
  }

  const curves: Bezier[] = [];
  fitCubic(data, a1, a2, T, curves);
  stats.curves += curves.length;
  return done(curves.map(bez).join(''));
}

/** A loop with no corner and no line: a circle if it is one, else one smooth curve. */
function closedSmooth(model: LoopModel, stats: ShapeStats): string {
  const { P, S, T } = model;
  if (P.length < 3) return '';
  if (P.length >= 8) {
    const c = fitCircle(P);
    // A small dot is a circle to within the antialiasing's own wobble; a big
    // one to within the flat pieces its exporter drew it in.
    const tol = c ? (c.r < 8 ? Math.max(0.6 * T, 0.11) : roundTolerance(c.r, T)) : 0;
    if (c && c.r > 0.75 && circleResidual(c, P) <= tol) {
      const start = { x: c.cx + c.r, y: c.cy };
      const arcs = arcBeziers(c, 0, 2 * Math.PI, start, start);
      stats.circles++;
      stats.curves += arcs.length;
      return `M${pt(start)}` + arcs.map(bez).join('') + 'Z';
    }
  }
  const run = [...S, S[0]];
  const m = run.length - 1;
  const k = Math.min(4, Math.max(1, m - 1));
  const shared = norm(sub(run[Math.min(k, m - 1)], run[Math.max(1, m - k)]));
  const curves: Bezier[] = [];
  fitCubic(run, shared, mul(shared, -1), T, curves);
  stats.curves += curves.length;
  return `M${pt(run[0])}` + curves.map(bez).join('') + 'Z';
}

function polygonLoop(model: LoopModel, stats: ShapeStats): string {
  const { P, T } = model;
  const n = P.length;
  if (n < 3) return '';
  let far = 1;
  let best = 0;
  for (let i = 1; i < n; i++) {
    const d = dist(P[0], P[i]);
    if (d > best) {
      best = d;
      far = i;
    }
  }
  const a = simplifyLine(P.slice(0, far + 1), T);
  const b = simplifyLine([...P.slice(far), P[0]], T);
  const v = [...a.slice(0, -1), ...b.slice(0, -1)];
  if (v.length < 3) return '';
  stats.lines += v.length;
  return `M${pt(v[0])}` + v.slice(1).map((p) => `L${pt(p)}`).join('') + 'Z';
}

function emitLoop(model: LoopModel, choice: (id: number) => number, stats: ShapeStats): string {
  if (model.polygon) return polygonLoop(model, stats);
  const { segs, ends, S, T } = model;
  const K = segs.length;
  if (K === 0) return closedSmooth(model, stats);
  const n = S.length;
  const Sat = (i: number) => S[((i % n) + n) % n];
  const res = ends.map((kn) => kn.res[kn.hasAlt ? (choice(kn.id) ? 1 : 0) : 0]);
  // Where each knot ends up; a smooth join may slide to its tangent point.
  const pin = res.map((r) => r.pIn);
  const pout = res.map((r) => r.pOut);

  // 1 · the curves, which settle where the smooth joins are.
  const runs: (RunFit | null)[] = segs.map(() => null);
  for (let k = 0; k < K; k++) {
    const seg = segs[k];
    if (seg.kind !== 'curve') continue;
    const ka = (k - 1 + K) % K;
    const A = res[ka];
    const B = res[k];
    const data: Point[] = [A.pOut, ...A.extraOut];
    for (let i = seg.i0 + A.cutOut; i <= seg.i1 - B.cutIn; i++) data.push(Sat(i));
    data.push(...B.extraIn, B.pIn);
    const run = fitRun(data, A.tanOut, B.tanIn, T, stats, A.slide, B.slide);
    runs[k] = run;
    if (A.slide) {
      pin[ka] = run.start;
      pout[ka] = run.start;
    }
    if (B.slide) {
      pin[k] = run.end;
      pout[k] = run.end;
    }
  }

  // 2 · stitched together.
  let d = `M${pt(pout[K - 1])}`;
  for (let k = 0; k < K; k++) {
    const seg = segs[k];
    const B = res[k];
    if (seg.kind === 'line') {
      if (dist(pout[(k - 1 + K) % K], pin[k]) > 1e-3) {
        d += `L${pt(pin[k])}`;
        stats.lines++;
      }
    } else {
      d += runs[k]!.d;
    }
    const kn = ends[k];
    if (kn.kind === 'corner') {
      if (B.sharp) stats.corners++;
      else if (kn.hasAlt || B.fillet !== undefined) stats.rounded++;
      else stats.corners++;
    }
    if (B.fillet !== undefined && dist(pin[k], pout[k]) > 1e-3) {
      d += B.fillet ? bez([pin[k], B.fillet[1], B.fillet[2], pout[k]]) : `L${pt(pout[k])}`;
      if (B.fillet) stats.curves++;
    }
  }
  return d + 'Z';
}

// ─── 5 · a whole layer ───────────────────────────────────────────────────────

export interface FieldModel {
  /** Corners with two readings, in the order `choice` indexes them. */
  knots: KnotInfo[];
  loops: number;
  /** Path data for the layer; `choice[k]` = 1 picks knot k's rounded reading. */
  emit(choice?: Uint8Array): { d: string; stats: ShapeStats };
}

export function analyseField(
  values: ArrayLike<number>,
  width: number,
  height: number,
  opts: OutlineOptions,
  /** Pixels this layer cannot be seen in; its outline there is only tidied. */
  hidden?: Uint8Array,
): FieldModel {
  const isHidden = hidden
    ? (p: Point) => {
        const x = Math.min(width - 1, Math.max(0, Math.floor(p.x)));
        const y = Math.min(height - 1, Math.max(0, Math.floor(p.y)));
        return hidden[y * width + x] === 1;
      }
    : undefined;
  // A real coverage field is read exactly (`signedField`); a hard 0/1 mask
  // has no coverage to read, so it is softened into a slope instead.
  const soft = (opts.smoothing ?? 0) > 0;
  const field = soft ? softenMask(values, width, height, opts.smoothing) : signedField(values, width, height);
  const loops = marchingSquares(field, width + 2, height + 2, soft ? 0.5 : 0).filter(
    (l) => Math.abs(signedArea(l)) >= opts.minArea,
  );
  const models: LoopModel[] = [];
  const knots: KnotInfo[] = [];
  for (const loop of loops) {
    let model: LoopModel;
    try {
      model = analyseLoop(loop, opts, isHidden);
    } catch {
      // Never lose a shape to an analysis failure: fall back to one smooth curve.
      const P = resampleLoop(loop, H);
      model = { P, S: P, T: opts.maxError, segs: [], ends: [], polygon: opts.polygon };
    }
    for (const kn of model.ends) {
      if (!kn.hasAlt) continue;
      kn.id = knots.length;
      const p = model.P[((kn.i % model.P.length) + model.P.length) % model.P.length];
      knots.push({ x: p.x, y: p.y, radius: kn.radius });
    }
    models.push(model);
  }
  return {
    knots,
    loops: models.length,
    emit(choice) {
      const stats = emptyStats();
      const pick = (id: number) => (choice ? choice[id] : 0);
      let d = '';
      for (const model of models) {
        let part: string;
        try {
          part = emitLoop(model, pick, stats);
        } catch {
          part = closedSmooth({ ...model, segs: [], ends: [] }, stats);
        }
        if (part && !part.includes('NaN')) d += part;
      }
      stats.nodes = (d.match(/[MLC]/g) ?? []).length;
      return { d, stats };
    },
  };
}

/** A whole layer with every corner read as sharp. */
export function traceField(values: ArrayLike<number>, width: number, height: number, opts: OutlineOptions) {
  const model = analyseField(values, width, height, opts);
  const { d, stats } = model.emit();
  return { d, loops: model.loops, stats };
}

/** A hard 0/1 mask: softened first, so its staircase becomes a slope. */
export function traceMask(mask: Uint8Array, width: number, height: number, opts: OutlineOptions) {
  return traceField(mask, width, height, { ...opts, smoothing: opts.smoothing ?? 2 });
}
