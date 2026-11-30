/**
 * PNG twins of a piece of artwork, at the artwork's own shape.
 *
 * A logo is handed over as the file the brand uploaded, and that is right — but
 * an SVG is no use to someone dropping a logo into a slide deck or an e-mail
 * signature. They need a PNG, at a size, with nothing behind it.
 *
 * Why this is not one of the rasterizers already in the repo: each of those
 * answers a different question. `shared/brand/rasterizeLogo` pads the mark into
 * a SQUARE for an image model; `setup/utils/downloads.svgToRasterBlob` STRETCHES
 * an SVG string to a square. A logo is rarely square, and a wordmark squeezed
 * into one is not the brand's logo any more. Here the long edge is the size
 * asked for and the other edge follows the drawing.
 *
 * Two rules that are easy to lose:
 *
 *  - **A vector with no intrinsic size has no shape to follow.** Browsers give
 *    such an SVG a 300×150 box whatever it contains, and Chrome draws nothing
 *    at all through some `drawImage` forms. So the size is read from the
 *    markup (`width`/`height`, else `viewBox`) and written back onto the root
 *    before it is ever decoded.
 *  - **A bitmap is never enlarged.** A 600px PNG "exported at 2000px" is the
 *    same 600 pixels, blurred. The sizes a bitmap gets are the ones it already
 *    has the pixels for.
 */

import { canvasToBlob } from '@/shared/utils/canvasBlob';

export interface PngRendition {
  /** The long edge, in pixels. */
  edge: number;
  width: number;
  height: number;
  blob: Blob;
}

export interface RenderedArtwork {
  /** True when the source is an SVG and every size is exact. */
  vector: boolean;
  /** The source's own size — intrinsic for a vector, natural for a bitmap. */
  width: number;
  height: number;
  renditions: PngRendition[];
}

/** How far into a file we look for `<svg` when the type did not say. */
const SNIFF_BYTES = 4096;

async function looksLikeSvg(blob: Blob): Promise<boolean> {
  const type = blob.type.toLowerCase();
  if (type.includes('svg')) return true;
  // A declared bitmap is a bitmap. Only an unlabelled or text payload is
  // worth opening — storage often serves SVGs as `text/plain` or with no type.
  if (type && !type.startsWith('text/') && type !== 'application/octet-stream' && type !== 'application/xml') {
    return false;
  }
  try {
    return /<svg[\s>]/i.test(await blob.slice(0, SNIFF_BYTES).text());
  } catch {
    return false;
  }
}

/** `120`, `120px`, `40mm` → the number and its unit. NaN for `100%`, `auto`. */
function readLength(value: string | null): { n: number; unit: string } {
  const m = /^\s*([0-9]*\.?[0-9]+)\s*(px|pt|pc|mm|cm|in)?\s*$/i.exec(value ?? '');
  return m ? { n: parseFloat(m[1]), unit: (m[2] ?? 'px').toLowerCase() } : { n: NaN, unit: '' };
}

/**
 * An SVG re-issued at an exact pixel size.
 *
 * The shape comes from `width`/`height` when both are real lengths in one unit,
 * otherwise from the `viewBox`, otherwise from the 300×150 box a browser would
 * have assumed anyway. A root with a size but no `viewBox` is given one first:
 * without it, changing `width` moves the edge of the canvas instead of scaling
 * the drawing, and the logo comes out as its own top-left corner.
 */
function sizedSvg(
  text: string,
  longEdge: number,
): { markup: string; width: number; height: number; intrinsic: { width: number; height: number } } | null {
  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  } catch {
    return null;
  }
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== 'svg') return null;
  if (root.getElementsByTagName('parsererror').length > 0) return null;

  const box = (root.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  const hasBox = box.length === 4 && box.every(Number.isFinite) && box[2] > 0 && box[3] > 0;
  const w = readLength(root.getAttribute('width'));
  const h = readLength(root.getAttribute('height'));
  const hasSize = w.n > 0 && h.n > 0 && w.unit === h.unit;

  let iw: number;
  let ih: number;
  if (hasSize) {
    iw = w.n;
    ih = h.n;
    if (!hasBox) root.setAttribute('viewBox', `0 0 ${iw} ${ih}`);
  } else if (hasBox) {
    iw = box[2];
    ih = box[3];
  } else {
    iw = 300;
    ih = 150;
    root.setAttribute('viewBox', `0 0 ${iw} ${ih}`);
  }

  const scale = longEdge / Math.max(iw, ih);
  const width = Math.max(1, Math.round(iw * scale));
  const height = Math.max(1, Math.round(ih * scale));
  root.setAttribute('width', String(width));
  root.setAttribute('height', String(height));
  if (!root.getAttribute('xmlns')) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

  return {
    markup: new XMLSerializer().serializeToString(root),
    width,
    height,
    intrinsic: { width: iw, height: ih },
  };
}

