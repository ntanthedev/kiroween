// The Room and the Present-state dressing (design "Room blockout", "PresentProps", DD-13).
// Rendered inside the one <Canvas>. React Three Fiber components are not
// rendered in jsdom (no WebGL): the rules live in roomBlocks.ts and
// layout.ts, and the rendering is proven by the journeys.
import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useCallback, useRef } from 'react';
import {
  Object3D,
  type AmbientLight,
  type InstancedMesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
  type PointLight,
} from 'three';
import { getPreferences, type EngineState } from '../../engine';
import { useEngineSelector, useWorld } from '../hooks';
import { combinedTubeLevel, tubeScareSignal } from '../scares/tubeScare';
import { OBJ_ANCHORS, ROOM_BOUNDS, WINDOW } from './layout';
import type { Block } from './roomBlocks';
import {
  ambientLevels,
  lightLevelStep,
  PRESENT_BLOCKS,
  ROOM_BLOCKS,
  TUBE_LIGHT_AT,
} from './roomBlocks';

type MaterialRef = (id: string, material: MeshStandardMaterial | null) => void;

function Blocks({ blocks, onMaterial }: { blocks: readonly Block[]; onMaterial?: MaterialRef }) {
  return (
    <>
      {blocks.map((block) => (
        <mesh
          key={block.id}
          name={block.id}
          position={[...block.position]}
          rotation={block.rotation === undefined ? undefined : [...block.rotation]}
        >
          <boxGeometry args={[...block.size]} />
          <meshStandardMaterial
            ref={onMaterial === undefined ? undefined : (material) => onMaterial(block.id, material)}
            color={block.color}
            roughness={0.9}
            emissive={block.emissive ?? '#000000'}
            emissiveIntensity={block.emissiveIntensity ?? 0}
          />
        </mesh>
      ))}
    </>
  );
}

/** The shared Room geometry: walls, floor, ceiling, door, Desk, cabinet, side shelf, window and wall photo. */
export function Room() {
  return (
    <group name="room">
      <Blocks blocks={ROOM_BLOCKS} />
    </group>
  );
}

export type PresentPropsProps = {
  /** false hides the whole dressing group, its lights included. */
  visible: boolean;
  /** 'dark' turns the Present lights out. */
  lighting: 'present' | 'dark';
};

// Light levels, tuned so the Desk top and the paper on it stay readable and
// do not burn out to white under the tone mapping, while the corners stay dark.
const AMBIENT_COLOR = '#8fa6c9';
const AMBIENT_BASE = 0.7;
const AMBIENT_LIGHTNING = 0.45;
const TUBE_COLOR = '#b6ccff';
const TUBE_BASE = 16;
const WINDOW_LIGHT_COLOR = '#cfe0ff';
const WINDOW_LIGHT_PEAK = 16;
const WINDOW_GLOW_BASE = 0.1;
const WINDOW_GLOW_LIGHTNING = 0.75;
const LAPTOP_LIGHT_BASE = 1.1;

const RAIN_COUNT = 70;
const RAIN_SPEED = 2.4; // m/s
const RAIN_STREAK: readonly [number, number, number] = [0.006, 0.16, 0.004];
const RAIN_MARGIN = 0.1;
const RAIN_RANGE = WINDOW.height - 2 * RAIN_MARGIN;
const GOLDEN = 0.6180339887498949;
const fract = (value: number) => value - Math.floor(value);
const RAIN_SEEDS = Array.from({ length: RAIN_COUNT }, (_, index) => ({
  x: WINDOW.x - WINDOW.width / 2 + 0.04 + fract(index * GOLDEN) * (WINDOW.width - 0.08),
  phase: fract(index * 0.5698402909980532 + 0.31),
}));

const EMISSIVE_BASE = new Map(
  PRESENT_BLOCKS.flatMap((block) => (block.emissive === undefined ? [] : [[block.id, block.emissiveIntensity ?? 1] as const])),
);

const selectReduceEffects = (state: EngineState) => getPreferences(state).reduceEffects;

const rainDummy = new Object3D();

/**
 * The Present-state dressing (23:40): cold blue-grey lights with dark corners,
 * the toppled chair, the torn passbook and notebook on the Desk, the laptop
 * glowing red, the phone face down on the side shelf with light around its
 * edges, paper in the wastebasket, and rain with lightning at the window.
 * Reused by rewind-and-debrief (DD-13).
 *
 * Ambient lightning and the tube flicker follow `ambientLevels` (a fixed cycle,
 * at most three flashes a second); with Reduce effects on they become one
 * gradual change of at least 0.5 s at the same moments (R23.6, R23.13). This
 * is the Room's one ceiling tube: once SCARE_01 publishes a level through
 * `tubeScareSignal` the tube shows that level, so the ambient flicker no longer
 * restores it (R23.1).
 * `lighting: 'dark'` turns every light and glow off in that frame, or fades
 * them over 600 ms while Reduce effects is on, advancing only while the
 * Pause_Menu is closed.
 */
