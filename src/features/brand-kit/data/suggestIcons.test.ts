/**
 * What a brand is offered, and what it is never offered.
 *
 * The catalogue is 3,557 entries and most of it is not brand material: the
 * braille alphabet, `circle-a` … `circle-z`, `square-0` … `square-9`,
 * age-restriction badges, emoji faces, several hundred arrows — and, less
 * obviously, Waste Pollution, Anatomical Heart, Blender Phone and Turkey. A
 * suggester that RANKS over all of it will offer them, because those names are
 * spelled out of ordinary English words. The fix was to stop ranking over the
 * catalogue at all and rank inside a curated pack instead.
 */
import { describe, expect, it } from 'vitest';
import type { Brand } from '@/shared/types/brand';
import {
  brandIconSet,
  brandIconWords,
  isBrandIconCandidate,
  resolveIconPack,
  searchableIconNames,
  suggestIconsForBrand,
  suggestIconsForBrandRecord,
} from './suggestIcons';
import { ICON_PACKS, iconPack } from './iconPacks';
import { FLATICON_RR_NAMES } from './flaticonNames';
import { SEED_BRANDS } from '@/data/brands';
import { suggestedIconsFor } from '@/features/setup/data/brandToMockBrand';

const CATALOGUE = new Set<string>(FLATICON_RR_NAMES);

describe('what may be offered at all', () => {
  it('refuses the encoding alphabets and the glyph grids', () => {
    for (const name of ['fi-rr-braille-a', 'fi-rr-circle-a', 'fi-rr-square-7', 'fi-rr-dice-d20']) {
      expect(isBrandIconCandidate(name)).toBe(false);
    }
  });

  it('refuses interface chrome and emoji faces', () => {
    for (const name of [
      'fi-rr-arrow-alt-circle-down',
      'fi-rr-caret-right',
      'fi-rr-sort-alpha-down',
      'fi-rr-border-inner',
      'fi-rr-angle-double-left',
      'fi-rr-face-confused',
      'fi-rr-grin-tongue',
      'fi-rr-percent-50',
      'fi-rr-age-restriction-eighteen',
    ]) {
      expect(isBrandIconCandidate(name)).toBe(false);
    }
  });

  it('and keeps the symbols a brand is actually made of', () => {
    for (const name of [
      'fi-rr-star',
      'fi-rr-heart',
      'fi-rr-rocket',
      'fi-rr-camera',
      'fi-rr-shield-check',
      'fi-rr-coffee',
    ]) {
      expect(isBrandIconCandidate(name)).toBe(true);
    }
  });

  it('the editor searches a filtered catalogue, not the raw one', () => {
    const names = searchableIconNames();
    expect(names.length).toBeGreaterThan(2000);
    expect(names.length).toBeLessThan(FLATICON_RR_NAMES.length);
    expect(names.some((n) => n.startsWith('fi-rr-braille'))).toBe(false);
  });
});

describe('which pack, and on what evidence', () => {
  it('a recorded industry beats the brand’s prose', () => {
    const { pack, reason } = resolveIconPack('a coffee shop for early risers', {
      industry: 'finance',
    });
    expect(pack.id).toBe('finance');
    expect(reason).toBe('industry');
  });

  it('the user’s own pick beats the recorded industry', () => {
    const { pack, reason } = resolveIconPack('', { industry: 'finance', pack: 'creative' });
    expect(pack.id).toBe('creative');
    expect(reason).toBe('chosen');
  });

  it('falls to the brand’s words when no industry is recorded', () => {
    const { pack, reason } = resolveIconPack('a bakery and coffee house serving pastry');
    expect(pack.id).toBe('food');
    expect(reason).toBe('text');
  });

  it('and to the general pack rather than to a guess', () => {
    const { pack, reason } = resolveIconPack('Zzyq Vrrk');
    expect(pack.id).toBe('general');
    expect(reason).toBe('default');
  });
});

