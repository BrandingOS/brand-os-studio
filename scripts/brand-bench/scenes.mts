/**
 * Contact sheets for the scenes department.
 *   marks                         the fixture marks, lockups and couples
 *   devices <world> [wide|tall] [state]   all 18 device kinds on one world (calm area outlined)
 *   device <kind> [wide|tall]     one kind across every world and four states
 *   scene <id> [cellW]            one scene across every world
 *   world <world> [cellW]         every scene of one world, in presentation order
 *   full <world> <id>             one scene at full size
 *   stats                         bytes and milliseconds per scene, no picture
 */
import { loadWorlds } from './worlds-fixture';
import { DEVICE_KINDS, drawDevice } from '../../src/features/brand-director/scenes/device';
import { svgDoc } from '../../src/features/brand-director/core/svg';
import { markIn } from '../../src/features/brand-director/scenes/kit';
import type { DeviceKind, World } from '../../src/features/brand-director/core/types';

const pick = (worlds: World[], key: string): World => worlds.find((w) => w.id === key) ?? worlds[Number(key) || 0];
const scale = (svg: string, w: number, h: number) => svg.replace(/<svg ([^>]*?)width="[^"]*" height="[^"]*"/, `<svg $1width="${w}" height="${h}"`);

export default async (args: string[]) => {
  const worlds = await loadWorlds();
  const [mode = 'marks', a, b, c] = args;
  if (mode === 'marks') {
    const cells = worlds.flatMap((w) => w.palette.couples.slice(0, 5).map((cp, i) => ({
      svg: svgDoc(200, 200, `<rect width="200" height="200" fill="${cp.bg}"/>${markIn(w.mark, 40, 30, 120, 120, i % 2 ? cp.hi : cp.fg)}<rect x="20" y="170" width="60" height="14" fill="${cp.hi}"/><rect x="90" y="170" width="60" height="14" fill="${cp.lo}"/>${i === 4 ? `<path d="${w.mark.unit}" transform="translate(150 10) scale(0.4)" fill="${cp.fg}"/>` : ''}`),
      label: `${w.id} ${cp.id}`,
    })));
    return { cells, cols: 5, cell: [200, 200] };
  }
  const dev = (w: World, kind: DeviceKind, W: number, H: number, st: number) => {
    const world = { ...w, device: { ...w.device, kind } };
    const cp = w.palette.couples[0];
    const t0 = performance.now();
    const art = drawDevice({ world, w: W, h: H, couple: cp, state: st });
    const ms = performance.now() - t0;
    const cl = art.clear ? `<rect x="${art.clear.x}" y="${art.clear.y}" width="${art.clear.w}" height="${art.clear.h}" fill="none" stroke="${cp.fg}" stroke-width="3" stroke-dasharray="10 8"/>` : '';
    return { svg: svgDoc(W, H, `<rect width="${W}" height="${H}" fill="${cp.bg}"/>${art.svg}${cl}`, art.defs), label: `${kind} s${st} · ${Math.round(art.svg.length / 1024)}KB ${ms.toFixed(0)}ms` };
  };
  if (mode === 'devices') {
    const [W, H] = b === 'wide' ? [1600, 900] : [800, 1200];
    const cw = b === 'wide' ? 380 : 250;
    return { cells: DEVICE_KINDS.map((k) => { const x = dev(pick(worlds, a ?? '0'), k, W, H, Number(c) || 0); return { ...x, svg: scale(x.svg, cw, (cw * H) / W) }; }), cols: b === 'wide' ? 4 : 6, cell: [cw, (cw * H) / W] };
  }
  if (mode === 'device') {
    const [W, H] = b === 'wide' ? [1600, 900] : [800, 1200];
    const cw = b === 'wide' ? 300 : 190;
    return { cells: worlds.flatMap((w) => [0, 1, 2, 3].map((st) => { const x = dev(w, a as DeviceKind, W, H, st); return { ...x, svg: scale(x.svg, cw, (cw * H) / W), label: `${w.id} ${x.label}` }; })), cols: b === 'wide' ? 4 : 8, cell: [cw, (cw * H) / W] };
  }
  const { drawScene, allScenes, SCENE_IDS } = await import('../../src/features/brand-director/scenes/index');
  const timed = (w: World, id: string) => { const t0 = performance.now(); const s = drawScene(w, id); return { s, ms: performance.now() - t0 }; };
  if (mode === 'scene') {
    const cw = Number(b) || 500;
    const cells = worlds.map((w) => { const { s, ms } = timed(w, a); return { svg: scale(s.svg, cw, (cw * s.h) / s.w), label: `${w.id} · ${s.title} · ${Math.round(s.svg.length / 1024)}KB ${ms.toFixed(0)}ms`, h: (cw * s.h) / s.w }; });
    return { cells, cols: cells[0].h > cw ? 4 : 3, cell: [cw, Math.max(...cells.map((x) => x.h))] };
  }
  if (mode === 'real') {
    // real <scene id> [from-to] [cell width]: one scene for the six worlds of each real brief.
    const { BRIEFS } = await import('./briefs');
    const { readBrief } = await import('../../src/features/brand-director/brain/read');
    const { imagineWorlds } = await import('../../src/features/brand-director/brain/think');
    const one = /:(\d+)$/.exec(b ?? ''), m = /^(\d+)-(\d+)/.exec(b ?? '0-5'), cw = Number(c) || 250, cells: Array<{ svg: string; label: string }> = [];
    let ch = 0;
    for (let i = +(m?.[1] ?? 0); i < +(m?.[2] ?? 5) && i < BRIEFS.length; i++) {
      const [name, about, push] = BRIEFS[i];
      const ws = await imagineWorlds({ brief: readBrief({ name, about, push }), round: 0 });
      for (const w of one ? ws.slice(+one[1], +one[1] + 1) : ws.slice(0, 6)) { const { s, ms } = timed(w, a); ch = (cw * s.h) / s.w; cells.push({ svg: scale(s.svg, cw, ch), label: `${w.device.kind} · ${w.school} · ${Math.round(s.svg.length / 1024)}KB ${ms.toFixed(0)}ms` }); }
    }
    return { cells, cols: one ? 2 : 6, cell: [cw, ch], bg: '#dedbd5' };
  }
  if (mode === 'world') {
    const cw = Number(b) || 380;
    const cells = allScenes(pick(worlds, a ?? '0')).map((s) => ({ svg: scale(s.svg, s.w >= s.h ? cw : (cw * 0.72 * s.w) / s.h, s.w >= s.h ? (cw * s.h) / s.w : cw * 0.72), label: `${s.id} · ${s.note}` }));
    return { cells, cols: 4, cell: [cw, cw * 0.72], bg: '#dedbd5' };
  }
  if (mode === 'full') {
    const { s, ms } = timed(pick(worlds, a ?? '0'), b);
    const k = Math.min(1, 1500 / s.w);
    return { cells: [{ svg: scale(s.svg, s.w * k, s.h * k), label: `${s.id} ${Math.round(s.svg.length / 1024)}KB ${ms.toFixed(0)}ms` }], cols: 1, cell: [s.w * k, s.h * k] };
  }
  // stats
  for (const w of worlds) { for (const id of SCENE_IDS) timed(w, id); }
  let worst = '';
  for (const w of worlds) for (const id of SCENE_IDS) { const { s, ms } = timed(w, id); if (s.svg.length > 250_000 || ms > 50) worst += `${w.id}/${id} ${Math.round(s.svg.length / 1024)}KB ${ms.toFixed(0)}ms\n`; }
  console.log(worst || 'every scene under 300KB and 60ms');
  return { cells: [{ svg: svgDoc(10, 10, ''), label: 'stats' }], cols: 1, cell: [100, 20] };
};
