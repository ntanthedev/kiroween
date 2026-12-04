// Case #02 ACT3/ACT4 3D scene for Margaret POV (19:12-19:14) & The Notebook
// debrief. Seats the camera at Seat_View (reusing seatFraming / DESK_ANCHOR math),
// hides foreground $48,500 receipts (visible={false}), and smoothly eases the
// monitor/ambient alert glow to calm cool-blue when attentionActive turns false
// or in ACT4, while respecting pauseOpen and reduceEffects.
import '@react-three/fiber';
import { useFrame, useThree } from '@react-three/fiber';
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import {
  Object3D,
  type AmbientLight,
  type Fog,
  type InstancedMesh,
  type MeshLambertMaterial,
  type PointLight,
} from 'three';
import {
  getCase02Act3View,
  getCase02LifecyclePhase,
  getCase02Preferences,
  type Case02Act3Step,
  type Case02LifecyclePhase,
  type Case02PovChoice,
  type Case02State,
  type Case02Store,
} from '../../engine/case02';
import type { InteractionChannel } from '../../interaction/channel';
import { poseOfCamera, threeAngles } from '../flashback/cameraRigMath';
import { WorldContext } from '../hooks';
import type { CameraPose } from '../room/layout';
import type { Block } from '../room/roomBlocks';
import {
  CASE02_FLASHBACK_BLOCKS,
  CASE02_LIGHT_POSITIONS,
  CASE02_RAIN,
  CASE02_RECEIPTS_BLOCKS,
  case02CameraPoseAt,
  case02FlashbackLighting,
  case02RainSeed,
  case02SeatFramingFor,
  isCase02AttentionAlertActive,
  stepAttentionEase,
  stepCase02CameraEase,
  type Case02CameraEaseState,
} from './case02Blocks';

const noRaycast = (): void => undefined;

function useCase02Selector<T>(
  case02Store: Case02Store,
  selector: (state: Case02State) => T,
): T {
  const cache = useRef<{
    state: Case02State;
    selector: (state: Case02State) => T;
    value: T;
  } | null>(null);
  const getSnapshot = (): T => {
    const state = case02Store.getState();
    const hit = cache.current;
    if (hit !== null && hit.state === state && hit.selector === selector) return hit.value;
    const value = selector(state);
    cache.current = { state, selector, value };
    return value;
  };
  return useSyncExternalStore(case02Store.subscribe, getSnapshot);
}

const selectPhase = (state: Case02State): Case02LifecyclePhase => getCase02LifecyclePhase(state);
const selectAct3Step = (state: Case02State): Case02Act3Step | null =>
  getCase02Act3View(state)?.step ?? null;
const selectAttentionActive = (state: Case02State): boolean =>
  getCase02Act3View(state)?.attentionActive ?? false;
const selectChosenPov = (state: Case02State): Case02PovChoice | null =>
  getCase02Act3View(state)?.chosenPov ?? null;
const selectReduceEffects = (state: Case02State): boolean =>
  getCase02Preferences(state).reduceEffects;

type MaterialRef = (id: string, material: MeshLambertMaterial | null) => void;

function Case02Blocks({
  blocks,
  onMaterial,
}: {
  blocks: readonly Block[];
  onMaterial?: MaterialRef;
}) {
  return (
    <>
      {blocks.map((block) => (
        <mesh
          key={block.id}
          name={block.id}
          position={[...block.position]}
          rotation={block.rotation === undefined ? undefined : [...block.rotation]}
          raycast={noRaycast}
        >
          <boxGeometry args={[...block.size]} />
          <meshLambertMaterial
            ref={onMaterial === undefined ? undefined : (mat) => onMaterial(block.id, mat)}
            color={block.color}
            emissive={block.emissive ?? '#000000'}
            emissiveIntensity={block.emissiveIntensity ?? 0}
          />
        </mesh>
      ))}
    </>
  );
}

export type Case02FlashbackSceneProps = {
  case02Store: Case02Store;
  channel?: InteractionChannel;
};

