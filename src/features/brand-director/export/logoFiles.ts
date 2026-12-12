/**
 * The logo as files. Every cut is outlines only, in one ink, so it prints,
 * engraves and recolours without a font or a second colour.
 */
import { p as path, r2, t } from '../core/svg';
import type { World } from '../core/types';
import { lockup } from '../marks';

export const LOGO_CUTS = ['horizontal', 'stacked', 'symbol', 'wordmark'] as const;
export type LogoCut = (typeof LOGO_CUTS)[number];
export interface LogoFile { svg: string; w: number; h: number }

const doc = (x: number, y: number, w: number, h: number, inner: string): LogoFile => ({
  svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${r2(w)}" height="${r2(h)}" viewBox="${r2(x)} ${r2(y)} ${r2(w)} ${r2(h)}">${inner}</svg>`, w, h,
});

export function logoSvg(world: World, cut: LogoCut, ink: string): LogoFile {
  const { mark, wordmark } = world;
  if (cut === 'symbol') {
    const k = 5, w = mark.width, h = mark.height;
    const f = doc(50 - w / 2 - 1, 50 - h / 2 - 1, w + 2, h + 2, path(mark.d, ink));
    return { ...f, svg: f.svg.replace(/width="[^"]+" height="[^"]+"/, `width="${r2((w + 2) * k)}" height="${r2((h + 2) * k)}"`) };
  }
  if (cut === 'wordmark') {
    const a = Math.max(wordmark.ascent, 100);
    return doc(-3, -a - 3, wordmark.width + 6, a + wordmark.descent + 6, t(wordmark.d, ink));
  }
  const l = lockup(mark, wordmark, cut);
  // The lockup's own box is optical; a file must also hold the descenders and tall letters.
  const top = Math.min(0, l.baseline - wordmark.ascent), bottom = Math.max(l.height, l.baseline + wordmark.descent);
  return doc(-3, top - 3, l.width + 6, bottom - top + 6, path(l.mark, ink) + t(l.word, ink));
}
