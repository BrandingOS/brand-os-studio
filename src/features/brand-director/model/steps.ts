import type { DirectorState } from './directorStore';

export const STEPS = ['brief', 'ideas', 'world', 'build', 'done'] as const;
export type StepId = (typeof STEPS)[number];
export const isStep = (v: string | null): v is StepId => STEPS.includes(v as StepId);

export const STEP_META: Record<StepId, { title: string; subtitle: string; rail?: string }> = {
  brief: { title: 'Invent my brand', subtitle: 'A name and a sentence are enough. We’ll think of the rest.', rail: 'Brief' },
  ideas: { title: 'Ideas on the wall', subtitle: 'Each one starts from something you said. Open the one that feels like you.', rail: 'Ideas' },
  world: { title: 'Your brand, worked out', subtitle: 'Change any part. The idea holds the rest together.', rail: 'Brand' },
  build: { title: 'Building your brand', subtitle: 'Saving the logo, colours, type and words to your workspace.' },
  done: { title: 'Your brand is ready', subtitle: 'It’s in your workspace, and the files are yours.' },
};

/** The furthest step, up to `want`, that the draft can actually show. */
export function reachable(want: StepId, s: Pick<DirectorState, 'name' | 'worlds' | 'chosenId' | 'committed'>): StepId {
  if (want === 'brief' || s.name.trim().length < 1) return 'brief';
  if (want === 'ideas') return 'ideas';
  if (want === 'done') return s.committed && s.worlds.some((w) => w.id === s.committed?.worldId) ? 'done' : reachable('world', s);
  return s.worlds.some((w) => w.id === s.chosenId) ? want : 'ideas';
}
