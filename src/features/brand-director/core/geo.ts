/**
 * Geometry — real shapes with real booleans.
 *
 * A mark here is ONE compound path, never a stack of masks: `recolorSvg`
 * repaints every fill in a logo, so a mark whose negative space was a white
 * shape or a mask would fill itself in the first time it was recoloured.
 * Subtraction has to be geometry. Paper.js does the booleans because it keeps
 * curves as curves — the file a customer opens in Illustrator has the handful
 * of anchor points a designer would have drawn.
 *
 * Pure and headless: no DOM, no canvas. The same code runs in the browser, in
 * Vitest and in the contact-sheet script.
 */
import { restoreCanvas } from './paperEnv';
import paperCore from 'paper/dist/paper-core';

type Paper = typeof import('paper');
const paper = ((paperCore as unknown as { default?: Paper }).default ?? paperCore) as unknown as Paper;
const scope = new paper.PaperScope();
scope.setup(new scope.Size(100, 100));
restoreCanvas();

/** `area` exists on every path item; the published types only give it to some. */
type Item = paper.PathItem & { readonly area: number };
export type Pt = [number, number];
export interface Box { x: number; y: number; w: number; h: number; cx: number; cy: number }

const rad = (deg: number) => (deg * Math.PI) / 180;
/** Point on a circle. 0° points right, 90° points DOWN (screen space). */
export const polar = (cx: number, cy: number, r: number, deg: number): Pt => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];
const n = (v: number) => Number(v.toFixed(3));

/** An immutable shape. Every method returns a new one. */
export class Shape {
  constructor(readonly item: Item) {}

  private with(fn: (i: Item) => void): Shape {
    scope.activate();
    const c = this.item.clone({ insert: false }) as Item;
    fn(c);
    return new Shape(c);
  }
  get empty(): boolean {
    return this.item.isEmpty() || Math.abs(this.item.area) < 1e-3;
  }
  get box(): Box {
    const b = this.item.bounds;
    return { x: b.x, y: b.y, w: b.width, h: b.height, cx: b.center.x, cy: b.center.y };
  }
  get area(): number {
    return Math.abs(this.item.area);
  }
  /** Separate islands of ink (holes do not count). */
  get parts(): number {
    const kids = (this.item as paper.CompoundPath).children as paper.Path[] | undefined;
    if (!kids?.length) return this.empty ? 0 : 1;
    const sign = Math.sign(kids.reduce((a, k) => (Math.abs(k.area) > Math.abs(a.area) ? k : a)).area);
    return kids.filter((k) => Math.sign(k.area) === sign && Math.abs(k.area) > 0.5).length;
  }
  get anchors(): number {
    const kids = (this.item as paper.CompoundPath).children as paper.Path[] | undefined;
    return (kids?.length ? kids : [this.item as paper.Path]).reduce((s, k) => s + (k.segments?.length ?? 0), 0);
  }
  contains(x: number, y: number): boolean {
    return this.item.contains(new scope.Point(x, y));
  }
  add(...o: Shape[]): Shape {
    return o.reduce((a, b) => (b.empty ? a : a.empty ? b : bool(a, b, 'unite')), this as Shape);
  }
  cut(...o: Shape[]): Shape {
    return o.reduce((a, b) => (b.empty || a.empty ? a : bool(a, b, 'subtract')), this as Shape);
  }
  and(o: Shape): Shape {
    return bool(this, o, 'intersect');
  }
  /** Overlaps become holes — the cheapest figure/ground idea there is. */
  xor(...o: Shape[]): Shape {
    return o.reduce((a, b) => (b.empty ? a : bool(a, b, 'exclude')), this as Shape);
  }
  move(dx: number, dy: number): Shape {
    return this.with((i) => i.translate(new scope.Point(dx, dy)));
  }
  rotate(deg: number, cx = this.box.cx, cy = this.box.cy): Shape {
    return this.with((i) => i.rotate(deg, new scope.Point(cx, cy)));
  }
  scale(sx: number, sy = sx, cx = this.box.cx, cy = this.box.cy): Shape {
    return this.with((i) => i.scale(sx, sy, new scope.Point(cx, cy)));
  }
  skewX(deg: number, cx = this.box.cx, cy = this.box.cy): Shape {
    return this.with((i) => i.skew(new scope.Point(deg, 0), new scope.Point(cx, cy)));
  }
  flipX(cx = this.box.cx): Shape {
    return this.scale(-1, 1, cx, 0);
  }
  flipY(cy = this.box.cy): Shape {
    return this.scale(1, -1, 0, cy);
  }
  /** Scaled and centred into a box, keeping proportions. */
  fit(x: number, y: number, w: number, h: number): Shape {
    const b = this.box;
    const s = Math.min(w / (b.w || 1), h / (b.h || 1));
    return this.scale(s, s, b.cx, b.cy).move(x + w / 2 - b.cx, y + h / 2 - b.cy);
  }
  /** `count` copies turned around a centre. */
  around(count: number, cx = 50, cy = 50, start = 0): Shape[] {
    return Array.from({ length: count }, (_, i) => this.rotate(start + (360 / count) * i, cx, cy));
  }
  get d(): string {
    return this.item.pathData;
  }
}

