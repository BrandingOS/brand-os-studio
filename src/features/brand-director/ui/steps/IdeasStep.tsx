/**
 * Step 2 — the wall.
 *
 * Worlds appear one by one as they are finished, because a studio pins work up;
 * a spinner followed by six cards would hide the only interesting minute in the
 * flow. Asking for more ADDS to the wall: nothing the owner liked disappears.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DsBanner, DsButton, DsChip, DsSelect, DsSkeleton } from '@/shared/ds';
import { CONCEPTS_BY_ID } from '../../brain/concepts';
import { SECTORS_BY_ID } from '../../brain/sectors';
import { imagineWorlds } from '../../brain/think';
import type { World } from '../../core/types';
import { basisOf, useDirector } from '../../model/directorStore';
import { heroIds, sceneMeta } from '../../scenes';
import { heard, readDraft } from '../heard';
import { SceneView } from '../SceneView';

const WALL = 6;
const TRADES = Object.values(SECTORS_BY_ID)
  .map((s) => ({ value: s.id, label: s.label }))
  .sort((a, b) => a.label.localeCompare(b.label));

export function IdeasStep({ onOpen }: { onOpen(id: string): void }) {
  const state = useDirector();
  const { name, about, push, overrides, worlds, setBrief } = state;
  const brief = useMemo(() => readDraft({ name, about, push, overrides }), [name, about, push, overrides]);
  const said = useMemo(() => heard(brief), [brief]);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState(false);
  const run = useRef<AbortController | null>(null);

  const think = useCallback(async (round: number) => {
    run.current?.abort();
    const ctl = new AbortController();
    run.current = ctl;
    setError(false);
    setPending(WALL);
    const s = useDirector.getState();
    let made = 0;
    try {
      await imagineWorlds({
        brief: readDraft(s), count: WALL, round, seen: s.worlds, signal: ctl.signal,
        onWorld: (w) => {
          if (ctl.signal.aborted) return;
          made++;
          useDirector.getState().addWorld(w);
          setPending((n) => Math.max(0, n - 1));
        },
      });
    } catch (err) {
      console.error('[brand-director] imagining failed', err);
    }
    if (ctl.signal.aborted) return;
    setPending(0);
    setError(made === 0);
    useDirector.getState().setRound(round);
  }, []);

  const basis = basisOf(state);
  useEffect(() => {
    const s = useDirector.getState();
    if (s.basis === basis && s.worlds.length) return;
    s.startWall(basis);
    void think(0);
  }, [basis, think]);
  useEffect(() => () => run.current?.abort(), []);

  const dropTruth = (id: string) => setBrief({ overrides: { ...overrides, truths: brief.truths.filter((t) => t.concept !== id) } });
  const addTruth = (id: string) => setBrief({ overrides: { ...overrides, truths: [{ concept: id, weight: 1, from: 'words' as const }, ...brief.truths].slice(0, 5) } });
  const spare = Object.values(CONCEPTS_BY_ID).filter((c) => !brief.truths.some((t) => t.concept === c.id));

  return (
    <div className="bd-ideas">
      <div className="bd-reading" aria-label="What we heard">
        <span className="bd-heard-label">We heard</span>
        <DsSelect aria-label="Your trade" className="bd-trade" options={TRADES} value={brief.sector} onChange={(sector) => setBrief({ overrides: { ...overrides, sector } })} />
        {said.truths.map((t) => (
          <DsChip key={t.id} active onClick={() => dropTruth(t.id)} aria-label={`Remove ${t.label}`} title={t.evidence ? `From “${t.evidence}”. Click to remove.` : 'Click to remove'}>
            {t.label} <span aria-hidden="true">×</span>
          </DsChip>
        ))}
        {brief.truths.length < 5 && (
          <DsSelect aria-label="Add something it should stand for" className="bd-add-truth" placeholder="+ Add" options={spare.map((c) => ({ value: c.id, label: c.label }))} value="" onChange={addTruth} />
        )}
      </div>

      <ul className="bd-wall" aria-busy={pending > 0}>
        {worlds.map((w) => (
          <IdeaCard key={w.id} world={w} onOpen={() => onOpen(w.id)} />
        ))}
        {Array.from({ length: pending }, (_, i) => (
          <li key={`p${i}`} className="bd-card is-pending" aria-hidden="true">
            <div className="bd-card-art"><DsSkeleton height="100%" radius={0} /></div>
            <div className="bd-card-copy"><DsSkeleton width="46%" height={18} /><DsSkeleton width="88%" /><DsSkeleton width="70%" /></div>
          </li>
        ))}
      </ul>

      {error && (
        <DsBanner tone="warning" actionLabel="Try again" onAction={() => void think(state.round + 1)}>
          Nothing was good enough to show you. Adding a detail or two about what you do will help.
        </DsBanner>
      )}
      <div className="bd-more" role="status">
        {pending > 0 ? (
          <span>Thinking up {pending} more {pending === 1 ? 'idea' : 'ideas'}…</span>
        ) : (
          <DsButton tone="secondary" onClick={() => void think(state.round + 1)}>Think of six more</DsButton>
        )}
      </div>
    </div>
  );
}

function IdeaCard({ world, onOpen }: { world: World; onOpen(): void }) {
  const art = useMemo(() => {
    const meta = sceneMeta(world);
    return heroIds(world).map((id) => meta.find((m) => m.id === id)).filter((m): m is NonNullable<typeof m> => !!m).slice(0, 3);
  }, [world]);
  return (
    <li className="bd-card">
      <button type="button" className="bd-card-hit" onClick={onOpen} aria-label={`Open ${world.idea.title}`}>
        <div className="bd-card-art">
          {art.map((m, i) => (
            <SceneView key={m.id} world={world} id={m.id} w={m.w} h={m.h} alt={i ? '' : `${world.brief.name}, ${world.idea.title}`} priority={i ? 1 : 2} />
          ))}
        </div>
        <div className="bd-card-copy">
          <h2>{world.idea.title}</h2>
          <p dir="auto">{world.idea.line}</p>
          <span className="bd-card-go">Open this brand →</span>
        </div>
      </button>
    </li>
  );
}
