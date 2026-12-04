// Case #02 Present-Night (20:45) 3D Study scene & constant 5-room-light rig
// (`case-02-environment-art/3.1` & `case-02-investigation-study/2.1`, R1.6, R2.3, R3.1, R5.8, R8.5, DD-5, DD-16).
// Permanently mounts 1 AmbientLight + 4 PointLights (`castShadow={false}` on all 5;
// InvestigatorPenlightRig owns the 1 shadowless SpotLight), modulating intensities
// each frame from `case02ScareSignals` and `lighting` so WebGL compiles shaders once.

import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Color,
  type AmbientLight,
  type MeshBasicMaterial,
  type MeshLambertMaterial,
  type PointLight,
} from 'three';
import {
  getCase02CollectedEvidence,
  getCase02InspectionMarks,
  getCase02PlayedScares,
  getCase02Preferences,
  getCase02SolvedHypotheses,
  type Case02EvidenceId,
  type Case02HypothesisId,
  type Case02ScareId,
  type Case02State,
  type Case02Store,
} from '../../engine/case02';
import {
  getCase02PenlightOn,
  subscribeCase02Penlight,
} from '../../interaction/case02PenlightState';
import type { InteractionChannel } from '../../interaction/channel';
import { lightLevelStep } from '../room/roomBlocks';
import {
  AllInOneMonitor3D,
  BankersLamp3D,
  CorkPinboard3D,
  CredenzaDossierArt,
  DustMotesInstanced,
  EndTableCluster,
  GrandfatherClock3D,
  HearthMantelArt,
  SpiralPlanner3D,
  WingbackChair3D,
} from './art';
import { CASE02_OBJ_ANCHORS } from './case02Layout';
import { case02ScareSignals } from './case02ScarePlayback';
import { case02ScareElapsed } from './Case02Scares';
import { CASE02_PRESENT_PLACEHOLDER_BLOCKS } from './case02StudyBlocks';
import { setCase02ShellBlackout } from './MargaretStudyRoom';

const noRaycast = (): void => undefined;

export type Case02RoomLightSpec =
  | {
      readonly name: 'ambient-study';
      readonly kind: 'AmbientLight';
      readonly color: string;
      readonly baseIntensity: number;
      readonly castShadow: false;
    }
  | {
      readonly name:
        | 'point-bankers-desk'
        | 'point-hearth-embers'
        | 'point-parlor-lamp'
        | 'point-bay-storm';
      readonly kind: 'PointLight';
      readonly position: readonly [number, number, number];
      readonly color: string;
      readonly baseIntensity: number;
      readonly distance: number;
      readonly decay: number;
      readonly castShadow: false;
    };

/**
 * Canonical 5 room lights in `<Case02PresentScene />` (combined with `<InvestigatorPenlightRig />`'s
 * single `penlight-spot` `SpotLight` = constant 6-light WebGL budget across ACT1/ACT2, R8.5).
 */
export const CASE02_ROOM_LIGHTS: readonly Case02RoomLightSpec[] = [
  {
    name: 'ambient-study',
    kind: 'AmbientLight',
    color: '#222938',
    baseIntensity: 0.42,
    castShadow: false,
  },
  {
    name: 'point-bankers-desk',
    kind: 'PointLight',
    position: [-0.86, 1.16, -1.98],
    color: '#ffd28e',
    baseIntensity: 2.35,
    distance: 4.6,
    decay: 1.7,
    castShadow: false,
  },
  {
    name: 'point-hearth-embers',
    kind: 'PointLight',
    position: [2.92, 0.42, -0.3],
    color: '#ff6d38',
    baseIntensity: 1.15,
    distance: 4.2,
    decay: 1.8,
    castShadow: false,
  },
  {
    name: 'point-parlor-lamp',
    kind: 'PointLight',
    position: [2.06, 1.48, 2.38],
    color: '#ffd9a0',
    baseIntensity: 1.45,
    distance: 4.5,
    decay: 1.7,
    castShadow: false,
  },
  {
    name: 'point-bay-storm',
    kind: 'PointLight',
    position: [0.0, 1.85, -4.05],
    color: '#7fa4d8',
    baseIntensity: 0.65,
    distance: 6.8,
    decay: 1.6,
    castShadow: false,
  },
] as const;

