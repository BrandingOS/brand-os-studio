/**
 * /onboard-brand/invent — the owner has no logo, no colours, only an idea of a
 * business. The product does the thinking.
 *
 * The step is in the URL and the router owns it; a step the draft cannot show
 * is clamped to the furthest one it can. Read `README.md` before changing this.
 */
import { useEffect } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { BrandMark } from '@/features/onboarding-v4/components/BrandMark';
import { CosmosShell } from '@/features/onboarding-v4/components/CosmosShell';
import { FlowSwitch } from '@/features/onboarding-v4/components/FlowSwitch';
import { FooterCTA } from '@/features/onboarding-v4/components/FooterCTA';
import { DsButton } from '@/shared/ds';
import { useDirector } from '../model/directorStore';
import { STEP_META, isStep, reachable, type StepId } from '../model/steps';
import { PartRail } from './PartRail';
import { BriefStep } from './steps/BriefStep';
import { BuildStep } from './steps/BuildStep';
import { DoneStep } from './steps/DoneStep';
import { IdeasStep } from './steps/IdeasStep';
import { WorldStep } from './steps/WorldStep';
import './director.css';

export function DirectorScreen() {
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const state = useDirector();
  const raw = sp.get('step');
  const want: StepId = isStep(raw) ? raw : 'brief';
  const then = sp.get('then');

  const search = (step: StepId) => {
    const next = new URLSearchParams(sp);
    if (step === 'brief') next.delete('step');
    else next.set('step', step);
    return next;
  };
  const go = (step: StepId, replace = false) => setSp(search(step), { replace });

  useEffect(() => { window.scrollTo({ top: 0 }); }, [want]);

  // Once built, the draft steps are behind the owner.
  const step: StepId = state.committed && want !== 'build' ? reachable('done', state) : reachable(want, state);
  if (step !== want) {
    const q = search(step).toString();
    return <Navigate to={{ search: q ? `?${q}` : '' }} replace />;
  }

  const withThen = (path: string) => (then ? `${path}?then=${encodeURIComponent(then)}` : path);
  const meta = STEP_META[step];
  const chosen = state.worlds.find((w) => w.id === state.chosenId);

  return (
    <CosmosShell variant="create">
      <div className="bd-page" data-step={step}>
        <header className="cosmos-header cosmos-header-create">
          <BrandMark />
          <h1>{step === 'world' && chosen ? chosen.brief.name : meta.title}</h1>
          <p className="subtitle">{meta.subtitle}</p>
          {step === 'brief' && (
            <div className="flow-switches">
              <FlowSwitch to={withThen('/onboard-brand')} prefix="Already have a brand?" emphasis="Upload it" />
              <FlowSwitch to={withThen('/onboard-brand/logo')} prefix="Have a logo?" emphasis="Start from it" />
            </div>
          )}
          {step !== 'build' && step !== 'done' && <PartRail current={step} />}
        </header>

        {step === 'brief' && <BriefStep onSubmit={() => go('ideas')} />}
        {step === 'ideas' && <IdeasStep onOpen={(id) => { state.choose(id); go('world'); }} />}
        {step === 'world' && <WorldStep />}
        {step === 'build' && <BuildStep onDone={() => go('done', true)} />}
        {step === 'done' && <DoneStep />}

        {step === 'brief' && (
          <FooterCTA
            label="Think of ideas"
            disabled={!state.name.trim()}
            caption={!state.name.trim() ? 'Give it a name to start.' : state.about.trim() ? undefined : 'A sentence about it makes the ideas much better.'}
            onClick={() => go('ideas')}
            onBack={() => navigate(withThen('/onboard-brand'))}
          />
        )}
        {step === 'ideas' && (
          <div className="footer-cta has-back"><DsButton tone="tertiary" onClick={() => go('brief')}>← Back to the brief</DsButton></div>
        )}
        {step === 'world' && (
          <div className="bd-dock">
            <FooterCTA label="Build this brand" onClick={() => go('build')} onBack={() => go('ideas')} />
          </div>
        )}
      </div>
    </CosmosShell>
  );
}
