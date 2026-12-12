/**
 * Things a mark needs that plain booleans do not give: softened corners, the
 * separate islands of a drawing, where two outlines cross.
 *
 * Paper.js has no offset, so "soften" cannot be grow-then-shrink. Corners are
 * found on the outline and each is replaced by an arc tangent to both sides —
 * which is also what a designer does by hand, and it leaves every other anchor
 * exactly where it was.
 */
import { path, none, type Pt, type Shape } from '../core/geo';

interface PPoint { x: number; y: number }
interface PCurve {
  length: number;
  point1: PPoint; point2: PPoint; handle1: PPoint; handle2: PPoint;
  getPart(from: number, to: number): PCurve;
  getTimeAt(offset: number): number;
  getTangentAtTime(t: number): PPoint;
}
interface PPath { curves: PCurve[]; closed: boolean; area: number; clockwise: boolean; pathData: string; bounds: { x: number; y: number; width: number; height: number }; contains(p: PPoint): boolean; segments: Array<{ point: PPoint }> }
interface PLoc { point: PPoint }

const kids = (s: Shape): PPath[] => {
  const item = s.item as unknown as { children?: PPath[] } & PPath;
  return item.children?.length ? item.children : item.curves ? [item] : [];
};
const f = (v: number): string => String(Math.round(v * 1000) / 1000);

export type CornerKind = 'all' | 'convex' | 'concave';

/**
 * Rounds the corners of an outline with radius `r`. `convex` are the corners
 * that point out of the ink, `concave` the ones that point into it (the joins).
 */
export function roundCorners(shape: Shape, r: number, which: CornerKind = 'all', minTurn = 18): Shape {
  if (r <= 0.05 || shape.empty) return shape;
  let d = '';
  for (const p of kids(shape)) d += roundOne(p, r, which, minTurn);
  return d ? path(d) : shape;
}

function roundOne(p: PPath, r: number, which: CornerKind, minTurn: number): string {
  const C = p.curves.filter((c) => c.length > 1e-6);
  const n = C.length;
  if (n < 2 || !p.closed) return p.pathData;
  const tin: PPoint[] = [], tout: PPoint[] = [], turn: number[] = [], want: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = C[(i + n - 1) % n].getTangentAtTime(1), b = C[i].getTangentAtTime(0);
    tin.push(a); tout.push(b);
    const cross = a.x * b.y - a.y * b.x, dot = a.x * b.x + a.y * b.y;
    const ang = Math.abs(Math.atan2(cross, dot));
    // Ink is on the right of travel for outer and hole contours alike once a shape is oriented
    // (outer clockwise, holes counter-clockwise), so a right turn always points out of the ink.
    const isConvex = cross > 0;
    const ok = ang > (minTurn * Math.PI) / 180 && (which === 'all' || (which === 'convex') === isConvex);
    turn.push(Math.min(ang, (165 * Math.PI) / 180));
    want.push(ok ? r * Math.tan(Math.min(ang, (165 * Math.PI) / 180) / 2) : 0);
  }
  // A curve gives each of its corners at most half of itself.
  const trim: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!want[i]) { trim.push(0); continue; }
    const prev = (i + n - 1) % n;
    const capPrev = C[prev].length * (want[prev] ? 0.5 : 0.96), capNext = C[i].length * (want[(i + 1) % n] ? 0.5 : 0.96);
    trim.push(Math.min(want[i], capPrev, capNext));
  }
  const parts = C.map((c, i) => {
    const a = trim[i], b = trim[(i + 1) % n];
    if (!a && !b) return c;
    const t0 = a ? c.getTimeAt(a) : 0, t1 = b ? c.getTimeAt(c.length - b) : 1;
    return c.getPart(t0 ?? 0, t1 ?? 1);
  });
  let d = `M${f(parts[0].point1.x)} ${f(parts[0].point1.y)}`;
  for (let i = 0; i < n; i++) {
    const c = parts[i];
    const straight = Math.abs(c.handle1.x) + Math.abs(c.handle1.y) + Math.abs(c.handle2.x) + Math.abs(c.handle2.y) < 1e-6;
    if (Math.hypot(c.point2.x - c.point1.x, c.point2.y - c.point1.y) > 1e-4 || !straight) {
      d += straight
        ? `L${f(c.point2.x)} ${f(c.point2.y)}`
        : `C${f(c.point1.x + c.handle1.x)} ${f(c.point1.y + c.handle1.y)} ${f(c.point2.x + c.handle2.x)} ${f(c.point2.y + c.handle2.y)} ${f(c.point2.x)} ${f(c.point2.y)}`;
    }
    const j = (i + 1) % n;
    if (trim[j]) {
      const reach = trim[j] / Math.tan(turn[j] / 2);
      const h = (4 / 3) * Math.tan(turn[j] / 4) * reach;
      const q = parts[j].point1;
      d += `C${f(c.point2.x + tin[j].x * h)} ${f(c.point2.y + tin[j].y * h)} ${f(q.x - tout[j].x * h)} ${f(q.y - tout[j].y * h)} ${f(q.x)} ${f(q.y)}`;
    }
  }
  return `${d}Z`;
}

