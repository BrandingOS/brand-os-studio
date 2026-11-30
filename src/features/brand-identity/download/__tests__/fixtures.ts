/**
 * A brand and a world for it to be exported from.
 *
 * The world is the point. Every dependency the bundle reaches outside itself
 * for — bytes at a url, a PNG from a canvas, a typeface from Google — is a
 * plain function here, so a test can WITHHOLD one and assert on what the bundle
 * does about it. That is the behaviour the old export did not have.
 */
import { vi } from 'vitest';
import type { Brand } from '@/shared/types/brand';
import { CORE_PLACEHOLDERS, startedState } from '@/shared/onboarding/onboardingState';
import { buildIdentityModel, type BuildIdentityInput, type IdentityModel } from '../../identityModel';
import type { BundleDeps } from '../bundleParts';
import type { RenderedArtwork } from '../renderPng';

const asset = (id: string, url: string) => ({
  id,
  kind: 'logo' as const,
  name: id,
  formats: { svg: { url, size: 1 } },
  metadata: {},
});

/** A brand that has answered everything the model can hold. */
export function richBrand(over: Partial<Brand> = {}): Brand {
  return {
    id: 'b2',
    slug: 'meridian',
    name: 'Meridian',
    primaryColor: '#FFCC00',
    secondaryColor: '#111111',
    neutrals: ['#F5F5F0', '#D9D9D2'],
    fonts: { primary: 'Fraunces', secondary: 'Inter' },
    // The v3 field — the one place uploaded font binaries live on a brand.
    typography: {
      primary: {
        family: 'Fraunces',
        weights: [400, 700],
        files: [
          {
            name: 'Fraunces-Bold.ttf',
            weight: 'Bold',
            format: 'ttf',
            dataUrl: 'data:font/ttf;base64,AAECAw==',
            size: 4,
          },
        ],
      },
      secondary: { family: 'Inter' },
    },
    tone: 'warm',
    assets: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    logoSystem: {
      primary: { assetId: 'a1' },
      iconmark: { assetId: 'a2' },
      clearSpace: '1× cap height on all sides',
      minSize: '80px digital / 25mm print',
      usage: [{ do: 'Use the primary on light grounds', dont: 'Never recolour the mark' }],
    },
    brandAssets: [asset('a1', 'https://cdn.test/primary.svg'), asset('a2', 'https://cdn.test/icon.svg')],
    businessInfo: {
      industry: 'technology',
      tagline: 'Made with intent',
      audienceSummary: 'Independent makers',
    },
    identity: {
      colors: {
        primary: { hex: '#FFCC00' },
        secondary: { hex: '#111111' },
        neutrals: [{ hex: '#F5F5F0' }, { hex: '#D9D9D2' }],
      },
      logos: {},
      typography: { primary: { family: 'Fraunces' }, secondary: { family: 'Inter' } },
      voice: {
        tone: 'warm',
        personality: [],
        doList: ['Say the useful thing first'],
        dontList: ['Never pad a sentence'],
        examples: [{ context: 'Launch', text: 'MADE WITH INTENT.' }],
      },
      visualStyle: { descriptors: ['minimal', 'modern'] },
      strategy: {
        summary: 'A studio for independent makers.',
        mission: 'Make good work reachable',
        vision: 'A world with fewer bad tools',
        positioning: 'The considered alternative',
        targetAudience: 'Independent makers',
        personality: ['warm', 'confident'],
        values: ['craftsmanship'],
        aboutSections: [],
      },
    },
    ...over,
  } as unknown as Brand;
}

/** `richBrand`, with its body typeface swapped for another family. */
export function withSecondaryFamily(family: string): Brand {
  const brand = richBrand() as unknown as {
    fonts: { secondary: string };
    typography: { secondary: { family: string } };
    identity: { typography: { secondary: { family: string } } };
  };
  brand.fonts.secondary = family;
  brand.typography.secondary = { family };
  brand.identity.typography.secondary = { family };
  return brand as unknown as Brand;
}

