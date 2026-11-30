/**
 * PNG twins, drawn by a real canvas.
 *
 * jsdom cannot decode an image or read a pixel, and every rule in `renderPng`
 * is about what a browser does with one: the 300×150 box it invents for a
 * sizeless SVG, the corner it shows when a size is changed without a viewBox,
 * the blur it produces when a bitmap is enlarged. So this runs in Chromium and
 * looks at the pixels.
 */
import { describe, expect, it } from 'vitest';
import { renderPngs, renderRaster } from '../renderPng';

const svg = (markup: string, type = 'image/svg+xml') => new Blob([markup], { type });

/** Decode a PNG blob and hand back its size and a pixel reader. */
async function decode(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  return {
    width: bitmap.width,
    height: bitmap.height,
    /** RGBA at a position given as fractions of the width and height. */
    at(fx: number, fy: number) {
      const x = Math.min(bitmap.width - 1, Math.floor(fx * bitmap.width));
      const y = Math.min(bitmap.height - 1, Math.floor(fy * bitmap.height));
      return [...ctx.getImageData(x, y, 1, 1).data];
    },
  };
}

/** A bitmap of a given size, as a PNG blob — a logo someone uploaded as PNG. */
function bitmapPng(width: number, height: number, fill = '#FF0000'): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, width, height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
}

/** A 2:1 mark: red everywhere except a transparent top-left quarter. */
const WIDE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100">
  <rect x="100" y="0" width="100" height="100" fill="#FF0000"/>
  <rect x="0" y="50" width="100" height="50" fill="#FF0000"/>
</svg>`;

describe('a vector logo', () => {
  it('follows the drawing’s own shape when the SVG declares no size', async () => {
    // No width, no height — a browser would have called this 300×150.
    const art = (await renderPngs(svg(WIDE), [500, 1000, 2000]))!;
    expect(art.vector).toBe(true);
    expect(art.renditions.map((r) => [r.edge, r.width, r.height])).toEqual([
      [500, 500, 250],
      [1000, 1000, 500],
      [2000, 2000, 1000],
    ]);
    const png = await decode(art.renditions[2].blob);
    expect([png.width, png.height]).toEqual([2000, 1000]);
  });

  it('keeps the ground transparent', async () => {
    const art = (await renderPngs(svg(WIDE), [500]))!;
    const png = await decode(art.renditions[0].blob);
    // Top-left quarter is empty in the artwork — it must be empty in the PNG.
    expect(png.at(0.1, 0.1)[3]).toBe(0);
    // …and the drawing is drawn, in its own colour.
    expect(png.at(0.75, 0.5)).toEqual([255, 0, 0, 255]);
    expect(png.at(0.25, 0.75)).toEqual([255, 0, 0, 255]);
  });

  it('scales the DRAWING, not just the canvas, when there is a size but no viewBox', async () => {
    // Without a viewBox, a bigger `width` shows the artwork's top-left corner
    // in a bigger empty box. The far edge would come out transparent.
    const sized = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40">
      <rect width="40" height="40" fill="#0000FF"/>
    </svg>`;
    const art = (await renderPngs(svg(sized), [1000]))!;
    const png = await decode(art.renditions[0].blob);
    expect([png.width, png.height]).toEqual([1000, 1000]);
    expect(png.at(0.05, 0.05)).toEqual([0, 0, 255, 255]);
    expect(png.at(0.95, 0.95)).toEqual([0, 0, 255, 255]);
  });

  it('reads the shape from physical units too', async () => {
    const mm = `<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="30mm" viewBox="0 0 90 30">
      <rect width="90" height="30" fill="#00FF00"/>
    </svg>`;
    const art = (await renderPngs(svg(mm), [900]))!;
    expect([art.renditions[0].width, art.renditions[0].height]).toEqual([900, 300]);
    expect((await decode(art.renditions[0].blob)).at(0.95, 0.9)).toEqual([0, 255, 0, 255]);
  });

  it('recognises an SVG that storage served without a type', async () => {
    const art = await renderPngs(svg(`<?xml version="1.0"?>\n<!-- exported -->\n${WIDE}`, ''), [500]);
    expect(art?.vector).toBe(true);
    expect(art?.renditions[0].width).toBe(500);
  });

  it('makes a tall mark tall', async () => {
    const tall = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 200"><rect width="50" height="200" fill="#000"/></svg>`;
    const art = (await renderPngs(svg(tall), [1000]))!;
    expect([art.renditions[0].width, art.renditions[0].height]).toEqual([250, 1000]);
  });
});

