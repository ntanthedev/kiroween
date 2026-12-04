// START_MENU (script section 2, R4.1-R4.5). The Language and Reduce effects
// controls (shared with the Pause_Menu) sit next to the Start button.
import { useEffect, useRef } from 'react';
import { CASE_CATALOG, getCaseCatalog, getPreferences, startGame, type EngineStore } from '../../engine';
import { t } from '../../locales/ui';
import { activateProps, useLanguage, useSelector } from '../hooks';
import { SettingsControls } from '../settings/SettingsControls';
import '../theme/phase-screens.css';
import { UI_KEYS } from '../uiKeys';

/** Decorative ajar doorway light shaft + torn burgundy passbook silhouette. */
function DoorwayPassbookVignette() {
  return (
    <svg
      className="start-menu-vignette"
      viewBox="0 0 420 360"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="start-light-shaft" x1="340" y1="24" x2="88" y2="345" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9ec2d4" stopOpacity="0.34" />
          <stop offset="48%" stopColor="#6c95a8" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#070c0f" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="start-door-panel" x1="312" y1="28" x2="395" y2="288" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1b2b2c" />
          <stop offset="100%" stopColor="#0b1315" />
        </linearGradient>
        <linearGradient id="start-passbook-cover" x1="168" y1="226" x2="292" y2="306" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93242e" />
          <stop offset="100%" stopColor="#581219" />
        </linearGradient>
      </defs>

      {/* Cold light shaft spilling across the floor from an ajar doorway */}
      <polygon points="318,22 362,22 252,360 32,360" fill="url(#start-light-shaft)" />

      {/* Door jamb and ajar wooden door leaf */}
      <rect x="314" y="18" width="90" height="270" stroke="#364a4d" strokeWidth="2" opacity="0.55" />
      <polygon points="318,22 366,34 366,282 318,288" fill="url(#start-door-panel)" stroke="#536d6e" strokeWidth="1.2" opacity="0.88" />
      <polygon points="326,48 358,56 358,136 326,134" stroke="#6c8988" strokeWidth="1" opacity="0.36" />
      <polygon points="326,154 358,158 358,256 326,260" stroke="#6c8988" strokeWidth="1" opacity="0.32" />
      {/* Brass door handle */}
      <circle cx="327" cy="152" r="3.2" fill="#cfa968" opacity="0.72" />

      {/* Subtle floor tile perspective lines catching doorway light */}
      <path d="M126 360 L274 286 M212 360 L318 286 M80 324 L318 308" stroke="#85a6b3" strokeWidth="0.9" opacity="0.14" />

      {/* Soft contact shadow beneath the torn passbook */}
      <ellipse cx="228" cy="306" rx="84" ry="15" fill="#030608" opacity="0.78" />

      {/* Left torn burgundy passbook half + jagged white paper core */}
      <g transform="rotate(-11 196 276)">
        <polygon
          points="154,244 218,244 212,256 220,267 211,278 219,291 213,304 154,304"
          fill="url(#start-passbook-cover)"
          stroke="#b34952"
          strokeWidth="1"
        />
        <polyline
          points="218,244 212,256 220,267 211,278 219,291 213,304"
          stroke="#e8dfd0"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <line x1="166" y1="258" x2="202" y2="258" stroke="#cfa968" strokeWidth="1.4" opacity="0.65" />
        <line x1="166" y1="266" x2="194" y2="266" stroke="#cfa968" strokeWidth="1" opacity="0.4" />
      </g>

      {/* Right torn burgundy passbook half + matching jagged paper edge */}
      <g transform="rotate(9 266 282)">
        <polygon
          points="236,246 298,246 298,306 232,306 239,293 230,280 239,268 231,257"
          fill="url(#start-passbook-cover)"
          stroke="#b34952"
          strokeWidth="1"
        />
        <polyline
          points="236,246 231,257 239,268 230,280 239,293 232,306"
          stroke="#ede5d6"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <rect x="252" y="264" width="32" height="22" rx="2" stroke="#cfa968" strokeWidth="1" opacity="0.45" />
      </g>
    </svg>
  );
}

export function StartMenu({ store }: { store: EngineStore }) {
  const language = useLanguage(store);
  const catalog = useSelector(store, getCaseCatalog);
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
  const caseTitleKey = catalog[0]?.titleKey ?? CASE_CATALOG[0].titleKey;
  const start = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    start.current?.focus();
  }, []);
  return (
    <main
      className="phase-screen start-menu"
      data-testid="start-menu"
      data-reduce-effects={reduceEffects ? 'true' : undefined}
    >
      <DoorwayPassbookVignette />
      <div className="start-menu-stage">
        <header className="start-menu-header">
          <div className="start-menu-ornament" aria-hidden="true">
            <span className="start-menu-ornament-line" />
            <span className="start-menu-ornament-diamond" />
            <span className="start-menu-ornament-line" />
          </div>
          {caseTitleKey === undefined ? null : (
            <h1 className="start-menu-title">{t(language, caseTitleKey)}</h1>
          )}
          <div className="start-menu-rule" aria-hidden="true" />
        </header>
        <section className="start-guidance-card" data-testid="start-guidance-card">
          <div className="start-guidance-col">
            <h2 className="start-guidance-heading">{t(language, UI_KEYS.startGuidancePlayHeading)}</h2>
            <ul className="start-guidance-list">
              <li>
                <span className="guidance-keys">
                  <kbd>W</kbd>
                  <kbd>A</kbd>
                  <kbd>S</kbd>
                  <kbd>D</kbd>
                </span>
                <span>{t(language, UI_KEYS.startGuidanceMove)}</span>
              </li>
              <li>
                <span className="guidance-keys">
                  <kbd>{t(language, UI_KEYS.startGuidanceKeyMouse)}</kbd>
                  <span className="guidance-plus">+</span>
                  <kbd>E</kbd>
                </span>
                <span>{t(language, UI_KEYS.startGuidanceInteract)}</span>
              </li>
              <li className="start-guidance-mission">
                <span className="guidance-mission-pill">{t(language, UI_KEYS.startGuidanceMissionLabel)}</span>
                <span>{t(language, UI_KEYS.startGuidanceMission)}</span>
              </li>
              <li>
                <span className="guidance-keys-inline">
                  <kbd>Tab</kbd> {t(language, UI_KEYS.startGuidanceKeyNotebook)} · <kbd>Q</kbd>{' '}
                  {t(language, UI_KEYS.startGuidanceKeyBoard)} · <kbd>H</kbd>{' '}
                  {t(language, UI_KEYS.startGuidanceKeyHints)}
                </span>
              </li>
            </ul>
          </div>
          <div className="start-guidance-col start-guidance-premise">
            <h2 className="start-guidance-heading">{t(language, UI_KEYS.startGuidancePremiseHeading)}</h2>
            <p className="start-guidance-premise-text">{t(language, UI_KEYS.startGuidancePremise)}</p>
          </div>
        </section>
        <div className="start-menu-controls">
          <button
            ref={start}
            type="button"
            className="primary"
            {...activateProps(() => store.dispatch(startGame()))}
          >
            {t(language, UI_KEYS.startButton)}
          </button>
          <SettingsControls store={store} />
        </div>
      </div>
    </main>
  );
}
