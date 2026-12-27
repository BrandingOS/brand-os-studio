/**
 * The complete identity bundle — what is in it, and what it admits is not.
 *
 * Read the first three blocks as a list of files users were losing: one with
 * its extension slugged off, one whose Arabic name collapsed into another's,
 * one overwritten by a namesake. The rest is the half of the brand the bundle
 * used to leave behind, and the report that replaced silence.
 */
import { describe, expect, it, vi } from 'vitest';
import { buildIdentityModel } from '../../identityModel';
import { assembleIdentityBundle, downloadCompleteIdentity, type BundleProgress } from '../identityBundle';
import { ICON_HELP } from '../bundleParts';
import { image, modelOf, richBrand, thinBrand, withSecondaryFamily, world } from './fixtures';

const textOf = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(blob);
  });

const read = (w: { zip: { file(p: string): { async(t: 'string'): Promise<string> } | null } }, path: string) =>
  w.zip.file(path)!.async('string');

describe('a file keeps its extension', () => {
  it('writes `hero.jpg` as a jpg, not as `hero-jpg`', async () => {
    const model = modelOf({ images: [image('p1', 'hero.jpg', 'https://cdn.test/p1.jpg')] });
    const { report } = await assembleIdentityBundle(model, world());
    expect(report.written).toContain('photography/hero.jpg');
    expect(report.written).not.toContain('photography/hero-jpg');
  });

  it('gives a name with no extension the one its address implies', async () => {
    const model = modelOf({
      images: [image('p1', 'Vector Logo — Primary (PNG @2x)', 'https://cdn.test/object/p1.png?t=1')],
    });
    const { report } = await assembleIdentityBundle(model, world());
    expect(report.written).toContain('photography/vector-logo-primary-png-2x.png');
  });

  it('falls back to the type the bytes arrived as', async () => {
    // A storage address with no extension at all — only the response knows.
    const model = modelOf({ images: [image('p1', 'Cover', 'https://cdn.test/object/abcdef')] });
    const { report } = await assembleIdentityBundle(model, world());
    expect(report.written).toContain('photography/cover.png');
  });

  it('keeps the extension of every Library asset too', async () => {
    const model = modelOf({
      assetGroups: [{ name: 'Social', items: [image('s1', 'Cover.PNG'), image('s2', 'deck.pdf')] }],
    });
    const { report } = await assembleIdentityBundle(model, world());
    expect(report.written).toEqual(expect.arrayContaining(['assets/social/cover.png', 'assets/social/deck.pdf']));
  });
});

describe('Arabic names stay names', () => {
  const model = modelOf({
    images: [image('p1', 'صورة المنتج.png'), image('p2', 'خلفية.jpg', 'https://cdn.test/p2.jpg')],
    assetGroups: [{ name: 'وسائل التواصل', items: [image('s1', 'غلاف.png')] }],
  });

  it('writes each one under its own name', async () => {
    const { report } = await assembleIdentityBundle(model, world());
    // Both used to become `photography/item` — and the second replaced the first.
    expect(report.written).toContain('photography/صورة-المنتج.png');
    expect(report.written).toContain('photography/خلفية.jpg');
  });

  it('names the folder after the Arabic group', async () => {
    const { report } = await assembleIdentityBundle(model, world());
    expect(report.written).toContain('assets/وسائل-التواصل/غلاف.png');
  });

  it('names the zip after an Arabic brand', async () => {
    const arabic = buildIdentityModel({ brand: richBrand({ name: 'رقم' }) });
    const { report } = await assembleIdentityBundle(arabic, world());
    expect(report.fileName).toBe('رقم-brand-identity.zip');
  });
});

