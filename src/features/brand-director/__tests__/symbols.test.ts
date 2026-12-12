// The symbol library is a SET: every subject the brain can name must exist, sit in the
// same box at the same weight, and survive every style the look department can ask for.
// These tests pin the measurable half of that; the visual half is the contact sheet
// (scripts/brand-bench/symbols.mts).
import { describe, expect, it, vi } from 'vitest';

// Paper.js probes a 2D context once at import and jsdom has none. core/paperEnv covers
// it but restores the canvas on a timer that can fire before Vitest's async module load.
vi.hoisted(() => {
  const proto = (globalThis as unknown as { HTMLCanvasElement?: { prototype: { getContext: unknown } } }).HTMLCanvasElement?.prototype;
  const ctx: unknown = new Proxy({}, { get: (_t, k) => (k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => undefined), set: () => true });
  if (proto) proto.getContext = () => ctx;
});
import type { DrawStyle } from '../core/contracts';
import { CONCEPTS, SECTORS, SYMBOL_IDS } from '../core/vocab';
import { SYMBOLS } from '../marks/symbols';

const BASE: DrawStyle = { mode: 'solid', stroke: 9, soft: 0.3 };
const STYLES: DrawStyle[] = [
  { mode: 'line', stroke: 9, soft: 0.3 },
  { mode: 'solid', stroke: 8, soft: 0 },
  { mode: 'solid', stroke: 16, soft: 1 },
  { mode: 'line', stroke: 14, soft: 1 },
  { mode: 'line', stroke: 8, soft: 0 },
];
const longSide = (b: { w: number; h: number }): number => Math.max(b.w, b.h);

describe('symbol library', () => {
  it('holds exactly the ids the vocabulary names', () => {
    expect(Object.keys(SYMBOLS).sort()).toEqual([...SYMBOL_IDS].sort());
    for (const id of SYMBOL_IDS) expect(SYMBOLS[id].id).toBe(id);
  });

  it('labels every symbol in plain words', () => {
    for (const id of SYMBOL_IDS) expect(SYMBOLS[id].label, id).toMatch(/^[a-z][A-Za-z ,'-]{2,40}$/);
  });

  it('tags every symbol with known concepts, sectors and initials, without repeats', () => {
    const concepts = new Set<string>(CONCEPTS);
    const sectors = new Set<string>(SECTORS);
    for (const id of SYMBOL_IDS) {
      const s = SYMBOLS[id];
      expect(s.concepts.length, id).toBeGreaterThanOrEqual(3);
      expect(s.sectors.length, id).toBeGreaterThanOrEqual(1);
      expect(new Set(s.concepts).size, id).toBe(s.concepts.length);
      expect(new Set(s.sectors).size, id).toBe(s.sectors.length);
      for (const c of s.concepts) expect(concepts.has(c), `${id}: ${c}`).toBe(true);
      for (const c of s.sectors) expect(sectors.has(c), `${id}: ${c}`).toBe(true);
      for (const l of s.letters ?? []) expect(l, id).toMatch(/^[A-Z]$/);
    }
  });

  it('gives every concept and every sector at least three symbols to choose from', () => {
    const count = (pick: (id: (typeof SYMBOL_IDS)[number]) => readonly string[]): Map<string, number> => {
      const m = new Map<string, number>();
      for (const id of SYMBOL_IDS) for (const c of pick(id)) m.set(c, (m.get(c) ?? 0) + 1);
      return m;
    };
    const byConcept = count((id) => SYMBOLS[id].concepts);
    const bySector = count((id) => SYMBOLS[id].sectors);
    for (const c of CONCEPTS) expect(byConcept.get(c) ?? 0, c).toBeGreaterThanOrEqual(3);
    for (const s of SECTORS) expect(bySector.get(s) ?? 0, s).toBeGreaterThanOrEqual(3);
  });

  it('draws every solid symbol centred, to size and at the set weight', () => {
    for (const id of SYMBOL_IDS) {
      const sh = SYMBOLS[id].draw(BASE);
      const b = sh.box;
      expect(sh.empty, id).toBe(false);
      expect(longSide(b), id).toBeGreaterThanOrEqual(92);
      expect(longSide(b), id).toBeLessThanOrEqual(100.01);
      expect(Math.hypot(b.cx - 50, b.cy - 50), id).toBeLessThan(0.6);
      const mass = sh.area / (b.w * b.h);
      expect(mass, id).toBeGreaterThanOrEqual(0.3);
      expect(mass, id).toBeLessThanOrEqual(0.685);
      expect(sh.parts, id).toBeLessThanOrEqual(9);
    }
  });

  it('survives every style: line and solid, hard and soft, thin and heavy', () => {
    for (const id of SYMBOL_IDS) {
      for (const st of STYLES) {
        const sh = SYMBOLS[id].draw(st);
        const tag = `${id} ${st.mode} ${st.stroke} ${st.soft}`;
        expect(sh.empty, tag).toBe(false);
        expect(sh.d, tag).toMatch(/^M/);
        expect(sh.d, tag).not.toMatch(/NaN|Infinity/);
        expect(longSide(sh.box), tag).toBeGreaterThanOrEqual(92);
        expect(longSide(sh.box), tag).toBeLessThanOrEqual(100.01);
      }
    }
  });

  it('line mode is lighter than solid mode for most of the set', () => {
    let lighter = 0;
    for (const id of SYMBOL_IDS) {
      const solid = SYMBOLS[id].draw(BASE).area;
      const line = SYMBOLS[id].draw({ ...BASE, mode: 'line' }).area;
      if (line < solid * 0.95) lighter++;
    }
    expect(lighter).toBeGreaterThan(SYMBOL_IDS.length * 0.6);
  });

  it('is deterministic: the same style gives the same path', () => {
    for (const id of SYMBOL_IDS.slice(0, 30)) {
      expect(SYMBOLS[id].draw({ ...BASE }).d, id).toBe(SYMBOLS[id].draw({ ...BASE }).d);
    }
  });
});
