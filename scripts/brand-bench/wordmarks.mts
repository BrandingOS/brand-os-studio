/**
 * Contact sheet for wordmarks: names × treatments in one face per row group.
 *   scripts/brand-bench.sh scripts/brand-bench/wordmarks.mts out.png [faces a-b] [names] [lockup]
 * A red label means the treatment did not suit the name and fell back to plain.
 * Accent pieces are drawn in red. With `lockup` as the third argument each cell
 * shows the horizontal and stacked lockups instead.
 */
import { drawWordmark, generateMarks, lockup } from '../../src/features/brand-director/marks/index';
import { SYMBOLS } from '../../src/features/brand-director/marks/symbols';
import { rng } from '../../src/features/brand-director/core/rng';
import { loadFaces } from '../../src/features/brand-director/core/typeset';
import { p, t, svgDoc, at } from '../../src/features/brand-director/core/svg';
import type { FaceUse, WordTreatment } from '../../src/features/brand-director/core/types';
import { NAMES, request } from './marks.mts';

const FACES: FaceUse[] = [
  ['Outfit', 600, 'as-is'], ['Fraunces', 600, 'as-is'], ['Familjen Grotesk', 600, 'lower'], ['Playfair Display', 700, 'as-is'],
  ['Hanken Grotesk', 800, 'upper'], ['DM Serif Display', 400, 'as-is'], ['Geist', 600, 'lower'], ['Bricolage Grotesque', 800, 'as-is'],
  ['Syne', 700, 'upper'], ['Cormorant Garamond', 600, 'upper'], ['Nunito', 800, 'lower'], ['Unbounded', 700, 'as-is'], ['Zilla Slab', 700, 'as-is'], ['Anton', 400, 'upper'],
].map(([family, weight, c]) => ({ family: family as string, weight: weight as number, case: c as FaceUse['case'], tracking: 0, leading: 1 }));
const WORDS = ['Kaafex', 'Moonwell', 'Olive & Thyme', 'Zipline', 'Hottfix', 'Juniper', 'Bright Dental', 'Raqm'];
const TREATMENTS: WordTreatment[] = ['plain', 'dot', 'slice', 'stencil', 'counter', 'shear', 'swap', 'join', 'soft'];

export default async (args: string[]) => {
  const fr = /^(\d+)-(\d+)$/.exec(args[0] ?? '0-3');
  const faces = FACES.slice(fr ? +fr[1] : 0, fr ? +fr[2] : 3);
  const names = (args[1] ? args[1].split(',').map(Number) : [0, 1, 3, 4]).map((i) => WORDS[i]);
  await loadFaces(faces);
  const cells: { svg: string; label: string }[] = [];
  const sym = SYMBOLS['spark'] ?? Object.values(SYMBOLS)[0];
  const symD = sym.draw({ mode: 'solid', stroke: 12, soft: 0.5 }).d;
  if (args[2] === 'lockup') {
    for (const face of faces) for (let i = 0; i < 6; i++) {
      const req = { ...request(i, [], { mode: 'solid', stroke: 10, soft: 0.6 }, 1), face };
      const m = generateMarks(req)[0];
      if (!m) continue;
      const w = drawWordmark(NAMES[i][0], face, 'plain', { rng: rng('x') });
      const h = lockup(m, w, 'horizontal'), s = lockup(m, w, 'stacked');
      const kh = Math.min(330 / h.width, 80 / h.height), ks = Math.min(200 / s.width, 110 / s.height);
      cells.push({ svg: svgDoc(340, 210, at(p(h.mark, '#b3261e') + t(h.word, '#111'), 5, 5, kh) + at(p(s.mark, '#b3261e') + t(s.word, '#111'), 5, 95, ks)), label: `${face.family} · ${m.family}` });
    }
    return { cells, cols: 4, cell: [340, 210] };
  }
  for (const face of faces) for (const name of names) for (const tr of TREATMENTS) {
    const t0 = performance.now();
    const w = drawWordmark(name, face, tr, { rng: rng('x'), angle: 24, symbol: symD });
    const ms = performance.now() - t0;
    const k = Math.min(150 / w.width, 0.3);
    const fell = w.treatment !== tr;
    cells.push({ svg: svgDoc(160, 50, at(t(w.d, '#111') + (w.accent ? t(w.accent, '#d92d20') : ''), 5, 38, k)), label: `${fell ? '✗ ' : ''}${tr} · ${face.family} ${ms.toFixed(0)}ms` });
  }
  return { cells, cols: 9, cell: [160, 50] };
};
