// Phone thread 1: the "REAL-WORLD INVESTMENT VIP CLUB" group (script section 6,
// R19.2, R19.3, R19.14, D-13). It shows the group messages and the
// `[Account Check / X-Ray]` tool. The tool is enabled exactly while
// `getThread1View` returns `xRayEnabled: true`; using it dispatches `xrayThread1()`.
// The result shows once CLUE_06 is collected, which is also the case on every
// later open of the thread (D-13): the screen keeps no copy of the Engine's fact.
import {
  getCollectedClues,
  getThread1View,
  xrayThread1,
  type EngineStore,
} from '../../../engine';
import { t } from '../../../locales/ui';
import { activateProps, useLanguage, useSelector } from '../../hooks';
import '../../theme/devices.css';
import { UI_KEYS, type UiKey } from '../../uiKeys';

const MESSAGES: ReadonlyArray<{ member: UiKey; text: UiKey }> = [
  { member: UI_KEYS.thread1Member1, text: UI_KEYS.thread1Msg1 },
  { member: UI_KEYS.thread1Member2, text: UI_KEYS.thread1Msg2 },
  { member: UI_KEYS.thread1Member3, text: UI_KEYS.thread1Msg3 },
  { member: UI_KEYS.thread1Member4, text: UI_KEYS.thread1Msg4 },
];

export function Thread1({ store }: { store: EngineStore }) {
  const language = useLanguage(store);
  const view = useSelector(store, getThread1View);
  const resultShown = useSelector(store, (state) => getCollectedClues(state).includes('CLUE_06'));
  const xRayEnabled = view?.xRayEnabled === true;

  return (
    <div className="thread1" data-testid="phone-thread1">
      <ul className="group-messages">
        {MESSAGES.map((message, index) => (
          <li key={index} data-testid={`thread1-message-${index + 1}`} data-evidence={`thread1-message-${index + 1}`}>
            <strong>{t(language, message.member)}</strong>: {t(language, message.text)}
          </li>
        ))}
      </ul>
      <div className="thread1-attachment">
        <span className="thread1-attachment-icon" aria-hidden="true">
          <svg
            width="22"
            height="22"
            viewBox="0 0 22 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="2.5" width="16" height="17" rx="2.5" />
            <line x1="6.5" y1="7" x2="15.5" y2="7" />
            <line x1="6.5" y1="11" x2="12.5" y2="11" />
            <polyline points="7,15.5 9.5,17 15,13" />
          </svg>
        </span>
        <p className="screenshot" data-testid="thread1-screenshot">
          [{t(language, UI_KEYS.thread1Screenshot)}]
        </p>
      </div>
      <button
        type="button"
        className="xray-button"
        data-testid="xray-button"
        disabled={!xRayEnabled}
        {...activateProps(() => {
          if (xRayEnabled) store.dispatch(xrayThread1());
        })}
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <path d="M2 5 V2.5 H4.5 M11.5 2.5 H14 V5 M14 11 V13.5 H11.5 M4.5 13.5 H2 V11" />
          <line x1="3.5" y1="8" x2="12.5" y2="8" />
          <circle cx="8" cy="8" r="2.2" />
        </svg>
        {t(language, UI_KEYS.xrayButton)}
      </button>
      {resultShown ? (
        <div className="thread1-xray-card">
          <span className="thread1-xray-icon" aria-hidden="true">
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="9" cy="9" r="6" />
              <line x1="13.5" y1="13.5" x2="17.5" y2="17.5" />
              <line x1="6.5" y1="9" x2="11.5" y2="9" />
              <line x1="9" y1="6.5" x2="9" y2="11.5" />
            </svg>
          </span>
          <p className="xray-result" data-testid="xray-result" data-evidence="xray-result" role="status">
            {t(language, UI_KEYS.xrayResult)}
          </p>
        </div>
      ) : null}
    </div>
  );
}