/** A brand that has decided nothing — a name and two stand-ins. */
export function thinBrand(): Brand {
  return {
    id: 'b1',
    slug: 'thin',
    name: 'Thin',
    primaryColor: CORE_PLACEHOLDERS['colors.primary'],
    fonts: { primary: CORE_PLACEHOLDERS['typography.primary'] },
    assets: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    onboarding: startedState(['colors.primary', 'typography.primary']),
  } as unknown as Brand;
}

export function modelOf(input: Partial<BuildIdentityInput> = {}): IdentityModel {
  return buildIdentityModel({ brand: richBrand(), ...input });
}

const bytes = (text: string, type: string) => new Blob([text], { type });

/** A PNG stand-in: every requested size, as a labelled blob. */
const everySize = async (_blob: Blob, edges: readonly number[]): Promise<RenderedArtwork> => ({
  vector: true,
  width: 200,
  height: 100,
  renditions: edges.map((edge) => ({
    edge,
    width: edge,
    height: edge / 2,
    blob: bytes(`png@${edge}`, 'image/png'),
  })),
});

export interface World extends BundleDeps {
  /** Urls that answer with nothing. Add to it to take a file away. */
  missing: Set<string>;
  /** Every `save` call, in order. */
  saved: Array<{ blob: Blob; filename: string }>;
}

/**
 * A world where everything arrives, unless the test says otherwise.
 *
 * `Inter` is "on Google Fonts"; any other family that has no uploaded files is
 * not — which is exactly the situation of a commercial typeface someone typed
 * the name of.
 */
export function world(over: Partial<BundleDeps> = {}): World {
  const missing = new Set<string>();
  const saved: World['saved'] = [];
  return {
    missing,
    saved,
    fetchBlob: vi.fn(async (url: string) => {
      if (missing.has(url)) return null;
      if (url.startsWith('data:font/')) return bytes('font-bytes', 'font/ttf');
      if (url.endsWith('.svg')) return bytes('<svg xmlns="http://www.w3.org/2000/svg"/>', 'image/svg+xml');
      if (url.endsWith('.jpg')) return bytes('jpg-bytes', 'image/jpeg');
      return bytes('png-bytes', 'image/png');
    }),
    renderPngs: vi.fn(everySize),
    renderRaster: vi.fn(async (_blob: Blob, edge: number, format: 'png' | 'jpg') =>
      bytes(`${format}@${edge}`, format === 'png' ? 'image/png' : 'image/jpeg'),
    ),
    // Draws whatever it is asked for — the real renderer needs a font and a canvas.
    renderIcons: vi.fn(async (names: readonly string[]) => ({
      icons: names.map((n) => ({
        name: n.replace(/^fi-[a-z]{2}-/, ''),
        svg: `<svg xmlns="http://www.w3.org/2000/svg" data-icon="${n}"/>`,
        png: bytes(`png:${n}`, 'image/png'),
        jpg: bytes(`jpg:${n}`, 'image/jpeg'),
      })),
      sheet: '<svg xmlns="http://www.w3.org/2000/svg" data-sheet=""/>',
    })),
    listIcons: vi.fn(async () => ['fi-rr-star', 'fi-rr-rocket', 'fi-rr-chart-line-up']),
    fetchFontPackage: vi.fn(async (family: string) =>
      family === 'Inter'
        ? {
            ttfFiles: [{ name: 'Inter-Regular.ttf', blob: bytes('ttf', 'font/ttf') }],
            woff2Files: [{ name: 'Inter-Regular-latin.woff2', blob: bytes('woff2', 'font/woff2') }],
            fontsCss: "@font-face { font-family: 'Inter'; src: url('ttf/Inter-Regular.ttf'); }",
            googleCssFallback: null,
          }
        : null,
    ),
    save: vi.fn((blob: Blob, filename: string) => {
      saved.push({ blob, filename });
    }),
    ...over,
  };
}

export const image = (id: string, name: string, url = `https://cdn.test/${id}`) => ({ id, name, url });
