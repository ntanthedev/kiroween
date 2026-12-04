// Case #02 handheld Investigator Brass Penlight rig (design §2 & §4, R8.1-R8.6, DD-4, DD-5).
// Permanently mounts 1 shadowless `SpotLight` (`name="penlight-spot"`, `intensity = 0` when OFF
// so WebGL never recompiles shaders) plus a brushed-brass penlight & dark wool trench-coat cuff
// viewmodel in the bottom-right foreground (`raycast={noRaycast}` on every mesh).

import '@react-three/fiber';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  Color,
  Object3D,
  type Group,
  type MeshBasicMaterial,
  type SpotLight,
} from 'three';
import {
  getCase02LifecyclePhase,
  getCase02Preferences,
  getCase02RunId,
  type Case02State,
  type Case02Store,
} from '../../engine/case02';
import {
  getCase02PenlightOn,
  resetCase02Penlight,
  toggleCase02Penlight,
} from '../../interaction/case02PenlightState';
import { useWorld } from '../hooks';
import { lightLevelStep } from '../room/roomBlocks';
import {
  computePenlightIntensity,
  computePenlightSway,
  computePenlightWorldPose,
  PENLIGHT_ANGLE,
  PENLIGHT_COLOR,
  PENLIGHT_DECAY,
  PENLIGHT_DISTANCE,
  PENLIGHT_PENUMBRA,
  PENLIGHT_VIEWMODEL_OFFSET,
  PENLIGHT_VIEWMODEL_ROTATION,
} from './case02PenlightMath';
import { canReadCase02RigInput, readCase02InputMode } from './Case02PlayerRig';
import { useCase02Selector } from './Case02PresentScene';
import { NOOP_CASE02_WORLD_SOUND, type Case02WorldSound } from './sound';

const noRaycast = (): void => undefined;
const WALK_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);

const LENS_ON_COLOR = new Color('#ffebd0');
const LENS_OFF_COLOR = new Color('#141820');
const LENS_WORK_COLOR = new Color();

const selectReduceEffects = (state: Case02State): boolean => getCase02Preferences(state).reduceEffects;

/** Pure KeyF toggle gate exported for Node unit and property testing (R8.2, Property 9). */
export function handleCase02PenlightKeyDown(
  code: string,
  repeat: boolean,
  controlsActive: boolean,
  sound: Case02WorldSound = NOOP_CASE02_WORLD_SOUND,
): boolean {
  if (code !== 'KeyF' || repeat || !controlsActive) return false;
  toggleCase02Penlight();
  sound.play('penlightClick');
  return true;
}

export type InvestigatorPenlightRigProps = {
  readonly case02Store: Case02Store;
  readonly sound?: Case02WorldSound;
  readonly lit?: boolean;
};

let activeCase02RunId: number | null = null;

