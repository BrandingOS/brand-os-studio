/**
 * The pieces a download is assembled from.
 *
 * Each `add…` writes one kind of material into a zip. The whole-identity bundle
 * calls all of them; "Download all logos" calls one; a single logo's button
 * calls the same one for a single variant. That is the point of the file: a
 * logo in the complete bundle is byte-identical to the logo someone downloaded
 * from the Logo section, because there is only one piece of code that knows how
 * to write a logo.
 *
 * Nothing here throws for a file that did not arrive. It is recorded as a skip
 * and the assembly carries on — the caller decides what to tell the user, and
 * the README inside the zip tells whoever receives it.
 */
import JSZip from 'jszip';
import { downloadBlob, fetchGoogleFontPackage } from '@/features/setup/utils/downloads';
import type { IdentityFont, IdentityImage, IdentityLogo, IdentityModel } from '../identityModel';
import {
  colourSvgMarkup,
  colourTokens,
  exportColours,
  paletteCss,
  paletteJson,
  paletteScss,
  paletteSheetSvg,
  type BundleManifest,
  type BundleSkip,
} from './bundleDocs';
import { fetchAsBlob, mapPool, withDeadline } from './fetchBlob';
import { createPathLedger, extensionFor, fileSlug, safeFileName, splitExtension } from './fileNames';
import { renderPngs, renderRaster, type RasterFormat, type RenderedArtwork } from './renderPng';

/** The PNG sizes a logo is offered at — long edge, in pixels. */
export const LOGO_PNG_EDGES = [500, 1000, 2000] as const;

/** How many files are fetched at once. Enough to be quick, few enough to be polite. */
const FETCH_CONCURRENCY = 4;

/** A whole typeface family from Google can be thirty requests. It gets longer. */
const FONT_PACKAGE_TIMEOUT_MS = 60_000;

type FontPackage = NonNullable<Awaited<ReturnType<typeof fetchGoogleFontPackage>>>;

/** One drawn icon. Structural twin of `brand-kit/data/iconExport`'s artwork. */
export interface BundleIcon {
  name: string;
  svg: string;
  png: Blob | null;
  jpg: Blob | null;
}
export interface BundleIconSet {
  icons: BundleIcon[];
  sheet: string | null;
  /** Icons were left out because the icon FONT could not be read. */
  fontFailed?: boolean;
}

/** How long the icon step waits before its one second attempt. */
export const ICON_RETRY_MS = 400;

/** What to do about icons that did not draw — said in the toast and the README. */
export const ICON_HELP = {
  /** The renderer itself never ran: a lazy chunk the open page can no longer fetch. */
  renderer: 'this page is out of date — reload it and export again',
  /** The renderer ran and the font it draws from did not arrive. */
  font: 'the icon font did not load — check your connection and export again',
  /** The font arrived and has no glyph by that name. */
  unknown: 'not in the icon library',
} as const;

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The edge of a colour swatch's PNG and JPG. */
export const SWATCH_EDGE = 1024;
/** The long edge of the palette sheet's PNG and JPG. */
export const SHEET_EDGE = 2400;

/**
 * Everything that touches the outside world, in one place.
 *
 * Injected so the assembly can be tested without a network or a canvas — and so
 * a test proves the bundle handles a missing file by actually withholding one.
 */
export interface BundleDeps {
  fetchBlob: (url: string) => Promise<Blob | null>;
  renderPngs: (blob: Blob, edges: readonly number[]) => Promise<RenderedArtwork | null>;
  /** One PNG or JPG of a drawing the bundle made itself (a swatch, the sheet). */
  renderRaster: (blob: Blob, edge: number, format: RasterFormat) => Promise<Blob | null>;
  /** Draw icons from their class names. Null when the renderer could not run at all. */
  renderIcons: (names: readonly string[]) => Promise<BundleIconSet | null>;
  /** The icons this brand is shown — the same list Setup renders. */
  listIcons: (brand: IdentityModel['brand']) => Promise<string[]>;
  fetchFontPackage: (family: string) => Promise<FontPackage | null>;
  save: (blob: Blob, filename: string) => void;
}

