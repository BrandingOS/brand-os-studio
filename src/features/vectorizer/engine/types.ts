/**
 * The vectorizer's vocabulary.
 *
 * Everything in `engine/` works on `Pixels` — a plain `{ data, width, height }`
 * — rather than on `ImageData`, so the pure steps (palette, snapping) run in a
 * worker, in jsdom and in the page alike.
 */

export interface Pixels {
  /** RGBA, unpremultiplied, row-major — exactly what `getImageData` returns. */
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface PaletteColor {
  /** `#rrggbb`, lower case — a colour that really occurs in the artwork. */
  hex: string;
  r: number;
  g: number;
  b: number;
  /** Share of the artwork's flat (non-edge) pixels this colour covers, 0–1. */
  share: number;
}

export interface Palette {
  colors: PaletteColor[];
  /** The colour that fills the artwork's border, when it has an opaque one. */
  background: PaletteColor | null;
  /**
   * Share of the opaque artwork that no palette colour explains (gradients,
   * photographs, heavy JPEG noise). Above a few percent, an exact flat-colour
   * vector of this image does not exist, and the page says so.
   */
  unexplained: number;
}

export type CurveMode = 'spline' | 'polygon';

export interface VectorizeSettings {
  curve: CurveMode;
  /** Degrees. How much sharper than the curve around it a turn must be to be a corner. */
  cornerThreshold: number;
  /** Largest distance the outline may stray from the edge, in source pixels. */
  precision: number;
  /** Shapes smaller than this many SOURCE pixels are treated as noise. */
  speckle: number;
  /** Drop the border colour so the logo comes out on a transparent ground. */
  background: 'keep' | 'remove';
  /** How far apart (RGB distance) two flat colours may be and still be one. */
  colorTolerance: number;
  /** Use the recommended precision and corner settings; off, the ones above. */
  autoTune: boolean;
  /**
   * Draw each doubtful corner both sharp and rounded, and keep the reading
   * the original's pixels support.
   */
  checkCorners: boolean;
}

export const DEFAULT_SETTINGS: VectorizeSettings = {
  curve: 'spline',
  cornerThreshold: 30,
  precision: 0.15,
  speckle: 2,
  background: 'keep',
  colorTolerance: 24,
  autoTune: true,
  checkCorners: true,
};
