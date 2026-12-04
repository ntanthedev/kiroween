// ACT4 *The Notebook* Debrief Screen for Case #02: The Other End
// (case-02-rewind-and-notebook/8.4; design §6.1, §6.3, R12.1–R12.5, R13–R17,
// R19.1, R20.1, R20.2).
//
// Works both inside `<Case02PresentationProvider>` (syncing the fountain-pen stroke
// reveal to `notebookEntry`) and standalone in isolated component tests (defaulting
// `notebookEntry` to `'done'`). Reads `Case02State` strictly through Selectors.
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
  CASE02_OBJ03_KEYS,
  CASE02_TITLE_KEY,
  exitCase02ToBoard,
  getCase02DebriefView,
  getCase02LifecyclePhase,
  getCase02Preferences,
  getCase02RunId,
  restartCase02PlayAgain,
  setCase02Language,
  type Case02Language,
  type Case02Store,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import {
  effectiveCase02Step,
  hasReachedCase02Step,
  readCase02Step,
} from '../../../presentation/case02';
import type { ExportRuleCardDeps } from '../../debrief/ruleCard/export';
import { ruleCardFont } from '../../debrief/ruleCard/font';
import { FLASHBACK_UI_KEYS } from '../../flashback/uiKeys';
import { activateProps } from '../../hooks';
import { UI_KEYS, type UiKey } from '../../uiKeys';
import {
  useCase02StoreSelector,
  useOptionalCase02Presentation,
} from '../act3/context';
import { MargaretEmilyPortraitArt } from '../art';
import {
  exportCase02RuleCard,
  type ExportCase02RuleCardDeps,
  type ExportRuleCardResult,
  type RuleCardFontLoader,
} from '../ruleCard/exportCase02RuleCard';
import './case02-notebook-debrief.css';
import { Case02EpistemicReview } from './Case02EpistemicReview';
import { Case02FtcResource } from './Case02FtcResource';
import { Case02Inline1914Simulator } from './Case02Inline1914Simulator';
import { FountainPenInscription } from './FountainPenInscription';

export type Case02RuleCardExporter = (
  deps: ExportCase02RuleCardDeps & ExportRuleCardDeps,
) => Promise<ExportRuleCardResult>;

export type Case02NotebookDebriefProps = {
  readonly case02Store?: Case02Store;
  readonly store?: Case02Store;
  readonly exporter?: Case02RuleCardExporter;
  readonly font?: RuleCardFontLoader;
};

const LANGUAGE_LABELS: Readonly<Record<Case02Language, UiKey>> = {
  VI: UI_KEYS.settingsLanguageVi,
  EN: UI_KEYS.settingsLanguageEn,
};

function isActivationKey(event: ReactKeyboardEvent<HTMLButtonElement>): boolean {
  return event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar';
}

