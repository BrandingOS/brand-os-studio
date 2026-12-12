/**
 * A world, written to a real brand.
 *
 * Through `commitBrand`, the same seam Start From Logo uses, so there is no
 * second write path and Setup, Brand Kit and the Guideline builder read this
 * brand exactly as they read any other. What is added here is only what that
 * flow does not have: the logo's other cuts, the tagline, and the applications
 * as pictures in a Library folder.
 *
 * Nothing added here may fail the brand. It is named in `notSaved` instead.
 */
import { container } from '@/core/container/ServiceContainer';
import { SERVICE_KEYS, type IAssetsService } from '@/core/types/services';
import type { CoreFieldPath } from '@/domain/brand/coreFieldPaths';
import { logoSystemPatch, storeMaterial } from '@/features/onboarding/understanding/material';
import { commitBrand, type CommitDeps, type CommitResult } from '@/features/onboarding-logo/persist/commitBrand';
import type { BrandContext, BrandSystem, LogoSource } from '@/features/onboarding-logo/model/types';
import type { LogoRole } from '@/shared/types/brandAssets';
import type { OnboardingAsset } from '@/shared/upload/intakeTypes';
import { schoolById } from '../brain/schools';
import { facesOf } from '../brain/type';
import { contrast } from '../core/color';
import { hasArabic, loadFaces } from '../core/typeset';
import type { DeviceKind, World } from '../core/types';
import { logoSvg, type LogoCut } from '../export/logoFiles';
import { sceneJpeg } from '../export/raster';
import { drawScene, sceneMeta } from '../scenes';

export const BUILD_PLAN = ['Creating the brand', 'Saving the logo system', 'Writing colours, type and voice', 'Finishing up', 'Saving the applications'];

const STYLE: Record<string, string[]> = {
  'dark-precision': ['technical', 'modern', 'minimal'], 'soft-editorial': ['editorial', 'elegant'], 'chunky-pop': ['playful', 'bold'],
  'poster-modernist': ['geometric', 'bold', 'modern'], 'institutional-neon': ['bold', 'modern'], 'heritage-crest': ['classic', 'luxury', 'elegant'],
  'illustrated-world': ['organic', 'playful'], 'dream-gradient': ['futuristic', 'modern'], 'earth-collage': ['organic', 'artisanal', 'elegant'],
  'structural-mono': ['minimal', 'geometric', 'brutalist'], apothecary: ['artisanal', 'classic'], 'stripe-heritage': ['geometric', 'classic'], 'kinetic-civic': ['geometric', 'modern'],
};
const PATTERN: Partial<Record<DeviceKind, BrandSystem['pattern']>> = {
  ripple: 'rings', orbit: 'rings', portal: 'rings', stripes: 'diagonal', facet: 'diagonal', rays: 'diagonal', mosaic: 'grid', lines: 'grid', bars: 'grid', halftone: 'dots', terrain: 'waves', gradient: 'waves', scatter: 'confetti', stickers: 'confetti',
};

