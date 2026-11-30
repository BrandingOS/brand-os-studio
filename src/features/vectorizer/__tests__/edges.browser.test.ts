/**
 * Clean edges, end to end — the cases that went wrong before.
 *
 * Arabic calligraphy is the hard one: strokes that swell and taper, ending in
 * points and hooks. An outline that chases its pixels comes out as a chain of
 * tiny straight segments; the right one is a few dozen smooth curves and a
 * handful of sharp corners.
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../engine/types';
import { vectorize } from '../engine/vectorize';
import { pathShape } from './smoothness';

function png(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  return new Promise((r) => canvas.toBlob((b) => r(b!), 'image/png'));
}

const calligraphy = () =>
  png(680, 300, (ctx) => {
    ctx.fillStyle = '#1c1b1a';
    ctx.fillRect(0, 0, 680, 300);
    ctx.fillStyle = '#6b6b6b';
    ctx.font = '700 170px "Geeza Pro", "Noto Naskh Arabic", "Arial", serif';
    ctx.direction = 'rtl';
    ctx.fillText('أروم', 600, 230);
    // A tapered swash: two curves meeting in sharp points at both ends.
    ctx.beginPath();
    ctx.moveTo(80, 200);
    ctx.bezierCurveTo(160, 150, 220, 210, 270, 170);
    ctx.bezierCurveTo(220, 230, 150, 175, 80, 200);
    ctx.fill();
  });

describe('clean edges', () => {
  it('calligraphy comes out as smooth curves and sharp corners, never a chain of tiny segments', async () => {
    const report = await vectorize(await calligraphy(), DEFAULT_SETTINGS, { inline: true });
    const shape = pathShape(report.best.svg);
    expect(shape.longestShortLineRun).toBeLessThanOrEqual(2);
    expect(shape.curves).toBeGreaterThan(10);
    // A few dozen points describe it — not hundreds.
    expect(report.best.shapes!.nodes).toBeLessThan(220);
    expect(report.best.shapes!.corners).toBeGreaterThan(4);
    expect(report.best.exactColors).toBe(true);
    expect(report.best.fidelity.match).toBeGreaterThan(0.985);
  }, 120_000);

  it('geometry comes out as geometry: a circle, straight sides, right angles', async () => {
    const file = await png(360, 240, (ctx) => {
      ctx.fillStyle = '#0b5fff';
      ctx.beginPath();
      ctx.arc(90, 120, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111111';
      ctx.fillRect(200, 60, 120, 120);
    });
    const report = await vectorize(file, DEFAULT_SETTINGS, { inline: true });
    const s = report.best.shapes!;
    expect(s.circles).toBe(1);
    expect(s.lines).toBe(4);
    expect(s.corners).toBe(4);
    // The square's corners are exactly where it was drawn.
    expect(report.best.svg).toMatch(/M200 60|L200 60/);
    expect(report.best.svg).toMatch(/[ML]320 180/);
  }, 120_000);

  it('the corner check can be switched off', async () => {
    const report = await vectorize(await calligraphy(), { ...DEFAULT_SETTINGS, checkCorners: false }, { inline: true });
    expect(report.best.shapes!.checked).toBe(0);
    expect(pathShape(report.best.svg).longestShortLineRun).toBeLessThanOrEqual(2);
  }, 120_000);
});
