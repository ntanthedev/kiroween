// OBJ_04 Margaret's Computer overlay for Case #02: 4 simulated dossier tabs
// (Tab 1 Saved News Article -> E1, Tab 2 Security Log & Official Guide -> E2,
// Session Log -> E4, Tab 3 Public Lookup -> E6).
import { useEffect, useRef, useState } from 'react';
import type { EngineStore } from '../../../engine';
import {
  CASE02_ROOM_PROP_KEYS,
  CASE02_SIMULATED_BADGE_KEY,
  checkSameNameBusiness,
  compareSecurityAndGuide,
  getCase02InspectionMarks,
  inspectSavedAlertTab,
  inspectSessionLog,
  tracePublicArticles,
  type Case02Store,
} from '../../../engine/case02';
import type { InteractionChannel } from '../../../interaction/channel';
import { t } from '../../../locales/ui';
import { activateProps } from '../../hooks';
import { closeOverlay } from '../../overlays/closeOverlay';
import '../../theme/devices.css';
import { UI_KEYS } from '../../uiKeys';
import '../case02-room.css';
import { useCase02Language, useCase02Selector } from '../hooks';

type ComputerTabId = 'tab1' | 'tab2' | 'session' | 'tab3';

const TABS: ReadonlyArray<{
  id: ComputerTabId;
  titleKey: string;
  testId: string;
}> = [
  { id: 'tab1', titleKey: CASE02_ROOM_PROP_KEYS.obj04Tab1Title, testId: 'case02-computer-tab-1' },
  { id: 'tab2', titleKey: CASE02_ROOM_PROP_KEYS.obj04Tab2Title, testId: 'case02-computer-tab-2' },
  {
    id: 'session',
    titleKey: CASE02_ROOM_PROP_KEYS.obj04SessionLogTitle,
    testId: 'case02-computer-tab-session',
  },
  { id: 'tab3', titleKey: CASE02_ROOM_PROP_KEYS.obj04Tab3Title, testId: 'case02-computer-tab-3' },
];

