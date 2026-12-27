/**
 * The download buttons, pressed for real.
 *
 * Everything below goes through the actual page: the real model, the real
 * fetch of the brand's (inline) material, a real canvas cutting the PNGs and a
 * real zip — which is then unpacked and looked at. The only thing held back is
 * the last step, the browser's own save dialog, which is caught as the anchor
 * is clicked.
 *
 * This is the layer that would have caught every bug the export had. A unit
 * test can prove a name is slugged correctly; only pressing the button proves
 * the file with that name is IN the archive, opens, and is the right size —
 * and that the person pressing it is told how it went.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import JSZip from 'jszip';
import { Toaster } from 'sonner';
import type { Brand } from '@/shared/types/brand';
import { BrandIdentityPage } from '../BrandIdentityPage';
import { brandIconSet } from '@/features/brand-kit/data/suggestIcons';

const dataSvg = (markup: string) => `data:image/svg+xml;base64,${btoa(markup)}`;

/** 2:1, so a PNG that came out square would be visibly wrong. */
const PRIMARY = dataSvg(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><rect width="200" height="100" fill="#FFCC00"/></svg>`,
);
const ICON = dataSvg(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#111111"/></svg>`,
);

/** A real, decodable 1×1 PNG. */
const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const logoAsset = (id: string, url: string) => ({
  id,
  kind: 'logo' as const,
  name: id,
  formats: { svg: { url, size: 1 } },
  metadata: {},
});

function brand(over: Partial<Brand> = {}): Brand {
  return {
    id: 'b2',
    slug: 'meridian',
    name: 'Meridian',
    primaryColor: '#FFCC00',
    secondaryColor: '#111111',
    fonts: { primary: 'Fraunces' },
    typography: {
      primary: {
        family: 'Fraunces',
        weights: [700],
        files: [
          { name: 'Fraunces-Bold.ttf', weight: 'Bold', format: 'ttf', dataUrl: 'data:font/ttf;base64,AAECAw==', size: 4 },
        ],
      },
    },
    tone: 'warm',
    assets: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    logoSystem: {
      primary: { assetId: 'a1' },
      iconmark: { assetId: 'a2' },
      clearSpace: '1× cap height on all sides',
      usage: [{ do: 'Use the primary on light grounds', dont: 'Never recolour the mark' }],
    },
    brandAssets: [logoAsset('a1', PRIMARY), logoAsset('a2', ICON)],
    businessInfo: { industry: 'technology', tagline: 'Made with intent' },
    identity: {
      colors: { primary: { hex: '#FFCC00' }, secondary: { hex: '#111111' } },
      logos: {},
      typography: { primary: { family: 'Fraunces' } },
      voice: { tone: 'warm', personality: [], doList: ['Say the useful thing first'], dontList: [], examples: [] },
      visualStyle: { descriptors: ['minimal'] },
      strategy: {
        summary: 'A studio for independent makers.',
        mission: 'Make good work reachable',
        positioning: 'The considered alternative',
        personality: ['warm'],
        values: ['craftsmanship'],
        aboutSections: [],
      },
    },
    ...over,
  } as unknown as Brand;
}

/** Everything the page tried to save, caught at the anchor. */
interface Saved {
  filename: string;
  blob: Blob;
}
let saved: Saved[] = [];

beforeEach(() => {
  saved = [];
  const blobs = new Map<string, Blob>();
  const realCreate = URL.createObjectURL.bind(URL);
  vi.spyOn(URL, 'createObjectURL').mockImplementation((obj: Blob | MediaSource) => {
    const url = realCreate(obj);
    if (obj instanceof Blob) blobs.set(url, obj);
    return url;
  });
  // The save itself: record it, and do not let the test browser download.
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    const blob = blobs.get(this.href);
    if (this.download && blob) saved.push({ filename: this.download, blob });
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mount(props: Partial<Parameters<typeof BrandIdentityPage>[0]> = {}) {
  return render(
    <>
      <BrandIdentityPage brand={brand()} mode="studio" {...props} />
      <Toaster />
    </>,
  );
}

const button = (name: RegExp) => screen.getByRole('button', { name });
const savedZip = async (i = 0) => JSZip.loadAsync(saved[i].blob);

async function bitmapOf(zip: JSZip, path: string, type = 'image/png') {
  return createImageBitmap(new Blob([await zip.file(path)!.async('blob')], { type }));
}

async function pngSize(zip: JSZip, path: string) {
  const bitmap = await bitmapOf(zip, path);
  return [bitmap.width, bitmap.height];
}

/** The RGBA of one pixel of an image in the zip, at fractions of its size. */
async function pixel(zip: JSZip, path: string, fx: number, fy: number, type = 'image/png') {
  const bitmap = await bitmapOf(zip, path, type);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  return [...ctx.getImageData(Math.floor(fx * bitmap.width), Math.floor(fy * bitmap.height), 1, 1).data];
}

/**
 * Answer 404 for the addresses a test wants dead, and let everything else
 * through — the icon font is fetched too, and killing THAT would be testing a
 * different failure from the one the test is about.
 */
function blockOnly(pattern: RegExp) {
  const real = globalThis.fetch.bind(globalThis);
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
      pattern.test(String(input instanceof Request ? input.url : input))
        ? Promise.resolve(new Response('', { status: 404 }))
        : real(input, init),
    ),
  );
}

