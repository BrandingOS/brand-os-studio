/**
 * The Director as a whole, on twenty real briefs. Taste is judged by eye on the
 * bench sheets; what is pinned here is what a customer would call broken: two
 * ideas that are the same idea, a promise the picture does not keep, a brand
 * that changes when you come back to it.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { BRIEFS } from '../../../../scripts/brand-bench/briefs';
import { leadRole } from '../brain/palette';
import { readBrief } from '../brain/read';
import { belongs, imagineWorlds, isHushed, keepsPromise, recolour, refine, reviewWorld } from '../brain/think';
import { setFontSource } from '../core/typeset';
import type { World } from '../core/types';

const read = ([name, about, push]: (typeof BRIEFS)[number]) => readBrief({ name, about, push });
const all: World[][] = [];

beforeAll(async () => {
  setFontSource(async (f) => {
    const b = await readFile(path.resolve('public/brand-fonts', f));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  });
  for (const b of BRIEFS) all.push(await imagineWorlds({ brief: read(b) }));
}, 240_000);

describe('a wall of six', () => {
  it('is six different brands, for every brief', () => {
    for (const wall of all) {
      const name = wall[0]?.brief.name;
      expect(wall, name).toHaveLength(6);
      for (const part of [(w: World) => w.mark.d, (w: World) => w.idea.title, (w: World) => w.school, (w: World) => w.type.display.family, (w: World) => w.device.kind])
        expect(new Set(wall.map(part)).size, `${name}: ${part}`).toBeGreaterThanOrEqual(5);
    }
  });

  it('passes its own critic and draws what it promised', () => {
    for (const w of all.flat()) {
      expect(reviewWorld(w).problems, `${w.brief.name} ${w.idea.title}`).toEqual([]);
      expect(keepsPromise(w.idea, w.mark), `${w.brief.name} ${w.idea.title}`).toBe(true);
    }
  });

  it('wears no picture from somebody else’s trade', () => {
    for (const w of all.flat()) for (const x of [w.idea.symbol, w.idea.partner]) if (x) expect(belongs(x, w.idea, w.brief), `${w.brief.name}: ${x}`).toBe(true);
  });

  it('keeps its voice down for a discreet brand', () => {
    const law = all[6];
    expect(isHushed(law[0].brief)).toBe(true);
    for (const w of law) expect(['loud-trio', 'spectrum', 'electric-mono', 'primary-charcoal']).not.toContain(w.palette.structure);
    for (const w of all.flat()) if (w.idea.concept === 'night') expect(['night-scale', 'heritage-metal', 'dark-acid']).toContain(w.palette.structure);
  });

  it('describes geometry by what was drawn', () => {
    const plain = all.flat().filter((w) => w.idea.source === 'abstract');
    expect(plain.length).toBeGreaterThan(8);
    for (const w of plain) expect(w.idea.line.toLowerCase()).toContain(w.mark.idea.replace(/\.$/, '').toLowerCase());
  });

  it('only names a leading colour that leads', () => {
    for (const w of all.flat()) {
      const said = w.why.map((l) => /Leading with ([\w ]+?) makes/.exec(l)?.[1]).find(Boolean);
      if (said) expect(said).toBe(w.palette.names[leadRole(w.palette)].toLowerCase());
    }
  });

  it('is the same wall tomorrow, and a different one when asked for six more', async () => {
    const brief = read(BRIEFS[3]);
    const again = await imagineWorlds({ brief });
    expect(again.map((w) => [w.mark.d, w.palette, w.voice.tagline])).toEqual(all[3].map((w) => [w.mark.d, w.palette, w.voice.tagline]));
    const more = await imagineWorlds({ brief, round: 1, seen: again });
    expect(more).toHaveLength(6);
    const marks = new Set(again.map((w) => w.mark.d));
    expect(more.filter((w) => marks.has(w.mark.d))).toEqual([]);
  }, 60_000);
});

describe('changing one part', () => {
  it('leaves the others alone', async () => {
    const w = all[0][0];
    const colour = await refine(w, 'colour', 1);
    expect(colour.palette).not.toEqual(w.palette);
    expect([colour.mark.d, colour.type, colour.device.kind]).toEqual([w.mark.d, w.type, w.device.kind]);
    const type = await refine(w, 'type', 1);
    expect(type.type).not.toEqual(w.type);
    expect([type.mark.d, type.palette]).toEqual([w.mark.d, w.palette]);
    const device = await refine(w, 'device', 1);
    expect(device.device.kind).not.toBe(w.device.kind);
    const mark = await refine(w, 'mark', 1);
    expect(mark.mark.d).not.toBe(w.mark.d);
    expect(mark.palette).toEqual(w.palette);
  }, 60_000);

  it('takes the owner’s own colour and still reads', () => {
    for (const hex of ['#ffff00', '#101010', '#777777', '#ff0055']) {
      const w = recolour(all[4][0], 'brand', hex);
      expect(w.palette.brand.toLowerCase()).toBe(hex);
      expect(reviewWorld(w).problems, hex).toEqual([]);
    }
  });
});
