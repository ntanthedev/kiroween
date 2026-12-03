// CASE_SELECT (script section 2, R5.*). The list is `getCaseCatalog`, in its
// order, each entry with its title Text_Key and a marker for its CaseStatus.
// The Coming_Soon_Notice arrives in task 9.8.
import { useEffect, useRef } from 'react';
import {
  getCaseCatalog,
  getCaseStatus,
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
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
  }, []);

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
    </main>
  );
}
