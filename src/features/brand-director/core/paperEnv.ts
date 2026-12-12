/**
 * Lets Paper.js load where there is no canvas (Node, jsdom).
 *
 * We only use its geometry, but on import it probes a 2D context for blend-mode
 * support and throws when the host has a canvas element that cannot give one.
 * Import this BEFORE paper; a real browser is left completely alone.
 */
const g = globalThis as unknown as {
  self?: unknown;
  window?: unknown;
  HTMLCanvasElement?: { prototype: { getContext: unknown } };
  navigator?: { userAgent?: string };
};

/** Gives the host its canvas back. `geo.ts` calls it once Paper has loaded. */
export let restoreCanvas = (): void => {};

if (typeof g.window === 'undefined') {
  if (typeof g.self === 'undefined') g.self = { navigator: { userAgent: 'node' } };
} else if (/jsdom/i.test(g.navigator?.userAgent ?? '') && g.HTMLCanvasElement) {
  const proto = g.HTMLCanvasElement.prototype;
  const original = proto.getContext;
  const noop: unknown = new Proxy(
    {},
    { get: (_t, k) => (k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => undefined), set: () => true },
  );
  proto.getContext = () => noop;
  restoreCanvas = () => {
    proto.getContext = original;
  };
}
