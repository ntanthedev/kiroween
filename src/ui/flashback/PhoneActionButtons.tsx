// The Phone_Action_Buttons of Beat 4 (design "Beat 4", "Phone button
// activation", "Beat 4 states", DD-5, DD-14, DD-15; R10.1 to R10.6, R10.9).
// It renders the entries of `getPhoneActions` in the order returned, each with
// its UI label and its caption in full, both as Evidence_Text. The caption sits
// beside its button, not inside it, so a disabled button's look never dims it
// (R10.9). Every activation goes to the choice gate with the `phoneAction` value
// the Selector listed; the gate and the Engine decide whether it counts and
// which Final_Choice it records, so this file holds no mapping to a choice
// (R2.4). The buttons are disabled while the Engine reports `enabled: false` or
// the gate holds its in-flight lock, and removed once a Final_Choice exists.
import { useId, type KeyboardEvent, type MouseEvent } from 'react';
import { getPhoneActions, type PhoneAction } from '../../engine';
import { t } from '../../locales/ui';
import { beat4StateOf } from '../../presentation/beat4State';
import { useEngineState } from '../hooks';
import {
  useChoiceGateSnapshot,
  usePresentation,
  usePresentationLanguage,
  usePresentationSelector,
  useStepRef,
} from './hooks';
import { FLASHBACK_UI_KEYS, type FlashbackUiKey } from './uiKeys';
/** The UI label of each Phone_Action (R10.8). Display only: no choice here. */
const LABEL_KEYS: Readonly<Record<PhoneAction, FlashbackUiKey>> = {
  TRANSFER: FLASHBACK_UI_KEYS.phoneTransfer,
  DECLINE: FLASHBACK_UI_KEYS.phoneDecline,
  ANSWER: FLASHBACK_UI_KEYS.phoneAnswer,
};
export function PhoneActionButtons() {
  const { controller, store } = usePresentation();
  const language = usePresentationLanguage();
  const phoneActions = usePresentationSelector(getPhoneActions);
  const state = useEngineState(store);
  const ref = useStepRef();
  const { inFlight } = useChoiceGateSnapshot();
  const idBase = useId();
  // R10.5: once a Final_Choice is recorded the buttons are gone for the Run.
  if (phoneActions === null || beat4StateOf(state, ref) === 'chosen') return null;
  // R10.2, R10.3, R10.11: the Engine's `enabled` and the gate's lock decide.
  const disabled = !phoneActions.enabled || inFlight;
  return (
    <div
      className="phone-actions"
      role="group"
      data-testid="phone-actions"
      aria-label={t(language, FLASHBACK_UI_KEYS.regionPhoneActions)}
    >
      {phoneActions.actions.map(({ phoneAction, captionKey }) => {
        const captionId = `${idBase}-${phoneAction}-caption`;
        const labelKey = LABEL_KEYS[phoneAction];
        const onClick = (event: MouseEvent<HTMLButtonElement>) => {
          controller.choiceGate.activate(phoneAction, { kind: 'click', detail: event.detail });
        };
        const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          // Without this the browser also synthesizes a click from the key, so
          // one press would reach the gate twice.
          event.preventDefault();
          controller.choiceGate.activate(phoneAction, { kind: 'key', repeat: event.repeat });
        };
        const onKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
          if (event.key === ' ') event.preventDefault();
        };
        return (
          <div key={phoneAction} className={`phone-action-entry phone-action-entry--${phoneAction.toLowerCase()}`}>
            <button
              type="button"
              className="phone-action"
              data-testid="phone-action"
              data-phone-action={phoneAction}
              disabled={disabled}
              aria-describedby={captionId}
              onClick={onClick}
              onKeyDown={onKeyDown}
              onKeyUp={onKeyUp}
            >
              <span className="phone-action-label" data-testid="phone-action-label" data-evidence={labelKey}>
                {t(language, labelKey)}
              </span>
            </button>
            <p
              id={captionId}
              className="phone-action-caption"
              data-testid="phone-action-caption"
              data-evidence={captionKey}
            >
              {t(language, captionKey)}
            </p>
          </div>
        );
      })}
    </div>
  );
}
