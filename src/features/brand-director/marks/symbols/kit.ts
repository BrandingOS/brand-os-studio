/**
 * The drawing kit every symbol in the library is made with.
 *
 * A set reads as one designer's work only when the same few decisions are
 * made the same way everywhere, so they live here and not in each drawing:
 * the gap and the line are one number (`s`), corners come from one softness,
 * caps and joins follow it, and every drawing is fitted to the box at the end
 * (round and pointed subjects a little larger than flat-sided ones, because
 * they look smaller at the same measured size).
 *
 * `make(body, cuts)` is the hinge between the two modes: a solid drawing is a
 * body with cuts taken out; the same drawing in line is the body's outline
 * with those cuts drawn as lines.
 */
import type { DrawStyle, SymbolDef } from '../../core/contracts';
import type { CONCEPTS, SECTORS } from '../../core/vocab';
import { Shape, arc, circle, glyph, line, none, path, poly, rect, ribbon, stroke, type Cap, type Pt } from '../../core/geo';

export type Concept = (typeof CONCEPTS)[number];
export type Sector = (typeof SECTORS)[number];


export class K {
  readonly line: boolean;
  readonly solid: boolean;
  /** The line width, and the width of every gap and cut. */
  readonly s: number;
  readonly soft: number;
  readonly cap: Cap;
  readonly join: 'miter' | 'round';

  constructor(style: DrawStyle) {
    this.line = style.mode === 'line';
    this.solid = !this.line;
    this.s = Math.max(6, Math.min(16, style.stroke));
    this.soft = Math.max(0, Math.min(1, style.soft));
    this.cap = this.soft >= 0.5 ? 'round' : 'butt';
    this.join = this.soft >= 0.5 ? 'round' : 'miter';
  }
  /** A corner radius: `full` when fully soft, 0 when hard. */
  r(full: number): number {
    return full * this.soft;
  }
  ln(x1: number, y1: number, x2: number, y2: number, w = this.s, cap: Cap = this.cap): Shape {
    return line(x1, y1, x2, y2, w, cap);
  }
  pl(pts: Pt[], w = this.s, closed = false, cap: Cap = this.cap): Shape {
    return stroke(pts, w, cap, this.join, closed);
  }
  cv(d: string, w1 = this.s, w2 = w1, cap: Cap = this.cap): Shape {
    return ribbon(d, w1, w2, cap);
  }
  ar(cx: number, cy: number, r: number, a0: number, a1: number, w = this.s, cap: Cap = this.cap): Shape {
    return arc(cx, cy, r, w, a0, a1, cap);
  }
  /** The shape made fatter by `t` all round. */
  grow(sh: Shape, t = this.s): Shape {
    return sh.empty || t <= 0 ? sh : sh.add(glyph(offsetPath(sh, t)));
  }
  /** The shape made thinner by `t` all round. Empty when nothing is left. */
  inset(sh: Shape, t = this.s): Shape {
    if (sh.empty || t <= 0) return sh;
    const b = sh.box;
    const around = rect(b.x - 40, b.y - 40, b.w + 80, b.h + 80).cut(sh);
    return sh.cut(glyph(offsetPath(around, t)));
  }
  /** The outline of a shape as a line of width `w`. Parts thinner than two lines stay solid. */
  o(sh: Shape, w = this.s): Shape {
    const inner = this.inset(sh, w);
    return inner.empty ? sh : sh.cut(inner);
  }
  /** `front` laid over the shapes behind it, with a gap round it. */
  over(front: Shape, ...behind: Shape[]): Shape {
    const halo = this.grow(front);
    return behind.reduce((a, b) => a.add(b.cut(halo)), front);
  }
  /** Solid: body minus cuts. Line: the body's outline plus the cuts as lines. */
  make(body: Shape, cuts: Shape = none(), add: Shape = none()): Shape {
    if (this.solid) return body.cut(cuts).add(add);
    return this.o(body).add(cuts.empty ? cuts : cuts.and(body), add);
  }
  /** Filled in solid, outlined in line. */
  fill(sh: Shape): Shape {
    return this.solid ? sh : this.o(sh);
  }
  /** A closed polygon: filled in solid, outlined in line. */
  pg(pts: Pt[], r = 0): Shape {
    const p = poly(pts, this.r(r));
    return this.solid ? p : this.o(p);
  }
  /** A disc in solid, a ring in line. */
  disc(cx: number, cy: number, r: number): Shape {
    return this.solid || r < this.s ? circle(cx, cy, r) : circle(cx, cy, r).cut(circle(cx, cy, r - this.s));
  }
}

/** Round and pointed subjects fill a little more of the box than flat-sided ones. */
export type Fit = 'round' | 'flat' | 'point';
const LONG: Record<Fit, number> = { round: 97, flat: 93, point: 99 };

interface Meta {
  c: Concept[];
  s: Sector[];
  l?: string[];
  fit?: Fit;
  /** Drawn solid even when a line is asked for: the subject does not survive as an outline. */
  solidOnly?: boolean;
}