describe('what a brand is offered', () => {
  it('never offers a name it refuses', () => {
    for (const text of ['Kaafex', 'A coffee shop for early risers', 'Vector — a studio', '']) {
      for (const name of suggestIconsForBrand(text, 50)) {
        expect(isBrandIconCandidate(name)).toBe(true);
      }
    }
  });

  it('offers only icons that exist', () => {
    for (const name of suggestIconsForBrand('a bakery and coffee house', 50)) {
      expect(CATALOGUE.has(name)).toBe(true);
    }
  });

  it('never offers anything outside the pack it chose', () => {
    // This is the whole of D41. A fintech is offered finance symbols and
    // nothing else — no Waste, no Building NGO, no Broken Chain.
    const picks = suggestIconsForBrand('payments, invoices and treasury', 50, {
      industry: 'finance',
    });
    const allowed = new Set(iconPack('finance').icons.map((n) => `fi-rr-${n}`));
    for (const name of picks) expect(allowed.has(name), name).toBe(true);
  });

  it('a card game is offered a card game’s symbols', () => {
    const picks = suggestIconsForBrand('a card game studio', 50, { industry: 'entertainment' });
    const allowed = new Set(iconPack('creative').icons.map((n) => `fi-rr-${n}`));
    for (const name of picks) expect(allowed.has(name), name).toBe(true);
    expect(picks).toContain('fi-rr-dice');
  });

  it('is a designed set, not a round number — 24 to 32, never 50', () => {
    const picks = suggestIconsForBrand('a coffee shop', 50);
    expect(picks.length).toBeGreaterThanOrEqual(24);
    expect(picks.length).toBeLessThanOrEqual(32);
  });

  it('max trims and never pads', () => {
    expect(suggestIconsForBrand('a coffee shop', 12)).toHaveLength(12);
    expect(suggestIconsForBrand('a coffee shop', 0)).toHaveLength(0);
  });

  it('does not let a single letter in a name match a brand token', () => {
    expect(suggestIconsForBrand('Kaafex', 50).some((n) => n.includes('braille'))).toBe(false);
  });

  it('the brand’s own words decide the ORDER inside its pack', () => {
    const picks = suggestIconsForBrand('a coffee shop and bakery', 50, { industry: 'food-beverage' });
    expect(picks.indexOf('fi-rr-coffee')).toBeLessThan(5);
  });

  it('is deterministic — the same brand gets the same set twice', () => {
    const a = suggestIconsForBrand('a design studio for tech startups', 50);
    const b = suggestIconsForBrand('a design studio for tech startups', 50);
    expect(a).toEqual(b);
  });

  it('applies one weight to the whole set', () => {
    const picks = suggestIconsForBrand('a coffee shop', 8, { weight: 'br' });
    for (const name of picks) expect(name.startsWith('fi-br-')).toBe(true);
  });

  it('gives a card game the play half of its pack near the top', () => {
    // The pack is shared with studios and agencies on purpose; the ORDER is
    // what separates a card game from a film company. `card` and `play` are
    // the brand's own words, so the symbols spelled from them come first.
    const picks = suggestIconsForBrand(
      'The Ultimate Social Card Game — premium physical games engineered for playful social moments',
      50,
    );
    expect(picks.indexOf('fi-rr-playing-cards')).toBeGreaterThanOrEqual(0);
    expect(picks.indexOf('fi-rr-playing-cards')).toBeLessThan(4);
  });

  it('no pack ever contributes the audit’s off-brand glyphs', () => {
    const offered = new Set(ICON_PACKS.flatMap((p) => [...p.icons].map((n) => `fi-rr-${n}`)));
    for (const bad of [
      'fi-rr-waste', 'fi-rr-waste-pollution', 'fi-rr-turkey',
      'fi-rr-anatomical-heart', 'fi-rr-blender-phone', 'fi-rr-cvv-card',
    ]) {
      expect(offered.has(bad), bad).toBe(false);
    }
  });
});

/**
 * The two brands the audit was run against, end to end through the real
 * production path (`suggestedIconsFor` reads the recorded industry AND the
 * stored weight). D41 named ten specific glyphs these two brands were offered;
 * the point of a pack is that none of them can be reached any more.
 */
