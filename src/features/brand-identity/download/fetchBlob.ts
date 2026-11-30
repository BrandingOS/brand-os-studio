/**
 * Reading a url as bytes — the brand's material lives at three kinds of address
 * and all three have to work.
 *
 *  - `data:` — uploaded fonts and a good share of logos are stored inline.
 *    Decoded HERE, not handed to `fetch`: it is the same bytes without a
 *    network stack in between, it cannot be refused by a content-security
 *    policy, and it means an export of an inline-only brand works offline.
 *  - `blob:` — material that has not left the page yet.
 *  - `https:` — the Library's storage.
 *
 * Every failure resolves to `null` and none of them throws: the caller is
 * assembling a bundle of many files and needs to know "this one did not arrive"
 * so it can SAY so, not have the whole export abandoned over one photograph.
 *
 * A request that never answers is a failure too. Without a deadline a single
 * stalled connection leaves the button spinning for ever, with no error to show
 * because nothing ever went wrong.
 */

/** How long one file may take before it counts as not arriving. */
export const FETCH_TIMEOUT_MS = 30_000;

/** A `data:` url as a Blob, or null when it is not one we can read. */
export function dataUrlToBlob(url: string): Blob | null {
  const comma = url.indexOf(',');
  if (!url.startsWith('data:') || comma < 0) return null;
  const header = url.slice(5, comma);
  const payload = url.slice(comma + 1);
  const params = header.split(';');
  const type = params[0] || 'text/plain';
  try {
    if (params.some((p) => p.trim().toLowerCase() === 'base64')) {
      const binary = atob(payload.replace(/\s+/g, ''));
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      return new Blob([bytes], { type });
    }
    return new Blob([decodeURIComponent(payload)], { type });
  } catch {
    return null;
  }
}

/** Fetches a url — remote, `blob:`, or `data:` — as bytes. Null if unreadable. */
export async function fetchAsBlob(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<Blob | null> {
  if (!url) return null;
  if (url.startsWith('data:')) return dataUrlToBlob(url);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const blob = await res.blob();
    // An empty body is not a file. Writing it would put a 0-byte "logo" in the
    // zip and report the export as complete.
    return blob.size > 0 ? blob : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export type Settled<T> = { settled: true; value: T } | { settled: false };

/**
 * `promise`, or "it did not settle" once `ms` has passed.
 *
 * The two are told apart on purpose. A lookup that answered "there is no such
 * thing" and a lookup that never answered are different facts, and the user is
 * owed the right one: "not available" for the first, "could not be downloaded"
 * for the second. A rejection counts as not settling.
 */
export function withDeadline<T>(promise: Promise<T>, ms: number): Promise<Settled<T>> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ settled: false }), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve({ settled: true, value });
      },
      () => {
        clearTimeout(timer);
        resolve({ settled: false });
      },
    );
  });
}

/**
 * `fn` over `items`, a few at a time, results in the order of `items`.
 *
 * The order matters as much as the speed: the caller names files from these
 * results, and "which of two same-named photographs gets the `-2`" must not
 * depend on which request happened to come back first.
 */
export async function mapPool<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
