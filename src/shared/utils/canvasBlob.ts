/**
 * A canvas as an image file — in the time the encoding takes, and no longer.
 *
 * `canvas.toBlob` looks like the obvious call and is the wrong one for a batch.
 * On the main thread Chromium encodes PNG and JPEG in IDLE time: a few rows
 * whenever the page has nothing else to do. `OffscreenCanvas.convertToBlob`
 * takes the same path there, and `willReadFrequently` does not change it —
 * all three were measured. On a page with an animation that never ends (the
 * Brand Identity hero drifts for ever) idle time is scarce, and every image
 * waits for it.
 *
 * Measured on that page, fifty icons as PNG + JPG: 8–19 seconds through
 * `toBlob`, about one second through here, for the same bytes. Nothing on
 * screen says why an export is slow, so it simply looks broken — and a second
 * export, started while the first one's toast is still up, was the one that
 * never seemed to finish.
 *
 * `toDataURL` encodes NOW. That is ~10ms of main thread for a 1024px image,
 * and every caller already yields between images (each one awaits an image
 * load), so the page keeps painting through a batch.
 *
 * Resolves `null` rather than throwing: a tainted canvas refuses to be read,
 * and the callers are assembling many files and need "this one did not come
 * out", not an abandoned export.
 */

export type CanvasImageType = 'image/png' | 'image/jpeg';

function encode(canvas: HTMLCanvasElement, type: CanvasImageType, quality?: number): Blob | null {
  if (!(canvas.width > 0) || !(canvas.height > 0)) return null;
  try {
    const url = canvas.toDataURL(type, quality);
    // An encoder that cannot produce `type` answers in PNG instead of failing.
    // A JPG that is secretly a PNG is worse than no JPG.
    if (!url.startsWith(`data:${type};base64,`)) return null;
    const binary = atob(url.slice(url.indexOf(',') + 1));
    if (binary.length === 0) return null;
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type });
  } catch {
    return null;
  }
}

/**
 * `canvas` as a PNG or a JPEG. `quality` is 0–1 and only means something for
 * a JPEG.
 *
 * A promise although the work is synchronous: the call sites read the same as
 * the `toBlob` they replace, and the encoder can move off the main thread
 * later without any of them changing.
 */
export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: CanvasImageType,
  quality?: number,
): Promise<Blob | null> {
  return Promise.resolve(encode(canvas, type, quality));
}