export function sym(id: string, label: string, meta: Meta, fn: (k: K) => Shape): SymbolDef {
  const cache = new Map<string, Shape>();
  return {
    id,
    label,
    concepts: meta.c,
    sectors: meta.s,
    ...(meta.l ? { letters: meta.l } : {}),
    draw(style: DrawStyle): Shape {
      const st: DrawStyle = meta.solidOnly ? { ...style, mode: 'solid' } : style;
      const key = `${st.mode}/${st.stroke}/${st.soft}`;
      let hit = cache.get(key);
      if (!hit) {
        const L = LONG[meta.fit ?? 'round'];
        hit = fn(new K(st)).fit(50 - L / 2, 50 - L / 2, L, L);
        cache.set(key, hit);
      }
      return hit;
    },
  };
}

/** Two circles and the skin stretched between them. */
export function hull(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): Shape {
  const d = Math.hypot(x2 - x1, y2 - y1);
  if (d <= Math.abs(r1 - r2)) return r1 > r2 ? circle(x1, y1, r1) : circle(x2, y2, r2);
  const base = Math.atan2(y2 - y1, x2 - x1);
  const off = Math.acos((r1 - r2) / d);
  const p = (x: number, y: number, r: number, a: number): Pt => [x + r * Math.cos(a), y + r * Math.sin(a)];
  return circle(x1, y1, r1).add(circle(x2, y2, r2), poly([p(x1, y1, r1, base + off), p(x2, y2, r2, base + off), p(x2, y2, r2, base - off), p(x1, y1, r1, base - off)]));
}

/* ── Offsetting ────────────────────────────────────────────────────── */

interface Vec { x: number; y: number }
interface Crv { length: number; isStraight(): boolean; getPointAtTime(t: number): Vec; getNormalAtTime(t: number): Vec; getTangentAtTime(t: number): Vec }
interface Contour { curves: Crv[] }
const f = (v: number): string => String(Math.round(v * 1000) / 1000);
const cross = (a: Vec, b: Vec): number => a.x * b.y - a.y * b.x;

/**
 * Every contour of a shape pushed outwards by `t`, as path data to be filled
 * NONZERO. Inner corners are left to cross themselves: the little loop that
 * makes always winds the same way as the contour it sits on, so a nonzero
 * fill swallows it and no clean-up pass is needed. Outer corners get an arc.
 * Curves are refitted, so the result has a designer's number of points.
 */
function offsetPath(sh: Shape, t: number): string {
  const item = sh.item.clone({ insert: false }) as unknown as { children?: Contour[]; reorient?(nonZero: boolean, clockwise: boolean): void } & Contour;
  if (item.children?.length) item.reorient?.(false, true);
  const kids: Contour[] = item.children?.length ? item.children : [item];
  let out = '';
  for (const kid of kids) {
    const cs = kid.curves.filter((c) => c.length > 1e-4);
    if (cs.length < 1) continue;
    const probe = cs.reduce((a, c) => (c.length > a.length ? c : a));
    const pp = probe.getPointAtTime(0.5), pn = probe.getNormalAtTime(0.5);
    const sign = sh.contains(pp.x + pn.x * 0.2, pp.y + pn.y * 0.2) ? -1 : 1;
    const at = (c: Crv, u: number): Vec => {
      const p = c.getPointAtTime(u), n = c.getNormalAtTime(u);
      return { x: p.x + n.x * sign * t, y: p.y + n.y * sign * t };
    };
    const nrm = (c: Crv, u: number): Vec => {
      const n = c.getNormalAtTime(u);
      return { x: n.x * sign, y: n.y * sign };
    };
    const first = at(cs[0], 0);
    let d = `M${f(first.x)} ${f(first.y)}`;
    cs.forEach((c, i) => {
      if (c.isStraight()) {
        const e = at(c, 1);
        d += `L${f(e.x)} ${f(e.y)}`;
      } else {
        const n = Math.max(6, Math.min(48, Math.ceil(c.length / 2)));
        const pts = Array.from({ length: n + 1 }, (_, j) => at(c, j / n));
        const fitted = path(`M${pts.map((p) => `${f(p.x)} ${f(p.y)}`).join('L')}`, false).item as unknown as { children: Array<{ simplify(tol: number): boolean; pathData: string }> };
        const piece = fitted.children[0];
        piece.simplify(0.02);
        d += piece.pathData.replace(/^M[^a-zA-Z]*/, '');
      }
      const next = cs[(i + 1) % cs.length];
      const na = nrm(c, 1), nb = nrm(next, 0);
      const ta = c.getTangentAtTime(1), tb = next.getTangentAtTime(0);
      const b = at(next, 0);
      const turned = Math.abs(cross(na, nb)) > 0.02 || na.x * nb.x + na.y * nb.y < 0;
      const outer = Math.sign(cross(ta, tb)) === -Math.sign(cross(ta, na));
      d += turned && outer ? `A${f(t)} ${f(t)} 0 0 ${cross(na, nb) > 0 ? 1 : 0} ${f(b.x)} ${f(b.y)}` : `L${f(b.x)} ${f(b.y)}`;
    });
    out += `${d}Z`;
  }
  return out;
}
