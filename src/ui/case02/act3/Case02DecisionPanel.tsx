// ACT3 `DECISION` (`19:14`) — Staged 3-Choice Margaret POV Panel
// (case-02-rewind-and-notebook/6.3; design §4, §6.3, DD-4, R9.1–R9.4).
//
// Focuses neutral `#case02-decision-heading` (`tabIndex={-1}`) on mount so carryover
// `Enter` key presses never fire a choice, keeps buttons disabled until `450 ms`
// `choices_ready`, and dispatches strictly through `controller.choiceGate.activate`.
import {
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
} from 'react';
import {
  getCase02Act3View,
  getCase02Preferences,
  type Case02PovChoice,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import {
  useCase02ChoiceGateSnapshot,
  useCase02PauseOpen,
  useCase02Presentation,
  useCase02StoreSelector,
} from './context';
import { HistoricalDisclaimerBanner } from './HistoricalDisclaimerBanner';

function isActivationKey(event: ReactKeyboardEvent<HTMLButtonElement>): boolean {
  return event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar';
}

export function Case02DecisionPanel() {
  const { store, controller } = useCase02Presentation();
  const language = useCase02StoreSelector(store, (s) => getCase02Preferences(s).language);
  const view = useCase02StoreSelector(store, getCase02Act3View);
  const gateSnap = useCase02ChoiceGateSnapshot();
  const pauseOpen = useCase02PauseOpen();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  if (view === null) return null;

  const buttonsDisabled = !gateSnap.choicesReady || gateSnap.inFlight || pauseOpen;

  const handleClick = (
    choice: Case02PovChoice,
    event: MouseEvent<HTMLButtonElement>,
  ): void => {
    event.preventDefault();
    const detail = event.detail === 0 ? 1 : event.detail;
    controller.choiceGate.activate(choice, { kind: 'click', detail });
  };

  const handleKeyDown = (
    choice: Case02PovChoice,
    event: ReactKeyboardEvent<HTMLButtonElement>,
  ): void => {
    if (!isActivationKey(event)) return;
    event.preventDefault();
    controller.choiceGate.activate(choice, { kind: 'key', repeat: event.repeat });
  };

  const handleKeyUp = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (isActivationKey(event)) {
      event.preventDefault();
    }
  };

  return (
    <section
      className="case02-act3-panel"
      data-testid="case02-decision-panel"
      data-choices-ready={gateSnap.choicesReady ? 'true' : 'false'}
      aria-labelledby="case02-decision-heading"
    >
      <HistoricalDisclaimerBanner language={language} disclaimerKey={view.disclaimerKey} />

      <h2 id="case02-decision-heading" ref={headingRef} tabIndex={-1}>
        {view.beatContentKey !== null ? t(language, view.beatContentKey) : ''}
      </h2>

      <div className="case02-decision-choices" role="group" aria-labelledby="case02-decision-heading">
        {view.choices.map((item) => (
          <button
            key={item.choice}
            type="button"
            className="case02-pov-btn"
            data-testid={`case02-pov-${item.choice}`}
            aria-disabled={buttonsDisabled}
            disabled={buttonsDisabled}
            onClick={(event) => handleClick(item.choice, event)}
            onKeyDown={(event) => handleKeyDown(item.choice, event)}
            onKeyUp={handleKeyUp}
          >
            {t(language, item.labelKey)}
          </button>
        ))}
      </div>
    </section>
  );
}
