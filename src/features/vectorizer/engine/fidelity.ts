/**
 * "Is it the same logo?" — answered by looking, not by trusting the tracer.
 *
 * The SVG is drawn back at the PNG's own size and the two are compared pixel
 * by pixel. Only pixels where either image has artwork count, so a logo on a
 * big transparent canvas is not flattered by all the empty space around it.
 *
 * Two numbers come out, because they answer different questions:
 *
 *  - `match` is AREA: how much of the logo is the same, weighing each pixel by
 *    how different it is. An edge drawn 0.1 px off costs 0.1 px of area along
 *    that edge — which is what it is. Counting it as a whole wrong pixel (as
 *    `pixelsOff` does) made every outline look 3% wrong on a 64px wordmark
 *    when the shapes were in fact within a tenth of a pixel: two rasterisers
 *    never antialias an edge identically.
 *  - `pixelsOff` is the share of pixels that differ VISIBLY (more than
 *    `tolerance` of 255 in some channel, premultiplied). That is what the red
 *    in the heat map marks.
 *
 * When the SVG was made without its background, both are composited onto that
 * background first: the question is still "does it look like the PNG", and the
 * PNG had that ground under it.
 */
import type { Pixels } from './types';

export const MATCH_TOLERANCE = 48;

export interface Fidelity {
  /**
   * Share of the logo's AREA that is the same, 0–1. `compareImages` fills it
   * from pixels; `vectorize` replaces it with `geometryMatch` (the shapes, ink
   * by ink), which is what the page shows.
   */
  match: number;
  /** Share of the artwork's pixels that differ visibly, 0–1. */
  pixelsOff: number;
  /** Mean per-pixel difference over the artwork, 0–1. */
  meanError: number;
  mismatched: number;
  content: number;
  /** Red where they differ, a faint copy of the logo where they agree. */
  heatmap: Pixels;
}

type Rgb = readonly [number, number, number];

export function compareImages(
  reference: Pixels,
  candidate: Pixels,
  { ground, tolerance = MATCH_TOLERANCE }: { ground?: Rgb; tolerance?: number } = {},
): Fidelity {
  if (reference.width !== candidate.width || reference.height !== candidate.height) {
    throw new Error('compareImages: the two images must be the same size');
  }
  const a = reference.data;
  const b = candidate.data;
  const heat = new Uint8ClampedArray(a.length);
  let content = 0;
  let mismatched = 0;
  let errorSum = 0;
  let area = 0;

  for (let i = 0; i < a.length; i += 4) {
    let ar = a[i], ag = a[i + 1], ab = a[i + 2], aa = a[i + 3];
    let br = b[i], bg = b[i + 1], bb = b[i + 2], ba = b[i + 3];
    if (aa <= 16 && ba <= 16) continue;
    content++;
    area += Math.max(aa, ba) / 255;

    if (ground) {
      // Both over the ground → opaque colours compared directly.
      const fa = aa / 255;
      const fb = ba / 255;
      ar = ar * fa + ground[0] * (1 - fa);
      ag = ag * fa + ground[1] * (1 - fa);
      ab = ab * fa + ground[2] * (1 - fa);
      br = br * fb + ground[0] * (1 - fb);
      bg = bg * fb + ground[1] * (1 - fb);
      bb = bb * fb + ground[2] * (1 - fb);
      aa = 255;
      ba = 255;
    } else {
      const fa = aa / 255;
      const fb = ba / 255;
      ar *= fa; ag *= fa; ab *= fa;
      br *= fb; bg *= fb; bb *= fb;
    }

    const d = Math.max(
      Math.abs(ar - br),
      Math.abs(ag - bg),
      Math.abs(ab - bb),
      Math.abs(aa - ba),
    );
    errorSum += d / 255;

    if (d > tolerance) {
      mismatched++;
      heat[i] = 229;
      heat[i + 1] = 72;
      heat[i + 2] = 77;
      heat[i + 3] = Math.min(255, 110 + d);
    } else {
      // A faint grey of the reference, so the eye knows where the logo is.
      const lum = (a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114) / 255;
      const g = Math.round(150 + lum * 80);
      heat[i] = g;
      heat[i + 1] = g;
      heat[i + 2] = g;
      heat[i + 3] = Math.round(Math.max(a[i + 3], 40) * 0.55);
    }
  }

  return {
    match: area === 0 ? 1 : Math.max(0, 1 - errorSum / area),
    pixelsOff: content === 0 ? 0 : mismatched / content,
    meanError: content === 0 ? 0 : errorSum / content,
    mismatched,
    content,
    heatmap: { data: heat, width: reference.width, height: reference.height },
  };
}

/**
 * The logo's SHAPES, compared ink by ink — the number the page calls "match".
 *
 * Both images are explained the same way (`coverage.ts`: each pixel as two
 * inks and a ratio), and for every ink but the background the coverage is
 * compared: match = 1 − Σ|original − result| / Σ max(original, result).
 *
 * Why not the pixel comparison above: on an opaque background every pixel of
 * the background counted as "logo", so a whole calligraphic tip going missing
 * moved the score by a few hundredths of a percent; and a grey ink on a dark
 * ground differed by fewer RGB units than a black ink on white, so the same
 * mistake scored differently by colour. Coverage is neither.
 */
export function geometryMatch(
  original: readonly Float32Array[],
  result: readonly Float32Array[],
): { match: number; error: number; area: number } {
  let error = 0;
  let area = 0;
  for (let k = 0; k < original.length; k++) {
    const a = original[k];
    const b = result[k];
    for (let p = 0; p < a.length; p++) {
      error += Math.abs(a[p] - b[p]);
      area += a[p] > b[p] ? a[p] : b[p];
    }
  }
  return { match: area === 0 ? 1 : Math.max(0, 1 - error / area), error, area };
}