/*
 * FIRST in the file, and it has to be. Once the icon font has been fetched it
 * is kept for the session — which is right for a user and means that by the
 * second test there is no way left to make it fail.
 */
describe('when the icon font cannot be loaded', () => {
  it('exports everything else and says the icons are missing', async () => {
    // Only the font. The brand's own material is all inline and still arrives.
    blockOnly(/uicons/);
    mount();
    fireEvent.click(button(/download complete identity/i));
    await waitFor(() => expect(saved).toHaveLength(1), { timeout: 15_000 });

    expect(await screen.findByText('Brand identity downloaded — 1 item missing')).toBeTruthy();
    const zip = await savedZip();
    expect(Object.keys(zip.files).some((p) => p.startsWith('icons/'))).toBe(false);
    expect(zip.file('logos/primary.svg')).not.toBeNull();
    expect(zip.file('colours/png/primary-FFCC00.png')).not.toBeNull();
    // Not just "could not be generated": the reader is told it was the font,
    // and that pressing the button again is the thing to try.
    expect(await zip.file('README.txt')!.async('string')).toContain(
      'Icons — could not be generated: the icon font did not load — check your connection and export again',
    );
    // The data does not claim icons that are not in the archive.
    expect(JSON.parse(await zip.file('brand.json')!.async('string')).icons).toBeUndefined();
  });

  it('exports them again on the next attempt — one failure is not remembered', async () => {
    blockOnly(/uicons/);
    mount();
    fireEvent.click(button(/download complete identity/i));
    await waitFor(() => expect(saved).toHaveLength(1), { timeout: 15_000 });
    await waitFor(() => expect(button(/download complete identity/i).textContent).toBe('Download complete identity'));

    // The font is reachable again. Nothing is reloaded and nothing is reset:
    // the same page, the same button, pressed a second time.
    vi.unstubAllGlobals();
    fireEvent.click(button(/download complete identity/i));
    await waitFor(() => expect(saved).toHaveLength(2), { timeout: 15_000 });
    const paths = Object.keys((await savedZip(1)).files);
    expect(paths.filter((p) => /^icons\/svg\/.+\.svg$/.test(p))).toHaveLength(brandIconSet(brand()).length);
    expect(paths.filter((p) => /^icons\/png\/.+\.png$/.test(p))).toHaveLength(brandIconSet(brand()).length);
    expect(paths.filter((p) => /^icons\/jpg\/.+\.jpg$/.test(p))).toHaveLength(brandIconSet(brand()).length);
  });
});

