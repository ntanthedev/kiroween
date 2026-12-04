// CASE_BRIEFING (script section 4, R6.1, R6.3): a dark rain-streaked call
// overlay with a pulsing 9-bar emergency waveform, Minh as the caller and his
// dialogue as DOM text. While it is shown the call ring with rain plays through
// the UiSound port and stops when the screen unmounts; there is no recorded
// voice (R6.2, D-3).
import { useEffect, useRef } from 'react';
import { acceptCase, getPreferences, type EngineStore } from '../../engine';
import { t, type UiLanguage } from '../../locales/ui';
import { activateProps, useLanguage, useSelector } from '../hooks';
import type { UiSound } from '../sound';
import '../theme/phase-screens.css';
import { UI_KEYS } from '../uiKeys';

const BRIEFING_STEPS = [
  { key: UI_KEYS.briefingGuideStep1Key, text: UI_KEYS.briefingGuideStep1Text },
  { key: UI_KEYS.briefingGuideStep2Key, text: UI_KEYS.briefingGuideStep2Text },
  { key: UI_KEYS.briefingGuideStep3Key, text: UI_KEYS.briefingGuideStep3Text },
  { key: UI_KEYS.briefingGuideStep4Key, text: UI_KEYS.briefingGuideStep4Text },
] as const;

/** Step 1 pre-story gameplay guide rendered above the case story briefing panel. */
export function BriefingGuidance({ language }: { language: UiLanguage }) {
  return (
    <aside className="briefing-guidance-card" data-testid="briefing-guidance">
      <div className="briefing-guidance-top">
        <span className="briefing-step-tag briefing-step-1">{t(language, UI_KEYS.briefingStep1Tag)}</span>
      </div>
      <div className="briefing-guidance-grid">
        {BRIEFING_STEPS.map((step, index) => (
          <div key={step.key} className="briefing-guide-item">
            <span className="briefing-guide-num">{index + 1}</span>
            <div className="briefing-guide-copy">
              <strong className="briefing-guide-key">{t(language, step.key)}</strong>
              <span className="briefing-guide-text">{t(language, step.text)}</span>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

const WAVE_BARS: ReadonlyArray<{ delay: number; heightPct: number }> = [
  { delay: 0, heightPct: 52 },
  { delay: 0.14, heightPct: 82 },
  { delay: 0.28, heightPct: 68 },
  { delay: 0.08, heightPct: 100 },
  { delay: 0.36, heightPct: 76 },
  { delay: 0.22, heightPct: 94 },
  { delay: 0.04, heightPct: 64 },
  { delay: 0.32, heightPct: 86 },
  { delay: 0.18, heightPct: 54 },
];

/** Decorative incoming call handset glyph. */
function CallSignalIcon() {
  return (
    <svg className="briefing-caller-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M6.6 3.8L9.2 3.2C9.8 3.1 10.4 3.4 10.6 4L11.7 6.8C11.9 7.3 11.7 7.9 11.3 8.2L9.6 9.5C10.5 11.6 12.2 13.3 14.3 14.2L15.6 12.5C15.9 12.1 16.5 11.9 17 12.1L19.8 13.2C20.4 13.4 20.7 14 20.6 14.6L20 17.2C19.8 18 19.1 18.6 18.2 18.6C10.9 18.6 5.2 12.9 5.2 5.6C5.2 4.7 5.8 4 6.6 3.8Z"
        stroke="#e6a64c"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M14.5 5.2C16.8 5.6 18.4 7.2 18.8 9.5" stroke="#d6453a" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

// sound is optional until the composition root passes the port (investigation-room/11.1).
export function CaseBriefing({ store, sound }: { store: EngineStore; sound?: UiSound }) {
  const language = useLanguage(store);
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
  const accept = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    accept.current?.focus();
  }, []);
  useEffect(() => {
    if (sound === undefined) return;
    sound.play('callRingWithRain');
    return () => sound.stopAll();
  }, [sound]);
  return (
    <main
      className="phase-screen case-briefing"
      data-testid="case-briefing"
      data-reduce-effects={reduceEffects ? 'true' : undefined}
    >
      <div className="briefing-rain-layer" aria-hidden="true" />
      <div className="briefing-shell">
        <BriefingGuidance language={language} />
        <section className="briefing-panel" aria-label={t(language, UI_KEYS.briefingCaller)}>
          <span className="briefing-step-tag briefing-step-2" data-testid="briefing-step-tag">
            {t(language, UI_KEYS.briefingStep2Tag)}
          </span>
          <header className="briefing-header-bar">
            <div className="briefing-title-group">
              <span className="briefing-live-dot" aria-hidden="true" />
              <h1>{t(language, UI_KEYS.briefingHeading)}</h1>
            </div>
            <div className="briefing-wave" aria-hidden="true">
              {WAVE_BARS.map(({ delay, heightPct }, index) => (
                <span
                  key={index}
                  style={{
                    animationDelay: `${delay}s`,
                    height: `${heightPct}%`,
                  }}
                />
              ))}
            </div>
          </header>
          <div className="briefing-caller-row">
            <CallSignalIcon />
            <span className="briefing-caller-label">{t(language, UI_KEYS.briefingCallerLabel)}</span>
            <p className="briefing-caller">
              <strong>{t(language, UI_KEYS.briefingCaller)}</strong>
              <span className="briefing-role-pill">{t(language, UI_KEYS.briefingCallerRole)}</span>
            </p>
          </div>
          <div className="briefing-transcript">
            <blockquote data-evidence="briefing-dialogue">{t(language, UI_KEYS.briefingDialogue)}</blockquote>
          </div>
        </section>
        <button
          ref={accept}
          type="button"
          className="primary"
          {...activateProps(() => store.dispatch(acceptCase()))}
        >
          {t(language, UI_KEYS.briefingAccept)}
        </button>
      </div>
    </main>
  );
}
