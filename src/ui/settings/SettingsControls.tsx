// The Language and Reduce effects controls, shared by the Pause_Menu and the
// START_MENU (R4.2, R4.3, R22.2, R22.7). They show the values `getPreferences`
// returns and dispatch `setLanguage` / `setReduceEffects`. A change keeps
// keyboard focus on the control that changed (R22.7): the controls are never
// remounted by a change, and the clicked control is focused explicitly because
// some browsers do not focus a button on click.
import '../theme/tokens.css';
import '../theme/hud-pause.css';
import { getPreferences, setLanguage, setReduceEffects, type EngineStore } from '../../engine';
import { t, type UiLanguage } from '../../locales/ui';
import { useLanguage, useSelector } from '../hooks';
import { UI_KEYS, type UiKey } from '../uiKeys';

const LANGUAGES: ReadonlyArray<{ language: UiLanguage; label: UiKey }> = [
  { language: 'VI', label: UI_KEYS.settingsLanguageVi },
  { language: 'EN', label: UI_KEYS.settingsLanguageEn },
];

export function SettingsControls({ store }: { store: EngineStore }) {
  const uiLanguage = useLanguage(store);
  const preferences = useSelector(store, getPreferences);
  return (
    <div className="settings-controls" data-testid="settings-controls">
      <div className="settings-language" role="group" aria-label={t(uiLanguage, UI_KEYS.settingsLanguage)}>
        <span className="settings-label">{t(uiLanguage, UI_KEYS.settingsLanguage)}</span>
        <div className="settings-segmented">
          {LANGUAGES.map(({ language, label }) => (
            <button
              key={language}
              type="button"
              className="settings-lang-btn"
              data-testid={`settings-language-${language}`}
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
      </div>
      <button
        type="button"
        className="settings-reduce-effects"
        data-testid="settings-reduce-effects"
        role="switch"
        aria-checked={preferences.reduceEffects}
        onClick={(event) => {
          event.currentTarget.focus();
          store.dispatch(setReduceEffects(!getPreferences(store.getState()).reduceEffects));
        }}
      >
        <span className="settings-switch-label">{t(uiLanguage, UI_KEYS.settingsReduceEffects)}</span>
        <span className="settings-switch-track" aria-hidden="true">
          <span className="settings-switch-thumb" />
        </span>
      </button>
    </div>
  );
}
