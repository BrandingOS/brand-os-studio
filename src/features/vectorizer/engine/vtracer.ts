/**
 * VTracer, in the browser.
 *
 * `vtracer-wasm` (MIT) is the visioncortex tracer compiled to WebAssembly —
 * colour-aware, spline-fitting, no server and no cost. Potrace was considered
 * and left out: it only traces one colour at a time, and it is GPL, which a
 * closed product cannot ship to browsers.
 *
 * The package's loader looks for `vtracer_bg.wasm`, but the file it ships is
 * `vtracer.wasm`, so the url is always handed to it explicitly.
 */
import init, { to_svg } from 'vtracer-wasm';
import wasmUrl from 'vtracer-wasm/vtracer.wasm?url';
import type { CurveMode, Pixels } from './types';

let ready: Promise<unknown> | null = null;

export function loadVtracer(): Promise<unknown> {
  if (!ready) {
    ready = init({ module_or_path: wasmUrl }).catch((err) => {
      ready = null; // a failed download must not disable tracing for the session
      throw err;
    });
  }
  return ready;
}

/** VTracer's own options, named as its wasm binding reads them. */
export interface VtracerConfig {
  binary: boolean;
  mode: CurveMode | 'pixel';
  hierarchical: 'stacked' | 'cutout';
  /**
   * RADIANS — not the degrees VTracer's CLI and demo take. This binding hands
   * the value straight to the core, which works in radians; passing 60 meant
   * "never a corner" and every square came out with rounded corners (measured:
   * 60, 10 and π all gave the same path).
   */
  cornerThreshold: number;
  lengthThreshold: number;
  maxIterations: number;
  /** Radians, like `cornerThreshold`. */
  spliceThreshold: number;
  /** Side length, in working pixels, below which a patch is noise. */
  filterSpeckle: number;
  /** Bits kept per channel, 1–7. (8 panics inside the wasm build.) */
  colorPrecision: number;
  layerDifference: number;
  /** Decimal places in path data. */
  pathPrecision: number;
}

export const deg = (d: number) => (d * Math.PI) / 180;

/** VTracer's defaults, as its own demo ships them — the "raw" comparison. */
export const VTRACER_DEFAULTS: VtracerConfig = {
  binary: false,
  mode: 'spline',
  hierarchical: 'stacked',
  cornerThreshold: deg(60),
  lengthThreshold: 4,
  maxIterations: 10,
  spliceThreshold: deg(45),
  filterSpeckle: 4,
  colorPrecision: 6,
  layerDifference: 16,
  pathPrecision: 2,
};

/** Every field is required: a missing one panics inside the wasm, it is not defaulted. */
export async function vtrace(px: Pixels, config: VtracerConfig): Promise<string> {
  await loadVtracer();
  const bytes = new Uint8Array(px.data.buffer, px.data.byteOffset, px.data.byteLength);
  return to_svg(bytes, px.width, px.height, config);
}
