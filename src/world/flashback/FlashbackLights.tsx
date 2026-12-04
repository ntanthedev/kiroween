// The Flashback lighting (design "src/world/flashback", DD-17, R3.1, R18.2):
// applies the mode of `RoomLook.lights` at the step that sets it — warm tungsten
// at 23:15 Beats 1-2 (and Beat 3 intro) shifting to oppressive cold red from
// Beat 3 `frozen` through Beat 4 and the Consequence. Under Reduce effects,
// `relight` (`dark -> warmDim`) and Beat 3 `frozen` (`warmDim -> coldRed`) fade
// smoothly over >= 500 ms advancing strictly by `presentationClock` (frozen on
// pause), scaling both primary and auxiliary lights synchronously.
import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { AmbientLight, Fog, PointLight } from 'three';
import { getPreferences, type EngineState } from '../../engine';
import type { PresentationClock } from '../../presentation/controller';
import { useEngineSelector, useWorld } from '../hooks';
import { DESK } from '../room/layout';
import {
  AMBIENT_DISPLAY_SCALE,
  POINT_DISPLAY_SCALE,
  flashbackLightStateFor,
  lightLevelAt,
  lightModeFor,
  type LightLevel,
  type LightMode,
} from './lightModes';
import type { RoomLook } from './roomLook';

export type FlashbackLightsProps = {
  look: RoomLook;
  presentationClock?: PresentationClock;
};

const selectReduceEffects = (state: EngineState): boolean => getPreferences(state).reduceEffects;

function computeLevel(
  mode: LightMode,
  presentationClock: PresentationClock | undefined,
  reduceEffects: boolean,
): LightLevel {
  if (presentationClock === undefined) {
    return lightLevelAt(mode, mode, 0, 0);
  }
  const current = presentationClock.current();
  return flashbackLightStateFor(mode, current?.kind ?? null, presentationClock.elapsedMs(), reduceEffects);
}

export function FlashbackLights({ look, presentationClock }: FlashbackLightsProps) {
  const { store } = useWorld();
  const reduceEffects = useEngineSelector(store, selectReduceEffects);
  const mode = lightModeFor(look.lights);

  const fogRef = useRef<Fog>(null);
  const ambientRef = useRef<AmbientLight>(null);
  const pointRef = useRef<PointLight>(null);
  const tungstenRef = useRef<PointLight>(null);
  const coldRedRef = useRef<PointLight>(null);
  const laptopSpillRef = useRef<PointLight>(null);

  const initialFogArgs = useMemo<[string, number, number]>(() => ['#05070b', 2.8, 8.8], []);

  const applyLevel = (level: LightLevel): void => {
    if (fogRef.current !== null) fogRef.current.color.set(level.aux.fogColor);
    if (ambientRef.current !== null) {
      ambientRef.current.color.set(level.ambient.color);
      ambientRef.current.intensity = level.ambient.intensity * AMBIENT_DISPLAY_SCALE;
    }
    if (pointRef.current !== null) {
      pointRef.current.color.set(level.point.color);
      pointRef.current.intensity = level.point.intensity * POINT_DISPLAY_SCALE;
    }
    if (tungstenRef.current !== null) {
      tungstenRef.current.intensity = level.aux.tungstenFillIntensity;
    }
    if (coldRedRef.current !== null) {
      coldRedRef.current.intensity = level.aux.coldRedKeyIntensity;
    }
    if (laptopSpillRef.current !== null) {
      laptopSpillRef.current.color.set(level.aux.laptopSpillColor);
      laptopSpillRef.current.intensity = level.aux.laptopSpillIntensity;
    }
  };

  useEffect(() => {
    if (mode === null) return;
    applyLevel(computeLevel(mode, presentationClock, reduceEffects));
  }, [mode, presentationClock, reduceEffects]);

  useFrame(() => {
    if (mode === null) return;
    const reduce = getPreferences(store.getState()).reduceEffects;
    applyLevel(computeLevel(mode, presentationClock, reduce));
  });

  if (mode === null) return null;
  const level = computeLevel(mode, presentationClock, reduceEffects);

  return (
    <>
      <fog ref={fogRef} attach="fog" args={initialFogArgs} />
      <group name="flashback-lights" userData={{ lightMode: mode }}>
        <ambientLight
          ref={ambientRef}
          color={level.ambient.color}
          intensity={level.ambient.intensity * AMBIENT_DISPLAY_SCALE}
        />
        <pointLight
          ref={pointRef}
          position={[...level.point.position]}
          color={level.point.color}
          intensity={level.point.intensity * POINT_DISPLAY_SCALE}
          distance={8.5}
          decay={2}
        />
        <pointLight
          ref={tungstenRef}
          name="fb-tungsten-desk-fill"
          position={[-1.18, DESK.box.maxY + 0.62, -0.92]}
          color="#ffbf75"
          intensity={level.aux.tungstenFillIntensity}
          distance={2.4}
          decay={2}
        />
        <pointLight
          ref={coldRedRef}
          name="fb-cold-red-desk-key"
          position={[-0.95, DESK.box.maxY + 0.58, -0.88]}
          color="#ff1e38"
          intensity={level.aux.coldRedKeyIntensity}
          distance={2.6}
          decay={2}
        />
        <pointLight
          ref={laptopSpillRef}
          name="fb-laptop-spill"
          position={[-0.65, DESK.box.maxY + 0.16, -0.88]}
          color={level.aux.laptopSpillColor}
          intensity={level.aux.laptopSpillIntensity}
          distance={0.95}
          decay={2}
        />
      </group>
    </>
  );
}