export const BAY_STORM_ARC_PEAK_INTENSITY = 28.0;
const BAY_BASE_COLOR = new Color('#7fa4d8');
const BAY_ARC_COLOR = new Color('#c9f2ff');
const BAY_WORK_COLOR = new Color();

/**
 * Structural furniture carcase blocks retained beneath the 10 hero parametric 3D props
 * (`C2-A03`..`C2-A11`), avoiding duplicate placeholder box rasterization or z-fighting.
 */
const RETAINED_CARCASE_BLOCK_IDS = new Set([
  'prop-foyer-hall-tree-bench',
  'prop-foyer-hall-tree-back',
  'prop-bookcase-south',
  'prop-bookcase-north',
  'prop-nw-credenza',
  'prop-study-desk-top',
  'prop-study-desk-pedestal-west',
  'prop-study-desk-pedestal-east',
  'prop-desk-chair-seat',
  'prop-desk-chair-pedestal',
  'prop-desk-chair-back',
]);

const PRESENT_CARCASE_BLOCKS = CASE02_PRESENT_PLACEHOLDER_BLOCKS.filter((block) =>
  RETAINED_CARCASE_BLOCK_IDS.has(block.id),
);

const selectReduceEffects = (state: Case02State): boolean => getCase02Preferences(state).reduceEffects;
const selectCollectedEvidence = (state: Case02State): readonly Case02EvidenceId[] =>
  getCase02CollectedEvidence(state);
const selectSolvedHypotheses = (state: Case02State): readonly Case02HypothesisId[] =>
  getCase02SolvedHypotheses(state);
const selectPlayedScares = (state: Case02State): readonly Case02ScareId[] =>
  getCase02PlayedScares(state);
const selectE4Inspected = (state: Case02State): boolean =>
  Boolean(getCase02InspectionMarks(state)?.e4SessionInspected);