describe('two files never share a path', () => {
  it('keeps both of two same-named photographs', async () => {
    const model = modelOf({
      images: [image('p1', 'team.jpg', 'https://cdn.test/p1.jpg'), image('p2', 'team.jpg', 'https://cdn.test/p2.jpg')],
    });
    const { report, writer } = await assembleIdentityBundle(model, world());
    expect(report.written).toContain('photography/team.jpg');
    expect(report.written).toContain('photography/team-2.jpg');
    // Both really are in the archive — the report is not just two strings.
    expect(writer.zip.file('photography/team.jpg')).not.toBeNull();
    expect(writer.zip.file('photography/team-2.jpg')).not.toBeNull();
  });

  it('keeps both when they differ only by case', async () => {
    const model = modelOf({ images: [image('p1', 'Team.jpg'), image('p2', 'TEAM.JPG')] });
    const { report } = await assembleIdentityBundle(model, world());
    expect(report.written.filter((p) => p.startsWith('photography/'))).toEqual([
      'photography/team.jpg',
      'photography/team-2.jpg',
    ]);
  });

  it('numbers them in the order the brand listed them, not the order they arrived', async () => {
    // The second photograph answers first. It must still be the `-2`.
    const w = world();
    const slowFirst = async (url: string) => {
      if (url.endsWith('p1.jpg')) await new Promise((r) => setTimeout(r, 20));
      return new Blob([url], { type: 'image/jpeg' });
    };
    const model = modelOf({
      images: [image('p1', 'team.jpg', 'https://cdn.test/p1.jpg'), image('p2', 'team.jpg', 'https://cdn.test/p2.jpg')],
    });
    const { writer } = await assembleIdentityBundle(model, { ...w, fetchBlob: slowFirst });
    expect(await read(writer, 'photography/team.jpg')).toContain('p1.jpg');
    expect(await read(writer, 'photography/team-2.jpg')).toContain('p2.jpg');
  });

  it('writes every path in the report exactly once', async () => {
    const model = modelOf({
      images: [image('p1', 'a.png'), image('p2', 'a.png'), image('p3', 'A.png')],
      assetGroups: [{ name: 'Social', items: [image('s1', 'a.png'), image('s2', 'a.png')] }],
    });
    const { report } = await assembleIdentityBundle(model, world());
    const lower = report.written.map((p) => p.toLowerCase());
    expect(new Set(lower).size).toBe(lower.length);
  });
});

describe('a file that does not arrive is reported, not dropped', () => {
  it('lists it as skipped and still writes everything else', async () => {
    const w = world();
    w.missing.add('https://cdn.test/p2.jpg');
    const model = modelOf({
      images: [image('p1', 'one.jpg', 'https://cdn.test/p1.jpg'), image('p2', 'two.jpg', 'https://cdn.test/p2.jpg')],
    });
    const { report } = await assembleIdentityBundle(model, w);
    expect(report.skipped).toContainEqual({ label: 'two.jpg', reason: 'unreachable' });
    expect(report.written).toContain('photography/one.jpg');
    expect(report.written).not.toContain('photography/two.jpg');
  });

  it('names a logo that could not be read', async () => {
    const w = world();
    w.missing.add('https://cdn.test/primary.svg');
    const { report } = await assembleIdentityBundle(modelOf(), w);
    expect(report.skipped).toContainEqual({ label: 'Primary logo', reason: 'unreachable' });
    expect(report.written.some((p) => p.startsWith('logos/primary'))).toBe(false);
    // The other variant is untouched by its neighbour's failure.
    expect(report.written).toContain('logos/icon.svg');
  });

  it('prints what is missing inside the zip, for whoever receives it', async () => {
    const w = world();
    w.missing.add('https://cdn.test/primary.svg');
    const { writer } = await assembleIdentityBundle(modelOf(), w);
    const readme = await read(writer, 'README.txt');
    expect(readme).toContain('NOT INCLUDED');
    expect(readme).toContain('Primary logo — could not be downloaded');
  });

  it('says nothing is missing when nothing is', async () => {
    const { writer, report } = await assembleIdentityBundle(modelOf(), world());
    // Fraunces is uploaded and Inter is on Google Fonts, so the bundle is whole.
    expect(report.skipped).toEqual([]);
    expect(await read(writer, 'README.txt')).not.toContain('NOT INCLUDED');
  });

  it('survives every single file failing', async () => {
    const dead = world({ fetchBlob: async () => null, fetchFontPackage: async () => null });
    const model = modelOf({ images: [image('p1', 'one.jpg')] });
    const { report } = await assembleIdentityBundle(model, dead);
    // Still a bundle: the palette and the written brand need no network.
    expect(report.written).toEqual(expect.arrayContaining(['README.txt', 'brand.json', 'colours/palette.css']));
    expect(report.skipped.length).toBeGreaterThanOrEqual(4);
    // …and what needs no network is still whole.
    expect(report.written).toContain('icons/svg/star.svg');
    expect(report.written).toContain('colours/png/primary-FFCC00.png');
  });
});

describe('logos — the original, and PNG twins', () => {
  it('writes the uploaded file first and the sizes beside it', async () => {
    const { report } = await assembleIdentityBundle(modelOf(), world());
    expect(report.written).toEqual(
      expect.arrayContaining([
        'logos/primary.svg',
        'logos/png/primary-500.png',
        'logos/png/primary-1000.png',
        'logos/png/primary-2000.png',
        'logos/icon.svg',
        'logos/png/icon-500.png',
      ]),
    );
  });

  it('keeps the original when the PNGs could not be made, and says so', async () => {
    const { report } = await assembleIdentityBundle(modelOf(), world({ renderPngs: async () => null }));
    expect(report.written).toContain('logos/primary.svg');
    expect(report.written.some((p) => p.startsWith('logos/png/'))).toBe(false);
    expect(report.skipped).toContainEqual({ label: 'Primary logo — PNG sizes', reason: 'not-rendered' });
  });

  it('does not invent sizes a bitmap has no pixels for', async () => {
    // A small bitmap: the renderer honestly returns no renditions.
    const none = async () => ({ vector: false, width: 320, height: 160, renditions: [] });
    const { report } = await assembleIdentityBundle(modelOf(), world({ renderPngs: none }));
    expect(report.written.some((p) => p.startsWith('logos/png/'))).toBe(false);
    // Not a failure — the original IS the largest honest PNG of it.
    expect(report.skipped).toEqual([]);
  });
});

