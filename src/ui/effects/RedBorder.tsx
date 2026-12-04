// The one red-border renderer for every Phase (R23.4, R23.11, R23.12, DD-14,
// DD-20). It reads only the Pressure_State, `pauseOpen`, the Run_Identity and
// the Reduce effects preference. While the pause is open the pulse animation is
// paused, so the border keeps its phase and continues on the same beat as the
// heartbeat. With Reduce effects on the border is steady while pressure is on.
// The pulsing layer stays mounted with the same animation while pressure is on;
// Reduce effects only hides it (visibility) and shows a separate steady layer,
// so toggling the preference never restarts the pulse out of step with the heartbeat.
import { useSyncExternalStore } from 'react';
import { getPreferences, getRunIdentity, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { useSelector } from '../hooks';
import { pressurePlayback } from './pressurePlayback';

/** R23.6: no more than three flashes in one second, so a pulse is at least a third of a second long. */
export const MIN_PULSE_PERIOD_MS = 340;
export const RED_BORDER_PULSE_ANIMATION = 'ir-red-border-pulse';

const KEYFRAMES = `@keyframes ${RED_BORDER_PULSE_ANIMATION} { 0%, 100% { opacity: 0.35; } 50% { opacity: 0.95; } }`;

export function RedBorder({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const contract = channel.presentationContract;
  const snapshot = useSyncExternalStore(contract.subscribe, contract.getSnapshot);
  const runId = useSelector(store, getRunIdentity);
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
  const pressure = contract.getPressure(runId);
  const playback = pressurePlayback(pressure, snapshot.pauseOpen);
  if (!pressure.on) return null;
  const periodMs = Math.max(pressure.periodMs, MIN_PULSE_PERIOD_MS);
  const shadow = 'inset 0 0 28px 6px rgba(176, 26, 30, 0.92), inset 0 0 110px 34px rgba(130, 14, 20, 0.78)';
  const layer = { position: 'absolute', inset: 0, pointerEvents: 'none', boxShadow: shadow } as const;
  return (
    <div
      // A new rhythm restarts the pulse (a period changes only across an off in play).
      key={periodMs}
      className="red-border"
      data-testid="red-border"
      data-playback={playback}
      data-steady={reduceEffects ? 'true' : 'false'}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <div
        className="red-border-pulse"
        data-testid="red-border-pulse"
        style={{
          ...layer,
          visibility: reduceEffects ? 'hidden' : 'visible',
          animationName: RED_BORDER_PULSE_ANIMATION,
          animationDuration: `${periodMs}ms`,
          animationTimingFunction: 'ease-in-out',
          animationIterationCount: 'infinite',
          animationPlayState: playback === 'held' ? 'paused' : 'running',
        }}
      />
      {reduceEffects ? (
        <div className="red-border-steady" data-testid="red-border-steady" style={{ ...layer, opacity: 0.7 }} />
      ) : null}
      <style>{KEYFRAMES}</style>
    </div>
  );
}
