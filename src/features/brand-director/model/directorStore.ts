/**
 * The Director's working state.
 *
 * Session-scoped like the other "create" paths: a wall of ideas is a draft, not
 * a brand. The brand is created once, when the owner builds a world, and from
 * then on the brand record is the truth.
 *
 * The step is NOT here; it is in the URL (`?step=`).
 */
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { Brief, Push, World } from '../core/types';

export type Overrides = Partial<Pick<Brief, 'sector' | 'truths'>>;

export interface DirectorState {
  name: string;
  about: string;
  push: Push;
  /** What the owner corrected in our reading of them. */
  overrides: Overrides;
  worlds: World[];
  /** What `worlds` were imagined from; a difference means the wall is stale. */
  basis: string;
  round: number;
  chosenId: string | null;
  committed: { brandId: string; slug: string; worldId: string } | null;

  setBrief(patch: Partial<Pick<DirectorState, 'name' | 'about' | 'push' | 'overrides'>>): void;
  startWall(basis: string): void;
  addWorld(world: World): void;
  setRound(round: number): void;
  choose(id: string): void;
  replaceWorld(world: World): void;
  setCommitted(c: DirectorState['committed']): void;
  reset(): void;
}

const INITIAL = { name: '', about: '', push: 1 as Push, overrides: {} as Overrides, worlds: [] as World[], basis: '', round: 0, chosenId: null, committed: null };

/** sessionStorage that never throws: losing a draft on reload is acceptable, crashing is not. */
const safeSession: StateStorage = {
  getItem: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  setItem: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* over quota: keep working in memory */ } },
  removeItem: (k) => { try { sessionStorage.removeItem(k); } catch { /* ignore */ } },
};

export const DIRECTOR_KEY = 'brandos:brand-director';
/** Beyond this the draft no longer fits a session; the newest are kept, plus the chosen one. */
const KEEP = 18;

export const useDirector = create<DirectorState>()(
  persist(
    (set, get) => ({
      ...INITIAL,
      setBrief: (patch) => set(patch),
      startWall: (basis) => set({ worlds: [], basis, round: 0, chosenId: null }),
      addWorld: (world) => set({ worlds: [...get().worlds.filter((w) => w.id !== world.id), world] }),
      setRound: (round) => set({ round }),
      choose: (chosenId) => set({ chosenId }),
      replaceWorld: (world) => set({ worlds: get().worlds.map((w) => (w.id === world.id ? world : w)) }),
      setCommitted: (committed) => set({ committed }),
      reset: () => set({ ...INITIAL }),
    }),
    {
      name: DIRECTOR_KEY,
      version: 1,
      storage: createJSONStorage(() => safeSession),
      partialize: ({ name, about, push, overrides, worlds, basis, round, chosenId, committed }) => ({
        name, about, push, overrides, basis, round, chosenId, committed,
        worlds: worlds.filter((w, i) => i >= worlds.length - KEEP || w.id === chosenId),
      }),
    },
  ),
);

export const basisOf = (s: Pick<DirectorState, 'name' | 'about' | 'push' | 'overrides'>): string =>
  JSON.stringify([s.name.trim(), s.about.trim(), s.push, s.overrides]);
export const chosenWorld = (s: Pick<DirectorState, 'worlds' | 'chosenId'>): World | null => s.worlds.find((w) => w.id === s.chosenId) ?? null;