function bool(a: Shape, b: Shape, op: 'unite' | 'subtract' | 'intersect' | 'exclude'): Shape {
  scope.activate();
  const r = a.item[op](b.item, { insert: false }) as Item;
  return new Shape(r);
}

const wrap = (i: Item): Shape => new Shape(i);
const ins = { insert: false };

export const none = (): Shape => {
  scope.activate();
  return wrap(new scope.CompoundPath({ ...ins }) as Item);
};
/** Any SVG path data. `nonzero` glyph outlines are normalised so booleans behave. */
export function path(d: string, reorient = true): Shape {
  scope.activate();
  const c = new scope.CompoundPath({ pathData: d, ...ins }) as paper.CompoundPath;
  if (reorient) c.reorient(true, true);
  return wrap(c);
}
/** Overlapping contours of a glyph merged into clean outlines. */
export function glyph(d: string): Shape {
  scope.activate();
  const c = new scope.CompoundPath({ pathData: d, fillRule: 'nonzero', ...ins }) as paper.CompoundPath;
  return wrap(c.unite(undefined as never, ins as never) as Item);
}
export const circle = (cx: number, cy: number, r: number): Shape => {
  scope.activate();
  return wrap(new scope.Path.Circle({ center: [cx, cy], radius: r, ...ins }) as Item);
};
export const ellipse = (cx: number, cy: number, rx: number, ry: number): Shape => {
  scope.activate();
  return wrap(new scope.Path.Ellipse({ center: [cx, cy], radius: [rx, ry], ...ins }) as Item);
};
export const rect = (x: number, y: number, w: number, h: number, r = 0): Shape => {
  scope.activate();
  return wrap(new scope.Path.Rectangle({ point: [x, y], size: [w, h], radius: Math.min(r, w / 2, h / 2), ...ins }) as Item);
};

/** A polygon; `r` rounds every corner, or per-corner with an array. */
export function poly(pts: Pt[], r: number | number[] = 0): Shape {
  const radius = (i: number) => (Array.isArray(r) ? r[i] ?? 0 : r);
  if (!Array.isArray(r) && r <= 0) return path(`M${pts.map((p) => p.map(n).join(' ')).join('L')}Z`);
  const L = pts.length;
  let d = '';
  for (let i = 0; i < L; i++) {
    const p = pts[i], a = pts[(i + L - 1) % L], b = pts[(i + 1) % L];
    const va: Pt = [a[0] - p[0], a[1] - p[1]], vb: Pt = [b[0] - p[0], b[1] - p[1]];
    const la = Math.hypot(...va) || 1, lb = Math.hypot(...vb) || 1;
    const cos = Math.max(-1, Math.min(1, (va[0] * vb[0] + va[1] * vb[1]) / (la * lb)));
    const half = Math.acos(cos) / 2;
    const t = Math.min(radius(i) / Math.tan(half || 1e-6), la / 2, lb / 2);
    const rr = t * Math.tan(half);
    const s: Pt = [p[0] + (va[0] / la) * t, p[1] + (va[1] / la) * t];
    const e: Pt = [p[0] + (vb[0] / lb) * t, p[1] + (vb[1] / lb) * t];
    const sweep = va[0] * vb[1] - va[1] * vb[0] < 0 ? 1 : 0;
    d += `${i ? 'L' : 'M'}${n(s[0])} ${n(s[1])}`;
    if (rr > 0.01) d += `A${n(rr)} ${n(rr)} 0 0 ${sweep} ${n(e[0])} ${n(e[1])}`;
  }
  return path(`${d}Z`);
}

