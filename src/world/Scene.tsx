// The one <Canvas> (design "src/world"). It mounts the shared Room outside the
// scene slot (never remounted, ACT1-ACT4) and renders the slot child App.tsx
// picks by Phase. The store and channel reach World components through
// WorldContext, mounted inside the Canvas: a React context from outside does
// not cross the renderer.
import { Canvas } from '@react-three/fiber';
import { useMemo, type ReactNode } from 'react';
import type { EngineStore } from '../engine';
import type { InteractionChannel } from '../interaction/channel';
import { WorldContext, type CameraPoseReport, type WorldContextValue } from './hooks';
import { PointerLockGate } from './PointerLockGate';
import { ASPECT_16_9, EYE_HEIGHT, FOV_VERTICAL_DEG, SPAWN_POINT } from './room/layout';

export type { CameraPoseReport };

export type SceneProps = {
  store: EngineStore;
  channel: InteractionChannel;
  /** The shared Room geometry, rendered outside the slot. */
  room: ReactNode;
  /** The Phase-specific content: PresentProps, PlayerRig, Targeting, InteractionMarkers in ACT1/ACT2. */
  slot: ReactNode;
  /** Receives the Canvas DOM node (the Lock_Target) and `null` on unmount. */
  onLockTarget: (element: HTMLElement | null) => void;
  /** Called by PlayerRig at most every 100 ms. */
  onPose?: (pose: CameraPoseReport) => void;
};

export function Scene({ store, channel, room, slot, onLockTarget, onPose }: SceneProps) {
  const world = useMemo<WorldContextValue>(() => ({ store, channel, onPose }), [store, channel, onPose]);
  return (
    <Canvas
      camera={{
        fov: FOV_VERTICAL_DEG,
        near: 0.05,
        far: 60,
        aspect: ASPECT_16_9,
        position: [SPAWN_POINT.x, EYE_HEIGHT, SPAWN_POINT.z],
      }}
      dpr={[1, 2]}
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#05070b']} />
      <WorldContext.Provider value={world}>
        <PointerLockGate onLockTarget={onLockTarget} />
        {room}
        {slot}
      </WorldContext.Provider>
    </Canvas>
  );
}