describe('typography — whatever can honestly be handed over', () => {
  it('writes the brand’s own uploaded files', async () => {
    const { report } = await assembleIdentityBundle(modelOf(), world());
    expect(report.written).toContain('fonts/fraunces/fraunces-bold.ttf');
  });

  it('fetches a family that was only named from Google Fonts', async () => {
    const { report, writer } = await assembleIdentityBundle(modelOf(), world());
    expect(report.written).toEqual(
      expect.arrayContaining([
        'fonts/inter/ttf/Inter-Regular.ttf',
        'fonts/inter/woff2/Inter-Regular-latin.woff2',
        'fonts/inter/fonts.css',
      ]),
    );
    // The stylesheet points at the files by the paths they were written to.
    expect(await read(writer, 'fonts/inter/fonts.css')).toContain("url('ttf/Inter-Regular.ttf')");
  });

  it('says so when a family is neither uploaded nor on Google Fonts', async () => {
    const brand = withSecondaryFamily('Helvetica Neue');
    const { report } = await assembleIdentityBundle(buildIdentityModel({ brand }), world());
    expect(report.skipped).toContainEqual({ label: 'Helvetica Neue font files', reason: 'unavailable' });
    expect(report.written.some((p) => p.startsWith('fonts/helvetica-neue/'))).toBe(false);
  });

  it('does not blame the typeface when Google simply never answers', async () => {
    vi.useFakeTimers();
    try {
      const stalled = world({ fetchFontPackage: () => new Promise(() => {}) });
      const pending = assembleIdentityBundle(modelOf(), stalled);
      await vi.advanceTimersByTimeAsync(60_000);
      const { report } = await pending;
      // "Could not be downloaded" — not "not on Google Fonts", which it is.
      expect(report.skipped).toContainEqual({ label: 'Inter font files', reason: 'unreachable' });
      // …and the export finished instead of hanging on it.
      expect(report.written).toContain('fonts/fraunces/fraunces-bold.ttf');
    } finally {
      vi.useRealTimers();
    }
  });

  it('writes one family once when headings and body share a face', async () => {
    const brand = withSecondaryFamily('fraunces');
    const w = world();
    const { report } = await assembleIdentityBundle(buildIdentityModel({ brand }), w);
    expect(report.written.filter((p) => p.startsWith('fonts/'))).toEqual(['fonts/fraunces/fraunces-bold.ttf']);
    expect(w.fetchFontPackage).not.toHaveBeenCalled();
  });

  it('does not ask Google for a family the brand uploaded', async () => {
    const w = world();
    await assembleIdentityBundle(modelOf(), w);
    expect(w.fetchFontPackage).toHaveBeenCalledTimes(1);
    expect(w.fetchFontPackage).toHaveBeenCalledWith('Inter');
  });
});

