// The native listeners of the Composition_Root, each attached in an effect with a
// cleanup that removes it, so StrictMode's second mount leaves exactly one of each:
// - the one `pointerlockchange` / `pointerlockerror` pair (DD-12), which feeds the
//   channel with whether the lock now belongs to the Lock_Target;
// - the one first-gesture listener that opens the audio gate, so no sound starts
//   before the Player's first click or key press of the Session (R4.6).
import { useEffect } from 'react';
import type { InteractionChannel } from '../interaction/channel';
import type { AppPointerLockPort } from './pointerLockPort';
import type { AudioGate } from './sound';

export function DomPorts({
  channel,
  port,
  audio,
}: {
  channel: InteractionChannel;
  port: AppPointerLockPort;
  audio?: AudioGate;
}) {
  useEffect(() => {
    const onChange = () => channel.pointerLock.onLockChange(port.isLockTarget(document.pointerLockElement));
    const onError = () => channel.pointerLock.onLockError();
    document.addEventListener('pointerlockchange', onChange);
    document.addEventListener('pointerlockerror', onError);
    return () => {
      document.removeEventListener('pointerlockchange', onChange);
      document.removeEventListener('pointerlockerror', onError);
    };
  }, [channel, port]);
  useEffect(() => {
    if (audio === undefined || audio.unlocked) return undefined;
    const stop = () => {
      window.removeEventListener('pointerdown', onGesture, true);
      window.removeEventListener('keydown', onGesture, true);
    };
    const onGesture = () => {
      audio.unlock();
      stop();
    };
    window.addEventListener('pointerdown', onGesture, true);
    window.addEventListener('keydown', onGesture, true);
    return stop;
  }, [audio]);
  return null;
}
