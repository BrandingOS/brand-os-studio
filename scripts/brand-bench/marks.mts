/**
 * Contact sheets for the mark families.
 *   scripts/brand-bench.sh scripts/brand-bench/marks.mts out.png [mode] [families|all] [style] [names]
 *   mode   best  one cell per family × name: the best candidate (default)
 *          all   every variant of the chosen families for the chosen names
 *          gen   what generateMarks returns, in order, with timing
 *   style  solid | line | hard | soft   (default solid)
 *   names  comma-separated indexes into NAMES, or a range a-b
 * Each cell: the mark, then 32px, 16px, and reversed.
 */
import { generateMarks, proposeMarks, type Candidate } from '../../src/features/brand-director/marks/index';
import { ALL_FAMILIES } from '../../src/features/brand-director/marks/families';
import { p, svgDoc, at } from '../../src/features/brand-director/core/svg';
import type { MarkRequest, DrawStyle } from '../../src/features/brand-director/core/contracts';
import type { Brief, Idea, MarkFamily, Mark } from '../../src/features/brand-director/core/types';

export const NAMES: Array<[name: string, sector: string, concept: string, symbol: string]> = [
  ['Kaafex', 'software', 'speed', 'bolt'], ['Moonwell', 'hotel', 'calm', 'moon'], ['Raqm', 'design-studio', 'precision', 'pencil'],
  ['Olive & Thyme', 'restaurant', 'nature', 'olive'], ['Bright Dental', 'dental', 'care', 'tooth'], ['Hazel', 'bakery', 'warmth', 'bread'],
  ['Zipline', 'logistics', 'journey', 'arrow'], ['Sunday', 'coffee', 'patience', 'cup'], ['قهوة', 'coffee', 'warmth', 'bean'],
  ['7Hills', 'real-estate', 'place', 'mountain'], ['Verde', 'farm', 'growth', 'sprout'], ['Atlas Works', 'construction', 'building', 'brick'],
  ['Unity Credit', 'fintech', 'trust', 'shield'], ['Glow', 'beauty', 'light', 'spark'], ['Echo Park', 'music', 'voice', 'sound'], ['Xylo', 'games', 'play', 'puzzle'],
  ['Juniper', 'flowers', 'beauty', 'flower'], ['Cobalt', 'data', 'layers', 'stack'], ['Dune', 'travel', 'journey', 'compass'], ['Tidal', 'energy', 'flow', 'wave'],
  ['Wren', 'publishing', 'knowledge', 'bird'], ['Fable', 'kids', 'joy', 'star'], ['Iris', 'ai', 'focus', 'eye'], ['Yonder', 'travel', 'discovery', 'path'],
  ['Pine Lodge', 'hotel', 'home', 'tree'], ['Noor', 'education', 'light', 'lamp'], ['Lumen', 'energy', 'light', 'bulb'], ['Quill', 'publishing', 'craft', 'feather'],
];
const SECOND = ['protection', 'home', 'craft', 'care', 'trust', 'nature', 'growth', 'warmth', 'light', 'knowledge'];
const STYLES: Record<string, DrawStyle> = {
  solid: { mode: 'solid', stroke: 10, soft: 0.6 }, line: { mode: 'line', stroke: 10, soft: 0.8 },
  hard: { mode: 'solid', stroke: 12, soft: 0 }, soft8: { mode: 'solid', stroke: 10, soft: 0.8 }, line0: { mode: 'line', stroke: 10, soft: 0 }, soft: { mode: 'solid', stroke: 9, soft: 1 }, linehard: { mode: 'line', stroke: 9, soft: 0.1 },
};

