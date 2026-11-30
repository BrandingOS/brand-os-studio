/**
 * Icons drawn from their names, by a real browser.
 *
 * The brand's icons are glyphs in a webfont. Turning `fi-rr-star` into a file
 * means three things jsdom has none of: a stylesheet that resolves the class
 * to a codepoint, the font itself parsed for that glyph's outline, and a canvas
 * to cut the PNG and the JPG. So this runs in Chromium against the real font.
 */
import { describe, expect, it } from 'vitest';
import { renderIconSet } from './iconExport';

async function decode(blob: Blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
  let inked = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 200 && data[i - 3] < 80) inked += 1;
  return {
    width: bitmap.width,
    height: bitmap.height,
    corner: [...ctx.getImageData(2, 2, 1, 1).data],
    /** Dark, opaque pixels — the drawing itself. */
    inked,
  };
}

describe('renderIconSet', () => {
  it('draws each icon as a real vector path', async () => {
    const { icons } = await renderIconSet(['fi-rr-star', 'fi-rr-rocket']);
    expect(icons.map((i) => i.name)).toEqual(['star', 'rocket']);
    for (const icon of icons) {
      expect(icon.svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 512 512"/);
      // An outline, not a letter in a font the recipient does not have.
      expect(icon.svg).toMatch(/<path d="M[^"]{50,}" fill="#111113"\/>/);
      expect(icon.svg).not.toContain('<text');
      expect(icon.svg).not.toContain('font-family');
    }
    // Two different icons are two different drawings.
    expect(icons[0].svg).not.toBe(icons[1].svg);
  });

  it('cuts a PNG with nothing behind the icon', async () => {
    const { icons } = await renderIconSet(['fi-rr-star']);
    const png = await decode(icons[0].png!);
    expect([png.width, png.height]).toEqual([1024, 1024]);
    expect(png.corner[3]).toBe(0); // transparent
    expect(png.inked).toBeGreaterThan(2_000); // …and the star is actually there
  });

  it('cuts a JPG on white — never on black', async () => {
    const { icons } = await renderIconSet(['fi-rr-star']);
    expect(icons[0].jpg!.type).toBe('image/jpeg');
    const jpg = await decode(icons[0].jpg!);
    expect([jpg.width, jpg.height]).toEqual([1024, 1024]);
    const [r, g, b] = jpg.corner;
    expect(Math.min(r, g, b)).toBeGreaterThan(245);
    expect(jpg.inked).toBeGreaterThan(2_000);
  });

  it('draws in the colour it is given', async () => {
    const { icons } = await renderIconSet(['fi-rr-star'], '#FF0000');
    expect(icons[0].svg).toContain('fill="#FF0000"');
  });

  it('puts the whole set on one sheet, a path per icon', async () => {
    const { sheet } = await renderIconSet(['fi-rr-star', 'fi-rr-rocket', 'fi-rr-heart']);
    expect(sheet!.match(/<path /g)).toHaveLength(3);
    expect(sheet).toContain('<title>rocket</title>');
  });

  it('leaves out a name the font does not have instead of drawing a blank', async () => {
    const { icons } = await renderIconSet(['fi-rr-star', 'fi-rr-this-icon-does-not-exist']);
    expect(icons.map((i) => i.name)).toEqual(['star']);
  });

  it('ignores anything that is not an icon name', async () => {
    const set = await renderIconSet(['https://cdn.test/icon.svg', '<img onerror=alert(1)>', 'Camera', '']);
    expect(set).toEqual({ icons: [], sheet: null });
  });

  it('draws a duplicated name once', async () => {
    const { icons } = await renderIconSet(['fi-rr-star', 'fi-rr-star']);
    expect(icons).toHaveLength(1);
  });

  it('cleans up the element it mounted', async () => {
    const before = document.body.querySelectorAll('i.fi').length;
    await renderIconSet(['fi-rr-star']);
    expect(document.body.querySelectorAll('i.fi').length).toBe(before);
  });

  it('draws a whole brand set', async () => {
    const { suggestIconsForBrand } = await import('./suggestIcons');
    const names = suggestIconsForBrand('', 50);
    expect(names.length).toBeGreaterThan(20);
    const { icons, sheet } = await renderIconSet(names);
    expect(icons).toHaveLength(names.length);
    expect(icons.every((i) => i.png && i.jpg)).toBe(true);
    expect(sheet!.match(/<path /g)).toHaveLength(names.length);
  });

  it('draws a set stored at another weight — its stylesheet is loaded too', async () => {
    const names = ['fi-br-star', 'fi-sr-heart', 'fi-tr-camera'];
    const { icons } = await renderIconSet(names);
    expect(icons.map((i) => i.name)).toEqual(['star', 'heart', 'camera']);
  });
});
