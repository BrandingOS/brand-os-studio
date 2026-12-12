/**
 * The whole engine, on real briefs.
 *   wall <i> [round]      six worlds: cover + poster + first place, per world
 *   covers [from-to]      the six covers of each brief, one row per brief
 *   marks [from-to]       the six lockups of each brief
 *   world <i> <n>         every scene of one world
 *   text [from-to]        prints ideas, reasons and lines
 */
import { BRIEFS } from './briefs';
import { readBrief } from '../../src/features/brand-director/brain/read';
import { imagineWorlds } from '../../src/features/brand-director/brain/think';
import { drawScene, heroIds, sceneMeta } from '../../src/features/brand-director/scenes';
import { logoSvg } from '../../src/features/brand-director/export/logoFiles';
import { at, box, svgDoc } from '../../src/features/brand-director/core/svg';
import type { World } from '../../src/features/brand-director/core/types';

const worldsOf = async (i: number, round = 0): Promise<World[]> => {
  const [name, about, push] = BRIEFS[i];
  const t = performance.now();
  const brief = readBrief({ name, about, push });
  const ws = await imagineWorlds({ brief, round });
  console.log(`${name}: ${ws.length} worlds, ${Math.round(performance.now() - t)}ms, ${brief.sector}, ${brief.truths.map((x) => `${x.concept}${x.evidence ? `“${x.evidence}”` : ''}`).join(' ')}`);
  return ws;
};
const range = (s?: string) => { const m = /^(\d+)-(\d+)$/.exec(s ?? ''); const all = BRIEFS.map((_, i) => i); return m ? all.slice(+m[1], +m[2]) : all; };
const cell = (w: World) => `${w.idea.title} · ${w.school} · ${w.mark.family}${w.mark.symbol ? `/${w.mark.symbol}` : ''} · ${w.device.kind} · ${w.palette.structure}`;
const size = (svg: string, w: number, h: number) => svg.replace(/<svg ([^>]*?)width="[^"]*" height="[^"]*"/, `<svg $1width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"`);
const logo = (w: World, W: number, H: number) => {
  const c = w.palette.couples[0], f = logoSvg(w, 'horizontal', c.fg), k = Math.min((W * 0.74) / f.w, (H * 0.36) / f.h);
  return svgDoc(W, H, box(0, 0, W, H, c.bg) + at(f.svg.replace(/width="[^"]+" height="[^"]+"/, `width="${f.w}" height="${f.h}"`), (W - f.w * k) / 2, (H - f.h * k) / 2, k));
};

export default async (args: string[]) => {
  const [mode = 'covers', a, b] = args;
  if (mode === 'wall') {
    const ws = await worldsOf(+a, +(b ?? 0));
    return { cols: 4, cell: [380, 250], cells: ws.flatMap((w) => [{ svg: logo(w, 380, 250), label: cell(w) }, ...heroIds(w).map((id) => ({ svg: size(drawScene(w, id).svg, 380, 250), label: id }))]) };
  }
  if (mode === 'world') {
    const w = (await worldsOf(+a))[+(b ?? 0)];
    console.log(JSON.stringify({ idea: w.idea, why: w.why, voice: w.voice }, null, 1));
    return { cols: 4, cell: [390, 270], cells: sceneMeta(w).map((m) => ({ svg: size(drawScene(w, m.id).svg, 390, 270), label: `${m.id} · ${m.note}` })) };
  }
  const cells: Array<{ svg: string; label: string }> = [];
  for (const i of range(a)) {
    const ws = await worldsOf(i);
    if (mode === 'text') for (const w of ws) console.log(`  ▸ ${w.idea.title} — ${w.idea.line}\n    mark: ${w.mark.idea}\n    why: ${w.why.join(' | ')}\n    ${w.voice.tagline} / ${w.voice.headlines.slice(0, 4).join(' / ')}`);
    for (let n = 0; n < 6; n++) cells.push(ws[n] ? { svg: mode === 'covers' ? size(drawScene(ws[n], 'hero').svg, 256, 144) : logo(ws[n], 256, 144), label: cell(ws[n]) } : { svg: svgDoc(256, 144, ''), label: '—' });
  }
  return { cells, cols: 6, cell: [256, 144] };
};
