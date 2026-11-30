/**
 * One door to the tracer: a worker when the browser gives us one, the same
 * code inline when it does not. Either way the answer is identical, because
 * both run `pipeline.ts`.
 */
import { traceCandidates, traceRaw, type CandidateTrace, type TraceJob } from './pipeline';
import type { Pixels } from './types';

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void };

let worker: Worker | null | undefined;
let nextId = 1;
const pending = new Map<number, Pending>();

function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL('./trace.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event) => {
      const { id, ok, result, error } = event.data ?? {};
      const p = pending.get(id);
      if (!p) return;
      pending.delete(id);
      if (ok) p.resolve(result);
      else p.reject(new Error(error));
    };
    worker.onerror = () => {
      // A worker that cannot start (CSP, an old browser) falls back for good.
      for (const p of pending.values()) p.reject(new Error('worker-failed'));
      pending.clear();
      worker?.terminate();
      worker = null;
    };
  } catch {
    worker = null;
  }
  return worker;
}

function call<T>(message: Record<string, unknown>, transfer: Transferable[]): Promise<T> | null {
  const w = getWorker();
  if (!w) return null;
  const id = nextId++;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    w.postMessage({ ...message, id }, transfer);
  });
}

/** Copies are posted, so the caller's pixels stay usable for scoring. */
const copy = (px: Pixels): Pixels => ({ data: new Uint8ClampedArray(px.data), width: px.width, height: px.height });

export async function runCandidates(job: TraceJob, { inline = false } = {}): Promise<CandidateTrace[]> {
  if (!inline) {
    const source = copy(job.source);
    const viaWorker = call<CandidateTrace[]>({ kind: 'candidates', job: { ...job, source } }, [source.data.buffer]);
    if (viaWorker) {
      try {
        return await viaWorker;
      } catch (err) {
        if ((err as Error).message !== 'worker-failed') throw err;
      }
    }
  }
  return traceCandidates(job);
}

export async function runRaw(source: Pixels, { inline = false } = {}): Promise<CandidateTrace> {
  if (!inline) {
    const src = copy(source);
    const viaWorker = call<CandidateTrace>({ kind: 'raw', source: src }, [src.data.buffer]);
    if (viaWorker) {
      try {
        return await viaWorker;
      } catch (err) {
        if ((err as Error).message !== 'worker-failed') throw err;
      }
    }
  }
  return traceRaw(source);
}
