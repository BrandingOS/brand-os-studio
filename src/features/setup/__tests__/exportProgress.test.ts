/**
 * The Export brand counter keeps moving between file reports — but it must
 * never claim a file that has not arrived, and never show 100 before the run
 * actually finishes.
 */
import { describe, expect, it } from 'vitest';
import { advanceProgress } from '../components/ExportBrandButton';

/** Run the display for `ms` at 60fps. */
function run(shown: number, target: number, step: number | null, ms: number) {
  let v = shown;
  for (let t = 0; t < ms; t += 16) v = advanceProgress(v, target, step, 16);
  return v;
}

describe('advanceProgress', () => {
  it('catches up to a new report within a fraction of a second', () => {
    expect(run(10, 50, 10, 400)).toBeGreaterThan(48);
    expect(run(10, 50, 10, 700)).toBeGreaterThanOrEqual(50);
  });

  it('keeps moving after the report has been reached', () => {
    const reached = run(50, 50, 10, 0);
    const later = run(reached, 50, 10, 500);
    expect(later).toBeGreaterThan(50);
  });

  it('never creeps into the file after next', () => {
    // One file is 10%. However long the wait, the display stays short of 60.
    const v = run(50, 50, 10, 60_000);
    expect(v).toBeLessThanOrEqual(50 + 10 * 0.85);
    expect(v).toBeLessThan(60);
  });

  it('never shows 100 on its own', () => {
    expect(run(95, 95, 20, 60_000)).toBeLessThanOrEqual(99);
  });

  it('reaches a real 100', () => {
    expect(run(90, 100, 10, 1_000)).toBe(100);
  });

  it('has a modest stretch when the step is not known yet', () => {
    const v = run(0, 0, null, 60_000);
    expect(v).toBeGreaterThan(0);
    expect(v).toBeLessThan(10);
  });
});
