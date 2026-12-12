/**
 * One application of a brand, drawn when it is about to be seen.
 *
 * Shown through `<img>` rather than inlined: a scene is a finished document with
 * its own ids and filters, and a page holding sixteen of them inline shares one
 * id space and repaints all of them together.
 */
import { useEffect, useRef, useState } from 'react';
import { DsSkeleton } from '@/shared/ds';
import { facesOf } from '../brain/type';
import { hasArabic, loadFaces } from '../core/typeset';
import type { World } from '../core/types';
import { drawScene } from '../scenes';
import { queueWork } from './workQueue';

const drawn = new WeakMap<World, Map<string, string>>();

/** The scene's SVG, drawn once per world object. Fonts must be loaded. */
export function sceneSvg(world: World, id: string): string {
  let cache = drawn.get(world);
  if (!cache) drawn.set(world, (cache = new Map()));
  let svg = cache.get(id);
  if (!svg) cache.set(id, (svg = drawScene(world, id).svg));
  return svg;
}

interface Props {
  world: World;
  id: string;
  w: number;
  h: number;
  alt: string;
  priority?: number;
  className?: string;
}

export function SceneView({ world, id, w, h, alt, priority = 0, className }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el || near) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  useEffect(() => {
    if (!near) return;
    let live = true;
    let made: string | null = null;
    let cancel = () => {};
    setFailed(false);
    const arabic = hasArabic(world.brief.name);
    loadFaces(facesOf(world.type), arabic)
      .then(() => {
        if (!live) return;
        cancel = queueWork(() => {
          try {
            made = URL.createObjectURL(new Blob([sceneSvg(world, id)], { type: 'image/svg+xml' }));
            setUrl(made);
          } catch (err) {
            console.warn('[brand-director] scene failed', id, err);
            setFailed(true);
          }
        }, priority);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      cancel();
      if (made) {
        // The next drawing replaces this one; freeing it at once would flash.
        const old = made;
        setTimeout(() => URL.revokeObjectURL(old), 4000);
      }
    };
  }, [near, world, id, priority]);

  return (
    <div ref={host} className={`bd-scene ${className ?? ''}`} style={{ aspectRatio: `${w} / ${h}` }} data-scene={id} data-ready={url ? '' : undefined}>
      {url ? <img src={url} alt={alt} draggable={false} /> : failed ? <span className="bd-scene-failed">This one couldn’t be drawn</span> : <DsSkeleton height="100%" radius={0} />}
    </div>
  );
}
