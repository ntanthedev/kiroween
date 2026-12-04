// Case #02 ACT1/ACT2 3D room dressing inside <Canvas> using the shared Room +
// OBJ_ANCHORS from layout.ts. Keeps all state reads behind Case02 selectors and
// stays within the <= 4 PointLights / 0 SpotLights WebGL budget.
import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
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
  type InstancedMesh,
  type MeshBasicMaterial,
  type MeshLambertMaterial,
  type PointLight,
} from 'three';
import {
  getCase02Preferences,
  type Case02State,
  type Case02Store,
} from '../../engine/case02';
import type { InteractionChannel } from '../../interaction/channel';
import { WorldContext } from '../hooks';
import { ROOM_BOUNDS, WINDOW } from '../room/layout';
import type { Block } from '../room/roomBlocks';
import {
  CASE02_LIGHT_POSITIONS,
  CASE02_PRESENT_BLOCKS,
  CASE02_RAIN,
  CASE02_RECEIPTS_BLOCKS,
  case02PresentLevelStep,
  case02PresentLighting,
  case02RainSeed,
} from './case02Blocks';

const noRaycast = (): void => undefined;
const NOOP_SUBSCRIBE = (): (() => void) => () => {};
const selectReduceEffects = (state: Case02State): boolean => getCase02Preferences(state).reduceEffects;

function useOptionalCase02ReduceEffects(case02Store?: Case02Store): boolean {
  const cache = useRef<{ state: Case02State; value: boolean } | null>(null);
  const subscribe = case02Store === undefined ? NOOP_SUBSCRIBE : case02Store.subscribe;
  const getSnapshot = (): boolean => {
    if (case02Store === undefined) return false;
    const state = case02Store.getState();
    const hit = cache.current;
    if (hit !== null && hit.state === state) return hit.value;
    const value = selectReduceEffects(state);
    cache.current = { state, value };
    return value;
  };
  return useSyncExternalStore(subscribe, getSnapshot);
}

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

const EMISSIVE_BASE = new Map(
  CASE02_PRESENT_BLOCKS.flatMap((block) =>
    block.emissive === undefined ? [] : [[block.id, block.emissiveIntensity ?? 1] as const],
  ),
);

export type Case02PresentPropsProps = {
  case02Store?: Case02Store;
  channel?: InteractionChannel;
  visible?: boolean;
  lighting?: 'present' | 'dark';
};

