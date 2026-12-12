import { describe, expect, it } from 'vitest';
import { contrast, hueGap } from '../core/color';
import { rng } from '../core/rng';
import { STRUCTURES, buildWorldPalette, chooseHue, leadHue } from '../brain/palette';
import { SCHOOLS } from '../brain/schools';
import { TYPE_STRUCTURES, chooseType, facesOf } from '../brain/type';
import manifest from '../core/fontManifest.json';

const HUES = Array.from({ length: 24 }, (_, i) => i * 15);

describe('palettes', () => {
  it.each(STRUCTURES.map((s) => [s.id]))('%s reads at every hue', (id) => {
    for (const h of HUES) {
      const p = buildWorldPalette(id, h, rng(`${id}${h}`));
      expect(p.couples).toHaveLength(5);
      for (const c of p.couples) {
        expect(contrast(c.fg, c.bg), `${id}@${h} text on ${c.id}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(c.hi, c.bg), `${id}@${h} graphic on ${c.id}`).toBeGreaterThanOrEqual(1.6);
        expect(contrast(c.lo, c.bg)).toBeLessThanOrEqual(1.75);
      }
      expect(Object.values(p.ratio).reduce((a, b) => a + b, 0)).toBe(100);
      expect(new Set(Object.values(p.names)).size).toBe(5);
    }
  });
  it('is the same palette for the same seed', () => {
    expect(buildWorldPalette('loud-trio', 40, rng('x'))).toEqual(buildWorldPalette('loud-trio', 40, rng('x')));
  });
  it('keeps clear of the category once the owner asks for distance', () => {
    for (let i = 0; i < 30; i++) {
      const h = chooseHue({ concepts: ['calm'], cliche: [215, 245], push: 2, taken: [], r: rng(`c${i}`) });
      expect(Math.min(hueGap(h, 215), hueGap(h, 245))).toBeGreaterThan(40);
    }
  });
  it('reports the colour people would remember', () => {
    expect(hueGap(leadHue(buildWorldPalette('electric-mono', 150, rng('g'))), 150)).toBeLessThan(25);
  });
});

describe('schools', () => {
  it('only ask for structures that exist', () => {
    const palettes = new Set(STRUCTURES.map((s) => s.id)), types = new Set(TYPE_STRUCTURES.map((s) => s.id));
    for (const s of SCHOOLS) {
      expect(s.palettes.filter((x) => !palettes.has(x)), s.id).toEqual([]);
      expect(s.types.filter((x) => !types.has(x)), s.id).toEqual([]);
    }
  });
});

describe('type', () => {
  it('only uses faces we ship', () => {
    const shipped = manifest as Record<string, { latin?: Record<string, string>; arabic?: Record<string, string> }>;
    const missing = TYPE_STRUCTURES.flatMap((t) => t.sets.flatMap((s) => facesOf({ structure: t.id, ...s }))).filter((f) => !shipped[f.family]?.latin?.[f.weight]);
    expect(missing).toEqual([]);
  });
  it('gives an Arabic name an Arabic voice', () => {
    const t = chooseType('condensed', rng('a'), { arabic: true });
    expect(t.display.case).toBe('as-is');
    expect(t.display.tracking).toBe(0);
  });
});
