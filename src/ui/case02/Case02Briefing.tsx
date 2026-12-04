// Case #02 CASE_BRIEFING screen: Margaret & Emily Wilson's 20:45 intake call,
// OhioHouseMapArt archival floorplan vignette, saved-dossier consent note,
// Accept button (focused on mount), and Back-to-Board / Escape return.
import { useEffect, useRef } from 'react';
import {
  acceptCase02,
  CASE02_BRIEFING_KEYS,
  exitCase02ToBoard,
  getCase02Preferences,
  type Case02Store,
} from '../../engine/case02';
import { t } from '../../locales/ui';
import { activateProps } from '../hooks';
import { BriefingGuidance } from '../screens/CaseBriefing';
import type { UiSound } from '../sound';
import '../theme/phase-screens.css';
import { UI_KEYS } from '../uiKeys';
import { OhioHouseMapArt } from './art';
import './case02-room.css';
import { useCase02Language, useCase02Selector } from './hooks';

const WAVE_BARS: ReadonlyArray<{ delay: number; heightPct: number }> = [
  { delay: 0, heightPct: 48 },
  { delay: 0.14, heightPct: 78 },
  { delay: 0.28, heightPct: 62 },
  { delay: 0.08, heightPct: 96 },
  { delay: 0.36, heightPct: 72 },
  { delay: 0.22, heightPct: 90 },
  { delay: 0.04, heightPct: 58 },
  { delay: 0.32, heightPct: 84 },
  { delay: 0.18, heightPct: 50 },
];

function CallSignalIcon() {
  return (
    <svg
      className="briefing-caller-icon"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M6.6 3.8L9.2 3.2C9.8 3.1 10.4 3.4 10.6 4L11.7 6.8C11.9 7.3 11.7 7.9 11.3 8.2L9.6 9.5C10.5 11.6 12.2 13.3 14.3 14.2L15.6 12.5C15.9 12.1 16.5 11.9 17 12.1L19.8 13.2C20.4 13.4 20.7 14 20.6 14.6L20 17.2C19.8 18 19.1 18.6 18.2 18.6C10.9 18.6 5.2 12.9 5.2 5.6C5.2 4.7 5.8 4 6.6 3.8Z"
        stroke="#e6a64c"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 5.2C16.8 5.6 18.4 7.2 18.8 9.5"
        stroke="#d6453a"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Case #02 20:45 intake briefing screen with archival floorplan and Back to Case Board. */
export function Case02Briefing({
  case02Store,
  sound,
}: {
  case02Store: Case02Store;
  sound?: UiSound;
}) {
  const language = useCase02Language(case02Store);
  const reduceEffects = useCase02Selector(
    case02Store,
    (state) => getCase02Preferences(state).reduceEffects,
  );
  const acceptRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    acceptRef.current?.focus();
  }, []);

  useEffect(() => {
    if (sound === undefined) return;
    sound.play('callRingWithRain');
    return () => sound.stopAll();
  }, [sound]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      if ((event.key === 'Escape' || event.code === 'Escape') && !event.repeat && !event.defaultPrevented) {
        event.preventDefault();
        case02Store.dispatch(exitCase02ToBoard());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [case02Store]);

  return (
    <main
      className="phase-screen case-briefing case02-briefing"
      data-testid="case02-briefing"
      data-reduce-effects={reduceEffects ? 'true' : undefined}
    >
      <div className="briefing-rain-layer" aria-hidden="true" />
      <div className="briefing-shell">
        <BriefingGuidance language={language} />
        <section
          className="briefing-panel"
          aria-label={t(language, CASE02_BRIEFING_KEYS.caller)}
        >
          <span className="briefing-step-tag briefing-step-2" data-testid="briefing-step-tag">
            {t(language, UI_KEYS.briefingStep2Tag)}
          </span>
          <header className="briefing-header-bar">
            <div className="briefing-title-group">
              <span className="briefing-live-dot" aria-hidden="true" />
              <h1>{t(language, CASE02_BRIEFING_KEYS.heading)}</h1>
            </div>
            <div
              className="briefing-wave"
              aria-label={t(language, UI_KEYS.briefingWaveform)}
              data-static={reduceEffects ? 'true' : 'false'}
            >
              {WAVE_BARS.map(({ delay, heightPct }, index) => (
                <span
                  key={index}
                  style={{
                    animationName: reduceEffects ? 'none' : undefined,
                    animationDelay: `${delay}s`,
                    height: `${heightPct}%`,
                  }}
                />
              ))}
            </div>
          </header>

          <div className="case02-briefing-grid">
            <div className="case02-briefing-copy">
              <div className="briefing-caller-row">
                <CallSignalIcon />
                <span className="briefing-caller-label">
                  {t(language, UI_KEYS.briefingCallerLabel)}
                </span>
                <p className="briefing-caller">
                  <strong>{t(language, CASE02_BRIEFING_KEYS.caller)}</strong>
                  <span className="briefing-role-pill">
                    {t(language, CASE02_BRIEFING_KEYS.callerRole)}
                  </span>
                </p>
              </div>

              <div className="briefing-transcript">
                <blockquote data-evidence="briefing-dialogue">
                  {t(language, CASE02_BRIEFING_KEYS.dialogue)}
                </blockquote>
              </div>

              <p className="case02-briefing-consent" data-evidence="briefing-consent">
                {t(language, CASE02_BRIEFING_KEYS.consentNote)}
              </p>
            </div>

            <figure className="case02-briefing-map" data-testid="case02-briefing-map">
              <OhioHouseMapArt
                label={t(language, CASE02_BRIEFING_KEYS.houseMapAlt)}
                className="case02-briefing-map-svg"
                highlightZone="all"
              />
            </figure>
          </div>
        </section>

        <div className="case02-briefing-actions">
          <button
            ref={acceptRef}
            type="button"
            className="primary"
            data-testid="case02-briefing-accept"
            {...activateProps(() => case02Store.dispatch(acceptCase02()))}
          >
            {t(language, CASE02_BRIEFING_KEYS.accept)}
          </button>
          <button
            type="button"
            className="secondary case02-briefing-back-btn"
            data-testid="case02-briefing-back"
            {...activateProps(() => case02Store.dispatch(exitCase02ToBoard()))}
          >
            {t(language, CASE02_BRIEFING_KEYS.backToBoard)}
          </button>
        </div>
      </div>
    </main>
  );
}