export function Case02PresentProps({
  case02Store,
  channel,
  visible = true,
  lighting = 'present',
}: Case02PresentPropsProps) {
  const world = useContext(WorldContext);
  const activeChannel = channel ?? world?.channel ?? null;
  const reduceEffects = useOptionalCase02ReduceEffects(case02Store);
  const lit = lighting === 'present';

  const clock = useRef({ elapsedS: 0, level: lit ? 1 : 0 });
  const materials = useRef(new Map<string, MeshLambertMaterial>());
  const ambientRef = useRef<AmbientLight>(null);
  const studyLampRef = useRef<PointLight>(null);
  const overheadRef = useRef<PointLight>(null);
  const monitorLightRef = useRef<PointLight>(null);
  const windowLightRef = useRef<PointLight>(null);
  const windowGlowRef = useRef<MeshBasicMaterial>(null);
  const rainRef = useRef<InstancedMesh>(null);
  const rainMaterialRef = useRef<MeshBasicMaterial>(null);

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
    placeRain(0);
  }, [placeRain]);

  useFrame((_, delta) => {
    const paused = activeChannel?.presentationContract.getPauseOpen() ?? false;
    const currentReduce =
      case02Store === undefined
        ? reduceEffects
        : getCase02Preferences(case02Store.getState()).reduceEffects;
    const deltaS = Math.min(Math.max(delta, 0), 0.1);
    const state = clock.current;
    if (!paused) state.elapsedS += deltaS;
    state.level = case02PresentLevelStep(state.level, lit, deltaS, currentReduce, paused);

    const light = case02PresentLighting(state.elapsedS, state.level, currentReduce);
    if (ambientRef.current !== null) {
      ambientRef.current.color.set(light.ambientColor);
      ambientRef.current.intensity = light.ambientIntensity;
    }
    if (studyLampRef.current !== null) {
      studyLampRef.current.color.set(light.studyLampColor);
      studyLampRef.current.intensity = light.studyLampIntensity;
    }
    if (overheadRef.current !== null) {
      overheadRef.current.color.set(light.overheadColor);
      overheadRef.current.intensity = light.overheadIntensity;
    }
    if (monitorLightRef.current !== null) {
      monitorLightRef.current.color.set(light.monitorLightColor);
      monitorLightRef.current.intensity = light.monitorLightIntensity;
    }
    if (windowLightRef.current !== null) {
      windowLightRef.current.color.set(light.windowLightColor);
      windowLightRef.current.intensity = light.windowLightIntensity;
    }
    if (windowGlowRef.current !== null) {
      windowGlowRef.current.opacity = light.windowGlowOpacity;
    }
    for (const [id, material] of materials.current) {
      const base = EMISSIVE_BASE.get(id);
      if (base === undefined) continue;
      if (id.includes('monitor-')) {
        material.emissiveIntensity = base * light.monitorEmissiveIntensity;
      } else {
        material.emissiveIntensity = base * state.level;
      }
    }

    placeRain(state.elapsedS);
    if (rainMaterialRef.current !== null) {
      rainMaterialRef.current.opacity = CASE02_RAIN.opacity * state.level;
    }
  });

  const initialLight = case02PresentLighting(0, lit ? 1 : 0, reduceEffects);

  return (
    <>
      {visible ? <fog attach="fog" args={['#090d14', 3.0, 9.2]} /> : null}
      <group name="case02-present-props" visible={visible}>
        <ambientLight
          ref={ambientRef}
          color={initialLight.ambientColor}
          intensity={initialLight.ambientIntensity}
        />
        <pointLight
          ref={studyLampRef}
          name="case02-study-lamp-light"
          position={[...CASE02_LIGHT_POSITIONS.studyLamp]}
          color={initialLight.studyLampColor}
          intensity={initialLight.studyLampIntensity}
          distance={3.6}
          decay={2}
        />
        <pointLight
          ref={overheadRef}
          name="case02-overhead-light"
          position={[...CASE02_LIGHT_POSITIONS.overhead]}
          color={initialLight.overheadColor}
          intensity={initialLight.overheadIntensity}
          distance={7.5}
          decay={2}
        />
        <pointLight
          ref={monitorLightRef}
          name="case02-monitor-alert-light"
          position={[...CASE02_LIGHT_POSITIONS.monitorGlow]}
          color={initialLight.monitorLightColor}
          intensity={initialLight.monitorLightIntensity}
          distance={1.6}
          decay={2}
        />
        <pointLight
          ref={windowLightRef}
          name="case02-window-rain-light"
          position={[...CASE02_LIGHT_POSITIONS.windowRain]}
          color={initialLight.windowLightColor}
          intensity={initialLight.windowLightIntensity}
          distance={5.5}
          decay={2}
        />

        <Case02Blocks blocks={CASE02_PRESENT_BLOCKS} onMaterial={onMaterial} />
        <group name="case02-receipts" visible>
          <Case02Blocks blocks={CASE02_RECEIPTS_BLOCKS} />
        </group>

        <mesh
          name="case02-window-glow"
          position={[WINDOW.x, WINDOW.y, ROOM_BOUNDS.minZ + 0.025]}
          raycast={noRaycast}
        >
          <planeGeometry args={[WINDOW.width, WINDOW.height]} />
          <meshBasicMaterial
            ref={windowGlowRef}
            color={initialLight.windowLightColor}
            transparent
            opacity={initialLight.windowGlowOpacity}
            depthWrite={false}
          />
        </mesh>

        <instancedMesh
          ref={rainRef}
          name="case02-window-rain"
          args={[undefined, undefined, CASE02_RAIN.streaks]}
          frustumCulled={false}
          raycast={noRaycast}
        >
          <boxGeometry
            args={[CASE02_RAIN.streakWidth, CASE02_RAIN.streakLength, CASE02_RAIN.streakWidth]}
          />
          <meshBasicMaterial
            ref={rainMaterialRef}
            color={CASE02_RAIN.color}
            transparent
            opacity={CASE02_RAIN.opacity * (lit ? 1 : 0)}
            depthWrite={false}
          />
        </instancedMesh>
      </group>
    </>
  );
}
