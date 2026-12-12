/**
 * The marks department's promises, checked without a browser: every family
 * draws, every letter has a mark, a name with no Latin initial still gets
 * marks, the same request draws the same marks, and the critic refuses the
 * things it exists to refuse.
 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DrawStyle, MarkRequest } from '../core/contracts';
import { circle, merge, rect, ring } from '../core/geo';
import { rng } from '../core/rng';
import { loadFaces, setFontSource } from '../core/typeset';
import type { Brief, FaceUse, Idea, Mark, MarkFamily, WordTreatment } from '../core/types';
import { inspectMark, turning } from '../marks/critic';
import { ALL_FAMILIES } from '../marks/families';
import { drawWordmark, generateMarks, lockup, proposeMarks } from '../marks/index';
import { drawLetter, LETTER_SYSTEMS } from '../marks/letters';
import { pathBox } from '../marks/pathData';

const FACE: FaceUse = { family: 'Outfit', weight: 600, case: 'as-is', tracking: 0, leading: 1 };
const SOLID: DrawStyle = { mode: 'solid', stroke: 10, soft: 0.6 };
const LINE: DrawStyle = { mode: 'line', stroke: 10, soft: 0.8 };

function request(name: string, families: MarkFamily[], style = SOLID, symbol = 'spark', count = 6): MarkRequest {
  const words = name.split(/\s+/);
  const brief = {
    name, about: '', script: 'latin', push: 1, sector: 'software', personality: [],
    truths: [{ concept: 'growth', weight: 1, from: 'words' }], feel: { energy: 0, gravity: 0, order: 0, era: 0, rank: 0 },
    nameTraits: { words, initials: words.map((w) => w[0].toUpperCase()).slice(0, 2).join(''), letters: name.length, hasRound: false, hasDot: false, symbols: [] },
  } as unknown as Brief;
  const idea = { id: 'i', source: 'truth', title: '', line: '', concept: 'growth', symbol, levels: { mark: '', device: '', layout: '', look: '', voice: '' } } as unknown as Idea;
  return { brief, idea, families, style, face: FACE, seed: `t/${name}`, count };
}
const bare = (d: string, family: MarkFamily = 'picture'): Mark => ({ id: 'x', family, d, idea: '', unit: d, angle: 0, round: 0, weight: 0.1, width: 100, height: 100 });

beforeAll(async () => {
  setFontSource(async (file) => {
    const b = await readFile(resolve(process.cwd(), 'public/brand-fonts', file));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  });
  await loadFaces([FACE, { family: 'Fraunces', weight: 600 }]);
});

describe('letters', () => {
  it('draws A–Z in every system, standing 100 tall', () => {
    for (const system of LETTER_SYSTEMS) {
      for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
        const l = drawLetter(ch, system, { weight: 0.5, soft: 0.6 });
        expect(l, `${system} ${ch}`).toBeTruthy();
        const b = l!.shape.box;
        expect(b.h, `${system} ${ch} height`).toBeGreaterThan(96);
        expect(b.h).toBeLessThan(104);
        expect(l!.shape.area).toBeGreaterThan(500);
      }
    }
  });
  it('declines what is not a letter', () => {
    expect(drawLetter('7', 'block')).toBeNull();
    expect(drawLetter('ق', 'stroke')).toBeNull();
  });
});

describe('families', () => {
  it.each(ALL_FAMILIES)('%s draws a passing mark with a true sentence and a unit', (family) => {
    const all = [...proposeMarks(request('Kaafex Nord', [family])), ...proposeMarks(request('Olive', [family], LINE, 'leaf'))];
    const ok = all.filter((c) => c.report.pass);
    expect(ok.length, `${family}: ${all.map((c) => c.report.problems.join(',')).join(' | ')}`).toBeGreaterThan(0);
    for (const c of all) {
      expect(c.mark.family).toBe(family);
      expect(c.mark.idea).toMatch(/^[A-Z].*\.$/);
      expect(c.mark.unit.length).toBeGreaterThan(8);
      const b = pathBox(c.mark.d);
      expect(Math.max(b.w, b.h)).toBeGreaterThan(99);
      expect(Math.max(b.w, b.h)).toBeLessThan(101);
      expect(b.x).toBeGreaterThan(-1);
      expect(b.y).toBeGreaterThan(-1);
    }
  });
});

describe('generateMarks', () => {
  it('returns marks for every initial', () => {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      const marks = generateMarks(request(`${ch}ando`, ['initial', 'cut', 'seal', 'blob', 'grid'], SOLID, 'spark', 4));
      expect(marks.length, ch).toBeGreaterThanOrEqual(3);
      expect(marks.some((m) => m.letter === ch), ch).toBe(true);
    }
  });
  it('still draws for names that start with a digit or an Arabic letter', () => {
    for (const name of ['7Hills', 'قهوة', '360 Lab']) {
      const marks = generateMarks(request(name, ALL_FAMILIES));
      expect(marks.length, name).toBe(6);
      expect(marks.every((m) => !m.letter), name).toBe(true);
    }
  });
  it('is deterministic, varied, and fast', () => {
    const req = request('Moonwell', ALL_FAMILIES);
    const a = generateMarks(req);
    const t0 = performance.now();
    const b = generateMarks(req);
    const ms = performance.now() - t0;
    expect(b.map((m) => m.d)).toEqual(a.map((m) => m.d));
    expect(new Set(a.map((m) => m.family)).size).toBeGreaterThanOrEqual(5);
    expect(new Set(a.map((m) => m.id)).size).toBe(a.length);
    expect(ms).toBeLessThan(400);
  });
  it('survives a symbol id that does not exist', () => {
    expect(generateMarks(request('Kaafex', ['picture', 'hybrid', 'seal', 'initial'], SOLID, 'no-such-symbol')).length).toBeGreaterThan(0);
  });
});

describe('critic', () => {
  it('refuses bare shapes, hairlines and near-empty marks', () => {
    expect(inspectMark(bare(circle(50, 50, 50).d)).pass).toBe(false);
    expect(inspectMark(bare(rect(0, 0, 100, 100).d)).pass).toBe(false);
    expect(inspectMark(bare(ring(50, 50, 49, 2).d)).pass).toBe(false);
    expect(inspectMark(bare(rect(0, 0, 100, 12).d)).pass).toBe(false);
    expect(inspectMark(bare('')).pass).toBe(false);
  });
  it('scores between 0 and 1 and is quick', () => {
    const m = generateMarks(request('Raqm', ALL_FAMILIES))[0];
    const t0 = performance.now();
    let r = inspectMark(m);
    for (let i = 0; i < 9; i++) r = inspectMark(m);
    expect((performance.now() - t0) / 10).toBeLessThan(15);
    expect(r.pass).toBe(true);
    expect(r.score).toBeGreaterThan(0.4);
    expect(r.score).toBeLessThanOrEqual(1);
  });
});

describe('safety', () => {
  const turned = (ch: string, k: number): string => {
    const l = drawLetter(ch, 'block', { weight: 0.5, soft: 0.3 })!;
    const one = l.shape.scale(0.4, 0.4, 0, 0).move(50 - l.width * 0.2, 4);
    return merge(one.around(k)).fit(0, 0, 100, 100).d;
  };
  it('the critic refuses any spinning form with arms that all turn one way', () => {
    for (const ch of 'ZSNLFJG') for (const k of [3, 4, 5]) expect(inspectMark(bare(turned(ch, k), 'radial')).pass, `${ch}×${k}`).toBe(false);
    // The classic construction: four L-shaped arms.
    const arm = rect(44, 0, 12, 50).add(rect(44, 0, 44, 12));
    expect(inspectMark(bare(merge(arm.around(4)).d, 'radial')).problems.join(' ')).toMatch(/turn the same way/);
    for (const ch of 'ATX') expect(turning(turned(ch, 4)).mirror, ch).toBeGreaterThan(0.85);
  });
  it('no recipe draws a pinwheel for any initial, in any style', () => {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') for (const style of [{ ...SOLID, soft: ch < 'N' ? 0 : 0.8 }]) {
      for (const c of proposeMarks(request(`${ch}eta ${ch}ora`, ['radial', 'grid', 'tiles', 'knot', 'fold', 'monogram', 'picture', 'overlap'], style, ch < 'H' ? 'bolt' : ch < 'Q' ? 'moon' : 'wing'))) {
        const t = turning(c.mark.family === 'knot' && c.mark.small ? c.mark.small : c.mark.d);
        const spins = t.fold > 0 && t.mirror < t.turn - 0.1;
        expect(spins && c.report.pass, `${ch} ${c.mark.family}/${c.key}`).toBe(false);
        if (c.mark.family === 'radial' && c.key === 'letter-turn') expect('AHIMOTUVWXY').toContain(ch);
      }
    }
  }, 60000);
  it('never pairs two S or Z forms in a monogram', () => {
    for (const name of ['Sun Systems', 'Zed Zone', 'Salt Zest']) expect(proposeMarks(request(name, ['monogram'])).length, name).toBe(0);
  });
});

describe('wordmark', () => {
  const T: WordTreatment[] = ['plain', 'dot', 'slice', 'stencil', 'counter', 'shear', 'swap', 'join', 'soft'];
  it('sets every treatment on the baseline at cap height 100', () => {
    for (const face of [FACE, { ...FACE, family: 'Fraunces' }]) {
      for (const t of T) {
        const w = drawWordmark('Moonlit', face, t, { rng: rng('w'), symbol: circle(50, 50, 50).cut(circle(50, 50, 20)).d });
        const b = pathBox(w.d);
        expect(b.x, t).toBeCloseTo(0, 0);
        expect(w.width, t).toBeGreaterThan(200);
        expect(w.ascent, t).toBeGreaterThan(95);
        expect(w.ascent, t).toBeLessThan(125);
        expect(w.xHeight).toBeGreaterThan(40);
        expect(['plain', t]).toContain(w.treatment);
      }
    }
  });
  it('returns the accent on its own, and falls back to plain when nothing suits', () => {
    const o = { rng: rng('w') };
    expect(drawWordmark('Zipline', FACE, 'dot', o).accent).toBeTruthy();
    expect(drawWordmark('Moonwell', FACE, 'counter', o).accent).toBeTruthy();
    expect(drawWordmark('Moonwell', FACE, 'dot', o).treatment).toBe('plain');
    expect(drawWordmark('Kaafex', FACE, 'swap', o).treatment).toBe('plain');
    expect(drawWordmark('Moonwell', FACE, 'join', o).width).toBeLessThan(drawWordmark('Moonwell', FACE, 'plain', o).width);
  });
});

describe('lockup', () => {
  it('places symbol and wordmark inside its own box without overlap', () => {
    const mark = generateMarks(request('Moonwell', ['initial', 'seal']))[0];
    const word = drawWordmark('Moonwell', FACE, 'plain', { rng: rng('w') });
    const h = lockup(mark, word, 'horizontal'), s = lockup(mark, word, 'stacked');
    expect(h.markBox.x + h.markBox.w).toBeLessThan(h.wordBox.x);
    expect(h.markBox.h).toBeGreaterThan(100);
    expect(h.markBox.h).toBeLessThan(150);
    expect(s.markBox.y + s.markBox.h).toBeLessThan(s.wordBox.y);
    expect(Math.abs(s.markBox.x + s.markBox.w / 2 - s.width / 2)).toBeLessThan(s.width * 0.06);
    for (const l of [h, s]) {
      const b = pathBox(l.mark);
      expect(b.x).toBeGreaterThan(-1);
      expect(b.y).toBeGreaterThan(-1);
      expect(b.x + b.w).toBeLessThan(l.width + 1);
      expect(b.y + b.h).toBeLessThan(l.height + 1);
    }
  });
});
