/**
 * What a file in the bundle is called.
 *
 * Each block here is a file somebody lost: an extension slugged into the name,
 * an Arabic name flattened to a fallback word, a second file written over the
 * first. The rules are small and the consequences were not.
 */
import { describe, expect, it } from 'vitest';
import {
  bundleFileName,
  createPathLedger,
  extensionFor,
  fileSlug,
  safeFileName,
  splitExtension,
} from '../fileNames';

describe('fileSlug — a name in any script', () => {
  it('hyphenates and lower-cases a Latin name', () => {
    expect(fileSlug('Hero Shot')).toBe('hero-shot');
    expect(fileSlug('  Vector Logo — Primary (PNG @2x) ')).toBe('vector-logo-primary-png-2x');
  });

  it('keeps Arabic instead of flattening it to the fallback', () => {
    // The old ASCII-only slug returned "item" for both of these.
    expect(fileSlug('رقم')).toBe('رقم');
    expect(fileSlug('شعار الشركة')).toBe('شعار-الشركة');
    expect(fileSlug('رقم')).not.toBe(fileSlug('شعار الشركة'));
  });

  it('keeps accents, CJK and combining marks', () => {
    expect(fileSlug('Café Déjà')).toBe('café-déjà');
    expect(fileSlug('ブランド ロゴ')).toBe('ブランド-ロゴ');
    // Arabic diacritics are marks, not letters — dropping them changes the word.
    expect(fileSlug('مُحَمَّد')).toBe('مُحَمَّد'.normalize('NFC'));
  });

  it('falls back only when there is genuinely nothing to keep', () => {
    expect(fileSlug('')).toBe('file');
    expect(fileSlug('  ///  ')).toBe('file');
    expect(fileSlug(undefined, 'brand')).toBe('brand');
  });

  it('never lets a path separator or a reserved character through', () => {
    expect(fileSlug('../../etc/passwd')).toBe('etc-passwd');
    expect(fileSlug('a:b*c?d"e<f>g|h')).toBe('a-b-c-d-e-f-g-h');
  });
});

describe('splitExtension — the name, and what kind of file it is', () => {
  it('splits an ordinary file name', () => {
    expect(splitExtension('hero.jpg')).toEqual({ stem: 'hero', ext: 'jpg' });
    expect(splitExtension('Poster.final.PDF')).toEqual({ stem: 'Poster.final', ext: 'pdf' });
    expect(splitExtension('Inter-Bold.woff2')).toEqual({ stem: 'Inter-Bold', ext: 'woff2' });
  });

  it('does not mistake a version number or a timestamp for a format', () => {
    expect(splitExtension('Brand v1.2')).toEqual({ stem: 'Brand v1.2', ext: '' });
    expect(splitExtension('Screenshot 2026-08-20 at 10.45.12')).toEqual({
      stem: 'Screenshot 2026-08-20 at 10.45.12',
      ext: '',
    });
    expect(splitExtension('v1.2 final')).toEqual({ stem: 'v1.2 final', ext: '' });
  });

  it('treats a dotfile as all name', () => {
    expect(splitExtension('.gitignore')).toEqual({ stem: '.gitignore', ext: '' });
  });
});

describe('safeFileName — the extension survives', () => {
  it('keeps `hero.jpg` a jpg', () => {
    // The bug: the whole name went through one slug and came out `hero-jpg`.
    expect(safeFileName('hero.jpg')).toBe('hero.jpg');
    expect(safeFileName('Hero Shot.JPG')).toBe('hero-shot.jpg');
  });

  it('keeps an Arabic name and its extension', () => {
    expect(safeFileName('صورة المنتج.png')).toBe('صورة-المنتج.png');
  });

  it('adds the extension it is given when the name has none', () => {
    expect(safeFileName('Hero Shot', 'png')).toBe('hero-shot.png');
  });

  it('lets the name’s own extension win over the guess', () => {
    expect(safeFileName('Deck.pdf', 'png')).toBe('deck.pdf');
  });

  it('still produces a file name from nothing', () => {
    expect(safeFileName('', 'png')).toBe('file.png');
    expect(safeFileName('???', '', 'image')).toBe('image');
  });
});

