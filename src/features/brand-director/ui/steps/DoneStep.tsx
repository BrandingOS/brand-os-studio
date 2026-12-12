/** Step 5 — the handover: the files, and the doors into the product. */
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { DsButton, DsProgress } from '@/shared/ds';
import { useDirector } from '../../model/directorStore';
import { heroIds, sceneMeta } from '../../scenes';
import { SceneView } from '../SceneView';

export function DoneStep() {
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const then = sp.get('then');
  const committed = useDirector((s) => s.committed);
  const world = useDirector((s) => s.worlds.find((w) => w.id === s.committed?.worldId) ?? null);
  const reset = useDirector((s) => s.reset);
  const [zip, setZip] = useState<{ done: number; total: number; label: string } | null>(null);
  // The draft is dropped once this screen is really gone. Pages load lazily, so
  // dropping it on the click clears the step under a screen that is still up and
  // sends the owner back to an empty brief instead of into their brand.
  const leaving = useRef(false);
  useEffect(() => () => { if (leaving.current) reset(); }, [reset]);
  if (!committed || !world) return null;
  const slug = committed.slug;
  const meta = sceneMeta(world);
  const hero = meta.find((m) => m.id === heroIds(world)[0]) ?? meta[0];

  const download = async () => {
    setZip({ done: 0, total: 1, label: 'Starting' });
    try {
      // The exporter (zip, PDF, rasteriser) is only worth loading when asked for.
      const { buildWorldZip, saveFile } = await import('../../export/worldZip');
      const { blob, name, skipped } = await buildWorldZip(world, (done, total, label) => setZip({ done, total, label }));
      saveFile(blob, name);
      if (skipped.length) toast.warning(`Downloaded, without ${skipped.join(', ')}.`);
      else toast.success('Your files are downloaded.');
    } catch (err) {
      console.error('[brand-director] export failed', err);
      toast.error('The files couldn’t be made. Please try again.');
    } finally {
      setZip(null);
    }
  };
  const leave = () => { leaving.current = true; };

  return (
    <div className="bd-done">
      <SceneView className="bd-hero" world={world} id={hero.id} w={hero.w} h={hero.h} alt={world.brief.name} priority={3} />
      <div className="bd-done-actions">
        <DsButton tone="secondary" onClick={() => void download()} disabled={!!zip}>{zip ? 'Making your files…' : 'Download all files (.zip)'}</DsButton>
        <DsButton arrow onClick={() => { leave(); navigate(then ?? `/b/${slug}/setup`); }}>Open {world.brief.name}</DsButton>
      </div>
      {zip && <DsProgress value={zip.done / zip.total} label={zip.label} meta={`${zip.done} / ${zip.total}`} />}
      <nav className="bd-doors" aria-label="Continue in BrandingOS">
        {[
          { to: `/b/${slug}/brand-kit`, title: 'Brand Kit', body: 'Stationery, social, web and decks, made from this brand.' },
          { to: `/b/${slug}/guideline`, title: 'Guidelines', body: 'A brand book you can edit page by page.' },
          { to: `/b/${slug}/design`, title: 'Design', body: 'Start designing with your brand loaded.' },
          { to: `/b/${slug}/folders`, title: 'Applications', body: 'The posters, cards and signs you just saw, saved as pictures.' },
        ].map((d) => (
          <Link key={d.to} to={d.to} className="bd-door" onClick={leave}><strong>{d.title} →</strong><span>{d.body}</span></Link>
        ))}
      </nav>
      <div className="bd-again"><DsButton tone="tertiary" size="sm" onClick={reset}>Invent another brand</DsButton></div>
    </div>
  );
}
