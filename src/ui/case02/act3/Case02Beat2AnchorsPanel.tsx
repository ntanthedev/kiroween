// ACT3 `BEAT_2` (`19:13`) — Two quiet verification anchors beside Margaret
// (case-02-rewind-and-notebook/6.2; design §4, §6.3, R6.1–R6.3, R8.1–R8.3).
//
// Contrasts the locked web modal against (1) Bookmarked Official OS Support Guide
// (`0 ms`) and (2) Emily's Favorite contact on Margaret's phone (`650 ms`).
import {
  advanceCase02Act3,
  CASE02_ACT3_KEYS,
  CASE02_OBJ04_KEYS,
  CASE02_OBJ05_KEYS,
  getCase02Act3View,
  getCase02Preferences,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import { hasReachedCase02Step } from '../../../presentation/case02';
import { activateProps } from '../../hooks';
import {
  useCase02EffectiveStep,
  useCase02PauseOpen,
  useCase02Presentation,
  useCase02StoreSelector,
} from './context';
import { HistoricalDisclaimerBanner } from './HistoricalDisclaimerBanner';

export function Case02Beat2AnchorsPanel() {
  const { store } = useCase02Presentation();
  const language = useCase02StoreSelector(store, (s) => getCase02Preferences(s).language);
  const view = useCase02StoreSelector(store, getCase02Act3View);
  const effectiveStep = useCase02EffectiveStep();
  const pauseOpen = useCase02PauseOpen();

  if (view === null) return null;

  const bookmarkRevealed = hasReachedCase02Step('beat2', 'anchor_bookmark', effectiveStep);
  const emilyRevealed = hasReachedCase02Step('beat2', 'anchor_emily', effectiveStep);
  const ready = hasReachedCase02Step('beat2', 'ready', effectiveStep);

  return (
    <section
      className="case02-act3-panel"
      data-testid="case02-beat2-panel"
      aria-labelledby="case02-beat2-heading"
    >
      <HistoricalDisclaimerBanner language={language} disclaimerKey={view.disclaimerKey} />

      <h2 id="case02-beat2-heading" tabIndex={-1}>
        {t(language, CASE02_OBJ04_KEYS.tab2Title)}
      </h2>

      {view.beatContentKey !== null ? (
        <p className="case02-act3-narrative" data-testid="case02-beat2-content">
          {t(language, view.beatContentKey)}
        </p>
      ) : null}

      <div className="case02-beat2-anchors-grid">
        <article
          className="case02-anchor-card"
          data-testid="case02-beat2-anchor-bookmark"
          data-revealed={bookmarkRevealed ? 'true' : 'false'}
        >
          <p>{t(language, CASE02_OBJ04_KEYS.tab2OfficialGuide)}</p>
        </article>

        <article
          className="case02-anchor-card"
          data-testid="case02-beat2-anchor-emily"
          data-revealed={emilyRevealed ? 'true' : 'false'}
        >
          <p>{t(language, CASE02_OBJ05_KEYS.contactsSummary)}</p>
        </article>
      </div>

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