export type Cap = 'butt' | 'round';

/** A slice of a ring, from a0 to a1 degrees clockwise. `ri` 0 gives a pie. */
export function sector(cx: number, cy: number, ro: number, ri: number, a0: number, a1: number, cap: Cap = 'butt'): Shape {
  const span = a1 - a0;
  if (span >= 359.99) return ri > 0 ? circle(cx, cy, ro).cut(circle(cx, cy, ri)) : circle(cx, cy, ro);
  const large = span > 180 ? 1 : 0;
  const [o0, o1] = [polar(cx, cy, ro, a0), polar(cx, cy, ro, a1)];
  const [i0, i1] = [polar(cx, cy, ri, a0), polar(cx, cy, ri, a1)];
  let s = path(
    ri > 0
      ? `M${o0}A${ro} ${ro} 0 ${large} 1 ${o1}L${i1}A${ri} ${ri} 0 ${large} 0 ${i0}Z`
      : `M${o0}A${ro} ${ro} 0 ${large} 1 ${o1}L${cx} ${cy}Z`,
  );
  if (cap === 'round' && ri > 0) {
    const m = (ro + ri) / 2, w = (ro - ri) / 2;
    s = s.add(circle(...polar(cx, cy, m, a0), w), circle(...polar(cx, cy, m, a1), w));
  }
  return s;
}
/** An arc drawn as a stroke of width `w` on radius `r`. */
export const arc = (cx: number, cy: number, r: number, w: number, a0: number, a1: number, cap: Cap = 'butt'): Shape =>
  sector(cx, cy, r + w / 2, Math.max(0, r - w / 2), a0, a1, cap);
export const ring = (cx: number, cy: number, r: number, w: number): Shape => circle(cx, cy, r + w / 2).cut(circle(cx, cy, r - w / 2));

export function line(x1: number, y1: number, x2: number, y2: number, w: number, cap: Cap = 'butt'): Shape {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const r = cap === 'round' ? w / 2 : 0;
  return rect(x1 - r, y1 - w / 2, len + r * 2, w, r).rotate(a, x1, y1);
}

/** A polyline with real joins. */
export function stroke(pts: Pt[], w: number, cap: Cap = 'butt', join: 'miter' | 'round' = 'miter', closed = false): Shape {
  const P = closed ? [...pts, pts[0]] : pts;
  const segs = P.slice(1).map((p, i) => line(P[i][0], P[i][1], p[0], p[1], w, 'butt'));
  let s = segs[0].add(...segs.slice(1));
  const inner = closed ? pts.map((_, i) => i) : pts.map((_, i) => i).slice(1, -1);
  for (const i of inner) {
    const a = pts[(i + pts.length - 1) % pts.length], p = pts[i], b = pts[(i + 1) % pts.length];
    if (join === 'round') {
      s = s.add(circle(p[0], p[1], w / 2));
      continue;
    }
    const u = norm([p[0] - a[0], p[1] - a[1]]), v = norm([b[0] - p[0], b[1] - p[1]]);
    const cross = u[0] * v[1] - u[1] * v[0];
    if (Math.abs(cross) < 1e-4) continue;
    const side = cross > 0 ? 1 : -1;
    const nu: Pt = [u[1] * side, -u[0] * side], nv: Pt = [v[1] * side, -v[0] * side];
    const bis = norm([nu[0] + nv[0], nu[1] + nv[1]]);
    const m = w / 2 / Math.max(0.28, bis[0] * nu[0] + bis[1] * nu[1]);
    s = s.add(poly([p, [p[0] + nu[0] * (w / 2), p[1] + nu[1] * (w / 2)], [p[0] + bis[0] * m, p[1] + bis[1] * m], [p[0] + nv[0] * (w / 2), p[1] + nv[1] * (w / 2)]]));
  }
  if (cap === 'round' && !closed) s = s.add(circle(...pts[0], w / 2), circle(...pts[pts.length - 1], w / 2));
  return s;
}
const norm = ([x, y]: Pt): Pt => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};

