/**
 * Vectorizer Lab — `/tools/vectorizer`.
 *
 * A bench for the PNG → SVG machine: drop logos in, see the SVG beside (or
 * over) the original at any zoom, see exactly where they differ, and see the
 * same file through the engines this one replaces. Everything runs in the
 * browser; nothing is uploaded and nothing costs anything.
 *
 * Feature-local on purpose (rung F): it is a test surface for one engine.
 * When the engine moves into onboarding/Setup it goes as `engine/`, not as
 * this page.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Copy, Download, ImagePlus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import {
  DsBadge,
  DsBanner,
  DsButton,
  DsChip,
  DsDropZone,
  DsEmptyState,
  DsEyebrow,
  DsSegmented,
  DsSwitch,
  LoadingPill,
} from '@/shared/ds';
import { downloadSVG } from '@/features/tools/logo-to-svg/traceImage';
import { pixelsToDataUrl } from './engine/raster';
import { DEFAULT_SETTINGS, type VectorizeSettings } from './engine/types';
import {
  ENGINE_LABEL,
  isFailure,
  vectorize,
  type EngineId,
  type EngineResult,
  type VectorizeReport,
} from './engine/vectorize';
import { sampleLogos } from './samples';
import './vectorizerLab.css';

const ACCEPT = 'image/png,image/jpeg,image/webp';
const ICON = { size: 16, strokeWidth: 1.8 } as const;

type Status = 'queued' | 'running' | 'done' | 'error';

interface Item {
  id: string;
  file: File;
  url: string;
  status: Status;
  stage?: string;
  report?: VectorizeReport;
  error?: string;
}

type View = 'side' | 'swipe' | 'diff';
type Ground = 'checker' | 'light' | 'dark';
type Zoom = 'fit' | '2' | '4' | '8';

const pct = (v: number, digits = 1) => `${(v * 100).toFixed(digits)}%`;
const kb = (bytes: number) => (bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`);
const ms = (v: number) => (v < 1000 ? `${Math.round(v)} ms` : `${(v / 1000).toFixed(1)} s`);
let nextId = 1;

function matchTone(match: number): 'success' | 'warning' | 'danger' {
  return match >= 0.985 ? 'success' : match >= 0.95 ? 'warning' : 'danger';
}

/** A blob url for an SVG string that lives as long as the string does. */
function useSvgUrl(svg: string | undefined): string | undefined {
  const url = useMemo(() => (svg ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })) : undefined), [svg]);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  return url;
}

