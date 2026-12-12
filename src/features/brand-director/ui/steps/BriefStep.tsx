/**
 * Step 1 — a name, one box, and how far to go.
 *
 * Nothing else is asked. What we understood is read back AS THEY TYPE, so the
 * owner can see the machine listening and correct it before any idea is drawn;
 * a questionnaire would collect the same facts and hear none of the words.
 */
import { useDeferredValue, useMemo } from 'react';
import { DsChip, DsInput, DsSegmented, DsTextArea } from '@/shared/ds';
import type { Push } from '../../core/types';
import { useDirector } from '../../model/directorStore';
import { heard, readDraft } from '../heard';

const EXAMPLES = [
  { name: 'Slowmade', about: 'A small coffee roaster for people who hate rushing. Patient, warm, a little stubborn about quality.' },
  { name: 'Tandem', about: 'Banking for freelancers. Clear, friendly, on your side when an invoice is late.' },
  { name: 'Little Molar', about: 'A dentist for kids who are scared of dentists. Gentle, funny, never in a hurry.' },
  { name: 'Moonwell', about: 'A pharmacy that stays open all night. Calm, trustworthy, close to home.' },
];
const PUSH: Array<{ value: string; label: string; says: string }> = [
  { value: '0', label: 'Familiar', says: 'Feels right at home in your trade, done properly.' },
  { value: '1', label: 'Distinctive', says: 'Clearly yours, and still clearly what you do.' },
  { value: '2', label: 'Daring', says: 'Looks like nobody else in your trade. On purpose.' },
];

export function BriefStep({ onSubmit }: { onSubmit(): void }) {
  const { name, about, push, overrides, setBrief } = useDirector();
  const draft = useDeferredValue(JSON.stringify([name, about, push, overrides]));
  const understood = useMemo(() => {
    const [n, a, p, o] = JSON.parse(draft) as [string, string, Push, typeof overrides];
    return n.trim() || a.trim() ? heard(readDraft({ name: n, about: a, push: p, overrides: o })) : null;
  }, [draft]);

  return (
    <form
      className="bd-brief"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSubmit();
      }}
    >
      <DsInput label="Name" value={name} placeholder="What is it called?" autoFocus maxLength={40} dir="auto" onChange={(e) => setBrief({ name: e.target.value, overrides: {} })} />
      <DsTextArea
        label="What is it, and how should it feel?"
        value={about}
        rows={4}
        dir="auto"
        maxLength={1200}
        placeholder="Say it the way you’d tell a friend. What you make, who it’s for, what you care about, what you’d hate to look like."
        onChange={(e) => setBrief({ about: e.target.value, overrides: {} })}
      />
      <div className="bd-heard" aria-live="polite">
        {understood && (understood.trade || understood.truths.length > 0) ? (
          <>
            <span className="bd-heard-label">We’re hearing</span>
            {understood.trade && <span className="bd-tag">{understood.trade}</span>}
            {understood.truths.map((t) => (
              <span key={t.id} className="bd-tag" title={t.evidence ? `From “${t.evidence}”` : 'Usual for this trade'}>
                {t.label}
                {t.evidence && <em>“{t.evidence}”</em>}
              </span>
            ))}
          </>
        ) : (
          <>
            <span className="bd-heard-label">Stuck? Try one</span>
            {EXAMPLES.map((x) => (
              <DsChip key={x.name} onClick={() => setBrief({ name: x.name, about: x.about, overrides: {} })}>
                {x.name}
              </DsChip>
            ))}
          </>
        )}
      </div>
      <div className="bd-push">
        <span className="bd-push-label" id="bd-push">How far should we go?</span>
        <DsSegmented aria-label="How far should we go?" options={PUSH} value={String(push)} onChange={(v) => setBrief({ push: Number(v) as Push })} />
        <p>{PUSH[push].says}</p>
      </div>
      <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
    </form>
  );
}
