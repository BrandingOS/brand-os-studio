/**
 * What a file in the bundle is called.
 *
 * Three ways a name used to go wrong, and each one cost the user a file:
 *
 *  - **The extension was slugged away.** A photograph called `hero.jpg` went
 *    through the same slug as a brand name, came out `hero-jpg`, and opened in
 *    nothing. The extension is not part of the name; it is what the name is
 *    attached TO, so it is split off first and put back last.
 *  - **Anything that was not a–z became nothing.** The shared `slugify` keeps
 *    ASCII only, which is the right rule for a CSS identifier and the wrong one
 *    for a file: every Arabic name collapsed to the same fallback word, and the
 *    files then replaced each other inside the zip. Letters are letters in
 *    every script (`\p{L}`), and a zip stores UTF-8 names without complaint.
 *  - **Two files could claim one path.** A zip takes the second write and
 *    silently drops the first. The ledger hands out each path once.
 *
 * Kept free of the DOM and of the model so every rule here is a unit test.
 */

/** Characters no filesystem will take, plus the ASCII control range. */
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\u0000-\u001f\u007f<>:"/\\|?*]+/g;

/**
 * A name as one path segment: lower-case, hyphenated, in whatever script it
 * was written in.
 *
 * Combining marks (`\p{M}`) are kept alongside letters and digits — without
 * them Arabic loses its diacritics and Devanagari loses its vowels, which is a
 * different word rather than a tidier one.
 */
export function fileSlug(text: string | undefined | null, fallback = 'file'): string {
  const slug = (text ?? '')
    .normalize('NFC')
    .replace(UNSAFE, ' ')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return slug || fallback;
}

/**
 * A name split into what it is called and what kind of file it is.
 *
 * An extension counts only when it looks like one: one to five letters or
 * digits (at least one letter) after the LAST dot, with something in front of
 * it. `v1.2 final` has no extension; `.gitignore` has no stem and is all name.
 */
export function splitExtension(name: string): { stem: string; ext: string } {
  const trimmed = name.trim();
  const dot = trimmed.lastIndexOf('.');
  if (dot <= 0) return { stem: trimmed, ext: '' };
  const ext = trimmed.slice(dot + 1);
  // At least one letter: `Brand v1.2` ends in a version number, not a format.
  if (!/^(?=.*[a-z])[a-z0-9]{1,5}$/i.test(ext)) return { stem: trimmed, ext: '' };
  return { stem: trimmed.slice(0, dot), ext: ext.toLowerCase() };
}

/** The extensions we can name from a media type alone. */
const EXT_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/svg+xml': 'svg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
  'application/pdf': 'pdf',
  'application/postscript': 'ai',
  'application/zip': 'zip',
  'font/ttf': 'ttf',
  'font/otf': 'otf',
  'font/woff': 'woff',
  'font/woff2': 'woff2',
  'application/font-woff': 'woff',
  'application/x-font-ttf': 'ttf',
  'application/x-font-otf': 'otf',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'text/plain': 'txt',
  'text/markdown': 'md',
};

function extFromMime(mime: string | undefined | null): string {
  const type = (mime ?? '').split(';')[0].trim().toLowerCase();
  return EXT_BY_MIME[type] ?? '';
}

/** The extension a url implies — a `data:` header, or the end of its path. */
function extFromUrl(url: string | undefined | null): string {
  if (!url) return '';
  const data = /^data:([^;,]+)/i.exec(url);
  if (data) return extFromMime(data[1]);
  if (url.startsWith('blob:')) return '';
  // Only the path: a query string full of dots is not a file type.
  const path = url.split(/[?#]/)[0];
  const last = path.slice(path.lastIndexOf('/') + 1);
  return splitExtension(last).ext;
}

/**
 * The extension a file should carry, from the most to the least trustworthy
 * source: the name the user gave it, the address it came from, the type the
 * bytes arrived as, and only then a guess.
 */
export function extensionFor(source: {
  name?: string;
  url?: string;
  mime?: string;
  fallback?: string;
}): string {
  return (
    (source.name ? splitExtension(source.name).ext : '') ||
    extFromUrl(source.url) ||
    extFromMime(source.mime) ||
    (source.fallback ?? '').toLowerCase()
  );
}

/**
 * A file name that is safe to write and still says what the file is.
 *
 * The name's own extension wins over `ext`: someone who uploaded
 * `Poster.final.PDF` meant a PDF, whatever we would have guessed.
 */
export function safeFileName(name: string, ext = '', fallback = 'file'): string {
  const parts = splitExtension(name);
  const stem = fileSlug(parts.stem, fallback);
  const extension = (parts.ext || ext).toLowerCase().replace(/[^a-z0-9]/g, '');
  return extension ? `${stem}.${extension}` : stem;
}

export interface PathLedger {
  /** The path to write to — `path` itself, or the next free twin of it. */
  claim(path: string): string;
}

/**
 * Hands out each path once.
 *
 * Case-insensitive on purpose: `Logo.png` and `logo.png` are two entries in a
 * zip and ONE file the moment it is unpacked on macOS or Windows, where the
 * second overwrites the first all over again.
 */
export function createPathLedger(): PathLedger {
  const taken = new Set<string>();
  const key = (p: string) => p.normalize('NFC').toLowerCase();
  return {
    claim(path: string): string {
      if (!taken.has(key(path))) {
        taken.add(key(path));
        return path;
      }
      const slash = path.lastIndexOf('/');
      const dir = path.slice(0, slash + 1);
      const { stem, ext } = splitExtension(path.slice(slash + 1));
      for (let n = 2; ; n += 1) {
        const candidate = `${dir}${stem}-${n}${ext ? `.${ext}` : ''}`;
        if (!taken.has(key(candidate))) {
          taken.add(key(candidate));
          return candidate;
        }
      }
    },
  };
}

/**
 * The name a brand's download is saved under. Never empty, in any script —
 * a brand called `رقم` used to be saved as `item-brand-identity.zip`.
 */
export function bundleFileName(brandName: string, suffix: string, ext = 'zip'): string {
  const tail = [fileSlug(suffix, ''), ext].filter(Boolean).join('.');
  return `${fileSlug(brandName, 'brand')}-${tail}`;
}
