/**
 * Taking one piece away.
 *
 * Every function is asked the same two questions: did it save the right file
 * under the right name, and when it could not, did it SAY so instead of saving
 * something empty or nothing at all.
 */
import { describe, expect, it } from 'vitest';
import {
  downloadAllColours,
  downloadAllLogos,
  downloadColour,
  downloadFont,
  downloadImage,
  downloadLogo,
} from '../identityDownloads';
import { image, modelOf, richBrand, world } from './fixtures';
import { buildIdentityModel } from '../../identityModel';

describe('one logo', () => {
  it('saves the uploaded file under the brand and the variant', async () => {
    const w = world();
    const model = modelOf();
    expect(await downloadLogo(model.name, model.logo.variants[0], w)).toBe(true);
    expect(w.saved.map((s) => s.filename)).toEqual(['meridian-primary.svg']);
  });

  it('resolves false and saves nothing when the file cannot be read', async () => {
    const w = world();
    w.missing.add('https://cdn.test/primary.svg');
    const model = modelOf();
    expect(await downloadLogo(model.name, model.logo.variants[0], w)).toBe(false);
    expect(w.saved).toEqual([]);
  });
});

describe('one photograph or asset', () => {
  it('keeps its extension', async () => {
    const w = world();
    expect(await downloadImage('Meridian', image('p1', 'hero.jpg', 'https://cdn.test/p1.jpg'), w)).toBe(true);
    // Was saved as `meridian-hero-jpg`, which opens in nothing.
    expect(w.saved[0].filename).toBe('meridian-hero.jpg');
  });

  it('keeps an Arabic name, for an Arabic brand', async () => {
    const w = world();
    await downloadImage('رقم', image('p1', 'صورة المنتج.png'), w);
    expect(w.saved[0].filename).toBe('رقم-صورة-المنتج.png');
  });

  it('finds an extension for a name that has none', async () => {
    const w = world();
    await downloadImage('Meridian', image('p1', 'Cover', 'https://cdn.test/object/abc'), w);
    expect(w.saved[0].filename).toBe('meridian-cover.png');
  });

  it('resolves false when the file cannot be read', async () => {
    const w = world();
    w.missing.add('https://cdn.test/p1');
    expect(await downloadImage('Meridian', image('p1', 'hero.jpg'), w)).toBe(false);
    expect(w.saved).toEqual([]);
  });
});

describe('one colour', () => {
  it('saves a swatch named for its role and hex', () => {
    const w = world();
    const model = modelOf();
    downloadColour(model.name, model.colour.colours[0], w);
    expect(w.saved[0].filename).toBe('meridian-primary-FFCC00.svg');
    expect(w.saved[0].blob.type).toBe('image/svg+xml');
  });
});

describe('one typeface', () => {
  const fontOf = (family: string) => modelOf().typography.fonts.find((f) => f.token.family === family)!;

  it('zips the brand’s own uploaded files', async () => {
    const w = world();
    const report = await downloadFont('Meridian', fontOf('Fraunces'), w);
    expect(report.written).toEqual(['fraunces-bold.ttf']);
    expect(w.saved[0].filename).toBe('meridian-fraunces.zip');
  });

  it('zips a Google family that was only named', async () => {
    const w = world();
    const report = await downloadFont('Meridian', fontOf('Inter'), w);
    expect(report.written).toEqual(['ttf/Inter-Regular.ttf', 'woff2/Inter-Regular-latin.woff2', 'fonts.css']);
    expect(w.saved[0].filename).toBe('meridian-inter.zip');
  });

  it('saves NOTHING for a family with no files anywhere, and says why', async () => {
    const w = world({ fetchFontPackage: async () => null });
    const report = await downloadFont('Meridian', fontOf('Inter'), w);
    // An empty zip would look like success and open to a blank folder.
    expect(w.saved).toEqual([]);
    expect(report.written).toEqual([]);
    expect(report.skipped).toEqual([{ label: 'Inter font files', reason: 'unavailable' }]);
  });
});

describe('all the logos', () => {
  it('zips each original with its PNG sizes', async () => {
    const w = world();
    const report = await downloadAllLogos(modelOf(), w);
    expect(w.saved[0].filename).toBe('meridian-logos.zip');
    expect(report.written).toEqual(
      expect.arrayContaining(['primary.svg', 'png/primary-500.png', 'brand-icon.svg', 'png/brand-icon-2000.png']),
    );
  });

  it('writes the same files the complete bundle does, one folder up', async () => {
    // One builder, two callers: a second path is how the two would drift.
    const { assembleIdentityBundle } = await import('../identityBundle');
    const whole = (await assembleIdentityBundle(modelOf(), world())).report.written
      .filter((p) => p.startsWith('logos/'))
      .map((p) => p.slice('logos/'.length));
    const section = (await downloadAllLogos(modelOf(), world())).written;
    expect(section).toEqual(whole);
  });

  it('saves nothing when no logo could be read', async () => {
    const w = world({ fetchBlob: async () => null });
    const report = await downloadAllLogos(modelOf(), w);
    expect(w.saved).toEqual([]);
    expect(report.skipped).toHaveLength(2);
  });

  it('still saves the ones that did arrive', async () => {
    const w = world();
    w.missing.add('https://cdn.test/icon.svg');
    const report = await downloadAllLogos(modelOf(), w);
    expect(w.saved).toHaveLength(1);
    expect(report.written).toContain('primary.svg');
    expect(report.skipped).toEqual([{ label: 'Brand Icon logo', reason: 'unreachable' }]);
  });
});

describe('the palette', () => {
  it('zips every colour three ways, the sheet three ways, and the code', async () => {
    const w = world();
    const report = await downloadAllColours(modelOf(), w);
    expect(w.saved[0].filename).toBe('meridian-colours.zip');
    expect(report.written).toEqual(
      expect.arrayContaining([
        'svg/primary-FFCC00.svg',
        'png/primary-FFCC00.png',
        'jpg/primary-FFCC00.jpg',
        'svg/neutral-2-D9D9D2.svg',
        'jpg/neutral-2-D9D9D2.jpg',
        'palette.svg',
        'palette.png',
        'palette.jpg',
        'palette.css',
        'palette.scss',
        'palette.json',
      ]),
    );
    // 4 colours × 3 formats + the sheet × 3 + three code files.
    expect(report.written).toHaveLength(18);
  });

  it('writes the same files the complete bundle does, one folder up', async () => {
    const { assembleIdentityBundle } = await import('../identityBundle');
    const whole = (await assembleIdentityBundle(modelOf(), world())).report.written
      .filter((p) => p.startsWith('colours/'))
      .map((p) => p.slice('colours/'.length));
    expect((await downloadAllColours(modelOf(), world())).written).toEqual(whole);
  });

  it('names an Arabic brand’s palette after it', async () => {
    const w = world();
    await downloadAllColours(buildIdentityModel({ brand: richBrand({ name: 'رقم' }) }), w);
    expect(w.saved[0].filename).toBe('رقم-colours.zip');
  });
});
