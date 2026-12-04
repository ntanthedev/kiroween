// Case #02 ACT3 (`19:12`–`19:14` Margaret POV) & ACT4 (*The Notebook*) 3D scene director
// (`case-02-rewind-and-notebook/5.3` + `case-02-environment-art/3.1`, R1.1, R1.5, R3.2-R3.5,
// R4.1-R4.5, R5.3, R7.4, R7.6, R8.1-R8.4, R18.2, Property 10, Property 11).
// Seats the camera at `SEATED_EYE_HEIGHT = 1.18 m` via `case02SeatFraming.ts`, hides `$48,500`
// receipts from `rewind.cut` (`0 ms`) onward, spins `GrandfatherClock3D` backward via
// `case02ClockAnglesAt`, and eases `popupAlert1912 -> calmGuide1914` on safe verification choices.
// Strictly reads `Case02State` through Selectors (`0` `.run` accesses).

import '@react-three/fiber';
import { useFrame, useThree } from '@react-three/fiber';
import { useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { AmbientLight, Fog, MeshLambertMaterial, PointLight } from 'three';
import {
  getCase02Act3View,
  getCase02CollectedEvidence,
  getCase02LifecyclePhase,
  getCase02Preferences,
  getCase02RunId,
  getCase02SolvedHypotheses,
  type Case02Act3Step,
  type Case02EvidenceId,
  type Case02HypothesisId,
  type Case02LifecyclePhase,
  type Case02PovChoice,
  type Case02State,
  type Case02Store,
} from '../../engine/case02';
import type { InteractionChannel } from '../../interaction/channel';
import {
  CASE02_REWIND_END_MINUTES,
  CASE02_SPIN_END_MS,
  case02ClockAnglesAt,
  readCase02Step,
  type Case02PresentationClock,
  type Case02PresentationContract,
  type Case02StepRef,
} from '../../presentation/case02';
import { WorldContext, type CameraPoseReport } from '../hooks';
import {
  AllInOneMonitor3D,
  BankersLamp3D,
  CorkPinboard3D,
  DustMotesInstanced,
  EndTableCluster,
  GrandfatherClock3D,
  HearthMantelArt,
  SpiralPlanner3D,
  WingbackChair3D,
} from './art';
import {
  CASE02_LIGHT_POSITIONS,
  case02InterpolateLights,
  case02StudyLookFor,
  stepCase02AlertMix,
  type Case02MonitorTextureId,
} from './case02FlashbackLook';
import { CASE02_OBJ_ANCHORS } from './case02Layout';
import {
  CASE02_SEAT_DESK_ANCHORS,
  case02PoseFromFraming,
  stepCase02CameraGlide,
  type CameraPose,
  type Case02SeatFramingId,
} from './case02SeatFraming';
import { CASE02_PRESENT_PLACEHOLDER_BLOCKS } from './case02StudyBlocks';
import { setCase02ShellBlackout } from './MargaretStudyRoom';

const noRaycast = (): void => undefined;
const DEG = Math.PI / 180;
const POSE_REPORT_SEC = 0.1;

const noopSubscribe = (): (() => void) => () => undefined;

/** Stationary carcase blocks shared between Present and Pre-Call Study (excluding pushed chair & receipts). */
const PRECALL_CARCASE_IDS = new Set([
  'prop-foyer-hall-tree-bench',
  'prop-foyer-hall-tree-back',
  'prop-bookcase-south',
  'prop-bookcase-north',
  'prop-nw-credenza',
  'prop-study-desk-top',
  'prop-study-desk-pedestal-west',
  'prop-study-desk-pedestal-east',
]);

const PRECALL_CARCASE_BLOCKS = CASE02_PRESENT_PLACEHOLDER_BLOCKS.filter((block) =>
  PRECALL_CARCASE_IDS.has(block.id),
);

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
const selectChosenPov = (state: Case02State): Case02PovChoice | null =>
  getCase02Act3View(state)?.chosenPov ?? null;
const selectReduceEffects = (state: Case02State): boolean =>
  getCase02Preferences(state).reduceEffects;
const selectCollectedEvidence = (state: Case02State): readonly Case02EvidenceId[] =>
  getCase02CollectedEvidence(state);
const selectSolvedHypotheses = (state: Case02State): readonly Case02HypothesisId[] =>
  getCase02SolvedHypotheses(state);

function settledClockMinutesFor(phase: Case02LifecyclePhase, step: Case02Act3Step | null): number {
  if (phase === 'ACT4') return 19 * 60 + 14;
  switch (step) {
    case 'BEAT_1':
      return CASE02_REWIND_END_MINUTES; // 19:12 (1152)
    case 'BEAT_2':
      return 19 * 60 + 13; // 19:13 (1153)
    case 'DECISION':
    case 'OUTCOME':
      return 19 * 60 + 14; // 19:14 (1154)
    case null:
      return CASE02_REWIND_END_MINUTES;
  }
}

function deriveRewindMinutes(rewindElapsedMs: number, reduceEffects: boolean): number {
  const angles = case02ClockAnglesAt(rewindElapsedMs, reduceEffects);
  return 12 * 60 + (angles.hourHandRad / (Math.PI * 2)) * 720;
}

export type Case02FlashbackSceneProps = {
  readonly case02Store: Case02Store;
  readonly channel?: InteractionChannel;
  readonly contract?: Case02PresentationContract;
  readonly presentationClock?: Case02PresentationClock;
};

export type Case02FlashbackDirectorProps = Case02FlashbackSceneProps;

type VisualRenderState = {
  readonly receiptsVisible: boolean;
  readonly monitorTexture: Case02MonitorTextureId;
  readonly hardBlackout: boolean;
  readonly rewindSpinActive: boolean;
  readonly clockMinutes: number;
  readonly framing: Case02SeatFramingId;
};

export function Case02FlashbackScene({
  case02Store,
  channel,
  contract,
  presentationClock,
}: Case02FlashbackSceneProps) {
  const world = useContext(WorldContext);
  const activeChannel = channel ?? world?.channel ?? null;
  const onPose = world?.onPose;
  const camera = useThree((state) => state.camera);

  const phase = useCase02Selector(case02Store, selectPhase);
  const act3Step = useCase02Selector(case02Store, selectAct3Step);
  const chosenPov = useCase02Selector(case02Store, selectChosenPov);
  const reduceEffects = useCase02Selector(case02Store, selectReduceEffects);
  const collectedEvidence = useCase02Selector(case02Store, selectCollectedEvidence);
  const solvedHypotheses = useCase02Selector(case02Store, selectSolvedHypotheses);

  const pauseOpen = useSyncExternalStore(
    contract
      ? contract.subscribe
      : activeChannel
        ? activeChannel.presentationContract.subscribe
        : noopSubscribe,
    () =>
      contract
        ? contract.getPauseOpen()
        : (activeChannel?.presentationContract.getPauseOpen() ?? false),
  );

  // Subscribe to contract snapshots so step transitions update initial/settled props immediately
  useSyncExternalStore(
    contract ? contract.subscribe : noopSubscribe,
    () => (contract ? contract.getSnapshot() : null),
  );

  const initialSnapshot = case02Store.getState();
  const initialStepRef: Case02StepRef | null = contract
    ? readCase02Step(initialSnapshot, contract)
    : null;
  const initialLook = case02StudyLookFor(initialSnapshot, initialStepRef);
  const initialRewindMs =
    presentationClock?.current()?.kind === 'rewind' ? presentationClock.elapsedMs() : 0;
  const initialHardBlackout =
    initialLook.lighting === 'blackout' && (!reduceEffects || initialRewindMs >= 600);

  const [visualState, setVisualState] = useState<VisualRenderState>(() => ({
    receiptsVisible: initialLook.receiptsVisible,
    monitorTexture: initialLook.monitorTexture,
    hardBlackout: initialHardBlackout,
    rewindSpinActive:
      initialStepRef !== null &&
      initialStepRef.kind === 'rewind' &&
      initialStepRef.status === 'running',
    clockMinutes:
      initialStepRef !== null &&
      initialStepRef.kind === 'rewind' &&
      initialStepRef.status !== 'done'
        ? deriveRewindMinutes(initialRewindMs, reduceEffects)
        : settledClockMinutesFor(phase, act3Step),
    framing: initialLook.framing,
  }));

  const runtimeRef = useRef({
    elapsedS: 0,
    fallbackRewindMs: 0,
    alertMix: initialLook.targetAlertMix as number,
    lastRunId: getCase02RunId(initialSnapshot),
    lastReportAtS: -Infinity,
    lastReportedKey: '',
  });
  const currentPoseRef = useRef<CameraPose | null>(null);

  const fogRef = useRef<Fog>(null);
  const ambientRef = useRef<AmbientLight>(null);
  const bankersLampRef = useRef<PointLight>(null);
  const studyOverheadRef = useRef<PointLight>(null);
  const monitorGlowRef = useRef<PointLight>(null);
  const bayWindowRainRef = useRef<PointLight>(null);
  const screenDriverMatRef = useRef<MeshLambertMaterial>(null);
  const dockDriverMatRef = useRef<MeshLambertMaterial>(null);

  useEffect(() => {
    camera.rotation.order = 'YXZ';
    if (phase === 'ACT3' || phase === 'ACT4') {
      activeChannel?.transitionPlaying.set(false);
    }
  }, [activeChannel, camera, phase]);

  // Synchronize initial blackout state & guarantee shell restoration on unmount
  useEffect(() => {
    setCase02ShellBlackout(initialHardBlackout);
    return () => {
      setCase02ShellBlackout(false);
    };
  }, [initialHardBlackout]);

  useFrame((_, delta) => {
    const snapshot = case02Store.getState();
    const currentPhase = getCase02LifecyclePhase(snapshot);
    if (currentPhase !== 'ACT3' && currentPhase !== 'ACT4') {
      currentPoseRef.current = null;
      setCase02ShellBlackout(false);
      return;
    }

    const runId = getCase02RunId(snapshot);
    const rt = runtimeRef.current;
    if (rt.lastRunId !== runId) {
      rt.lastRunId = runId;
      rt.elapsedS = 0;
      rt.fallbackRewindMs = 0;
      currentPoseRef.current = null;
    }

    const paused = contract
      ? contract.getPauseOpen()
      : (activeChannel?.presentationContract.getPauseOpen() ?? false);
    if (activeChannel !== null && activeChannel.transitionPlaying.get()) {
      activeChannel.transitionPlaying.set(false);
    }

    const currentReduce = getCase02Preferences(snapshot).reduceEffects;
    const stepRef = contract ? readCase02Step(snapshot, contract) : null;
    const look = case02StudyLookFor(snapshot, stepRef);

    const deltaS = paused ? 0 : Math.min(Math.max(delta, 0), 0.1);
    rt.elapsedS += deltaS;

    const activeSeq = presentationClock?.current() ?? null;
    const isRewindRunning =
      stepRef !== null && stepRef.kind === 'rewind' && stepRef.status !== 'done';
    if (isRewindRunning && activeSeq === null) {
      rt.fallbackRewindMs += deltaS * 1000;
    } else if (!isRewindRunning) {
      rt.fallbackRewindMs = CASE02_SPIN_END_MS;
    }

    const rewindElapsedMs =
      activeSeq !== null && activeSeq.kind === 'rewind' && activeSeq.runId === runId
        ? presentationClock!.elapsedMs()
        : isRewindRunning
          ? rt.fallbackRewindMs
          : CASE02_SPIN_END_MS;

    rt.alertMix = stepCase02AlertMix(
      rt.alertMix,
      look.targetAlertMix,
      deltaS,
      currentReduce,
      paused,
    );

    const hardBlackout =
      look.lighting === 'blackout' && (!currentReduce || rewindElapsedMs >= 600);
    setCase02ShellBlackout(hardBlackout);

    const lights = case02InterpolateLights(look, rt.alertMix, rewindElapsedMs, currentReduce);

    if (fogRef.current !== null) {
      if (hardBlackout) {
        fogRef.current.color.set('#010204');
        fogRef.current.near = 0.1;
        fogRef.current.far = 0.9;
      } else {
        fogRef.current.color.set(rt.alertMix > 0.5 ? '#120c10' : '#0b1018');
        fogRef.current.near = 3.2;
        fogRef.current.far = 11.5;
      }
    }

    if (ambientRef.current !== null) {
      ambientRef.current.color.set(lights.ambient.hex);
      ambientRef.current.intensity = hardBlackout ? 0.004 : lights.ambient.intensity;
    }
    if (bankersLampRef.current !== null) {
      bankersLampRef.current.color.set(lights.bankersLamp.hex);
      bankersLampRef.current.intensity = lights.bankersLamp.intensity;
    }
    if (studyOverheadRef.current !== null) {
      studyOverheadRef.current.color.set(lights.studyOverhead.hex);
      studyOverheadRef.current.intensity = lights.studyOverhead.intensity;
    }
    if (monitorGlowRef.current !== null) {
      monitorGlowRef.current.color.set(lights.monitorGlow.hex);
      monitorGlowRef.current.intensity = hardBlackout ? 0 : lights.monitorGlow.intensity;
    }
    if (bayWindowRainRef.current !== null) {
      bayWindowRainRef.current.color.set(lights.bayWindowRain.hex);
      bayWindowRainRef.current.intensity = hardBlackout ? 0 : lights.bayWindowRain.intensity;
    }

    if (screenDriverMatRef.current !== null) {
      screenDriverMatRef.current.emissiveIntensity = hardBlackout ? 0 : 0.55;
    }
    if (dockDriverMatRef.current !== null) {
      dockDriverMatRef.current.emissiveIntensity = hardBlackout ? 0 : 0.4;
    }

    // Seated camera framing & pause-safe 800 ms glide (`SEATED_EYE_HEIGHT = 1.18 m`)
    const targetPose = case02PoseFromFraming(look.framing);
    const nextPose =
      currentPoseRef.current === null || isRewindRunning
        ? targetPose
        : stepCase02CameraGlide(
            currentPoseRef.current,
            targetPose,
            deltaS,
            currentReduce,
            paused,
          );
    currentPoseRef.current = nextPose;

    camera.rotation.order = 'YXZ';
    camera.position.set(nextPose.x, nextPose.y, nextPose.z);
    camera.rotation.set(nextPose.pitchDeg * DEG, (nextPose.yawDeg - 180) * DEG, 0);

    if (onPose !== undefined) {
      const report: CameraPoseReport = {
        x: Math.round(nextPose.x * 100) / 100,
        z: Math.round(nextPose.z * 100) / 100,
        yawDeg: Math.round(nextPose.yawDeg * 10) / 10,
      };
      const key = `${report.x}|${report.z}|${report.yawDeg}`;
      const settled = nextPose === targetPose;
      if (
        key !== rt.lastReportedKey &&
        (settled || rt.elapsedS - rt.lastReportAtS >= POSE_REPORT_SEC)
      ) {
        rt.lastReportedKey = key;
        rt.lastReportAtS = rt.elapsedS;
        onPose(report);
      }
    }

    const currentAct3Step = getCase02Act3View(snapshot)?.step ?? null;
    const rawMinutes = isRewindRunning
      ? deriveRewindMinutes(rewindElapsedMs, currentReduce)
      : settledClockMinutesFor(currentPhase, currentAct3Step);
    const roundedMinutes = Math.round(rawMinutes * 2) / 2;
    const rewindSpinActive =
      isRewindRunning && stepRef.status === 'running' && rewindElapsedMs < CASE02_SPIN_END_MS;

    if (
      visualState.receiptsVisible !== look.receiptsVisible ||
      visualState.monitorTexture !== look.monitorTexture ||
      visualState.hardBlackout !== hardBlackout ||
      visualState.rewindSpinActive !== rewindSpinActive ||
      visualState.clockMinutes !== roundedMinutes ||
      visualState.framing !== look.framing
    ) {
      setVisualState({
        receiptsVisible: look.receiptsVisible,
        monitorTexture: look.monitorTexture,
        hardBlackout,
        rewindSpinActive,
        clockMinutes: roundedMinutes,
        framing: look.framing,
      });
    }
  });

  const initialLights = case02InterpolateLights(
    initialLook,
    initialLook.targetAlertMix,
    initialRewindMs,
    reduceEffects,
  );
  const obj02 = CASE02_OBJ_ANCHORS.OBJ_02;
  const obj04 = CASE02_OBJ_ANCHORS.OBJ_04;
  const obj05 = CASE02_OBJ_ANCHORS.OBJ_05;
  const deskPhone = CASE02_SEAT_DESK_ANCHORS.PHONE;
  const deskClock = CASE02_SEAT_DESK_ANCHORS.CLOCK;

  // Trigger unused-reactive read so chosenPov transitions prompt immediate React sync
  void chosenPov;

  return (
    <>
      <fog
        ref={fogRef}
        attach="fog"
        args={
          visualState.hardBlackout
            ? ['#010204', 0.1, 0.9]
            : ['#120c10', 3.2, 11.5]
        }
      />
      <group
        name="case02-flashback-scene"
        userData={{
          framing: visualState.framing,
          attentionActive: initialLook.targetAlertMix === 1,
        }}
      >
        {/* Constant 5-light study rig (1 AmbientLight + 4 PointLights + 0 SpotLights, castShadow={false}) */}
        <ambientLight
          ref={ambientRef}
          name="case02-fb-ambient"
          color={initialLights.ambient.hex}
          intensity={visualState.hardBlackout ? 0.004 : initialLights.ambient.intensity}
        />
        <pointLight
          ref={bankersLampRef}
          name="case02-fb-bankers-lamp"
          position={[
            CASE02_LIGHT_POSITIONS.bankersLamp.x,
            CASE02_LIGHT_POSITIONS.bankersLamp.y,
            CASE02_LIGHT_POSITIONS.bankersLamp.z,
          ]}
          color={initialLights.bankersLamp.hex}
          intensity={initialLights.bankersLamp.intensity}
          distance={4.2}
          decay={1.8}
          castShadow={false}
        />
        <pointLight
          ref={studyOverheadRef}
          name="case02-fb-study-overhead"
          position={[
            CASE02_LIGHT_POSITIONS.studyOverhead.x,
            CASE02_LIGHT_POSITIONS.studyOverhead.y,
            CASE02_LIGHT_POSITIONS.studyOverhead.z,
          ]}
          color={initialLights.studyOverhead.hex}
          intensity={initialLights.studyOverhead.intensity}
          distance={7.8}
          decay={1.8}
          castShadow={false}
        />
        <pointLight
          ref={monitorGlowRef}
          name="case02-fb-monitor-glow"
          position={[
            CASE02_LIGHT_POSITIONS.monitorGlow.x,
            CASE02_LIGHT_POSITIONS.monitorGlow.y,
            CASE02_LIGHT_POSITIONS.monitorGlow.z,
          ]}
          color={initialLights.monitorGlow.hex}
          intensity={visualState.hardBlackout ? 0 : initialLights.monitorGlow.intensity}
          distance={2.4}
          decay={2.0}
          castShadow={false}
        />
        <pointLight
          ref={bayWindowRainRef}
          name="case02-fb-bay-window-rain"
          position={[
            CASE02_LIGHT_POSITIONS.bayWindowRain.x,
            CASE02_LIGHT_POSITIONS.bayWindowRain.y,
            CASE02_LIGHT_POSITIONS.bayWindowRain.z,
          ]}
          color={initialLights.bayWindowRain.hex}
          intensity={visualState.hardBlackout ? 0 : initialLights.bayWindowRain.intensity}
          distance={6.2}
          decay={1.7}
          castShadow={false}
        />

        {/* Stationary study furniture carcase blocks */}
        {PRECALL_CARCASE_BLOCKS.map((block) => (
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

        {/* Upright study desk chair tucked beneath Margaret's seated 1.18 m eye pose (`maxY < 0.96 m`) */}
        <group name="c2-fb-upright-study-chair" position={[-0.42, 0, -0.96]}>
          <mesh position={[0, 0.44, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.48, 0.055, 0.46]} />
            <meshLambertMaterial color="#4a2b1d" />
          </mesh>
          <mesh position={[0, 0.21, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.035, 0.045, 0.42, 10]} />
            <meshLambertMaterial color="#242933" />
          </mesh>
          <mesh position={[0, 0.72, 0.22]} raycast={noRaycast}>
            <boxGeometry args={[0.46, 0.46, 0.045]} />
            <meshLambertMaterial color="#4a2b1d" />
          </mesh>
        </group>

        {/* Desk-side Smartphone at `(0.26, 0.79, -1.90)` & Brass Desk Clock at `(-0.64, 0.82, -2.12)` (`Property 10`) */}
        <group
          name="c2-fb-desk-smartphone"
          position={[deskPhone.x, 0.764, deskPhone.z]}
          rotation={[0, -0.24, 0]}
        >
          <mesh raycast={noRaycast}>
            <boxGeometry args={[0.082, 0.011, 0.158]} />
            <meshLambertMaterial color="#1a2029" />
          </mesh>
          <mesh position={[0, 0.0062, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.072, 0.142]} />
            <meshLambertMaterial
              color={visualState.hardBlackout ? '#05070a' : '#264458'}
              emissive={visualState.hardBlackout ? '#000000' : '#3a7a96'}
              emissiveIntensity={visualState.hardBlackout ? 0 : 0.42}
            />
          </mesh>
        </group>

        <group
          name="c2-fb-desk-clock"
          position={[deskClock.x, 0.762, deskClock.z]}
          rotation={[0, 0.14, 0]}
        >
          <mesh position={[0, 0.048, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.13, 0.096, 0.055]} />
            <meshLambertMaterial color="#4a2b1d" />
          </mesh>
          <mesh position={[0, 0.054, 0.029]} raycast={noRaycast}>
            <circleGeometry args={[0.036, 16]} />
            <meshLambertMaterial color="#f3ead2" />
          </mesh>
          <mesh position={[0, 0.054, 0.028]} raycast={noRaycast}>
            <ringGeometry args={[0.035, 0.042, 16]} />
            <meshLambertMaterial color="#cfa856" />
          </mesh>
        </group>

        {/* Foreground `$48,500` wire receipts & bank folders — hidden from `rewind.cut` (`0 ms`) onward (`Property 11`) */}
        <group name="case02-receipts" visible={visualState.receiptsVisible}>
          <mesh position={[obj02.x, 0.865, obj02.z]} rotation={[0, 0.12, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.36, 0.022, 0.26]} />
            <meshLambertMaterial color="#ebe3cf" />
          </mesh>
        </group>

        {/* Invisible emissive-follow driver meshes for MonitorScreenFace & EndTableCluster */}
        <mesh
          name="c2-fb-pc-screen-driver"
          position={[obj04.x, obj04.y, obj04.z]}
          visible={false}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.02, 0.02, 0.01]} />
          <meshLambertMaterial
            ref={screenDriverMatRef}
            color="#2d4669"
            emissive="#2d4669"
            emissiveIntensity={visualState.hardBlackout ? 0 : 0.55}
          />
        </mesh>
        <mesh
          name="c2-fb-dock-driver"
          position={[obj05.x, obj05.y, obj05.z]}
          visible={false}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.02, 0.02, 0.02]} />
          <meshLambertMaterial
            ref={dockDriverMatRef}
            color="#2d4669"
            emissive="#2d4669"
            emissiveIntensity={visualState.hardBlackout ? 0 : 0.4}
          />
        </mesh>

        {/* Bespoke Parametric 3D Props in Pre-Call `19:12`–`19:14` State */}
        <GrandfatherClock3D
          clockMinutes={visualState.clockMinutes}
          pauseOpen={pauseOpen}
          reduceEffects={reduceEffects}
          rewindSpinActive={visualState.rewindSpinActive}
        />
        <WingbackChair3D />
        <EndTableCluster
          pauseOpen={pauseOpen}
          reduceEffects={reduceEffects}
          followDockBlockName="c2-fb-dock-driver"
          blackout={visualState.hardBlackout}
        />
        <HearthMantelArt
          clockMinutes={visualState.clockMinutes}
          pauseOpen={pauseOpen}
          reduceEffects={reduceEffects}
          blackout={visualState.hardBlackout}
        />
        <BankersLamp3D
          scare02ElapsedMs={null}
          reduceEffects={reduceEffects}
          blackout={visualState.hardBlackout}
        />
        <SpiralPlanner3D receiptsVisible={visualState.receiptsVisible} />
        <AllInOneMonitor3D
          screenKind={visualState.monitorTexture}
          followBlockName="c2-fb-pc-screen-driver"
          scare01ElapsedMs={null}
          reduceEffects={reduceEffects}
          blackout={visualState.hardBlackout}
        />
        <CorkPinboard3D
          collectedEvidenceIds={collectedEvidence}
          solvedHypothesisIds={solvedHypotheses}
          yarnSnapped
        />
        <DustMotesInstanced
          penlightActive={false}
          pauseOpen={pauseOpen}
          reduceEffects={reduceEffects}
          blackout={visualState.hardBlackout}
        />
      </group>
    </>
  );
}

/** Canonical alias shared between `case-02-investigation-study`, `case-02-rewind-and-notebook`, and `case-02-environment-art`. */
export const Case02FlashbackDirector = Case02FlashbackScene;
