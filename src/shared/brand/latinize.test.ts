import { describe, expect, it } from 'vitest';
import { brandSlug } from './latinize';

describe('a brand address', () => {
  it('keeps Latin names as they were', () => {
    expect(brandSlug('QA Brand')).toBe('qa-brand');
    expect(brandSlug('Hale & Ward')).toBe('hale-ward');
  });
  it('spells an Arabic name instead of erasing it', () => {
    expect(brandSlug('خبز الدار')).toBe('khbz-aldar');
    expect(brandSlug('خُبْز ٣')).toBe('khbz-3');
    expect(brandSlug('نور')).not.toBe(brandSlug('بيت'));
  });
  it('drops accents, not letters', () => expect(brandSlug('Café Été')).toBe('cafe-ete'));
  it('is never empty', () => expect(brandSlug('株式会社')).toBe('brand'));
});
