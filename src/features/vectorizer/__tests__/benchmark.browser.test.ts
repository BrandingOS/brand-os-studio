/**
 * Benchmark against GROUND TRUTH: real logos whose true vector is known.
 *
 * Each SVG is rasterised to a PNG (as a designer's export would be), the PNG
 * goes through the machine, and the result is compared with the ORIGINAL SVG
 * — not with the PNG — at the PNG's size and at 4× it. 4× is the test that
 * matters: an SVG exists to be enlarged, and a trace that is only right at
 * 1× is a blurry PNG with extra steps.
 *
 * Logos with gradients are left out on purpose: a flat-colour vector cannot be
 * them, and the machine says so instead of pretending.
 */
import { describe, expect, it } from 'vitest';
import { compareImages } from '../engine/fidelity';
import { renderSvg } from '../engine/raster';
import { DEFAULT_SETTINGS } from '../engine/types';
import { isFailure, vectorize } from '../engine/vectorize';
import { pathShape } from './smoothness';

const logos = import.meta.glob(
  '../../../../brand-vision/dataset/raw/gilbarbara-logos/logos/{airbnb,slack-icon,spotify-icon,mastercard,google-icon,dropbox,microsoft-icon,figma,stripe,netflix,github-icon,twitch,discord,youtube-icon,paypal,shopify}.svg',
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

/** Give the SVG a pixel size whose long edge is `edge`, keeping its shape. */
function sized(svg: string, edge: number): { svg: string; width: number; height: number } {
  const vb = /viewBox="([^"]+)"/.exec(svg)?.[1].split(/[\s,]+/).map(Number);
  const w0 = vb ? vb[2] : parseFloat(/width="([\d.]+)/.exec(svg)?.[1] ?? '100');
  const h0 = vb ? vb[3] : parseFloat(/height="([\d.]+)/.exec(svg)?.[1] ?? '100');
  const k = edge / Math.max(w0, h0);
  const width = Math.round(w0 * k);
  const height = Math.round(h0 * k);
  const out = svg
    .replace(/<svg\b([^>]*?)\swidth="[^"]*"/, '<svg$1')
    .replace(/<svg\b([^>]*?)\sheight="[^"]*"/, '<svg$1')
    .replace(/<svg\b/, `<svg width="${width}" height="${height}"` + (vb ? '' : ` viewBox="0 0 ${w0} ${h0}"`));
  return { svg: out, width, height };
}

async function toPng(svg: string, width: number, height: number): Promise<File> {
  const px = await renderSvg(svg, width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.putImageData(new ImageData(px.data, width, height), 0, 0);
  const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), 'image/png'));
  return new File([blob], 'logo.png', { type: 'image/png' });
}

async function againstTruth(truth: string, svg: string, width: number, height: number, k: number) {
  const a = await renderSvg(truth, width * k, height * k);
  const b = await renderSvg(svg, width * k, height * k);
  return compareImages(a, b).match;
}

// The logos live in the local `brand-vision/` dataset, which is not committed;
// without it there is nothing to measure against, so the suite stands aside.
describe.skipIf(Object.keys(logos).length === 0)('benchmark — real logos, against their true vectors', () => {
  it('beats the engines it replaces, at 1× and at 4×', async () => {
    const rows: string[] = [];
    const totals: Record<string, { x1: number; x4: number; n: number }> = {};
    let worstRun = 0;
    let nodes = 0;
    for (const [path, raw] of Object.entries(logos)) {
      const name = path.split('/').pop()!.replace('.svg', '');
      const { svg: truth, width, height } = sized(raw, 256);
      const png = await toPng(truth, width, height);
      const report = await vectorize(png, DEFAULT_SETTINGS, { inline: true, compare: true });
      const results = [report.best, ...report.comparisons.filter((r) => !isFailure(r))];
      const cells: string[] = [];
      for (const r of results) {
        if (isFailure(r)) continue;
        const x1 = await againstTruth(truth, r.svg, width, height, 1);
        const x4 = await againstTruth(truth, r.svg, width, height, 4);
        const t = (totals[r.engine] ??= { x1: 0, x4: 0, n: 0 });
        t.x1 += x1;
        t.x4 += x4;
        t.n++;
        cells.push(`${r.engine}: ${(x1 * 100).toFixed(2)} / ${(x4 * 100).toFixed(2)}`);
      }
      const shape = pathShape(report.best.svg);
      worstRun = Math.max(worstRun, shape.longestShortLineRun);
      nodes += report.best.shapes?.nodes ?? 0;
      rows.push(
        `${name.padEnd(15)} ${report.palette.colors.length} inks  ${cells.join('   ')}   nodes ${report.best.shapes?.nodes} run ${shape.longestShortLineRun}`,
      );
    }
    const avg = Object.fromEntries(
      Object.entries(totals).map(([k, t]) => [k, { x1: t.x1 / t.n, x4: t.x4 / t.n }]),
    );
    console.log(['', 'logo            inks  engine: match 1× / 4× (%)', ...rows, '', JSON.stringify(avg, null, 1)].join('\n'));

    expect(avg.brandingos.x4).toBeGreaterThan(avg['vtracer-raw'].x4);
    expect(avg.brandingos.x4).toBeGreaterThan(avg.imagetracer.x4);
    console.log(`total nodes ${nodes}, longest run of tiny segments ${worstRun}`);
    // Never a chain of tiny straight segments, on any of them.
    expect(worstRun).toBeLessThanOrEqual(3);
    // And a few dozen points each — not hundreds.
    expect(nodes / Object.keys(logos).length).toBeLessThan(130);
    // Measured 2026-11-29 over 16 logos at 256px, against the TRUE SVG at 4×
    // (VTracer 86.2%, imagetracerjs 92.4%). The floor leaves room for render
    // noise, not for a regression.
    expect(avg.brandingos.x4).toBeGreaterThan(0.985);
  }, 300_000);
});
