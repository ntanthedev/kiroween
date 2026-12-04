// CASE_SELECT (script section 2, R5.*). The list is `getCaseCatalog`, in its
// order, each entry with its title Text_Key and a marker for its CaseStatus.
// While getComingSoonNotice returns a Text_Key the Coming_Soon_Notice shows with
// a close button; the button or Esc dispatches dismissComingSoonNotice() (R5.4, R5.5).
import { useEffect, useRef } from 'react';
import {
  dismissComingSoonNotice,
  getCaseCatalog,
  getCaseStatus,
  getComingSoonNotice,
  getPreferences,
  selectCase,
  type CaseStatus,
  type EngineStore,
} from '../../engine';
import { t } from '../../locales/ui';
import { activateProps, useLanguage, useSelector } from '../hooks';
import '../theme/phase-screens.css';
import { UI_KEYS, type UiKey } from '../uiKeys';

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

export function CaseSelect({ store }: { store: EngineStore }) {
  const language = useLanguage(store);
  const catalog = useSelector(store, getCaseCatalog);
  const notice = useSelector(store, getComingSoonNotice);
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
  const first = useRef<HTMLButtonElement>(null);
  const closeNotice = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
  }, []);
  // While the notice shows, focus its close button, let Esc dismiss it, and give
  // focus back to the entry that was pressed once it is gone.
  const noticeShown = notice !== null;
  useEffect(() => {
    if (!noticeShown) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeNotice.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat) return;
      event.preventDefault();
      store.dispatch(dismissComingSoonNotice());
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (opener?.isConnected) opener.focus();
    };
  }, [noticeShown, store]);

  // Branches over every status, so a new CaseStatus is a compile error here.
  // The Engine decides what LOCKED and COMING_SOON do; an entry it does not
  // know ('UNAVAILABLE') dispatches nothing.
  const choose = (caseId: string) => {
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
          {catalog.map((entry, index) => (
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
      {notice === null ? null : (
        <div className="coming-soon-backdrop">
          <div
            className="coming-soon-notice"
            data-testid="coming-soon-notice"
            role="dialog"
            aria-modal="true"
            aria-labelledby="coming-soon-text"
          >
            <p id="coming-soon-text">{t(language, notice)}</p>
            <button
              ref={closeNotice}
              type="button"
              {...activateProps(() => store.dispatch(dismissComingSoonNotice()))}
            >
              {t(language, UI_KEYS.comingSoonClose)}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
