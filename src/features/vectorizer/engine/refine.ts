/**
 * Asking the pixels — but only questions with clean answers.
 *
 * The outline is built from clean things (`shape.ts`): lines, arcs, smooth
 * curves, corners. Most of it follows from the traced edge alone. One thing
 * does not: whether a corner is truly SHARP — two sides that run on until they
 * meet — or slightly ROUNDED. Antialiasing blurs the two into nearly the same
 * pixels, and guessing wrong either clips a point off a letter or sharpens a
 * corner the designer rounded.
 *
 * So each such corner is drawn both ways and compared with the original where
 * it matters, around that corner. Whichever reading the pixels support is
 * kept. Both readings are clean geometry; the pixels only choose between them.
 *
 * (An earlier version used the same comparison to push the outline toward
 * every differing pixel. It scored better and looked worse: edges made of
 * dozens of tiny segments. Matching pixels is not the goal — being the right
 * shape is, and the right shape then matches the pixels.)
 */
import { analyseField, type OutlineOptions, type ShapeStats } from './shape';

/** Draws path data at the source's size and returns its coverage, 0–1. */
export type Rasterize = (d: string, width: number, height: number) => Float32Array;

/**
 * A rasteriser over Path2D — available on the page AND in a worker (via
 * OffscreenCanvas), and the same antialiasing the SVG will get when it is
 * shown. `null` where there is no canvas (jsdom).
 */
export function canvasRasterizer(): Rasterize | null {
  const make = (w: number, h: number): OffscreenCanvas | HTMLCanvasElement | null => {
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    return null;
  };
  if (typeof Path2D === 'undefined') return null;
  const probe = make(1, 1);
  if (!probe || !probe.getContext('2d')) return null;

  let canvas: OffscreenCanvas | HTMLCanvasElement | null = null;
  return (d, width, height) => {
    if (!canvas || canvas.width !== width || canvas.height !== height) canvas = make(width, height);
    const ctx = canvas!.getContext('2d', { willReadFrequently: true }) as
      | OffscreenCanvasRenderingContext2D
      | CanvasRenderingContext2D;
    ctx.clearRect(0, 0, width, height);
    const out = new Float32Array(width * height);
    if (!d) return out;
    ctx.fillStyle = '#000';
    ctx.fill(new Path2D(d), 'evenodd');
    const { data } = ctx.getImageData(0, 0, width, height);
    for (let p = 0, i = 3; p < out.length; p++, i += 4) out[p] = data[i] / 255;
    return out;
  };
}

export interface TracedLayer {
  d: string;
  stats: ShapeStats;
  /** Corners that were drawn both ways and judged. */
  checked: number;
}

/** A sharp reading is kept unless the rounded one is clearly closer. */
const MARGIN_ABS = 0.06;
const MARGIN_REL = 0.25;

export function traceLayer(
  target: Float32Array,
  width: number,
  height: number,
  opts: OutlineOptions,
  rasterize: Rasterize | null,
  /** Pixels nobody will see this layer in (`coverage.hiddenBelow`). */
  hidden?: Uint8Array,
): TracedLayer {
  const model = analyseField(target, width, height, opts, hidden);
  const count = model.knots.length;
  if (!rasterize || count === 0) return { ...model.emit(), checked: 0 };

  const choice = new Uint8Array(count);
  const sharp = rasterize(model.emit(choice).d, width, height);
  const rounded = rasterize(model.emit(new Uint8Array(count).fill(1)).d, width, height);

  for (let k = 0; k < count; k++) {
    const { x, y, radius } = model.knots[k];
    const x0 = Math.max(0, Math.floor(x - radius));
    const x1 = Math.min(width - 1, Math.ceil(x + radius));
    const y0 = Math.max(0, Math.floor(y - radius));
    const y1 = Math.min(height - 1, Math.ceil(y + radius));
    let eSharp = 0;
    let eRound = 0;
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        if (Math.hypot(px + 0.5 - x, py + 0.5 - y) > radius + 0.5) continue;
        const p = py * width + px;
        if (hidden?.[p]) continue;
        eSharp += Math.abs(target[p] - sharp[p]);
        eRound += Math.abs(target[p] - rounded[p]);
      }
    }
    if (eRound < eSharp - Math.max(MARGIN_ABS, MARGIN_REL * eSharp)) choice[k] = 1;
  }
  return { ...model.emit(choice), checked: count };
}