describe('a bitmap logo', () => {
  it('is reduced, keeping its shape', async () => {
    const art = (await renderPngs(await bitmapPng(2400, 800), [500, 1000, 2000]))!;
    expect(art.vector).toBe(false);
    expect([art.width, art.height]).toEqual([2400, 800]);
    expect(art.renditions.map((r) => [r.width, r.height])).toEqual([
      [500, 167],
      [1000, 333],
      [2000, 667],
    ]);
    const png = await decode(art.renditions[0].blob);
    expect([png.width, png.height]).toEqual([500, 167]);
    expect(png.at(0.5, 0.5)).toEqual([255, 0, 0, 255]);
  });

  it('is never enlarged — only the sizes it has the pixels for', async () => {
    const art = (await renderPngs(await bitmapPng(800, 400), [500, 1000, 2000]))!;
    expect(art.renditions.map((r) => r.edge)).toEqual([500]);
  });

  it('gets no renditions at all when it is smaller than every size', async () => {
    const art = (await renderPngs(await bitmapPng(320, 160), [500, 1000, 2000]))!;
    // Not a failure: the original file is already the largest honest PNG.
    expect(art).not.toBeNull();
    expect(art.renditions).toEqual([]);
  });
});

describe('something that is not artwork', () => {
  it('resolves null instead of throwing', async () => {
    expect(await renderPngs(new Blob(['not an image'], { type: 'image/png' }), [500])).toBeNull();
    expect(await renderPngs(svg('<svg xmlns="http://www.w3.org/2000/svg"><unclosed></svg>'), [500])).toBeNull();
    expect(await renderPngs(new Blob([], { type: 'image/png' }), [500])).toBeNull();
  });

  it('resolves null when asked for no sizes', async () => {
    expect(await renderPngs(svg(WIDE), [])).toBeNull();
  });
});

describe('renderRaster — one PNG or JPG of a drawing the bundle made', () => {
  const SWATCH = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="#FFCC00"/>
  </svg>`;

  it('renders a colour swatch as a PNG of exactly that colour', async () => {
    const png = await decode((await renderRaster(svg(SWATCH), 1024, 'png'))!);
    expect([png.width, png.height]).toEqual([1024, 1024]);
    expect(png.at(0.5, 0.5)).toEqual([255, 204, 0, 255]);
    expect(png.at(0.01, 0.99)).toEqual([255, 204, 0, 255]);
  });

  it('renders the same swatch as a JPG, close enough to be the same colour', async () => {
    const blob = (await renderRaster(svg(SWATCH), 1024, 'jpg'))!;
    expect(blob.type).toBe('image/jpeg');
    const [r, g, b] = (await decode(blob)).at(0.5, 0.5);
    // JPEG is lossy, but a flat field must not drift visibly.
    expect(Math.abs(r - 255)).toBeLessThanOrEqual(3);
    expect(Math.abs(g - 204)).toBeLessThanOrEqual(3);
    expect(Math.abs(b - 0)).toBeLessThanOrEqual(3);
  });

  it('puts white — not black — behind anything transparent in a JPG', async () => {
    // JPG has no alpha. Unfilled, every empty pixel of the sheet is black.
    const jpg = await decode((await renderRaster(svg(WIDE), 800, 'jpg'))!);
    expect([jpg.width, jpg.height]).toEqual([800, 400]);
    const [r, g, b] = jpg.at(0.1, 0.1); // the artwork's empty quarter
    expect(Math.min(r, g, b)).toBeGreaterThan(245);
    // …while the PNG of the same drawing keeps it empty.
    expect((await decode((await renderRaster(svg(WIDE), 800, 'png'))!)).at(0.1, 0.1)[3]).toBe(0);
  });

  it('follows the drawing’s shape for a wide sheet', async () => {
    const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300" viewBox="0 0 1200 300"><rect width="1200" height="300" fill="#fff"/></svg>`;
    const png = await decode((await renderRaster(svg(sheet), 2400, 'png'))!);
    expect([png.width, png.height]).toEqual([2400, 600]);
  });

  it('resolves null for something it cannot draw', async () => {
    expect(await renderRaster(new Blob(['nope'], { type: 'image/png' }), 512, 'png')).toBeNull();
    expect(await renderRaster(svg(SWATCH), 0, 'png')).toBeNull();
  });
});
