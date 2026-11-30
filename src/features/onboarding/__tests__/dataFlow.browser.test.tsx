/**
 * Onboarding → Review → Setup, end to end, the way a user does it.
 *
 * Every other suite here proves one piece. This one proves the PATH: material
 * dropped on the details screen, a brief typed beside it, the understanding
 * pass, the review, "Open my brand", and then Setup — and asserts that each
 * thing the user brought is standing where it belongs at the end, not merely
 * that each step ran.
 *
 * Real browser, real dropzone input, real service stack (local). The only
 * thing not driven through the DOM is the brand name, which panel 1 owns and
 * which has its own tests.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { bootServices } from '@/core/boot';
import { container } from '@/core/container/ServiceContainer';
import { SERVICE_KEYS, type IAssetsService } from '@/core/types/services';
import { useBrandStore } from '@/shared/store/brandStore';
import { fromLegacyBrand } from '@/domain/brand';
import { SetUpScreen } from '@/features/onboarding-v4/screens/SetUpScreen';
import { useV4Store } from '@/features/onboarding-v4/store/onboardingV4Store';
import BrandSetupPage from '@/pages/b/[slug]/setup';
import { brandToMockBrand } from '@/features/setup/data/brandToMockBrand';
import { readOnboardingState } from '@/shared/onboarding/onboardingState';
import { assembleIdentityBundle } from '@/features/brand-identity/download/identityBundle';
import { buildIdentityModel } from '@/features/brand-identity/identityModel';

const BRIEF = `Brand summary: Acme Roasters sells small-batch coffee to people who care where it comes from.
Industry: Food & Beverage
Products / Services: Single-origin beans, Subscriptions, Brewing workshops
Audience: Home brewers aged 25-45
Positioning: The most transparent roaster in the city
Slogan: Know your cup
Personality: Warm, Honest
Tone: Friendly
Visual style: Minimal
Core values: Transparency, Craft`;

/** A yellow symbol beside a dark name — a horizontal lockup on a clear field. */
async function logoFile(): Promise<File> {
  const c = document.createElement('canvas');
  c.width = 600;
  c.height = 200;
  const g = c.getContext('2d')!;
  g.fillStyle = '#F5B400';
  g.beginPath();
  g.arc(100, 100, 70, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#1E1E1E';
  for (let i = 0; i < 7; i++) g.fillRect(210 + i * 52, 75, 38, 50);
  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
  return new File([blob], 'acme-logo.png', { type: 'image/png' });
}

/** An opaque, busy photograph — nothing about it reads as a mark. */
async function photoFile(): Promise<File> {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 320;
  const g = c.getContext('2d')!;
  for (let y = 0; y < 320; y += 8) {
    for (let x = 0; x < 480; x += 8) {
      g.fillStyle = `rgb(${(x * 7 + y * 3) % 255},${(x * 2 + y * 5) % 255},${(x + y * 9) % 255})`;
      g.fillRect(x, y, 8, 8);
    }
  }
  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/jpeg', 0.9));
  return new File([blob], 'cafe-interior.jpg', { type: 'image/jpeg' });
}

/** Two weights of one family must be two different files, or they are one. */
const fontFile = (name: string, seed: number) =>
  new File([new Uint8Array([0, 1, 0, 0, 0, 4, seed, seed])], name, { type: 'font/ttf' });

function dropFiles(files: File[]) {
  const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
  const dt = new DataTransfer();
  files.forEach((f) => dt.items.add(f));
  input.files = dt.files;
  fireEvent.change(input);
}

function pasteLink(url: string) {
  const input = screen.getByPlaceholderText(/paste your website or social link/i);
  fireEvent.change(input, { target: { value: url } });
  fireEvent.keyDown(input, { key: 'Enter' });
}

function App() {
  return (
    <MemoryRouter initialEntries={['/onboard-brand?step=details']}>
      <Routes>
        <Route path="/onboard-brand" element={<SetUpScreen />} />
        <Route path="/onboard-brand/:slug" element={<SetUpScreen />} />
        <Route path="/b/:slug/setup" element={<BrandSetupPage />} />
      </Routes>
    </MemoryRouter>
  );
}

const allDone = () =>
  useV4Store.getState().assets.every((a) => a.uploadStatus !== 'uploading');

beforeEach(async () => {
  localStorage.clear();
  bootServices();
  useV4Store.getState().reset();
  await useBrandStore.getState().loadAll();
});
afterEach(cleanup);

describe('what the user brings reaches Setup', () => {
  it('logo, photo, fonts, links and brief all land where they belong', async () => {
    useV4Store.getState().updateDefine({ name: 'Acme Roasters', description: BRIEF });
    render(<App />);

    // ── Panel 2: the real dropzone ────────────────────────────────────
    await screen.findByPlaceholderText(/paste your website or social link/i);
    dropFiles([await logoFile(), await photoFile(), fontFile('Satoshi-Bold.ttf', 1), fontFile('Satoshi-Regular.ttf', 2)]);
    pasteLink('acmeroasters.com');
    pasteLink('https://instagram.com/acmeroasters');
    await waitFor(() => expect(allDone()).toBe(true), { timeout: 10_000 });

    fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));

    // ── Processing, then the review ───────────────────────────────────
    const open = await screen.findByRole('button', { name: /open my brand/i }, { timeout: 45_000 });
    // Let the review's arrival reconcile (400ms debounce) run.
    await new Promise((r) => setTimeout(r, 1_500));

    const brand = useBrandStore.getState().list.find((b) => b.name === 'Acme Roasters')!;
    expect(brand).toBeTruthy();

    // ── One decision in the review: the dark swatch is the primary ────
    const dark = useV4Store.getState().assets.find((a) => a.kind === 'color' && a.value === '#1E1E1E');
    expect(dark).toBeTruthy();
    useV4Store.getState().setPrimaryColor(dark!.id);

    fireEvent.click(open);

    // ── Setup ─────────────────────────────────────────────────────────
    await waitFor(
      () => expect(document.body.textContent).toMatch(/brand strategy/i),
      { timeout: 20_000 },
    );

    const fresh = useBrandStore.getState().list.find((b) => b.id === brand.id)!;
    const canonical = fromLegacyBrand(fresh);
    const mock = brandToMockBrand(fresh);
    const library = await container
      .get<IAssetsService>(SERVICE_KEYS.ASSETS)
      .listLibrary(brand.id);

    const report = {
      onboarding: readOnboardingState(fresh),
      publicUrl: fresh.publicUrl,
      business: canonical.businessInfo,
      identityLogos: canonical.identity?.logos,
      colors: canonical.identity?.colors,
      typography: canonical.identity?.typography,
      strategy: canonical.identity?.strategy,
      tone: canonical.identity?.voice?.tone,
      visualStyle: canonical.identity?.visualStyle,
      library: library.map((a) => ({ name: a.name, type: a.type, category: a.category, url: String(a.url).slice(0, 30) })),
      setup: {
        logos: mock.logos.map((l) => ({ label: l.label, role: (l as { role?: string }).role })),
        colors: mock.colors,
        fonts: mock.fonts,
        photos: mock.photos.map((p) => p.id),
        websites: mock.websites,
        links: mock.links,
        strategy: mock.strategy,
        about: mock.about,
      },
    };

    // The assertions come after the report so a failing run still prints
    // the whole picture.
    const setupText = document.body.textContent ?? '';
    const byName = (n: string) => library.find((a) => a.name === n);

    // Finished.
    expect(report.onboarding).toBeNull();

    // The logo: a logo in the Library, Primary in Setup, and NOT a photo.
    const logoRow = byName('acme-logo.png')!;
    expect(logoRow.type).toBe('logo');
    expect(logoRow.category).toBe('logo');
    expect(library.filter((a) => a.name === 'acme-logo.png')).toHaveLength(1);
    expect(canonical.identity?.logos?.primary?.assetId).toBe(logoRow.id);
    expect(mock.logos.map((l) => (l as { role?: string }).role)).toContain('primary');
    expect(mock.photos.map((p) => p.id)).not.toContain(logoRow.id);

    // The photograph: in the Library and in Photography.
    const photoRow = byName('cafe-interior.jpg')!;
    expect(photoRow.category).toBe('photo');
    expect(mock.photos.map((p) => p.id)).toEqual([photoRow.id]);

    // The typeface: the family, with BOTH uploaded files and their weights.
    const primaryType = canonical.identity?.typography?.primary;
    expect(primaryType?.family).toBe('Satoshi');
    expect(primaryType?.files?.map((f) => f.name).sort()).toEqual(['Satoshi-Bold.ttf', 'Satoshi-Regular.ttf']);
    expect(primaryType?.files?.every((f) => f.dataUrl.startsWith('data:'))).toBe(true);
    expect(mock.fonts[0]).toMatchObject({ family: 'Satoshi', weights: 'Regular · Bold' });
    expect(mock.fonts[0].files).toHaveLength(2);

    // Colours: what the logo is made of, with the review's choice of primary,
    // and no metadata left over from the placeholder.
    expect(canonical.identity?.colors?.primary?.hex).toBe('#1E1E1E');
    expect(canonical.identity?.colors?.secondary?.hex).toBe('#F5B400');
    expect(canonical.identity?.colors?.primary?.rgb).toBeUndefined();
    expect(mock.colors.core.map((c) => c.hex)).toEqual(['#1E1E1E', '#F5B400']);

    // Links: the website is the brand's address; Instagram is a social link.
    expect(fresh.publicUrl).toBe('https://acmeroasters.com');
    expect(mock.websites.map((w) => w.url)).toContain('https://acmeroasters.com');
    expect(mock.links).toEqual([expect.objectContaining({ kind: 'instagram', url: 'https://instagram.com/acmeroasters' })]);

    // The brief: every answer it carried, in Brand Strategy.
    expect(mock.strategy).toMatchObject({
      summary: 'Acme Roasters sells small-batch coffee to people who care where it comes from.',
      industry: 'food-beverage',
      products: 'Single-origin beans, Subscriptions, Brewing workshops',
      audience: 'Home brewers aged 25-45',
      positioning: 'The most transparent roaster in the city',
      slogan: 'Know your cup',
      style: ['minimal'],
      tone: 'Friendly',
    });
    expect(mock.strategy.personality).toContain('warm');
    expect(mock.strategy.values).toEqual(expect.arrayContaining(['transparency', 'Craft']));

    // And the page itself says so.
    expect(setupText).toMatch(/Satoshi/);
    expect(setupText).toMatch(/Know your cup/);
    expect(setupText).toMatch(/most transparent roaster/);

    // ── The export: the typeface the user uploaded is IN the zip ──────
    // Not fetched from anywhere — these are the brand's own files, and
    // Satoshi is not on Google Fonts, so a zip without them has no font.
    const { report: bundle } = await assembleIdentityBundle(buildIdentityModel({ brand: fresh }), {
      listIcons: async () => [],
      fetchFontPackage: async () => null,
    });
    const fontPaths = bundle.written.filter((p) => p.startsWith('fonts/'));
    expect(fontPaths.some((p) => /Satoshi-Bold\.ttf$/i.test(p))).toBe(true);
    expect(fontPaths.some((p) => /Satoshi-Regular\.ttf$/i.test(p))).toBe(true);
    expect(bundle.skipped.filter((s) => /satoshi/i.test(s.label))).toEqual([]);
  }, 120_000);

  it('a logo moved to another role in the review leaves the old role', async () => {
    useV4Store.getState().updateDefine({ name: 'Moved Mark', description: '' });
    render(<App />);
    await screen.findByPlaceholderText(/paste your website or social link/i);
    dropFiles([await logoFile()]);
    await waitFor(() => expect(allDone()).toBe(true), { timeout: 10_000 });
    fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));
    await screen.findByRole('button', { name: /open my brand/i }, { timeout: 45_000 });

    const brandId = () => useBrandStore.getState().list.find((b) => b.name === 'Moved Mark')!.id;
    const logos = () =>
      fromLegacyBrand(useBrandStore.getState().list.find((b) => b.id === brandId())!).identity?.logos;
    await waitFor(() => expect(logos()?.primary?.assetId).toBeTruthy(), { timeout: 5_000 });

    // The owner says: that is the wordmark, not the primary.
    const item = useV4Store.getState().assets.find((a) => a.kind === 'image')!;
    useV4Store.getState().updateAsset(item.id, { logoSlot: 'wordmark', slotConfirmed: true });

    await waitFor(() => expect(logos()?.wordmark?.assetId).toBeTruthy(), { timeout: 5_000 });
    // Moved, not copied: the role it left is empty again.
    expect(logos()?.primary?.assetId).toBeUndefined();
  }, 90_000);
});
