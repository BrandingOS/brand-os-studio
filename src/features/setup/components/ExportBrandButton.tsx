/**
 * Setup's "Export brand" — a button you can watch working.
 *
 * Two things make the wait legible:
 *
 *  - The OUTLINE is the progress bar. A line runs clockwise around the pill's
 *    own border as the zip fills, so the progress sits where the eye already
 *    is instead of in a bar somewhere else.
 *  - The NUMBER keeps moving. The bundle reports in whole files, so the raw
 *    figure sits still for a second and then jumps. The display catches up to
 *    each report quickly and, between reports, creeps toward the next one —
 *    but never reaches it: it stops short of the following file, so it never
 *    claims work that has not arrived. That is what `step` is for.
 *
 * When the run ends the button holds a full outline at 100% for a beat, so
 * the user sees it finish rather than watching it snap back to rest.
 *
 * Feature-local on purpose (rung F): one button in one top bar. If a second
 * download wants the same outline it can be promoted then.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './ExportBrandButton.css';

export interface ExportBrandState {
  busy: boolean;
  /** The real progress, 0–100 while running, `null` at rest. */
  progress: number | null;
  /** Percent one unit of work is worth (100 / total). `null` when unknown. */
  step?: number | null;
}

/** Without a step the creep allows a modest stretch past the last report. */
const DEFAULT_STEP = 8;
/** Catch-up time constant: a new report is reached in a fraction of a second. */
const CATCH_UP_MS = 110;
/** Creep time constant between reports — quick enough to read as motion. */
const CREEP_MS = 700;
/** How far into the next file the creep may go, as a share of one step. */
const CREEP_SHARE = 0.85;
/** How long a finished export holds at 100% before returning to rest. */
const FINISH_HOLD_MS = 450;

/**
 * One frame of the displayed value.
 *
 * Pure, so the honesty rule is testable: below the real figure it catches up
 * fast; at or above it, it creeps toward `target + CREEP_SHARE × step` and
 * never past it (and never past 99 — only a real 100 shows 100).
 */
export function advanceProgress(
  shown: number,
  target: number,
  step: number | null | undefined,
  dtMs: number,
): number {
  if (target > shown) {
    const next = shown + (target - shown) * (1 - Math.exp(-dtMs / CATCH_UP_MS));
    return target - next < 0.5 ? target : next;
  }
  const ceiling = Math.min(99, target + (step ?? DEFAULT_STEP) * CREEP_SHARE);
  if (shown >= ceiling) return shown;
  return shown + (ceiling - shown) * (1 - Math.exp(-dtMs / CREEP_MS));
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The value on screen, animated toward the real one while `active`.
 *
 * Mounting mid-run starts AT the real figure — animating up from zero would
 * show a run restarting that never did.
 */
export function useSmoothProgress(
  target: number | null,
  step: number | null | undefined,
): number | null {
  const [shown, setShown] = useState<number | null>(target);
  const shownRef = useRef<number | null>(target);
  const targetRef = useRef(target);
  targetRef.current = target;
  const stepRef = useRef(step);
  stepRef.current = step;

  const active = target !== null;

  useEffect(() => {
    if (!active) {
      shownRef.current = null;
      setShown(null);
      return;
    }
    if (shownRef.current === null) {
      shownRef.current = targetRef.current ?? 0;
      setShown(shownRef.current);
    }
    if (prefersReducedMotion()) return;

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 100); // a backgrounded tab must not leap
      last = now;
      const goal = targetRef.current;
      const from = shownRef.current;
      if (goal !== null && from !== null) {
        const next = advanceProgress(from, goal, stepRef.current, dt);
        if (Math.floor(next) !== Math.floor(from)) setShown(next);
        shownRef.current = next;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active]);

  // Reduced motion: no creep, just the real figure.
  if (active && prefersReducedMotion()) return target;
  return shown;
}

export function ExportBrandButton({
  state,
  onExport,
}: {
  state: ExportBrandState;
  onExport: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [finishing, setFinishing] = useState(false);
  const wasBusy = useRef(state.busy);

  const smooth = useSmoothProgress(state.busy ? state.progress ?? 0 : null, state.step);

  // Hold a full outline for a beat when a run ends.
  useEffect(() => {
    if (wasBusy.current && !state.busy) {
      setFinishing(true);
      const t = window.setTimeout(() => setFinishing(false), FINISH_HOLD_MS);
      wasBusy.current = state.busy;
      return () => window.clearTimeout(t);
    }
    wasBusy.current = state.busy;
  }, [state.busy]);

  // The outline is drawn in the button's own pixels, so it follows the pill
  // as its label changes width.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setBox({ w: el.offsetWidth, h: el.offsetHeight });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const running = state.busy || finishing;
  const percent = finishing ? 100 : Math.floor(smooth ?? 0);
  const radius = ref.current
    ? parseFloat(getComputedStyle(ref.current).borderTopLeftRadius) || 8
    : 8;
  const inset = 0.75; // half the stroke, so the line sits ON the border

  return (
    <button
      ref={ref}
      type="button"
      className={`pill-btn pill-btn--ghost export-brand-btn${running ? ' is-running' : ''}`}
      onClick={onExport}
      disabled={running}
      aria-busy={state.busy || undefined}
    >
      {running && box && (
        <svg
          className="export-brand-outline"
          width={box.w}
          height={box.h}
          viewBox={`0 0 ${box.w} ${box.h}`}
          aria-hidden="true"
          data-testid="export-progress-outline"
          data-progress={percent}
        >
          <rect
            x={inset}
            y={inset}
            width={Math.max(0, box.w - inset * 2)}
            height={Math.max(0, box.h - inset * 2)}
            rx={Math.max(0, radius - inset)}
            ry={Math.max(0, radius - inset)}
            pathLength={100}
            strokeDasharray={`${percent} 100`}
          />
        </svg>
      )}
      {/* The label's width is the widest it will ever be ("Exporting… 100%"),
          reserved in CSS, so the pill never grows or shrinks as it runs. */}
      <span className="export-brand-label">
        <span className={running ? 'export-brand-text is-running' : 'export-brand-text'}>
          {running ? (
            <>
              {'Exporting… '}
              <span className="export-brand-percent">{percent}%</span>
            </>
          ) : (
            'Export brand'
          )}
        </span>
      </span>
    </button>
  );
}