/** A closed polygon as path data, each corner with its own radius. Same construction as `geo.poly`. */
export function roundedLoop(pts: Pt[], radii: number[]): string {
  const L = pts.length;
  let d = '';
  for (let i = 0; i < L; i++) {
    const p = pts[i], a = pts[(i + L - 1) % L], b = pts[(i + 1) % L];
    const va: Pt = [a[0] - p[0], a[1] - p[1]], vb: Pt = [b[0] - p[0], b[1] - p[1]];
    const la = Math.hypot(va[0], va[1]) || 1, lb = Math.hypot(vb[0], vb[1]) || 1;
    const cos = Math.max(-1, Math.min(1, (va[0] * vb[0] + va[1] * vb[1]) / (la * lb)));
    const half = Math.acos(cos) / 2;
    const rad = radii[i] ?? 0;
    const pr = radii[(i + L - 1) % L] ?? 0, nr = radii[(i + 1) % L] ?? 0;
    // Two rounded corners share an edge between them; one alone may take nearly all of it.
    const t = rad > 0 ? Math.min(rad / Math.tan(half || 1e-6), la * (pr > 0 ? 0.5 : 0.98), lb * (nr > 0 ? 0.5 : 0.98)) : 0;
    const rr = t * Math.tan(half);
    const s: Pt = [p[0] + (va[0] / la) * t, p[1] + (va[1] / la) * t];
    const e: Pt = [p[0] + (vb[0] / lb) * t, p[1] + (vb[1] / lb) * t];
    const sweep = va[0] * vb[1] - va[1] * vb[0] < 0 ? 1 : 0;
    d += `${i ? 'L' : 'M'}${f(s[0])} ${f(s[1])}`;
    if (rr > 0.01) d += `A${f(rr)} ${f(rr)} 0 0 ${sweep} ${f(e[0])} ${f(e[1])}`;
  }
  return `${d}Z`;
}

/** The separate pieces of ink, largest first, each with its own holes. */
export function islands(shape: Shape): Shape[] {
  const all = kids(shape);
  if (all.length <= 1) return shape.empty ? [] : [shape];
  const big = all.reduce((a, k) => (Math.abs(k.area) > Math.abs(a.area) ? k : a));
  const sign = Math.sign(big.area);
  const outers = all.filter((k) => Math.sign(k.area) === sign && Math.abs(k.area) > 0.5);
  const holes = all.filter((k) => Math.sign(k.area) !== sign);
  return outers
    .sort((a, b) => Math.abs(b.area) - Math.abs(a.area))
    .map((o) => {
      const mine = holes.filter((h) => {
        const b = h.bounds, ob = o.bounds;
        if (b.x < ob.x - 0.01 || b.y < ob.y - 0.01 || b.x + b.width > ob.x + ob.width + 0.01 || b.y + b.height > ob.y + ob.height + 0.01) return false;
        return o.contains(h.segments[0].point);
      });
      return path(o.pathData + mine.map((h) => h.pathData).join(''));
    });
}

/** Where two outlines cross. */
export function crossings(a: Shape, b: Shape): Pt[] {
  const locs = (a.item as unknown as { getIntersections(o: unknown): PLoc[] }).getIntersections(b.item);
  return locs.map((l) => [l.point.x, l.point.y] as Pt);
}

/** Scales a drawing so its long side is `size` and centres it in a `size` box. Companions move with it. */
export function fitBox(main: Shape, size = 100, companions: Shape[] = []): { main: Shape; companions: Shape[]; width: number; height: number } {
  const b = main.box;
  if (main.empty || !b.w || !b.h) return { main: none(), companions: [], width: 0, height: 0 };
  const k = size / Math.max(b.w, b.h);
  const dx = size / 2 - b.cx, dy = size / 2 - b.cy;
  const tf = (s: Shape) => (s.empty ? s : s.scale(k, k, b.cx, b.cy).move(dx, dy));
  return { main: tf(main), companions: companions.map(tf), width: b.w * k, height: b.h * k };
}