describe('colours — three formats each, and the palette as code', () => {
  it('writes every colour as SVG, PNG and JPG, a folder per format', async () => {
    const { report } = await assembleIdentityBundle(modelOf(), world());
    for (const stem of ['primary-FFCC00', 'secondary-111111', 'neutral-1-F5F5F0', 'neutral-2-D9D9D2']) {
      expect(report.written).toContain(`colours/svg/${stem}.svg`);
      expect(report.written).toContain(`colours/png/${stem}.png`);
      expect(report.written).toContain(`colours/jpg/${stem}.jpg`);
    }
  });

  it('writes the palette sheet three ways too, and the code beside it', async () => {
    const { report } = await assembleIdentityBundle(modelOf(), world());
    expect(report.written).toEqual(
      expect.arrayContaining([
        'colours/palette.svg',
        'colours/palette.png',
        'colours/palette.jpg',
        'colours/palette.css',
        'colours/palette.scss',
        'colours/palette.json',
      ]),
    );
  });

  it('cuts the PNG and the JPG from the very SVG it writes', async () => {
    // One source per colour: a swatch cannot be one value in its .svg and
    // another in its .png.
    const w = world();
    const { writer } = await assembleIdentityBundle(modelOf(), w);
    const svg = await read(writer, 'colours/svg/primary-FFCC00.svg');
    const calls = (w.renderRaster as unknown as { mock: { calls: Array<[Blob, number, string]> } }).mock.calls;
    const sources = await Promise.all(
      calls.filter(([, edge]) => edge === 1024).map(([blob]) => textOf(blob)),
    );
    expect(sources.filter((text) => text === svg)).toHaveLength(2); // png + jpg
  });

  it('keeps every SVG and says so when the rasters could not be made', async () => {
    const { report } = await assembleIdentityBundle(modelOf(), world({ renderRaster: async () => null }));
    expect(report.written).toContain('colours/svg/primary-FFCC00.svg');
    expect(report.written).toContain('colours/palette.svg');
    expect(report.written.some((p) => p.startsWith('colours/png/') || p.startsWith('colours/jpg/'))).toBe(false);
    // One line for the user, not eighteen.
    expect(report.skipped).toEqual([{ label: 'Colours — PNG and JPG versions', reason: 'not-rendered' }]);
  });

  it('includes the colours the page does not show — success, warning, error, info', async () => {
    const model = modelOf();
    model.canonical.identity.colors.semantic = {
      success: { hex: '#1e9e5a' },
      error: { hex: '#D92D20' },
      warning: { hex: 'not-a-colour' },
    };
    const { report, writer } = await assembleIdentityBundle(model, world());
    expect(report.written).toContain('colours/svg/success-1E9E5A.svg');
    expect(report.written).toContain('colours/png/error-D92D20.png');
    // A value that is not a colour is not exported as one.
    expect(report.written.some((p) => p.includes('warning'))).toBe(false);
    const css = await read(writer, 'colours/palette.css');
    expect(css).toContain('--brand-success: #1E9E5A;');
    expect(css).toContain('--brand-error-rgb: 217, 45, 32;');
  });

  it('declares each colour as a custom property', async () => {
    const { writer } = await assembleIdentityBundle(modelOf(), world());
    const css = await read(writer, 'colours/palette.css');
    expect(css).toContain('--brand-primary: #FFCC00;');
    expect(css).toContain('--brand-primary-rgb: 255, 204, 0;');
    // Two neutrals: both numbered, neither privileged.
    expect(css).toContain('--brand-neutral-1: #F5F5F0;');
    expect(css).toContain('--brand-neutral-2: #D9D9D2;');
    expect(await read(writer, 'colours/palette.scss')).toContain('$brand-secondary: #111111;');
  });

  it('cannot be broken out of its comment by a brand name', async () => {
    const hostile = buildIdentityModel({ brand: richBrand({ name: 'Evil */ body{display:none} /*' }) });
    const { writer } = await assembleIdentityBundle(hostile, world());
    const css = await read(writer, 'colours/palette.css');
    expect(css.split('*/').length).toBe(2); // exactly the one comment close
  });
});

