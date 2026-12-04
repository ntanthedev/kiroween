// The Consequence screen (design "`src/ui/flashback`", R11.1 to R11.8,
// R19.1). It shows the title, the text and the money line of the Consequence the
// Engine returned for the recorded Final_Choice, all as Evidence_Text, and the
// matching `ConsequenceScene` starting at the `scene` step of `consequence`.
// The screen holds no text of the two other outcomes and no element that states
// or implies a return of the 300,000,000 VND. The Continue control shows at the
// `settled` step of the `consequence` sequence, or at once when a remount reads
// `ref ?? adoptedStepFor(state)`. There is no back or close control.
import { getConsequence, proceedFromConsequence } from '../../engine';
import { t } from '../../locales/ui';
import { progressOf } from '../../presentation/progress';
import { adoptedStepFor } from '../../presentation/router';
import { SEQUENCES } from '../../presentation/sequences';
import { useEngineState } from '../hooks';
import { ConsequenceScene } from './ConsequenceScene';
import { ContinueControl } from './ContinueControl';
import { usePresentation, usePresentationLanguage, usePresentationSelector, useStepRef } from './hooks';
const SCENE_STEP = SEQUENCES.consequence.steps.findIndex((step) => step.id === 'scene');
const SETTLED_STEP = SEQUENCES.consequence.steps.findIndex((step) => step.id === 'settled');
export function ConsequenceScreen() {
  const { store } = usePresentation();
  const language = usePresentationLanguage();
  const consequence = usePresentationSelector(getConsequence);
  const state = useEngineState(store);
  const ref = useStepRef() ?? adoptedStepFor(state);
  if (consequence === null) return null;
  const { reached } = progressOf('consequence', ref);
  const showScene = reached >= SCENE_STEP;
  const settled = reached >= SETTLED_STEP;
  return (
    <section
      className="consequence-screen"
      data-testid="consequence-screen"
      data-outcome={consequence.outcome}
    >
      <h2 className="consequence-title" data-testid="consequence-title" data-evidence={consequence.titleKey}>
        {t(language, consequence.titleKey)}
      </h2>
      <p className="consequence-text" data-testid="consequence-text" data-evidence={consequence.textKey}>
        {t(language, consequence.textKey)}
      </p>
      <p className="consequence-money" data-testid="consequence-money" data-evidence={consequence.moneyKey}>
        {t(language, consequence.moneyKey)}
      </p>
      {showScene ? <ConsequenceScene outcome={consequence.outcome} /> : null}
      {settled ? (
        <div className="consequence-continue" data-testid="consequence-continue">
          <ContinueControl action={proceedFromConsequence()} />
        </div>
      ) : null}
    </section>
  );
}
