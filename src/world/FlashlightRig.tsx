// First-person handheld flashlight rig (mounted inside <PresentProps />).
// Renders one warm halogen SpotLight (castShadow=false), one subtle bounce
// PointLight, and a detailed handheld flashlight + cuffed sleeve/hand viewmodel
// in the bottom-right foreground. Every mesh sets raycast={noRaycast}.
import '@react-three/fiber';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  Color,
  Object3D,
  type Group,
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

const LENS_ON_COLOR = new Color('#ffebca');
const LENS_OFF_COLOR = new Color('#11151b');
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
            <meshLambertMaterial color="#181c21" />
          </mesh>

          {/* Ribbed rubber grip rings */}
          {([-0.042, -0.022, -0.002, 0.018] as const).map((rz) => (
            <mesh key={rz} position={[0, 0, rz]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
              <cylinderGeometry args={[0.0196, 0.0196, 0.008, 16]} />
              <meshLambertMaterial color="#0d1014" />
            </mesh>
          ))}

          {/* Tail cap & power switch nub */}
          <mesh position={[0, 0, 0.074]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0198, 0.0192, 0.02, 16]} />
            <meshLambertMaterial color="#20252d" />
          </mesh>
          <mesh position={[0, 0.02, -0.052]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0048, 0.0052, 0.006, 10]} />
            <meshLambertMaterial color="#5c2622" />
          </mesh>

          {/* Flared dark gunmetal lamp head */}
          <mesh position={[0, 0, -0.095]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0195, 0.0275, 0.042, 18]} />
            <meshLambertMaterial color="#1e2329" />
          </mesh>

          {/* Dark gunmetal bezel ring */}
          <mesh position={[0, 0, -0.116]} raycast={noRaycast}>
            <torusGeometry args={[0.0268, 0.0028, 8, 20]} />
            <meshLambertMaterial color="#4a535e" emissive="#0f1318" emissiveIntensity={0.12} />
          </mesh>

          {/* Recessed reflector collar */}
          <mesh position={[0, 0, -0.112]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.021, 0.0255, 0.008, 18]} />
            <meshLambertMaterial color="#2b3139" />
          </mesh>

          {/* Glowing halogen glass lens face (darkens when OFF or SCARE_05) */}
          <mesh position={[0, 0, -0.115]} rotation={[0, Math.PI, 0]} raycast={noRaycast}>
            <circleGeometry args={[0.0245, 18]} />
            <meshBasicMaterial ref={lensMatRef} color="#ffebca" toneMapped={false} />
          </mesh>

          {/* Hand palm, thumb, slender rounded fingers, wrist, shirt cuff & dark detective sleeve */}
          <mesh position={[0.014, -0.005, 0.022]} scale={[0.85, 0.72, 1.35]} raycast={noRaycast}>
            <sphereGeometry args={[0.024, 12, 10]} />
            <meshLambertMaterial color="#7d5d4a" />
          </mesh>
          <mesh position={[0.013, -0.006, 0.016]} rotation={[Math.PI / 2 + 0.08, 0, -0.12]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0185, 0.0205, 0.066, 12]} />
            <meshLambertMaterial color="#6c4f3e" />
          </mesh>
          {/* Rounded thumb resting smoothly along the upper-left grip */}
          <mesh position={[-0.009, 0.016, -0.008]} rotation={[Math.PI / 2 - 0.16, 0.24, 0.22]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0068, 0.0082, 0.03, 10]} />
            <meshLambertMaterial color="#7d5d4a" />
          </mesh>
          <mesh position={[-0.013, 0.018, -0.022]} raycast={noRaycast}>
            <sphereGeometry args={[0.0068, 10, 8]} />
            <meshLambertMaterial color="#7d5d4a" />
          </mesh>
          {/* Three slender rounded fingers wrapped cleanly around the barrel */}
          {([-0.014, 0.004, 0.022] as const).map((fz) => (
            <group key={fz}>
              <mesh position={[-0.015, 0.008, fz]} raycast={noRaycast}>
                <sphereGeometry args={[0.007, 10, 8]} />
                <meshLambertMaterial color="#7d5d4a" />
              </mesh>
              <mesh position={[-0.018, -0.004, fz]} rotation={[0, 0, 0.34]} raycast={noRaycast}>
                <cylinderGeometry args={[0.0066, 0.007, 0.025, 10]} />
                <meshLambertMaterial color="#7d5d4a" />
              </mesh>
              <mesh position={[-0.009, -0.018, fz]} rotation={[0, 0, 1.24]} raycast={noRaycast}>
                <cylinderGeometry args={[0.0058, 0.0066, 0.018, 10]} />
                <meshLambertMaterial color="#6c4f3e" />
              </mesh>
            </group>
          ))}
          <mesh position={[0.02, -0.015, 0.068]} rotation={[Math.PI / 2 + 0.16, 0, -0.14]} raycast={noRaycast}>
            <cylinderGeometry args={[0.025, 0.029, 0.04, 12]} />
            <meshLambertMaterial color="#6c4f3e" />
          </mesh>
          <mesh position={[0.026, -0.023, 0.095]} rotation={[Math.PI / 2 + 0.22, 0, -0.18]} raycast={noRaycast}>
            <cylinderGeometry args={[0.03, 0.033, 0.022, 12]} />
            <meshLambertMaterial color="#4a4f55" />
          </mesh>
          <mesh position={[0.054, -0.06, 0.185]} rotation={[Math.PI / 2 + 0.28, 0, -0.22]} raycast={noRaycast}>
            <cylinderGeometry args={[0.035, 0.046, 0.18, 14]} />
            <meshLambertMaterial color="#1b2026" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