describe('icons — the brand’s set, three formats each', () => {
  it('writes every icon as SVG, PNG and JPG, plus the whole set on one sheet', async () => {
    const { report } = await assembleIdentityBundle(modelOf(), world());
    for (const name of ['star', 'rocket', 'chart-line-up']) {
      expect(report.written).toContain(`icons/svg/${name}.svg`);
      expect(report.written).toContain(`icons/png/${name}.png`);
      expect(report.written).toContain(`icons/jpg/${name}.jpg`);
    }
    expect(report.written).toContain('icons/icons.svg');
  });

  it('exports the icons Setup shows — the same list, from the same function', async () => {
    // No stand-in list: the real suggester, as the bundle would call it.
    const { brandIconSet } = await import('@/features/brand-kit/data/suggestIcons');
    const w = world();
    const model = modelOf();
    const { writer } = await assembleIdentityBundle(model, { ...w, listIcons: undefined });
    const expected = brandIconSet(model.brand).map((n) => n.replace(/^fi-rr-/, ''));
    expect(expected.length).toBeGreaterThan(0);
    expect(JSON.parse(await read(writer, 'brand.json')).icons.names).toEqual(expected);
    expect(w.renderIcons).toHaveBeenCalledWith(brandIconSet(model.brand));
  });

  it('names them in brand.json, the README and the guide', async () => {
    const { writer } = await assembleIdentityBundle(modelOf(), world());
    const json = JSON.parse(await read(writer, 'brand.json'));
    expect(json.icons).toEqual({
      set: 'Flaticon UICONS — Regular Rounded',
      folder: 'icons/',
      formats: ['svg', 'png', 'jpg'],
      names: ['star', 'rocket', 'chart-line-up'],
    });
    expect(await read(writer, 'README.txt')).toContain('3 icons — Flaticon UICONS — Regular Rounded');
    expect(await read(writer, 'brand-guide.md')).toContain('## Iconography');
  });

  it('says so — and what to do — when the icon renderer could not run at all', async () => {
    const { report, writer } = await assembleIdentityBundle(modelOf(), world({ renderIcons: async () => null }));
    expect(report.skipped).toContainEqual({ label: 'Icons', reason: 'not-rendered', detail: ICON_HELP.renderer });
    expect(report.written.some((p) => p.startsWith('icons/'))).toBe(false);
    // Nothing claimed that is not there.
    expect(JSON.parse(await read(writer, 'brand.json')).icons).toBeUndefined();
    expect(await read(writer, 'brand-guide.md')).not.toContain('## Iconography');
    // The person who receives the zip reads the same sentence the exporter saw.
    expect(await read(writer, 'README.txt')).toContain(
      'Icons — could not be generated: this page is out of date — reload it and export again',
    );
  });

  it('tries the icons a second time before giving up on them', async () => {
    // The renderer is a lazy chunk and the font is a download. Either can drop
    // once; a brand handed over with no icons is a high price for one miss.
    const base = world();
    let calls = 0;
    const { report } = await assembleIdentityBundle(modelOf(), {
      ...base,
      renderIcons: async (names) => {
        calls += 1;
        return calls === 1 ? null : base.renderIcons(names);
      },
    });
    expect(calls).toBe(2);
    expect(report.written).toContain('icons/svg/star.svg');
    expect(report.skipped).toEqual([]);
  });

  it('retries when the icon font dropped, and names the font when it stays down', async () => {
    let calls = 0;
    const { report } = await assembleIdentityBundle(
      modelOf(),
      world({
        renderIcons: async () => {
          calls += 1;
          return { icons: [], sheet: null, fontFailed: true };
        },
      }),
    );
    expect(calls).toBe(2);
    expect(report.skipped).toContainEqual({ label: 'Icons', reason: 'not-rendered', detail: ICON_HELP.font });
  });

  it('does not retry names the library simply does not have', async () => {
    // Nothing failed: the font was read and holds no such glyph. Asking again
    // would be the same answer, a moment later.
    let calls = 0;
    const { report } = await assembleIdentityBundle(
      modelOf(),
      world({
        renderIcons: async () => {
          calls += 1;
          return { icons: [], sheet: null };
        },
      }),
    );
    expect(calls).toBe(1);
    expect(report.skipped).toContainEqual({ label: 'Icons', reason: 'not-rendered', detail: ICON_HELP.unknown });
  });

  it('counts the icons the font did not contain', async () => {
    const some = world();
    const { report } = await assembleIdentityBundle(modelOf(), {
      ...some,
      renderIcons: async (names) => {
        const all = (await some.renderIcons(names))!;
        return { ...all, icons: all.icons.slice(0, 1) };
      },
    });
    expect(report.written).toContain('icons/svg/star.svg');
    expect(report.skipped).toContainEqual({ label: '2 icons', reason: 'not-rendered', detail: ICON_HELP.unknown });
  });

  it('keeps the vectors when only the rasters failed', async () => {
    const base = world();
    const { report } = await assembleIdentityBundle(modelOf(), {
      ...base,
      renderIcons: async (names) => {
        const all = (await base.renderIcons(names))!;
        return { ...all, icons: all.icons.map((i) => ({ ...i, png: null, jpg: null })) };
      },
    });
    expect(report.written).toContain('icons/svg/rocket.svg');
    expect(report.written.some((p) => p.startsWith('icons/png/'))).toBe(false);
    expect(report.skipped).toContainEqual({ label: 'Icons — PNG and JPG versions', reason: 'not-rendered' });
  });
});

