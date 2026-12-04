// First-person handheld flashlight rig (mounted inside <PresentProps />).
// Renders one warm halogen SpotLight (castShadow=false), one subtle bounce
// PointLight, and a detailed handheld flashlight + cuffed sleeve/hand viewmodel
// in the bottom-right foreground. Every mesh sets raycast={noRaycast}.
import '@react-three/fiber';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  Color,
  DoubleSide,
  Object3D,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type PointLight,
  type SpotLight,
} from 'three';
import { getPhase, getPreferences, getRunIdentity, type EngineState } from '../engine';
import { getFlashlightOn, resetFlashlight, toggleFlashlight } from '../interaction/flashlightState';
import { cameraOwner } from './cameraOwner';
import {
  computeFlashlightIntensity,
  computeFlashlightSway,
  computeFlashlightWorldPose,
  FLASHLIGHT_ANGLE,
  FLASHLIGHT_BOUNCE_COLOR,
  FLASHLIGHT_BOUNCE_DISTANCE,
  FLASHLIGHT_COLOR,
  FLASHLIGHT_DECAY,
  FLASHLIGHT_DISTANCE,
  FLASHLIGHT_PENUMBRA,
  FLASHLIGHT_VIEWMODEL_OFFSET,
  FLASHLIGHT_VIEWMODEL_ROTATION,
} from './flashlightMath';
import { readInputMode, useEngineSelector, useWorld } from './hooks';
import { lightLevelStep } from './room/roomBlocks';

export type FlashlightRigProps = {
  /** false during SCARE_05 dark cut so all flashlight light and lens glow drop to 0. */
  lit: boolean;
};

const noRaycast = (): void => undefined;
const selectReduceEffects = (state: EngineState): boolean => getPreferences(state).reduceEffects;
const WALK_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);

const LENS_ON_COLOR = new Color('#fff3dc');
const LENS_OFF_COLOR = new Color('#14181e');
const LENS_WORK_COLOR = new Color();

let activeRunId: number | null = null;