export function request(i: number, families: MarkFamily[], style: DrawStyle, count = 6, seed = 's1'): MarkRequest {
  const [name, sector, concept, symbol] = NAMES[i];
  const words = name.split(/[\s&]+/).filter(Boolean);
  const initials = words.map((w) => w[0].toUpperCase()).slice(0, 2).join('');
  const brief: Brief = {
    name, about: '', script: /[؀-ۿ]/.test(name) ? 'arabic' : 'latin', push: 1, sector, personality: [],
    truths: [{ concept, weight: 1, from: 'words' }, { concept: SECOND[i % SECOND.length], weight: 0.6, from: 'sector' }], feel: { energy: 0, gravity: 0, order: 0, era: 0, rank: 0 },
    nameTraits: { words, initials, letters: name.length, hasRound: /o/i.test(name), hasDot: /[ij]/.test(name), symbols: [] },
  };
  const idea: Idea = { id: 'i', source: 'truth', title: '', line: '', concept, symbol, levels: { mark: 'm', device: 'd', layout: 'l', look: 'k', voice: 'v' } };
  return { brief, idea, families, style, face: { family: 'Outfit', weight: 600, case: 'as-is', tracking: 0, leading: 1 }, seed: `${seed}/${name}`, count };
}

export function cellSvg(m: Mark, bad = false): string {
  const ink = bad ? '#b3261e' : '#111';
  const sm = m.small ?? m.d;
  return svgDoc(170, 104,
    at(p(m.d, ink), 2, 2, 1) +
    at(p(m.d, ink), 110, 4, 0.32) + at(p(sm, ink), 150, 12, 0.16) +
    `<rect x="108" y="46" width="56" height="56" fill="#111"/>` + at(p(m.d, '#fff'), 118, 56, 0.36));
}

export default async (args: string[]) => {
  const mode = args[0] ?? 'best';
  const fams = (!args[1] || args[1] === 'all' ? ALL_FAMILIES : args[1].split(',')) as MarkFamily[];
  const style = STYLES[args[2] ?? 'solid'] ?? STYLES.solid;
  const range = /^(\d+)-(\d+)$/.exec(args[3] ?? '0-8');
  const idx = range ? Array.from({ length: +range[2] - +range[1] }, (_, k) => +range[1] + k) : (args[3] ?? '').split(',').map(Number);
  const cells: { svg: string; label: string }[] = [];
  const label = (c: Candidate) => `${c.mark.family}/${c.key} ${c.report.score.toFixed(2)}${c.report.pass ? '' : ' ✗ ' + c.report.problems.join(' ')} — ${c.mark.idea}`;
  if (mode === 'gen') {
    for (const i of idx) {
      const req = request(i, fams.length === ALL_FAMILIES.length ? ALL_FAMILIES : fams, style, 6);
      generateMarks(req);
      const t0 = performance.now();
      const marks = generateMarks({ ...req, seed: req.seed + 'b' });
      const ms = performance.now() - t0;
      for (let k = 0; k < 6; k++) {
        const m = marks[k];
        cells.push(m ? { svg: cellSvg(m), label: `${k ? '' : `${NAMES[i][0]} ${ms.toFixed(0)}ms · `}${m.family} — ${m.idea}` } : { svg: svgDoc(170, 104, ''), label: k ? '' : `${NAMES[i][0]} ${ms.toFixed(0)}ms — none` });
      }
    }
    return { cells, cols: 6, cell: [170, 104] };
  }
  if (mode === 'all') {
    for (const f of fams) for (const i of idx) {
      for (const c of proposeMarks(request(i, [f], style))) cells.push({ svg: cellSvg(c.mark, !c.report.pass), label: `${NAMES[i][0]} · ${label(c)}` });
    }
    return { cells, cols: 8, cell: [170, 104] };
  }
  for (const f of fams) for (const i of idx) {
    const all = proposeMarks(request(i, [f], style));
    const ok = all.filter((c) => c.report.pass).sort((a, b) => b.rank - a.rank);
    const c = ok[0] ?? all[0];
    cells.push(c ? { svg: cellSvg(c.mark, !c.report.pass), label: `${NAMES[i][0]} · ${label(c)} (${ok.length}/${all.length})` } : { svg: svgDoc(170, 104, ''), label: `${NAMES[i][0]} · ${f} — nothing` });
  }
  return { cells, cols: idx.length, cell: [170, 104] };
};
