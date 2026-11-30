/**
 * "Export brand" — the complete identity, from anywhere that has a brand.
 *
 * The bundle used to be reachable from one button at the very bottom of the
 * Brand Identity page. Setup, where a brand is actually built, had an "Export
 * brand" button with no `onClick` at all. This is the one entry point both can
 * share, so there is still exactly one export: the page that shows the identity
 * and the page that edits it hand over the same zip.
 *
 * It rebuilds the model at the moment of the click instead of taking one as an
 * argument. The caller's render may be a save behind the store, and the Library
 * (photography, assets) is not something an editing surface has loaded — both
 * are read fresh here, so the export is of the brand as it IS, not as some
 * component last saw it.
 */
import { useRef } from 'react';
import { useService } from '@/core';
import { SERVICE_KEYS, type IAssetsService } from '@/core/types/services';
import { useBrandStore } from '@/shared/store/brandStore';
import type { Brand } from '@/shared/types/brand';
import { loadIdentityMaterial } from '../identityMaterial';
import { buildIdentityModel } from '../identityModel';
import { downloadCompleteIdentity, type BundleOptions } from './identityBundle';
import { useBundleDownload } from './useDownload';

/** The newest copy of `brand` the store holds, or `brand` itself. */
function liveBrand(brand: Brand): Brand {
  const { current, list } = useBrandStore.getState();
  if (current?.id === brand.id) return current;
  return list.find((b) => b.id === brand.id) ?? brand;
}

export function useIdentityExport(brand: Brand | undefined, options: Omit<BundleOptions, 'onProgress'> = {}) {
  const assets = useService<IAssetsService>(SERVICE_KEYS.ASSETS);
  const brandRef = useRef(brand);
  brandRef.current = brand;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const { busy, progress, step, start } = useBundleDownload('brand identity', async (onProgress) => {
    const known = brandRef.current;
    if (!known) throw new Error('This brand is not ready to export yet.');
    const live = liveBrand(known);
    // Never rejects: an unreadable Library yields a brand without photographs,
    // which is still a brand worth exporting.
    const material = await loadIdentityMaterial(assets, live.id);
    const model = buildIdentityModel({ brand: live, ...material });
    return downloadCompleteIdentity(model, { ...optionsRef.current, onProgress });
  });

  return { busy, progress, step, start, available: Boolean(brand) };
}