export function resolveDeps(over: Partial<BundleDeps> = {}): BundleDeps {
  return {
    fetchBlob: over.fetchBlob ?? ((url) => fetchAsBlob(url)),
    renderPngs: over.renderPngs ?? renderPngs,
    renderRaster: over.renderRaster ?? renderRaster,
    // Both loaded on demand. The icon catalogue is ~3.5k names and the
    // renderer brings a font parser with it; neither belongs in the bundle of
    // a page that may never export anything.
    renderIcons:
      over.renderIcons ??
      (async (names) => {
        try {
          const { renderIconSet } = await import('@/features/brand-kit/data/iconExport');
          return await renderIconSet(names);
        } catch (err) {
          // Never silent. This used to swallow the one error that explained
          // why a whole section of the export was missing.
          console.warn('[brand export] the icon renderer could not run', err);
          return null;
        }
      }),
    listIcons:
      over.listIcons ??
      (async (brand) => {
        const { brandIconSet } = await import('@/features/brand-kit/data/suggestIcons');
        return brandIconSet(brand);
      }),
    fetchFontPackage: over.fetchFontPackage ?? fetchGoogleFontPackage,
    // The one objectURL-plus-anchor the rest of the product downloads through.
    save: over.save ?? downloadBlob,
  };
}

export interface BundleReport {
  /** The name the zip was — or would have been — saved under. */
  fileName: string;
  /** Every path inside it. */
  written: string[];
  /** Everything that should have been inside it and is not. */
  skipped: BundleSkip[];
}

/** Formats that are already compressed. Deflating them again only costs time. */
const STORED = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'avif', 'woff', 'woff2', 'zip', 'mp4', 'webm', 'pdf']);

/**
 * A zip that keeps count of what went into it and what did not.
 *
 * Every write goes through `put`, which is what makes two promises true at
 * once: no path is ever written twice, and the report at the end lists exactly
 * the files that exist.
 */
export class BundleWriter {
  readonly zip = new JSZip();
  readonly written: string[] = [];
  readonly skipped: BundleSkip[] = [];
  private readonly ledger = createPathLedger();

  /** Write `data` at `path`, or at its next free twin. Returns where it went. */
  put(path: string, data: Blob | string): string {
    const final = this.ledger.claim(path);
    const { ext } = splitExtension(final);
    this.zip.file(final, data, {
      compression: STORED.has(ext) ? 'STORE' : 'DEFLATE',
      compressionOptions: { level: 6 },
    });
    this.written.push(final);
    return final;
  }

  skip(label: string, reason: BundleSkip['reason'], detail?: string): void {
    this.skipped.push(detail ? { label, reason, detail } : { label, reason });
  }

  /** Top-level folders that hold at least one file. */
  folders(): string[] {
    const seen: string[] = [];
    for (const path of this.written) {
      const slash = path.indexOf('/');
      if (slash > 0 && !seen.includes(path.slice(0, slash))) seen.push(path.slice(0, slash));
    }
    return seen;
  }

  report(fileName: string): BundleReport {
    return { fileName, written: [...this.written], skipped: [...this.skipped] };
  }

  toBlob(): Promise<Blob> {
    return this.zip.generateAsync({ type: 'blob' });
  }
}

/** Called once per unit of work finished, so a progress bar has something true to show. */
export type Tick = () => void;
const noTick: Tick = () => {};

// ── Logos ─────────────────────────────────────────────────────────────────

/**
 * Each variant as the file the brand uploaded, plus PNG twins.
 *
 * The original goes in untouched and first: it is the one file nobody can
 * regenerate. The PNGs sit in their own folder so the originals are never
 * buried under nine derived files.
 */
export async function addLogos(
  w: BundleWriter,
  logos: readonly IdentityLogo[],
  deps: BundleDeps,
  dir = '',
  tick: Tick = noTick,
): Promise<BundleManifest['logos']> {
  const fetched = await mapPool(logos, FETCH_CONCURRENCY, async (logo) => {
    const blob = await deps.fetchBlob(logo.url);
    const art = blob ? await deps.renderPngs(blob, LOGO_PNG_EDGES) : null;
    tick();
    return { logo, blob, art };
  });

  const manifest: BundleManifest['logos'] = [];
  for (const { logo, blob, art } of fetched) {
    const label = logo.def.label;
    if (!blob) {
      w.skip(`${label} logo`, 'unreachable');
      continue;
    }
    const stem = fileSlug(label, 'logo');
    const ext = extensionFor({ url: logo.url, mime: blob.type, fallback: logo.format || 'png' });
    const file = w.put(`${dir}${stem}.${ext}`, blob);

    const png: string[] = [];
    if (!art) {
      w.skip(`${label} logo — PNG sizes`, 'not-rendered');
    } else {
      for (const r of art.renditions) png.push(w.put(`${dir}png/${stem}-${r.edge}.png`, r.blob));
    }
    manifest.push({ role: logo.def.role, label, use: logo.def.hint, file, png });
  }
  return manifest;
}

