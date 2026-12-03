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
      <ul className="group-messages" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {MESSAGES.map((message, index) => (
          <li key={index} data-testid={`thread1-message-${index + 1}`} data-evidence={`thread1-message-${index + 1}`}>
            <strong>{t(language, message.member)}</strong>: {t(language, message.text)}
          </li>
        ))}
      </ul>
      <p className="screenshot" data-testid="thread1-screenshot">
        [{t(language, UI_KEYS.thread1Screenshot)}]
      </p>
      <button
        type="button"
        className="xray-button"
        data-testid="xray-button"
        disabled={!xRayEnabled}
        {...activateProps(() => {
          if (xRayEnabled) store.dispatch(xrayThread1());
        })}
      >
        {t(language, UI_KEYS.xrayButton)}
      </button>
      {resultShown ? (
        <p className="xray-result" data-testid="xray-result" data-evidence="xray-result" role="status">
          {t(language, UI_KEYS.xrayResult)}
        </p>
      ) : null}
    </div>
  );
}
