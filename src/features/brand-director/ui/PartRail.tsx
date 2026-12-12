/** Where the owner is. Wears the onboarding's own step dots (cosmos.css). */
import { Fragment } from 'react';
import { STEP_META, STEPS, type StepId } from '../model/steps';

const SHOWN = STEPS.filter((s) => STEP_META[s].rail);

export function PartRail({ current }: { current: StepId }) {
  const at = SHOWN.indexOf(current);
  return (
    <div className="steps bd-rail" aria-label="Progress">
      {SHOWN.map((id, i) => (
        <Fragment key={id}>
          <div className={`step-dot ${i === at ? 'is-active' : i < at ? 'is-done' : ''}`} aria-current={i === at ? 'step' : undefined}>
            <span className="step-num">{i + 1}</span>
            <span>{STEP_META[id].rail}</span>
          </div>
          {i < SHOWN.length - 1 && <span className="step-line" />}
        </Fragment>
      ))}
    </div>
  );
}
