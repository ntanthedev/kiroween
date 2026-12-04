// CASE_SELECT (script section 2, R5.*). The list is `getCaseCatalog`, in its
// order, each entry with its title Text_Key and a marker for its CaseStatus.
// While getComingSoonNotice returns a Text_Key the Coming_Soon_Notice shows with
// a close button; the button or Esc dispatches dismissComingSoonNotice() (R5.4, R5.5).
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  dismissComingSoonNotice,
  getCaseCatalog,
  getCaseStatus,
  getComingSoonNotice,
  getPreferences,
  selectCase,
  type CaseStatus,
  type EngineStore,
  type TextKey,
} from '../../engine';
import {
  getCase02Preferences,
  selectCase02,
  type Case02Store,
} from '../../engine/case02';
import { t } from '../../locales/ui';
import { activateProps, useLanguage, useSelector } from '../hooks';
import '../theme/phase-screens.css';
import { UI_KEYS, type UiKey } from '../uiKeys';

const NOOP_SUBSCRIBE = (): (() => void) => () => {};

function useOptionalCase02Finished(case02Store?: Case02Store): boolean {
  return useSyncExternalStore(
    case02Store === undefined ? NOOP_SUBSCRIBE : case02Store.subscribe,
    () => (case02Store === undefined ? false : getCase02Preferences(case02Store.getState()).case02Finished),
  );
}

const STATUS_KEY: Record<CaseStatus, UiKey> = {
  UNLOCKED: UI_KEYS.caseStatusUnlocked,
  LOCKED: UI_KEYS.caseStatusLocked,
  COMING_SOON: UI_KEYS.caseStatusComingSoon,
};

/** Decorative archival dossier glyph distinguishing open active files from sealed folders. */
function DossierIcon({ status }: { status: CaseStatus }) {
  if (status === 'UNLOCKED') {
    return (
      <svg className="case-dossier-icon" viewBox="0 0 36 36" fill="none" aria-hidden="true" focusable="false">
        <path
          d="M4 10.5C4 9.1 5.1 8 6.5 8H14L16.5 11H29.5C30.9 11 32 12.1 32 13.5V27.5C32 28.9 30.9 30 29.5 30H6.5C5.1 30 4 28.9 4 27.5V10.5Z"
          fill="#22322e"
          stroke="#cfa968"
          strokeWidth="1.5"
        />
        {/* Wine-red torn passbook accent peeking from the active dossier */}
        <path d="M12 15H19L17.8 18.5L19.2 21.8L17.6 25.5H12V15Z" fill="#93242e" stroke="#e4c687" strokeWidth="0.9" />
        <path d="M21 15H26V25.5H20.4L21.8 21.8L20.5 18.5L21 15Z" fill="#7d1e26" stroke="#e4c687" strokeWidth="0.9" />
      </svg>
    );
  }
  const sealColor = status === 'COMING_SOON' ? '#cfa968' : '#7f908a';
  return (
    <svg className="case-dossier-icon" viewBox="0 0 36 36" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M4 10.5C4 9.1 5.1 8 6.5 8H14L16.5 11H29.5C30.9 11 32 12.1 32 13.5V27.5C32 28.9 30.9 30 29.5 30H6.5C5.1 30 4 28.9 4 27.5V10.5Z"
        fill="#141e1c"
        stroke={sealColor}
        strokeWidth="1.3"
        strokeDasharray="3 2"
      />
      {/* Sealed brass folder clasp / wax seal */}
      <line x1="18" y1="11" x2="18" y2="29" stroke={sealColor} strokeWidth="1.1" opacity="0.55" />
      <circle cx="18" cy="20" r="4.5" fill="#1d2826" stroke={sealColor} strokeWidth="1.4" />
      <circle cx="18" cy="20" r="1.6" fill={sealColor} />
    </svg>
  );
}

