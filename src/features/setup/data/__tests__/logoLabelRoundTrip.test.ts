import { describe, expect, it } from 'vitest';
import { brandToMockBrand } from '../brandToMockBrand';
import { mockBrandToPatch } from '../mockBrandToPatch';
import type { Brand } from '@/shared/types/brand';

const base = (): Brand =>
  ({
    id: 'b1',
    slug: 'raqm',
    name: 'Raqm',
    primaryColor: '#7231FF',
    fonts: { primary: 'Fraunces', secondary: 'Inter' },
    assets: [],
    createdAt: new Date('2026-08-16T00:00:00Z'),
    updatedAt: new Date('2026-08-16T00:00:00Z'),
    logoSystem: { primary: { assetId: 'a1' }, wordmark: { assetId: 'a2' } },
    brandAssets: [
      { id: 'a1', kind: 'logo', name: 'primary', formats: { svg: { url: 'data:image/svg+xml,A', size: 1 } }, metadata: {} },
      { id: 'a2', kind: 'logo', name: 'wordmark', formats: { svg: { url: 'data:image/svg+xml,B', size: 1 } }, metadata: {} },
    ],
    identity: { colors: { primary: { hex: '#7231FF' } }, logos: {}, typography: { primary: { family: 'Fraunces' } } },
  }) as unknown as Brand;

describe('a variant name the user gave survives the round trip', () => {
  it('writes the name to the logo ref and reads it back as the tile label', () => {
    const brand = base();
    const mock = brandToMockBrand(brand);
    const wordmark = mock.logos.find((l) => l.role === 'wordmark')!;
    expect(wordmark.label).toBe('Wordmark');

    const renamed = { ...mock, logos: mock.logos.map((l) => (l.id === wordmark.id ? { ...l, label: 'RAQM-LOGO-AR' } : l)) };
    const patch = mockBrandToPatch(renamed, brand);
    expect(patch.logoSystem?.wordmark?.description).toBe('RAQM-LOGO-AR');
    // The default label is NOT written as a name.
    expect(patch.logoSystem?.primary?.description).toBeUndefined();

    const back = brandToMockBrand({ ...brand, ...patch } as Brand);
    expect(back.logos.find((l) => l.role === 'wordmark')!.label).toBe('RAQM-LOGO-AR');
    expect(back.logos.find((l) => l.role === 'primary')!.label).toBe('Primary');
  });

  it('saves a rename on a brand whose logo files have not changed', () => {
    // The first test starts from a brand with no legacy logo urls, so its save
    // moves files as well. A brand Setup has saved before has them settled —
    // then a rename moves NO file, and it used to be dropped as "no change".
    const first = base();
    const settled = { ...first, ...mockBrandToPatch(brandToMockBrand(first), first) } as Brand;
    expect(mockBrandToPatch(brandToMockBrand(settled), settled).logoSystem).toBeUndefined();

    const mock = brandToMockBrand(settled);
    const renamed = {
      ...mock,
      logos: mock.logos.map((l) => (l.role === 'wordmark' ? { ...l, label: 'EN' } : l)),
    };
    const patch = mockBrandToPatch(renamed, settled);
    expect(patch.logoSystem?.wordmark?.description).toBe('EN');

    const reloaded = { ...settled, ...patch } as Brand;
    expect(brandToMockBrand(reloaded).logos.find((l) => l.role === 'wordmark')!.label).toBe('EN');
    // …and once saved, the same board is not written again.
    expect(mockBrandToPatch(brandToMockBrand(reloaded), reloaded).logoSystem).toBeUndefined();
  });
});
