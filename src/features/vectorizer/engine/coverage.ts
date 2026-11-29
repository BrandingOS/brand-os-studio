/**
 * Where exactly is each edge? The PNG already says — in its soft pixels.
 *
 * An antialiased edge pixel is a MIX: 30% red over 70% transparent, or 60%
 * ink over 40% white. That mix is the share of the pixel the shape covered
 * when it was drawn, so it locates the edge to a fraction of a pixel. Snapping
 * every pixel to one ink throws that away and leaves a staircase for the tracer
 * to guess around; upscaling first only blurs the staircase.
 *
 * So each pixel is explained as two inks and a ratio:
 *
 *   pixel ≈ t · inkA + (1 − t) · inkB
 *
 * where the candidates are the inks around it (and the transparent ground, and
 * the background when it is being removed — which still has a colour to mix
 * with, it just is not drawn). Compared premultiplied, so "30% red over
 * nothing" and "30% red over white" both resolve.
 *
 * A layer's FIELD is then, per pixel, the share of it covered by inks drawn at
 * that layer or above — 0 to 1 — and its outline is that field's 0.5 contour.
 */
import { ALPHA_CUTOFF, nearestIndex } from './palette';
import type { Palette, Pixels } from './types';

/** Index used for "the transparent ground" among the candidates. */
const CLEAR = -1;

export interface Coverage {
  width: number;
  height: number;
  /** Draw order of inks, largest first. */
  order: number[];
  /** Ink drawn at each position's rank, by ink index; -1 = not drawn. */
  rank: Int16Array;
  /** Per pixel: the two inks it mixes and how much of the first. */
  inkA: Int16Array;
  inkB: Int16Array;
  share: Float32Array;
}

export function analyseCoverage(src: Pixels, palette: Palette, removeBackground: boolean): Coverage {
  const { data, width, height } = src;
  const colors = palette.colors;
  const n = width * height;
  const bg = removeBackground && palette.background ? colors.indexOf(palette.background) : -2;

  // 1 · nearest ink per pixel (CLEAR for the transparent ground).
  const label = new Int16Array(n);
  const cache = new Map<number, number>();
  for (let p = 0, i = 0; p < n; p++, i += 4) {
    if (data[i + 3] < ALPHA_CUTOFF) {
      label[p] = CLEAR;
      continue;
    }
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    let k = cache.get(key);
    if (k === undefined) {
      k = nearestIndex(colors, data[i], data[i + 1], data[i + 2]);
      cache.set(key, k);
    }
    label[p] = k;
  }

  // 2 · premultiplied ink vectors; CLEAR is (0,0,0,0).
  const inkVec = (k: number): [number, number, number, number] =>
    k === CLEAR ? [0, 0, 0, 0] : [colors[k].r, colors[k].g, colors[k].b, 255];
  const vecs = colors.map((_, k) => inkVec(k));
  const vec = (k: number) => (k === CLEAR ? ([0, 0, 0, 0] as const) : vecs[k]);

  // 3 · each pixel as a mix of the two inks around it that explain it best.
  const inkA = new Int16Array(n);
  const inkB = new Int16Array(n);
  const share = new Float32Array(n);
  const cand: number[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const i = p * 4;
      const a = data[i + 3];
      const P0 = (data[i] * a) / 255;
      const P1 = (data[i + 1] * a) / 255;
      const P2 = (data[i + 2] * a) / 255;
      const P3 = a;

      cand.length = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          const k = label[yy * width + xx];
          if (!cand.includes(k)) cand.push(k);
        }
      }
      if (a < 250 && !cand.includes(CLEAR)) cand.push(CLEAR);

      if (cand.length === 1) {
        inkA[p] = cand[0];
        inkB[p] = cand[0];
        share[p] = 1;
        continue;
      }

      let bestA = label[p];
      let bestB = label[p];
      let bestT = 1;
      let bestErr = Infinity;
      for (let u = 0; u < cand.length; u++) {
        const A = vec(cand[u]);
        for (let v = u + 1; v < cand.length; v++) {
          const B = vec(cand[v]);
          const d0 = A[0] - B[0], d1 = A[1] - B[1], d2 = A[2] - B[2], d3 = A[3] - B[3];
          const dd = d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3;
          let t = dd > 0 ? ((P0 - B[0]) * d0 + (P1 - B[1]) * d1 + (P2 - B[2]) * d2 + (P3 - B[3]) * d3) / dd : 1;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const e0 = B[0] + t * d0 - P0;
          const e1 = B[1] + t * d1 - P1;
          const e2 = B[2] + t * d2 - P2;
          const e3 = B[3] + t * d3 - P3;
          const err = e0 * e0 + e1 * e1 + e2 * e2 + e3 * e3;
          if (err < bestErr) {
            bestErr = err;
            bestA = cand[u];
            bestB = cand[v];
            bestT = t;
          }
        }
      }
      inkA[p] = bestA;
      inkB[p] = bestB;
      share[p] = bestT;
    }
  }

  // 4 · draw order: the largest ink at the bottom.
  const counts = new Array(colors.length).fill(0);
  for (let p = 0; p < n; p++) if (label[p] >= 0 && label[p] !== bg) counts[label[p]]++;
  const order = counts
    .map((count, ink) => ({ ink, count }))
    .filter((l) => l.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((l) => l.ink);
  const rank = new Int16Array(colors.length).fill(-1);
  order.forEach((ink, position) => {
    rank[ink] = position;
  });

  return { width, height, order, rank, inkA, inkB, share };
}

