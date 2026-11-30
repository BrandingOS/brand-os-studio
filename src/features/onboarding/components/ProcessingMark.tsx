/**
 * The mark, thinking — and then landing.
 *
 * The motion is "Processing Ring" from the logo motion lab
 * (`new-ui/logo-motion/motion.js`, variant 13), physics ported verbatim: the
 * eight ring dots orbit the core with comet trails, the ring breathes in and
 * out, the core pulses. Geometry comes from `@/shared/ds` (`RING_CENTRES`,
 * `CORE_CENTRE`) so there is still one description of the logo in the code.
 *
 * Two things are this screen's own:
 *
 *   `active`    a ring dot whose stage has reported in is fully inked; the
 *               rest orbit dimmed. The loop is decoration; what is lit is true.
 *   `settling`  the orbit spins on to its next full turn and decelerates into
 *               the resting mark, every wobble and trail easing to nothing,
 *               then one pulse leaves the core. That is the "done" beat the
 *               screen exits on. The caller owns WHEN (timers); this only
 *               draws it, so nothing depends on animation frames firing.
 *
 * Drawn with `currentColor`; the stylesheet gives it `--ds-accent`.
 * Under `prefers-reduced-motion` it is the still mark, lit the same way.
 */
import { useEffect, useRef } from 'react';
import { CORE_CENTRE, RING_CENTRES } from '@/shared/ds';

const CX = CORE_CENTRE.x;
const CY = CORE_CENTRE.y;
/** Dot radius in the mark's own 113-unit box. */
const RD = 11.13;
const TAU = Math.PI * 2;

const D = RING_CENTRES.map(({ x, y }) => ({ x, y, a: Math.atan2(y - CY, x - CX) }));
const R = Math.hypot(D[0].x - CX, D[0].y - CY); // ≈ 50.35, shared by all eight
const RING = [...D.keys()].sort((i, j) => D[i].a - D[j].a);
const ORD: number[] = [];
RING.forEach((di, k) => {
  ORD[di] = k;
});

const SPIN = 1.5; // rad/s — the lab's orbit speed
const TRAIL_LAG = [0.055, 0.11, 0.165];
const TRAIL_SCALE = [0.72, 0.5, 0.32];
const TRAIL_ALPHA = [0.28, 0.14, 0.06];
const DIM = 0.32;

/** How long the orbit takes to come to rest once `settling` flips. */
export const SETTLE_MS = 1100;
/** The landing pulse that follows. */
const PULSE_MS = 900;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export interface ProcessingMarkProps {
  /** Ring nodes whose stage has reported in, 0–7 clockwise from top-left. */
  active: readonly number[];
  /** Spin down into the resting mark and pulse once. */
  settling?: boolean;
  size?: number;
}

