/**
 * The brand's name at the top of Setup's sidebar, edited where it is read.
 *
 * Setup used to carry a "Brand" section on the board — two fields, name and
 * slogan — which the owner removed (2026-12-01). The slogan is still a Brand
 * Strategy card; the name needed a home that costs no space on the board, and
 * the sidebar heading already IS the name. Click it, type, Enter or blur saves,
 * Escape abandons — the same behaviour as a project name on the dashboard.
 * A pencil beside the name says it can be edited; while editing there is no
 * box around the text, only the caret (owner request 2026-12-01).
 *
 * Commits once, on blur or Enter, never per keystroke: a rename regenerates the
 * slug server-side (`set_brand_slug`), and the URL follows it.
 */
import { useEffect, useRef, useState } from 'react';
import { Pencil } from './SetupIcons';

type Props = {
  name: string;
  /** Omit to render the name read-only. */
  onRename?: (name: string) => void;
};

export function BrandNameHeading({ name, onRename }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);
  // Escape blurs the field; that blur must not then save what Escape threw away.
  const cancelled = useRef(false);

  useEffect(() => {
    if (!editing) setDraft(name);
  }, [editing, name]);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  if (!onRename) {
    return <h1 className="panel-heading-title">{name}</h1>;
  }

  const commit = () => {
    setEditing(false);
    if (cancelled.current) return;
    const next = draft.trim();
    if (next && next !== name) onRename(next);
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="panel-heading-title setup-name-input"
        aria-label="Brand name"
        value={draft}
        placeholder="Brand name"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.currentTarget.blur();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancelled.current = true;
            e.currentTarget.blur();
          }
        }}
      />
    );
  }

  return (
    <h1 className="panel-heading-title">
      <button
        type="button"
        className="setup-name-button"
        title="Rename brand"
        aria-label={`${name || 'Brand'} — rename`}
        onClick={() => {
          cancelled.current = false;
          setEditing(true);
        }}
      >
        <span className="setup-name-text">{name || 'Untitled brand'}</span>
        <Pencil size={13} className="setup-name-pencil" />
      </button>
    </h1>
  );
}
