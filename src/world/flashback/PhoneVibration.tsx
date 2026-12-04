// Vibrates the desk phone prop on text-message arrival steps in Beats 2 and 4
// (design "src/world/flashback", `PhoneVibration.tsx`, R7.2, R9.3, R18.4).
// Advances strictly by `presentationClock` (freezes on pause) and snaps to
// zero whenever Reduce effects is on or outside a message arrival window.
// Not rendered in jsdom (no WebGL); the rules live in phoneVibrationMath.ts.
import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import type { Group } from 'three';
import { getPreferences } from '../../engine';
import type { PresentationClock } from '../../presentation/controller';
import { useWorld } from '../hooks';
import { phoneOffsetAt } from './phoneVibrationMath';

export type PhoneVibrationProps = {
  presentationClock?: PresentationClock;
  children: ReactNode;
};

export function PhoneVibration({ presentationClock, children }: PhoneVibrationProps) {
  const { store } = useWorld();
  const group = useRef<Group>(null);

  useFrame(() => {
    const node = group.current;
    if (node === null) return;
    if (presentationClock === undefined) {
      node.position.set(0, 0, 0);
      return;
    }
    const current = presentationClock.current();
    const reduce = getPreferences(store.getState()).reduceEffects;
    const offset = phoneOffsetAt(presentationClock.elapsedMs(), current?.kind ?? null, reduce);
    node.position.set(offset.x, offset.y, offset.z);
  });

  return (
    <group ref={group} name="fb-phone-vibration">
      {children}
    </group>
  );
}
