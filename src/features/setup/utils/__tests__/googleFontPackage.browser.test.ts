/**
 * A typeface the brand did not upload is fetched — and it must arrive as a
 * file a person can INSTALL.
 *
 * The TTF half used to come from google-webfonts-helper, whose replies carry no
 * `Access-Control-Allow-Origin` header, so in a browser it failed every time and
 * the export shipped woff2 web files alone. Those cannot be installed on a
 * computer. Real network, because CORS is exactly the thing a stub would hide.
 */
import { describe, it, expect } from 'vitest';
import { fetchGoogleFontPackage } from '../downloads';

/** The first four bytes of a TrueType font (0x00010000) or of OpenType 'OTTO'. */
async function isInstallableFont(blob: Blob): Promise<boolean> {
  const b = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
  const truetype = b[0] === 0 && b[1] === 1 && b[2] === 0 && b[3] === 0;
  const otto = String.fromCharCode(...b) === 'OTTO';
  return truetype || otto;
}

describe('fetchGoogleFontPackage', () => {
  it('returns installable TTF files, one per weight, named for people', async () => {
    const pkg = await fetchGoogleFontPackage('Inter');
    expect(pkg).not.toBeNull();
    const names = pkg!.ttfFiles.map((f) => f.name);
    expect(names).toEqual(expect.arrayContaining(['Inter-Regular.ttf', 'Inter-Bold.ttf']));
    for (const f of pkg!.ttfFiles.slice(0, 3)) expect(await isInstallableFont(f.blob)).toBe(true);
    // The css a developer drops in points at the TTFs that are actually there.
    expect(pkg!.fontsCss).toContain("url('ttf/Inter-Regular.ttf') format('truetype')");
  }, 60_000);

  it('a family with a space in its name resolves too', async () => {
    const pkg = await fetchGoogleFontPackage('Open Sans');
    expect(pkg?.ttfFiles.map((f) => f.name)).toContain('OpenSans-Regular.ttf');
  }, 60_000);
});