describe('brand.json and the guide carry the whole brand', () => {
  it('includes the strategy the bundle used to leave behind', async () => {
    const { writer } = await assembleIdentityBundle(modelOf(), world());
    const json = JSON.parse(await read(writer, 'brand.json'));
    expect(json.purpose).toEqual({
      mission: 'Make good work reachable',
      vision: 'A world with fewer bad tools',
      positioning: 'The considered alternative',
      audience: 'Independent makers',
    });
    expect(json.industry).toBeTruthy();
    expect(json.style).toHaveLength(2);
    expect(json.logoUsage).toEqual({
      clearSpace: '1× cap height on all sides',
      minSize: '80px digital / 25mm print',
      rules: [{ do: 'Use the primary on light grounds', dont: 'Never recolour the mark' }],
    });
    expect(json.voice.examples).toEqual([{ context: 'Launch', text: 'MADE WITH INTENT.' }]);
    expect(json.personality).toHaveLength(2);
    expect(json.values).toHaveLength(1);
  });

  it('points at the files that were really written', async () => {
    const { writer, report } = await assembleIdentityBundle(modelOf(), world());
    const json = JSON.parse(await read(writer, 'brand.json'));
    const primary = json.logos.find((l: { role: string }) => l.role === 'primary');
    expect(primary.file).toBe('logos/primary.svg');
    expect(primary.png).toEqual([
      'logos/png/primary-500.png',
      'logos/png/primary-1000.png',
      'logos/png/primary-2000.png',
    ]);
    const inter = json.typography.find((t: { family: string }) => t.family === 'Inter');
    expect(inter.source).toBe('google-fonts');
    // Every path the data names is a path in the archive.
    for (const path of [primary.file, ...primary.png, ...inter.files]) expect(report.written).toContain(path);
  });

  it('does not list a logo that never made it into the zip', async () => {
    const w = world();
    w.missing.add('https://cdn.test/primary.svg');
    const { writer } = await assembleIdentityBundle(modelOf(), w);
    const json = JSON.parse(await read(writer, 'brand.json'));
    expect(json.logos.map((l: { role: string }) => l.role)).toEqual(['iconmark']);
  });

  it('writes the brand in words', async () => {
    const { writer } = await assembleIdentityBundle(modelOf(), world());
    const guide = await read(writer, 'brand-guide.md');
    expect(guide).toContain('# Meridian — Brand guide');
    expect(guide).toContain('### Mission');
    expect(guide).toContain('Make good work reachable');
    expect(guide).toContain('**Clear space:** 1× cap height on all sides');
    expect(guide).toContain('Never recolour the mark');
    expect(guide).toContain('**Launch** — MADE WITH INTENT.');
  });

  it('prints no heading for something the brand never decided', async () => {
    const thin = buildIdentityModel({ brand: thinBrand() });
    const { writer, report } = await assembleIdentityBundle(thin, world());
    const guide = await read(writer, 'brand-guide.md');
    expect(guide).not.toContain('## Purpose');
    expect(guide).not.toContain('## Tone of voice');
    expect(guide).not.toContain('## Logo');
    // …and no empty folders either.
    expect(report.written.some((p) => p.startsWith('logos/') || p.startsWith('fonts/'))).toBe(false);
    expect(Object.keys(JSON.parse(await read(writer, 'brand.json')))).not.toContain('purpose');
  });

  it('lists in the README only the folders that exist', async () => {
    const { writer } = await assembleIdentityBundle(modelOf(), world());
    const readme = await read(writer, 'README.txt');
    expect(readme).toContain('logos/');
    expect(readme).toContain('colours/');
    expect(readme).toContain('fonts/');
    expect(readme).not.toContain('photography/');
  });
});

