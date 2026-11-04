/**
 * ImageBlock — the image SELECTION system (owner request 2026-08-31):
 * the big-editor manners, in one block.
 *
 * - Visible round CORNER handles scale the whole frame proportionally.
 * - Pill EDGE handles CROP: the frame edge moves, the artwork stays put
 *   in canvas space — dragging an edge outward un-crops up to the
 *   artwork's own bounds, inward crops into it.
 * - Double-click (or the toolbar's Crop) enters CROP MODE: the whole
 *   artwork shows ghosted beyond the frame, dragging the image pans it
 *   INSIDE the selection, a zoom slider grows it over the cover fit,
 *   thirds guides read composition. Enter / Done / clicking outside
 *   applies; Escape cancels back to the exact state before.
 *
 * The crop model is object-fit cover made explicit: `zoom` (≥ 1, a
 * multiplier OVER the cover fit — 1 can never leave a gap) plus
 * `ox`/`oy` (0..1 pan across the slack). Frame w×h and the crop live on
 * the HOST's item, so duplicate and persistence keep them for free.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface ImageCrop {
  /** ≥ 1 — multiplier over the cover fit, so the frame is always full. */
  zoom: number;
  /** 0..1 — where the frame window sits across the horizontal slack. */
  ox: number;
  /** 0..1 — where the frame window sits across the vertical slack. */
  oy: number;
}

export const defaultImageCrop = (): ImageCrop => ({ zoom: 1, ox: 0.5, oy: 0.5 });

export interface ImageBlockApi {
  /** Enter crop mode (the toolbar's Crop button). */
  startCrop: () => void;
  /** Show the whole image: frame takes the artwork's aspect, zoom resets. */
  resetCrop: () => void;
}

export interface ImageBlockPatch {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  crop?: ImageCrop;
}

const SELECTION = '#3B82F6';
const MIN_FRAME = 48;
const MAX_FRAME = 1400;
const MAX_ZOOM = 3;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Absolute artwork box for a frame + crop (frame-relative ix/iy ≤ 0). */
function artworkBox(w: number, h: number, crop: ImageCrop, nat: { w: number; h: number }) {
  const cover = Math.max(w / nat.w, h / nat.h);
  const iw = nat.w * cover * crop.zoom;
  const ih = nat.h * cover * crop.zoom;
  return { iw, ih, ix: -(iw - w) * crop.ox, iy: -(ih - h) * crop.oy };
}

