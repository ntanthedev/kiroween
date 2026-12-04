// ACT3 `OUTCOME` (`19:14`) — Branch-Specific Interactive Enactment & Grounded Summary
// (case-02-rewind-and-notebook/6.3; design §4, §6.3, DD-5, R10.1–R10.6, R18.2).
import {
  CASE02_ACT3_KEYS,
  CASE02_OBJ01_KEYS,
  CASE02_OBJ03_KEYS,
  CASE02_OBJ04_KEYS,
  CASE02_OBJ05_KEYS,
  getCase02Act3View,
  getCase02Preferences,
  proceedToCase02Debrief,
  type Case02PovChoice,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import { hasReachedCase02Step } from '../../../presentation/case02';
import { activateProps } from '../../hooks';
import { MargaretEmilyPortraitArt } from '../art';
import {
  useCase02EffectiveStep,
  useCase02PauseOpen,
  useCase02Presentation,
  useCase02StoreSelector,
} from './context';
import { HistoricalDisclaimerBanner } from './HistoricalDisclaimerBanner';

export type Case02OutcomePanelProps = {
  readonly choice: Case02PovChoice;
};

export function Case02OutcomePanel({ choice }: Case02OutcomePanelProps) {
  const { store } = useCase02Presentation();
  const language = useCase02StoreSelector(store, (s) => getCase02Preferences(s).language);
  const reduceEffects = useCase02StoreSelector(
    store,
    (s) => getCase02Preferences(s).reduceEffects,
  );
  const view = useCase02StoreSelector(store, getCase02Act3View);
  const effectiveStep = useCase02EffectiveStep();
  const pauseOpen = useCase02PauseOpen();

  if (view === null) return null;

  const summaryReached = hasReachedCase02Step('outcome', 'summary', effectiveStep);
  const ready = hasReachedCase02Step('outcome', 'ready', effectiveStep);

  return (
    <section
      className="case02-act3-panel"
      data-testid="case02-outcome-panel"
      aria-labelledby="case02-outcome-heading"
    >
      <HistoricalDisclaimerBanner language={language} disclaimerKey={view.disclaimerKey} />

      <div
        className="case02-outcome-enactment"
        data-testid="case02-outcome-enactment"
        data-choice={choice}
        data-variant={reduceEffects ? 'reduced' : 'full'}
      >
        {choice === 'CALL_POPUP' ? (
          <div data-testid="case02-enactment-call-popup">
            <h2 id="case02-outcome-heading" tabIndex={-1}>
              {t(language, CASE02_OBJ01_KEYS.entryText)} · 00:04
            </h2>
            <p>{t(language, CASE02_OBJ04_KEYS.tab1PopupPhone)}</p>
          </div>
        ) : null}

        {choice === 'BOOKMARKED_SUPPORT' ? (
          <div data-testid="case02-enactment-bookmarked-support">
            <h2 id="case02-outcome-heading" tabIndex={-1}>
              {t(language, CASE02_OBJ04_KEYS.tab2Title)}
            </h2>
            <p>{t(language, CASE02_OBJ04_KEYS.tab2OfficialGuide)}</p>
          </div>
        ) : null}

        {choice === 'CALL_EMILY' ? (
          <div data-testid="case02-enactment-call-emily">
            <h2 id="case02-outcome-heading" tabIndex={-1}>
              {t(language, CASE02_OBJ05_KEYS.contactsSummary)}
            </h2>
            <div style={{ maxWidth: '14rem', marginTop: '0.45rem' }}>
              <MargaretEmilyPortraitArt
                variant="phone"
                label={t(language, CASE02_OBJ03_KEYS.portraitAlt)}
              />
            </div>
          </div>
        ) : null}

        {view.outcomeReactionKey !== null ? (
          <p className="case02-act3-narrative" data-testid="case02-outcome-reaction">
            {t(language, view.outcomeReactionKey)}
          </p>
        ) : null}
      </div>

      {summaryReached && view.outcomeExplanationKey !== null ? (
        <p className="case02-act3-narrative" data-testid="case02-outcome-explanation">
          {t(language, view.outcomeExplanationKey)}
        </p>
      ) : null}

      <div className="case02-act3-actions">
        <button
          type="button"
          className="case02-act3-primary-btn"
          data-testid="case02-act3-proceed"
          disabled={!ready || !view.canProceedToDebrief || pauseOpen}
          {...activateProps(() => {
            if (!ready || pauseOpen) return;
            store.dispatch(proceedToCase02Debrief());
          })}
        >
          {t(language, CASE02_ACT3_KEYS.proceedToDebrief)}
        </button>
      </div>
    </section>
  );
}