describe('nothing the brand holds is left out', () => {
  /**
   * Every value in the canonical brand, as text.
   *
   * Skips only what is not a brand value at all: internal ids, references to
   * Library rows (the files themselves are checked elsewhere), and the raw
   * bytes of an uploaded font.
   */
  const SKIPPED_KEYS = new Set(['id', 'assetId', 'fontAssetId', 'dataUrl', 'size', 'logos']);
  function leaves(value: unknown, out: string[] = []): string[] {
    if (value == null) return out;
    if (typeof value === 'string' || typeof value === 'number') {
      if (String(value).trim()) out.push(String(value));
      return out;
    }
    if (Array.isArray(value)) {
      for (const v of value) leaves(v, out);
      return out;
    }
    if (typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) if (!SKIPPED_KEYS.has(k)) leaves(v, out);
    }
    return out;
  }

  /** A brand with something in EVERY field the canonical model has. */
  function everything() {
    const model = modelOf();
    const identity = model.canonical.identity;
    identity.colors.semantic = {
      success: { hex: '#1E9E5A', name: 'Zq-colour-name', pantone: 'Zq-pantone 347 C', usage: 'Zq-colour-usage' },
      warning: { hex: '#F5A524' },
      error: { hex: '#D92D20' },
      info: { hex: '#2E90FA' },
    };
    identity.typography.scale = { h1: 'Zq-64px', h2: 'Zq-48px', body: 'Zq-16px', caption: 'Zq-12px' };
    identity.typography.primary.usage = 'Zq-font-usage';
    identity.typography.primary.url = 'https://fonts.test/zq-font-url';
    identity.strategy.aboutSections = [{ id: 'a1', title: 'Zq-about-title', content: 'Zq-about-content' }];
    identity.visualStyle = {
      ...identity.visualStyle,
      cornerStyle: 'pill',
      density: 'airy',
      contrast: 'high',
      imageryStyle: 'illustrated',
      motion: 'expressive',
    };
    identity.rules = {
      logo: { minSizePx: 4477, clearSpaceRatio: 3.5, allowedBackgrounds: ['photo'], prohibited: ['outline'] },
      color: { neverPair: [['#ABCDEF', '#FEDCBA']], requireContrastRatio: 7.25 },
      type: { minBodySizePx: 1717, allowedWeights: [350] },
      voice: { avoidTerms: ['Zq-avoid'], preferTerms: ['Zq-prefer'] },
    };
    identity.positioning = {
      category: 'Zq-category',
      differentiator: 'Zq-differentiator',
      audiences: [{ label: 'Zq-audience', descriptor: 'Zq-audience-descriptor', priority: 'secondary' }],
      competitors: [{ name: 'Zq-competitor', note: 'Zq-competitor-note' }],
    };
    model.canonical.businessInfo = {
      ...model.canonical.businessInfo,
      legalName: 'Zq-legal-name Ltd',
      displayName: 'Zq-display-name',
      description: 'Zq-products-and-services',
      foundedYear: 1987,
      contact: {
        email: 'zq@brand.test',
        phone: '+20 100 000 0000',
        website: 'https://zq-website.test',
        address: { line1: 'Zq-line1', line2: 'Zq-line2', city: 'Zq-city', region: 'Zq-region', postalCode: 'Zq-90210', country: 'Zq-country' },
      },
      links: [{ kind: 'instagram', url: 'https://instagram.test/zq', label: 'Zq-link-label' }],
    };
    return model;
  }

  it('writes every value of the canonical brand into brand.json', async () => {
    const model = everything();
    const { writer } = await assembleIdentityBundle(model, world());
    const json = (await read(writer, 'brand.json')).toLowerCase();

    const values = [...leaves(model.canonical.identity), ...leaves(model.canonical.businessInfo)];
    // Enough to mean something — the fixture really does fill the model.
    expect(values.length).toBeGreaterThan(70);

    const missing = values.filter((v) => !json.includes(JSON.stringify(v).slice(1, -1).toLowerCase()) && !json.includes(v.toLowerCase()));
    // If this fails, a field was added to the brand and not to the export.
    expect(missing).toEqual([]);
  });

  it('says the same things in the guide a person reads', async () => {
    const { writer } = await assembleIdentityBundle(everything(), world());
    const guide = await read(writer, 'brand-guide.md');
    for (const said of [
      'Zq-products-and-services',
      'Zq-legal-name Ltd',
      '1987',
      'https://zq-website.test',
      'zq@brand.test',
      'https://instagram.test/zq',
      'Zq-city',
      '## Zq-about-title',
      'Zq-about-content',
      'Zq-category',
      'Zq-differentiator',
      'Zq-audience (secondary) — Zq-audience-descriptor',
      'Zq-competitor — Zq-competitor-note',
      '| h1 | Zq-64px |',
      '**Corners:** pill',
      'Never outline the logo',
      'Avoid: Zq-avoid',
      'Minimum contrast ratio: 7.25:1',
      '| Success | #1E9E5A |',
    ]) {
      expect(guide).toContain(said);
    }
  });

  it('adds nothing for a brand that has none of it', async () => {
    const { writer } = await assembleIdentityBundle(buildIdentityModel({ brand: thinBrand() }), world());
    const json = JSON.parse(await read(writer, 'brand.json'));
    for (const key of ['business', 'about', 'market', 'rules', 'typeScale', 'visualStyle']) {
      expect(json).not.toHaveProperty(key);
    }
    const guide = await read(writer, 'brand-guide.md');
    expect(guide).not.toContain('## The business');
    expect(guide).not.toContain('## Market');
    expect(guide).not.toContain('## Rules');
  });
});

describe('progress', () => {
  it('counts every fetch and finishes exactly full', async () => {
    const seen: BundleProgress[] = [];
    const model = modelOf({
      images: [image('p1', 'one.jpg'), image('p2', 'two.jpg')],
      assetGroups: [{ name: 'Social', items: [image('s1', 'cover.png')] }],
    });
    const w = world();
    await downloadCompleteIdentity(model, { ...w, onProgress: (p) => seen.push(p) });

    // 2 logos + 2 families + 2 photographs + 1 asset + the icon set + compression.
    expect(seen[0]).toEqual({ done: 0, total: 9 });
    expect(seen.at(-1)).toEqual({ done: 9, total: 9 });
    // Never backwards, and never full before the zip is actually built.
    for (let i = 1; i < seen.length; i += 1) expect(seen[i].done).toBeGreaterThanOrEqual(seen[i - 1].done);
    expect(seen.slice(0, -1).every((p) => p.done < p.total)).toBe(true);
  });
});

describe('downloadCompleteIdentity', () => {
  it('saves one zip, under the brand’s name, and reports what it held', async () => {
    const w = world();
    const report = await downloadCompleteIdentity(modelOf(), w);
    expect(w.saved).toHaveLength(1);
    expect(w.saved[0].filename).toBe('meridian-brand-identity.zip');
    expect(w.saved[0].blob.size).toBeGreaterThan(0);
    expect(report.fileName).toBe('meridian-brand-identity.zip');
    expect(report.written.length).toBeGreaterThan(15);
  });
});

