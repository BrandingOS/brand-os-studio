/**
 * The shape fitter on outlines whose true geometry is known exactly.
 *
 * Every field here is real antialiased coverage (8×8 supersampling), i.e. what
 * a PNG export holds, so these measure the fitter the way it is used.
 */
import { describe, expect, it } from 'vitest';
import { traceField, type OutlineOptions } from '../engine/shape';

type Inside = (x: number, y: number) => boolean;

export function coverage(width: number, height: number, inside: Inside, ss = 8): Float32Array {
  const f = new Float32Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      let hits = 0;
      for (let sy = 0; sy < ss; sy++)
        for (let sx = 0; sx < ss; sx++) if (inside(x + (sx + 0.5) / ss, y + (sy + 0.5) / ss)) hits++;
      f[y * width + x] = hits / (ss * ss);
    }
  return f;
}

interface Cmd { c: string; p: number[] }
export function parse(d: string): Cmd[][] {
  const loops: Cmd[][] = [];
  const re = /([MLCZ])([^MLCZ]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    const nums = (m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
    if (m[1] === 'M') loops.push([]);
    loops[loops.length - 1].push({ c: m[1], p: nums });
  }
  return loops;
}

/** Dense samples along every loop of a path. */
export function sample(d: string, per = 40): { x: number; y: number }[][] {
  return parse(d).map((loop) => {
    const out: { x: number; y: number }[] = [];
    let cur = { x: 0, y: 0 };
    let start = cur;
    for (const { c, p } of loop) {
      if (c === 'M') { cur = { x: p[0], y: p[1] }; start = cur; out.push(cur); }
      else if (c === 'L' || c === 'Z') {
        const to = c === 'Z' ? start : { x: p[0], y: p[1] };
        for (let k = 1; k <= per; k++) out.push({ x: cur.x + ((to.x - cur.x) * k) / per, y: cur.y + ((to.y - cur.y) * k) / per });
        cur = to;
      } else if (c === 'C') {
        const [x1, y1, x2, y2, x3, y3] = p;
        for (let k = 1; k <= per; k++) {
          const t = k / per, mt = 1 - t;
          out.push({
            x: mt * mt * mt * cur.x + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3,
            y: mt * mt * mt * cur.y + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3,
          });
        }
        cur = { x: x3, y: y3 };
      }
    }
    return out;
  });
}

const count = (d: string, c: string) => (d.match(new RegExp(c, 'g')) ?? []).length;
const OPTS: OutlineOptions = { cornerThreshold: 30, maxError: 0.15, polygon: false, minArea: 1 };
const trace = (w: number, h: number, inside: Inside, o: Partial<OutlineOptions> = {}) =>
  traceField(coverage(w, h, inside), w, h, { ...OPTS, ...o });

/** Distance from a point to the boundary of a convex polygon given by its vertices. */
function distToPolygon(p: { x: number; y: number }, v: { x: number; y: number }[]): number {
  let best = Infinity;
  for (let i = 0; i < v.length; i++) {
    const a = v[i], b = v[(i + 1) % v.length];
    const abx = b.x - a.x, aby = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / (abx * abx + aby * aby)));
    best = Math.min(best, Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t)));
  }
  return best;
}

