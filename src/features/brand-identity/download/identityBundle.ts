/**
 * The whole identity, in one file.
 *
 * Assembled from the same per-piece builders the sections use (`bundleParts`),
 * so a logo in the bundle is byte-identical to the logo someone downloaded from
 * the Logo section. A second assembly path is how a zip ends up containing a
 * different PNG from the one the page showed.
 *
 * `brand.json` is included deliberately: a developer wiring the palette into
 * code should not have to read hexes off a picture of a swatch.
 *
 * What it hands back matters as much as what it writes. The export used to be
 * fire-and-forget — a file that failed to load was dropped, the zip was saved,
 * and nothing anywhere said it was short. Now every call resolves with a
 * REPORT (what was written, what was not, and why), and the same list is
 * printed inside the zip's README for whoever the file is forwarded to.
 */
import type { IdentityModel } from '../identityModel';
import { brandGuide, brandJson, readme, type BundleManifest } from './bundleDocs';
import {
  BundleWriter,
  addColours,
  addFonts,
  addIcons,
  addImages,
  addLogos,
  resolveDeps,
  uniqueFamilies,
  type BundleDeps,
  type BundleReport,
} from './bundleParts';
import { bundleFileName, fileSlug } from './fileNames';

export type { BundleReport };
export { bundleFileName };

export interface BundleProgress {
  /** Units of work finished, out of `total`. */
  done: number;
  total: number;
}

export interface BundleOptions extends Partial<BundleDeps> {
  onProgress?: (progress: BundleProgress) => void;
}

/**
 * Build the bundle without saving it.
 *
 * Separate from the download so the contents can be inspected — by a test, and
 * by anything that later wants to send the zip somewhere other than the
 * browser's downloads folder.
 */
export async function assembleIdentityBundle(
  model: IdentityModel,
  options: BundleOptions = {},
): Promise<{ writer: BundleWriter; report: BundleReport }> {
  const deps = resolveDeps(options);
  const w = new BundleWriter();

  const fonts = uniqueFamilies(model.typography.fonts);
  const assetCount = model.assets.groups.reduce((n, g) => n + g.items.length, 0);
  // One unit per file fetched, one for drawing the icon set, and one for
  // compressing the result — the step that takes longest on a large brand and
  // used to look like a hang.
  const total = model.logo.variants.length + fonts.length + model.photography.images.length + assetCount + 2;
  let done = 0;
  const tick = () => {
    done += 1;
    options.onProgress?.({ done: Math.min(done, total), total });
  };
  options.onProgress?.({ done: 0, total });

  const manifest: BundleManifest = { logos: [], fonts: [], icons: [], folders: [] };

  manifest.logos = await addLogos(w, model.logo.variants, deps, 'logos/', tick);
  await addColours(w, model, deps, 'colours/');
  manifest.fonts = await addFonts(w, fonts, deps, 'fonts/', tick);
  manifest.icons = await addIcons(w, await deps.listIcons(model.brand), deps, 'icons/');
  tick();
  await addImages(w, model.photography.images, deps, 'photography/', tick);
  for (const group of model.assets.groups) {
    await addImages(w, group.items, deps, `assets/${fileSlug(group.name, 'assets')}/`, tick);
  }

  // Written last, because they describe what the steps above actually managed
  // to write: real paths in `brand.json`, and the real omissions in the README.
  manifest.folders = w.folders();
  w.put('brand-guide.md', brandGuide(model, manifest));
  w.put('brand.json', brandJson(model, manifest));
  w.put('README.txt', readme(model, manifest, w.skipped));

  return { writer: w, report: w.report(bundleFileName(model.name, 'brand-identity')) };
}

/** Build the bundle and hand it to the browser. Resolves with what it held. */
export async function downloadCompleteIdentity(
  model: IdentityModel,
  options: BundleOptions = {},
): Promise<BundleReport> {
  const deps = resolveDeps(options);
  let last: BundleProgress = { done: 0, total: 1 };
  const { writer, report } = await assembleIdentityBundle(model, {
    ...options,
    onProgress: (p) => {
      last = p;
      options.onProgress?.(p);
    },
  });
  const blob = await writer.toBlob();
  // The unit reserved for compression. Only now is the bar allowed to be full.
  options.onProgress?.({ done: last.total, total: last.total });
  deps.save(blob, report.fileName);
  return report;
}
