// The Beat 2 panel (design "`src/ui/flashback`", R7.1 to R7.5, R12.5, R18.4,
// R19.1, R19.6). The laptop shows the 10,000,000 VND deposit and then the
// 12,500,000 VND withdrawal; the phone shows the four group messages one after
// another by the `g1` to `g4` steps, each wrapped in `MessageArrival` (slide-in
// in full mode, motionless highlight under Reduce effects, none on remount or
// adoption). The explanation and Continue follow the `explanation` step. A
// remount reads `ref ?? adoptedStepFor(state)`, so everything already revealed
// shows at once.
import { advanceBeat, getBeat } from '../../engine';
import { t } from '../../locales/ui';
import { progressOf } from '../../presentation/progress';
import { adoptedStepFor } from '../../presentation/router';
import { GROUP_MESSAGE_COUNT, SEQUENCES } from '../../presentation/sequences';
import { useEngineState } from '../hooks';
import { BeatPanel } from './BeatPanel';
import { ContinueControl } from './ContinueControl';
import { usePresentation, usePresentationLanguage, usePresentationSelector, useStepRef } from './hooks';
import { MessageArrival } from './MessageArrival';
import { FLASHBACK_UI_KEYS } from './uiKeys';
const EXPLANATION_STEP = SEQUENCES.beat2.steps.findIndex((step) => step.id === 'explanation');
/** The group messages in arrival order: message `k` (1-based) arrives at step `g<k>`, index `k - 1`. */
const GROUP_KEYS = [
  FLASHBACK_UI_KEYS.beat2Group1,
  FLASHBACK_UI_KEYS.beat2Group2,
  FLASHBACK_UI_KEYS.beat2Group3,
  FLASHBACK_UI_KEYS.beat2Group4,
] as const;
export function Beat2Panel() {
  const { store } = usePresentation();
  const language = usePresentationLanguage();
  const beat = usePresentationSelector(getBeat);
  const state = useEngineState(store);
  const ref = useStepRef() ?? adoptedStepFor(state);
  if (beat !== 2) return null;
  const { reached } = progressOf('beat2', ref);
  const showExplanation = reached >= EXPLANATION_STEP;
  const messages = GROUP_KEYS.slice(0, GROUP_MESSAGE_COUNT).filter((_, index) => reached >= index);
  return (
    <BeatPanel
      explanationVisible={showExplanation}
      continueSlot={showExplanation ? <ContinueControl action={advanceBeat()} /> : undefined}
    >
      <div
        className="laptop-screen"
        role="region"
        aria-label={t(language, FLASHBACK_UI_KEYS.regionLaptop)}
        data-testid="laptop-screen"
      >
        <p className="laptop-line" data-testid="beat2-deposit" data-evidence={FLASHBACK_UI_KEYS.beat2Deposit}>
          {t(language, FLASHBACK_UI_KEYS.beat2Deposit)}
        </p>
        <p className="laptop-line" data-testid="beat2-withdrawal" data-evidence={FLASHBACK_UI_KEYS.beat2Withdrawal}>
          {t(language, FLASHBACK_UI_KEYS.beat2Withdrawal)}
        </p>
      </div>
      <div
        className="phone-screen"
        role="region"
        aria-label={t(language, FLASHBACK_UI_KEYS.regionPhone)}
        data-testid="phone-screen"
      >
        <p className="phone-title" data-testid="beat2-group-title" data-evidence={FLASHBACK_UI_KEYS.beat2GroupTitle}>
          {t(language, FLASHBACK_UI_KEYS.beat2GroupTitle)}
        </p>
        <ul className="phone-messages" data-testid="beat2-messages">
          {messages.map((key, index) => (
            <MessageArrival
              key={key}
              as="li"
              kind="beat2"
              step={index}
              className="phone-message"
              data-testid="beat2-message"
              data-index={index + 1}
              data-evidence={key}
            >
              {t(language, key)}
            </MessageArrival>
          ))}
        </ul>
      </div>
    </BeatPanel>
  );
}
