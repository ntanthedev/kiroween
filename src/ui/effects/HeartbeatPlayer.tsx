// The one heartbeat player for every Phase (R23.11, DD-14, DD-20). It renders
// nothing and drives the `HeartbeatAudio` port that src/app builds, from the
// same Pressure_State and `pauseOpen` the red border reads. The sound does not
// depend on Reduce effects (R23.5).
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getRunIdentity, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { useSelector } from '../hooks';
import { pressurePlayback } from './pressurePlayback';

export interface HeartbeatAudio {
  /** Loops from the first beat. */
  start(periodMs: number): void;
  /** Holds at the playback position. */
  pause(): void;
  /** Continues from the held position. */
  resume(): void;
  stop(): void;
}

type PlayerStatus = 'idle' | 'running' | 'paused';

export function HeartbeatPlayer({
  store,
  channel,
  audio,
}: {
  store: EngineStore;
  channel: InteractionChannel;
  audio: HeartbeatAudio;
}) {
  const contract = channel.presentationContract;
  const snapshot = useSyncExternalStore(contract.subscribe, contract.getSnapshot);
  const runId = useSelector(store, getRunIdentity);
  const pressure = contract.getPressure(runId);
  const playback = pressurePlayback(pressure, snapshot.pauseOpen);
  const periodMs = pressure.on ? pressure.periodMs : null;
  const player = useRef<{ status: PlayerStatus; periodMs: number | null }>({ status: 'idle', periodMs: null });

  useEffect(() => {
    const current = player.current;
    if (playback === 'off') {
      if (current.status !== 'idle') audio.stop();
      current.status = 'idle';
      current.periodMs = null;
      return;
    }
    // A new rhythm while on restarts the loop at that rhythm.
    if (current.status !== 'idle' && current.periodMs !== periodMs) {
      audio.stop();
      current.status = 'idle';
    }
    if (playback === 'running') {
      if (current.status === 'idle') {
        audio.start(periodMs ?? 0);
        current.periodMs = periodMs;
      } else if (current.status === 'paused') {
        audio.resume();
      }
      current.status = 'running';
    } else if (current.status === 'running') {
      // Held: pause where it is. A player that never started stays silent until the hold ends.
      audio.pause();
      current.status = 'paused';
    }
  }, [audio, playback, periodMs]);

  useEffect(
    () => () => {
      if (player.current.status !== 'idle') audio.stop();
      player.current = { status: 'idle', periodMs: null };
    },
    [audio],
  );

  return null;
}
