/**
 * One line of copy, typed in — followed by a caret while it is the live line.
 *
 * Remount it (via `key`) for each new line. The speed adapts to the length so
 * any line finishes typing well inside a stage's beat. Assistive tech gets the
 * whole line at once: the typed characters are hidden from it, so a live
 * region announces a sentence rather than one letter per tick.
 */
import { useEffect, useState } from 'react';

/** The whole line is typed within this budget, however long it is. */
const TYPE_BUDGET_MS = 560;
const MAX_CHAR_MS = 32;

export function TypedLine({ text, className }: { text: string; className?: string }) {
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [count, setCount] = useState(reduced ? text.length : 0);

  useEffect(() => {
    if (reduced) return;
    const step = Math.min(MAX_CHAR_MS, TYPE_BUDGET_MS / Math.max(1, text.length));
    const id = window.setInterval(() => {
      setCount((n) => {
        if (n >= text.length) {
          window.clearInterval(id);
          return n;
        }
        return n + 1;
      });
    }, step);
    return () => window.clearInterval(id);
  }, [text, reduced]);

  return (
    <p className={className}>
      <span className="onb-sr">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, count)}
        <span className="onb-caret" />
      </span>
    </p>
  );
}
