/**
 * The encoder, against a real canvas — jsdom has none to encode.
 *
 * What is pinned here is the OUTPUT. The reason this helper exists is speed on
 * a page that is never idle, and that is pinned where it bit: the Brand
 * Identity page's "exports them again on the next attempt" test presses the
 * real button on the real, animating page and has to see the zip in time.
 */
import { describe, expect, it } from 'vitest';
import { canvasToBlob } from '../canvasBlob';

function canvasWith(width: number, height: number, paint?: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  if (paint) paint(canvas.getContext('2d')!);
  return canvas;
}

async function pixelOf(blob: Blob, x: number, y: number) {
  const bitmap = await createImageBitmap(blob);
  const canvas = canvasWith(bitmap.width, bitmap.height, (ctx) => ctx.drawImage(bitmap, 0, 0));
  return {
    size: [bitmap.width, bitmap.height],
    rgba: [...canvas.getContext('2d')!.getImageData(x, y, 1, 1).data],
  };
}

describe('canvasToBlob', () => {
  it('writes a PNG that keeps what was drawn and what was left clear', async () => {
    const canvas = canvasWith(64, 32, (ctx) => {
      ctx.fillStyle = '#FF0000';
      ctx.fillRect(0, 0, 32, 32);
    });
    const blob = await canvasToBlob(canvas, 'image/png');
    expect(blob!.type).toBe('image/png');
    const inked = await pixelOf(blob!, 8, 8);
    expect(inked.size).toEqual([64, 32]);
    expect(inked.rgba).toEqual([255, 0, 0, 255]);
    expect((await pixelOf(blob!, 48, 8)).rgba[3]).toBe(0);
  });

  it('writes a real JPEG — not a PNG under another name', async () => {
    const canvas = canvasWith(40, 40, (ctx) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 40, 40);
    });
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
    expect(blob!.type).toBe('image/jpeg');
    // The file says so itself: every JPEG opens FF D8.
    const head = new Uint8Array(await blob!.slice(0, 2).arrayBuffer());
    expect([...head]).toEqual([0xff, 0xd8]);
    const { rgba } = await pixelOf(blob!, 20, 20);
    expect(Math.min(rgba[0], rgba[1], rgba[2])).toBeGreaterThan(250);
  });

  it('resolves null for a canvas with no area instead of an empty file', async () => {
    expect(await canvasToBlob(canvasWith(0, 10), 'image/png')).toBeNull();
    expect(await canvasToBlob(canvasWith(10, 0), 'image/jpeg', 0.9)).toBeNull();
  });

  it('resolves null for a canvas that may not be read, and does not throw', async () => {
    const canvas = canvasWith(10, 10);
    canvas.toDataURL = () => {
      throw new DOMException('The canvas has been tainted', 'SecurityError');
    };
    expect(await canvasToBlob(canvas, 'image/png')).toBeNull();
  });

  it('resolves null when the browser answers in a different format than asked', async () => {
    const canvas = canvasWith(10, 10);
    const png = canvas.toDataURL('image/png');
    canvas.toDataURL = () => png;
    expect(await canvasToBlob(canvas, 'image/jpeg', 0.9)).toBeNull();
  });
});