describe('the seed brands, through the path the product uses', () => {
  const bySlug = (slug: string) => {
    const brand = SEED_BRANDS.find((b) => b.slug === slug);
    if (!brand) throw new Error(`no seed brand ${slug}`);
    return brand;
  };

  it('Raqm — a financial performance company — is offered finance symbols', () => {
    const brand = bySlug('raqm');
    const picks = suggestedIconsFor(brand);
    const allowed = new Set(iconPack('finance').icons.map((n) => `fi-rr-${n}`));
    for (const name of picks) expect(allowed.has(name), name).toBe(true);
    // The exact glyphs the audit found on this brand's drilldown.
    for (const bad of [
      'fi-rr-waste', 'fi-rr-waste-pollution', 'fi-rr-building-ngo',
      'fi-rr-broken-chain', 'fi-rr-assistive-listening-systems',
    ]) {
      expect(picks).not.toContain(bad);
    }
    // And the artwork it is missing without: money, measurement, trust.
    for (const good of ['fi-rr-chart-line-up', 'fi-rr-coins', 'fi-rr-receipt']) {
      expect(picks, good).toContain(good);
    }
  });

  it('SKAM — a physical card game company — is offered play symbols', () => {
    const brand = bySlug('skam');
    const picks = suggestedIconsFor(brand);
    const allowed = new Set(iconPack('creative').icons.map((n) => `fi-rr-${n}`));
    for (const name of picks) expect(allowed.has(name), name).toBe(true);
    for (const bad of [
      'fi-rr-turkey', 'fi-rr-anatomical-heart', 'fi-rr-blender-phone',
      'fi-rr-government-user', 'fi-rr-cvv-card',
    ]) {
      expect(picks).not.toContain(bad);
    }
    for (const good of ['fi-rr-playing-cards', 'fi-rr-dice', 'fi-rr-confetti']) {
      expect(picks, good).toContain(good);
    }
  });

  it('is a set someone would ship — 24 to 32, on every seed brand', () => {
    for (const brand of SEED_BRANDS) {
      const picks = suggestedIconsFor(brand);
      expect(picks.length, brand.name).toBeGreaterThanOrEqual(24);
      expect(picks.length, brand.name).toBeLessThanOrEqual(32);
      expect(new Set(picks).size, brand.name).toBe(picks.length);
    }
  });
});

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
    businessInfo: { description: 'Specialty coffee beans, roasted weekly at our bakery' },
    identity: {
      colors: { primary: { hex: '#111111' } },
      logos: {},
      typography: {},
      voice: { tone: 'warm', personality: [], doList: [], dontList: [], examples: [] },
      strategy: {
        summary: 'A small coffee roastery for people who care where their cup comes from.',
        mission: 'Make a better morning',
        values: [],
        personality: [],
        aboutSections: [],
      },
    },
    ...over,
  } as unknown as Brand;
}

/**
 * Setup's marquee and the brand export read the SAME set. These pin that the
 * set is read from where a brand made in onboarding actually keeps its words
 * (the canonical blob — nothing writes `guidelines.strategy` any more), and
 * that a set the user kept outranks any suggestion.
 */
describe('a brand record’s icon set', () => {
  it('reads what a brand made in onboarding wrote about itself', () => {
    const { pack } = resolveIconPack(brandIconWords(onboarded()));
    expect(pack.id).toBe('food');
    expect(suggestIconsForBrandRecord(onboarded())).toContain('fi-rr-coffee');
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
      'North', 'education', 'Evening classes', 'Learn by doing', 'A school for adults',
      'Teach a trade', 'The practical alternative', 'Career changers', 'craft',
      'Our workshop Built around a kiln',
    ]) {
      expect(words).toContain(said);
    }
  });

  it('takes its pack from the industry recorded on the canonical brand', () => {
    const icons = suggestIconsForBrandRecord(onboarded({ businessInfo: { industry: 'finance' } }));
    const allowed = new Set(iconPack('finance').icons.map((n) => `fi-rr-${n}`));
    for (const name of icons) expect(allowed.has(name), name).toBe(true);
  });

  it('still reads a brand that only has the legacy fields', () => {
    const legacy = {
      name: 'Tempo',
      guidelines: { strategy: { mission: 'Fresh pastry and coffee every morning' } },
    };
    expect(suggestIconsForBrandRecord(legacy)).toContain('fi-rr-coffee');
  });

  it('does not throw for a record that is barely a brand', () => {
    expect(suggestIconsForBrandRecord({ name: 'X' }).length).toBeGreaterThan(0);
    expect(suggestIconsForBrandRecord({}).length).toBeGreaterThan(0);
  });

  it('a set the brand owns outranks the suggestion, exactly as stored', () => {
    const owned = ['fi-br-star', 'fi-br-heart'];
    expect(brandIconSet({ ...onboarded(), guidelines: { iconography: { set: owned } } } as never)).toEqual(owned);
    expect(brandIconSet(onboarded())).toEqual(suggestIconsForBrandRecord(onboarded()));
  });

  it('Setup and the export agree on every seed brand', () => {
    for (const brand of SEED_BRANDS) {
      expect(brandIconSet(brand), brand.name).toEqual(
        brand.guidelines?.iconography?.set?.length ? brand.guidelines.iconography.set : suggestedIconsFor(brand),
      );
    }
  });
});
