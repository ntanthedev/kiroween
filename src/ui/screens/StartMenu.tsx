// START_MENU (script section 2, R4.1-R4.5). The Language and Reduce effects
// controls (shared with the Pause_Menu) sit next to the Start button.
import { useEffect, useRef } from 'react';
import { getPreferences, startGame, type EngineStore } from '../../engine';
import { t } from '../../locales/ui';
import { activateProps, useLanguage, useSelector } from '../hooks';
import { SettingsControls } from '../settings/SettingsControls';
import '../theme/phase-screens.css';
import { UI_KEYS } from '../uiKeys';

/** Decorative ghostly ajar doorway + sweeping flashlight beam + torn burgundy passbook. */
function DoorwayPassbookVignette() {
  return (
    <svg
      className="start-menu-vignette"
      viewBox="0 0 460 380"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="start-light-shaft" x1="366" y1="22" x2="88" y2="365" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9ec2d4" stopOpacity="0.32" />
          <stop offset="46%" stopColor="#5a7d8c" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#040608" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="start-flashlight-beam" x1="42" y1="184" x2="364" y2="306" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f6e3b4" stopOpacity="0.24" />
          <stop offset="52%" stopColor="#d9aa5f" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#7d1e26" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="start-door-void" x1="340" y1="24" x2="412" y2="292" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0e171a" />
          <stop offset="65%" stopColor="#060a0d" />
          <stop offset="100%" stopColor="#030507" />
        </linearGradient>
        <linearGradient id="start-door-panel" x1="336" y1="28" x2="424" y2="294" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1b2627" />
          <stop offset="100%" stopColor="#0a1012" />
        </linearGradient>
        <linearGradient id="start-passbook-cover" x1="176" y1="242" x2="318" y2="328" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9e2430" />
          <stop offset="100%" stopColor="#521017" />
        </linearGradient>
        <radialGradient id="start-crimson-stain" cx="246" cy="316" r="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8c1824" stopOpacity="0.52" />
          <stop offset="58%" stopColor="#4a0c13" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#030507" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Faint crimson floor reflection beneath the torn passbook */}
      <ellipse cx="246" cy="316" rx="108" ry="26" fill="url(#start-crimson-stain)" />

      {/* Ghostly ajar doorway frame + cold light shaft spilling across the tile floor */}
      <rect x="336" y="20" width="96" height="278" fill="url(#start-door-void)" stroke="#3e4b4d" strokeWidth="2" opacity="0.72" />
      <polygon points="340,22 378,22 256,374 36,374" fill="url(#start-light-shaft)" />

      {/* Ghostly silhouette receding in the narrow door crack */}
      <path
        d="M352 174 C352 152 362 140 370 140 C376 140 381 148 381 162 L381 268 L348 268 Z"
        fill="#05080b"
        opacity="0.7"
      />
      <ellipse cx="368" cy="126" rx="9" ry="12" fill="#05080b" opacity="0.72" />

      {/* Ajar colonial wooden door leaf */}
      <polygon
        points="366,24 428,38 428,290 366,298"
        fill="url(#start-door-panel)"
        stroke="#5d6f70"
        strokeWidth="1.2"
        opacity="0.92"
      />
      <polygon points="376,50 416,58 416,142 376,140" stroke="#768e8d" strokeWidth="1" opacity="0.34" />
      <polygon points="376,158 416,162 416,262 376,268" stroke="#768e8d" strokeWidth="1" opacity="0.3" />
      {/* Brass door handle */}
      <circle cx="376" cy="154" r="3.4" fill="#d4b47c" opacity="0.8" />

      {/* Sweeping investigator flashlight beam crossing the room floor */}
      <g className="start-menu-beam">
        <polygon points="18,176 410,278 332,374 18,224" fill="url(#start-flashlight-beam)" />
      </g>

      {/* Subtle encaustic floor tile perspective lines catching the threshold light */}
      <path d="M124 374 L296 296 M220 374 L338 296 M74 338 L336 320" stroke="#90adb8" strokeWidth="0.9" opacity="0.14" />

      {/* Soft contact shadow beneath the torn passbook */}
      <ellipse cx="244" cy="322" rx="92" ry="16" fill="#020406" opacity="0.86" />

      {/* Left torn burgundy passbook half + jagged white paper core */}
      <g transform="rotate(-12 208 292)">
        <polygon
          points="166,260 232,260 225,272 234,283 224,294 233,307 227,320 166,320"
          fill="url(#start-passbook-cover)"
          stroke="#c24e58"
          strokeWidth="1"
        />
        <polyline
          points="232,260 225,272 234,283 224,294 233,307 227,320"
          stroke="#efe6d6"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <line x1="178" y1="274" x2="216" y2="274" stroke="#d4b47c" strokeWidth="1.5" opacity="0.72" />
        <line x1="178" y1="283" x2="206" y2="283" stroke="#d4b47c" strokeWidth="1" opacity="0.45" />
      </g>

      {/* Right torn burgundy passbook half + matching jagged paper edge */}
      <g transform="rotate(10 282 298)">
        <polygon
          points="250,262 314,262 314,322 246,322 253,309 244,296 253,284 245,273"
          fill="url(#start-passbook-cover)"
          stroke="#c24e58"
          strokeWidth="1"
        />
        <polyline
          points="250,262 245,273 253,284 244,296 253,309 246,322"
          stroke="#f3ebdc"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <rect x="266" y="280" width="34" height="22" rx="2" stroke="#d4b47c" strokeWidth="1.1" opacity="0.5" />
      </g>
    </svg>
  );
}

export function StartMenu({ store }: { store: EngineStore }) {
  const language = useLanguage(store);
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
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
      <div className="start-menu-atmosphere" aria-hidden="true" />
      <DoorwayPassbookVignette />
      <div className="start-menu-stage">
        <header className="start-menu-header">
          <div className="start-menu-ornament" aria-hidden="true">
            <span className="start-menu-ornament-line" />
            <span className="start-menu-ornament-diamond" />
            <span className="start-menu-ornament-line" />
          </div>
          <p className="start-menu-eyebrow" data-testid="start-menu-eyebrow">
            {t(language, UI_KEYS.brandEyebrow)}
          </p>
          <h1 className="start-menu-title">{t(language, UI_KEYS.brandTitle)}</h1>
          <p className="start-menu-subtitle" data-testid="start-menu-subtitle">
            {t(language, UI_KEYS.brandSubtitle)}
          </p>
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
