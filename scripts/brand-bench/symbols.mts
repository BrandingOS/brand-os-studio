/**
 * Contact sheet for the symbol library.
 *   scripts/brand-bench.sh scripts/brand-bench/symbols.mts out.png [from-to | id,id… | all] [soft] [stroke] [view]
 * view `detail` (default): per symbol — solid · line · solid fully soft, then the 48px, 24px and 16px tests.
 * view `set`: every symbol solid at one size, to judge the set as a set. `small`: the same at 48px. `line`: the set in line.
 */
import { SYMBOLS } from '../../src/features/brand-director/marks/symbols';
import { SYMBOL_IDS } from '../../src/features/brand-director/core/vocab';
import { p, svgDoc, at } from '../../src/features/brand-director/core/svg';

export default async (args: string[]) => {
  const sel = args[0] ?? 'all';
  const soft = args[1] ? +args[1] : 0.3;
  const sw = args[2] ? +args[2] : 9;
  const view = args[3] ?? 'detail';
  const all = [...SYMBOL_IDS] as string[];
  const range = /^(\d+)-(\d+)$/.exec(sel);
  const ids = sel === 'all' ? all : range ? all.slice(+range[1], +range[2]) : sel.split(',');
  if (view !== 'detail') {
    const size = view === 'small' ? 48 : 92;
    const cells = ids.map((id) => {
      const def = SYMBOLS[id];
      if (!def) return { svg: svgDoc(size, size, ''), label: `${id}?` };
      const sh = def.draw({ mode: view === 'line' ? 'line' : 'solid', stroke: sw, soft });
      return { svg: svgDoc(size, size, at(p(sh.d, '#111'), 0, 0, size / 100)), label: id };
    });
    return { cells, cols: view === 'small' ? 20 : 14, cell: [size + 6, size + 6] };
  }
  const cells = ids.map((id) => {
    const def = SYMBOLS[id];
    if (!def) return { svg: svgDoc(400, 118, ''), label: `${id} — MISSING` };
    try {
      const t0 = Date.now();
      const a = def.draw({ mode: 'solid', stroke: sw, soft });
      const b = def.draw({ mode: 'line', stroke: sw, soft });
      const c = def.draw({ mode: 'solid', stroke: 12, soft: 1 });
      const ms = Date.now() - t0;
      const bx = a.box;
      const mass = Math.round((a.area / (bx.w * bx.h)) * 100);
      const inner = at(p(a.d, '#111'), 4, 4, 1.1) + at(p(b.d, '#111'), 122, 4, 1.1) + at(p(c.d, '#1d4ed8'), 240, 14, 0.72)
        + at(p(a.d, '#111'), 322, 6, 0.48) + at(p(b.d, '#111'), 322, 62, 0.48) + at(p(a.d, '#111'), 374, 6, 0.24) + at(p(a.d, '#111'), 374, 36, 0.16);
      return { svg: svgDoc(400, 118, inner), label: `${id} · ${mass}% · ${Math.round(Math.max(bx.w, bx.h))} · parts ${a.parts} · pts ${a.anchors}/${b.anchors} · ${ms}ms` };
    } catch (e) {
      return { svg: svgDoc(400, 118, ''), label: `${id} — ERROR ${(e as Error).message}` };
    }
  });
  return { cells, cols: 3, cell: [400, 118] };
};
