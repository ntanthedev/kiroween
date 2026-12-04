// Case #02 ACT4 "The Notebook" Debrief screen.
// Shows the investigator's note under "Daniel", Margaret & Emily dialogue,
// 3 summary rows, historical-vs-hypothetical disclaimer, inline "Try another
// choice" preview, 3-step Rule Card PNG export, real FTC link, VI/EN toggle,
// and Case #02 restart / board navigation.
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
} from 'react';
import {
  CASE02_DEBRIEF_KEYS,
  CASE02_LANGUAGES,
  CASE02_ROOM_PROP_KEYS,
  CASE02_TITLE_KEY,
  exitCase02ToBoard,
  getCase02DebriefView,
  getCase02LifecyclePhase,
  getCase02Preferences,
  getCase02RunId,
  previewCase02DebriefChoice,
  restartCase02PlayAgain,
  setCase02Language,
  type Case02Language,
  type Case02State,
  type Case02Store,
} from '../../engine/case02';
import { t, type UiLanguage } from '../../locales/ui';
import {
  exportRuleCard,
  type ExportRuleCardDeps,
  type ExportRuleCardResult,
  type RuleCardFontLoader,
} from '../debrief/ruleCard/export';
import { ruleCardFont } from '../debrief/ruleCard/font';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { activateProps } from '../hooks';
import { UI_KEYS, type UiKey } from '../uiKeys';
import './case02-board-debrief.css';

export type Case02DebriefProps = {
  readonly case02Store: Case02Store;
  readonly exporter?: (deps: ExportRuleCardDeps) => Promise<ExportRuleCardResult>;
  readonly font?: RuleCardFontLoader;
};

const LANGUAGE_LABELS: Readonly<Record<Case02Language, UiKey>> = {
  VI: UI_KEYS.settingsLanguageVi,
  EN: UI_KEYS.settingsLanguageEn,
};

function useLocalCase02Selector<T>(
  store: Case02Store,
  selector: (state: Case02State) => T,
): T {
  const cache = useRef<{ state: Case02State; selector: (state: Case02State) => T; value: T } | null>(null);
  const getSnapshot = (): T => {
    const state = store.getState();
    const hit = cache.current;
    if (hit !== null && hit.state === state && hit.selector === selector) return hit.value;
    const value = selector(state);
    cache.current = { state, selector, value };
    return value;
  };
  return useSyncExternalStore(store.subscribe, getSnapshot);
}

function useCase02Lang(store: Case02Store): UiLanguage {
  return useLocalCase02Selector(store, (state) => getCase02Preferences(state).language);
}

function isActivationKey(event: ReactKeyboardEvent<HTMLElement>): boolean {
  return event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar';
}

