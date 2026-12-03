// The Lock_Target and its click (R9.3, R9.9). The Canvas DOM node is handed to
// the src/app Pointer Lock port; a click on it asks the channel for the lock
// only in Room_Mode with the lock unlocked. The one native listener pair lives
// in src/app (DD-12); no Drei PointerLockControls is used.
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { readInputMode, useWorld } from './hooks';

export function PointerLockGate({ onLockTarget }: { onLockTarget: (element: HTMLElement | null) => void }) {
  const world = useWorld();
  const element = useThree((state) => state.gl.domElement);

  useEffect(() => {
    onLockTarget(element);
    return () => onLockTarget(null);
  }, [element, onLockTarget]);

  useEffect(() => {
    const onClick = () => {
      if (readInputMode(world) === 'room' && world.channel.pointerLock.get() === 'unlocked') {
        world.channel.pointerLock.request();
      }
    };
    element.addEventListener('click', onClick);
    return () => element.removeEventListener('click', onClick);
  }, [element, world]);

  return null;
}
