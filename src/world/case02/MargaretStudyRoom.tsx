// Shared static 3D Craftsman Study-Parlor shell for Case #02: The Other End
// (`case-02-environment-art/3.1`, R1.6, R2.1-R2.6, R5.1, R5.8, R6.1-R6.5, DD-1, DD-16).
// Mounted once as `<Scene room={<MargaretStudyRoom />} ... />` so one WebGL `<Canvas>`
// persists across ACT1-ACT4 without ever remounting or sharing Case #01's `<Room />`.
// Every mesh disables raycasting (`raycast={noRaycast}`).

import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useContext, useState, useSyncExternalStore } from 'react';
import { getPreferences } from '../../engine';
import { WorldContext } from '../hooks';
import { BayWindowAlcove, CraftsmanRoomArt } from './art';
import { case02ScareElapsed } from './Case02Scares';
import { CASE02_SHELL_BLOCKS } from './case02StudyBlocks';

const noRaycast = (): void => undefined;

const noopSubscribe = (): (() => void) => () => undefined;

let shellBlackoutActive = false;
const blackoutListeners = new Set<() => void>();

/**
 * Toggles hard blackout masking on `<MargaretStudyRoom />`'s unlit decals and exterior
 * bay-window elements during `C2_SCARE_06` `rewind.cut` (`C2-S13`, R7.6) without unmounting
 * the persistent room shell (`0` `<Canvas>` remounts).
 */
export function setCase02ShellBlackout(active: boolean): void {
  if (shellBlackoutActive === active) return;
  shellBlackoutActive = active;
  for (const fn of [...blackoutListeners]) {
    if (blackoutListeners.has(fn)) fn();
  }
}

export function getCase02ShellBlackout(): boolean {
  return shellBlackoutActive;
}

function subscribeCase02ShellBlackout(listener: () => void): () => void {
  blackoutListeners.add(listener);
  return () => {
    blackoutListeners.delete(listener);
  };
}

/**
 * Outer backing slabs and placeholder blocks superseded in-place by `<CraftsmanRoomArt />`,
 * `<BayWindowAlcove />`, and `<HearthMantelArt />` so WebGL avoids double-rasterizing walls,
 * covering the Kashan rug, or emitting un-dimmed placeholder glow during `C2-S13` blackout.
 */
const SUPERSEDED_SHELL_BLOCK_IDS = new Set([
  'shell-floor-oak',
  'shell-ceiling-plaster',
  'shell-wall-west',
  'shell-wall-east',
  'study-bay-mullion-west',
  'study-bay-mullion-east',
  'study-bay-pane-west',
  'study-bay-pane-center',
  'study-bay-pane-east',
  'trim-wainscot-west',
  'trim-wainscot-east-north',
  'trim-wainscot-east-south',
  'trim-wainscot-north-west',
  'trim-wainscot-north-east',
  'ceiling-beam-ns-west',
  'ceiling-beam-ns-east',
  'ceiling-beam-ew-north',
  'ceiling-beam-ew-center',
  'ceiling-beam-ew-south',
  'hearth-embers-bed',
  'hearth-mantel-shelf',
  'hearth-corbel-north',
  'hearth-corbel-south',
  'rug-study-border',
  'rug-study-field',
  'rug-parlor-border',
  'rug-parlor-field',
]);

const STRUCTURAL_SHELL_BLOCKS = CASE02_SHELL_BLOCKS.filter(
  (block) => !SUPERSEDED_SHELL_BLOCK_IDS.has(block.id),
);

function LiveBayWindowWrapper({
  pauseOpen,
  reduceEffects,
  blackout,
}: {
  readonly pauseOpen: boolean;
  readonly reduceEffects: boolean;
  readonly blackout: boolean;
}) {
  const [scare04ElapsedMs, setScare04ElapsedMs] = useState<number | null>(null);

  useFrame(() => {
    const next = case02ScareElapsed.scare04ElapsedMs;
    if (next !== scare04ElapsedMs) {
      setScare04ElapsedMs(next);
    }
  });

  return (
    <group name="margaret-study-bay-alcove-slot" visible={!blackout}>
      <BayWindowAlcove
        pauseOpen={pauseOpen}
        reduceEffects={reduceEffects}
        scare04ElapsedMs={scare04ElapsedMs}
        blackout={blackout}
      />
    </group>
  );
}

export type MargaretStudyRoomProps = {
  readonly reduceEffectsOverride?: boolean;
};

export function MargaretStudyRoom({ reduceEffectsOverride }: MargaretStudyRoomProps = {}) {
  const world = useContext(WorldContext);

  const reduceEffects = useSyncExternalStore(
    world ? world.store.subscribe : noopSubscribe,
    () =>
      reduceEffectsOverride ??
      (world ? getPreferences(world.store.getState()).reduceEffects : false),
  );

  const pauseOpen = useSyncExternalStore(
    world ? world.channel.presentationContract.subscribe : noopSubscribe,
    () => (world ? world.channel.presentationContract.getPauseOpen() : false),
  );

  const blackout = useSyncExternalStore(subscribeCase02ShellBlackout, getCase02ShellBlackout);

  return (
    <group name="margaret-study-room">
      <CraftsmanRoomArt blackout={blackout} />
      <LiveBayWindowWrapper
        pauseOpen={pauseOpen}
        reduceEffects={reduceEffects}
        blackout={blackout}
      />
      {STRUCTURAL_SHELL_BLOCKS.map((block) => (
        <mesh
          key={block.id}
          name={block.id}
          position={[...block.position]}
          rotation={block.rotation === undefined ? undefined : [...block.rotation]}
          raycast={noRaycast}
        >
          <boxGeometry args={[...block.size]} />
          <meshLambertMaterial
            color={block.color}
            emissive={block.emissive ?? '#000000'}
            emissiveIntensity={block.emissiveIntensity ?? 0}
            transparent={block.opacity !== undefined}
            opacity={block.opacity ?? 1}
          />
        </mesh>
      ))}
    </group>
  );
}
