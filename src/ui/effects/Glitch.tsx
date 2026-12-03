// The SCARE_03 laptop glitch (R23.3, R23.5, R24.3). The Laptop screen mounts it
// (investigation-room/10.1) and it fills that screen. On a SCARE_03 event of the
// current Run it plays once per EventId: the distorted AI face in red and black
// for 0.3 s with a static burst, or one gradual tint change of at least 0.5 s
// with Reduce effects on. The sound is the same either way. The variant is read
// on every render, so a preference change applies on the next render (R23.10).
// When the effect ends nothing is rendered, so the covered text is at full contrast.
//
// Stacking rule for the Laptop screen (investigation-room/10.1, R24.2): mount this
// in the same stacking context as the Evidence_Text, with the text in a positioned
// element at z-index GLITCH_TEXT_Z_INDEX (1) and no opaque background above the
// tint. The face (at most 0.3 s) is drawn above the text at GLITCH_FACE_Z_INDEX (2).
// The Reduce effects tint (0.5 s or more) is drawn below it at GLITCH_TINT_Z_INDEX (0),
// so it never lowers the contrast of the text.
import { useEffect, useState } from 'react';
import { getPreferences, getRunIdentity, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { useSelector } from '../hooks';
import type { UiSound } from '../sound';

export const GLITCH_MS = 300;
export const GLITCH_REDUCED_MS = 500;
/** Stacking order inside the Laptop screen: tint below the text, face above it. */
export const GLITCH_TINT_Z_INDEX = 0;
export const GLITCH_TEXT_Z_INDEX = 1;
export const GLITCH_FACE_Z_INDEX = 2;
const TINT_ANIMATION = 'ir-glitch-tint';

const KEYFRAMES = `@keyframes ${TINT_ANIMATION} { 0% { opacity: 0; } 50% { opacity: 1; } 100% { opacity: 0; } }`;

type Playing = { readonly key: string; readonly startedAt: number };

export function Glitch({
  store,
  channel,
  sound,
}: {
  store: EngineStore;
  channel: InteractionChannel;
  sound: UiSound;
}) {
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
  const [playing, setPlaying] = useState<Playing | null>(null);

  useEffect(() => {
    const played = new Set<string>();
    const unsubscribeEvents = store.subscribeEvents((event) => {
      if (event.kind !== 'SCARE' || event.scare !== 'SCARE_03') return;
      // Checked when acted on, so an event of an earlier Run is dropped (R3.9).
      if (event.id.runId !== getRunIdentity(store.getState())) return;
      const key = `${event.id.runId}:${event.id.seq}`;
      if (played.has(key)) return;
      played.add(key);
      sound.play('staticBurst');
      setPlaying({ key, startedAt: Date.now() });
    });
    const unregisterReset = channel.onRunReset(() => {
      played.clear();
      setPlaying(null);
    });
    return () => {
      unsubscribeEvents();
      unregisterReset();
      played.clear();
    };
  }, [store, channel, sound]);

  // The end time follows the variant on screen, so switching Reduce effects while
  // the effect runs keeps the tint at 0.5 s or more.
  useEffect(() => {
    if (playing === null) return;
    const duration = reduceEffects ? GLITCH_REDUCED_MS : GLITCH_MS;
    const timer = setTimeout(() => setPlaying(null), Math.max(0, playing.startedAt + duration - Date.now()));
    return () => clearTimeout(timer);
  }, [playing, reduceEffects]);

  if (playing === null) return null;
  const base = { position: 'absolute', inset: 0, pointerEvents: 'none' } as const;
  if (reduceEffects) {
    return (
      <div
        key={`${playing.key}:tint`}
        className="glitch glitch-tint"
        data-testid="glitch"
        data-variant="tint"
        aria-hidden="true"
        style={{
          ...base,
          zIndex: GLITCH_TINT_Z_INDEX,
          background: 'rgba(150, 10, 16, 0.22)',
          animationName: TINT_ANIMATION,
          animationDuration: `${GLITCH_REDUCED_MS}ms`,
          animationTimingFunction: 'ease-in-out',
          animationIterationCount: 1,
        }}
      >
        <style>{KEYFRAMES}</style>
      </div>
    );
  }
  return (
    <div
      key={`${playing.key}:glitch`}
      className="glitch glitch-face"
      data-testid="glitch"
      data-variant="glitch"
      aria-hidden="true"
      style={{
        ...base,
        zIndex: GLITCH_FACE_Z_INDEX,
        background:
          'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.92) 0 3px, rgba(120, 0, 8, 0.85) 3px 5px)',
      }}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        width="100%"
        height="100%"
        style={{ transform: 'skewX(-7deg) scaleY(1.06)' }}
      >
        <ellipse cx="50" cy="48" rx="26" ry="34" fill="#000" stroke="#d1121b" strokeWidth="2.5" />
        <path d="M36 40 L46 43 L36 46 Z" fill="#d1121b" />
        <path d="M64 40 L54 43 L64 46 Z" fill="#d1121b" />
        <path d="M38 64 Q50 72 62 62" fill="none" stroke="#d1121b" strokeWidth="2.5" />
        <rect x="14" y="30" width="72" height="4" fill="#d1121b" opacity="0.8" transform="translate(6 0)" />
        <rect x="14" y="58" width="72" height="3" fill="#000" transform="translate(-8 0)" />
      </svg>
    </div>
  );
}
