/** Colour in OKLCH — lightness the eye agrees with, so contrast rules can be written as numbers. */
import { converter, formatHex, clampChroma, wcagContrast } from 'culori';

const toOklch = converter('oklch');
export interface Lch { l: number; c: number; h: number }

/** A displayable hex; chroma gives way before lightness or hue does. */
export function oklch(l: number, c: number, h: number): string {
  const hue = ((h % 360) + 360) % 360;
  return formatHex(clampChroma({ mode: 'oklch', l: Math.max(0, Math.min(1, l)), c: Math.max(0, c), h: hue }, 'oklch')) ?? '#000000';
}
export function lch(hex: string): Lch {
  const c = toOklch(hex)!;
  return { l: c.l, c: c.c ?? 0, h: c.h ?? 0 };
}
export const contrast = (a: string, b: string): number => wcagContrast(a, b);
export const hueGap = (a: number, b: number): number => {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return Math.min(d, 360 - d);
};
/** Moves lightness away from `bg` until the ratio is met. */
export function readable(hex: string, bg: string, min = 4.5): string {
  const { c, h } = lch(hex);
  let { l } = lch(hex);
  const dir = lch(bg).l > 0.58 ? -1 : 1;
  let out = hex;
  for (let i = 0; i < 60 && contrast(out, bg) < min; i++) {
    l = Math.max(0.04, Math.min(0.995, l + dir * 0.015));
    out = oklch(l, c * (l > 0.93 || l < 0.15 ? 0.6 : 1), h);
  }
  return out;
}
export const mix = (a: string, b: string, k: number): string => {
  const x = lch(a), y = lch(b);
  const ax = x.c * Math.cos((x.h * Math.PI) / 180), ay = x.c * Math.sin((x.h * Math.PI) / 180);
  const bx = y.c * Math.cos((y.h * Math.PI) / 180), by = y.c * Math.sin((y.h * Math.PI) / 180);
  const mx = ax + (bx - ax) * k, my = ay + (by - ay) * k;
  return oklch(x.l + (y.l - x.l) * k, Math.hypot(mx, my), (Math.atan2(my, mx) * 180) / Math.PI);
};
