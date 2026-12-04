// The `[Download Family Rule Card]` control of the Debrief_Screen (R13.9,
// R14.1 to R14.6, R20.3, task 13.3). Starts one export per activation (click,
// or Enter / Space while focused), ignores key repeat and multi-click detail > 1,
// shows `ui.debrief.cardError` on failure, and keeps every other control usable.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import { getPreferences, getRunIdentity, type EngineStore, type TextKey } from '../../engine';
import { t } from '../../locales/ui';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { useLanguage, useSelector } from '../hooks';
import {
  exportRuleCard,
  type ExportRuleCardDeps,
  type ExportRuleCardResult,
  type RuleCardFontLoader,
} from './ruleCard/export';
import { ruleCardFont } from './ruleCard/font';

export type RuleCardButtonProps = {
  readonly store: EngineStore;
  readonly ruleCardKeys: readonly TextKey[];
  readonly exporter?: (deps: ExportRuleCardDeps) => Promise<ExportRuleCardResult>;
  readonly font?: RuleCardFontLoader;
};

const CONTAINER_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: '0.75rem',
};

const BUTTON_STYLE: CSSProperties = {
  padding: '0.65rem 1.25rem',
  color: '#f0e8d7',
  background: '#22332f',
  border: '1px solid #d4b47c',
  borderRadius: '5px',
  fontSize: '1rem',
  fontWeight: 700,
  lineHeight: 1.4,
};

const ERROR_STYLE: CSSProperties = {
  margin: 0,
  padding: '0.7rem 1rem',
  color: '#f6eee2',
  background: '#271415',
  border: '1px solid #c46053',
  borderLeft: '4px solid #d66558',
  borderRadius: '5px',
  fontSize: '1rem',
  lineHeight: 1.5,
};

function isActivationKey(event: KeyboardEvent<HTMLElement>): boolean {
  return event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar';
}

export function RuleCardButton({
  store,
  ruleCardKeys,
  exporter = exportRuleCard,
  font = ruleCardFont,
}: RuleCardButtonProps) {
  const language = useLanguage(store);
  const runId = useSelector(store, getRunIdentity);
  const [busy, setBusy] = useState(false);
  const [errorRunId, setErrorRunId] = useState<number | null>(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const activate = (): void => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setErrorRunId(null);

    const clickRunId = getRunIdentity(store.getState());
    const keysAtClick = ruleCardKeys;

    void exporter({
      font,
      getRunIdentity: () => getRunIdentity(store.getState()),
      getLanguage: () => getPreferences(store.getState()).language,
      getContent: (capturedLanguage) => ({
        title: t(capturedLanguage, FLASHBACK_UI_KEYS.debriefHeading),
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
        if (result.status === 'error' && getRunIdentity(store.getState()) === clickRunId) {
          setErrorRunId(clickRunId);
        }
      });
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    if (event.detail > 1) return;
    activate();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (!isActivationKey(event)) return;
    event.preventDefault();
    if (event.repeat) return;
    activate();
  };

  const handleKeyUp = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (isActivationKey(event)) event.preventDefault();
  };

  const showError = errorRunId !== null && errorRunId === runId;

  return (
    <div className="debrief-rule-card" data-testid="debrief-rule-card" style={CONTAINER_STYLE}>
      <button
        type="button"
        data-testid="debrief-download-rule-card"
        data-evidence="debrief-download-rule-card"
        aria-busy={busy}
        style={BUTTON_STYLE}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
      >
        {t(language, FLASHBACK_UI_KEYS.debriefDownload)}
      </button>
      {showError ? (
        <p
          role="alert"
          className="debrief-rule-card-error"
          data-testid="debrief-rule-card-error"
          data-evidence="debrief-rule-card-error"
          style={ERROR_STYLE}
        >
          {t(language, FLASHBACK_UI_KEYS.debriefCardError)}
        </p>
      ) : null}
    </div>
  );
}
