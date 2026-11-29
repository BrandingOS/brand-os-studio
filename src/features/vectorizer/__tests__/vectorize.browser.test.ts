/**
 * The machine, end to end, in a real browser: real canvas, real WebAssembly.
 *
 * Each logo is drawn here — antialiased, the way an exported PNG is — so the
 * test knows its exact inks and can hold the SVG to them.
 */
import { describe, expect, it } from 'vitest';
import { vectorize, isFailure } from '../engine/vectorize';
import { DEFAULT_SETTINGS } from '../engine/types';

function png(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
}

const RED = '#e5484d';
const INK = '#1f2937';

/** A mark beside a wordmark, on a transparent ground. */
const lockup = () =>
  png(420, 160, (ctx) => {
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(80, 80, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(60, 110);
    ctx.lineTo(80, 40);
    ctx.lineTo(100, 110);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('Acme', 160, 104);
  });

/** One ink on a white card, with a thin ring and a small dot. */
const onWhite = () =>
  png(300, 300, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 300, 300);
    ctx.strokeStyle = '#0b5fff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(150, 150, 110, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0b5fff';
    ctx.fillRect(110, 110, 80, 80);
    ctx.beginPath();
    ctx.arc(150, 60, 8, 0, Math.PI * 2);
    ctx.fill();
  });

describe('vectorize', () => {
  it('keeps the exact inks and matches the original', async () => {
    const report = await vectorize(await lockup(), DEFAULT_SETTINGS, { inline: true });
    expect(report.palette.colors.map((c) => c.hex).sort()).toEqual([INK, RED].sort());
    expect(report.best.exactColors).toBe(true);
    expect(report.best.fills.sort()).toEqual([INK, RED].sort());
    expect(report.best.fidelity.match).toBeGreaterThan(0.98);
    // The SVG is as large as the PNG was.
    expect(report.best.svg).toContain('width="420" height="160"');
  }, 60_000);

  it('finds a solid background, and can leave it out', async () => {
    const file = await onWhite();
    const kept = await vectorize(file, DEFAULT_SETTINGS, { inline: true });
    expect(kept.palette.background?.hex).toBe('#ffffff');
    expect(kept.best.fills).toContain('#ffffff');
    expect(kept.best.fidelity.match).toBeGreaterThan(0.98);

    const removed = await vectorize(file, { ...DEFAULT_SETTINGS, background: 'remove' }, { inline: true });
    expect(removed.best.fills).toEqual(['#0b5fff']);
    expect(removed.best.fidelity.match).toBeGreaterThan(0.98);
  }, 60_000);

  it('does at least as well as the engines it replaces', async () => {
    const report = await vectorize(await lockup(), DEFAULT_SETTINGS, { inline: true, compare: true });
    const others = report.comparisons.filter((r) => !isFailure(r));
    expect(others.length).toBe(2);
    for (const other of others) {
      if (isFailure(other)) continue;
      expect(report.best.fidelity.match).toBeGreaterThanOrEqual(other.fidelity.match);
    }
    console.log(
      'scores',
      report.candidates.map((c) => `${c.candidate}:${(c.fidelity.match * 100).toFixed(2)}%`),
      others.map((o) => !isFailure(o) && `${o.engine}:${(o.fidelity.match * 100).toFixed(2)}% exact=${o.exactColors}`),
    );
  }, 60_000);
});