function loadImage(blob: Blob): Promise<{ img: HTMLImageElement; release: () => void }> {
  return new Promise((resolve, reject) => {
    // A blob URL is same-origin, so the canvas it is drawn to stays readable
    // whatever host the bytes were first fetched from.
    const url = URL.createObjectURL(blob);
    const release = () => URL.revokeObjectURL(url);
    const img = new Image();
    img.onload = () => resolve({ img, release });
    img.onerror = () => {
      release();
      reject(new Error('artwork could not be decoded'));
    };
    img.src = url;
  });
}

export type RasterFormat = 'png' | 'jpg';

async function draw(
  img: HTMLImageElement,
  width: number,
  height: number,
  format: RasterFormat = 'png',
): Promise<Blob | null> {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    // A PNG keeps its ground transparent, which is the point of a PNG. A JPG
    // has no alpha at all: left unfilled, every transparent pixel is BLACK.
    if (format === 'jpg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);
    // Not `canvas.toBlob`: on a page that is never idle it waits for a quiet
    // moment that rarely comes. See `shared/utils/canvasBlob.ts`.
    return format === 'jpg' ? await canvasToBlob(canvas, 'image/jpeg', 0.92) : await canvasToBlob(canvas, 'image/png');
  } catch {
    // A tainted canvas throws on read. No image is better than a crash.
    return null;
  }
}

const drawPng = (img: HTMLImageElement, width: number, height: number) => draw(img, width, height, 'png');

/**
 * Render `blob` as PNGs whose long edge is each of `edges`.
 *
 * Resolves `null` when the artwork cannot be read at all. A bitmap smaller than
 * every requested edge resolves with no renditions — that is not a failure, the
 * original file already IS the largest honest PNG of it.
 */
export async function renderPngs(blob: Blob, edges: readonly number[]): Promise<RenderedArtwork | null> {
  const wanted = [...new Set(edges)].filter((e) => e > 0).sort((a, b) => a - b);
  if (wanted.length === 0) return null;

  try {
    if (await looksLikeSvg(blob)) {
      const text = await blob.text();
      const renditions: PngRendition[] = [];
      let intrinsic = { width: 0, height: 0 };
      for (const edge of wanted) {
        // Re-issued per size rather than drawn once and scaled: the browser
        // rasterizes an SVG image at its declared size, so each PNG is cut
        // from the vector instead of resampled from a neighbour.
        const sized = sizedSvg(text, edge);
        if (!sized) return null;
        intrinsic = sized.intrinsic;
        const { img, release } = await loadImage(new Blob([sized.markup], { type: 'image/svg+xml' }));
        try {
          const out = await drawPng(img, sized.width, sized.height);
          if (out) renditions.push({ edge, width: sized.width, height: sized.height, blob: out });
        } finally {
          release();
        }
      }
      return { vector: true, ...intrinsic, renditions };
    }

    const { img, release } = await loadImage(blob);
    try {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      if (!(iw > 0) || !(ih > 0)) return null;
      const longest = Math.max(iw, ih);
      const renditions: PngRendition[] = [];
      for (const edge of wanted) {
        if (edge > longest) continue;
        const scale = edge / longest;
        const width = Math.max(1, Math.round(iw * scale));
        const height = Math.max(1, Math.round(ih * scale));
        const out = await drawPng(img, width, height);
        if (out) renditions.push({ edge, width, height, blob: out });
      }
      return { vector: false, width: iw, height: ih, renditions };
    } finally {
      release();
    }
  } catch {
    return null;
  }
}

/**
 * One raster of `blob`, long edge `edge`, as a PNG or a white-backed JPG.
 *
 * For the things the bundle draws itself — a colour swatch, the palette sheet —
 * where the source is an SVG we wrote and one size of each format is enough.
 * Follows the same two rules as `renderPngs`: the drawing's own shape, and a
 * bitmap is never enlarged.
 */
export async function renderRaster(blob: Blob, edge: number, format: RasterFormat): Promise<Blob | null> {
  if (!(edge > 0)) return null;
  try {
    if (await looksLikeSvg(blob)) {
      const sized = sizedSvg(await blob.text(), edge);
      if (!sized) return null;
      const { img, release } = await loadImage(new Blob([sized.markup], { type: 'image/svg+xml' }));
      try {
        return await draw(img, sized.width, sized.height, format);
      } finally {
        release();
      }
    }
    const { img, release } = await loadImage(blob);
    try {
      const longest = Math.max(img.naturalWidth, img.naturalHeight);
      if (!(longest > 0)) return null;
      const scale = Math.min(1, edge / longest);
      return await draw(
        img,
        Math.max(1, Math.round(img.naturalWidth * scale)),
        Math.max(1, Math.round(img.naturalHeight * scale)),
        format,
      );
    } finally {
      release();
    }
  } catch {
    return null;
  }
}
