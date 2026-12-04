// The Beat 1 panel (design "`src/ui/flashback`", R6.1 to R6.7, R12.5, R18.3,
// R19.1, R19.2, R19.6). Narration comes from the BeatPanel frame; the laptop
// shows the "Master Quang" ad, the 2,000,000 VND order with [Confirm], and once
// the Engine returns the deposit result, that result. At the `result` step of
// `beat1Result`, `GreenFlash` and `Fireworks` render behind the laptop text
// (or a gradual green tint >= 500 ms and still highlight under Reduce effects).
// The explanation and Continue show only when the Engine returned the
// explanation key and the `explanation` step of `beat1Result` was reached. A
// remount reads `ref ?? adoptedStepFor(state)`, so everything already revealed
// shows at once without replaying the flash or fireworks.
import type { KeyboardEvent, MouseEvent } from 'react';
import { advanceBeat, confirmTestDeposit, getBeat, getBeatContentKeys, getTestDepositResult } from '../../engine';
import { t } from '../../locales/ui';
import { progressOf } from '../../presentation/progress';
import { adoptedStepFor } from '../../presentation/router';
import { SEQUENCES } from '../../presentation/sequences';
import { useEngineState } from '../hooks';
import { BeatPanel } from './BeatPanel';
import { ContinueControl } from './ContinueControl';
import { Fireworks } from './Fireworks';
import { BEAT1_TEXT_Z_INDEX, GreenFlash } from './GreenFlash';
import { usePresentation, usePresentationLanguage, usePresentationSelector, useStepRef } from './hooks';
import { FLASHBACK_UI_KEYS } from './uiKeys';
const stepIndex = (id: string): number => SEQUENCES.beat1Result.steps.findIndex((step) => step.id === id);
const RESULT_STEP = stepIndex('result');
const EXPLANATION_STEP = stepIndex('explanation');
export function Beat1Panel() {
  const { store } = usePresentation();
  const language = usePresentationLanguage();
  const beat = usePresentationSelector(getBeat);
  const content = usePresentationSelector(getBeatContentKeys);
  const resultKey = usePresentationSelector(getTestDepositResult);
  const state = useEngineState(store);
  const ref = useStepRef() ?? adoptedStepFor(state);
  if (beat !== 1) return null;
  const { reached } = progressOf('beat1Result', ref);
  const showResult = resultKey !== null && reached >= RESULT_STEP;
  const showExplanation = resultKey !== null && (content?.explanationKey ?? null) !== null && reached >= EXPLANATION_STEP;
  // Enter and Space dispatch from keydown and cancel the browser's own click, so
  // one key press reaches the Engine once; a held key and the second click of a
  // double click do nothing.
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail > 1) return;
    store.dispatch(confirmTestDeposit());
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (event.repeat) return;
    store.dispatch(confirmTestDeposit());
  };
  const onKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === ' ') event.preventDefault();
  };
  return (
    <BeatPanel
      explanationVisible={showExplanation}
      continueSlot={showExplanation ? <ContinueControl action={advanceBeat()} /> : undefined}
    >
      <div
        className="laptop-screen beat1-laptop"
        role="region"
        aria-label={t(language, FLASHBACK_UI_KEYS.regionLaptop)}
        data-testid="laptop-screen"
      >
        {resultKey !== null ? (
          <>
            <GreenFlash />
            <Fireworks />
          </>
        ) : null}
        <div
          className="beat1-laptop-content"
          data-testid="beat1-laptop-content"
          style={{ position: 'relative', zIndex: BEAT1_TEXT_Z_INDEX }}
        >
          <p className="laptop-line" data-testid="beat1-ad" data-evidence={FLASHBACK_UI_KEYS.beat1Ad}>
            {t(language, FLASHBACK_UI_KEYS.beat1Ad)}
          </p>
          <p className="laptop-line" data-testid="beat1-order" data-evidence={FLASHBACK_UI_KEYS.beat1Order}>
            {t(language, FLASHBACK_UI_KEYS.beat1Order)}
          </p>
          <button
            type="button"
            className="beat1-confirm"
            data-testid="beat1-confirm"
            disabled={resultKey !== null}
            onClick={onClick}
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
          >
            {t(language, FLASHBACK_UI_KEYS.beat1Confirm)}
          </button>
          {showResult && resultKey !== null ? (
            <p className="laptop-line beat1-result" data-testid="beat1-result" data-evidence={resultKey}>
              {t(language, resultKey)}
            </p>
          ) : null}
        </div>
      </div>
    </BeatPanel>
  );
}
