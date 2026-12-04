// The Beat 4 panel (design "Beat 4", "Beat 4 states", DD-14; R9.1, R9.2, R9.7,
// R9.9, R9.10, R10.6, R19.4). Inside the common Beat frame it shows Ms. Lan's
// phone: the "Lt. Col. Hung - Capital Recovery" chat with the officer message of
// `getBeatContentKeys` at the `officer` step, the two follow-up messages at
// `follow1` and `follow2`, then Minh's incoming call at `call`, and the
// Phone_Action_Buttons. Items appear by `progressOf('beat4', ref)`, with
// `ref ?? adoptedStepFor(state)`, so a mount over a finished or adopted Beat 4
// shows every item at once with no arrival step (R9.10). The panel starts no
// timer, plays no sound and dispatches no Action of its own: the controller
// sends the Beat 4 report, and only a Phone_Action_Button activation reaches
// the choice gate. The "officer" appears only as text messages and Minh's call is the
// only call (R9.9, R4.9). There is no explanation line (R9.7) and no Continue.
// Items are laid out in document flow, each after the one before, so a later
// message never takes the place of an earlier item (R19.4). When Beat 4 shows,
// keyboard focus moves onto the thread region, which records no choice, so no
// button holds default focus (R10.6). The HUD clock (`23:15`) and the Decision
// Stage come from `Act3Hud` (R9.1).
import { useEffect, useRef } from 'react';
import { getBeatContentKeys } from '../../engine';
import { t } from '../../locales/ui';
import { progressOf } from '../../presentation/progress';
import { adoptedStepFor } from '../../presentation/router';
import { SEQUENCES } from '../../presentation/sequences';
import { useEngineState } from '../hooks';
import { BeatPanel } from './BeatPanel';
import { MessageArrival } from './MessageArrival';
import { PhoneActionButtons } from './PhoneActionButtons';
import { usePresentation, usePresentationLanguage, usePresentationSelector, useStepRef } from './hooks';
import { FLASHBACK_UI_KEYS } from './uiKeys';
/** The index of a `beat4` step in the sequence table. */
function stepIndex(id: string): number {
  const index = SEQUENCES.beat4.steps.findIndex((step) => step.id === id);
  if (index < 0) throw new Error(`Beat 4 has no step '${id}'.`);
  return index;
}
const OFFICER_STEP = stepIndex('officer');
const CALL_STEP = stepIndex('call');
/** The follow-up messages, each with the step that shows it (R9.8: text from UI_Text_Keys). */
const FOLLOWUPS = [
  { key: FLASHBACK_UI_KEYS.beat4Followup1, step: stepIndex('follow1') },
  { key: FLASHBACK_UI_KEYS.beat4Followup2, step: stepIndex('follow2') },
] as const;
export function Beat4Panel() {
  const { store } = usePresentation();
  const language = usePresentationLanguage();
  const content = usePresentationSelector(getBeatContentKeys);
  const state = useEngineState(store);
  const ref = useStepRef();
  const threadRef = useRef<HTMLDivElement>(null);
  const shown = content !== null && content.beat === 4;
  useEffect(() => {
    if (shown) threadRef.current?.focus();
  }, [shown]);
  if (!shown) return null;
  // `getBeatContentKeys` lists Beat 4 as the officer message, then Minh's call.
  const [officerKey, callKey] = content.contentKeys;
  const { reached } = progressOf('beat4', ref ?? adoptedStepFor(state));
  const followups = FOLLOWUPS.filter((followup) => reached >= followup.step);
  return (
    <BeatPanel>
      <div className="beat4-phone" role="region" aria-label={t(language, FLASHBACK_UI_KEYS.regionPhone)}>
        <div
          ref={threadRef}
          className="beat4-thread"
          role="region"
          tabIndex={-1}
          data-testid="beat4-thread"
          aria-label={t(language, FLASHBACK_UI_KEYS.regionThread)}
        >
          <h3 className="beat4-thread-title" data-testid="beat4-thread-title" data-evidence={FLASHBACK_UI_KEYS.beat4Thread}>
            {t(language, FLASHBACK_UI_KEYS.beat4Thread)}
          </h3>
          <ol className="beat4-messages" data-testid="beat4-messages">
            {officerKey !== undefined && reached >= OFFICER_STEP ? (
              <MessageArrival
                as="li"
                kind="beat4"
                step={OFFICER_STEP}
                className="beat4-message"
                data-testid="beat4-message"
                data-evidence={officerKey}
              >
                {t(language, officerKey)}
              </MessageArrival>
            ) : null}
            {followups.map((followup) => (
              <MessageArrival
                key={followup.key}
                as="li"
                kind="beat4"
                step={followup.step}
                className="beat4-message"
                data-testid="beat4-message"
                data-evidence={followup.key}
              >
                {t(language, followup.key)}
              </MessageArrival>
            ))}
          </ol>
        </div>
        {callKey !== undefined && reached >= CALL_STEP ? (
          <MessageArrival
            as="div"
            kind="beat4"
            step={CALL_STEP}
            className="beat4-call"
            data-testid="beat4-call"
            data-evidence={callKey}
          >
            {t(language, callKey)}
          </MessageArrival>
        ) : null}
        <PhoneActionButtons />
      </div>
    </BeatPanel>
  );
}