/**
 * A stroke along any curve, width optionally varying from start to end
 * (`w1` → `w2`), so a wave or a stem can be drawn rather than approximated.
 */
export function ribbon(d: string, w1: number, w2 = w1, cap: Cap = 'butt'): Shape {
  scope.activate();
  const p = new scope.Path({ pathData: d, ...ins }) as paper.Path;
  const steps = Math.max(12, Math.min(90, Math.ceil(p.length / 1.6)));
  const L: paper.Point[] = [], R: paper.Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const off = (p.length * i) / steps;
    const pt = p.getPointAt(off), nm = p.getNormalAt(off);
    if (!pt || !nm) continue;
    const w = (w1 + ((w2 - w1) * i) / steps) / 2;
    L.push(pt.add(nm.multiply(w)));
    R.unshift(pt.subtract(nm.multiply(w)));
  }
  const side = (pts: paper.Point[]) => {
    const s = new scope.Path({ segments: pts, ...ins }) as paper.Path;
    s.simplify(0.02);
    return s;
  };
  const a = side(L), b = side(R);
  a.join(b, 0.001);
  a.closed = true;
  let out = wrap(a as Item);
  if (cap === 'round') {
    const s = p.getPointAt(0), e = p.getPointAt(p.length);
    out = out.add(circle(s.x, s.y, w1 / 2), circle(e.x, e.y, w2 / 2));
  }
  return out;
}

/** A quarter disc filling a square cell; `corner` is where the centre sits. */
export function quarter(x: number, y: number, s: number, corner: 'tl' | 'tr' | 'br' | 'bl'): Shape {
  const c: Record<typeof corner, [number, number, number]> = { tl: [x, y, 0], tr: [x + s, y, 90], br: [x + s, y + s, 180], bl: [x, y + s, 270] };
  const [cx, cy, a] = c[corner];
  return sector(cx, cy, s, 0, a, a + 90);
}

/** A leaf: two arcs meeting at two points. `bulge` 0–1 is how full it is. */
export function leaf(x1: number, y1: number, x2: number, y2: number, bulge = 0.5): Shape {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const h = Math.max(0.02, bulge) * (len / 2);
  const r = (len * len) / 4 / (2 * h) + h / 2;
  return path(`M${n(x1)} ${n(y1)}A${n(r)} ${n(r)} 0 0 1 ${n(x2)} ${n(y2)}A${n(r)} ${n(r)} 0 0 1 ${n(x1)} ${n(y1)}Z`);
}

/** A star / burst with `points` tips. */
export function star(cx: number, cy: number, ro: number, ri: number, points: number, start = -90, r = 0): Shape {
  const pts: Pt[] = [];
  for (let i = 0; i < points * 2; i++) pts.push(polar(cx, cy, i % 2 ? ri : ro, start + (180 / points) * i));
  return poly(pts, r);
}
export const ngon = (cx: number, cy: number, r: number, sides: number, start = -90, round = 0): Shape =>
  poly(Array.from({ length: sides }, (_, i) => polar(cx, cy, r, start + (360 / sides) * i)), round);

export const merge = (shapes: Shape[]): Shape => (shapes.length ? shapes[0].add(...shapes.slice(1)) : none());
/** Stripes covering a box at an angle — intersect with a shape to hatch it. */
export function stripes(count: number, duty: number, angle = 0, size = 100, taper = 0): Shape {
  const step = (size * 1.5) / Math.round(count * 1.5);
  const rows = Math.round(count * 1.5);
  const out: Shape[] = [];
  for (let i = 0; i < rows; i++) {
    const t = rows > 1 ? i / (rows - 1) : 0;
    const h = step * Math.max(0.08, Math.min(0.96, duty + taper * (t - 0.5)));
    out.push(rect(-size * 0.25, -size * 0.25 + i * step, size * 1.5, h));
  }
  return combine(out).rotate(angle, size / 2, size / 2);
}
/** Disjoint shapes gathered without a boolean — fast, and exact when they do not touch. */
export function combine(shapes: Shape[]): Shape {
  return path(shapes.filter((s) => !s.empty).map((s) => s.d).join(''), false);
}
