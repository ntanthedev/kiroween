// The one `pointerlockchange` / `pointerlockerror` listener pair (DD-12). It is
// attached in an effect with a cleanup that removes it, so StrictMode's second
// mount leaves exactly one pair. It feeds the channel with whether the lock now
// belongs to the Lock_Target.
import { useEffect } from 'react';
import type { InteractionChannel } from '../interaction/channel';
import type { AppPointerLockPort } from './pointerLockPort';

export function DomPorts({ channel, port }: { channel: InteractionChannel; port: AppPointerLockPort }) {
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
  return null;
}
