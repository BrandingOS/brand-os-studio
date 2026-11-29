/// <reference lib="webworker" />
/**
 * Tracing off the main thread. A 2000px logo can take a second or more in
 * VTracer, and the page has to stay responsive while three candidates run.
 */
import { traceCandidates, traceRaw, type TraceJob } from './pipeline';
import type { Pixels } from './types';

type Request =
  | { id: number; kind: 'candidates'; job: TraceJob }
  | { id: number; kind: 'raw'; source: Pixels };

self.onmessage = async (event: MessageEvent<Request>) => {
  const req = event.data;
  try {
    const result = req.kind === 'candidates' ? await traceCandidates(req.job) : await traceRaw(req.source);
    (self as unknown as Worker).postMessage({ id: req.id, ok: true, result });
  } catch (err) {
    (self as unknown as Worker).postMessage({
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
