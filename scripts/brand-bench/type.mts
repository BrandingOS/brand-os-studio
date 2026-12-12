import { loadFaces, setLine, fitBlock, setArc, families } from '../../src/features/brand-director/core/typeset';
import { t, svgDoc } from '../../src/features/brand-director/core/svg';
import manifest from '../../src/features/brand-director/core/fontManifest.json';
export default async (args: string[]) => {
  const m = manifest as Record<string, Record<string, Record<string, string>>>;
  const uses = families().flatMap((f) => Object.keys(m[f].latin ?? {}).map((w) => ({ family: f, weight: +w, case: 'as-is' as const, tracking: -0.01, leading: 0.95 })));
  await loadFaces(uses, true);
  const cells = uses.map((u) => { const l = setLine(u, 'Rag Sojy', 60, 0, 60); return { svg: svgDoc(l.width, 84, t(l.d, '#111')), label: `${u.family} ${u.weight}` }; });
  const ar = uses.filter((u) => m[u.family].arabic).map((u) => { const l = setLine(u, 'قهوة رقم', 60, 0, 70); return { svg: svgDoc(l.width, 110, t(l.d, '#111')), label: `${u.family} ${u.weight} AR` }; });
  const f = uses.find((u) => u.family === 'Anton')!;
  const b = fitBlock(f, 'Slow mornings deserve better company', { x: 0, y: 0, w: 300, h: 300 });
  return { cells: [...(args[0] === 'ar' ? [] : cells), ...ar, { svg: svgDoc(300, 300, t(b.d, '#111')), label: 'fit ' + b.lines.join('/') }, { svg: svgDoc(300, 300, `<g fill="#111">${setArc(f, 'ROUND AND ROUND WE GO', 34, 150, 150, 110)}</g>`), label: 'arc' }], cols: 8, cell: [190, 90] };
};
