/**
 * The colours the designer chose — not the colours the PNG happens to hold.
 *
 * A rasterised logo holds far more colours than were drawn: every edge is a
 * run of antialiased blends between two inks, or between an ink and the
 * transparent ground. Counting every pixel and keeping the most common colours
 * (what a generic quantiser does) returns blends, shifts the real inks toward
 * them and changes the hex.
 *
 * So only FLAT pixels vote: a pixel whose four neighbours carry (almost) the
 * same colour sits inside a shape, never on an edge, and so cannot be a blend.
 * Flat colours are then grouped, and each group is represented by its MOST
 * FREQUENT EXACT colour — the value really used in the file, never an average.
 * That is what makes "the same hex as the original" true.
 */
import type { Palette, PaletteColor, Pixels } from './types';

/** A pixel with less opacity than this is part of the transparent ground. */
export const ALPHA_CUTOFF = 128;
/** Neighbours within this per-channel difference count as the same colour. */
const FLAT_TOLERANCE = 10;
/** A colour must cover at least this share of the flat area to be an ink. */
const MIN_SHARE = 0.0008;
/** And at least this many pixels, so a few stray specks are not inks. */
const MIN_PIXELS = 12;
/** More colours than this and the image is not a flat-colour logo. */
export const MAX_COLORS = 32;

const hex2 = (n: number) => n.toString(16).padStart(2, '0');
export const toHex = (r: number, g: number, b: number) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;

export function parseHex(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) {
    const short = /^#?([0-9a-f]{3})$/i.exec(hex.trim());
    if (!short) return null;
    const [r, g, b] = short[1].split('').map((c) => parseInt(c + c, 16));
    return [r, g, b];
  }
  const v = parseInt(m[1], 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

/** Squared RGB distance. */
export function dist2(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return dr * dr + dg * dg + db * db;
}

/** Index of the nearest colour, or -1 for an empty list. */
export function nearestIndex(colors: readonly PaletteColor[], r: number, g: number, b: number): number {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < colors.length; i++) {
    const c = colors[i];
    const d = dist2(r, g, b, c.r, c.g, c.b);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function isFlat(px: Pixels, x: number, y: number): boolean {
  const { data, width, height } = px;
  const i = (y * width + x) * 4;
  const r = data[i];
  const g = data[i + 1];
  const b = data[i + 2];
  const near = (nx: number, ny: number) => {
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) return true; // the frame is not an edge
    const j = (ny * width + nx) * 4;
    return (
      data[j + 3] >= 250 &&
      Math.abs(data[j] - r) <= FLAT_TOLERANCE &&
      Math.abs(data[j + 1] - g) <= FLAT_TOLERANCE &&
      Math.abs(data[j + 2] - b) <= FLAT_TOLERANCE
    );
  };
  return near(x - 1, y) && near(x + 1, y) && near(x, y - 1) && near(x, y + 1);
}

/**
 * The background, when the artwork's frame is one opaque colour.
 *
 * Reads the whole one-pixel border rather than four corners — a logo can touch
 * a corner, and a rounded app icon leaves its corners transparent.
 */
function borderColor(px: Pixels, colors: readonly PaletteColor[]): PaletteColor | null {
  const { data, width, height } = px;
  if (colors.length === 0) return null;
  const votes = new Array(colors.length).fill(0);
  let total = 0;
  let opaque = 0;
  const visit = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    total++;
    if (data[i + 3] < 250) return;
    opaque++;
    const k = nearestIndex(colors, data[i], data[i + 1], data[i + 2]);
    if (k >= 0) votes[k]++;
  };
  for (let x = 0; x < width; x++) {
    visit(x, 0);
    if (height > 1) visit(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    visit(0, y);
    if (width > 1) visit(width - 1, y);
  }
  if (total === 0 || opaque / total < 0.9) return null;
  let best = 0;
  for (let k = 1; k < votes.length; k++) if (votes[k] > votes[best]) best = k;
  return votes[best] / total >= 0.9 ? colors[best] : null;
}

/**
 * The logo's inks, most-used first, plus its background (when it has one).
 *
 * `tolerance` is the RGB distance within which two flat colours are one ink
 * (JPEG noise, a re-export that drifted by a unit). It never averages: the ink
 * keeps the exact value it was seen with most.
 */
export function extractPalette(px: Pixels, tolerance = 24): Palette {
  const { data, width, height } = px;
  const counts = new Map<number, number>();
  let flatTotal = 0;
  let opaqueTotal = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < ALPHA_CUTOFF) continue;
      opaqueTotal++;
      if (data[i + 3] < 250 || !isFlat(px, x, y)) continue;
      const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
      counts.set(key, (counts.get(key) ?? 0) + 1);
      flatTotal++;
    }
  }

  // Greedy grouping, most frequent exact colour first: each group is named by
  // the first — i.e. most used — exact value that founded it.
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const tol2 = tolerance * tolerance;
  const groups: { r: number; g: number; b: number; count: number }[] = [];
  for (const [key, count] of sorted) {
    const r = (key >> 16) & 255;
    const g = (key >> 8) & 255;
    const b = key & 255;
    let joined = false;
    for (const grp of groups) {
      if (dist2(r, g, b, grp.r, grp.g, grp.b) <= tol2) {
        grp.count += count;
        joined = true;
        break;
      }
    }
    if (!joined) groups.push({ r, g, b, count });
  }

  const floor = Math.max(MIN_PIXELS, flatTotal * MIN_SHARE);
  const colors: PaletteColor[] = groups
    .filter((grp) => grp.count >= floor)
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_COLORS)
    .map((grp) => ({
      hex: toHex(grp.r, grp.g, grp.b),
      r: grp.r,
      g: grp.g,
      b: grp.b,
      share: flatTotal > 0 ? grp.count / flatTotal : 0,
    }));

  // How much of the opaque artwork the palette does NOT explain. Edges are
  // blends by nature, so only flat pixels are asked — a blend between two inks
  // is explained by them, a gradient is not.
  let unexplainedPixels = 0;
  if (colors.length > 0) {
    const limit = (tolerance * 2) ** 2;
    for (const [key, count] of counts) {
      const r = (key >> 16) & 255;
      const g = (key >> 8) & 255;
      const b = key & 255;
      const k = nearestIndex(colors, r, g, b);
      const c = colors[k];
      if (dist2(r, g, b, c.r, c.g, c.b) > limit) unexplainedPixels += count;
    }
  }

  return {
    colors,
    background: borderColor(px, colors),
    unexplained:
      opaqueTotal === 0 ? 0 : colors.length === 0 ? 1 : unexplainedPixels / Math.max(1, flatTotal),
  };
}
