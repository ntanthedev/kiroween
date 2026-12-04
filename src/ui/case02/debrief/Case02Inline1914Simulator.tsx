// Archival vs. Hypothetical Double-Brass Divider & Inline `19:14` Simulator
// (case-02-rewind-and-notebook/8.2; design §6.1, Property 14, R14.1–R14.3, R16.2).
//
// Lets the player preview the other two `19:14` choices right on *The Notebook*
// while keeping `primaryChoice` and the `$48,500 USD` historical dossier immutable.
import {
  CASE02_DEBRIEF_KEYS,
  CASE02_SIMULATED_BADGE_KEY,
  previewCase02DebriefChoice,
  type Case02DebriefView,
  type Case02Language,
  type Case02Store,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';

export type Case02Inline1914SimulatorProps = {
  readonly store: Case02Store;
  readonly language: Case02Language;
  readonly debrief: Case02DebriefView;
};

export function Case02Inline1914Simulator({
  store,
  language,
  debrief,
}: Case02Inline1914SimulatorProps) {
  return (
    <div className="case02-simulator-wrapper">
      <div
        className="case02-archival-divider"
        data-testid="case02-archival-divider"
        role="note"
      >
        <p
          className="case02-debrief-disclaimer"
          data-testid="case02-debrief-historical-disclaimer"
        >
          {t(language, debrief.historicalDisclaimerKey)}
        </p>
      </div>

      <section
        className="case02-debrief-alternatives"
        aria-labelledby="case02-alternatives-heading"
        data-testid="case02-debrief-alternatives"
      >
        <h2 id="case02-alternatives-heading">
          {t(language, CASE02_DEBRIEF_KEYS.alternativesHeading)}
        </h2>

        <div className="case02-debrief-alt-buttons">
          {debrief.alternativeChoices.map((alt) => {
            const active = debrief.previewChoice === alt.choice;
            return (
              <button
                key={alt.choice}
                type="button"
                className="case02-debrief-alt-btn"
                data-testid={`case02-debrief-alt-${alt.choice}`}
                aria-pressed={active}
                onClick={() => store.dispatch(previewCase02DebriefChoice(alt.choice))}
              >
                {t(language, alt.labelKey)}
              </button>
            );
          })}

          {debrief.previewChoice !== null ? (
            <button
              type="button"
              className="case02-btn-secondary"
              data-testid="case02-debrief-simulator-clear"
              onClick={() => store.dispatch(previewCase02DebriefChoice(null))}
            >
              {t(language, CASE02_DEBRIEF_KEYS.simulatorClear)}
            </button>
          ) : null}
        </div>

        {debrief.previewView !== null ? (
          <div
            className="case02-debrief-preview"
            data-testid="case02-debrief-preview"
            data-choice={debrief.previewView.choice}
          >
            <div className="case02-preview-badge-row">
              <span className="case02-simulated-badge">
                {t(language, CASE02_SIMULATED_BADGE_KEY)}
              </span>
            </div>
            <strong data-testid="case02-debrief-preview-label">
              {t(language, debrief.previewView.labelKey)}
            </strong>
            <p data-testid="case02-debrief-preview-reaction">
              {t(language, debrief.previewView.reactionKey)}
            </p>
            <p data-testid="case02-debrief-preview-explanation">
              {t(language, debrief.previewView.explanationKey)}
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