/** A world in the shape the shared commit takes. Pure. */
export function worldToCommit(world: World): { logo: LogoSource; context: BrandContext; system: BrandSystem; values: Partial<Record<CoreFieldPath, unknown>> } {
  const { brief, palette: p, type, voice, mark } = world;
  const school = schoolById(world.school);
  const ink = contrast(p.brand, p.paper) >= 3 ? 'primary' : 'dark';
  const svg = logoSvg(world, 'horizontal', ink === 'primary' ? p.brand : p.ink);
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.svg)}`;
  const named = (hex: string, name: string, usage: string) => ({ hex, name, usage });
  return {
    logo: { name: brief.name, originalUrl: url, inkUrl: url, svgText: svg.svg, width: Math.round(svg.w), height: Math.round(svg.h) },
    context: {
      name: brief.name, about: brief.about, sources: {}, oneLiner: brief.about, industry: brief.industry, audience: brief.audience, positioning: brief.positioning,
      personality: brief.personality, loveHues: [], avoidHues: [],
    },
    system: {
      directionId: world.id, archetypeId: world.school, directionName: world.idea.title,
      palette: { primary: p.brand, secondary: p.second, accent: p.accent, light: p.paper, dark: p.ink }, paletteAlternates: [],
      type: { heading: type.display.family, body: type.text.family, headingWeight: type.display.weight },
      corner: mark.round < 0.06 ? 'sharp' : mark.round < 0.18 ? 'soft' : mark.round < 0.36 ? 'rounded' : 'pill',
      motif: mark.family === 'blob' ? 'blob' : mark.family === 'loop' ? 'line' : mark.angle ? 'diagonal' : mark.round > 0.3 ? 'circle' : mark.round > 0.12 ? 'arc' : 'block',
      pattern: PATTERN[world.device.kind] ?? 'mark',
      voice: { tone: voice.tone, principles: voice.principles, doList: voice.doList, dontList: voice.dontList, samples: voice.headlines },
      logo: { ink, clearSpace: 0.25, minWidthPx: 96, lockup: false },
      descriptors: STYLE[world.school] ?? ['modern'],
      contrast: school.feel.energy > 0.3 || school.feel.order > 0.6 ? 'high' : school.feel.energy < -0.3 ? 'low' : 'medium',
      density: school.feel.rank > 0.4 ? 'airy' : school.feel.energy > 0.6 ? 'tight' : 'balanced',
      approved: ['color', 'type', 'shape', 'pattern', 'logo', 'voice'],
    },
    values: {
      'colors.primary': named(p.brand, p.names.brand, `Leads. About ${p.ratio.brand}% of any layout.`),
      'colors.secondary': named(p.second, p.names.second, `Supports. About ${p.ratio.second}% of any layout.`),
      'colors.accent': named(p.accent, p.names.accent, `A small, deliberate note. About ${p.ratio.accent}% of any layout.`),
      'colors.neutrals': [named(p.paper, p.names.paper, 'The light ground'), named(p.ink, p.names.ink, 'Text, and the dark ground')],
    },
  };
}

const EXTRA: Array<{ cut: LogoCut; role: LogoRole; slot: string; white?: boolean }> = [
  { cut: 'symbol', role: 'iconmark', slot: 'mark' },
  { cut: 'wordmark', role: 'wordmark', slot: 'wordmark' },
  { cut: 'stacked', role: 'stacked', slot: 'vertical' },
];
/** Enough to show the brand at work; a Library is not the place for all sixteen. */
const KEEP_SCENES = 8;

export async function saveWorld(world: World, deps: CommitDeps): Promise<CommitResult> {
  await loadFaces(facesOf(world.type), hasArabic(world.brief.name));
  const input = worldToCommit(world);
  const result = await commitBrand({ ...input, tagline: world.voice.tagline }, deps);
  const { brand, notSaved } = result;
  const live = () => deps.live(brand.id) ?? brand;

  deps.onStep?.(BUILD_PLAN[4]);
  const assets = container.get<IAssetsService>(SERVICE_KEYS.ASSETS);
  try {
    const colour = input.system.logo.ink === 'primary' ? world.palette.brand : world.palette.ink;
    const placements: Array<{ role: LogoRole; assetId: string }> = [];
    for (const x of EXTRA) {
      const file = new File([logoSvg(world, x.cut, colour).svg], `${world.brief.name}-${x.cut}.svg`, { type: 'image/svg+xml' });
      const stored = await storeMaterial(assets, live(), {
        id: `director-${x.cut}`, name: file.name, sub: '', kind: 'image', previewUrl: null, uploadStatus: 'done', uploadProgress: 100, isLogo: true, logoSlot: x.slot, slotConfirmed: true, _file: file,
      } as OnboardingAsset);
      if (stored) placements.push({ role: x.role, assetId: stored.assetId });
      else notSaved.push(`the ${x.cut} logo`);
    }
    if (placements.length) await deps.update(brand.id, logoSystemPatch(live(), placements));
  } catch {
    notSaved.push('the other logo versions');
  }

  try {
    const folder = await assets.createFolder({ brandId: brand.id, name: 'Applications' });
    const pick = sceneMeta(world).filter((m) => m.group !== 'system').slice(0, KEEP_SCENES);
    let missed = 0;
    for (const m of pick) {
      try {
        const { url, size } = await sceneJpeg(drawScene(world, m.id).svg, 1400);
        await assets.create({
          brandId: brand.id, name: `${world.brief.name} — ${m.title}`, type: 'image', category: 'application', source: 'upload', url, size, tags: ['application'], origin: 'generated', folderId: folder.id,
        });
      } catch {
        missed++;
      }
    }
    if (missed) notSaved.push(`${missed} application ${missed === 1 ? 'picture' : 'pictures'}`);
  } catch {
    notSaved.push('the application pictures');
  }
  return { brand: live(), notSaved };
}