describe('shape fitter', () => {
  it('a square is four exact lines and four sharp corners', () => {
    const { d, stats } = trace(100, 100, (x, y) => x >= 20.25 && x <= 80.75 && y >= 25.125 && y <= 75.625);
    expect(count(d, 'C')).toBe(0);
    expect(stats.lines).toBe(4);
    expect(stats.corners).toBe(4);
    const v = [{ x: 20.25, y: 25.125 }, { x: 80.75, y: 25.125 }, { x: 80.75, y: 75.625 }, { x: 20.25, y: 75.625 }];
    const worst = Math.max(...sample(d)[0].map((p) => distToPolygon(p, v)));
    expect(worst).toBeLessThan(0.08);
    // Axis-aligned edges come out EXACTLY axis-aligned.
    const pts = parse(d)[0].filter((c) => c.c !== 'Z').map((c) => c.p);
    const xs = new Set(pts.map((p) => p[0]));
    const ys = new Set(pts.map((p) => p[1]));
    expect(xs.size).toBe(2);
    expect(ys.size).toBe(2);
  });

  it('a rotated square keeps straight sides and sharp corners', () => {
    const a = 0.31, c = Math.cos(a), s = Math.sin(a);
    const inside: Inside = (x, y) => {
      const u = (x - 60) * c + (y - 60) * s, v = -(x - 60) * s + (y - 60) * c;
      return Math.abs(u) <= 30 && Math.abs(v) <= 22;
    };
    const { d, stats } = trace(120, 120, inside);
    expect(stats.lines).toBe(4);
    expect(count(d, 'C')).toBe(0);
    const corner = (u: number, v: number) => ({ x: 60 + u * c - v * s, y: 60 + u * s + v * c });
    const v = [corner(-30, -22), corner(30, -22), corner(30, 22), corner(-30, 22)];
    const worst = Math.max(...sample(d)[0].map((p) => distToPolygon(p, v)));
    expect(worst).toBeLessThan(0.1);
  });

  it('a disc is a perfect circle', () => {
    const { d, stats } = trace(160, 160, (x, y) => Math.hypot(x - 80.4, y - 79.7) <= 56.3);
    expect(stats.circles).toBe(1);
    expect(count(d, 'C')).toBe(4);
    const worst = Math.max(...sample(d)[0].map((p) => Math.abs(Math.hypot(p.x - 80.4, p.y - 79.7) - 56.3)));
    expect(worst).toBeLessThan(0.06);
  });

  it('a small dot is a circle too', () => {
    const { d, stats } = trace(30, 30, (x, y) => Math.hypot(x - 15.2, y - 14.6) <= 4.1);
    expect(stats.circles).toBe(1);
    const worst = Math.max(...sample(d)[0].map((p) => Math.abs(Math.hypot(p.x - 15.2, p.y - 14.6) - 4.1)));
    expect(worst).toBeLessThan(0.12);
  });

  it('a ring is two circles', () => {
    const { stats, loops } = trace(120, 120, (x, y) => {
      const r = Math.hypot(x - 60, y - 60);
      return r <= 50 && r >= 30;
    });
    expect(loops).toBe(2);
    expect(stats.circles).toBe(2);
  });

  it('a rounded rectangle is four lines joined by four arcs, tangent', () => {
    const R = 12;
    const inside: Inside = (x, y) => {
      const qx = Math.abs(x - 80) - (60 - R), qy = Math.abs(y - 50) - (35 - R);
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) <= R;
    };
    const { d, stats } = trace(160, 100, inside);
    expect(stats.lines).toBe(4);
    expect(stats.corners).toBe(0);
    expect(count(d, 'C')).toBeLessThanOrEqual(8);
    const sd = (p: { x: number; y: number }) => {
      const qx = Math.abs(p.x - 80) - (60 - R), qy = Math.abs(p.y - 50) - (35 - R);
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - R;
    };
    const worst = Math.max(...sample(d)[0].map((p) => Math.abs(sd(p))));
    expect(worst).toBeLessThan(0.12);
  });

  it('a pointed tip made of two arcs is continued to its point', () => {
    // A lens: the intersection of two discs. Its two tips are true points.
    const inside: Inside = (x, y) => Math.hypot(x - 60, y - 20) <= 60 && Math.hypot(x - 60, y - 100) <= 60;
    const { d, stats } = trace(120, 120, inside);
    expect(stats.corners).toBe(2);
    // The true tips are at x = 60 ± sqrt(60² − 40²) = 60 ± 44.72, y = 60.
    const xs = sample(d)[0].map((p) => p.x);
    expect(Math.min(...xs)).toBeLessThan(15.28 + 0.35);
    expect(Math.max(...xs)).toBeGreaterThan(104.72 - 0.35);
    const sdf = (p: { x: number; y: number }) =>
      Math.max(Math.hypot(p.x - 60, p.y - 20) - 60, Math.hypot(p.x - 60, p.y - 100) - 60);
    const worst = Math.max(...sample(d)[0].map((p) => Math.abs(sdf(p))));
    expect(worst).toBeLessThan(0.2);
  });

  it('a stem that flows into a bowl stays straight, then curves, with no kink', () => {
    // A "D": a rectangle whose right side is a half disc.
    const inside: Inside = (x, y) =>
      (x >= 20 && x <= 60 && y >= 20 && y <= 100) || Math.hypot(x - 60, y - 60) <= 40;
    const { d, stats } = trace(120, 120, inside);
    expect(stats.lines).toBe(3);
    expect(stats.corners).toBe(2);
    const sdf = (p: { x: number; y: number }) => {
      const box = Math.max(Math.abs(p.x - 40) - 20, Math.abs(p.y - 60) - 40);
      return Math.min(box, Math.hypot(p.x - 60, p.y - 60) - 40);
    };
    const worst = Math.max(...sample(d)[0].map((p) => Math.abs(sdf(p))));
    expect(worst).toBeLessThan(0.15);
  });

  it('never emits a run of short segments on a smooth curve', () => {
    // An ellipse: not a circle, so it is fitted — with a handful of curves.
    const { d } = trace(200, 120, (x, y) => ((x - 100) / 80) ** 2 + ((y - 60) / 40) ** 2 <= 1);
    expect(count(d, 'L')).toBe(0);
    expect(count(d, 'C')).toBeLessThanOrEqual(10);
    const worst = Math.max(
      ...sample(d)[0].map((p) => Math.abs(Math.hypot((p.x - 100) / 80, (p.y - 60) / 40) - 1) * 40),
    );
    expect(worst).toBeLessThan(0.2);
  });
});
