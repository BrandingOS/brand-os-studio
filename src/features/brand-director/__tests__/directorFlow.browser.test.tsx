/**
 * Invent my brand, end to end, in a real browser, against the REAL local
 * services: a name and a sentence → six worlds → one worked out and changed →
 * a saved brand Setup can read → the files.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import JSZip from 'jszip';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { bootServices } from '@/core/boot';
import { container } from '@/core/container/ServiceContainer';
import { SERVICE_KEYS, type IAssetsService } from '@/core/types/services';
import { brandToMockBrand } from '@/features/setup/data/brandToMockBrand';
import { useBrandStore } from '@/shared/store/brandStore';
import { buildWorldZip } from '../export/worldZip';
import { useDirector } from '../model/directorStore';
import { DirectorScreen } from '../ui/DirectorScreen';

const Where = () => <output data-testid="where">{useLocation().search}</output>;
const flow = (at = '/onboard-brand/invent') =>
  render(
    <MemoryRouter initialEntries={[at]}>
      <Where />
      <Routes>
        <Route path="/onboard-brand/invent" element={<DirectorScreen />} />
        <Route path="/b/:slug/setup" element={<div>setup page</div>} />
      </Routes>
    </MemoryRouter>,
  );
const button = (name: RegExp | string) => screen.getByRole('button', { name });

beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  useDirector.getState().reset();
  bootServices();
  await useBrandStore.getState().loadAll();
});
afterEach(cleanup);

describe('Invent my brand', () => {
  it('turns a name and a sentence into a saved brand', async () => {
    flow();
    expect((button(/think of ideas/i) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Moonwell' } });
    fireEvent.change(screen.getByLabelText(/how should it feel/i), { target: { value: 'A pharmacy that stays open all night. Calm, trustworthy, close to home.' } });
    // It says back what it heard, with the words that proved it.
    await screen.findByText('Pharmacy');
    await screen.findByText('“calm”');
    fireEvent.click(button(/think of ideas/i));

    await screen.findByRole('button', { name: /think of six more/i }, { timeout: 30000 });
    const cards = screen.getAllByRole('button', { name: /^Open / });
    expect(cards).toHaveLength(6);
    expect(new Set(useDirector.getState().worlds.map((w) => w.mark.d)).size).toBe(6);
    fireEvent.click(cards[0]);

    // Worked out: one part changes, the rest stays, and it can be taken back.
    await screen.findByText('One idea, everywhere');
    const chosen = () => useDirector.getState().worlds.find((w) => w.id === useDirector.getState().chosenId)!;
    const before = chosen();
    fireEvent.click(button('Colours'));
    await waitFor(() => expect(chosen().palette).not.toEqual(before.palette), { timeout: 8000 });
    expect(chosen().mark.d).toBe(before.mark.d);
    await waitFor(() => expect((button('Undo') as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(button('Undo'));
    expect(chosen().palette).toEqual(before.palette);

    fireEvent.click(button(/build this brand/i));
    await screen.findByRole('button', { name: /open moonwell/i }, { timeout: 60000 });
    const { committed } = useDirector.getState();
    const world = chosen();

    // What Setup will show is what was on the wall.
    const brand = useBrandStore.getState().list.find((b) => b.id === committed!.brandId)!;
    const setup = brandToMockBrand(brand);
    const hexes = [...setup.colors.core, ...setup.colors.accent].map((c) => c.hex.toLowerCase());
    for (const k of ['brand', 'second', 'accent', 'paper', 'ink'] as const) expect(hexes, k).toContain(world.palette[k].toLowerCase());
    expect(setup.strategy.slogan).toBe(world.voice.tagline);
    expect(setup.strategy.industry).toBe('health-wellness');
    expect(brand.typography?.primary?.family).toBe(world.type.display.family);
    expect(setup.logos.filter((l) => l.role).map((l) => l.role).sort()).toEqual(expect.arrayContaining(['iconmark', 'primary', 'stacked', 'wordmark']));
    const assets = await container.get<IAssetsService>(SERVICE_KEYS.ASSETS).listForBrand(brand.id);
    expect(assets.filter((a) => a.category === 'application').length).toBeGreaterThan(4);

    fireEvent.click(button(/open moonwell/i));
    await screen.findByText('setup page');
    expect(useDirector.getState().worlds).toHaveLength(0);
  }, 120000);

  it('opens the furthest step the draft can show', async () => {
    flow('/onboard-brand/invent?step=world');
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe(''));
    expect(screen.getByLabelText('Name')).toBeTruthy();
  });

  it('packs files that open on their own', async () => {
    const { readBrief } = await import('../brain/read');
    const { imagineWorlds } = await import('../brain/think');
    const [world] = await imagineWorlds({ brief: readBrief({ name: 'خبز الدار', about: 'مخبز في القاهرة بيعمل عيش بلدي كل يوم. دافي وبسيط', push: 1 }), count: 1 });
    const { blob, skipped } = await buildWorldZip(world);
    expect(skipped).toEqual([]);
    const files = Object.values((await JSZip.loadAsync(blob)).files).filter((f) => !f.dir);
    const svgs = files.filter((f) => f.name.endsWith('.svg'));
    expect(svgs.length).toBeGreaterThan(20);
    for (const f of svgs) {
      const text = await f.async('string');
      expect(/<text|href="http|NaN|undefined/.test(text), f.name).toBe(false);
    }
    const pdf = files.find((f) => f.name.endsWith('.pdf'))!;
    expect((await pdf.async('string')).slice(0, 5)).toBe('%PDF-');
  }, 120000);
});
