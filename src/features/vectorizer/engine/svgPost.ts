/**
 * The tracer's SVG, finished: exact inks, the source's size, nothing extra.
 *
 * VTracer writes one `<path fill="…" transform="translate(…)"/>` per shape at
 * the WORKING resolution. Three things are done to that, all string-level so
 * it runs in a worker as well as on the page:
 *
 *  - every fill is snapped to the nearest palette ink, so the file names only
 *    colours the original really uses (the tracer can average a shape's
 *    pixels; we never let that reach the file);
 *  - the root is rewritten with a `viewBox` in working units and the SOURCE's
 *    width/height, so the drawing is exactly as large as the PNG was while its
 *    coordinates keep the upscaled precision;
 *  - a fill that is no palette ink at all (the tracer's transparency key) is
 *    dropped.
 */
import { dist2, nearestIndex, parseHex } from './palette';
import type { PaletteColor } from './types';

/** A fill further than this from every ink is not artwork. */
const FOREIGN_FILL = 48 * 48;

export interface FinishOptions {
  palette: readonly PaletteColor[];
  /** The source PNG's size. */
  width: number;
  height: number;
  /** The working size the tracer saw. */
  workWidth: number;
  workHeight: number;
}

export interface FinishedSvg {
  svg: string;
  pathCount: number;
}

const PATH_RE = /<path\b[^>]*>/g;
const FILL_RE = /\bfill="([^"]*)"/;

export function finishSvg(raw: string, opts: FinishOptions): FinishedSvg {
  const { palette, width, height, workWidth, workHeight } = opts;
  const paths: string[] = [];
  for (const match of raw.match(PATH_RE) ?? []) {
    let tag = match.endsWith('/>') ? match : match.replace(/>$/, '/>');
    const fill = FILL_RE.exec(tag);
    if (fill && palette.length > 0) {
      const rgb = parseHex(fill[1]);
      if (!rgb) continue;
      const k = nearestIndex(palette, rgb[0], rgb[1], rgb[2]);
      const ink = palette[k];
      if (dist2(rgb[0], rgb[1], rgb[2], ink.r, ink.g, ink.b) > FOREIGN_FILL) continue;
      tag = tag.replace(FILL_RE, `fill="${ink.hex}"`);
    }
    paths.push(tag);
  }
  const svg = wrapSvg(paths, opts);
  return { svg, pathCount: paths.length };
}

/** The `<path …/>` elements of a tracer's output, self-closed. */
export function pathTags(raw: string): string[] {
  return (raw.match(PATH_RE) ?? []).map((t) => (t.endsWith('/>') ? t : t.replace(/>$/, '/>')));
}

export function withFill(tag: string, hex: string): string {
  return FILL_RE.test(tag) ? tag.replace(FILL_RE, `fill="${hex}"`) : tag.replace(/\/>$/, ` fill="${hex}"/>`);
}

/** The finished document: the source's size outside, working units inside. */
export function wrapSvg(
  paths: readonly string[],
  { width, height, workWidth, workHeight }: Pick<FinishOptions, 'width' | 'height' | 'workWidth' | 'workHeight'>,
): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" ` +
    `viewBox="0 0 ${workWidth} ${workHeight}">\n` +
    paths.join('\n') +
    '\n</svg>\n'
  );
}

/** The fills an SVG names, lower-cased — what a test or the page checks. */
export function fillsOf(svg: string): Set<string> {
  const out = new Set<string>();
  for (const m of svg.matchAll(/\bfill="(#[0-9a-fA-F]{3,6})"/g)) out.add(m[1].toLowerCase());
  return out;
}
