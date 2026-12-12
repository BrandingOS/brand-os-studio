/** Our reading of the owner, in words they can check. */
import { CONCEPTS_BY_ID } from '../brain/concepts';
import { readBrief } from '../brain/read';
import { SECTORS_BY_ID } from '../brain/sectors';
import type { Brief, Push } from '../core/types';
import type { Overrides } from '../model/directorStore';

export const readDraft = (d: { name: string; about: string; push: Push; overrides: Overrides }): Brief =>
  readBrief({ name: d.name.trim(), about: d.about.trim(), push: d.push, overrides: d.overrides });

export interface Heard {
  trade: string | null;
  truths: Array<{ id: string; label: string; evidence?: string }>;
}
export function heard(brief: Brief): Heard {
  return {
    trade: brief.sector === 'general' ? null : SECTORS_BY_ID[brief.sector]?.label ?? null,
    truths: brief.truths.map((t) => ({ id: t.concept, label: CONCEPTS_BY_ID[t.concept]?.label ?? t.concept, evidence: t.evidence })),
  };
}