export function FlashlightRig({ lit }: FlashlightRigProps) {
  const { store, channel } = useWorld();
  const camera = useThree((state) => state.camera);
  const reduceEffects = useEngineSelector(store, selectReduceEffects);

  const spotTarget = useMemo(() => new Object3D(), []);
  const spotRef = useRef<SpotLight>(null);
  const bounceRef = useRef<PointLight>(null);
  const viewmodelRef = useRef<Group>(null);
  const viewmodelTiltRef = useRef<Group>(null);
  const lensMatRef = useRef<MeshBasicMaterial>(null);
  const beamMeshRef = useRef<Mesh>(null);
  const beamMatRef = useRef<MeshBasicMaterial>(null);

  const motionRef = useRef({
    elapsedS: 0,
    lightLevel: lit ? 1 : 0,
    moveWeight: 0,
    lookVelX: 0,
    lookVelY: 0,
    held: new Set<string>(),
  });

  // Reset flashlight ON when a new Run starts (including if restarted while unmounted in ACT3/ACT4).
  useEffect(() => {
    const currentRun = getRunIdentity(store.getState());
    if (activeRunId !== currentRun) {
      activeRunId = currentRun;
      resetFlashlight();
    }
    return channel.onRunReset(() => {
      activeRunId = getRunIdentity(store.getState());
      resetFlashlight();
    });
  }, [channel, store]);

  // KeyF toggle & walk/mouse sway listeners, strictly gated to player + locked + room mode.
  useEffect(() => {
    const canOperate = (): boolean => {
      const phase = getPhase(store.getState());
      return (
        cameraOwner(phase) === 'player' &&
        channel.pointerLock.get() === 'locked' &&
        readInputMode({ store, channel }) === 'room'
      );
    };

    const clearMotion = (): void => {
      motionRef.current.held.clear();
      motionRef.current.lookVelX = 0;
      motionRef.current.lookVelY = 0;
    };

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.code === 'KeyF' && !event.repeat && canOperate()) {
        toggleFlashlight();
        return;
      }
      if (WALK_KEYS.has(event.code) && canOperate()) {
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
    const unsubStore = store.subscribe(clearIfInactive);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearMotion);
    document.addEventListener('mousemove', onMouseMove);

    return () => {
      unsubLock();
      unsubStore();
      clearMotion();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearMotion);
      document.removeEventListener('mousemove', onMouseMove);
    };
  }, [channel, store]);

  useFrame((_, delta) => {
    const paused = channel.presentationContract.getPauseOpen();
    const deltaS = Math.min(delta, 0.1);
    const motion = motionRef.current;

    if (!paused) motion.elapsedS += deltaS;
    motion.lightLevel = lightLevelStep(motion.lightLevel, lit, deltaS, reduceEffects, paused);

    const on = getFlashlightOn();
    const { spotIntensity, bounceIntensity, lensEmissive } = computeFlashlightIntensity(on, motion.lightLevel);

    const worldPose = computeFlashlightWorldPose(camera.position, camera.quaternion);
    if (spotRef.current !== null) {
      spotRef.current.position.set(worldPose.spotPosition.x, worldPose.spotPosition.y, worldPose.spotPosition.z);
      spotRef.current.intensity = spotIntensity;
      spotRef.current.updateMatrixWorld();
    }
    spotTarget.position.set(worldPose.targetPosition.x, worldPose.targetPosition.y, worldPose.targetPosition.z);
    spotTarget.updateMatrixWorld();

    if (bounceRef.current !== null) {
      bounceRef.current.position.set(
        worldPose.bouncePosition.x,
        worldPose.bouncePosition.y,
        worldPose.bouncePosition.z,
      );
      bounceRef.current.intensity = bounceIntensity;
    }

    if (lensMatRef.current !== null) {
      LENS_WORK_COLOR.copy(LENS_OFF_COLOR).lerp(LENS_ON_COLOR, lensEmissive);
      lensMatRef.current.color.copy(LENS_WORK_COLOR);
    }
    if (beamMatRef.current !== null && beamMeshRef.current !== null) {
      const beamOpacity = 0.042 * lensEmissive;
      beamMatRef.current.opacity = beamOpacity;
      beamMeshRef.current.visible = beamOpacity > 0.001;
    }

    // Smooth walk-bob & look-lag damping (clamped to ZERO when reduceEffects is true).
    const isLockedRoom =
      !paused &&
      cameraOwner(getPhase(store.getState())) === 'player' &&
      channel.pointerLock.get() === 'locked' &&
      readInputMode({ store, channel }) === 'room';
    const targetMove = isLockedRoom && motion.held.size > 0 ? 1 : 0;
    const blend = Math.min(1, deltaS * 10);
    motion.moveWeight += (targetMove - motion.moveWeight) * blend;
    if (motion.moveWeight < 0.001) motion.moveWeight = 0;

    const sway = computeFlashlightSway(
      motion.elapsedS,
      motion.moveWeight,
      motion.lookVelX,
      motion.lookVelY,
      reduceEffects || !isLockedRoom,
    );
    const decay = Math.max(0, 1 - deltaS * 14);
    motion.lookVelX *= decay;
    motion.lookVelY *= decay;

    if (viewmodelRef.current !== null) {
      viewmodelRef.current.position.copy(camera.position);
      viewmodelRef.current.quaternion.copy(camera.quaternion);
      viewmodelRef.current.translateX(FLASHLIGHT_VIEWMODEL_OFFSET.x + sway.offsetX);
      viewmodelRef.current.translateY(FLASHLIGHT_VIEWMODEL_OFFSET.y + sway.offsetY);
      viewmodelRef.current.translateZ(FLASHLIGHT_VIEWMODEL_OFFSET.z + sway.offsetZ);
    }
    if (viewmodelTiltRef.current !== null) {
      viewmodelTiltRef.current.rotation.set(
        FLASHLIGHT_VIEWMODEL_ROTATION[0] + sway.rotX,
        FLASHLIGHT_VIEWMODEL_ROTATION[1] + sway.rotY,
        FLASHLIGHT_VIEWMODEL_ROTATION[2] + sway.rotZ,
      );
    }
  });

  const initialIntensity = computeFlashlightIntensity(getFlashlightOn(), lit ? 1 : 0);

  return (
    <group name="flashlight-rig">
      <primitive object={spotTarget} />
      <spotLight
        ref={spotRef}
        name="flashlight-spot"
        color={FLASHLIGHT_COLOR}
        intensity={initialIntensity.spotIntensity}
        distance={FLASHLIGHT_DISTANCE}
        angle={FLASHLIGHT_ANGLE}
        penumbra={FLASHLIGHT_PENUMBRA}
        decay={FLASHLIGHT_DECAY}
        castShadow={false}
        target={spotTarget}
      />
      <pointLight
        ref={bounceRef}
        name="flashlight-bounce"
        color={FLASHLIGHT_BOUNCE_COLOR}
        intensity={initialIntensity.bounceIntensity}
        distance={FLASHLIGHT_BOUNCE_DISTANCE}
        decay={2}
      />

      {/* Bottom-right foreground handheld flashlight + cuffed sleeve/hand viewmodel */}
      <group ref={viewmodelRef} name="flashlight-viewmodel">
        <group ref={viewmodelTiltRef} rotation={[...FLASHLIGHT_VIEWMODEL_ROTATION]}>
          {/* Dark anodized cylindrical flashlight barrel (along local -Z) */}
          <mesh position={[0, 0, -0.005]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0185, 0.0185, 0.145, 16]} />
            <meshLambertMaterial color="#1f2329" />
          </mesh>

          {/* Ribbed rubber grip rings */}
          {([-0.042, -0.022, -0.002, 0.018] as const).map((rz) => (
            <mesh key={rz} position={[0, 0, rz]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
              <cylinderGeometry args={[0.0198, 0.0198, 0.008, 16]} />
              <meshLambertMaterial color="#111418" />
            </mesh>
          ))}

          {/* Tail cap & power switch nub */}
          <mesh position={[0, 0, 0.074]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.02, 0.0195, 0.02, 16]} />
            <meshLambertMaterial color="#2c323b" />
          </mesh>
          <mesh position={[0, 0.021, -0.052]} raycast={noRaycast}>
            <boxGeometry args={[0.01, 0.006, 0.016]} />
            <meshLambertMaterial color="#6e2e2a" />
          </mesh>

          {/* Flared lamp head */}
          <mesh position={[0, 0, -0.095]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0195, 0.0275, 0.042, 18]} />
            <meshLambertMaterial color="#252a32" />
          </mesh>

          {/* Metallic brushed head bezel ring */}
          <mesh position={[0, 0, -0.116]} raycast={noRaycast}>
            <torusGeometry args={[0.0268, 0.0028, 8, 20]} />
            <meshLambertMaterial color="#8c96a1" emissive="#1c2026" emissiveIntensity={0.22} />
          </mesh>

          {/* Recessed reflector collar */}
          <mesh position={[0, 0, -0.112]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.021, 0.0255, 0.008, 18]} />
            <meshLambertMaterial color="#464d56" />
          </mesh>

          {/* Glowing halogen glass lens face (darkens when OFF or SCARE_05) */}
          <mesh position={[0, 0, -0.115]} rotation={[0, Math.PI, 0]} raycast={noRaycast}>
            <circleGeometry args={[0.0245, 18]} />
            <meshBasicMaterial ref={lensMatRef} color="#fff3dc" toneMapped={false} />
          </mesh>

          {/* Subtle close-range volumetric beam haze cone */}
          <mesh
            ref={beamMeshRef}
            position={[0, 0, -0.34]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={noRaycast}
          >
            <coneGeometry args={[0.145, 0.44, 18, 1, true]} />
            <meshBasicMaterial
              ref={beamMatRef}
              color="#fff0d4"
              transparent
              opacity={0.042 * initialIntensity.lensEmissive}
              depthWrite={false}
              side={DoubleSide}
            />
          </mesh>

          {/* Hand palm, thumb, curled fingers, shirt cuff & dark detective sleeve */}
          <mesh position={[0.014, -0.004, 0.012]} rotation={[0.08, 0.12, -0.15]} raycast={noRaycast}>
            <boxGeometry args={[0.036, 0.044, 0.068]} />
            <meshLambertMaterial color="#9e7a62" />
          </mesh>
          <mesh position={[-0.012, 0.019, -0.016]} rotation={[-0.22, 0.18, 0.3]} raycast={noRaycast}>
            <boxGeometry args={[0.017, 0.016, 0.046]} />
            <meshLambertMaterial color="#a6836a" />
          </mesh>
          {([-0.012, 0.006, 0.024] as const).map((fz) => (
            <mesh key={fz} position={[-0.016, -0.016, fz]} rotation={[0, 0, 0.35]} raycast={noRaycast}>
              <boxGeometry args={[0.024, 0.015, 0.014]} />
              <meshLambertMaterial color="#8f6c55" />
            </mesh>
          ))}
          <mesh position={[0.022, -0.016, 0.068]} rotation={[Math.PI / 2 + 0.16, 0, -0.14]} raycast={noRaycast}>
            <cylinderGeometry args={[0.028, 0.032, 0.038, 12]} />
            <meshLambertMaterial color="#96735c" />
          </mesh>
          <mesh position={[0.028, -0.025, 0.095]} rotation={[Math.PI / 2 + 0.22, 0, -0.18]} raycast={noRaycast}>
            <cylinderGeometry args={[0.033, 0.036, 0.022, 12]} />
            <meshLambertMaterial color="#6e7379" />
          </mesh>
          <mesh position={[0.056, -0.062, 0.185]} rotation={[Math.PI / 2 + 0.28, 0, -0.22]} raycast={noRaycast}>
            <cylinderGeometry args={[0.037, 0.049, 0.18, 14]} />
            <meshLambertMaterial color="#23282e" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
