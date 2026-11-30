/**
 * The trace itself — pure, so it runs in the worker or, as a fallback, inline.
 *
 *   source pixels ─▶ coverage (each pixel = two inks and a ratio)
 *                 ─▶ one FIELD per layer ─▶ its 0.5 contour
 *                 ─▶ lines, arcs, curves and corners (`shape.ts`)
 *
 * Colour is decided here, never by a tracer: every layer is filled with one
 * exact ink from the palette. (VTracer's own colour mode, tried first, merged a
 * red mark and a dark wordmark into ONE path filled with their average.)
 *
 * Layers are drawn largest first, and where two inks TOUCH the lower one runs
 * on a pixel underneath the upper one (`coverage.layerField`), so the shared
 * edge never shows a hairline seam — which cut-out shapes do once a browser
 * antialiases both edges. Where an upper ink borders the ground instead,
 * nothing is under it, so no lower ink can show through its edge.
 *
 * `traceRaw` is the comparison: VTracer on the untouched source with its own
 * defaults — what "just use VTracer" would give.
 */
import { analyseCoverage, fillEnclosed, hiddenBelow, layerField } from './coverage';
import { canvasRasterizer, traceLayer } from './refine';
import { emptyStats, type ShapeStats } from './shape';
import { finishSvg, wrapSvg } from './svgPost';
import type { CurveMode, Palette, Pixels } from './types';
import { VTRACER_DEFAULTS, vtrace } from './vtracer';

export interface Candidate {
  id: string;
  curve: CurveMode;
  /** Degrees. */
  cornerThreshold: number;
  /** Largest allowed distance from the edge, in source pixels. */
  maxError: number;
  /** Loops smaller than this side length (source pixels) are noise. */
  speckle: number;
}

export interface TraceJob {
  source: Pixels;
  palette: Palette;
  removeBackground: boolean;
  candidates: Candidate[];
  /** Draw doubtful corners both ways and let the pixels choose (`refine.ts`). */
  checkCorners: boolean;
}

export interface CandidateTrace {
  id: string;
  svg: string;
  pathCount: number;
  ms: number;
  /** What the outline was recognised as, summed over the layers. */
  shapes?: ShapeStats & { checked: number };
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export async function traceCandidates(job: TraceJob): Promise<CandidateTrace[]> {
  const { source, palette } = job;
  const cov = analyseCoverage(source, palette, job.removeBackground);
  const hidden = cov.order.map((_, position) => hiddenBelow(cov, position));
  const fields = cov.order.map((_, position) =>
    fillEnclosed(layerField(cov, position), hidden[position], source.width, source.height),
  );
  const rasterize = job.checkCorners ? canvasRasterizer() : null;
  const size = { width: source.width, height: source.height, workWidth: source.width, workHeight: source.height };

  const out: CandidateTrace[] = [];
  for (const candidate of job.candidates) {
    const t0 = now();
    const paths: string[] = [];
    const shapes = { ...emptyStats(), checked: 0 };
    for (let position = 0; position < cov.order.length; position++) {
      const layer = traceLayer(
        fields[position],
        source.width,
        source.height,
        {
          cornerThreshold: candidate.cornerThreshold,
          maxError: candidate.maxError,
          polygon: candidate.curve === 'polygon',
          minArea: candidate.speckle * candidate.speckle,
        },
        rasterize,
        hidden[position],
      );
      if (layer.d) {
        const hex = palette.colors[cov.order[position]].hex;
        paths.push(`<path fill="${hex}" fill-rule="evenodd" d="${layer.d}"/>`);
      }
      for (const key of Object.keys(layer.stats) as (keyof ShapeStats)[]) shapes[key] += layer.stats[key];
      shapes.checked += layer.checked;
    }
    out.push({ id: candidate.id, svg: wrapSvg(paths, size), pathCount: paths.length, ms: now() - t0, shapes });
  }
  return out;
}

export async function traceRaw(source: Pixels): Promise<CandidateTrace> {
  const t0 = now();
  const raw = await vtrace(source, VTRACER_DEFAULTS);
  const finished = finishSvg(raw, {
    palette: [],
    width: source.width,
    height: source.height,
    workWidth: source.width,
    workHeight: source.height,
  });
  return { id: 'vtracer-raw', svg: finished.svg, pathCount: finished.pathCount, ms: now() - t0 };
}
