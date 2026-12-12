/**
 * Step 4 — the brand is made real. Narrates only work that is running; a
 * failure keeps the draft untouched and offers to try again.
 */
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { BrandMark, DsBanner, DsButton } from '@/shared/ds';
import { useBrandStore } from '@/shared/store/brandStore';
import { useSessionStore } from '@/shared/store/sessionStore';
import { chosenWorld, useDirector } from '../../model/directorStore';
import { BUILD_PLAN, saveWorld } from '../../persist/saveWorld';

export function BuildStep({ onDone }: { onDone(): void }) {
  const create = useBrandStore((s) => s.create);
  const update = useBrandStore((s) => s.update);
  const userId = useSessionStore((s) => s.user?.id);
  const [current, setCurrent] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const run = async () => {
    const s = useDirector.getState();
    const world = chosenWorld(s);
    if (s.committed) return onDone();
    if (!world) return;
    setError(null);
    setCurrent(0);
    try {
      const result = await saveWorld(world, {
        create: create as never,
        update: async (id, patch) => update(id, patch as never),
        live: (id) => useBrandStore.getState().list.find((b) => b.id === id),
        actor: { kind: 'human', userId: userId ?? 'unattributed' },
        onStep: (label) => setCurrent((n) => Math.max(n, BUILD_PLAN.indexOf(label))),
      });
      await useBrandStore.getState().loadAll();
      s.setCommitted({ brandId: result.brand.id, slug: result.brand.slug, worldId: world.id });
      if (result.notSaved.length) toast.warning(`Couldn’t save ${result.notSaved.slice(0, 3).join(', ')}. Everything else is in your brand.`);
      setCurrent(BUILD_PLAN.length);
      onDone();
    } catch (err) {
      console.error('[brand-director] save failed', err);
      setError(err instanceof Error ? err.message : 'Something went wrong creating the brand.');
    }
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="bd-build" aria-live="polite">
      <BrandMark size={52} loading={!error} idle={!!error} />
      <ol>
        {BUILD_PLAN.map((label, i) => (
          <li key={label} className={i < current ? 'is-done' : i === current && !error ? 'is-active' : ''}>
            <span aria-hidden="true" />
            {label}
          </li>
        ))}
      </ol>
      {error && <DsBanner tone="danger" actionLabel="Try again" onAction={() => void run()}>{error} Your brand is still here.</DsBanner>}
    </div>
  );
}
