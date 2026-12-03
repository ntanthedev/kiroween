// CASE_BRIEFING (script section 4, R6.1, R6.3): a dark overlay with a pulsing
// call waveform, Minh as the caller and his dialogue as DOM text. While it is
// shown the call ring with rain plays through the UiSound port and stops when
// the screen unmounts; there is no recorded voice (R6.2, D-3).
import { useEffect, useRef } from 'react';
import { acceptCase, type EngineStore } from '../../engine';
import { t } from '../../locales/ui';
import { activateProps, useLanguage } from '../hooks';
import type { UiSound } from '../sound';
import { UI_KEYS } from '../uiKeys';

// Local so the screen carries its own animation; the shared stylesheet is owned by the wiring task.
const WAVEFORM_CSS = `
@keyframes briefing-pulse { 0%, 100% { transform: scaleY(0.35); } 50% { transform: scaleY(1); } }
.briefing-wave { display: flex; gap: 4px; height: 32px; align-items: center; }
.briefing-wave span { width: 4px; height: 100%; background: #e8e8e8; border-radius: 2px; animation: briefing-pulse 1s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .briefing-wave span { animation: none; } }
`;
const WAVE_BARS = [0, 0.15, 0.3, 0.1, 0.4, 0.25, 0.05, 0.35, 0.2];

// sound is optional until the composition root passes the port (investigation-room/11.1).
export function CaseBriefing({ store, sound }: { store: EngineStore; sound?: UiSound }) {
  const language = useLanguage(store);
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
    <main className="phase-screen case-briefing" data-testid="case-briefing" style={{ background: '#05060a', color: '#eee' }}>
      <style>{WAVEFORM_CSS}</style>
      <h1>{t(language, UI_KEYS.briefingHeading)}</h1>
      <section aria-label={t(language, UI_KEYS.briefingCaller)}>
        <div className="briefing-wave" aria-hidden="true">
          {WAVE_BARS.map((delay, index) => (
            <span key={index} style={{ animationDelay: `${delay}s` }} />
          ))}
        </div>
        <p className="briefing-caller">
          <strong>{t(language, UI_KEYS.briefingCaller)}</strong> <span>{t(language, UI_KEYS.briefingCallerRole)}</span>
        </p>
        <blockquote data-evidence="briefing-dialogue">{t(language, UI_KEYS.briefingDialogue)}</blockquote>
      </section>
      <button
        ref={accept}
        type="button"
        className="primary"
        {...activateProps(() => store.dispatch(acceptCase()))}
      >
        {t(language, UI_KEYS.briefingAccept)}
      </button>
    </main>
  );
}
