// The Beat 3 panel (design "`src/ui/flashback`", R8.1 to R8.5, R12.5, R18.4,
// R19.1, R19.3, R19.6). The phone first shows the "Master Quang" last-slot
// message. At the `frozen` step the laptop shows the 300,000,000 VND balance in
// the alert tone (`data-tone="alert"`, bright red in flashback.css) with the
// ACCOUNT FROZEN line; under Reduce effects the frozen balance line receives a
// motionless highlight in place of the World's canvas shake (R18.4). At `gone`
// the "Master Quang" message is replaced by `User does not exist`; then the
// explanation and Continue. A remount reads `ref ?? adoptedStepFor(state)`.
import { advanceBeat, getBeat } from '../../engine';
import { t } from '../../locales/ui';
import { progressOf } from '../../presentation/progress';
import { adoptedStepFor } from '../../presentation/router';
import { SEQUENCES } from '../../presentation/sequences';
import { useEngineState } from '../hooks';
import { BeatPanel } from './BeatPanel';
import { ContinueControl } from './ContinueControl';
import { usePresentation, usePresentationLanguage, usePresentationSelector, useStepRef } from './hooks';
import { MessageArrival } from './MessageArrival';
import { FLASHBACK_UI_KEYS } from './uiKeys';
const stepIndex = (id: string): number => SEQUENCES.beat3.steps.findIndex((step) => step.id === id);
const INTRO_STEP = stepIndex('intro');
const FROZEN_STEP = stepIndex('frozen');
const GONE_STEP = stepIndex('gone');
const EXPLANATION_STEP = stepIndex('explanation');
export function Beat3Panel() {
  const { store } = usePresentation();
  const language = usePresentationLanguage();
  const beat = usePresentationSelector(getBeat);
  const state = useEngineState(store);
  const ref = useStepRef() ?? adoptedStepFor(state);
  if (beat !== 3) return null;
  const { reached } = progressOf('beat3', ref);
  const showFrozen = reached >= FROZEN_STEP;
  const showGone = reached >= GONE_STEP;
  const showLastSlot = reached >= INTRO_STEP && !showGone;
  const showExplanation = reached >= EXPLANATION_STEP;
  return (
    <BeatPanel
      explanationVisible={showExplanation}
      continueSlot={showExplanation ? <ContinueControl action={advanceBeat()} /> : undefined}
    >
      {showLastSlot || showGone ? (
        <div
          className="phone-screen"
          role="region"
          aria-label={t(language, FLASHBACK_UI_KEYS.regionPhone)}
          data-testid="phone-screen"
        >
          {showGone ? (
            <MessageArrival
              key="beat3-gone"
              as="p"
              kind="beat3"
              step={GONE_STEP}
              className="phone-message"
              data-testid="beat3-gone"
              data-evidence={FLASHBACK_UI_KEYS.beat3Gone}
            >
              {t(language, FLASHBACK_UI_KEYS.beat3Gone)}
            </MessageArrival>
          ) : (
            <MessageArrival
              key="beat3-last-slot"
              as="p"
              kind="beat3"
              step={INTRO_STEP}
              className="phone-message"
              data-testid="beat3-last-slot"
              data-evidence={FLASHBACK_UI_KEYS.beat3LastSlot}
            >
              {t(language, FLASHBACK_UI_KEYS.beat3LastSlot)}
            </MessageArrival>
          )}
        </div>
      ) : null}
      {showFrozen ? (
        <div
          className="laptop-screen"
          role="region"
          aria-label={t(language, FLASHBACK_UI_KEYS.regionLaptop)}
          data-testid="laptop-screen"
          data-tone="alert"
        >
          <MessageArrival
            as="p"
            kind="beat3"
            step={FROZEN_STEP}
            effect="beat3Shake"
            itemId="balance"
            className="laptop-line"
            data-testid="beat3-balance"
            data-evidence={FLASHBACK_UI_KEYS.beat3Balance}
          >
            {t(language, FLASHBACK_UI_KEYS.beat3Balance)}
          </MessageArrival>
          <p className="laptop-line" data-testid="beat3-frozen" data-evidence={FLASHBACK_UI_KEYS.beat3Frozen}>
            {t(language, FLASHBACK_UI_KEYS.beat3Frozen)}
          </p>
        </div>
      ) : null}
    </BeatPanel>
  );
}
