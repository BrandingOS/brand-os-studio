/**
 * Which icons a brand is given.
 *
 * Two things are pinned here, both of them ways the answer was "fifty icons
 * that have nothing to do with this brand": matching on single letters, and
 * reading the brand's words from a place nothing writes to any more.
 */
import { describe, expect, it } from 'vitest';
import type { Brand } from '@/shared/types/brand';
import { brandIconWords, suggestIconsForBrand, suggestIconsForBrandRecord } from './suggestIcons';

const parts = (name: string) => name.replace(/^fi-rr-/, '').split('-');
const hasPart = (names: string[], part: string) => names.some((n) => parts(n).includes(part));

const STARTER = suggestIconsForBrand('', 50);

/** A brand as onboarding leaves it: its words live in the canonical blob. */
function onboarded(over: Record<string, unknown> = {}): Brand {
  return {
    id: 'b1',
    slug: 'north-roast',
    name: 'North',
    primaryColor: '#111111',
    assets: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    businessInfo: { industry: 'food-beverage', description: 'Specialty coffee beans, roasted weekly' },
    identity: {
      colors: { primary: { hex: '#111111' } },
      logos: {},
      typography: {},
      voice: { tone: 'warm', personality: [], doList: [], dontList: [], examples: [] },
      strategy: {
        summary: 'A small roastery for people who care where their cup comes from.',
        mission: 'Make a better morning',
        values: [],
        personality: [],
        aboutSections: [],
      },
    },
    ...over,
  } as unknown as Brand;
}

describe('suggestIconsForBrand', () => {
  it('always returns the number asked for, with no icon twice', () => {
    for (const text of ['', 'coffee', 'a studio for independent makers', 'zzzz qqqq']) {
      const icons = suggestIconsForBrand(text, 50);
      expect(icons).toHaveLength(50);
      expect(new Set(icons).size).toBe(50);
    }
    expect(suggestIconsForBrand('coffee', 12)).toHaveLength(12);
  });

  it('finds the icons a word names, ahead of the starter pack', () => {
    const icons = suggestIconsForBrand('coffee', 50);
    expect(icons[0]).toBe('fi-rr-coffee');
    expect(icons).toContain('fi-rr-mug'); // by synonym
  });

  it('does not answer a brand name with letter tiles', () => {
    // "meridian" contains a, d, e, i, m, n, r — and the catalogue has a
    // `braille-`, a `circle-` and a `square-` for every letter.
    const icons = suggestIconsForBrand('Meridian warm', 50);
    expect(icons.filter((n) => /^fi-rr-(braille|circle|square)-[a-z]$/.test(n))).toEqual([]);
    expect(icons.filter((n) => parts(n).some((p) => p.length === 1))).toEqual([]);
    // Nothing in those two words names an icon, so this is the starter pack.
    expect(icons).toEqual(STARTER);
  });

  it('does not match a short icon word inside a longer brand word', () => {
    const icons = suggestIconsForBrand('making offering working', 50);
    expect(hasPart(icons, 'king')).toBe(false);
    expect(hasPart(icons, 'ring')).toBe(false);
  });

  it('still finds the icon for a plural or a derived word', () => {
    expect(suggestIconsForBrand('restaurants', 50)).toContain('fi-rr-restaurant');
    expect(hasPart(suggestIconsForBrand('guitars', 50), 'guitar')).toBe(true);
  });

  it('falls back to the starter pack for words in a script the catalogue has no names in', () => {
    expect(suggestIconsForBrand('محمصة قهوة مختصة', 50)).toEqual(STARTER);
  });
});

describe('suggestIconsForBrandRecord', () => {
  it('reads what a brand made in onboarding wrote about itself', () => {
    const icons = suggestIconsForBrandRecord(onboarded());
    expect(icons).toHaveLength(50);
    expect(icons).toContain('fi-rr-coffee');
    expect(hasPart(icons, 'mug')).toBe(true);
    expect(icons).not.toEqual(STARTER);
  });

  it('reads each place the brand keeps its words', () => {
    const words = brandIconWords(
      onboarded({
        businessInfo: { industry: 'education', description: 'Evening classes', tagline: 'Learn by doing' },
        identity: {
          colors: { primary: { hex: '#111111' } },
          logos: {},
          typography: {},
          voice: { tone: 'warm', personality: [], doList: [], dontList: [], examples: [] },
          strategy: {
            summary: 'A school for adults',
            mission: 'Teach a trade',
            positioning: 'The practical alternative',
            targetAudience: 'Career changers',
            values: ['craft'],
            personality: [],
            aboutSections: [{ id: 'a1', title: 'Our workshop', content: 'Built around a kiln' }],
          },
        },
      }),
    );
    for (const said of [
      'North',
      'education',
      'Evening classes',
      'Learn by doing',
      'A school for adults',
      'Teach a trade',
      'The practical alternative',
      'Career changers',
      'craft',
      'Our workshop Built around a kiln',
    ]) {
      expect(words).toContain(said);
    }
  });

  it('gives the same brand different icons once it has said what it does', () => {
    // A name that names no icon, so the only signal is what the brand wrote.
    const silent = onboarded({ name: 'Qorva', businessInfo: {}, identity: undefined });
    expect(suggestIconsForBrandRecord(silent)).toEqual(STARTER);
    const spoken = suggestIconsForBrandRecord(onboarded({ name: 'Qorva' }));
    expect(spoken).not.toEqual(STARTER);
    expect(spoken).toContain('fi-rr-coffee');
  });

  it('still reads a brand that only has the legacy fields', () => {
    const legacy = {
      name: 'Tempo',
      audience: 'Beginners',
      tone: 'friendly',
      guidelines: {
        strategy: { mission: 'Teach everyone to play guitar' },
        aboutSections: [{ title: 'Lessons', content: 'Weekly music classes' }],
      },
    };
    const icons = suggestIconsForBrandRecord(legacy);
    expect(icons).toContain('fi-rr-guitar');
    expect(hasPart(icons, 'music')).toBe(true);
  });

  it('does not throw for a record that is barely a brand', () => {
    expect(suggestIconsForBrandRecord({ name: 'X' })).toHaveLength(50);
    expect(suggestIconsForBrandRecord({})).toEqual(STARTER);
  });

  it('is the same list every time for the same brand', () => {
    expect(suggestIconsForBrandRecord(onboarded())).toEqual(suggestIconsForBrandRecord(onboarded()));
  });
});