/** Computer overlay with 4 simulated dossier tabs collecting E1, E2, E4, and E6. */
export function MargaretComputer({
  case02Store,
  bridgeStore,
  channel,
}: {
  case02Store: Case02Store;
  bridgeStore: EngineStore;
  channel: InteractionChannel;
}) {
  const language = useCase02Language(case02Store);
  const marks = useCase02Selector(case02Store, getCase02InspectionMarks);
  const [activeTab, setActiveTab] = useState<ComputerTabId>('tab1');
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  const badgeText = t(language, CASE02_SIMULATED_BADGE_KEY);
  const e1Done = marks?.e1Inspected === true;
  const e2Done = marks?.e2Inspected === true;
  const e4Done = marks?.e4Inspected === true;
  const tracedDone = marks?.articleSourceTraced === true;
  const sameNameDone = marks?.sameNameChecked === true;

  return (
    <section
      className="object-screen laptop case02-overlay case02-obj04-screen"
      data-testid="case02-obj04-screen"
      role="dialog"
      aria-label={t(language, CASE02_ROOM_PROP_KEYS.obj04Heading)}
      style={{ position: 'absolute', top: '7.5rem', left: '50%', transform: 'translateX(-50%)' }}
    >
      <div className="laptop-bezel-top case02-computer-header">
        <div className="case02-computer-title-group">
          <h2>{t(language, CASE02_ROOM_PROP_KEYS.obj04Heading)}</h2>
          <span className="case02-simulated-badge" data-testid="case02-simulated-badge">
            {badgeText}
          </span>
        </div>
        <button
          ref={closeButton}
          type="button"
          className="close"
          data-testid="case02-overlay-close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(bridgeStore, channel, 'LAPTOP', { byClick: true })}
        >
          X
        </button>
      </div>

      <div className="case02-computer-tabs" role="tablist" aria-label={t(language, CASE02_ROOM_PROP_KEYS.obj04Heading)}>
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              data-testid={tab.testId}
              className={`case02-tab-btn${selected ? ' is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {t(language, tab.titleKey)}
            </button>
          );
        })}
      </div>

      <div className="case02-computer-panel" role="tabpanel">
        {activeTab === 'tab1' ? (
          <div className="case02-tab-body" data-testid="case02-obj04-panel-tab1">
            <div className="case02-panel-meta">
              <span className="case02-simulated-badge">{badgeText}</span>
              <span className="case02-url-bar" data-evidence="obj04-tab1-url">
                {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab1Url)}
              </span>
            </div>
            <h3>{t(language, CASE02_ROOM_PROP_KEYS.obj04Tab1Title)}</h3>
            <div className="case02-alert-frame">
              <p data-evidence="obj04-tab1-body">
                {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab1Body)}
              </p>
              <p className="case02-alert-phone" data-evidence="obj04-tab1-phone">
                {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab1PopupPhone)}
              </p>
            </div>
            <button
              type="button"
              className="case02-device-action-btn"
              data-testid="case02-obj04-tab1-action"
              aria-pressed={e1Done}
              disabled={e1Done}
              {...activateProps(() => case02Store.dispatch(inspectSavedAlertTab()))}
            >
              {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab1Action)}
            </button>
          </div>
        ) : null}

        {activeTab === 'tab2' ? (
          <div className="case02-tab-body" data-testid="case02-obj04-panel-tab2">
            <div className="case02-panel-meta">
              <span className="case02-simulated-badge">{badgeText}</span>
            </div>
            <h3>{t(language, CASE02_ROOM_PROP_KEYS.obj04Tab2Title)}</h3>
            <div className="case02-log-box">
              <p data-evidence="obj04-tab2-log">
                {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab2SecurityLog)}
              </p>
              <p data-evidence="obj04-tab2-guide">
                {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab2OfficialGuide)}
              </p>
            </div>
            <button
              type="button"
              className="case02-device-action-btn"
              data-testid="case02-obj04-tab2-action"
              aria-pressed={e2Done}
              disabled={e2Done}
              {...activateProps(() => case02Store.dispatch(compareSecurityAndGuide()))}
            >
              {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab2Action)}
            </button>
          </div>
        ) : null}

        {activeTab === 'session' ? (
          <div className="case02-tab-body" data-testid="case02-obj04-panel-session">
            <div className="case02-panel-meta">
              <span className="case02-simulated-badge">{badgeText}</span>
            </div>
            <h3>{t(language, CASE02_ROOM_PROP_KEYS.obj04SessionLogTitle)}</h3>
            <div className="case02-log-box">
              <p data-evidence="obj04-session-body">
                {t(language, CASE02_ROOM_PROP_KEYS.obj04SessionLogBody)}
              </p>
            </div>
            <button
              type="button"
              className="case02-device-action-btn"
              data-testid="case02-obj04-session-action"
              aria-pressed={e4Done}
              disabled={e4Done}
              {...activateProps(() => case02Store.dispatch(inspectSessionLog()))}
            >
              {t(language, CASE02_ROOM_PROP_KEYS.obj04SessionLogAction)}
            </button>
          </div>
        ) : null}

        {activeTab === 'tab3' ? (
          <div className="case02-tab-body" data-testid="case02-obj04-panel-tab3">
            <div className="case02-panel-meta">
              <span className="case02-simulated-badge">{badgeText}</span>
            </div>
            <h3>{t(language, CASE02_ROOM_PROP_KEYS.obj04Tab3Title)}</h3>
            <div className="case02-log-box">
              <p data-evidence="obj04-tab3-article1">
                {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab3Article1)}
              </p>
              <p data-evidence="obj04-tab3-article2">
                {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab3Article2)}
              </p>
            </div>
            <button
              type="button"
              className="case02-device-action-btn"
              data-testid="case02-obj04-trace-action"
              aria-pressed={tracedDone}
              disabled={tracedDone}
              {...activateProps(() => case02Store.dispatch(tracePublicArticles()))}
            >
              {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab3TraceAction)}
            </button>

            <div className="case02-log-box">
              <p data-evidence="obj04-tab3-business">
                {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab3BusinessResult)}
              </p>
            </div>
            <button
              type="button"
              className="case02-device-action-btn"
              data-testid="case02-obj04-business-action"
              aria-pressed={sameNameDone}
              disabled={sameNameDone}
              {...activateProps(() => case02Store.dispatch(checkSameNameBusiness()))}
            >
              {t(language, CASE02_ROOM_PROP_KEYS.obj04Tab3BusinessAction)}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
