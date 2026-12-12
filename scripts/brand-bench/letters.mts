/** Sheet: every letter in every construction system. args: [weight] [soft] [slant] [host] */
import { drawLetter, LETTER_SYSTEMS, type CutHost } from '../../src/features/brand-director/marks/letters';
import { p, svgDoc } from '../../src/features/brand-director/core/svg';
export default async (args: string[]) => {
  const weight = Number(args[0] ?? 0.5), soft = Number(args[1] ?? 0.6), slant = Number(args[2] ?? 0);
  const host = (args[3] ?? 'squircle') as CutHost;
  const cells: { svg: string; label: string }[] = [];
  const only = args[4];
  for (const sys of LETTER_SYSTEMS.filter((x) => !only || x === only)) {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      const t0 = performance.now();
      const L = drawLetter(ch, sys, { weight, soft, slant, host });
      const ms = performance.now() - t0;
      cells.push({ svg: L ? svgDoc(120, 120, `<g transform="translate(${(120 - L.width) / 2} 10)">${p(L.shape.d, '#111')}</g>`) : svgDoc(120, 120, ''), label: `${ch} ${sys} ${ms.toFixed(1)}ms` });
    }
  }
  return { cells, cols: 13, cell: [104, 104] };
};