export function CaseSelect({ store, case02Store }: { store: EngineStore; case02Store?: Case02Store }) {
  const language = useLanguage(store);
  const catalog = useSelector(store, getCaseCatalog);
  const notice = useSelector(store, getComingSoonNotice);
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
  const case01Finished = useSelector(store, (state) => getPreferences(state).case01Finished);
  const case02Finished = useOptionalCase02Finished(case02Store);
  const [case03NoticeOpen, setCase03NoticeOpen] = useState(false);
  const first = useRef<HTMLButtonElement>(null);
  const closeNotice = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
  }, []);

  const effectiveNotice: TextKey | null = case03NoticeOpen
    ? 'caseSelect.case03ComingSoonNotice'
    : notice;

  // While the notice shows, focus its close button, let Esc dismiss it, and give
  // focus back to the entry that was pressed once it is gone.
  const noticeShown = effectiveNotice !== null;
  useEffect(() => {
    if (!noticeShown) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeNotice.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat) return;
      event.preventDefault();
      if (case03NoticeOpen) {
        setCase03NoticeOpen(false);
      } else {
        store.dispatch(dismissComingSoonNotice());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (opener?.isConnected) opener.focus();
    };
  }, [noticeShown, case03NoticeOpen, store]);

  const displayCatalog =
    case02Store === undefined
      ? catalog
      : catalog.map((entry) => {
          if (entry.caseId === 'case_02') {
            return { ...entry, status: 'UNLOCKED' as const };
          }
          if (entry.caseId === 'case_03') {
            return {
              ...entry,
              status: case01Finished || case02Finished ? ('COMING_SOON' as const) : ('LOCKED' as const),
            };
          }
          return entry;
        });

  // Branches over every status, so a new CaseStatus is a compile error here.
  // The Engine decides what LOCKED and COMING_SOON do; an entry it does not
  // know ('UNAVAILABLE') dispatches nothing.
  const choose = (caseId: string) => {
    if (case02Store !== undefined) {
      if (caseId === 'case_02') {
        if (notice !== null) store.dispatch(dismissComingSoonNotice());
        setCase03NoticeOpen(false);
        case02Store.dispatch(selectCase02());
        return;
      }
      if (caseId === 'case_03') {
        if (case01Finished || case02Finished) {
          setCase03NoticeOpen(true);
        } else {
          store.dispatch(selectCase(caseId));
        }
        return;
      }
    }
    const status = getCaseStatus(store.getState(), caseId);
    switch (status) {
      case 'UNLOCKED':
      case 'LOCKED':
      case 'COMING_SOON':
        store.dispatch(selectCase(caseId));
        return;
      case 'UNAVAILABLE':
        return;
      default: {
        const unreachable: never = status;
        return unreachable;
      }
    }
  };

  return (
    <main
      className="phase-screen case-select"
      data-testid="case-select"
      data-reduce-effects={reduceEffects ? 'true' : undefined}
    >
      <section className="case-select-board">
        <header className="case-select-header">
          <p className="case-select-brand">{t(language, UI_KEYS.brandTitle)}</p>
          <h1>{t(language, UI_KEYS.caseSelectHeading)}</h1>
          <div className="case-select-rule" aria-hidden="true" />
        </header>
        <ul className="case-dossier-list">
          {displayCatalog.map((entry, index) => (
            <li key={entry.caseId} className="case-dossier-item">
              <button
                ref={index === 0 ? first : undefined}
                type="button"
                data-case-id={entry.caseId}
                data-status={entry.status}
                {...activateProps(() => choose(entry.caseId))}
              >
                <span className="case-dossier-main">
                  <DossierIcon status={entry.status} />
                  <span className="case-title">{t(language, entry.titleKey)}</span>
                </span>
                <span className="case-status">{t(language, STATUS_KEY[entry.status])}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {effectiveNotice === null ? null : (
        <div className="coming-soon-backdrop">
          <div
            className="coming-soon-notice"
            data-testid="coming-soon-notice"
            role="dialog"
            aria-modal="true"
            aria-labelledby="coming-soon-text"
          >
            <p id="coming-soon-text">{t(language, effectiveNotice)}</p>
            <button
              ref={closeNotice}
              type="button"
              {...activateProps(() => {
                if (case03NoticeOpen) {
                  setCase03NoticeOpen(false);
                } else {
                  store.dispatch(dismissComingSoonNotice());
                }
              })}
            >
              {t(language, UI_KEYS.comingSoonClose)}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
