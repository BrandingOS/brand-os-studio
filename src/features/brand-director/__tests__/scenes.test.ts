/**
 * Scenes are judged by eye on the bench; these tests pin what a picture
 * cannot show reliably: every scene draws for every kind of brand (a long
 * name, a two-letter name, an Arabic name), stays self-contained and small,
 * and the list the UI lays out from matches what is actually drawn.
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';

// Paper.js asks for a 2D context once, when it loads, and jsdom has none.
// core/paperEnv covers that, but restores the canvas on a timer, and Vitest
// loads modules asynchronously, so the timer can fire first. Held here instead.
vi.hoisted(() => {
  const proto = (globalThis as unknown as { HTMLCanvasElement?: { prototype: { getContext: unknown } } }).HTMLCanvasElement?.prototype;
  const ctx: unknown = new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => undefined), set: () => true });
  if (proto) proto.getContext = () => ctx;
});
import { contrast } from '../core/color';
import type { DeviceKind, World } from '../core/types';
import { fitBlock, hasArabic, setFontSource, setLine } from '../core/typeset';
import { DEVICE_KINDS, SCENE_IDS, allScenes, drawDevice, drawScene, heroIds, heroScenes, sceneMeta } from '../scenes';
import { billboardArchetype, packKind, screenKind, signKind, worldPlan } from '../scenes/inworld';
import { coverKind, hero, type Cover } from '../scenes/flat';
import { Painter, cp, quickFit, slim, tidy } from '../scenes/kit';
import { device, posterPlan, schoolKey } from '../scenes/layouts';
import { loadWorlds } from '../../../../scripts/brand-bench/worlds-fixture';

let worlds: World[] = [];
const drawn = new Map<string, string>();
const svgOf = (w: World, id: string): string => {
  const key = `${w.id}/${id}`;
  if (!drawn.has(key)) drawn.set(key, drawScene(w, id).svg);
  return drawn.get(key) as string;
};

beforeAll(async () => {
  setFontSource(async (file) => {
    const b = await readFile(resolve(process.cwd(), 'public/brand-fonts', file));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  });
  worlds = await loadWorlds();
}, 60_000);

describe('fixture worlds', () => {
  it('cover a long name, a two-letter name and an Arabic name', () => {
    const names = worlds.map((w) => w.brief.name);
    expect(names.some((n) => n.length >= 18)).toBe(true);
    expect(names.some((n) => n.length === 2)).toBe(true);
    expect(names.some(hasArabic)).toBe(true);
  });
  it('have five readable colour couples each', () => {
    for (const w of worlds) {
      expect(w.palette.couples.length).toBeGreaterThanOrEqual(5);
      for (const c of w.palette.couples) expect(contrast(c.fg, c.bg), `${w.id} ${c.id}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('drawDevice', () => {
  it('draws all eighteen kinds, each with a calm area inside the canvas', () => {
    expect(DEVICE_KINDS).toHaveLength(18);
    for (const w of worlds.slice(0, 3)) {
      for (const kind of DEVICE_KINDS) {
        for (const [W, H] of [[1000, 1500], [1600, 900]]) {
          const world = { ...w, device: { ...w.device, kind: kind as DeviceKind } };
          const art = drawDevice({ world, w: W, h: H, couple: w.palette.couples[0], state: 1 });
          expect(art.svg.length, `${w.id} ${kind}`).toBeGreaterThan(40);
          expect(art.svg).not.toMatch(/NaN|undefined|Infinity/);
          const c = art.clear;
          expect(c, `${kind} names a calm area`).toBeTruthy();
          if (!c) continue;
          expect(c.x).toBeGreaterThanOrEqual(0);
          expect(c.y).toBeGreaterThanOrEqual(0);
          expect(c.x + c.w).toBeLessThanOrEqual(W + 0.5);
          expect(c.y + c.h).toBeLessThanOrEqual(H + 0.5);
          expect(c.w * c.h).toBeGreaterThan(W * H * 0.08);
        }
      }
    }
  });
  it('gives different kinds different drawings, and different states different crops', () => {
    const w = worlds[1];
    const of = (kind: string, state: number) => drawDevice({ world: { ...w, device: { ...w.device, kind: kind as DeviceKind } }, w: 1000, h: 1500, couple: w.palette.couples[0], state }).svg.replace(/id="[^"]*"|url\(#[^)]*\)|href="#[^"]*"/g, '');
    expect(new Set(DEVICE_KINDS.map((k) => of(k, 0))).size).toBe(18);
    expect(of(w.device.kind, 0)).not.toBe(of(w.device.kind, 1));
  });
});

describe('scenes', () => {
  it('draws every scene for every world as a complete, self-contained picture', () => {
    for (const w of worlds) {
      for (const id of SCENE_IDS) {
        const svg = svgOf(w, id), tag = `${w.id}/${id}`;
        expect(svg.startsWith('<svg'), tag).toBe(true);
        expect(svg.trimEnd().endsWith('</svg>'), tag).toBe(true);
        // Type is outlines: no live text, no font to load, nothing fetched.
        expect(svg, tag).not.toMatch(/<text|<image|<foreignObject|font-family|@import|https?:\/\/(?!www\.w3\.org)/);
        expect(svg, tag).not.toMatch(/NaN|undefined|Infinity/);
        expect(svg.length, `${tag} size`).toBeLessThan(400_000);
        // Every reference resolves inside the file, and no id is defined twice.
        const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
        expect(new Set(ids).size, `${tag} ids are unique`).toBe(ids.length);
        const have = new Set(ids);
        for (const m of svg.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)) expect(have.has(m[1] ?? m[2]), `${tag} #${m[1] ?? m[2]}`).toBe(true);
      }
    }
  });
  it('uses the brand only in its own colours', () => {
    // Flat boards have no "world" to shade, so every fill must come from the palette.
    for (const w of worlds) {
      const own = new Set<string>();
      for (const c of w.palette.couples) [c.bg, c.fg, c.hi, c.lo].forEach((h) => own.add(h.toLowerCase()));
      [w.palette.brand, w.palette.second, w.palette.accent, w.palette.paper, w.palette.ink].forEach((h) => h && own.add(h.toLowerCase()));
      for (const id of ['hero', 'poster-a', 'poster-b', 'poster-c', 'lockups']) {
        const fills = [...svgOf(w, id).matchAll(/(?:fill|stroke|stop-color)="(#[0-9a-fA-F]{3,8})"/g)].map((m) => m[1].toLowerCase());
        for (const f of fills) expect(own.has(f), `${w.id}/${id} uses ${f}`).toBe(true);
      }
    }
  });
  it('is the same picture every time', () => {
    const w = worlds[2];
    const strip = (s: string) => s.replace(/id="[^"]*"|url\(#[^)]*\)|href="#[^"]*"/g, '');
    for (const id of ['hero', 'poster-b', 'social-set', 'cards', 'signage']) expect(strip(drawScene(w, id).svg)).toBe(strip(drawScene(w, id).svg));
  });
  it('draws a scene quickly', () => {
    const w = worlds[0];
    for (const id of SCENE_IDS) drawScene(w, id);
    for (const id of SCENE_IDS) {
      let best = Infinity;
      for (let i = 0; i < 3; i++) { const t = performance.now(); drawScene(w, id); best = Math.min(best, performance.now() - t); }
      expect(best, id).toBeLessThan(120); // the budget; ~70ms at worst on the bench
    }
  });
  it('throws on a scene it does not know', () => {
    expect(() => drawScene(worlds[0], 'nope')).toThrow();
  });
});

describe('the set a brand is shown with', () => {
  it('is twelve to fourteen scenes, listed without drawing in the order they are drawn', () => {
    for (const w of worlds) {
      const meta = sceneMeta(w), all = allScenes(w);
      expect(all.length).toBeGreaterThanOrEqual(12);
      expect(all.length).toBeLessThanOrEqual(14);
      expect(meta.map((m) => m.id)).toEqual(all.map((s) => s.id));
      meta.forEach((m, i) => {
        expect([m.w, m.h, m.title, m.note]).toEqual([all[i].w, all[i].h, all[i].title, all[i].note]);
        expect(all[i].svg).toContain(`viewBox="0 0 ${m.w} ${m.h}"`);
        expect(m.title.length).toBeGreaterThan(0);
      });
      expect(new Set(meta.map((m) => m.id)).size).toBe(meta.length);
      expect(meta[0].id).toBe('hero');
      expect(meta.filter((m) => m.group === 'world').map((m) => m.id).sort()).toEqual([...worldPlan(w)].sort());
    }
  });
  it('opens with three scenes: the cover, a poster and the most telling object', () => {
    for (const w of worlds) {
      const ids = heroIds(w);
      expect(ids).toHaveLength(3);
      expect(new Set(ids).size).toBe(3);
      expect(ids[2]).toBe(worldPlan(w)[0]);
      ids.forEach((id) => expect(SCENE_IDS).toContain(id));
    }
    expect(heroScenes(worlds[0]).map((s) => s.id)).toEqual(heroIds(worlds[0]));
  });
  it('never repeats a layout from one poster to the next, the billboard included', () => {
    for (const w of worlds) {
      const [a, b, c] = posterPlan(w.school, w.device.kind), bb = billboardArchetype(w);
      expect(new Set([a, b, c]).size).toBe(3);
      expect([a, b, c]).not.toContain(bb);
    }
  });
  it('picks objects by trade', () => {
    expect(packKind('coffee')).toBe('cup');
    expect(packKind('bakery')).toBe('box');
    expect(screenKind('bank')).toBe('money');
    expect(screenKind('dental')).toBe('book');
    expect(signKind('law')).toBe('lobby');
    expect(signKind('coffee')).toBe('shopfront');
    expect(worldPlan({ ...worlds[0], brief: { ...worlds[0].brief, sector: 'something-new' } })).toHaveLength(4);
  });
});

describe('slim', () => {
  it('keeps an outline where it was, in fewer characters', () => {
    const d = 'M10.123 20.456L30.789 20.456L30.789 40.111Q20.5 45.25 10.123 40.111Z';
    const s = slim(d, 2);
    expect(s.length).toBeLessThan(d.length);
    expect(s).toBe('M10.12 20.46l20.67 0l0 19.65q-10.29 5.14-20.67 0z');
    expect(slim('M0 0L0 0L5 5Z', 1)).toBe('M0 0l5 5z');
  });
});

describe('clear space for the name', () => {
  const COVERS: Cover[] = ['side', 'split', 'banner', 'lockup', 'plate', 'foot', 'crown'];
  const withKind = (w: World, kind: DeviceKind): World => ({ ...w, device: { ...w.device, kind } });

  it('cuts the calm area out of every device, so no ink can sit under words placed there', () => {
    for (const w of worlds)
      for (const kind of DEVICE_KINDS) {
        const P = new Painter(withKind(w, kind), 1600, 900, 'calm');
        const d = device(P, cp(w, 0), 0);
        const cut = /<path clip-rule="evenodd" d="([^"]+)"/.exec(P.defs.join(''))?.[1] ?? '';
        expect(cut, `${w.id}/${kind}`).not.toBe('');
        const holes = cut.split('Z').filter(Boolean);
        if (kind === 'gradient') { expect(holes.length).toBe(1); continue; } // a soft wash is allowed under words
        expect(holes.length, `${w.id}/${kind}`).toBe(2);
        const [hx, hy, hx2, hy2] = (holes[1].match(/-?[\d.]+/g) ?? []).map(Number);
        // The hole is at least the calm area (it is padded); across, it is the same width wherever it was mirrored to.
        expect(hx2 - hx, `${w.id}/${kind} width`).toBeGreaterThanOrEqual(d.clear.w);
        expect(hy, `${w.id}/${kind} top`).toBeLessThanOrEqual(d.clear.y);
        expect(hy2, `${w.id}/${kind} foot`).toBeGreaterThanOrEqual(d.clear.y + d.clear.h);
        expect(d.clear.w * d.clear.h, `${w.id}/${kind} area`).toBeGreaterThan(1600 * 900 * 0.06);
      }
  });

  it('draws every cover composition for every world, and spreads them across brands', () => {
    for (const w of worlds)
      for (const c of COVERS) {
        const h = hero(w, c);
        expect(h.body.length, `${w.id}/${c}`).toBeGreaterThan(500);
        expect(h.body, `${w.id}/${c}`).not.toMatch(/NaN|undefined/);
      }
    const seen = new Set<string>();
    for (let i = 0; i < 80; i++) seen.add(coverKind({ ...worlds[i % worlds.length], seed: `seed-${i}` }));
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });

  it('reads a school by its name however it is written', () => {
    expect(schoolKey('Stripe Heritage Retail')).toBe(schoolKey('stripe-heritage'));
    expect(schoolKey('Apothecary Botanic')).toBe(schoolKey('apothecary'));
    expect(posterPlan('Dark Precision', 'lines')).toEqual(posterPlan('dark-precision', 'lines'));
  });
});

describe('fitting text', () => {
  it('chooses what the type department chooses, and never overflows the box', () => {
    for (const w of worlds)
      for (const text of [w.voice.tagline, ...w.voice.headlines.slice(0, 3)]) {
        const t = tidy(w.type.display, text);
        for (const box of [{ x: 0, y: 0, w: 900, h: 300 }, { x: 40, y: 10, w: 400, h: 700 }]) {
          const a = quickFit(w.type.display, t, { ...box, maxLines: 4 }), b = fitBlock(w.type.display, t, { ...box, maxLines: 4 });
          expect(a.width, `${w.id}: ${text}`).toBeLessThanOrEqual(box.w * 1.006);
          expect(a.height, `${w.id}: ${text}`).toBeLessThanOrEqual(box.h * 1.006);
          expect(Math.abs(a.size - b.size) / b.size, `${w.id}: ${text}`).toBeLessThan(0.06);
        }
      }
  });
  it('leaves Latin text alone and drops only what an Arabic face cannot draw', () => {
    const latin = worlds[0];
    expect(tidy(latin.type.display, 'Good things take time.')).toBe('Good things take time.');
    const ar = worlds.find((w) => hasArabic(w.brief.name)) as World;
    const out = tidy(ar.type.display, `${ar.brief.name}.`);
    expect(out.startsWith(ar.brief.name)).toBe(true);
  });
});

describe('an Arabic line with a number in it', () => {
  it('puts the number on the left, still reading left to right', () => {
    const face = (worlds.find((w) => hasArabic(w.brief.name)) as World).type.text;
    const line = setLine(face, 'رقم ٠١', 100), digits = setLine(face, '٠١', 100);
    expect(digits.glyphs.length).toBe(2);
    expect(line.glyphs.slice(0, 2).map((g) => g.d)).toEqual(digits.glyphs.map((g) => g.d));
    expect(line.width).toBeGreaterThan(digits.width * 1.5);
  });
});
