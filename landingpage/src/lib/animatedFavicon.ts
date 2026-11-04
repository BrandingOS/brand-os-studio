/**
 * Animated favicon — the Orbit Idle mark, in the tab.
 *
 * Browsers don't animate SVG/GIF favicons (Firefox aside), so the only
 * cross-browser way is redrawing the mark on a canvas and swapping the
 * <link rel="icon"> href with PNG frames. Physics are lifted verbatim
 * from new-ui/logo-motion variant 16: barely-there breathing — the ring
 * sways as one, each dot breathes in radius and size on its own phase,
 * and the core breathes slowest of all. Never repeats exactly (the sine
 * frequencies are non-commensurate).
 *
 * Honors prefers-reduced-motion (static /favicon.svg stays) and follows
 * prefers-color-scheme so the mark reads on dark tab strips. Frames are
 * timestamp-driven, so background-tab timer throttling only lowers the
 * frame rate — it never drifts the phase.
 */
import { CORE_DOT, DOT_R, MARK_VIEW, OUTER_DOTS } from '../components/brand/LogoMark';

const SIZE = 64;
/* The breathing barely leaves the viewBox (~1.6 units worst case) —
   a small inset keeps swollen edge dots off the canvas boundary. */
const INSET = 3;
const SCALE = (SIZE - INSET * 2) / MARK_VIEW;

const CX = CORE_DOT.x;
const CY = CORE_DOT.y;

/* Geometry derived exactly like the motion lab (and PluckLogo.tsx). */
const D = OUTER_DOTS.map(({ x, y }) => ({
  x,
  y,
  a: Math.atan2(y - CY, x - CX),
}));
const R = Math.hypot(D[0].x - CX, D[0].y - CY); // ≈ 50.35, shared orbit
const RING = [...D.keys()].sort((i, j) => D[i].a - D[j].a);
const ORD: number[] = [];
RING.forEach((di, k) => {
  ORD[di] = k;
});

/* Visible-tab frame cap. The breathing is slow (~6–10s per swing), so
   30fps is far past smooth, at half the cost of full-rate rAF. */
const FPS = 30;

const INK = '#111113';
const CREAM = '#f5f4ef';

function drawFrame(ctx: CanvasRenderingContext2D, t: number, color: string) {
  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.save();
  ctx.translate(INSET, INSET);
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = color;

  // — verbatim Orbit Idle physics (lab variant 16) —
  for (let i = 0; i < D.length; i++) {
    const a = D[i].a + 0.06 * Math.sin(t * 0.6);
    const r = R * (1 + 0.02 * Math.sin(t * 0.8 + ORD[i]));
    ctx.beginPath();
    ctx.arc(
      CX + Math.cos(a) * r,
      CY + Math.sin(a) * r,
      DOT_R * (1 + 0.05 * Math.sin(t * 1.1 + ORD[i] * 0.8)),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(CX, CY, DOT_R * (1 + 0.04 * Math.sin(t * 0.9)), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function startAnimatedFavicon() {
  if (typeof document === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.type = 'image/png';

  const dark = window.matchMedia('(prefers-color-scheme: dark)');
  const t0 = performance.now();

  const tick = () => {
    drawFrame(ctx, (performance.now() - t0) / 1000, dark.matches ? CREAM : INK);
    link!.href = canvas.toDataURL('image/png');
  };

  /* rAF while the tab is visible (smooth, capped at FPS); rAF halts
     entirely in background tabs — where the favicon is still on show in
     the tab strip — so fall back to a slow interval there. Frames are
     timestamp-driven, so switching drivers never breaks the phase. */
  let raf = 0;
  let bgTimer = 0;
  let last = 0;

  const loop = (now: number) => {
    if (now - last >= 1000 / FPS) {
      last = now;
      tick();
    }
    raf = requestAnimationFrame(loop);
  };

  const start = () => {
    if (document.hidden) {
      bgTimer = window.setInterval(tick, 500); // browser throttles to ≥1s
    } else {
      raf = requestAnimationFrame(loop);
    }
  };

  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    clearInterval(bgTimer);
    start();
  });

  tick();
  start();
}
