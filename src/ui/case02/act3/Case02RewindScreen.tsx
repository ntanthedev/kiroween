// `C2_SCARE_06` blackout tape-seek rewind screen (`20:45 -> 19:12`)
// (case-02-rewind-and-notebook/6.1; design §4, §6.3, R3.6, R18.2).
//
// Shown strictly while `rewind` is `'running'` or `'held'`, with magnetic scanlines
// (`still` dim overlay under `reduceEffects`) and zero action buttons.
import { getCase02Preferences } from '../../../engine/case02';
import {
  case02ProgressOf,
  hasReachedCase02Step,
} from '../../../presentation/case02';
import {
  useCase02EffectiveStep,
  useCase02Presentation,
  useCase02StepRef,
  useCase02StoreSelector,
} from './context';

export function Case02RewindScreen() {
  const { store } = useCase02Presentation();
  const reduceEffects = useCase02StoreSelector(
    store,
    (s) => getCase02Preferences(s).reduceEffects,
  );
  const stepRef = useCase02StepRef();
  const effective = useCase02EffectiveStep();
  const progress = case02ProgressOf('rewind', effective);
  const showScanlines = hasReachedCase02Step('rewind', 'power_hum', effective);
  const status = stepRef?.kind === 'rewind' ? stepRef.status : 'running';

  return (
    <div
      className={`case02-rewind-screen ${reduceEffects ? 'is-reduced' : 'is-full'}`}
      data-testid="case02-rewind-screen"
      data-step-id={progress.stepId ?? 'cut'}
      data-status={status}
      data-variant={reduceEffects ? 'still' : 'full'}
      aria-live="polite"
    >
      {showScanlines ? (
        <div
          className="case02-rewind-scanlines"
          data-testid="case02-tape-scanlines"
          data-variant={reduceEffects ? 'still' : 'animated'}
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
