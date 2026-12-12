/**
 * Application use-case: change a brand's voice tone (Batch A3).
 *
 * `tone` is the only user-editable voice field today; the canonical `Voice`
 * unifies the legacy three-way split (`tone` scalar / `guidelines.voiceAndTone` /
 * rendered `tone`). `toLegacyBrandPatch` projects `voice.tone` back to the legacy
 * `tone` scalar one-way. The rich half (do/don't/examples) has no editor, but the
 * logo-first and invented brands are BORN with it, so it has a writer.
 */
import type { BrandRepository } from '@/domain/brand/repository';
import { assertCanonicalBrand, type CanonicalBrand } from '@/domain/brand';
import type { CoreFieldPath } from '@/domain/brand/coreFieldPaths';
import { withCoreWrites, type CoreWriteOptions } from './coreWrite';

export async function changeBrandVoiceTone(
  repo: BrandRepository,
  brandId: string,
  tone: string,
  opts?: CoreWriteOptions,
): Promise<CanonicalBrand> {
  const brand = await repo.getById(brandId);
  if (!brand) throw new Error(`changeBrandVoiceTone: brand not found: ${brandId}`);

  const next: CanonicalBrand = withCoreWrites(
    {
      ...brand,
      identity: { ...brand.identity, voice: { ...brand.identity.voice, tone } },
    },
    ['voice.tone'],
    opts,
  );
  assertCanonicalBrand(next);
  return repo.save(next);
}

type RichVoice = Partial<Pick<CanonicalBrand['identity']['voice'], 'doList' | 'dontList' | 'examples'>>;

/** The guidance around the tone. Only the keys given are touched. */
export async function changeBrandVoiceGuidance(
  repo: BrandRepository,
  brandId: string,
  change: RichVoice,
  opts?: CoreWriteOptions,
): Promise<CanonicalBrand> {
  const brand = await repo.getById(brandId);
  if (!brand) throw new Error(`changeBrandVoiceGuidance: brand not found: ${brandId}`);
  const given = Object.fromEntries(Object.entries(change).filter(([, v]) => v !== undefined)) as RichVoice;
  const next = withCoreWrites(
    { ...brand, identity: { ...brand.identity, voice: { ...brand.identity.voice, ...given } } },
    Object.keys(given).map((k) => `voice.${k}` as CoreFieldPath),
    opts,
  );
  assertCanonicalBrand(next);
  return repo.save(next);
}