// ── Colours ───────────────────────────────────────────────────────────────

/**
 * Every colour three ways, and the palette as a sheet and as code.
 *
 * SVG for anyone who will scale it, PNG for anyone who will place it, JPG for
 * the tools that still accept nothing else — a folder each, so a person who
 * wants "the PNGs" opens one folder instead of picking them out of a list.
 *
 * The rasters are cut from the same SVG that is written beside them, so a
 * colour cannot be one value in its `.svg` and another in its `.png`.
 */
export async function addColours(
  w: BundleWriter,
  model: IdentityModel,
  deps: BundleDeps,
  dir = '',
): Promise<void> {
  const colours = colourTokens(exportColours(model));
  if (colours.length === 0) return;
  let unrendered = 0;

  const three = async (stem: string, markup: string, edge: number, folders: boolean) => {
    const at = (format: 'svg' | RasterFormat) => `${dir}${folders ? `${format}/` : ''}${stem}.${format}`;
    w.put(at('svg'), markup);
    const source = new Blob([markup], { type: 'image/svg+xml' });
    for (const format of ['png', 'jpg'] as const) {
      const raster = await deps.renderRaster(source, edge, format);
      if (raster) w.put(at(format), raster);
      else unrendered += 1;
    }
  };

  for (const { colour, token } of colours) {
    await three(`${token}-${colour.hex.replace('#', '')}`, colourSvgMarkup(colour), SWATCH_EDGE, true);
  }
  await three('palette', paletteSheetSvg(model), SHEET_EDGE, false);
  w.put(`${dir}palette.css`, paletteCss(model));
  w.put(`${dir}palette.scss`, paletteScss(model));
  w.put(`${dir}palette.json`, paletteJson(model));

  // One line, not one per file: the SVGs are all there, and what the user
  // needs to know is that the other two formats are short.
  if (unrendered > 0) w.skip('Colours — PNG and JPG versions', 'not-rendered');
}

// ── Icons ─────────────────────────────────────────────────────────────────

/**
 * The brand's icon set, as SVG, PNG and JPG.
 *
 * The icons are not files the brand uploaded. They are SUGGESTED — chosen from
 * a catalogue by the brand's own words — and shown through a webfont, so until
 * now there was nothing of them to hand over: Setup's own icon export looked
 * them up in a table of components, found none, and saved empty folders.
 * Here each one is drawn out of the font as a real path.
 */
export async function addIcons(
  w: BundleWriter,
  names: readonly string[],
  deps: BundleDeps,
  dir = '',
): Promise<string[]> {
  if (names.length === 0) return [];
  let set = await deps.renderIcons(names);
  // The renderer is a lazy chunk and the font is a download: either can drop
  // once and arrive the next time. One more attempt costs a moment, against a
  // brand handed over with no icons in it.
  if (!set || set.fontFailed) {
    await pause(ICON_RETRY_MS);
    const again = await deps.renderIcons(names);
    if (again && again.icons.length >= (set?.icons.length ?? 0)) set = again;
  }
  if (!set) {
    w.skip('Icons', 'not-rendered', ICON_HELP.renderer);
    return [];
  }
  if (set.icons.length === 0) {
    w.skip('Icons', 'not-rendered', set.fontFailed ? ICON_HELP.font : ICON_HELP.unknown);
    return [];
  }

  let unrendered = 0;
  const written: string[] = [];
  for (const icon of set.icons) {
    const stem = fileSlug(icon.name, 'icon');
    w.put(`${dir}svg/${stem}.svg`, icon.svg);
    if (icon.png) w.put(`${dir}png/${stem}.png`, icon.png);
    if (icon.jpg) w.put(`${dir}jpg/${stem}.jpg`, icon.jpg);
    if (!icon.png || !icon.jpg) unrendered += 1;
    written.push(icon.name);
  }
  if (set.sheet) w.put(`${dir}icons.svg`, set.sheet);

  // Counted against the names once each: a set that lists `star` twice asked
  // for one drawing, and reporting the twin as missing would be a false alarm.
  const missing = new Set(names).size - set.icons.length;
  if (missing > 0) {
    w.skip(
      `${missing} ${missing === 1 ? 'icon' : 'icons'}`,
      'not-rendered',
      set.fontFailed ? ICON_HELP.font : ICON_HELP.unknown,
    );
  }
  if (unrendered > 0) w.skip('Icons — PNG and JPG versions', 'not-rendered');
  return written;
}