export function Case02Debrief({
  case02Store,
  exporter = exportRuleCard,
  font = ruleCardFont,
}: Case02DebriefProps) {
  const language = useCase02Lang(case02Store);
  const phase = useLocalCase02Selector(case02Store, getCase02LifecyclePhase);
  const runId = useLocalCase02Selector(case02Store, getCase02RunId);
  const debrief = useLocalCase02Selector(case02Store, getCase02DebriefView);
  const reduceEffects = useLocalCase02Selector(
    case02Store,
    (state) => getCase02Preferences(state).reduceEffects,
  );

  const [busy, setBusy] = useState(false);
  const [errorRunId, setErrorRunId] = useState<number | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  if (phase !== 'ACT4' || debrief === null) return null;

  const activateExport = (): void => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setErrorRunId(null);

    const clickRunId = getCase02RunId(case02Store.getState());
    const keysAtClick = debrief.ruleCardKeys;

    void exporter({
      font,
      getRunIdentity: () => getCase02RunId(case02Store.getState()),
      getLanguage: () => getCase02Preferences(case02Store.getState()).language,
      getContent: (capturedLanguage) => ({
        title: t(capturedLanguage, CASE02_TITLE_KEY),
        rules: keysAtClick.map((key) => t(capturedLanguage, key)),
      }),
    })
      .catch(
        (error: unknown): ExportRuleCardResult => ({
          status: 'error',
          reason: 'draw',
          error,
        }),
      )
      .then((result) => {
        if (!mountedRef.current) return;
        busyRef.current = false;
        setBusy(false);
        if (
          result.status === 'error' &&
          getCase02RunId(case02Store.getState()) === clickRunId
        ) {
          setErrorRunId(clickRunId);
        }
      });
  };

  const handleExportClick = (event: MouseEvent<HTMLButtonElement>): void => {
    if (event.detail > 1) return;
    activateExport();
  };

  const handleExportKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (!isActivationKey(event)) return;
    event.preventDefault();
    if (event.repeat) return;
    activateExport();
  };

  const handleExportKeyUp = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (isActivationKey(event)) event.preventDefault();
  };

  const showExportError = errorRunId !== null && errorRunId === runId;
  const playAgainLabel = language === 'VI' ? 'Chơi lại Hồ sơ #02' : 'Play Case #02 Again';

  return (
    <section
      className="case02-debrief"
      data-testid="case02-debrief"
      data-reduce-effects={reduceEffects ? 'true' : 'false'}
      aria-labelledby="case02-debrief-heading"
    >
      <div className="case02-debrief-content">
        <h1 id="case02-debrief-heading" ref={headingRef} tabIndex={-1}>
          {t(language, CASE02_DEBRIEF_KEYS.heading)}
        </h1>

        <div className="case02-debrief-notebook" data-testid="case02-debrief-notebook">
          <div className="case02-debrief-notebook-title">
            {t(language, CASE02_ROOM_PROP_KEYS.obj01EntryText)}
          </div>
          <p className="case02-debrief-notebook-note" data-testid="case02-debrief-notebook-note">
            {t(language, debrief.notebookNoteKey)}
          </p>
        </div>

        <div className="case02-debrief-dialogue">
          <p data-testid="case02-debrief-margaret">{t(language, debrief.margaretLineKey)}</p>
          <p data-testid="case02-debrief-emily">{t(language, debrief.emilyLineKey)}</p>
        </div>

        <div className="case02-debrief-summary" data-testid="case02-debrief-summary">
          <div className="case02-debrief-summary-row" data-testid="case02-summary-what-happened">
            {t(language, debrief.summaryKeys.whatHappenedKey)}
          </div>
          <div className="case02-debrief-summary-row" data-testid="case02-summary-decisive-evidence">
            {t(language, debrief.summaryKeys.decisiveEvidenceKey)}
          </div>
          <div className="case02-debrief-summary-row" data-testid="case02-summary-what-remains-unknown">
            {t(language, debrief.summaryKeys.whatRemainsUnknownKey)}
          </div>
        </div>

        <div className="case02-debrief-summary-row" data-testid="case02-debrief-primary-choice">
          <strong data-testid="case02-debrief-primary-label">
            {t(language, debrief.primaryLabelKey)}
          </strong>
          <p data-testid="case02-debrief-primary-reaction">
            {t(language, debrief.primaryReactionKey)}
          </p>
          <p data-testid="case02-debrief-primary-explanation">
            {t(language, debrief.primaryExplanationKey)}
          </p>
        </div>

        <p className="case02-debrief-disclaimer" data-testid="case02-debrief-historical-disclaimer">
          {t(language, debrief.historicalDisclaimerKey)}
        </p>

        <section
          aria-labelledby="case02-alternatives-heading"
          data-testid="case02-debrief-alternatives"
        >
          <h2 id="case02-alternatives-heading">
            {t(language, CASE02_DEBRIEF_KEYS.alternativesHeading)}
          </h2>
          <div className="case02-debrief-alt-buttons">
            {debrief.alternativeChoices.map((alt) => (
              <button
                key={alt.choice}
                type="button"
                className="case02-debrief-alt-btn"
                data-testid={`case02-debrief-alt-${alt.choice}`}
                aria-pressed={debrief.previewChoice === alt.choice}
                onClick={() => case02Store.dispatch(previewCase02DebriefChoice(alt.choice))}
              >
                {t(language, alt.labelKey)}
              </button>
            ))}
          </div>

          {debrief.previewView !== null ? (
            <div
              className="case02-debrief-preview"
              data-testid="case02-debrief-preview"
              data-choice={debrief.previewView.choice}
            >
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

        <section data-testid="case02-debrief-rule-card">
          <p style={{ marginBottom: '0.5rem', fontWeight: 700 }}>
            {t(language, debrief.ruleCardTakeawayKey)}
          </p>
          <ol className="case02-debrief-rules" style={{ marginBottom: '0.85rem' }}>
            {debrief.ruleCardKeys.map((key) => (
              <li key={key}>{t(language, key)}</li>
            ))}
          </ol>
          <button
            type="button"
            className="case02-btn-primary"
            data-testid="case02-download-rule-card"
            aria-busy={busy}
            onClick={handleExportClick}
            onKeyDown={handleExportKeyDown}
            onKeyUp={handleExportKeyUp}
          >
            {t(language, FLASHBACK_UI_KEYS.debriefDownload)}
          </button>
          {showExportError ? (
            <p
              role="alert"
              className="case02-debrief-disclaimer"
              data-testid="case02-rule-card-error"
              style={{ marginTop: '0.65rem' }}
            >
              {t(language, FLASHBACK_UI_KEYS.debriefCardError)}
            </p>
          ) : null}
        </section>

        <div className="case02-debrief-ftc" data-testid="case02-debrief-ftc">
          <a
            href={debrief.ftcResource.url}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="case02-ftc-link"
          >
            {t(language, debrief.ftcResource.titleKey)}
          </a>
          <p>{t(language, debrief.ftcResource.descriptionKey)}</p>
        </div>

        <p className="case02-debrief-fiction-note" data-testid="case02-debrief-fiction-note">
          {t(language, debrief.fictionNoteKey)}
        </p>

        <div
          className="case02-debrief-language"
          data-testid="case02-debrief-language"
          role="group"
          aria-label={t(language, FLASHBACK_UI_KEYS.debriefLanguage)}
        >
          <span>{t(language, FLASHBACK_UI_KEYS.debriefLanguage)}</span>
          {CASE02_LANGUAGES.map((lang) => (
            <button
              key={lang}
              type="button"
              className="case02-btn-secondary"
              data-testid={`case02-debrief-lang-${lang}`}
              aria-pressed={language === lang}
              onClick={(event) => {
                event.currentTarget.focus();
                case02Store.dispatch(setCase02Language(lang));
              }}
            >
              {t(language, LANGUAGE_LABELS[lang])}
            </button>
          ))}
        </div>

        <div className="case02-debrief-actions" data-testid="case02-debrief-actions">
          <button
            type="button"
            className="case02-btn-primary"
            data-testid="case02-play-again"
            {...activateProps(() => case02Store.dispatch(restartCase02PlayAgain()))}
          >
            {playAgainLabel}
          </button>
          <button
            type="button"
            className="case02-btn-secondary"
            data-testid="case02-back-to-board"
            {...activateProps(() => case02Store.dispatch(exitCase02ToBoard()))}
          >
            {t(language, FLASHBACK_UI_KEYS.debriefBackToBoard)}
          </button>
        </div>
      </div>
    </section>
  );
}
