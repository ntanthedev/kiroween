// The Room and the Present-state dressing (design "Room blockout", "PresentProps", DD-13).
// Rendered inside the one <Canvas>. React Three Fiber components are not
// rendered in jsdom (no WebGL): the rules live in roomBlocks.ts and
// layout.ts, and the rendering is proven by the journeys.
import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useCallback, useEffect, useRef } from 'react';
import {
  Object3D,
  type AmbientLight,
  type InstancedMesh,
  type MeshBasicMaterial,
  type MeshLambertMaterial,
  type PointLight,
} from 'three';
import { getPreferences, type EngineState } from '../../engine';
import { PresentArtProps } from '../art/PresentArtProps';
import { RoomArchitectureArt } from '../art/RoomArchitectureArt';
import { FlashlightRig } from '../FlashlightRig';
import { useEngineSelector, useWorld } from '../hooks';
import { combinedTubeLevel, tubeScareSignal } from '../scares/tubeScare';
import { DESK, OBJ_ANCHORS, ROOM_BOUNDS, WINDOW } from './layout';
import type { Block } from './roomBlocks';
import {
  ambientLevels,
  lightLevelStep,
  PRESENT_BLOCKS,
  ROOM_BLOCKS,
  TUBE_LIGHT_AT,
} from './roomBlocks';

const noRaycast = (): void => undefined;

type MaterialRef = (id: string, material: MeshLambertMaterial | null) => void;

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
          <meshLambertMaterial
            ref={onMaterial === undefined ? undefined : (material) => onMaterial(block.id, material)}
            color={block.color}
            emissive={block.emissive ?? '#000000'}
            emissiveIntensity={block.emissiveIntensity ?? 0}
          />
        </mesh>
      ))}
    </>
  );
}

/** Outer shell slabs fully covered from inside the room by RoomArchitectureArt's 6 inner planes. */
const OCCLUDED_SHELL_IDS = new Set(['wall-west', 'wall-east', 'wall-north', 'wall-south', 'floor', 'ceiling']);
const ROOM_INNER_BLOCKS = ROOM_BLOCKS.filter((block) => !OCCLUDED_SHELL_IDS.has(block.id));

/** The shared Room geometry: skip the 6 fully occluded outer shell slabs so software WebGL avoids double-rasterizing full-viewport room walls. */
export function Room() {
  return (
    <group name="room">
      <RoomArchitectureArt />
      <Blocks blocks={ROOM_INNER_BLOCKS} />
    </group>
  );
}

export type PresentPropsProps = {
  /** false hides the whole dressing group, its lights included. */
  visible: boolean;
  /** 'dark' turns the Present lights out. */
  lighting: 'present' | 'dark';
};

// Light levels, tuned for Lau Chu Hoa flashlight-horror mood: deep dark room
// pierced by the player's warm handheld beam, a dying ceiling tube flicker,
// lightning flashes through the stormy window, and focused crimson laptop spill.
// 4 PointLights here (+1 in SceneScares + 1 SpotLight & 1 bounce PointLight in
// FlashlightRig = 7 local lights total, castShadow=false) for fast ANGLE compile.
const AMBIENT_COLOR = '#7f98bd';
const AMBIENT_BASE = 0.045;
const AMBIENT_LIGHTNING = 0.45;
const TUBE_COLOR = '#b8d0ff';
const TUBE_BASE = 1.1;
const PASSBOOK_KEY_COLOR = '#d2e3ff';
const PASSBOOK_KEY_BASE = 1.8;
const WINDOW_LIGHT_COLOR = '#cfe0ff';
const WINDOW_LIGHT_PEAK = 16;
const WINDOW_GLOW_BASE = 0.08;
const WINDOW_GLOW_LIGHTNING = 0.75;
const LAPTOP_LIGHT_BASE = 0.42;