describe('a typeface whose files are only in the Library', () => {
  // Every brand onboarded before uploaded fonts were written with their family:
  // the typeface is a NAME, its files sit in the Library as documents, and the
  // export filed them under assets/Documents while fonts/ said it had none.
  const fontFiles = [
    { id: 'f1', name: 'Inter-Bold.ttf', url: 'https://cdn.test/f1.ttf', size: 10 },
    { id: 'f2', name: 'Inter-Regular.ttf', url: 'https://cdn.test/f2.ttf', size: 10 },
    { id: 'x1', name: 'Unrelated-Regular.otf', url: 'https://cdn.test/x1.otf', size: 10 },
  ];
  const model = modelOf({
    fontFiles,
    assetGroups: [
      {
        name: 'Documents',
        items: fontFiles.map((f) => image(f.id, f.name, f.url)),
      },
    ],
  });

  it('adopts them as the typeface’s own files', async () => {
    const fetchFontPackage = vi.fn(async () => null);
    const { report } = await assembleIdentityBundle(model, world({ fetchFontPackage }));
    const inter = report.written.filter((p) => p.startsWith('fonts/inter/'));
    expect(inter.map((p) => p.toLowerCase())).toEqual(
      expect.arrayContaining(['fonts/inter/inter-bold.ttf', 'fonts/inter/inter-regular.ttf']),
    );
    // The brand's own files, so nothing is fetched for it.
    expect(fetchFontPackage).not.toHaveBeenCalledWith('Inter');
  });

  it('shows each file once — under the typeface, not also under Documents', () => {
    const docs = model.assets.groups.find((g) => g.name === 'Documents');
    expect(docs?.items.map((i) => i.name)).toEqual(['Unrelated-Regular.otf']);
  });

  it('leaves a typeface that already has files alone', () => {
    const fraunces = model.typography.fonts.find((f) => f.token.family === 'Fraunces');
    expect(fraunces?.files.map((f) => f.name)).not.toContain('Inter-Bold.ttf');
  });
});

describe('a typeface the brand names without its foundry', () => {
  // The brand says "Favorit". The files the foundry sold say "ABCFavorit".
  // Compared letter for letter those are two families, and the export told a
  // brand that HAD uploaded its typeface that it was "not uploaded".
  const library = (names: string[]) =>
    names.map((name, i) => ({ id: `f${i}`, name, url: `https://cdn.test/f${i}`, size: 10 }));
  const favorit = (names: string[]) =>
    buildIdentityModel({ brand: withSecondaryFamily('Favorit'), fontFiles: library(names) });
  const filesOf = (m: ReturnType<typeof favorit>) =>
    m.typography.fonts.find((f) => f.token.family === 'Favorit')?.files.map((f) => f.name) ?? [];

  it('adopts the files that carry the foundry’s mark', async () => {
    const model = favorit(['ABCFavorit-Regular.otf', 'ABCFavorit-Bold.otf']);
    expect(filesOf(model)).toEqual(['ABCFavorit-Regular.otf', 'ABCFavorit-Bold.otf']);

    const fetchFontPackage = vi.fn(async () => null);
    const { report } = await assembleIdentityBundle(model, world({ fetchFontPackage }));
    expect(report.written.filter((p) => p.startsWith('fonts/favorit/')).map((p) => p.toLowerCase())).toEqual(
      expect.arrayContaining(['fonts/favorit/abcfavorit-regular.otf', 'fonts/favorit/abcfavorit-bold.otf']),
    );
    expect(report.skipped.find((s) => s.label.startsWith('Favorit'))).toBeUndefined();
    expect(fetchFontPackage).not.toHaveBeenCalledWith('Favorit');
  });

  it('reads past a packaging tag the same way', () => {
    expect(filesOf(favorit(['FavoritStd-Book.otf']))).toEqual(['FavoritStd-Book.otf']);
  });

  it('prefers the files named exactly, when both are there', () => {
    expect(filesOf(favorit(['Favorit-Regular.otf', 'FavoritPro-Regular.otf']))).toEqual(['Favorit-Regular.otf']);
  });

  it('never takes a different family that merely shares the word', () => {
    // Favorit Mono is its own typeface, with or without the foundry's mark.
    expect(filesOf(favorit(['ABCFavoritMono-Regular.otf', 'Favoriten-Bold.ttf']))).toEqual([]);
  });

  it('still says there is nothing to include when there truly is nothing', async () => {
    const { report } = await assembleIdentityBundle(
      favorit([]),
      world({ fetchFontPackage: vi.fn(async () => null) }),
    );
    expect(report.skipped).toContainEqual({ label: 'Favorit font files', reason: 'unavailable' });
  });
});