/** How far, in pixels, a lower ink runs on underneath an ink that touches it. */
const UNDER_REACH = 2;

/**
 * Layer `position`'s field: the share of each pixel this layer must cover.
 *
 * A layer is its own ink — plus, ONLY where it touches an ink drawn above it,
 * a short reach underneath that ink. The reach is what keeps two touching
 * inks seamless: the lower one runs on under the upper one, so their shared
 * edge is the upper ink's edge drawn over real ink, exactly as in the PNG.
 *
 * It used to run under every upper ink everywhere ("stacked" in full). Where
 * an upper ink borders the empty ground instead, the lower ink then sat right
 * under its antialiased edge and showed through as a coloured fringe — a red
 * line around the green square of a four-square logo. So the reach exists
 * only along the edge the two inks SHARE, and never in a pixel that also
 * holds the ground or a lower ink.
 *
 * The reach fades with distance from that shared edge rather than stopping
 * at a pixel boundary. Its end is hidden under the upper ink, but it is still
 * an outline in the file: faded, it is a smooth curve running parallel to the
 * shared edge; cut off per pixel, it was a staircase with a corner at every
 * step, which is what anyone opening the SVG in an editor would have found
 * under each shape.
 */
export function layerField(cov: Coverage, position: number): Float32Array {
  const { inkA, inkB, share, rank, width, height } = cov;
  const n = inkA.length;
  const r = (k: number) => (k >= 0 ? rank[k] : -1);

  // How strongly each pixel is within reach of a shared edge, 0–1.
  const reach = new Float32Array(n);
  const R = Math.ceil(UNDER_REACH + 0.5);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const ra = r(inkA[p]);
      const rb = r(inkB[p]);
      const shared = (ra === position && rb > position) || (rb === position && ra > position);
      if (!shared) continue;
      for (let dy = -R; dy <= R; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -R; dx <= R; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          const w = UNDER_REACH + 0.5 - Math.hypot(dx, dy);
          if (w <= 0) continue;
          const q = yy * width + xx;
          if (w > reach[q]) reach[q] = w > 1 ? 1 : w;
        }
      }
    }
  }

  const out = new Float32Array(n);
  for (let p = 0; p < n; p++) {
    const a = inkA[p];
    const b = inkB[p];
    const t = share[p];
    const ra = r(a);
    const rb = r(b);
    const own = (ra === position ? t : 0) + (rb === position && a !== b ? 1 - t : 0);
    // Under an upper ink only within reach, and only where nothing but this
    // ink and upper inks meet.
    const under =
      reach[p] > 0 && ra >= position && (a === b || rb >= position)
        ? ((ra > position ? t : 0) + (rb > position && a !== b ? 1 - t : 0)) * reach[p]
        : 0;
    out[p] = own + under;
  }
  return out;
}

