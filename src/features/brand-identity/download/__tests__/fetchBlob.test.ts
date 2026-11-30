/**
 * Reading a url as bytes.
 *
 * The contract is narrow and absolute: a Blob, or `null`. Never a throw, never
 * a promise that stays pending — a bundle of forty files cannot be at the mercy
 * of the one that hangs.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dataUrlToBlob, fetchAsBlob, mapPool, withDeadline } from '../fetchBlob';

const textOf = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(blob);
  });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('dataUrlToBlob', () => {
  it('decodes base64 and keeps the media type', async () => {
    const blob = dataUrlToBlob(`data:image/svg+xml;base64,${btoa('<svg/>')}`)!;
    expect(blob.type).toBe('image/svg+xml');
    expect(await textOf(blob)).toBe('<svg/>');
  });

  it('decodes a percent-encoded payload', async () => {
    const blob = dataUrlToBlob('data:image/svg+xml,%3Csvg%2F%3E')!;
    expect(await textOf(blob)).toBe('<svg/>');
  });

  it('preserves binary bytes exactly', () => {
    const blob = dataUrlToBlob('data:font/ttf;base64,AAECAw==')!;
    expect(blob.size).toBe(4);
    expect(blob.type).toBe('font/ttf');
  });

  it('returns null for something that is not a readable data url', () => {
    expect(dataUrlToBlob('https://cdn.test/a.png')).toBeNull();
    expect(dataUrlToBlob('data:image/png;base64')).toBeNull();
    expect(dataUrlToBlob('data:image/png;base64,%%%not-base64%%%')).toBeNull();
  });
});

describe('fetchAsBlob', () => {
  it('reads a data url without touching the network', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const blob = await fetchAsBlob(`data:text/plain;base64,${btoa('hello')}`);
    expect(await textOf(blob!)).toBe('hello');
    // No request: it works offline, and no content-security policy can refuse it.
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('resolves null for a response that is not ok', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, blob: async () => new Blob(['x']) })));
    expect(await fetchAsBlob('https://cdn.test/gone.png')).toBeNull();
  });

  it('resolves null for an empty body — a 0-byte logo is not a logo', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => new Blob([]) })));
    expect(await fetchAsBlob('https://cdn.test/empty.png')).toBeNull();
  });

  it('resolves null when the request rejects', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))));
    expect(await fetchAsBlob('https://cdn.test/offline.png')).toBeNull();
  });

  it('gives up on a request that never answers', async () => {
    vi.useFakeTimers();
    // Answers only by being aborted — a stalled connection.
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: { signal: AbortSignal }) =>
          new Promise((_resolve, reject) => {
            init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
          }),
      ),
    );
    const pending = fetchAsBlob('https://cdn.test/stalled.png', 5_000);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await pending).toBeNull();
  });

  it('resolves null for no url at all', async () => {
    expect(await fetchAsBlob('')).toBeNull();
  });
});

describe('withDeadline', () => {
  it('passes a value through when it arrives in time', async () => {
    expect(await withDeadline(Promise.resolve('ok'), 1_000)).toEqual({ settled: true, value: 'ok' });
  });

  it('keeps "answered with nothing" apart from "never answered"', async () => {
    // The first is a fact about the thing; the second is a fact about the wire.
    expect(await withDeadline(Promise.resolve(null), 1_000)).toEqual({ settled: true, value: null });

    vi.useFakeTimers();
    const pending = withDeadline(new Promise(() => {}), 1_000);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await pending).toEqual({ settled: false });
  });

  it('turns a rejection into "did not settle" rather than throwing', async () => {
    expect(await withDeadline(Promise.reject(new Error('boom')), 1_000)).toEqual({ settled: false });
  });
});

describe('mapPool', () => {
  it('returns results in the order of the input, whatever finishes first', async () => {
    const out = await mapPool([30, 5, 15], 3, async (ms) => {
      await new Promise((r) => setTimeout(r, ms));
      return ms;
    });
    expect(out).toEqual([30, 5, 15]);
  });

  it('never runs more than the limit at once', async () => {
    let running = 0;
    let peak = 0;
    await mapPool(Array.from({ length: 12 }, (_, i) => i), 4, async () => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 2));
      running -= 1;
    });
    expect(peak).toBe(4);
  });

  it('handles an empty list', async () => {
    expect(await mapPool([], 4, async (x) => x)).toEqual([]);
  });
});