export function useCase02Selector<T>(
  case02Store: Case02Store,
  selector: (state: Case02State) => T,
): T {
  const cache = useRef<{ state: Case02State; selector: (state: Case02State) => T; value: T } | null>(
    null,
  );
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

export type Case02PresentSceneProps = {
  readonly case02Store: Case02Store;
  readonly channel: InteractionChannel;
  readonly visible: boolean;
  readonly lighting: 'present' | 'dark';
};

export function Case02PresentScene({
  case02Store,
  channel,
  visible,
  lighting,
}: Case02PresentSceneProps) {
  const reduceEffects = useCase02Selector(case02Store, selectReduceEffects);
  const collectedEvidence = useCase02Selector(case02Store, selectCollectedEvidence);
  const solvedHypotheses = useCase02Selector(case02Store, selectSolvedHypotheses);
  const playedScares = useCase02Selector(case02Store, selectPlayedScares);
  const e4Inspected = useCase02Selector(case02Store, selectE4Inspected);
  const penlightActive = useSyncExternalStore(subscribeCase02Penlight, getCase02PenlightOn);
  const pauseOpen = useSyncExternalStore(
    channel.presentationContract.subscribe,
    channel.presentationContract.getPauseOpen,
  );

  const [scareElapsedState, setScareElapsedState] = useState<{
    readonly scare01: number | null;
    readonly scare02: number | null;
  }>({ scare01: null, scare02: null });

  const ambientRef = useRef<AmbientLight>(null);
  const bankersRef = useRef<PointLight>(null);
  const hearthRef = useRef<PointLight>(null);
  const parlorRef = useRef<PointLight>(null);
  const bayStormRef = useRef<PointLight>(null);
  const screenDriverMatRef = useRef<MeshLambertMaterial>(null);
  const dockDriverMatRef = useRef<MeshLambertMaterial>(null);
  const settledWebcamMatRef = useRef<MeshBasicMaterial>(null);

  const animRef = useRef({
    elapsedS: 0,
    lightLevel: visible && lighting === 'present' ? 1 : 0,
  });

  useEffect(() => {
    if (visible && lighting === 'present') {
      setCase02ShellBlackout(false);
    }
  }, [visible, lighting]);

  useFrame((_, delta) => {
    const paused = channel.presentationContract.getPauseOpen();
    const deltaS = Math.min(delta, 0.1);
    const anim = animRef.current;

    if (!paused) anim.elapsedS += deltaS;
    anim.lightLevel = lightLevelStep(
      anim.lightLevel,
      visible && lighting === 'present',
      deltaS,
      reduceEffects,
      paused,
    );

    const lvl = anim.lightLevel;
    const bankersMul = case02ScareSignals.bankersMultiplier;
    const arc = case02ScareSignals.transformerArc;
    const webcam = case02ScareSignals.webcamLed;
    const emberBreath =
      reduceEffects || paused ? 0 : 0.08 * Math.sin(anim.elapsedS * Math.PI * 2 * 0.12);

    if (ambientRef.current !== null) {
      ambientRef.current.intensity = 0.42 * lvl;
    }
    if (bankersRef.current !== null) {
      bankersRef.current.intensity = 2.35 * bankersMul * lvl;
    }
    if (hearthRef.current !== null) {
      hearthRef.current.intensity = (1.15 + emberBreath) * lvl;
    }
    if (parlorRef.current !== null) {
      parlorRef.current.intensity = 1.45 * lvl;
    }
    if (bayStormRef.current !== null) {
      BAY_WORK_COLOR.copy(BAY_BASE_COLOR).lerp(BAY_ARC_COLOR, arc);
      bayStormRef.current.color.copy(BAY_WORK_COLOR);
      bayStormRef.current.intensity =
        (0.65 + (BAY_STORM_ARC_PEAK_INTENSITY - 0.65) * arc) * lvl;
    }
    if (screenDriverMatRef.current !== null) {
      screenDriverMatRef.current.emissiveIntensity = 0.55 * lvl;
    }
    if (dockDriverMatRef.current !== null) {
      dockDriverMatRef.current.emissiveIntensity = 0.4 * lvl;
    }
    if (settledWebcamMatRef.current !== null) {
      settledWebcamMatRef.current.opacity = Math.min(1, webcam * lvl);
    }

    const s01 = case02ScareElapsed.scare01ElapsedMs;
    const s02 = case02ScareElapsed.scare02ElapsedMs;
    const active01 = s01 !== null && s01 < 800 ? s01 : null;
    const active02 = s02 !== null && s02 < 1700 ? s02 : null;
    if (active01 !== scareElapsedState.scare01 || active02 !== scareElapsedState.scare02) {
      setScareElapsedState({ scare01: active01, scare02: active02 });
    }
  });

  const initialLvl = visible && lighting === 'present' ? 1 : 0;
  const isDark = !visible || lighting === 'dark';
  const showPrivacyCurtain = e4Inspected || playedScares.includes('C2_SCARE_02');
  const yarnSnapped = playedScares.includes('C2_SCARE_05') || case02ScareSignals.yarnSnap >= 0.5;
  const obj04 = CASE02_OBJ_ANCHORS.OBJ_04;
  const obj05 = CASE02_OBJ_ANCHORS.OBJ_05;

  return (
    <group name="case02-present-scene">
      {/* Constant 5-light room rig (1 AmbientLight + 4 PointLights, castShadow={false}) */}
      <ambientLight
        ref={ambientRef}
        name="ambient-study"
        color="#222938"
        intensity={0.42 * initialLvl}
      />
      <pointLight
        ref={bankersRef}
        name="point-bankers-desk"
        position={[-0.86, 1.16, -1.98]}
        color="#ffd28e"
        intensity={2.35 * initialLvl}
        distance={4.6}
        decay={1.7}
        castShadow={false}
      />
      <pointLight
        ref={hearthRef}
        name="point-hearth-embers"
        position={[2.92, 0.42, -0.3]}
        color="#ff6d38"
        intensity={1.15 * initialLvl}
        distance={4.2}
        decay={1.8}
        castShadow={false}
      />
      <pointLight
        ref={parlorRef}
        name="point-parlor-lamp"
        position={[2.06, 1.48, 2.38]}
        color="#ffd9a0"
        intensity={1.45 * initialLvl}
        distance={4.5}
        decay={1.7}
        castShadow={false}
      />
      <pointLight
        ref={bayStormRef}
        name="point-bay-storm"
        position={[0.0, 1.85, -4.05]}
        color="#7fa4d8"
        intensity={0.65 * initialLvl}
        distance={6.8}
        decay={1.6}
        castShadow={false}
      />

      {/* Present-night (`20:45`) Craftsman furnishings & parametric 3D props */}
      <group name="case02-present-props" visible={visible}>
        {PRESENT_CARCASE_BLOCKS.map((block) => (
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
            />
          </mesh>
        ))}

        {/* Invisible emissive-follow driver meshes read by MonitorScreenFace & EndTableCluster */}
        <mesh
          name="prop-obj04-pc-screen"
          position={[obj04.x, obj04.y, obj04.z]}
          visible={false}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.02, 0.02, 0.01]} />
          <meshLambertMaterial
            ref={screenDriverMatRef}
            color="#2d4669"
            emissive="#2d4669"
            emissiveIntensity={0.55 * initialLvl}
          />
        </mesh>
        <mesh
          name="prop-obj05-phone-dock"
          position={[obj05.x, obj05.y, obj05.z]}
          visible={false}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.02, 0.02, 0.02]} />
          <meshLambertMaterial
            ref={dockDriverMatRef}
            color="#2d4669"
            emissive="#2d4669"
            emissiveIntensity={0.4 * initialLvl}
          />
        </mesh>

        {/* Settled post-C2_SCARE_01 webcam LED halo on OBJ_04 top bezel (0 extra lights) */}
        <mesh
          name="prop-obj04-webcam-led"
          position={[obj04.x, 0.7618 + 0.453, obj04.z + 0.027]}
          raycast={noRaycast}
        >
          <circleGeometry args={[0.0065, 10]} />
          <meshBasicMaterial
            ref={settledWebcamMatRef}
            color="#3dff8b"
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* 10 Bespoke Parametric 3D Props (`C2-A03`..`C2-A11` + `DustMotesInstanced`) */}
        <GrandfatherClock3D
          clockMinutes={20 * 60 + 45}
          pauseOpen={pauseOpen}
          reduceEffects={reduceEffects}
          rewindSpinActive={false}
        />
        <WingbackChair3D />
        <EndTableCluster
          pauseOpen={pauseOpen}
          reduceEffects={reduceEffects}
          followDockBlockName="prop-obj05-phone-dock"
          blackout={isDark}
        />
        <HearthMantelArt
          clockMinutes={20 * 60 + 45}
          pauseOpen={pauseOpen}
          reduceEffects={reduceEffects}
          blackout={isDark}
        />
        <BankersLamp3D
          scare02ElapsedMs={scareElapsedState.scare02}
          reduceEffects={reduceEffects}
          blackout={isDark}
        />
        <SpiralPlanner3D receiptsVisible />
        <AllInOneMonitor3D
          screenKind={showPrivacyCurtain ? 'privacyCurtain1922' : 'desktop2045'}
          followBlockName="prop-obj04-pc-screen"
          scare01ElapsedMs={scareElapsedState.scare01}
          reduceEffects={reduceEffects}
          blackout={isDark}
        />
        <CredenzaDossierArt />
        <CorkPinboard3D
          collectedEvidenceIds={collectedEvidence}
          solvedHypothesisIds={solvedHypotheses}
          yarnSnapped={yarnSnapped}
        />
        <DustMotesInstanced
          penlightActive={penlightActive}
          pauseOpen={pauseOpen}
          reduceEffects={reduceEffects}
          blackout={isDark}
        />
      </group>
    </group>
  );
}