export function ImageBlock({
  src,
  x,
  y,
  w,
  h,
  crop = defaultImageCrop(),
  opacity,
  selected,
  onSelect,
  onChange,
  onCroppingChange,
  apiRef,
  rootRef,
}: {
  src: string;
  x: number;
  y: number;
  w: number;
  /** Frame height — when absent the block derives it from the artwork's
   *  aspect on first load and pushes it up through onChange. */
  h?: number;
  crop?: ImageCrop;
  opacity?: number;
  selected: boolean;
  onSelect: () => void;
  onChange: (patch: ImageBlockPatch) => void;
  /** The host hides its floating toolbar and suspends its own
   *  Escape/Delete handling while a crop is underway. */
  onCroppingChange?: (cropping: boolean) => void;
  apiRef?: (api: ImageBlockApi | null) => void;
  /** The host anchors its floating toolbar off this element. */
  rootRef?: (el: HTMLDivElement | null) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [hovered, setHovered] = useState(false);
  const [cropping, setCropping] = useState(false);
  // What Escape restores — the exact frame + crop at crop-mode entry.
  const snapshot = useRef<{ x: number; y: number; w: number; h: number; crop: ImageCrop } | null>(null);

  // Latest props for document-level listeners and the once-registered
  // api — every deferred code path reads THROUGH this ref, never a
  // render-time closure (the repo's stale-closure gotcha).
  const live = useRef({ x, y, w, h, crop, nat, onChange, onSelect, onCroppingChange });
  live.current = { x, y, w, h, crop, nat, onChange, onSelect, onCroppingChange };

  // ── Natural size. A cached image fires `load` before React attaches
  // onLoad, so the effect checks img.complete (the repo-wide gotcha).
  const prevSrc = useRef(src);
  useEffect(() => {
    const el = imgRef.current;
    if (!el) return;
    const read = () => {
      if (!el.naturalWidth) return;
      setNat({ w: el.naturalWidth, h: el.naturalHeight });
      // A REPLACED image recenters — its composition owes the old crop nothing.
      if (prevSrc.current !== src) {
        prevSrc.current = src;
        live.current.onChange({ crop: defaultImageCrop() });
      }
    };
    if (el.complete) read();
    el.addEventListener('load', read);
    return () => el.removeEventListener('load', read);
  }, [src]);

  // First load with no stored height: the frame takes the artwork's aspect.
  useEffect(() => {
    if (h == null && nat) onChange({ h: Math.round((w * nat.h) / nat.w) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nat, h]);

  const frameH = h ?? (nat ? (w * nat.h) / nat.w : w * 0.66);
  const box = nat ? artworkBox(w, frameH, crop, nat) : null;

  const croppingRef = useRef(cropping);
  croppingRef.current = cropping;
  const setCropMode = (next: boolean) => {
    setCropping(next);
    live.current.onCroppingChange?.(next);
  };
  const enterCrop = () => {
    if (croppingRef.current) return;
    const { x: lx, y: ly, w: lw, h: lh, crop: lc, nat: ln } = live.current;
    snapshot.current = {
      x: lx,
      y: ly,
      w: lw,
      h: lh ?? (ln ? (lw * ln.h) / ln.w : lw * 0.66),
      crop: lc ?? defaultImageCrop(),
    };
    live.current.onSelect();
    setCropMode(true);
  };
  const applyCrop = () => setCropMode(false);
  const cancelCrop = () => {
    if (snapshot.current) live.current.onChange(snapshot.current);
    setCropMode(false);
  };
  useEffect(() => {
    apiRef?.({
      startCrop: enterCrop,
      resetCrop: () => {
        const { w: lw, nat: ln } = live.current;
        if (!ln || croppingRef.current) return;
        live.current.onChange({ h: Math.round((lw * ln.h) / ln.w), crop: defaultImageCrop() });
      },
    });
    return () => apiRef?.(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Unmounting mid-crop must release the host's suspended keyboard.
  useEffect(
    () => () => {
      if (croppingRef.current) live.current.onCroppingChange?.(false);
    },
    [],
  );

  // ── Crop mode: Enter applies, Escape cancels, clicking outside applies.
  useEffect(() => {
    if (!cropping) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyCrop();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        cancelCrop();
      }
    };
    const onDown = (e: MouseEvent) => {
      if (root.current && e.target instanceof Node && !root.current.contains(e.target)) applyCrop();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cropping]);

  // ── Drag: move the block — or, in crop mode, pan the image INSIDE the
  // frame (drag left-to-right and the artwork travels with the cursor).
  const startDrag = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelect();
    const sx = e.clientX;
    const sy = e.clientY;
    const { x: x0, y: y0, w: w0, h: h0, crop: crop0, nat: nat0 } = {
      ...live.current,
      h: frameH,
    };
    const startBox = nat0 ? artworkBox(w0, h0, crop0, nat0) : null;
    const move = (ev: MouseEvent) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      if (!croppingRef.current) {
        live.current.onChange({ x: x0 + dx, y: y0 + dy });
        return;
      }
      if (!startBox) return;
      const slackX = startBox.iw - w0;
      const slackY = startBox.ih - h0;
      live.current.onChange({
        crop: {
          ...crop0,
          ox: slackX > 0.5 ? clamp01(crop0.ox - dx / slackX) : crop0.ox,
          oy: slackY > 0.5 ? clamp01(crop0.oy - dy / slackY) : crop0.oy,
        },
      });
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  // ── Corner handles, normal mode: proportional resize off the opposite
  // corner — the crop is relative, so the composition scales for free.
  const startScale = (e: React.MouseEvent, cx: 1 | -1, cy: 1 | -1) => {
    e.preventDefault();
    e.stopPropagation();
    const sx = e.clientX;
    const start = { x, y, w, h: frameH };
    const move = (ev: MouseEvent) => {
      const nw = Math.min(MAX_FRAME, Math.max(MIN_FRAME, start.w + (ev.clientX - sx) * cx));
      const nh = start.h * (nw / start.w);
      live.current.onChange({
        w: nw,
        h: nh,
        x: cx === -1 ? start.x + (start.w - nw) : start.x,
        y: cy === -1 ? start.y + (start.h - nh) : start.y,
      });
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  // ── Crop resize (edge handles always; corner handles in crop mode):
  // the ARTWORK is pinned in canvas space and only the frame moves,
  // clamped to the artwork's bounds so a gap can never open. The crop is
  // re-derived from the invariant artwork box after every step.
  const startCropResize = (e: React.MouseEvent, cx: 0 | 1 | -1, cy: 0 | 1 | -1) => {
    e.preventDefault();
    e.stopPropagation();
    const n = live.current.nat;
    if (!n) return;
    const sx = e.clientX;
    const sy = e.clientY;
    const start = { x, y, w, h: frameH };
    const b = artworkBox(start.w, start.h, crop, n);
    // The artwork's box in CANVAS coordinates — fixed for the whole drag.
    const art = { x: start.x + b.ix, y: start.y + b.iy, w: b.iw, h: b.ih };
    const move = (ev: MouseEvent) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      let { x: nx, y: ny, w: nw, h: nh } = start;
      if (cx === 1) {
        const right = Math.min(art.x + art.w, Math.max(start.x + MIN_FRAME, start.x + start.w + dx));
        nw = right - start.x;
      } else if (cx === -1) {
        const left = Math.max(art.x, Math.min(start.x + start.w - MIN_FRAME, start.x + dx));
        nx = left;
        nw = start.x + start.w - left;
      }
      if (cy === 1) {
        const bottom = Math.min(art.y + art.h, Math.max(start.y + MIN_FRAME, start.y + start.h + dy));
        nh = bottom - start.y;
      } else if (cy === -1) {
        const top = Math.max(art.y, Math.min(start.y + start.h - MIN_FRAME, start.y + dy));
        ny = top;
        nh = start.y + start.h - top;
      }
      const cover = Math.max(nw / n.w, nh / n.h);
      const zoom = Math.max(1, art.w / (n.w * cover));
      live.current.onChange({
        x: nx,
        y: ny,
        w: nw,
        h: nh,
        crop: {
          zoom,
          ox: art.w - nw > 0.5 ? clamp01((nx - art.x) / (art.w - nw)) : 0.5,
          oy: art.h - nh > 0.5 ? clamp01((ny - art.y) / (art.h - nh)) : 0.5,
        },
      });
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  // ── Handles (owner request 2026-08-31: draw NOTHING, keep everything
  // working) — all 8 are invisible zones with their resize cursors, the
  // sandbox-block manner. The selection ring is the only visible chrome.
  const zone = (
    key: string,
    pos: Record<string, number | string>,
    cursor: string,
    onDown: (e: React.MouseEvent) => void,
    wide?: 'h' | 'v',
  ) => (
    <div
      key={key}
      data-image-handle={key}
      onMouseDown={onDown}
      style={{
        position: 'absolute',
        ...pos,
        width: wide === 'h' ? 26 : 18,
        height: wide === 'v' ? 26 : 18,
        cursor,
        zIndex: 3,
      }}
    />
  );

  const handles: ReactNode = selected && nat && (
    <>
      {zone('nw', { left: -9, top: -9 }, 'nwse-resize', (e) => (cropping ? startCropResize(e, -1, -1) : startScale(e, -1, -1)))}
      {zone('ne', { right: -9, top: -9 }, 'nesw-resize', (e) => (cropping ? startCropResize(e, 1, -1) : startScale(e, 1, -1)))}
      {zone('se', { right: -9, bottom: -9 }, 'nwse-resize', (e) => (cropping ? startCropResize(e, 1, 1) : startScale(e, 1, 1)))}
      {zone('sw', { left: -9, bottom: -9 }, 'nesw-resize', (e) => (cropping ? startCropResize(e, -1, 1) : startScale(e, -1, 1)))}
      {zone('n', { left: '50%', top: -9, marginLeft: -13 }, 'ns-resize', (e) => startCropResize(e, 0, -1), 'h')}
      {zone('s', { left: '50%', bottom: -9, marginLeft: -13 }, 'ns-resize', (e) => startCropResize(e, 0, 1), 'h')}
      {zone('e', { right: -9, top: '50%', marginTop: -13 }, 'ew-resize', (e) => startCropResize(e, 1, 0), 'v')}
      {zone('w', { left: -9, top: '50%', marginTop: -13 }, 'ew-resize', (e) => startCropResize(e, -1, 0), 'v')}
    </>
  );

  const ring = selected
    ? `1.5px solid ${SELECTION}`
    : hovered
      ? '1.5px solid rgba(59,130,246,0.45)'
      : 'none';

  const imgStyle = box
    ? {
        position: 'absolute' as const,
        left: box.ix,
        top: box.iy,
        width: box.iw,
        height: box.ih,
        maxWidth: 'none',
      }
    : { width: '100%' };

  return (
    <div
      ref={(el) => {
        root.current = el;
        rootRef?.(el);
      }}
      data-image-block="true"
      data-selected={selected || undefined}
      data-cropping={cropping || undefined}
      onMouseDown={startDrag}
      onDoubleClick={enterCrop}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: frameH,
        outline: ring,
        outlineOffset: 0,
        borderRadius: 12,
        cursor: cropping ? 'grab' : 'move',
        userSelect: 'none',
        zIndex: cropping ? 30 : selected ? 10 : undefined,
      }}
    >
      {/* The whole artwork, ghosted beyond the frame — crop mode's map. */}
      {cropping && box && (
        <img
          src={src}
          alt=""
          draggable={false}
          aria-hidden
          data-image-block-ghost="true"
          style={{ ...imgStyle, opacity: 0.3, pointerEvents: 'none', borderRadius: 0 }}
        />
      )}

      {/* The frame — the window onto the artwork. */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          borderRadius: cropping ? 0 : 12,
        }}
      >
        <img
          ref={imgRef}
          src={src}
          alt=""
          draggable={false}
          data-image-block-img="true"
          style={{ ...imgStyle, opacity }}
        />
        {/* Thirds guides — composition lines while the crop is live. */}
        {cropping && (
          <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {[1, 2].map((i) => (
              <div
                key={`v${i}`}
                style={{
                  position: 'absolute',
                  left: `${(i * 100) / 3}%`,
                  top: 0,
                  bottom: 0,
                  width: 1,
                  background: 'rgba(255,255,255,0.5)',
                  boxShadow: '0 0 1px rgba(0,0,0,0.4)',
                }}
              />
            ))}
            {[1, 2].map((i) => (
              <div
                key={`h${i}`}
                style={{
                  position: 'absolute',
                  top: `${(i * 100) / 3}%`,
                  left: 0,
                  right: 0,
                  height: 1,
                  background: 'rgba(255,255,255,0.5)',
                  boxShadow: '0 0 1px rgba(0,0,0,0.4)',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {handles}

      {/* Crop chrome — Done / Cancel above, zoom below. The toolbar's
          dark-pill language (#2a2a2a, 12 radius, hairline border). */}
      {cropping && (
        <>
          <div
            data-crop-actions="true"
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              bottom: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              marginBottom: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              background: '#2a2a2a',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 12,
              padding: '4px 6px',
              boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
              zIndex: 4,
              whiteSpace: 'nowrap',
            }}
          >
            <button
              type="button"
              onClick={cancelCrop}
              style={{
                background: 'none',
                border: 'none',
                color: 'rgba(255,255,255,0.55)',
                fontSize: 12,
                padding: '3px 10px',
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyCrop}
              style={{
                background: 'rgba(255,255,255,0.12)',
                border: 'none',
                color: '#fff',
                fontSize: 12,
                fontWeight: 600,
                padding: '3px 12px',
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              Done
            </button>
          </div>
          <div
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              top: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              marginTop: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: '#2a2a2a',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 12,
              padding: '6px 12px',
              boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
              zIndex: 4,
            }}
          >
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)' }}>Zoom</span>
            <input
              type="range"
              aria-label="Crop zoom"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={crop.zoom}
              onChange={(e) => onChange({ crop: { ...crop, zoom: Number(e.target.value) } })}
              style={{ width: 120, accentColor: SELECTION }}
            />
          </div>
        </>
      )}
    </div>
  );
}
