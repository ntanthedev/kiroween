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
  selectCase,
  type CaseStatus,
  type EngineStore,
} from '../../engine';
import { t } from '../../locales/ui';
import { activateProps, useLanguage, useSelector } from '../hooks';
import { UI_KEYS, type UiKey } from '../uiKeys';

const STATUS_KEY: Record<CaseStatus, UiKey> = {
  UNLOCKED: UI_KEYS.caseStatusUnlocked,
  LOCKED: UI_KEYS.caseStatusLocked,
  COMING_SOON: UI_KEYS.caseStatusComingSoon,
};

export function CaseSelect({ store }: { store: EngineStore }) {
  const language = useLanguage(store);
  const catalog = useSelector(store, getCaseCatalog);
  const notice = useSelector(store, getComingSoonNotice);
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
    <main className="phase-screen case-select" data-testid="case-select">
      <h1>{t(language, UI_KEYS.caseSelectHeading)}</h1>
      <ul>
        {catalog.map((entry, index) => (
          <li key={entry.caseId}>
            <button
              ref={index === 0 ? first : undefined}
              type="button"
              data-case-id={entry.caseId}
              data-status={entry.status}
              {...activateProps(() => choose(entry.caseId))}
            >
              <span className="case-title">{t(language, entry.titleKey)}</span>
              <span className="case-status">{t(language, STATUS_KEY[entry.status])}</span>
            </button>
          </li>
        ))}
      </ul>
      {notice === null ? null : (
        <div className="coming-soon-notice" data-testid="coming-soon-notice" role="dialog" aria-labelledby="coming-soon-text">
          <p id="coming-soon-text">{t(language, notice)}</p>
          <button ref={closeNotice} type="button" {...activateProps(() => store.dispatch(dismissComingSoonNotice()))}>
            {t(language, UI_KEYS.comingSoonClose)}
          </button>
        </div>
      )}
    </main>
  );
}