describe('extensionFor — most trustworthy source first', () => {
  it('reads the name before anything else', () => {
    expect(extensionFor({ name: 'mark.svg', url: 'https://x.test/a.png', mime: 'image/png' })).toBe('svg');
  });

  it('reads a data url’s own header', () => {
    expect(extensionFor({ url: 'data:image/svg+xml;base64,AAAA' })).toBe('svg');
    expect(extensionFor({ url: 'data:image/jpeg;base64,AAAA' })).toBe('jpg');
    expect(extensionFor({ url: 'data:font/woff2;base64,AAAA' })).toBe('woff2');
  });

  it('reads a remote path and ignores its query string', () => {
    expect(extensionFor({ url: 'https://cdn.test/brand/logo.SVG?token=a.b.c&v=1.2' })).toBe('svg');
  });

  it('falls through to the media type for an address that says nothing', () => {
    expect(extensionFor({ url: 'blob:https://app.test/1234-5678', mime: 'image/webp' })).toBe('webp');
    expect(extensionFor({ url: 'https://cdn.test/object/abcdef', mime: 'image/png; charset=binary' })).toBe('png');
  });

  it('uses the fallback last, and returns nothing rather than a wrong guess', () => {
    expect(extensionFor({ url: 'https://cdn.test/object/abcdef', fallback: 'PNG' })).toBe('png');
    expect(extensionFor({ name: 'untitled' })).toBe('');
  });
});

describe('the path ledger — one file per path', () => {
  it('gives the second claimant a twin instead of the first one’s place', () => {
    const ledger = createPathLedger();
    expect(ledger.claim('photography/team.jpg')).toBe('photography/team.jpg');
    expect(ledger.claim('photography/team.jpg')).toBe('photography/team-2.jpg');
    expect(ledger.claim('photography/team.jpg')).toBe('photography/team-3.jpg');
  });

  it('treats names that differ only by case as the same file', () => {
    // Two entries in a zip, ONE file once unpacked on macOS or Windows.
    const ledger = createPathLedger();
    expect(ledger.claim('logos/Mark.png')).toBe('logos/Mark.png');
    expect(ledger.claim('logos/mark.png')).toBe('logos/mark-2.png');
  });

  it('does not confuse the same name in two folders', () => {
    const ledger = createPathLedger();
    expect(ledger.claim('assets/social/cover.png')).toBe('assets/social/cover.png');
    expect(ledger.claim('assets/print/cover.png')).toBe('assets/print/cover.png');
  });

  it('never hands out a twin that is already taken', () => {
    const ledger = createPathLedger();
    ledger.claim('a/x-2.png');
    ledger.claim('a/x.png');
    expect(ledger.claim('a/x.png')).toBe('a/x-3.png');
  });

  it('numbers a file that has no extension', () => {
    const ledger = createPathLedger();
    ledger.claim('assets/notes');
    expect(ledger.claim('assets/notes')).toBe('assets/notes-2');
  });
});

describe('bundleFileName — what the download is saved as', () => {
  it('names the zip after the brand', () => {
    expect(bundleFileName('Meridian', 'brand-identity')).toBe('meridian-brand-identity.zip');
  });

  it('names an Arabic brand after itself', () => {
    // Was `item-brand-identity.zip`.
    expect(bundleFileName('رقم', 'brand-identity')).toBe('رقم-brand-identity.zip');
  });

  it('survives a brand with no usable name', () => {
    expect(bundleFileName('', 'logos')).toBe('brand-logos.zip');
  });

  it('names a single file with its own extension', () => {
    expect(bundleFileName('Meridian', 'Primary logo', 'svg')).toBe('meridian-primary-logo.svg');
  });
});
