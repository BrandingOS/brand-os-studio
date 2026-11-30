/**
 * PNG → SVG, the whole machine.
 *
 *  1. decode at the source's own size — nothing is downscaled or upscaled
 *  2. read the logo's inks from its FLAT pixels (exact hex values, no averages)
 *  3. explain every edge pixel as a mix of two inks — which places each edge
 *     to a fraction of a pixel (`coverage.ts`)
 *  4. read each ink's outline as what it IS — straight lines, arcs, smooth
 *     curves, corners (`shape.ts`); doubtful corners are drawn both sharp and
 *     rounded and the pixels choose (`refine.ts`)
 *  5. every fill is an exact ink; the SVG has the source's width and height
 *  6. draw the SVG back at the source's size and compare it with the original
 *     — the score is MEASURED, not claimed
 *
 * Optionally the same file also goes through plain VTracer and through the
 * imagetracerjs pass the old `/tools/logo-to-svg` page uses, scored the same
 * way, so the lab can show what each step is worth.
 */
import { traceImageToSVG } from '@/features/tools/logo-to-svg/traceImage';
import { analyseCoverage, inkCoverage } from './coverage';
import { compareImages, geometryMatch, type Fidelity } from './fidelity';
import { MAX_COLORS, extractPalette } from './palette';
import type { Candidate, CandidateTrace } from './pipeline';
import type { ShapeStats } from './shape';
import { drawToPixels, loadImage, naturalSize, renderSvg } from './raster';
import { fillsOf } from './svgPost';
import { runCandidates, runRaw } from './traceClient';
import type { Palette, Pixels, VectorizeSettings } from './types';

export type EngineId = 'brandingos' | 'vtracer-raw' | 'imagetracer';

export const ENGINE_LABEL: Record<EngineId, string> = {
  brandingos: 'BrandingOS',
  'vtracer-raw': 'VTracer (defaults)',
  imagetracer: 'Current tool (imagetracerjs)',
};

export interface EngineResult {
  engine: EngineId;
  svg: string;
  pathCount: number;
  bytes: number;
  ms: number;
  fidelity: Fidelity;
  /** Fills the SVG names. */
  fills: string[];
  /** Every fill is one of the original's own inks. */
  exactColors: boolean;
  /** Which auto-tune candidate won (BrandingOS only). */
  candidate?: string;
  /** What the outline was recognised as (BrandingOS only). */
  shapes?: ShapeStats & { checked: number };
}

export interface EngineFailure {
  engine: EngineId;
  error: string;
}

export interface VectorizeReport {
  width: number;
  height: number;
  palette: Palette;
  best: EngineResult;
  /** BrandingOS's own candidates, scored — what auto-tune chose between. */
  candidates: EngineResult[];
  comparisons: (EngineResult | EngineFailure)[];
  warnings: string[];
  totalMs: number;
}

/** The settings the machine uses when left to itself. */
export const RECOMMENDED = { cornerThreshold: 30, precision: 0.15 } as const;

export function candidatesFor(settings: VectorizeSettings): Candidate[] {
  const speckle = Math.max(0.5, settings.speckle);
  if (settings.autoTune) {
    return [
      { id: 'shape', curve: 'spline', cornerThreshold: RECOMMENDED.cornerThreshold, maxError: RECOMMENDED.precision, speckle },
    ];
  }
  return [
    {
      id: 'manual',
      curve: settings.curve,
      cornerThreshold: settings.cornerThreshold,
      maxError: settings.precision,
      speckle,
    },
  ];
}

const bytesOf = (s: string) => new Blob([s]).size;
const now = () => performance.now();

/** The original, explained once: every ink but the background, as coverage. */
interface Reference {
  source: Pixels;
  palette: Palette;
  ground: readonly [number, number, number] | undefined;
  inks: number[];
  coverage: Float32Array[];
}

function referenceOf(source: Pixels, palette: Palette, ground: Reference['ground']): Reference {
  const inks = palette.colors.map((_, k) => k).filter((k) => palette.colors[k] !== palette.background);
  const cov = analyseCoverage(source, palette, false);
  return { source, palette, ground, inks, coverage: inks.map((k) => inkCoverage(cov, k)) };
}

async function shapesMatch(ref: Reference, svg: string): Promise<{ match: number; pixels: Fidelity }> {
  const rendered = await renderSvg(svg, ref.source.width, ref.source.height);
  const pixels = compareImages(ref.source, rendered, { ground: ref.ground });
  const cov = analyseCoverage(rendered, ref.palette, false);
  const { match } = geometryMatch(
    ref.coverage,
    ref.inks.map((k) => inkCoverage(cov, k)),
  );
  return { match, pixels };
}