const RAIN_COUNT = 180;
const RAIN_SPEED = 5.6; // m/s
const RAIN_THICKNESS = 0.0022;
const RAIN_TILT_RAD = 0.14; // ~8 deg storm wind slant
const RAIN_SIN = Math.sin(RAIN_TILT_RAD);
const RAIN_EDGE_PAD = 0.02;
const RAIN_X_PAD = 0.055;
const RAIN_MIN_Y = WINDOW.y - WINDOW.height / 2 + RAIN_EDGE_PAD;
const RAIN_MAX_Y = WINDOW.y + WINDOW.height / 2 - RAIN_EDGE_PAD;
const RAIN_MIN_X = WINDOW.x - WINDOW.width / 2 + RAIN_X_PAD;
const RAIN_SPAN_X = WINDOW.width - 2 * RAIN_X_PAD;

function hash01(seed: number): number {
  let x = (seed | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 4294967296;
}

const RAIN_SEEDS = Array.from({ length: RAIN_COUNT }, (_, index) => {
  const length = 0.18 + hash01(index * 5 + 11) * 0.26; // 0.18m..0.44m
  return {
    x: RAIN_MIN_X + hash01(index * 5 + 3) * RAIN_SPAN_X,
    z: ROOM_BOUNDS.minZ + (index % 2 === 0 ? 0.026 : 0.03), // two depths in [minZ+0.025..0.031]
    phase: hash01(index * 5 + 7),
    length,
    speed: RAIN_SPEED * (0.9 + 0.2 * hash01(index * 5 + 17)),
  };
});

const EMISSIVE_BASE = new Map(
  PRESENT_BLOCKS.flatMap((block) => (block.emissive === undefined ? [] : [[block.id, block.emissiveIntensity ?? 1] as const])),
);

const selectReduceEffects = (state: EngineState) => getPreferences(state).reduceEffects;

const rainDummy = new Object3D();

function updateWindowRain(streaks: InstancedMesh | null, elapsedS: number): void {
  if (streaks === null) return;
  const visibleHeight = RAIN_MAX_Y - RAIN_MIN_Y;
  for (let index = 0; index < RAIN_SEEDS.length; index += 1) {
    const seed = RAIN_SEEDS[index]!;
    const travelRange = visibleHeight + seed.length;
    const raw = (seed.phase * travelRange + elapsedS * seed.speed) % travelRange;
    const centerY = RAIN_MAX_Y + seed.length / 2 - raw;
    const clampedTop = Math.min(RAIN_MAX_Y, centerY + seed.length / 2);
    const clampedBottom = Math.max(RAIN_MIN_Y, centerY - seed.length / 2);
    const visibleLen = clampedTop - clampedBottom;
    if (visibleLen <= 0.004) {
      rainDummy.position.set(seed.x, WINDOW.y, seed.z);
      rainDummy.rotation.set(0, 0, RAIN_TILT_RAD);
      rainDummy.scale.set(0, 0, 0);
    } else {
      const xOffset = (((seed.x - RAIN_MIN_X - raw * RAIN_SIN) % RAIN_SPAN_X) + RAIN_SPAN_X) % RAIN_SPAN_X;
      rainDummy.position.set(RAIN_MIN_X + xOffset, (clampedTop + clampedBottom) / 2, seed.z);
      rainDummy.rotation.set(0, 0, RAIN_TILT_RAD);
      rainDummy.scale.set(1, visibleLen, 1);
    }
    rainDummy.updateMatrix();
    streaks.setMatrixAt(index, rainDummy.matrix);
  }
  streaks.instanceMatrix.needsUpdate = true;
}

export function PresentProps({ visible, lighting }: PresentPropsProps) {
  const { store, channel } = useWorld();
  const reduceEffects = useEngineSelector(store, selectReduceEffects);
  const lit = lighting === 'present';
  const clock = useRef({ elapsedS: 0, level: lit ? 1 : 0 });
  const materials = useRef(new Map<string, MeshLambertMaterial>());
  const ambient = useRef<AmbientLight>(null);
  const tube = useRef<PointLight>(null);
  const passbookKey = useRef<PointLight>(null);
  const windowLight = useRef<PointLight>(null);
  const laptopLight = useRef<PointLight>(null);
  const windowGlow = useRef<MeshBasicMaterial>(null);
  const rain = useRef<InstancedMesh>(null);
  const rainMaterial = useRef<MeshBasicMaterial>(null);

  const onMaterial = useCallback<MaterialRef>((id, material) => {
    if (material === null) materials.current.delete(id);
    else materials.current.set(id, material);
  }, []);

  useEffect(() => {
    updateWindowRain(rain.current, clock.current.elapsedS);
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
    if (passbookKey.current) passbookKey.current.intensity = PASSBOOK_KEY_BASE * tubeLevel * level;
    if (windowLight.current) windowLight.current.intensity = WINDOW_LIGHT_PEAK * lightning * level;
    if (laptopLight.current) laptopLight.current.intensity = LAPTOP_LIGHT_BASE * level;
    if (windowGlow.current) windowGlow.current.opacity = (WINDOW_GLOW_BASE + WINDOW_GLOW_LIGHTNING * lightning) * level;
    for (const [id, material] of materials.current) {
      const base = EMISSIVE_BASE.get(id);
      if (base !== undefined) material.emissiveIntensity = base * level * (id === 'ceiling-tube' ? tubeLevel : 1);
    }

    updateWindowRain(rain.current, state.elapsedS);
    if (rainMaterial.current) rainMaterial.current.opacity = (0.48 + 0.22 * lightning) * level;
  });

  const laptop = OBJ_ANCHORS.OBJ_04;
  const passbook = OBJ_ANCHORS.OBJ_01;
  return (
    <>
      {visible ? <fog attach="fog" args={['#040608', 1.8, 7.5]} /> : null}
      <group name="present-props" visible={visible}>
        <ambientLight ref={ambient} color={AMBIENT_COLOR} intensity={lit ? AMBIENT_BASE : 0} />
        <pointLight
          ref={tube}
          position={[TUBE_LIGHT_AT[0], TUBE_LIGHT_AT[1] - 0.1, TUBE_LIGHT_AT[2]]}
          color={TUBE_COLOR}
          intensity={lit ? TUBE_BASE : 0}
          distance={7.5}
          decay={2}
        />
        <pointLight
          ref={passbookKey}
          name="present-passbook-key"
          position={[passbook.x + 0.04, DESK.box.maxY + 0.72, passbook.z + 0.14]}
          color={PASSBOOK_KEY_COLOR}
          intensity={lit ? PASSBOOK_KEY_BASE : 0}
          distance={2.1}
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
          position={[laptop.x + 0.09, DESK.box.maxY + 0.14, laptop.z + 0.12]}
          color="#ff2a3a"
          intensity={lit ? LAPTOP_LIGHT_BASE : 0}
          distance={0.9}
          decay={2}
        />
        <FlashlightRig lit={lit} />
        <Blocks blocks={PRESENT_BLOCKS} onMaterial={onMaterial} />
        <PresentArtProps />
        <mesh name="window-glow" position={[WINDOW.x, WINDOW.y, ROOM_BOUNDS.minZ + 0.025]} raycast={noRaycast}>
          <planeGeometry args={[WINDOW.width, WINDOW.height]} />
          <meshBasicMaterial
            ref={windowGlow}
            color={WINDOW_LIGHT_COLOR}
            transparent
            opacity={lit ? WINDOW_GLOW_BASE : 0}
            depthWrite={false}
          />
        </mesh>
        <instancedMesh
          ref={rain}
          name="window-rain"
          args={[undefined, undefined, RAIN_COUNT]}
          frustumCulled={false}
          raycast={noRaycast}
        >
          <boxGeometry args={[RAIN_THICKNESS, 1, RAIN_THICKNESS]} />
          <meshBasicMaterial ref={rainMaterial} color="#a9c0e0" transparent opacity={lit ? 0.48 : 0} depthWrite={false} />
        </instancedMesh>
      </group>
    </>
  );
}