export function InvestigatorPenlightRig({
  case02Store,
  sound = NOOP_CASE02_WORLD_SOUND,
  lit = true,
}: InvestigatorPenlightRigProps) {
  const { channel } = useWorld();
  const camera = useThree((state) => state.camera);
  const reduceEffects = useCase02Selector(case02Store, selectReduceEffects);

  const spotTarget = useMemo(() => new Object3D(), []);
  const spotRef = useRef<SpotLight>(null);
  const viewmodelRef = useRef<Group>(null);
  const viewmodelTiltRef = useRef<Group>(null);
  const lensMatRef = useRef<MeshBasicMaterial>(null);

  const motionRef = useRef({
    elapsedS: 0,
    lightLevel: lit ? 1 : 0,
    moveWeight: 0,
    lookVelX: 0,
    lookVelY: 0,
    held: new Set<string>(),
  });

  useEffect(() => {
    const currentRun = getCase02RunId(case02Store.getState());
    if (activeCase02RunId !== currentRun) {
      activeCase02RunId = currentRun;
      resetCase02Penlight();
    }
    return channel.onRunReset(() => {
      activeCase02RunId = getCase02RunId(case02Store.getState());
      resetCase02Penlight();
    });
  }, [case02Store, channel]);

  useEffect(() => {
    const canOperate = (): boolean =>
      canReadCase02RigInput(
        getCase02LifecyclePhase(case02Store.getState()),
        channel.pointerLock.get(),
        readCase02InputMode(case02Store, channel),
      );

    const clearMotion = (): void => {
      motionRef.current.held.clear();
      motionRef.current.lookVelX = 0;
      motionRef.current.lookVelY = 0;
    };

    const onKeyDown = (event: KeyboardEvent): void => {
      const active = canOperate();
      if (handleCase02PenlightKeyDown(event.code, event.repeat, active, sound)) {
        return;
      }
      if (WALK_KEYS.has(event.code) && active) {
        motionRef.current.held.add(event.code);
      }
    };

    const onKeyUp = (event: KeyboardEvent): void => {
      motionRef.current.held.delete(event.code);
    };

    const onMouseMove = (event: MouseEvent): void => {
      if (!canOperate()) return;
      motionRef.current.lookVelX += event.movementX;
      motionRef.current.lookVelY += event.movementY;
    };

    const clearIfInactive = (): void => {
      if (!canOperate()) clearMotion();
    };

    const unsubLock = channel.pointerLock.subscribe(clearIfInactive);
    const unsubOverlay = channel.overlay.subscribe(clearIfInactive);
    const unsubContract = channel.presentationContract.subscribe(clearIfInactive);
    const unsubStore = case02Store.subscribe(clearIfInactive);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearMotion);
    document.addEventListener('mousemove', onMouseMove);

    return () => {
      unsubLock();
      unsubOverlay();
      unsubContract();
      unsubStore();
      clearMotion();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearMotion);
      document.removeEventListener('mousemove', onMouseMove);
    };
  }, [case02Store, channel, sound]);

  useFrame((_, delta) => {
    const paused = channel.presentationContract.getPauseOpen();
    const deltaS = Math.min(delta, 0.1);
    const motion = motionRef.current;

    if (!paused) motion.elapsedS += deltaS;
    motion.lightLevel = lightLevelStep(motion.lightLevel, lit, deltaS, reduceEffects, paused);

    const on = getCase02PenlightOn();
    const { spotIntensity, lensEmissive } = computePenlightIntensity(on, motion.lightLevel);

    const worldPose = computePenlightWorldPose(camera.position, camera.quaternion);
    if (spotRef.current !== null) {
      spotRef.current.position.set(
        worldPose.spotPosition.x,
        worldPose.spotPosition.y,
        worldPose.spotPosition.z,
      );
      spotRef.current.intensity = spotIntensity;
      spotRef.current.updateMatrixWorld();
    }
    spotTarget.position.set(
      worldPose.targetPosition.x,
      worldPose.targetPosition.y,
      worldPose.targetPosition.z,
    );
    spotTarget.updateMatrixWorld();

    if (lensMatRef.current !== null) {
      LENS_WORK_COLOR.copy(LENS_OFF_COLOR).lerp(LENS_ON_COLOR, lensEmissive);
      lensMatRef.current.color.copy(LENS_WORK_COLOR);
    }

    const isLockedRoom =
      !paused &&
      canReadCase02RigInput(
        getCase02LifecyclePhase(case02Store.getState()),
        channel.pointerLock.get(),
        readCase02InputMode(case02Store, channel),
      );
    const targetMove = isLockedRoom && motion.held.size > 0 ? 1 : 0;
    const blend = Math.min(1, deltaS * 10);
    motion.moveWeight += (targetMove - motion.moveWeight) * blend;
    if (motion.moveWeight < 0.001) motion.moveWeight = 0;

    const sway = computePenlightSway(
      motion.elapsedS,
      motion.moveWeight,
      motion.lookVelX,
      motion.lookVelY,
      reduceEffects || paused || !isLockedRoom,
    );
    const decay = Math.max(0, 1 - deltaS * 14);
    motion.lookVelX *= decay;
    motion.lookVelY *= decay;

    if (viewmodelRef.current !== null) {
      viewmodelRef.current.position.copy(camera.position);
      viewmodelRef.current.quaternion.copy(camera.quaternion);
      viewmodelRef.current.translateX(PENLIGHT_VIEWMODEL_OFFSET.x + sway.offsetX);
      viewmodelRef.current.translateY(PENLIGHT_VIEWMODEL_OFFSET.y + sway.offsetY);
      viewmodelRef.current.translateZ(PENLIGHT_VIEWMODEL_OFFSET.z + sway.offsetZ);
    }
    if (viewmodelTiltRef.current !== null) {
      viewmodelTiltRef.current.rotation.set(
        PENLIGHT_VIEWMODEL_ROTATION[0] + sway.rotX,
        PENLIGHT_VIEWMODEL_ROTATION[1] + sway.rotY,
        PENLIGHT_VIEWMODEL_ROTATION[2] + sway.rotZ,
      );
    }
  });

  const initialIntensity = computePenlightIntensity(getCase02PenlightOn(), lit ? 1 : 0);

  return (
    <group name="investigator-penlight-rig">
      <primitive object={spotTarget} />
      <spotLight
        ref={spotRef}
        name="penlight-spot"
        color={PENLIGHT_COLOR}
        intensity={initialIntensity.spotIntensity}
        distance={PENLIGHT_DISTANCE}
        angle={PENLIGHT_ANGLE}
        penumbra={PENLIGHT_PENUMBRA}
        decay={PENLIGHT_DECAY}
        castShadow={false}
        target={spotTarget}
      />

      {/* Brushed-brass forensic penlight + dark wool trench-coat cuff viewmodel */}
      <group ref={viewmodelRef} name="penlight-viewmodel">
        <group ref={viewmodelTiltRef} rotation={[...PENLIGHT_VIEWMODEL_ROTATION]}>
          {/* Slim brushed-brass penlight barrel */}
          <mesh position={[0, 0, -0.004]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.011, 0.011, 0.138, 12]} />
            <meshLambertMaterial color="#b89452" />
          </mesh>

          {/* Knurled dark gunmetal grip band & pocket clip */}
          <mesh position={[0, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0118, 0.0118, 0.042, 12]} />
            <meshLambertMaterial color="#20252e" />
          </mesh>
          <mesh position={[0.009, 0.009, 0.025]} raycast={noRaycast}>
            <boxGeometry args={[0.003, 0.004, 0.052]} />
            <meshLambertMaterial color="#d4b472" />
          </mesh>

          {/* Tail micro-switch button */}
          <mesh position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0078, 0.0082, 0.012, 10]} />
            <meshLambertMaterial color="#303642" />
          </mesh>

          {/* Beveled brass bezel & warm tungsten lens */}
          <mesh position={[0, 0, -0.082]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.012, 0.0155, 0.024, 12]} />
            <meshLambertMaterial color="#caa660" />
          </mesh>
          <mesh position={[0, 0, -0.095]} raycast={noRaycast}>
            <circleGeometry args={[0.013, 14]} />
            <meshBasicMaterial ref={lensMatRef} color="#ffebd0" />
          </mesh>

          {/* Gloved investigator hand & rain-damp charcoal wool trench-coat cuff */}
          <mesh position={[-0.006, -0.014, 0.028]} raycast={noRaycast}>
            <boxGeometry args={[0.036, 0.032, 0.068]} />
            <meshLambertMaterial color="#1f232b" />
          </mesh>
          <mesh position={[-0.012, -0.026, 0.115]} rotation={[0.14, 0.05, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.036, 0.044, 0.14, 10]} />
            <meshLambertMaterial color="#272e3a" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