async function score(
  engine: EngineId,
  trace: Pick<CandidateTrace, 'svg' | 'pathCount' | 'ms' | 'id'> & Partial<Pick<CandidateTrace, 'shapes'>>,
  ref: Reference,
): Promise<EngineResult> {
  const { match, pixels } = await shapesMatch(ref, trace.svg);
  const fidelity: Fidelity = { ...pixels, match };
  const inks = new Set(ref.palette.colors.map((c) => c.hex));
  const fills = [...fillsOf(trace.svg)];
  return {
    engine,
    svg: trace.svg,
    pathCount: trace.pathCount,
    bytes: bytesOf(trace.svg),
    ms: trace.ms,
    fidelity,
    fills,
    exactColors: fills.length > 0 && fills.every((f) => inks.has(f)),
    candidate: engine === 'brandingos' ? trace.id : undefined,
    shapes: trace.shapes,
  };
}

/**
 * Better = matches more; within a hair, fewer visibly different pixels; then
 * the smaller file.
 */
function better(a: EngineResult, b: EngineResult): EngineResult {
  const diff = a.fidelity.match - b.fidelity.match;
  if (Math.abs(diff) > 0.001) return diff > 0 ? a : b;
  if (a.fidelity.mismatched !== b.fidelity.mismatched) return a.fidelity.mismatched < b.fidelity.mismatched ? a : b;
  return a.bytes <= b.bytes ? a : b;
}

export interface VectorizeOptions {
  /** Also run plain VTracer and the old imagetracerjs pass. */
  compare?: boolean;
  /** Skip the worker (tests, or a browser that refuses one). */
  inline?: boolean;
  onStage?: (stage: string) => void;
}

export async function vectorize(
  file: Blob,
  settings: VectorizeSettings,
  { compare = false, inline = false, onStage }: VectorizeOptions = {},
): Promise<VectorizeReport> {
  const t0 = now();
  onStage?.('Reading the image');
  const img = await loadImage(file);
  const { width, height } = naturalSize(img);
  if (!width || !height) throw new Error('This image has no size.');

  const source = drawToPixels(img, width, height, false);

  onStage?.('Finding the exact colours');
  const palette = extractPalette(source, settings.colorTolerance);
  if (palette.colors.length === 0) throw new Error('There is nothing to trace in this image.');

  const warnings: string[] = [];
  if (palette.unexplained > 0.03) {
    warnings.push(
      `${Math.round(palette.unexplained * 100)}% of this image is shading or texture rather than flat colour. ` +
        'A vector made of flat shapes can only approximate that part.',
    );
  }
  if (palette.colors.length >= MAX_COLORS) {
    warnings.push(`More than ${MAX_COLORS} colours — this looks like a photo or an illustration, not a flat logo.`);
  }
  const removeBackground = settings.background === 'remove' && palette.background !== null;
  if (settings.background === 'remove' && !palette.background) {
    warnings.push('No solid background was found, so there was nothing to remove.');
  }
  const ground = removeBackground
    ? ([palette.background!.r, palette.background!.g, palette.background!.b] as const)
    : undefined;

  onStage?.('Tracing the shapes');
  const traces = await runCandidates(
    { source, palette, removeBackground, candidates: candidatesFor(settings), checkCorners: settings.checkCorners },
    { inline },
  );

  onStage?.('Comparing with the original');
  const ref = referenceOf(source, palette, ground);
  const candidates: EngineResult[] = [];
  for (const trace of traces) candidates.push(await score('brandingos', trace, ref));
  const best = candidates.reduce(better);

  const comparisons: (EngineResult | EngineFailure)[] = [];
  if (compare) {
    onStage?.('Running the other engines');
    try {
      const raw = await runRaw(source, { inline });
      comparisons.push(await score('vtracer-raw', raw, ref));
    } catch (err) {
      comparisons.push({ engine: 'vtracer-raw', error: (err as Error).message });
    }
    try {
      const t = now();
      const svg = await traceImageToSVG(file as File);
      const pathCount = (svg.match(/<path\b/g) ?? []).length;
      comparisons.push(await score('imagetracer', { id: 'imagetracer', svg, pathCount, ms: now() - t }, ref));
    } catch (err) {
      comparisons.push({ engine: 'imagetracer', error: (err as Error).message });
    }
  }

  return { width, height, palette, best, candidates, comparisons, warnings, totalMs: now() - t0 };
}

export const isFailure = (r: EngineResult | EngineFailure): r is EngineFailure => 'error' in r;