/** How much of each pixel is ink `ink`, 0–1 (not stacked). */
export function inkCoverage(cov: Coverage, ink: number): Float32Array {
  const { inkA, inkB, share } = cov;
  const out = new Float32Array(inkA.length);
  for (let p = 0; p < out.length; p++) {
    const t = share[p];
    out[p] = (inkA[p] === ink ? t : 0) + (inkB[p] === ink && inkA[p] !== ink ? 1 - t : 0);
  }
  return out;
}

/**
 * Pixels layer `position` cannot be seen in: wholly covered by inks drawn
 * above it. Its outline may do anything there — the correction loop must not
 * spend passes on, or count as errors, edges nobody will ever see.
 */
export function hiddenBelow(cov: Coverage, position: number): Uint8Array {
  const { inkA, inkB, share, rank } = cov;
  const out = new Uint8Array(inkA.length);
  const r = (k: number) => (k >= 0 ? rank[k] : -1);
  for (let p = 0; p < out.length; p++) {
    const a = inkA[p];
    const b = inkB[p];
    const above = (r(a) > position ? share[p] : 0) + (r(b) > position && a !== b ? 1 - share[p] : 0);
    if (above >= 0.99) out[p] = 1;
  }
  return out;
}

/**
 * Fill the parts of a layer that sit wholly under upper inks AND are wholly
 * enclosed by the layer itself.
 *
 * `layerField` lets a lower ink reach only a little way under an upper one,
 * so around every glyph on a coloured background the background would stop
 * two pixels in — a second, hidden copy of every outline in the file. Where
 * the upper shape is completely surrounded by this ink there is no ground for
 * the ink to show through at, so it can simply run underneath: a background
 * becomes one rectangle, a disc under a mark stays a whole disc.
 *
 * A hidden region that touches anything else (the ground, a lower ink) is
 * left alone — that is the case the limited reach exists for.
 */
export function fillEnclosed(field: Float32Array, hidden: Uint8Array, width: number, height: number): Float32Array {
  const n = field.length;
  // 1 = low (the layer is absent here), reached from somewhere not hidden.
  const open = new Uint8Array(n);
  const stack: number[] = [];
  const low = (p: number) => field[p] < 0.5;
  for (let p = 0; p < n; p++) {
    if (!low(p) || hidden[p]) continue;
    open[p] = 1;
    stack.push(p);
  }
  // The frame counts as "not hidden": a region running off the image is open.
  const seedFrame = (p: number) => {
    if (low(p) && !open[p]) {
      open[p] = 1;
      stack.push(p);
    }
  };
  for (let x = 0; x < width; x++) {
    seedFrame(x);
    seedFrame((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    seedFrame(y * width);
    seedFrame(y * width + width - 1);
  }
  while (stack.length > 0) {
    const p = stack.pop()!;
    const x = p % width;
    const y = (p - x) / width;
    if (x > 0 && low(p - 1) && !open[p - 1]) { open[p - 1] = 1; stack.push(p - 1); }
    if (x < width - 1 && low(p + 1) && !open[p + 1]) { open[p + 1] = 1; stack.push(p + 1); }
    if (y > 0 && low(p - width) && !open[p - width]) { open[p - width] = 1; stack.push(p - width); }
    if (y < height - 1 && low(p + width) && !open[p + width]) { open[p + width] = 1; stack.push(p + width); }
  }
  let changed = false;
  const out = Float32Array.from(field);
  for (let p = 0; p < n; p++) {
    if (hidden[p] && !open[p] && field[p] < 1) {
      out[p] = 1;
      changed = true;
    }
  }
  return changed ? out : field;
}