export function PresentProps({ visible, lighting }: PresentPropsProps) {
  const { store, channel } = useWorld();
  const reduceEffects = useEngineSelector(store, selectReduceEffects);
  const lit = lighting === 'present';
  const clock = useRef({ elapsedS: 0, level: lit ? 1 : 0 });
  const materials = useRef(new Map<string, MeshStandardMaterial>());
  const ambient = useRef<AmbientLight>(null);
  const tube = useRef<PointLight>(null);
  const windowLight = useRef<PointLight>(null);
  const laptopLight = useRef<PointLight>(null);
  const windowGlow = useRef<MeshBasicMaterial>(null);
  const rain = useRef<InstancedMesh>(null);
  const rainMaterial = useRef<MeshBasicMaterial>(null);

  const onMaterial = useCallback<MaterialRef>((id, material) => {
    if (material === null) materials.current.delete(id);
    else materials.current.set(id, material);
  }, []);

  useFrame((_, delta) => {
    const paused = channel.presentationContract.getPauseOpen();
    const deltaS = Math.min(delta, 0.1);
    const state = clock.current;
    if (!paused) state.elapsedS += deltaS;
    state.level = lightLevelStep(state.level, lit, deltaS, reduceEffects, paused);
    const level = state.level;
    tubeScareSignal.ambientS = state.elapsedS;
    const { lightning, tube: ambientTube } = ambientLevels(state.elapsedS, reduceEffects);
    const tubeLevel = combinedTubeLevel(ambientTube, tubeScareSignal.level);

    if (ambient.current) ambient.current.intensity = (AMBIENT_BASE + AMBIENT_LIGHTNING * lightning) * level;
    if (tube.current) tube.current.intensity = TUBE_BASE * tubeLevel * level;
    if (windowLight.current) windowLight.current.intensity = WINDOW_LIGHT_PEAK * lightning * level;
    if (laptopLight.current) laptopLight.current.intensity = LAPTOP_LIGHT_BASE * level;
    if (windowGlow.current) windowGlow.current.opacity = (WINDOW_GLOW_BASE + WINDOW_GLOW_LIGHTNING * lightning) * level;
    for (const [id, material] of materials.current) {
      const base = EMISSIVE_BASE.get(id);
      if (base !== undefined) material.emissiveIntensity = base * level * (id === 'ceiling-tube' ? tubeLevel : 1);
    }

    const streaks = rain.current;
    if (streaks) {
      const top = WINDOW.y + WINDOW.height / 2 - RAIN_MARGIN;
      RAIN_SEEDS.forEach((seed, index) => {
        const fall = (seed.phase * RAIN_RANGE + state.elapsedS * RAIN_SPEED) % RAIN_RANGE;
        rainDummy.position.set(seed.x, top - fall, ROOM_BOUNDS.minZ + 0.03);
        rainDummy.updateMatrix();
        streaks.setMatrixAt(index, rainDummy.matrix);
      });
      streaks.instanceMatrix.needsUpdate = true;
    }
    if (rainMaterial.current) rainMaterial.current.opacity = 0.5 * level;
  });

  const laptop = OBJ_ANCHORS.OBJ_04;
  return (
    <group name="present-props" visible={visible}>
      <ambientLight ref={ambient} color={AMBIENT_COLOR} intensity={lit ? AMBIENT_BASE : 0} />
      <pointLight
        ref={tube}
        position={[TUBE_LIGHT_AT[0], TUBE_LIGHT_AT[1] - 0.1, TUBE_LIGHT_AT[2]]}
        color={TUBE_COLOR}
        intensity={lit ? TUBE_BASE : 0}
        distance={8}
        decay={2}
      />
      <pointLight
        ref={windowLight}
        position={[WINDOW.x, WINDOW.y, ROOM_BOUNDS.minZ + 0.5]}
        color={WINDOW_LIGHT_COLOR}
        intensity={0}
        distance={7}
        decay={2}
      />
      <pointLight
        ref={laptopLight}
        position={[laptop.x, 1.0, laptop.z + 0.25]}
        color="#ff2a3a"
        intensity={lit ? LAPTOP_LIGHT_BASE : 0}
        distance={1.6}
        decay={2}
      />
      <Blocks blocks={PRESENT_BLOCKS} onMaterial={onMaterial} />
      <mesh name="window-glow" position={[WINDOW.x, WINDOW.y, ROOM_BOUNDS.minZ + 0.025]}>
        <planeGeometry args={[WINDOW.width, WINDOW.height]} />
        <meshBasicMaterial
          ref={windowGlow}
          color={WINDOW_LIGHT_COLOR}
          transparent
          opacity={lit ? WINDOW_GLOW_BASE : 0}
          depthWrite={false}
        />
      </mesh>
      <instancedMesh ref={rain} name="window-rain" args={[undefined, undefined, RAIN_COUNT]} frustumCulled={false}>
        <boxGeometry args={[...RAIN_STREAK]} />
        <meshBasicMaterial ref={rainMaterial} color="#9fb6d8" transparent opacity={lit ? 0.5 : 0} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
