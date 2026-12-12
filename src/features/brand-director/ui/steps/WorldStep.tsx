/**
 * Step 3 — one brand, worked out, as a case study the owner can argue with.
 *
 * "I like it, but…" is the normal answer to good work, so every part has its
 * own button and changes alone. The idea never changes here: a different idea
 * is a different card on the wall.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DsButton, DsEyebrow } from '@/shared/ds';
import { createStoreHistory, useHistoryRegistry, useUndoScope, useUndoState } from '@/shared/history';
import { schoolById } from '../../brain/schools';
import { refine, type Change } from '../../brain/think';
import type { World } from '../../core/types';
import { chosenWorld, useDirector } from '../../model/directorStore';
import { sceneMeta } from '../../scenes';
import { SceneView } from '../SceneView';

const CHANGES: Array<{ id: Change; label: string; done: string }> = [
  { id: 'mark', label: 'Symbol', done: 'New symbol' },
  { id: 'colour', label: 'Colours', done: 'New colours' },
  { id: 'type', label: 'Type', done: 'New type' },
  { id: 'device', label: 'Graphics', done: 'New graphics' },
  { id: 'words', label: 'Words', done: 'New words' },
  { id: 'louder', label: 'Louder', done: 'Turned it up' },
  { id: 'quieter', label: 'Quieter', done: 'Turned it down' },
];
const LEVELS: Array<[keyof World['idea']['levels'], string]> = [['mark', 'In the logo'], ['device', 'In the graphics'], ['layout', 'In a layout'], ['look', 'In colour and type'], ['voice', 'In the words']];

type Meta = ReturnType<typeof sceneMeta>[number];
/** Rows whose items share a height: each takes width in proportion to its shape. */
export function rowsOf(items: Meta[], target: number): Meta[][] {
  const rows: Meta[][] = [];
  let row: Meta[] = [], sum = 0;
  for (const m of items) {
    const r = m.w / m.h;
    if (row.length && sum + r > target * 1.25) { rows.push(row); row = []; sum = 0; }
    row.push(m);
    sum += r;
    if (sum >= target * 0.85) { rows.push(row); row = []; sum = 0; }
  }
  if (row.length) {
    // A lone leftover would blow up to full width; it joins the row above instead.
    if (rows.length && sum < target * 0.55) rows[rows.length - 1].push(...row);
    else rows.push(row);
  }
  return rows;
}

export function WorldStep() {
  const world = useDirector(chosenWorld);
  return world ? <CaseStudy key={world.id} world={world} /> : null;
}

function CaseStudy({ world }: { world: World }) {
  const [busy, setBusy] = useState<Change | null>(null);
  const turns = useRef<Partial<Record<Change, number>>>({});
  const id = world.id;
  const history = useMemo(
    () => createStoreHistory<World>({
      read: () => useDirector.getState().worlds.find((w) => w.id === id) as World,
      write: (w) => useDirector.getState().replaceWorld(w),
      // Worlds are never mutated, so the reference is the snapshot.
      clone: (w) => w,
    }),
    [id],
  );
  useUndoScope(useMemo(() => ({
    id: `brand-director:${id}`, label: 'Brand',
    undo: () => history.undo(), redo: () => history.redo(), canUndo: () => history.canUndo(), canRedo: () => history.canRedo(),
  }), [history, id]));
  const undo = useUndoState();

  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const change = async (c: (typeof CHANGES)[number]) => {
    if (busy) return;
    setBusy(c.id);
    const turn = (turns.current[c.id] = (turns.current[c.id] ?? 0) + 1);
    try {
      const next = await refine(world, c.id, turn);
      if (!alive.current) return;
      if (next === world) toast(c.id === 'louder' ? 'That’s as loud as this idea goes.' : c.id === 'quieter' ? 'That’s as quiet as this idea goes.' : 'Nothing better turned up for this idea.');
      else {
        history.transaction(c.done, () => useDirector.getState().replaceWorld({ ...next, id }));
        useHistoryRegistry.getState().notify();
      }
    } catch (err) {
      console.error('[brand-director] change failed', c.id, err);
      toast.error('That change didn’t work. Nothing was lost.');
    } finally {
      if (alive.current) setBusy(null);
    }
  };

  const meta = useMemo(() => sceneMeta(world), [world]);
  const hero = meta.find((m) => m.group === 'hero');
  const posters = meta.filter((m) => m.group === 'poster');
  const system = meta.filter((m) => m.group === 'system');
  const places = meta.filter((m) => m.group === 'world');
  const rows = (items: Meta[], target: number) =>
    rowsOf(items, target).map((row) => (
      <div key={row.map((m) => m.id).join()} className="bd-row">
        {row.map((m) => (
          <figure key={m.id} style={{ flexGrow: m.w / m.h }}>
            <SceneView world={world} id={m.id} w={m.w} h={m.h} alt={`${world.brief.name}: ${m.title}`} />
            <figcaption><strong>{m.title}</strong> {m.note}</figcaption>
          </figure>
        ))}
      </div>
    ));

  return (
    <div className="bd-world">
      <div className="bd-tools" role="toolbar" aria-label="Change a part of this brand">
        <span className="bd-tools-label">Change</span>
        {CHANGES.map((c) => (
          <DsButton key={c.id} tone="secondary" size="sm" disabled={!!busy} aria-busy={busy === c.id} onClick={() => void change(c)}>{c.label}</DsButton>
        ))}
        <DsButton tone="tertiary" size="sm" disabled={!!busy || !undo.canUndo} onClick={undo.undo} title={undo.undoLabel}>Undo</DsButton>
      </div>

      {hero && <SceneView className="bd-hero" world={world} id={hero.id} w={hero.w} h={hero.h} alt={`${world.brief.name} identity`} priority={3} />}

      <section className="bd-idea">
        <div>
          <DsEyebrow>The idea</DsEyebrow>
          <h2>{world.idea.title}</h2>
          <p className="bd-idea-line" dir="auto">{world.idea.line}</p>
          <p className="bd-idea-mark">{world.mark.idea}</p>
        </div>
        <div>
          <DsEyebrow>Why this, for you</DsEyebrow>
          <ul className="bd-why">{world.why.map((w) => <li key={w} dir="auto">{w}</li>)}</ul>
        </div>
      </section>

      <section aria-label="Posters">{rows(posters, 2.1)}</section>

      <section className="bd-levels" aria-label="One idea, everywhere">
        <h3>One idea, everywhere</h3>
        <dl>{LEVELS.map(([k, label]) => <div key={k}><dt>{label}</dt><dd>{world.idea.levels[k]}</dd></div>)}</dl>
      </section>

      <section aria-label="The system">{rows(system, 2.7)}</section>
      <section aria-label="In the world">{rows(places, 2.7)}</section>

      <section className="bd-words">
        <h3>How it talks</h3>
        <p className="bd-tagline" dir="auto">{world.voice.tagline}</p>
        <ul className="bd-lines">{world.voice.headlines.map((h) => <li key={h} dir="auto">{h}</li>)}</ul>
        <dl>{world.voice.principles.map((p) => <div key={p.title}><dt dir="auto">{p.title}</dt><dd dir="auto">{p.detail}</dd></div>)}</dl>
      </section>

      <p className="bd-note">
        Drawn for you in the {schoolById(world.school).name} style. We haven’t checked this name or symbol against registered trademarks, so do that before you print.
      </p>
    </div>
  );
}