// ── Typography ────────────────────────────────────────────────────────────

/**
 * One family, as whatever can honestly be handed over.
 *
 * Uploaded binaries win outright: they are the exact files the brand licensed.
 * A family that was only NAMED is looked up on Google Fonts, which covers most
 * brands that never uploaded anything. A family that is neither — a commercial
 * face someone typed the name of — has no files anywhere we may take them from,
 * and that is said rather than papered over with a text file.
 */
export async function addFont(
  w: BundleWriter,
  font: IdentityFont,
  deps: BundleDeps,
  dir = '',
): Promise<BundleManifest['fonts'][number] | null> {
  const family = font.token.family;
  const files: string[] = [];

  if (font.files.length > 0) {
    for (const file of font.files) {
      const blob = await deps.fetchBlob(file.dataUrl);
      if (!blob) {
        w.skip(`${family} — ${file.name}`, 'unreachable');
        continue;
      }
      files.push(w.put(`${dir}${safeFileName(file.name, file.format, 'font')}`, blob));
    }
    return files.length > 0 ? { role: font.role, family, source: 'uploaded', files } : null;
  }

  const lookup = await withDeadline(deps.fetchFontPackage(family), FONT_PACKAGE_TIMEOUT_MS);
  if (!lookup.settled) {
    // It never answered. That is a connection problem, not a verdict on the
    // typeface — saying "not on Google Fonts" here would be a guess.
    w.skip(`${family} font files`, 'unreachable');
    return null;
  }
  const pkg = lookup.value;
  if (!pkg || pkg.ttfFiles.length + pkg.woff2Files.length === 0) {
    w.skip(`${family} font files`, 'unavailable');
    return null;
  }
  // Names and folders are kept exactly as the package gives them: its
  // `fonts.css` refers to `ttf/…` and `woff2/…` by those names.
  for (const f of pkg.ttfFiles) files.push(w.put(`${dir}ttf/${f.name}`, f.blob));
  for (const f of pkg.woff2Files) files.push(w.put(`${dir}woff2/${f.name}`, f.blob));
  if (pkg.fontsCss) files.push(w.put(`${dir}fonts.css`, pkg.fontsCss));
  return { role: font.role, family, source: 'google-fonts', files };
}

/** Every family once, each in a folder of its own. */
export async function addFonts(
  w: BundleWriter,
  fonts: readonly IdentityFont[],
  deps: BundleDeps,
  dir = '',
  tick: Tick = noTick,
): Promise<BundleManifest['fonts']> {
  const manifest: BundleManifest['fonts'] = [];
  for (const font of uniqueFamilies(fonts)) {
    const entry = await addFont(w, font, deps, `${dir}${fileSlug(font.token.family, 'font')}/`);
    if (entry) manifest.push(entry);
    tick();
  }
  return manifest;
}

/** A brand may set its headings and its body in one face. That is one family. */
export function uniqueFamilies(fonts: readonly IdentityFont[]): IdentityFont[] {
  const seen = new Set<string>();
  return fonts.filter((f) => {
    const key = f.token.family.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ── Library material ──────────────────────────────────────────────────────

/** The name a Library item is written under — its own, with its real extension. */
export function imageFileName(item: IdentityImage, blob: Blob | null): string {
  const ext = extensionFor({ name: item.name, url: item.url, mime: blob?.type });
  return safeFileName(item.name, ext, 'file');
}

/** Photographs or assets, fetched together and written in their listed order. */
export async function addImages(
  w: BundleWriter,
  items: readonly IdentityImage[],
  deps: BundleDeps,
  dir: string,
  tick: Tick = noTick,
): Promise<void> {
  const fetched = await mapPool(items, FETCH_CONCURRENCY, async (item) => {
    const blob = await deps.fetchBlob(item.url);
    tick();
    return { item, blob };
  });
  for (const { item, blob } of fetched) {
    if (!blob) {
      w.skip(item.name, 'unreachable');
      continue;
    }
    w.put(`${dir}${imageFileName(item, blob)}`, blob);
  }
}
