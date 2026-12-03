// The 3D Scare_Effects (design "Light scares and Pressure_State", R23.1, R23.2,
// R23.4, R23.5, R23.7). Plays SCARE_01, SCARE_02 and SCARE_04 once per EventId,
// each from its Engine_Event only (no random or elapsed-time trigger), through
// the guard in playback.ts. SCARE_03 is the UI's and SCARE_05 is
// rewind-and-debrief's: both are ignored here (R1.4).
//
// The component owns its own tube light, lightning light, curtain shadow and
// the darkening veil. It reads Reduce effects on every frame, so a change
// applies at once to an effect that is running (R23.10). It is not rendered in
// jsdom (no WebGL): the rules are in playback.ts, and the journeys prove the
// rendering.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight } from 'three';
import { getPhase, getPreferences, getRunIdentity, type EngineState } from '../../engine';
import { useEngineSelector, useWorld } from '../hooks';
import { ROOM_BOUNDS, ROOM_HEIGHT } from '../room/layout';
import type { WorldSound } from '../sound';
import {
  createScarePlayback,
  sampleTrack,
  scarePlan,
  scareTracks,
  type Track,
  type WorldScareId,
} from './playback';
// Where the scare meshes sit. layout.ts has no window yet (task 9.1 places it),
// so these derive from the Room bounds: the tube hangs at the ceiling centre and
// the window and curtain are on the -Z wall right of the Desk.
export const SCARE_ANCHORS = {
  tube: { x: 0, y: ROOM_HEIGHT - 0.06, z: 0, length: 1.2 },
  lightning: { x: 1.0, y: 1.7, z: ROOM_BOUNDS.minZ + 0.5 },
  shadow: { x: 1.0, y: 1.15, z: ROOM_BOUNDS.minZ + 0.15, width: 0.55, height: 1.7 },
} as const;
const TUBE_BASE_INTENSITY = 10;
const TUBE_EMISSIVE = 1.6;
const LIGHTNING_PEAK_INTENSITY = 60;
const SHADOW_MAX_OPACITY = 0.85;
/** How far in front of the Camera the darkening veil sits, in meters (past the near plane). */
const VEIL_DISTANCE = 0.3;
const noRaycast = (): void => undefined;
const selectReduceEffects = (state: EngineState): boolean => getPreferences(state).reduceEffects;
type ActiveTracks = Partial<Record<Track, { scare: WorldScareId; startMs: number }>>;
export type SceneScaresProps = {
  sound: WorldSound;
  /** Called once as each scare starts, for the observation-only `data-last-scare` marker (R27.7). */
  onScarePlayed?: ((scare: WorldScareId) => void) | undefined;
};
export function SceneScares({ sound, onScarePlayed }: SceneScaresProps) {
  const { store, channel } = useWorld();
  const clock = useThree((state) => state.clock);
  const reduceEffects = useEngineSelector(store, selectReduceEffects);
  const reduceRef = useRef(reduceEffects);
  const active = useRef<ActiveTracks>({});
  const tubeLight = useRef<PointLight>(null);
  const tubeMaterial = useRef<MeshStandardMaterial>(null);
  const lightningLight = useRef<PointLight>(null);
  const shadow = useRef<Mesh>(null);
  const shadowMaterial = useRef<MeshBasicMaterial>(null);
  const veil = useRef<Mesh>(null);
  const veilMaterial = useRef<MeshBasicMaterial>(null);
  useEffect(() => {
    reduceRef.current = reduceEffects;
  }, [reduceEffects]);
  useEffect(() => {
    const playback = createScarePlayback({
      currentRunId: () => getRunIdentity(store.getState()),
      scheduler: {
        set: (run, delayMs) => globalThis.setTimeout(run, delayMs),
        clear: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
      },
      sound,
      start: (scare) => {
        const startMs = clock.elapsedTime * 1000;
        for (const track of scareTracks(scare)) active.current[track] = { scare, startMs };
      },
      onScarePlayed,
    });
    const stopAll = (): void => {
      playback.cancel();
      active.current = {};
    };
    const stopEvents = store.subscribeEvents((event) => playback.handle(event, reduceRef.current));
    // R1.9: leaving ACT1/ACT2 (the Reconstruct press) stops every effect and sound this module started.
    const stopPhase = store.subscribe(() => {
      const phase = getPhase(store.getState());
      if (phase !== 'ACT1' && phase !== 'ACT2') stopAll();
    });
    const stopReset = channel.onRunReset(stopAll);
    return () => {
      stopEvents();
      stopPhase();
      stopReset();
      stopAll();
    };
  }, [store, channel, clock, sound, onScarePlayed]);
  useFrame((state) => {
    const nowMs = state.clock.elapsedTime * 1000;
    const reduce = reduceRef.current;
    const valueOf = (track: Track, rest: number): number => {
      const running = active.current[track];
      if (running === undefined) return rest;
      const keys = scarePlan(running.scare, reduce)?.tracks[track];
      return keys === undefined ? rest : sampleTrack(keys, nowMs - running.startMs);
    };
    const tube = valueOf('tube', 1);
    if (tubeLight.current !== null) tubeLight.current.intensity = TUBE_BASE_INTENSITY * tube;
    if (tubeMaterial.current !== null) tubeMaterial.current.emissiveIntensity = TUBE_EMISSIVE * tube;
    if (lightningLight.current !== null) {
      lightningLight.current.intensity = LIGHTNING_PEAK_INTENSITY * valueOf('lightning', 0);
    }
    const shadowOpacity = valueOf('shadow', 0) * SHADOW_MAX_OPACITY;
    if (shadowMaterial.current !== null) shadowMaterial.current.opacity = shadowOpacity;
    if (shadow.current !== null) shadow.current.visible = shadowOpacity > 0.001;
    const darken = valueOf('darken', 0);
    if (veilMaterial.current !== null) veilMaterial.current.opacity = darken;
    if (veil.current !== null) {
      veil.current.visible = darken > 0.001;
      veil.current.position.copy(state.camera.position);
      veil.current.quaternion.copy(state.camera.quaternion);
      veil.current.translateZ(-VEIL_DISTANCE);
    }
  });
  const { tube, lightning, shadow: shadowAnchor } = SCARE_ANCHORS;
  return (
    <group name="scares">
      <group name="scare-tube" position={[tube.x, tube.y, tube.z]}>
        <mesh raycast={noRaycast}>
          <boxGeometry args={[tube.length, 0.05, 0.12]} />
          <meshStandardMaterial
            ref={tubeMaterial}
            color="#dbe8ff"
            emissive="#dbe8ff"
            emissiveIntensity={TUBE_EMISSIVE}
          />
        </mesh>
        <pointLight
          ref={tubeLight}
          position={[0, -0.15, 0]}
          color="#cfe0ff"
          intensity={TUBE_BASE_INTENSITY}
          distance={8}
          decay={2}
        />
      </group>
      <pointLight
        ref={lightningLight}
        name="scare-lightning"
        position={[lightning.x, lightning.y, lightning.z]}
        color="#d6e4ff"
        intensity={0}
        distance={10}
        decay={2}
      />
      <mesh
        ref={shadow}
        name="scare-curtain-shadow"
        position={[shadowAnchor.x, shadowAnchor.y, shadowAnchor.z]}
        visible={false}
        raycast={noRaycast}
      >
        <planeGeometry args={[shadowAnchor.width, shadowAnchor.height]} />
        <meshBasicMaterial ref={shadowMaterial} color="#000000" transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={veil} name="scare-darkening" visible={false} renderOrder={999} raycast={noRaycast}>
        <planeGeometry args={[2, 2]} />
        <meshBasicMaterial
          ref={veilMaterial}
          color="#000000"
          transparent
          opacity={0}
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
