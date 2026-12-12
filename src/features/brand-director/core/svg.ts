/** Small SVG string helpers shared by every scene. */
export const r2 = (v: number): string => String(Math.round(v * 100) / 100);
export const p = (d: string, fill: string, extra = ''): string => `<path d="${d}" fill="${fill}" fill-rule="evenodd"${extra ? ` ${extra}` : ''}/>`;
/** Glyph outlines overlap by design, so they need nonzero. */
export const t = (d: string, fill: string, extra = ''): string => `<path d="${d}" fill="${fill}"${extra ? ` ${extra}` : ''}/>`;
export const box = (x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = ''): string =>
  `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" fill="${fill}"${rx ? ` rx="${r2(rx)}"` : ''}${extra ? ` ${extra}` : ''}/>`;
export const g = (inner: string, attrs: string): string => `<g ${attrs}>${inner}</g>`;
export const at = (inner: string, x: number, y: number, scale = 1, rotate = 0): string =>
  `<g transform="translate(${r2(x)} ${r2(y)})${rotate ? ` rotate(${r2(rotate)})` : ''}${scale !== 1 ? ` scale(${Math.round(scale * 1e5) / 1e5})` : ''}">${inner}</g>`;
export const svgDoc = (w: number, h: number, inner: string, defs = ''): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${r2(w)}" height="${r2(h)}" viewBox="0 0 ${r2(w)} ${r2(h)}">${defs ? `<defs>${defs}</defs>` : ''}${inner}</svg>`;
let uid = 0;
/** Ids must be unique per PAGE: many of these documents are inlined side by side. */
export const nid = (prefix = 'bd'): string => `${prefix}${(uid++).toString(36)}`;
