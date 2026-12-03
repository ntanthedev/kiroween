// The Language control of the Debrief_Screen (R13.5, R20.2): a VI / EN pair of
// buttons that dispatches `setLanguage` and marks the current Language as
// selected. A change keeps keyboard focus on the button that was used: the
// buttons are never remounted by a change, and the clicked one is focused
// explicitly because some browsers do not focus a button on click.
import { getPreferences, setLanguage, type EngineStore } from '../../engine';
import { t, type UiLanguage } from '../../locales/ui';
import { useLanguage, useSelector } from '../hooks';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { UI_KEYS, type UiKey } from '../uiKeys';

const LANGUAGES: ReadonlyArray<{ language: UiLanguage; label: UiKey }> = [
  { language: 'VI', label: UI_KEYS.settingsLanguageVi },
  { language: 'EN', label: UI_KEYS.settingsLanguageEn },
];

export function DebriefLanguage({ store }: { store: EngineStore }) {
  const uiLanguage = useLanguage(store);
  const preferences = useSelector(store, getPreferences);
  return (
    <div
      className="debrief-language"
      data-testid="debrief-language"
      role="group"
      aria-label={t(uiLanguage, FLASHBACK_UI_KEYS.debriefLanguage)}
    >
      <span className="debrief-language-label" data-evidence="debrief-language-label">
        {t(uiLanguage, FLASHBACK_UI_KEYS.debriefLanguage)}
      </span>
      {LANGUAGES.map(({ language, label }) => (
        <button
          key={language}
          type="button"
          data-testid={`debrief-language-${language}`}
          aria-pressed={preferences.language === language}
          onClick={(event) => {
            event.currentTarget.focus();
            store.dispatch(setLanguage(language));
          }}
        >
          {t(uiLanguage, label)}
        </button>
      ))}
    </div>
  );
}