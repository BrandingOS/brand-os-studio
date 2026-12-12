import { STRUCTURES, buildWorldPalette } from '../../src/features/brand-director/brain/palette';
import { rng } from '../../src/features/brand-director/core/rng';
import { contrast } from '../../src/features/brand-director/core/color';
import { loadFaces, setLine } from '../../src/features/brand-director/core/typeset';
import { box, svgDoc, t } from '../../src/features/brand-director/core/svg';
export default async () => {
  const face = { family: 'Hanken Grotesk', weight: 800, case: 'as-is' as const, tracking: -0.03, leading: 1 };
  await loadFaces([face]);
  let bad = 0;
  const cells = STRUCTURES.flatMap((s) => [20, 95, 150, 230, 290, 340].map((h) => {
    const p = buildWorldPalette(s.id, h, rng(`${s.id}${h}`));
    let x = 0;
    const svg = p.couples.map((c, i) => {
      const w = [90, 44, 44, 32, 30][i];
      if (contrast(c.fg, c.bg) < 4.5) bad++;
      const o = box(x, 0, w, 130, c.bg) + `<circle cx="${x + w / 2}" cy="86" r="${Math.min(30, w * 0.36)}" fill="${c.lo}"/><circle cx="${x + w / 2}" cy="86" r="${Math.min(17, w * 0.22)}" fill="${c.hi}"/>` + t(setLine(face, i ? 'A' : 'Aaa', 24, x + 8, 30).d, c.fg);
      x += w; return o;
    }).join('');
    return { svg: svgDoc(240, 130, svg), label: `${s.id} ${h} · ${p.names.brand}, ${p.names.accent}` };
  }));
  console.log('couples under 4.5:', bad);
  return { cells, cols: 6, cell: [240, 130] };
};