export function ProcessingMark({ active, settling = false, size = 168 }: ProcessingMarkProps) {
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const trails = useRef<(SVGCircleElement | null)[][]>(D.map(() => []));
  const core = useRef<SVGCircleElement | null>(null);
  const pulse = useRef<SVGCircleElement | null>(null);

  // Read from inside the frame loop, which is registered once.
  const activeRef = useRef(active);
  activeRef.current = active;
  const settlingRef = useRef(settling);
  settlingRef.current = settling;

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const alpha = D.map(() => DIM);

    let raf = 0;
    let t0: number | null = null;
    let settle: { at: number; from: number; delta: number } | null = null;

    const put = (c: SVGCircleElement | null, x: number, y: number, r: number, o: number) => {
      if (!c) return;
      c.setAttribute('cx', x.toFixed(2));
      c.setAttribute('cy', y.toFixed(2));
      c.setAttribute('r', Math.max(0, r).toFixed(2));
      c.setAttribute('opacity', clamp01(o).toFixed(3));
    };

    if (reduced) {
      const still = () => {
        const lit = new Set(activeRef.current);
        D.forEach((d, i) =>
          put(dots.current[i], d.x, d.y, RD, settlingRef.current || lit.has(i) ? 1 : DIM),
        );
        put(core.current, CX, CY, RD, 1);
        raf = requestAnimationFrame(still);
      };
      raf = requestAnimationFrame(still);
      return () => cancelAnimationFrame(raf);
    }

    const frame = (now: number) => {
      if (t0 === null) t0 = now;
      const t = (now - t0) / 1000;

      // ── settle bookkeeping: spin on to the next full turn, at least ~1/3 of
      // a revolution away, so the landing always reads as a deliberate stop.
      if (settlingRef.current && !settle) {
        const from = t * SPIN;
        const to = Math.ceil((from + 2) / TAU) * TAU;
        settle = { at: t, from, delta: to - from };
      }
      if (!settlingRef.current && settle) settle = null;

      let offset = t * SPIN; // orbit angle
      let calm = 0; // 0 = full loop motion, 1 = resting mark
      let sinceRest = -1; // seconds since the dots came to rest
      if (settle) {
        const dur = SETTLE_MS / 1000;
        const u = clamp01((t - settle.at) / dur);
        // Cubic Hermite: leaves at the orbit's own speed, arrives at zero.
        const m0 = (SPIN * dur) / settle.delta;
        const h = m0 * (u - 2 * u * u + u * u * u) + (3 * u * u - 2 * u * u * u);
        offset = settle.from + settle.delta * h;
        calm = outCubic(u);
        if (u >= 1) sinceRest = t - settle.at - dur;
      }

      const lit = new Set(activeRef.current);
      const posAt = (i: number, off: number, tt: number) => {
        const wobble = 0.12 * (1 - calm) * Math.sin(tt * 3 + ORD[i] * (TAU / 8) * 2);
        const a = D[i].a + off;
        const rad = R * (1 + wobble);
        return { x: CX + Math.cos(a) * rad, y: CY + Math.sin(a) * rad };
      };

      // The landing: a pulse leaves the core and the ring answers as it passes.
      let pulseR = 0;
      if (sinceRest >= 0) {
        const q = clamp01(sinceRest / (PULSE_MS / 1000));
        pulseR = outCubic(q) * 96;
        put(pulse.current, CX, CY, pulseR, q <= 0 ? 0 : (1 - q) * 0.4);
      } else {
        put(pulse.current, CX, CY, 0, 0);
      }

      D.forEach((d, i) => {
        alpha[i] += ((settle || lit.has(i) ? 1 : DIM) - alpha[i]) * 0.08;
        const p = posAt(i, offset, t);
        const breathe = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t * 3.7 + ORD[i] * 0.9));
        const bump = pulseR > 0 ? 0.14 * Math.exp(-(((pulseR - R) / 14) ** 2)) : 0;
        const r = RD * (breathe + (1 - breathe) * calm) * (1 + bump);
        put(dots.current[i], p.x, p.y, r, alpha[i]);

        trails.current[i].forEach((g, k) => {
          const lag = TRAIL_LAG[k];
          // While settling, the ghosts trail the eased path, not the old orbit.
          const off = settle ? offset - SPIN * lag * (1 - calm) : (t - lag) * SPIN;
          const gp = posAt(i, off, t - lag);
          put(g, gp.x, gp.y, r * TRAIL_SCALE[k], TRAIL_ALPHA[k] * alpha[i] * (1 - calm));
        });
      });

      const coreBump = pulseR > 0 ? 0.18 * Math.exp(-((pulseR / 12) ** 2)) : 0;
      put(core.current, CX, CY, RD * (1 + 0.08 * (1 - calm) * Math.sin(t * 2) + coreBump), 1);

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="onb-mark" aria-hidden="true">
      <svg
        viewBox="-20 -20 153 153"
        width={size}
        height={size}
        className="onb-mark-svg"
        fill="currentColor"
      >
        <circle ref={pulse} cx={CX} cy={CY} r={0} fill="none" stroke="currentColor" strokeWidth={1.4} opacity={0} />
        {D.map((d, i) =>
          TRAIL_SCALE.map((_, k) => (
            <circle
              key={`trail-${i}-${k}`}
              ref={(el) => {
                trails.current[i][k] = el;
              }}
              cx={d.x}
              cy={d.y}
              r={0}
              opacity={0}
            />
          )),
        )}
        {D.map((d, i) => (
          <circle
            key={`dot-${i}`}
            ref={(el) => {
              dots.current[i] = el;
            }}
            cx={d.x}
            cy={d.y}
            r={RD}
            opacity={DIM}
          />
        ))}
        <circle ref={core} cx={CX} cy={CY} r={RD} />
      </svg>
    </div>
  );
}
