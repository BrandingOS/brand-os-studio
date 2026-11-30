/**
 * The DOM half: decoding files, upscaling, and drawing an SVG back to pixels.
 *
 * Kept apart from the pure steps so those can run in a worker and in jsdom.
 */
import type { Pixels } from './types';

export function loadImage(src: Blob | string): Promise<HTMLImageElement> {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('This file could not be read as an image.'));
    img.src = url;
  }).finally(() => {
    if (typeof src !== 'string') {
      // Revoke after decode: the element keeps the decoded bitmap.
      setTimeout(() => URL.revokeObjectURL(url), 0);
    }
  }) as Promise<HTMLImageElement>;
}

function context(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas is not available in this browser.');
  return { canvas, ctx };
}

/** The image at `scale` × its natural size, smoothly interpolated. */
export function drawToPixels(img: CanvasImageSource, width: number, height: number, smooth = true): Pixels {
  const { ctx } = context(width, height);
  ctx.imageSmoothingEnabled = smooth;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);
  return { data, width, height };
}

export function naturalSize(img: HTMLImageElement): { width: number; height: number } {
  return { width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
}

/** Draw an SVG string at an exact pixel size. */
export async function renderSvg(svg: string, width: number, height: number): Promise<Pixels> {
  const img = await loadImage(new Blob([svg], { type: 'image/svg+xml' }));
  return drawToPixels(img, width, height);
}

export function pixelsToDataUrl(px: Pixels): string {
  const { canvas, ctx } = context(px.width, px.height);
  ctx.putImageData(new ImageData(new Uint8ClampedArray(px.data), px.width, px.height), 0, 0);
  return canvas.toDataURL('image/png');
}