export function Case02NotebookDebrief({
  case02Store,
  store: storeProp,
  exporter = exportCase02RuleCard,
  font = ruleCardFont,
}: Case02NotebookDebriefProps) {
  const presentationCtx = useOptionalCase02Presentation();
  const activeStore = case02Store ?? storeProp ?? presentationCtx?.store;
  if (activeStore === undefined) {
    throw new Error('Case02NotebookDebrief requires a Case02Store.');
  }

  const language = useCase02StoreSelector(
    activeStore,
    (s) => getCase02Preferences(s).language,
  );
  const reduceEffects = useCase02StoreSelector(
    activeStore,
    (s) => getCase02Preferences(s).reduceEffects,
  );
  const phase = useCase02StoreSelector(activeStore, getCase02LifecyclePhase);
  const runId = useCase02StoreSelector(activeStore, getCase02RunId);
  const debrief = useCase02StoreSelector(activeStore, getCase02DebriefView);

  const subscribeStep = (listener: () => void): (() => void) => {
    const u1 = activeStore.subscribe(listener);
    const u2 = presentationCtx ? presentationCtx.contract.subscribe(listener) : () => {};
    return () => {
      u1();
      u2();
    };
  };
  const stepRef = useSyncExternalStore(subscribeStep, () =>
    presentationCtx !== null
      ? readCase02Step(activeStore.getState(), presentationCtx.contract)
      : null,
  );
  const stateSnap = useSyncExternalStore(activeStore.subscribe, activeStore.getState);
  const effectiveStep = effectiveCase02Step(stateSnap, stepRef);
  const inkSettled = hasReachedCase02Step('notebookEntry', 'settled', effectiveStep);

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

  if (phase !== 'ACT4') return null;

  const playAgainLabel =
    language === 'VI' ? 'Chơi lại Hồ sơ #02' : 'Play Case #02 Again';

  // Defensive fallback if ACT4 is ever entered with incomplete debrief state (R12.5).
  if (debrief === null) {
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
          <p data-testid="case02-debrief-unavailable">
            {t(language, FLASHBACK_UI_KEYS.debriefUnavailable)}
          </p>
          <div className="case02-debrief-actions" data-testid="case02-debrief-actions">
            <button
              type="button"
              className="case02-btn-primary"
              data-testid="case02-play-again"
              {...activateProps(() => activeStore.dispatch(restartCase02PlayAgain()))}
            >
              {playAgainLabel}
            </button>
            <button
              type="button"
              className="case02-btn-secondary"
              data-testid="case02-back-to-board"
              {...activateProps(() => activeStore.dispatch(exitCase02ToBoard()))}
            >
              {t(language, FLASHBACK_UI_KEYS.debriefBackToBoard)}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const activateExport = (): void => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setErrorRunId(null);

    const clickRunId = getCase02RunId(activeStore.getState());
    const keysAtClick = debrief.ruleCardKeys;
    const readLiveRunId = (): number => getCase02RunId(activeStore.getState());

    void exporter({
      font,
      getRunId: readLiveRunId,
      getRunIdentity: readLiveRunId,
      getLanguage: () => getCase02Preferences(activeStore.getState()).language,
      getContent: (capturedLanguage) => ({
        stamp: t(capturedLanguage, CASE02_DEBRIEF_KEYS.ruleCardStamp),
        title: t(capturedLanguage, CASE02_TITLE_KEY),
        takeaway: t(capturedLanguage, debrief.ruleCardTakeawayKey),
        rules: keysAtClick.map((key) => t(capturedLanguage, key)),
        footer: t(capturedLanguage, CASE02_DEBRIEF_KEYS.ruleCardFooter),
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
          getCase02RunId(activeStore.getState()) === clickRunId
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

  return (
    <section
      className="case02-debrief"
      data-testid="case02-debrief"
      data-reduce-effects={reduceEffects ? 'true' : 'false'}
      aria-labelledby="case02-debrief-heading"
    >
      <div className="case02-debrief-content">
        <div className="case02-debrief-stamp">
          {t(language, CASE02_DEBRIEF_KEYS.ruleCardStamp)}
        </div>
        <h1 id="case02-debrief-heading" ref={headingRef} tabIndex={-1}>
          {t(language, CASE02_DEBRIEF_KEYS.heading)}
        </h1>

        <FountainPenInscription
          language={language}
          notebookEntryKey={debrief.notebookEntryKey}
          notebookNoteKey={debrief.notebookNoteKey}
          reduceEffects={reduceEffects}
          settled={inkSettled}
        />

        <div className="case02-debrief-dialogue-grid">
          <div className="case02-debrief-dialogue">
            <p data-testid="case02-debrief-margaret">
              {t(language, debrief.margaretLineKey)}
            </p>
            <p data-testid="case02-debrief-emily">
              {t(language, debrief.emilyLineKey)}
            </p>
          </div>
          <MargaretEmilyPortraitArt
            variant="mantel"
            label={t(language, CASE02_OBJ03_KEYS.portraitAlt)}
          />
        </div>

        <div className="case02-debrief-summary" data-testid="case02-debrief-summary">
          <div
            className="case02-debrief-summary-row"
            data-testid="case02-summary-what-happened"
          >
            {t(language, debrief.summaryKeys.whatHappenedKey)}
          </div>
          <div
            className="case02-debrief-summary-row"
            data-testid="case02-summary-decisive-evidence"
          >
            {t(language, debrief.summaryKeys.decisiveEvidenceKey)}
          </div>
          <div
            className="case02-debrief-summary-row"
            data-testid="case02-summary-what-remains-unknown"
          >
            {t(language, debrief.summaryKeys.whatRemainsUnknownKey)}
          </div>
        </div>

        <div
          className="case02-debrief-summary-row"
          data-testid="case02-debrief-primary-choice"
        >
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

        <Case02EpistemicReview
          language={language}
          pillarReviews={debrief.pillarReviews}
        />

        <Case02Inline1914Simulator
          store={activeStore}
          language={language}
          debrief={debrief}
        />

        <section
          className="case02-debrief-rule-card-section"
          data-testid="case02-debrief-rule-card"
        >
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

        <Case02FtcResource
          language={language}
          ftcResource={debrief.ftcResource}
          fictionNoteKey={debrief.fictionNoteKey}
        />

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
                activeStore.dispatch(setCase02Language(lang));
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
            {...activateProps(() => activeStore.dispatch(restartCase02PlayAgain()))}
          >
            {playAgainLabel}
          </button>
          <button
            type="button"
            className="case02-btn-secondary"
            data-testid="case02-back-to-board"
            {...activateProps(() => activeStore.dispatch(exitCase02ToBoard()))}
          >
            {t(language, FLASHBACK_UI_KEYS.debriefBackToBoard)}
          </button>
        </div>
      </div>
    </section>
  );
}
