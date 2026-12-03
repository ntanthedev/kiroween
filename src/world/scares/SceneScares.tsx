// The 3D Scare_Effects (design "Light scares and Pressure_State", R23.1, R23.2,
// R23.4, R23.5, R23.7). Plays SCARE_01, SCARE_02 and SCARE_04 once per EventId,
// each from its Engine_Event only (no random or elapsed-time trigger), through
// the guard in playback.ts. SCARE_03 is the UI's and SCARE_05 is
// rewind-and-debrief's: both are ignored here (R1.4).
//
// The component owns its lightning light, curtain shadow and the darkening veil.
// The ceiling tube is the Present dressing's one tube: SCARE_01 publishes its
// level through tubeScare.ts and PresentProps shows it.
// It reads Reduce effects on every frame, so a change applies at once to an
// effect that is running (R23.10). It is not rendered in jsdom (no WebGL): the
// rules are in playback.ts, and the journeys prove the rendering.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { Mesh, MeshBasicMaterial, PointLight } from 'three';
import { getPhase, getPreferences, getRunIdentity, type EngineState } from '../../engine';
import { useEngineSelector, useWorld } from '../hooks';
import type { WorldSound } from '../sound';
import {
  createScarePlayback,
  sampleTrack,
  scarePlan,
  scareTracks,
  TUBE_DIM,
  type Track,
  type WorldScareId,
} from './playback';
import { SCARE_ANCHORS } from './scareAnchors';
import { scareHoldMs, scareTubeLevel, tubeScareSignal } from './tubeScare';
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
        const nowMs = clock.elapsedTime * 1000;
        for (const track of scareTracks(scare)) {
          // The tube track waits out a nearby ambient dip so the combined flashes stay within R23.6.
          const startMs = track === 'tube' ? nowMs + scareHoldMs(tubeScareSignal.ambientS) : nowMs;
          active.current[track] = { scare, startMs };
        }
      },
      onScarePlayed,
    });
    // A new Run starts with the tube at its ambient level; the same Run keeps a dimmed tube across a re-run of this effect.
    const runId = getRunIdentity(store.getState());
    if (tubeScareSignal.runId !== runId) {
      tubeScareSignal.level = null;
      tubeScareSignal.runId = runId;
    }
    // keepDim: leaving ACT1/ACT2 stops the effects but SCARE_01's dim lasts for the rest of the Run (R23.1).
    const stopAll = (keepDim: boolean): void => {
      playback.cancel();
      if (keepDim) {
        if (active.current.tube !== undefined) tubeScareSignal.level = TUBE_DIM;
      } else {
        tubeScareSignal.level = null;
      }
      active.current = {};
    };
    const stopEvents = store.subscribeEvents((event) => playback.handle(event, reduceRef.current));
    // R1.9: leaving ACT1/ACT2 (the Reconstruct press) stops every effect and sound this module started.
    const stopPhase = store.subscribe(() => {
      const phase = getPhase(store.getState());
      if (phase !== 'ACT1' && phase !== 'ACT2') stopAll(true);
    });
    const stopReset = channel.onRunReset(() => stopAll(false));
    return () => {
      stopEvents();
      stopPhase();
      stopReset();
      stopAll(true);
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
    const tubeRun = active.current.tube;
    if (tubeRun !== undefined) {
      const keys = scarePlan(tubeRun.scare, reduce)?.tracks.tube;
      if (keys !== undefined) tubeScareSignal.level = scareTubeLevel(keys, tubeRun.startMs, nowMs);
    }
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
  const { lightning, shadow: shadowAnchor } = SCARE_ANCHORS;
  return (
    <group name="scares">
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