export default function VectorizerLabPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [settings, setSettings] = useState<VectorizeSettings>(DEFAULT_SETTINGS);
  const [compare, setCompare] = useState(true);
  const [view, setView] = useState<View>('side');
  const [ground, setGround] = useState<Ground>('checker');
  const [zoom, setZoom] = useState<Zoom>('fit');
  const [swipe, setSwipe] = useState(50);
  const [shown, setShown] = useState<EngineId>('brandingos');
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const running = useRef(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const compareRef = useRef(compare);
  compareRef.current = compare;

  const patch = useCallback((id: string, next: Partial<Item>) => {
    setItems((list) => list.map((it) => (it.id === id ? { ...it, ...next } : it)));
  }, []);

  // One at a time: a queue, so twenty logos do not trace at once.
  const pump = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      for (;;) {
        const next = itemsRef.current.find((it) => it.status === 'queued');
        if (!next) break;
        patch(next.id, { status: 'running', stage: 'Starting', error: undefined });
        try {
          const report = await vectorize(next.file, settingsRef.current, {
            compare: compareRef.current,
            onStage: (stage) => patch(next.id, { stage }),
          });
          patch(next.id, { status: 'done', report, stage: undefined });
        } catch (err) {
          patch(next.id, { status: 'error', error: (err as Error).message, stage: undefined });
        }
        // Let React commit before the next read of the queue.
        await new Promise((r) => setTimeout(r, 0));
      }
    } finally {
      running.current = false;
    }
  }, [patch]);

  useEffect(() => {
    if (items.some((it) => it.status === 'queued')) void pump();
  }, [items, pump]);

  const addFiles = useCallback((files: Iterable<File>) => {
    const added: Item[] = [];
    for (const file of files) {
      if (!ACCEPT.split(',').includes(file.type)) continue;
      added.push({ id: `v${nextId++}`, file, url: URL.createObjectURL(file), status: 'queued' });
    }
    if (added.length === 0) return;
    setItems((list) => [...list, ...added]);
    setSelectedId((cur) => cur ?? added[0].id);
  }, []);

  const rerun = useCallback((ids?: string[]) => {
    setItems((list) =>
      list.map((it) => (!ids || ids.includes(it.id) ? { ...it, status: 'queued', report: undefined, error: undefined } : it)),
    );
  }, []);

  const remove = useCallback((id: string) => {
    setItems((list) => {
      const gone = list.find((it) => it.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return list.filter((it) => it.id !== id);
    });
    setSelectedId((cur) => (cur === id ? null : cur));
  }, []);

  useEffect(() => () => itemsRef.current.forEach((it) => URL.revokeObjectURL(it.url)), []);

  const selected = items.find((it) => it.id === selectedId) ?? items[0];
  const report = selected?.report;
  const engines: EngineResult[] = useMemo(() => {
    if (!report) return [];
    return [report.best, ...report.comparisons.filter((r): r is EngineResult => !isFailure(r))];
  }, [report]);
  const current = engines.find((e) => e.engine === shown) ?? report?.best;
  const svgUrl = useSvgUrl(current?.svg);
  const heatUrl = useMemo(() => (current ? pixelsToDataUrl(current.fidelity.heatmap) : undefined), [current]);

  useEffect(() => setShown('brandingos'), [selected?.id]);

  const set = <K extends keyof VectorizeSettings>(key: K, value: VectorizeSettings[K]) =>
    setSettings((s) => ({ ...s, [key]: value }));

  // Zoomed, the image is laid out at exactly N× its own size. Both limits have
  // to be lifted: with only the width set, the pane's max-height squashed the
  // box, and an SVG then drew itself small inside it — the two panes stopped
  // showing the same thing.
  const imgStyle: React.CSSProperties =
    zoom === 'fit' || !report
      ? {}
      : {
          width: report.width * Number(zoom),
          height: report.height * Number(zoom),
          maxWidth: 'none',
          maxHeight: 'none',
        };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const copySvg = async () => {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(current.svg);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard refused — the download still works */
    }
  };

  // Keep both panes scrolled together when zoomed side by side.
  const paneA = useRef<HTMLDivElement>(null);
  const paneB = useRef<HTMLDivElement>(null);
  const syncing = useRef(false);
  const sync = (from: 'a' | 'b') => {
    if (syncing.current) return;
    const src = from === 'a' ? paneA.current : paneB.current;
    const dst = from === 'a' ? paneB.current : paneA.current;
    if (!src || !dst) return;
    syncing.current = true;
    dst.scrollLeft = src.scrollLeft;
    dst.scrollTop = src.scrollTop;
    requestAnimationFrame(() => (syncing.current = false));
  };

  return (
    <div className="vz-page">
      <header className="vz-header">
        <Link to="/tools/logo-to-svg" className="vz-back">
          <ArrowLeft {...ICON} /> Tools
        </Link>
        <DsEyebrow>Lab</DsEyebrow>
        <h1 className="vz-title">Logo vectorizer</h1>
        <p className="vz-lede">
          PNG in, editable SVG out — the same shapes and the exact same colours. Straight edges come out as straight
          lines, round ones as real curves, corners sharp. It runs in your browser, so nothing is uploaded and nothing
          costs anything, and every result is drawn back and compared with the original.
        </p>
      </header>

      <div className="vz-layout">
        <aside className="vz-side">
          <DsDropZone
            className={dragging ? 'vz-drop is-over' : 'vz-drop'}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileInput.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileInput.current?.click()}
          >
            <ImagePlus size={22} strokeWidth={1.8} />
            <div className="vz-drop-title">Drop logos here</div>
            <div className="vz-drop-hint">PNG, JPG or WebP · as many as you like</div>
          </DsDropZone>
          <input
            ref={fileInput}
            type="file"
            accept={ACCEPT}
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <div className="vz-side-actions">
            <DsChip dashed onClick={() => void sampleLogos().then(addFiles)}>
              <Sparkles size={14} strokeWidth={1.8} /> Add sample logos
            </DsChip>
            {items.length > 0 && (
              <DsChip onClick={() => rerun()}>
                <RotateCcw size={14} strokeWidth={1.8} /> Run all again
              </DsChip>
            )}
          </div>

          <ul className="vz-list" aria-label="Logos">
            {items.map((it) => {
              const m = it.report?.best.fidelity.match;
              return (
                <li key={it.id}>
                  <button
                    type="button"
                    className={`vz-row${it.id === selected?.id ? ' is-active' : ''}`}
                    onClick={() => setSelectedId(it.id)}
                  >
                    <span className="vz-thumb">
                      <img src={it.url} alt="" />
                    </span>
                    <span className="vz-row-meta">
                      <span className="vz-row-name">{it.file.name}</span>
                      <span className="vz-row-status">
                        {it.status === 'done' && m !== undefined && <DsBadge tone={matchTone(m)}>{pct(m)}</DsBadge>}
                        {it.status === 'running' && (it.stage ?? 'Working')}
                        {it.status === 'queued' && 'Waiting'}
                        {it.status === 'error' && <DsBadge tone="danger">Failed</DsBadge>}
                      </span>
                    </span>
                  </button>
                  <button type="button" className="vz-row-remove" aria-label={`Remove ${it.file.name}`} onClick={() => remove(it.id)}>
                    <Trash2 {...ICON} />
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <main className="vz-main">
          {!selected ? (
            <DsEmptyState
              actions={
                <DsChip dashed onClick={() => void sampleLogos().then(addFiles)}>
                  Add sample logos
                </DsChip>
              }
            >
              Drop a logo on the left to start.
            </DsEmptyState>
          ) : (
            <>
              <div className="vz-toolbar">
                <DsSegmented
                  aria-label="View"
                  value={view}
                  onChange={(v) => setView(v as View)}
                  options={[
                    { value: 'side', label: 'Side by side' },
                    { value: 'swipe', label: 'Swipe' },
                    { value: 'diff', label: 'Difference' },
                  ]}
                />
                <DsSegmented
                  aria-label="Background"
                  value={ground}
                  onChange={(v) => setGround(v as Ground)}
                  options={[
                    { value: 'checker', label: 'Checker' },
                    { value: 'light', label: 'Light' },
                    { value: 'dark', label: 'Dark' },
                  ]}
                />
                <DsSegmented
                  aria-label="Zoom"
                  value={zoom}
                  onChange={(v) => setZoom(v as Zoom)}
                  options={[
                    { value: 'fit', label: 'Fit' },
                    { value: '2', label: '2×' },
                    { value: '4', label: '4×' },
                    { value: '8', label: '8×' },
                  ]}
                />
              </div>

              {selected.status === 'error' && (
                <DsBanner tone="danger" actionLabel="Try again" onAction={() => rerun([selected.id])}>
                  {selected.error}
                </DsBanner>
              )}

              {(selected.status === 'running' || selected.status === 'queued') && (
                <div className="vz-working">
                  <LoadingPill label={selected.stage ?? 'Waiting for the logo before it'} />
                </div>
              )}

              {report && current && (
                <>
                  {report.warnings.map((w) => (
                    <DsBanner key={w} tone="warning">
                      {w}
                    </DsBanner>
                  ))}

                  <div className={`vz-stage vz-stage--${view}`} data-ground={ground}>
                    {view === 'side' && (
                      <>
                        <figure className="vz-pane">
                          <figcaption>Original PNG</figcaption>
                          <div className="vz-pane-scroll" ref={paneA} onScroll={() => sync('a')}>
                            <img className="vz-raster" src={selected.url} alt="Original" style={imgStyle} />
                          </div>
                        </figure>
                        <figure className="vz-pane">
                          <figcaption>SVG · {ENGINE_LABEL[current.engine]}</figcaption>
                          <div className="vz-pane-scroll" ref={paneB} onScroll={() => sync('b')}>
                            <img src={svgUrl} alt="Vector result" style={imgStyle} />
                          </div>
                        </figure>
                      </>
                    )}
                    {view === 'swipe' && (
                      <figure className="vz-pane">
                        <figcaption>
                          Original on the left of the line · SVG on the right
                        </figcaption>
                        <div className="vz-pane-scroll">
                          <div className="vz-swipe" style={imgStyle}>
                            <img className="vz-raster" src={selected.url} alt="Original" />
                            <img
                              className="vz-swipe-top"
                              src={svgUrl}
                              alt="Vector result"
                              style={{ clipPath: `inset(0 0 0 ${swipe}%)` }}
                            />
                            <span className="vz-swipe-line" style={{ left: `${swipe}%` }} />
                          </div>
                        </div>
                        <input
                          className="vz-range"
                          type="range"
                          min={0}
                          max={100}
                          value={swipe}
                          onChange={(e) => setSwipe(Number(e.target.value))}
                          aria-label="Swipe position"
                        />
                      </figure>
                    )}
                    {view === 'diff' && (
                      <figure className="vz-pane">
                        <figcaption>Red marks pixels that differ visibly · grey is identical</figcaption>
                        <div className="vz-pane-scroll vz-pane-scroll--plain">
                          <img className="vz-raster" src={heatUrl} alt="Difference map" style={imgStyle} />
                        </div>
                      </figure>
                    )}
                  </div>

                  <section className="vz-metrics" aria-label="Result">
                    <div className="vz-metric">
                      <DsEyebrow>Match</DsEyebrow>
                      <strong data-testid="vz-match">{pct(current.fidelity.match, 2)}</strong>
                      <span>of the logo's area is identical</span>
                    </div>
                    <div className="vz-metric">
                      <DsEyebrow>Visible difference</DsEyebrow>
                      <strong>{pct(current.fidelity.pixelsOff, 2)}</strong>
                      <span>of pixels, all on edges</span>
                    </div>
                    <div className="vz-metric">
                      <DsEyebrow>Shapes</DsEyebrow>
                      <strong>{current.pathCount}</strong>
                      <span>{current.pathCount === 1 ? 'path' : 'paths'}, one per colour</span>
                    </div>
                    <div className="vz-metric">
                      <DsEyebrow>File</DsEyebrow>
                      <strong>{kb(current.bytes)}</strong>
                      <span>
                        {report.width}×{report.height} · {ms(report.totalMs)}
                      </span>
                    </div>
                  </section>

                  {current.shapes && (
                    <section className="vz-card" aria-label="Shapes">
                      <div className="vz-card-head">
                        <DsEyebrow>What it recognised</DsEyebrow>
                        <span className="vz-muted">{current.shapes.nodes} points in the whole file</span>
                      </div>
                      <div className="vz-shapes" data-testid="vz-shapes">
                        {(
                          [
                            [current.shapes.lines, 'straight line', 'straight lines'],
                            [current.shapes.circles, 'circle', 'circles'],
                            [current.shapes.arcs, 'arc', 'arcs'],
                            [current.shapes.curves, 'smooth curve', 'smooth curves'],
                            [current.shapes.corners, 'sharp corner', 'sharp corners'],
                            [current.shapes.rounded, 'rounded corner', 'rounded corners'],
                          ] as [number, string, string][]
                        )
                          .filter(([count]) => count > 0)
                          .map(([count, one, many]) => (
                            <span className="vz-shape" key={one}>
                              <strong>{count}</strong> {count === 1 ? one : many}
                            </span>
                          ))}
                      </div>
                      {current.shapes.checked > 0 && (
                        <p className="vz-muted vz-note">
                          {current.shapes.checked} {current.shapes.checked === 1 ? 'corner was' : 'corners were'} drawn
                          both sharp and rounded, and the original's pixels chose.
                        </p>
                      )}
                    </section>
                  )}

                  <section className="vz-card" aria-label="Colours">
                    <div className="vz-card-head">
                      <DsEyebrow>Colours</DsEyebrow>
                      {current.exactColors ? (
                        <DsBadge tone="success">Exact hex from the original</DsBadge>
                      ) : (
                        <DsBadge tone="warning">Colours changed</DsBadge>
                      )}
                    </div>
                    <div className="vz-swatches">
                      {report.palette.colors.map((c) => (
                        <div className="vz-swatch" key={c.hex}>
                          <span className="vz-swatch-chip" style={{ background: c.hex }} />
                          <span className="vz-swatch-hex">{c.hex.toUpperCase()}</span>
                          <span className="vz-swatch-share">
                            {pct(c.share, 0)}
                            {report.palette.background?.hex === c.hex ? ' · background' : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="vz-card" aria-label="Engines">
                    <div className="vz-card-head">
                      <DsEyebrow>Engines</DsEyebrow>
                      <span className="vz-muted">Pick one to see its SVG above</span>
                    </div>
                    <table className="vz-table">
                      <thead>
                        <tr>
                          <th>Engine</th>
                          <th>Match</th>
                          <th>Visible diff</th>
                          <th>Exact colours</th>
                          <th>Paths</th>
                          <th>Size</th>
                          <th>Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {engines.map((e) => (
                          <tr
                            key={e.engine}
                            className={e.engine === current.engine ? 'is-active' : undefined}
                            onClick={() => setShown(e.engine)}
                          >
                            <td>
                              <button type="button" className="vz-link" onClick={() => setShown(e.engine)}>
                                {ENGINE_LABEL[e.engine]}
                              </button>
                              {e.candidate && <span className="vz-muted"> · {e.candidate}</span>}
                            </td>
                            <td>
                              <DsBadge tone={matchTone(e.fidelity.match)}>{pct(e.fidelity.match, 2)}</DsBadge>
                            </td>
                            <td>{pct(e.fidelity.pixelsOff, 2)}</td>
                            <td>{e.exactColors ? 'Yes' : 'No'}</td>
                            <td>{e.pathCount}</td>
                            <td>{kb(e.bytes)}</td>
                            <td>{ms(e.ms)}</td>
                          </tr>
                        ))}
                        {report.comparisons.filter(isFailure).map((f) => (
                          <tr key={f.engine}>
                            <td>{ENGINE_LABEL[f.engine]}</td>
                            <td colSpan={6} className="vz-muted">
                              Failed: {f.error}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {report.candidates.length > 1 && (
                      <p className="vz-muted vz-note">
                        Tried{' '}
                        {report.candidates
                          .map((c) => `${c.candidate} (${pct(c.fidelity.match, 2)})`)
                          .join(', ')}{' '}
                        and kept the closest.
                      </p>
                    )}
                  </section>

                  <div className="vz-actions">
                    <DsButton
                      onClick={() =>
                        downloadSVG(current.svg, `${selected.file.name.replace(/\.[^.]+$/, '')}.svg`)
                      }
                    >
                      <Download {...ICON} /> Download SVG
                    </DsButton>
                    <DsButton tone="secondary" onClick={() => void copySvg()}>
                      <Copy {...ICON} /> {copied ? 'Copied' : 'Copy SVG code'}
                    </DsButton>
                  </div>
                </>
              )}

              <section className="vz-card" aria-label="Settings">
                <div className="vz-card-head">
                  <DsEyebrow>Settings</DsEyebrow>
                  <DsButton tone="tertiary" size="sm" onClick={() => rerun(selected ? [selected.id] : undefined)}>
                    <RotateCcw {...ICON} /> Run this logo again
                  </DsButton>
                </div>
                <div className="vz-settings">
                  <DsSwitch
                    checked={settings.autoTune}
                    onChange={(v) => set('autoTune', v)}
                    label="Recommended settings"
                  />
                  <DsSwitch
                    checked={settings.checkCorners}
                    onChange={(v) => set('checkCorners', v)}
                    label="Check doubtful corners against the pixels"
                  />
                  <DsSwitch checked={compare} onChange={setCompare} label="Also run the other engines, to compare" />

                  <div className="vz-field">
                    <span>Background</span>
                    <DsSegmented
                      aria-label="Background colour"
                      value={settings.background}
                      onChange={(v) => set('background', v as VectorizeSettings['background'])}
                      options={[
                        { value: 'keep', label: 'Keep' },
                        { value: 'remove', label: 'Remove' },
                      ]}
                    />
                  </div>

                  <label className="vz-field">
                    <span>
                      Colour tolerance <em>{settings.colorTolerance}</em>
                    </span>
                    <input
                      className="vz-range"
                      type="range"
                      min={4}
                      max={64}
                      value={settings.colorTolerance}
                      onChange={(e) => set('colorTolerance', Number(e.target.value))}
                    />
                    <small>How close two shades must be to count as one colour.</small>
                  </label>

                  <label className="vz-field">
                    <span>
                      Ignore specks under <em>{settings.speckle} px</em>
                    </span>
                    <input
                      className="vz-range"
                      type="range"
                      min={0}
                      max={8}
                      step={0.5}
                      value={settings.speckle}
                      onChange={(e) => set('speckle', Number(e.target.value))}
                    />
                  </label>

                  {!settings.autoTune && (
                    <>
                      <div className="vz-field">
                        <span>Outline</span>
                        <DsSegmented
                          aria-label="Outline"
                          value={settings.curve}
                          onChange={(v) => set('curve', v as VectorizeSettings['curve'])}
                          options={[
                            { value: 'spline', label: 'Curves' },
                            { value: 'polygon', label: 'Straight lines only' },
                          ]}
                        />
                      </div>
                      <label className="vz-field">
                        <span>
                          Precision <em>{settings.precision} px</em>
                        </span>
                        <input
                          className="vz-range"
                          type="range"
                          min={0.05}
                          max={0.5}
                          step={0.01}
                          value={settings.precision}
                          onChange={(e) => set('precision', Number(e.target.value))}
                        />
                        <small>How far a curve may sit from the traced edge. Smaller follows it more closely, with more points.</small>
                      </label>
                      <label className="vz-field">
                        <span>
                          Corners at <em>{settings.cornerThreshold}°</em>
                        </span>
                        <input
                          className="vz-range"
                          type="range"
                          min={15}
                          max={80}
                          value={settings.cornerThreshold}
                          onChange={(e) => set('cornerThreshold', Number(e.target.value))}
                        />
                        <small>How much sharper than the curve around it a turn must be to count as a corner.</small>
                      </label>
                    </>
                  )}
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
