/**
 * Taking a piece of the brand away.
 *
 * Everything here answers one request — "give me this" — and the download sits
 * beside the thing it belongs to rather than in a toolbar somewhere else. A
 * bundle is offered per SECTION as well as for the whole identity, because
 * people want "all the logos" far more often than they want "everything".
 *
 * Every piece is written by the builders in `bundleParts`, the same ones the
 * complete bundle calls. A fourth implementation of "how a logo is saved" is
 * how a codebase ends up with four subtly different filename conventions.
 *
 * **Every function here says how it went.** A single file resolves `true` or
 * `false`; a zip resolves a report of what it held and what it could not get.
 * None of them is `void` any more: a download that quietly did nothing is the
 * failure this module used to have, and the only way a button can tell the
 * user is if it is told first.
 */
import type { IdentityColour, IdentityFont, IdentityImage, IdentityLogo, IdentityModel } from '../identityModel';
import { colourSvgMarkup } from './bundleDocs';
import {
  BundleWriter,
  addColours,
  addFont,
  addLogos,
  imageFileName,
  resolveDeps,
  type BundleDeps,
  type BundleReport,
} from './bundleParts';
import { bundleFileName, extensionFor, fileSlug } from './fileNames';

export { fetchAsBlob } from './fetchBlob';
export type { BundleReport };

export type DownloadOptions = Partial<BundleDeps>;

/**
 * Save what the writer holds — or nothing, when it holds nothing.
 *
 * An empty zip is worse than no download: it looks like success, opens to a
 * blank folder, and sends the user hunting for files that were never there.
 */
async function saveZip(w: BundleWriter, fileName: string, deps: BundleDeps): Promise<BundleReport> {
  const report = w.report(fileName);
  if (report.written.length > 0) deps.save(await w.toBlob(), fileName);
  return report;
}

/** One logo, as the file the brand uploaded. False when it could not be read. */
export async function downloadLogo(
  brandName: string,
  logo: IdentityLogo,
  options: DownloadOptions = {},
): Promise<boolean> {
  const deps = resolveDeps(options);
  const blob = await deps.fetchBlob(logo.url);
  if (!blob) return false;
  const ext = extensionFor({ url: logo.url, mime: blob.type, fallback: logo.format || 'png' });
  deps.save(blob, bundleFileName(brandName, logo.def.label, ext));
  return true;
}

/**
 * A colour, as something you can put in a document.
 *
 * An SVG rather than a PNG: it is a flat fill, so a vector is both smaller and
 * usable at any size, and it carries the hex as text inside the file — which
 * means the swatch still says what it is after it has been dragged somewhere
 * and renamed.
 */
export function colourSvg(colour: IdentityColour): Blob {
  return new Blob([colourSvgMarkup(colour)], { type: 'image/svg+xml' });
}

export function downloadColour(brandName: string, colour: IdentityColour, options: DownloadOptions = {}): void {
  // The hex keeps its case: this is the same swatch, under the same name, as
  // the one in the palette zip.
  const swatch = `${fileSlug(colour.role, 'colour')}-${colour.hex.replace('#', '')}.svg`;
  resolveDeps(options).save(colourSvg(colour), `${fileSlug(brandName, 'brand')}-${swatch}`);
}

/**
 * A typeface, as whatever can honestly be handed over.
 *
 * The brand's own uploaded binaries when it has them — the exact files it
 * licensed. Otherwise the family from Google Fonts, when it is one. A face that
 * is neither resolves with nothing written and a skip that says so, and the
 * caller tells the user rather than saving a zip with a font's name in it.
 */
export async function downloadFont(
  brandName: string,
  font: IdentityFont,
  options: DownloadOptions = {},
): Promise<BundleReport> {
  const deps = resolveDeps(options);
  const w = new BundleWriter();
  await addFont(w, font, deps);
  return saveZip(w, bundleFileName(brandName, font.token.family), deps);
}

/** A photograph or a Library asset, under its own name and its real extension. */
export async function downloadImage(
  brandName: string,
  image: IdentityImage,
  options: DownloadOptions = {},
): Promise<boolean> {
  const deps = resolveDeps(options);
  const blob = await deps.fetchBlob(image.url);
  if (!blob) return false;
  deps.save(blob, `${fileSlug(brandName, 'brand')}-${imageFileName(image, blob)}`);
  return true;
}

export async function downloadAllLogos(model: IdentityModel, options: DownloadOptions = {}): Promise<BundleReport> {
  const deps = resolveDeps(options);
  const w = new BundleWriter();
  await addLogos(w, model.logo.variants, deps);
  return saveZip(w, bundleFileName(model.name, 'logos'), deps);
}

export async function downloadAllColours(model: IdentityModel, options: DownloadOptions = {}): Promise<BundleReport> {
  const deps = resolveDeps(options);
  const w = new BundleWriter();
  // Every colour as SVG, PNG and JPG, the palette as a sheet, and as data —
  // for anyone wiring it into code rather than opening it in a design tool.
  await addColours(w, model, deps);
  return saveZip(w, bundleFileName(model.name, 'colours'), deps);
}
