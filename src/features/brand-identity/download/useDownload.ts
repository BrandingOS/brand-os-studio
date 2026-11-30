/**
 * A download the user can see happening — and see finish.
 *
 * Every download on this page used to be `onClick={() => void download(…)}`.
 * `void` is the whole problem in one keyword: the button looked identical
 * before, during and after, a second click started a second export on top of
 * the first, and a failure went nowhere at all.
 *
 * These hooks are the other half of the reports the download functions now
 * return. They own three things and nothing else: one run at a time, a busy
 * flag for the button, and a sentence for the user that is TRUE — complete,
 * short by so many files, or not downloaded at all.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { SKIP_EXPLANATION, type BundleSkip } from './bundleDocs';
import type { BundleReport } from './bundleParts';
import type { BundleProgress } from './identityBundle';

/** How many missing items are named before the rest become a count. */
const NAMED_SKIPS = 3;

/** "Primary logo — could not be downloaded · Hero.jpg — … · and 4 more" */
export function describeSkips(skipped: readonly BundleSkip[]): string {
  const named = skipped.slice(0, NAMED_SKIPS).map((s) => `${s.label} — ${SKIP_EXPLANATION[s.reason]}`);
  const rest = skipped.length - named.length;
  if (rest > 0) named.push(`and ${rest} more`);
  return named.join(' · ');
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * Say how a zip went. `what` is the thing in lower case — "brand identity".
 *
 * Three outcomes, and the middle one is the reason this exists: a short
 * delivery is a WARNING that names what is missing, never a success.
 */
export function announceBundle(what: string, report: BundleReport): void {
  if (report.written.length === 0) {
    toast.error(`Couldn’t download the ${what}`, {
      description: report.skipped.length > 0 ? describeSkips(report.skipped) : 'There was nothing to include.',
    });
    return;
  }
  if (report.skipped.length > 0) {
    toast.warning(`${capitalise(what)} downloaded — ${plural(report.skipped.length, 'item')} missing`, {
      description: describeSkips(report.skipped),
      duration: 10_000,
    });
    return;
  }
  toast.success(`${capitalise(what)} downloaded`, {
    description: plural(report.written.length, 'file'),
  });
}

function announceFailure(what: string, err?: unknown): void {
  toast.error(`Couldn’t download ${what}`, {
    description:
      err instanceof Error && err.message
        ? err.message
        : 'The file could not be read. Check your connection and try again.',
  });
}

/** One run at a time, and never a state update after the page has gone. */
function useSingleFlight() {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const run = useCallback(async (task: () => Promise<void>) => {
    // A ref, not the state: two clicks in one frame both see `busy === false`.
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await task();
    } finally {
      running.current = false;
      if (alive.current) setBusy(false);
    }
  }, []);

  return { busy, run, alive };
}

/**
 * A zip download. `build` receives a progress callback and resolves a report.
 *
 * `progress` is 0–100 while it runs and `null` otherwise, so a button can show
 * a number only when there is one to show.
 */
export function useBundleDownload(
  what: string,
  build: (onProgress: (p: BundleProgress) => void) => Promise<BundleReport>,
) {
  const { busy, run, alive } = useSingleFlight();
  const [progress, setProgress] = useState<number | null>(null);
  /**
   * How many percent one unit of work is worth — 100 / total.
   *
   * Progress arrives in whole files, so on its own it is a number that sits
   * still and then jumps. A display that wants to keep moving between files
   * needs to know how far the NEXT report can be, so it never claims a file
   * that has not arrived. `null` until the build has said how much there is.
   */
  const [step, setStep] = useState<number | null>(null);
  const buildRef = useRef(build);
  buildRef.current = build;

  // Returns nothing on purpose. It is an event handler: every outcome is
  // reported on screen, so there is no promise for a caller to forget to await.
  const start = useCallback((): void => {
    void run(async () => {
      setProgress(0);
      setStep(null);
      try {
        const report = await buildRef.current((p) => {
          if (!alive.current) return;
          setProgress(p.total > 0 ? Math.round((p.done / p.total) * 100) : 0);
          setStep(p.total > 0 ? 100 / p.total : null);
        });
        announceBundle(what, report);
      } catch (err) {
        announceFailure(`the ${what}`, err);
      } finally {
        if (alive.current) {
          setProgress(null);
          setStep(null);
        }
      }
    });
  }, [run, alive, what]);

  return { busy, progress, step, start };
}

/**
 * A single-file download. `save` resolves `false` when the file did not arrive.
 *
 * Success is silent on purpose: the browser's own download shelf is the
 * confirmation, and a toast for every swatch would be noise. Failure never is.
 */
export function useFileDownload(what: string, save: () => Promise<boolean> | boolean) {
  const { busy, run } = useSingleFlight();
  const saveRef = useRef(save);
  saveRef.current = save;

  const start = useCallback((): void => {
    void run(async () => {
      try {
        if (!(await saveRef.current())) announceFailure(what);
      } catch (err) {
        announceFailure(what, err);
      }
    });
  }, [run, what]);

  return { busy, start };
}
