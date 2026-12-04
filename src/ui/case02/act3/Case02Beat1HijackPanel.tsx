// ACT3 `BEAT_1` (`19:12`) — *Ohio Daily Digest* hijacked by crimson fake security modal
// (case-02-rewind-and-notebook/6.2; design §4, §6.3, R6.1–R6.3, R7.1–R7.4, R18.2).
//
// Zero countdown timer: player reads at their own pace and activates `Continue` once
// `beat1.ready` (`1200 ms`) is reached.
import {
  advanceCase02Act3,
  CASE02_ACT3_KEYS,
  CASE02_OBJ04_KEYS,
  getCase02Act3View,
  getCase02Preferences,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import { hasReachedCase02Step } from '../../../presentation/case02';
import { activateProps } from '../../hooks';
import { OhioDigestPhotoArt } from '../art';
import {
  useCase02EffectiveStep,
  useCase02PauseOpen,
  useCase02Presentation,
  useCase02StoreSelector,
} from './context';
import { HistoricalDisclaimerBanner } from './HistoricalDisclaimerBanner';

export function Case02Beat1HijackPanel() {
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

  const hijacked = hasReachedCase02Step('beat1', 'hijack_lockup', effectiveStep);
  const ready = hasReachedCase02Step('beat1', 'ready', effectiveStep);

  return (
    <section
      className="case02-act3-panel"
      data-testid="case02-beat1-panel"
      aria-labelledby="case02-beat1-heading"
    >
      <HistoricalDisclaimerBanner language={language} disclaimerKey={view.disclaimerKey} />

      <div className="case02-act3-browser-frame" data-testid="case02-beat1-browser">
        <h2 id="case02-beat1-heading" tabIndex={-1}>
          {t(language, CASE02_OBJ04_KEYS.tab1Title)}
        </h2>
        <div className="case02-act3-browser-url">{t(language, CASE02_OBJ04_KEYS.tab1Url)}</div>

        <OhioDigestPhotoArt
          label={t(language, CASE02_OBJ04_KEYS.digestPhotoAlt)}
          className="case02-act3-digest-art"
        />

        <p>{t(language, CASE02_OBJ04_KEYS.tab1Body)}</p>

        {hijacked ? (
          <div
            className="case02-beat1-hijack-modal"
            data-testid="case02-beat1-hijack-modal"
            data-variant={reduceEffects ? 'reduced' : 'full'}
          >
            <strong>{t(language, CASE02_OBJ04_KEYS.tab1PopupPhone)}</strong>
          </div>
        ) : null}
      </div>

      {view.beatContentKey !== null ? (
        <p className="case02-act3-narrative" data-testid="case02-beat1-content">
          {t(language, view.beatContentKey)}
        </p>
      ) : null}

      <div className="case02-act3-actions">
        <button
          type="button"
          className="case02-act3-primary-btn"
          data-testid="case02-act3-continue"
          disabled={!ready || !view.canAdvance || pauseOpen}
          {...activateProps(() => {
            if (!ready || pauseOpen) return;
            store.dispatch(advanceCase02Act3());
          })}
        >
          {t(language, CASE02_ACT3_KEYS.continueAction)}
        </button>
      </div>
    </section>
  );
}
