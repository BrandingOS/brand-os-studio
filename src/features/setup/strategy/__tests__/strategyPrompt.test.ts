import { describe, expect, it } from 'vitest';
import { buildSectionPrompt } from '../strategyPrompt';
import { EMPTY_STRATEGY } from '../../data/mockBrand';

// The "Build with AI" strategy import (whole-strategy prompt + parser) is
// archived in archive/strategy-build-with-ai/. What stays live is the
// one-section prompt the manual + flow offers inside AboutEditorModal.
describe('buildSectionPrompt', () => {
  it('asks for one section, as a paragraph with no label to parse', () => {
    const p = buildSectionPrompt('Northwind', 'Brand promise');
    expect(p).toContain('"Brand promise"');
    expect(p).toContain('Northwind');
    expect(p).toContain('no label');
  });

  it('carries what the brand already says, so the paragraph stays consistent', () => {
    const p = buildSectionPrompt('Northwind', 'Brand promise', {
      ...EMPTY_STRATEGY,
      mission: 'Make shipping boring.',
    });
    expect(p).toContain('Mission: Make shipping boring.');
  });

  it('falls back to a placeholder rather than an empty title', () => {
    expect(buildSectionPrompt('Northwind', '  ')).toContain('this part of the brand');
  });
});