export function Case02FlashbackScene({ case02Store, channel }: Case02FlashbackSceneProps) {
  const world = useContext(WorldContext);
  const activeChannel = channel ?? world?.channel ?? null;
  const camera = useThree((state) => state.camera);

  const phase = useCase02Selector(case02Store, selectPhase);
  const act3Step = useCase02Selector(case02Store, selectAct3Step);
  const attentionActive = useCase02Selector(case02Store, selectAttentionActive);
  const chosenPov = useCase02Selector(case02Store, selectChosenPov);
  const reduceEffects = useCase02Selector(case02Store, selectReduceEffects);

  const initialAlert = isCase02AttentionAlertActive(phase, attentionActive);
  const runtime = useRef({
    elapsedS: 0,
    alertMix: initialAlert ? 1 : 0,
  });
  const cameraEaseRef = useRef<Case02CameraEaseState | null>(null);
  const lastPoseRef = useRef<CameraPose | null>(null);

  const materials = useRef(new Map<string, MeshLambertMaterial>());
  const fogRef = useRef<Fog>(null);
  const ambientRef = useRef<AmbientLight>(null);
  const studyLampRef = useRef<PointLight>(null);
  const roomFillRef = useRef<PointLight>(null);
  const monitorLightRef = useRef<PointLight>(null);
  const windowLightRef = useRef<PointLight>(null);
  const rainRef = useRef<InstancedMesh>(null);

  const rainDummy = useMemo(() => new Object3D(), []);
  const rainSeeds = useMemo(
    () => Array.from({ length: CASE02_RAIN.streaks }, (_, idx) => case02RainSeed(idx)),
    [],
  );

  const onMaterial = useCallback<MaterialRef>((id, material) => {
    if (material === null) materials.current.delete(id);
    else materials.current.set(id, material);
  }, []);

  const placeRain = useCallback(
    (elapsedS: number) => {
      const mesh = rainRef.current;
      if (mesh === null) return;
      const height = CASE02_RAIN.area.maxY - CASE02_RAIN.area.minY;
      rainSeeds.forEach((seed, index) => {
        const travelled = (elapsedS * CASE02_RAIN.fallSpeed) / height + seed.phase;
        const fall = (travelled - Math.floor(travelled)) * height;
        rainDummy.position.set(seed.x, CASE02_RAIN.area.maxY - fall, seed.z);
        rainDummy.updateMatrix();
        mesh.setMatrixAt(index, rainDummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    [rainDummy, rainSeeds],
  );

  useEffect(() => {
    camera.rotation.order = 'YXZ';
    if (phase === 'ACT3' || phase === 'ACT4') {
      activeChannel?.transitionPlaying.set(false);
    }
  }, [activeChannel, camera, phase]);

  useEffect(() => {
    placeRain(0);
  }, [placeRain]);

  useFrame((_, delta) => {
    const snapshot = case02Store.getState();
    const currentPhase = getCase02LifecyclePhase(snapshot);
    if (currentPhase !== 'ACT3' && currentPhase !== 'ACT4') {
      cameraEaseRef.current = null;
      lastPoseRef.current = null;
      return;
    }

    const paused = activeChannel?.presentationContract.getPauseOpen() ?? false;
    if (activeChannel !== null && activeChannel.transitionPlaying.get()) {
      activeChannel.transitionPlaying.set(false);
    }

    const act3 = getCase02Act3View(snapshot);
    const currentStep = act3?.step ?? null;
    const currentAttention = act3?.attentionActive ?? false;
    const currentChoice = act3?.chosenPov ?? null;
    const currentReduce = getCase02Preferences(snapshot).reduceEffects;

    const deltaS = paused ? 0 : Math.min(Math.max(delta, 0), 0.1);
    const state = runtime.current;
    state.elapsedS += deltaS;
    const targetAlert = isCase02AttentionAlertActive(currentPhase, currentAttention);
    state.alertMix = stepAttentionEase(
      state.alertMix,
      targetAlert,
      deltaS,
      currentReduce,
      paused,
    );

    const lights = case02FlashbackLighting(state.alertMix, state.elapsedS, currentReduce);
    if (fogRef.current !== null) fogRef.current.color.set(lights.fogColor);
    if (ambientRef.current !== null) {
      ambientRef.current.color.set(lights.ambientColor);
      ambientRef.current.intensity = lights.ambientIntensity;
    }
    if (studyLampRef.current !== null) {
      studyLampRef.current.color.set(lights.studyLampColor);
      studyLampRef.current.intensity = lights.studyLampIntensity;
    }
    if (roomFillRef.current !== null) {
      roomFillRef.current.color.set(lights.roomFillColor);
      roomFillRef.current.intensity = lights.roomFillIntensity;
    }
    if (monitorLightRef.current !== null) {
      monitorLightRef.current.color.set(lights.monitorLightColor);
      monitorLightRef.current.intensity = lights.monitorLightIntensity;
    }
    if (windowLightRef.current !== null) {
      windowLightRef.current.color.set(lights.windowLightColor);
      windowLightRef.current.intensity = lights.windowLightIntensity;
    }

    const screenMat = materials.current.get('c2-fb-monitor-screen');
    if (screenMat !== undefined) {
      screenMat.color.set(lights.monitorScreenColor);
      screenMat.emissive.set(lights.monitorEmissiveColor);
      screenMat.emissiveIntensity = lights.monitorEmissiveIntensity;
    }
    const popupMat = materials.current.get('c2-fb-monitor-popup');
    if (popupMat !== undefined) {
      popupMat.color.set(lights.popupEmissiveColor);
      popupMat.emissive.set(lights.popupEmissiveColor);
      popupMat.emissiveIntensity = lights.popupEmissiveIntensity;
    }
    const alertBarMat = materials.current.get('c2-fb-monitor-alert-bar');
    if (alertBarMat !== undefined) {
      alertBarMat.emissive.set(lights.popupEmissiveColor);
      alertBarMat.emissiveIntensity = lights.popupEmissiveIntensity * 0.85;
    }

    placeRain(state.elapsedS);

    const targetFraming = case02SeatFramingFor(currentPhase, currentStep, currentChoice);
    const heldPose = lastPoseRef.current ?? poseOfCamera(camera.position, camera.rotation);
    const nextEase = stepCase02CameraEase(
      cameraEaseRef.current,
      targetFraming,
      heldPose,
      deltaS * 1000,
    );
    cameraEaseRef.current = nextEase;
    const pose = case02CameraPoseAt(nextEase);
    const angles = threeAngles(pose);
    camera.position.set(pose.x, pose.y, pose.z);
    camera.rotation.set(angles.x, angles.y, 0);
    lastPoseRef.current = pose;
  });

  const initialLights = case02FlashbackLighting(initialAlert ? 1 : 0, 0, reduceEffects);
  const activeFraming = case02SeatFramingFor(phase, act3Step, chosenPov);

  return (
    <>
      <fog ref={fogRef} attach="fog" args={[initialLights.fogColor, 2.8, 9.0]} />
      <group
        name="case02-flashback-scene"
        userData={{ framing: activeFraming, attentionActive: initialAlert }}
      >
        <ambientLight
          ref={ambientRef}
          color={initialLights.ambientColor}
          intensity={initialLights.ambientIntensity}
        />
        <pointLight
          ref={studyLampRef}
          name="case02-fb-study-lamp-light"
          position={[...CASE02_LIGHT_POSITIONS.studyLamp]}
          color={initialLights.studyLampColor}
          intensity={initialLights.studyLampIntensity}
          distance={3.8}
          decay={2}
        />
        <pointLight
          ref={roomFillRef}
          name="case02-fb-room-fill-light"
          position={[...CASE02_LIGHT_POSITIONS.overhead]}
          color={initialLights.roomFillColor}
          intensity={initialLights.roomFillIntensity}
          distance={7.5}
          decay={2}
        />
        <pointLight
          ref={monitorLightRef}
          name="case02-fb-monitor-glow-light"
          position={[...CASE02_LIGHT_POSITIONS.monitorGlow]}
          color={initialLights.monitorLightColor}
          intensity={initialLights.monitorLightIntensity}
          distance={1.8}
          decay={2}
        />
        <pointLight
          ref={windowLightRef}
          name="case02-fb-window-rain-light"
          position={[...CASE02_LIGHT_POSITIONS.windowRain]}
          color={initialLights.windowLightColor}
          intensity={initialLights.windowLightIntensity}
          distance={5.5}
          decay={2}
        />

        <Case02Blocks blocks={CASE02_FLASHBACK_BLOCKS} onMaterial={onMaterial} />
        {/* Foreground $48,500 receipts are absent during 19:12-19:14 POV & Debrief */}
        <group name="case02-receipts" visible={false}>
          <Case02Blocks blocks={CASE02_RECEIPTS_BLOCKS} />
        </group>

        <instancedMesh
          ref={rainRef}
          name="case02-fb-window-rain"
          args={[undefined, undefined, CASE02_RAIN.streaks]}
          frustumCulled={false}
          raycast={noRaycast}
        >
          <boxGeometry
            args={[CASE02_RAIN.streakWidth, CASE02_RAIN.streakLength, CASE02_RAIN.streakWidth]}
          />
          <meshBasicMaterial
            color={CASE02_RAIN.color}
            transparent
            opacity={CASE02_RAIN.opacity}
            depthWrite={false}
          />
        </instancedMesh>
      </group>
    </>
  );
}