describe('Download complete identity', () => {
  it('saves one zip holding the whole brand, and says so', async () => {
    mount({
      images: [
        { id: 'p1', name: 'hero.png', url: PIXEL },
        { id: 'p2', name: 'صورة المنتج.png', url: PIXEL },
        { id: 'p3', name: 'hero.png', url: PIXEL },
      ],
      assetGroups: [{ name: 'Social', items: [{ id: 's1', name: 'Cover', url: PIXEL }] }],
    });

    fireEvent.click(button(/download complete identity/i));
    await waitFor(() => expect(saved).toHaveLength(1), { timeout: 15_000 });

    expect(saved[0].filename).toBe('meridian-brand-identity.zip');
    const zip = await savedZip();
    const paths = Object.keys(zip.files).filter((p) => !zip.files[p].dir);

    // The originals, exactly as uploaded.
    expect(paths).toContain('logos/primary.svg');
    expect(paths).toContain('logos/icon.svg');
    expect(atob(PRIMARY.split(',')[1])).toBe(await zip.file('logos/primary.svg')!.async('string'));

    // PNG twins cut by a real canvas, at the drawing's own shape.
    expect(await pngSize(zip, 'logos/png/primary-500.png')).toEqual([500, 250]);
    expect(await pngSize(zip, 'logos/png/primary-2000.png')).toEqual([2000, 1000]);
    expect(await pngSize(zip, 'logos/png/icon-1000.png')).toEqual([1000, 1000]);

    // Extensions kept, Arabic kept, namesakes both kept.
    expect(paths).toContain('photography/hero.png');
    expect(paths).toContain('photography/hero-2.png');
    expect(paths).toContain('photography/صورة-المنتج.png');
    // A name with no extension takes the one its bytes have.
    expect(paths).toContain('assets/social/cover.png');
    // …and the photograph really is a photograph.
    expect(await pngSize(zip, 'photography/صورة-المنتج.png')).toEqual([1, 1]);

    // The brand's own typeface, byte for byte.
    expect(paths).toContain('fonts/fraunces/fraunces-bold.ttf');
    expect([...(await zip.file('fonts/fraunces/fraunces-bold.ttf')!.async('uint8array'))]).toEqual([0, 1, 2, 3]);

    // Every colour three ways — and each raster IS that colour.
    expect(paths).toEqual(
      expect.arrayContaining([
        'colours/svg/primary-FFCC00.svg',
        'colours/png/primary-FFCC00.png',
        'colours/jpg/primary-FFCC00.jpg',
        'colours/svg/secondary-111111.svg',
        'colours/png/secondary-111111.png',
        'colours/jpg/secondary-111111.jpg',
        'colours/palette.svg',
        'colours/palette.png',
        'colours/palette.jpg',
      ]),
    );
    expect(await pngSize(zip, 'colours/png/primary-FFCC00.png')).toEqual([1024, 1024]);
    expect(await pixel(zip, 'colours/png/primary-FFCC00.png', 0.5, 0.5)).toEqual([255, 204, 0, 255]);
    const jpg = await pixel(zip, 'colours/jpg/primary-FFCC00.jpg', 0.5, 0.5, 'image/jpeg');
    expect(Math.abs(jpg[0] - 255) + Math.abs(jpg[1] - 204) + Math.abs(jpg[2])).toBeLessThanOrEqual(8);
    // The palette, to look at and to code with.
    expect(await zip.file('colours/palette.css')!.async('string')).toContain('--brand-primary: #FFCC00;');

    // The brand's icon set — drawn from the real font, three formats each.
    const icons = JSON.parse(await zip.file('brand.json')!.async('string')).icons;
    // Exactly the set Setup shows — every icon in it, nothing padded.
    expect(icons.names).toEqual(brandIconSet(brand()).map((n) => n.replace(/^fi-[a-z]{2}-/, '')));
    for (const name of icons.names as string[]) {
      expect(paths).toContain(`icons/svg/${name}.svg`);
      expect(paths).toContain(`icons/png/${name}.png`);
      expect(paths).toContain(`icons/jpg/${name}.jpg`);
    }
    expect(paths).toContain('icons/icons.svg');
    const first = icons.names[0] as string;
    expect(await zip.file(`icons/svg/${first}.svg`)!.async('string')).toMatch(/<path d="M/);
    expect(await pngSize(zip, `icons/png/${first}.png`)).toEqual([1024, 1024]);
    // PNG: nothing behind the icon. JPG: white behind it, never black.
    expect((await pixel(zip, `icons/png/${first}.png`, 0.01, 0.01))[3]).toBe(0);
    expect(Math.min(...(await pixel(zip, `icons/jpg/${first}.jpg`, 0.01, 0.01, 'image/jpeg')).slice(0, 3))).toBeGreaterThan(245);

    // The thinking, not just the files.
    const json = JSON.parse(await zip.file('brand.json')!.async('string'));
    expect(json.purpose.mission).toBe('Make good work reachable');
    expect(json.logoUsage.clearSpace).toBe('1× cap height on all sides');
    expect(json.logos[0].png).toContain('logos/png/primary-1000.png');
    expect(await zip.file('brand-guide.md')!.async('string')).toContain('### Mission');
    expect(await zip.file('README.txt')!.async('string')).not.toContain('NOT INCLUDED');

    // And the user is told it worked.
    expect(await screen.findByText('Brand identity downloaded')).toBeTruthy();
  });

  it('shows that it is working, and ignores a second press', async () => {
    mount();
    const pill = button(/download complete identity/i);
    fireEvent.click(pill);
    fireEvent.click(pill);

    await waitFor(() => expect(pill.textContent).toMatch(/Preparing… \d+%/));
    expect(pill.getAttribute('aria-busy')).toBe('true');
    expect((pill as HTMLButtonElement).disabled).toBe(true);

    await waitFor(() => expect(saved.length).toBeGreaterThan(0), { timeout: 15_000 });
    await waitFor(() => expect(pill.textContent).toBe('Download complete identity'));
    // Two presses, one export.
    expect(saved).toHaveLength(1);
    expect(pill.getAttribute('aria-busy')).toBeNull();
  });

  it('warns, and writes it into the zip, when something could not be included', async () => {
    // The photograph's address is dead, and the body typeface was only named —
    // and is not on Google Fonts. Both lookups answer 404.
    blockOnly(/cdn\.invalid|googleapis|gwfh/);
    const named = brand();
    (named as unknown as { typography: Record<string, unknown> }).typography.secondary = { family: 'Helvetica Neue' };
    (named as unknown as { fonts: Record<string, string> }).fonts.secondary = 'Helvetica Neue';

    mount({ brand: named, images: [{ id: 'p1', name: 'gone.jpg', url: 'https://cdn.invalid/gone.jpg' }] });
    fireEvent.click(button(/download complete identity/i));
    await waitFor(() => expect(saved).toHaveLength(1), { timeout: 15_000 });

    // Not a success message.
    expect(await screen.findByText('Brand identity downloaded — 2 items missing')).toBeTruthy();
    expect(screen.queryByText('Brand identity downloaded')).toBeNull();

    // The rest of the brand still arrived…
    const zip = await savedZip();
    expect(zip.file('logos/primary.svg')).not.toBeNull();
    expect(zip.file('photography/gone.jpg')).toBeNull();
    // …and the zip itself says what it is missing.
    const readme = await zip.file('README.txt')!.async('string');
    expect(readme).toContain('NOT INCLUDED');
    expect(readme).toContain('gone.jpg — could not be downloaded');
    expect(readme).toContain('Helvetica Neue font files');
  });
});

describe('the section downloads', () => {
  it('“Download all logos” holds the same files as the bundle’s logos folder', async () => {
    mount();
    fireEvent.click(button(/download all logos/i));
    await waitFor(() => expect(saved).toHaveLength(1), { timeout: 15_000 });
    expect(saved[0].filename).toBe('meridian-logos.zip');
    const section = Object.keys((await savedZip()).files).filter((p) => !p.endsWith('/')).sort();

    fireEvent.click(button(/download complete identity/i));
    await waitFor(() => expect(saved).toHaveLength(2), { timeout: 15_000 });
    const whole = Object.keys((await savedZip(1)).files)
      .filter((p) => p.startsWith('logos/') && !p.endsWith('/'))
      .map((p) => p.slice('logos/'.length))
      .sort();

    expect(section).toEqual(whole);
    expect(section).toContain('png/primary-2000.png');
  });

  it('a single logo downloads as its own file, with its extension', async () => {
    mount();
    // One "Download" per variant; the first belongs to Primary.
    fireEvent.click(screen.getAllByRole('button', { name: /^download$/i })[0]);
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0].filename).toBe('meridian-primary.svg');
    expect(saved[0].blob.type).toBe('image/svg+xml');
  });

  it('a photograph downloads under its own name and extension', async () => {
    mount({ images: [{ id: 'p1', name: 'صورة المنتج.png', url: PIXEL }] });
    fireEvent.click(button(/download صورة المنتج\.png/i));
    await waitFor(() => expect(saved).toHaveLength(1));
    // Was `meridian-item`: no extension, and the name gone.
    expect(saved[0].filename).toBe('meridian-صورة-المنتج.png');
  });

  it('says so when a single file cannot be read, instead of doing nothing', async () => {
    blockOnly(/cdn\.invalid/);
    mount({ images: [{ id: 'p1', name: 'gone.jpg', url: 'https://cdn.invalid/gone.jpg' }] });
    fireEvent.click(button(/download gone\.jpg/i));
    expect(await screen.findByText('Couldn’t download gone.jpg')).toBeTruthy();
    expect(saved).toEqual([]);
  });
});
