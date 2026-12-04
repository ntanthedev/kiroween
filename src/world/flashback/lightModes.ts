// The three Flashback lighting modes (design "src/world/flashback",
// `FlashbackLights.tsx`, R3.1, R4.4, R4.5, R8.2, R18.2), pure fade math
// (`lightLevelAt`), and the mapping from `RoomLook.lights`.
// Pure data and math: no React or Three import.
import type { SequenceKind } from '../../interaction/presentationContract';
import { variantOf } from '../../presentation/effects';
import { SEQUENCES } from '../../presentation/sequences';
import type { RoomLook } from './roomLook';

export type LightMode = 'dark' | 'warmDim' | 'coldRed';

export type LightSetting = {
  ambient: { color: string; intensity: number };
  point: { color: string; intensity: number; position: readonly [number, number, number] };
};

export type AuxLightLevels = {
  readonly tungstenFillIntensity: number;
  readonly coldRedKeyIntensity: number;
  readonly laptopSpillIntensity: number;
  readonly laptopSpillColor: string;
  readonly fogColor: string;
};

export type LightLevel = LightSetting & {
  /** Normalized fade progress in [0, 1]. */
  readonly progress: number;
  /** Auxiliary desk lights and fog scaled synchronously with primary lights. */
  readonly aux: AuxLightLevels;
};

const DESK_LIGHT_POSITION = [-1.1, 2.0, -0.2] as const;

/** Display scaling applied to the primary ambient and point lights in `FlashbackLights`. */
export const AMBIENT_DISPLAY_SCALE = 0.62;
export const POINT_DISPLAY_SCALE = 0.78;

/**
 * `dark`: the Room is dark from `cut` to `relight`. `warmDim`: dim warm yellow,
 * Beats 1 and 2 and Beat 3 before `frozen`. `coldRed`: cold red, from Beat 3
 * `frozen` through Beat 4 and the Consequence. The lit modes stay bright enough
 * to read the Desk and laptop; the screens glow on their own (flashbackBlocks).
 */
export const LIGHT_MODES: Readonly<Record<LightMode, LightSetting>> = {
  dark: {
    ambient: { color: '#0b0d14', intensity: 0.05 },
    point: { color: '#0b0d14', intensity: 0, position: DESK_LIGHT_POSITION },
  },
  warmDim: {
    ambient: { color: '#ffd9a0', intensity: 0.7 },
    point: { color: '#ffb35c', intensity: 22, position: DESK_LIGHT_POSITION },
  },
  coldRed: {
    ambient: { color: '#b02a3c', intensity: 0.6 },
    point: { color: '#ff2f48', intensity: 24, position: DESK_LIGHT_POSITION },
  },
};

/** Auxiliary desk fill/key, laptop spill and fog targets per Flashback light mode. */
export const AUX_LIGHT_MODES: Readonly<Record<LightMode, AuxLightLevels>> = {
  dark: {
    tungstenFillIntensity: 0,
    coldRedKeyIntensity: 0,
    laptopSpillIntensity: 0,
    laptopSpillColor: '#27c46a',
    fogColor: '#05070b',
  },
  warmDim: {
    tungstenFillIntensity: 3.2,
    coldRedKeyIntensity: 0,
    laptopSpillIntensity: 0.38,
    laptopSpillColor: '#27c46a',
    fogColor: '#120d08',
  },
  coldRed: {
    tungstenFillIntensity: 0,
    coldRedKeyIntensity: 3.6,
    laptopSpillIntensity: 0.65,
    laptopSpillColor: '#ff283a',
    fogColor: '#120407',
  },
};

function stepOffsetMs(kind: SequenceKind, stepId: string): number {
  const step = SEQUENCES[kind].steps.find((entry) => entry.id === stepId);
  if (step === undefined) throw new Error(`Missing step ${kind}.${stepId} in SEQUENCES`);
  return step.atMs;
}

/** Trigger offset of `rewind.relight` (`dark` -> `warmDim`), read from `SEQUENCES`. */
export const RELIGHT_AT_MS = stepOffsetMs('rewind', 'relight');
/** Trigger offset of `beat3.frozen` (`warmDim` -> `coldRed`), read from `SEQUENCES`. */
export const FROZEN_AT_MS = stepOffsetMs('beat3', 'frozen');
/** Minimum Reduce-effects fade duration required by R18.2 (0.5 s). */
export const MIN_REDUCED_LIGHT_FADE_MS = 500;

/**
 * The mode for a `RoomLook.lights` value. `present` returns `null`: those lights
 * belong to investigation-room's `PresentProps`, so the Flashback lights add none.
 */
export function lightModeFor(lights: RoomLook['lights']): LightMode | null {
  switch (lights) {
    case 'dark':
      return 'dark';
    case 'warmDim':
      return 'warmDim';
    case 'coldRed':
      return 'coldRed';
    case 'present':
      return null;
  }
}

/**
 * Fade duration for Flashback light transitions, taken from the effect catalogue
 * (`variantOf('rewindLightCut', reduceEffects).fadeMs`). Full mode switches
 * immediately (`0 ms`); Reduce effects fades over at least 500 ms (`600 ms`).
 */
export function lightFadeDurationMs(reduceEffects: boolean): number {
  const fadeMs = variantOf('rewindLightCut', reduceEffects).fadeMs;
  if (reduceEffects) return Math.max(MIN_REDUCED_LIGHT_FADE_MS, fadeMs ?? 600);
  return fadeMs ?? 0;
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function lerpHex(fromHex: string, toHex: string, t: number): string {
  if (t <= 0) return fromHex;
  if (t >= 1) return toHex;
  const byteAt = (hex: string, offset: number) => parseInt(hex.slice(offset, offset + 2), 16);
  const blend = (offset: number) =>
    Math.round(lerp(byteAt(fromHex, offset), byteAt(toHex, offset), t))
      .toString(16)
      .padStart(2, '0');
  return `#${blend(1)}${blend(3)}${blend(5)}`;
}

/**
 * Interpolates primary and auxiliary Flashback light settings monotonically from
 * `from` to `to` over `durationMs`, given `elapsedSinceStepMs` of presentation
 * time since the trigger step. When `durationMs <= 0` or `from === to`, returns
 * `to` immediately (`progress: 1`).
 */
export function lightLevelAt(
  from: LightMode,
  to: LightMode,
  elapsedSinceStepMs: number,
  durationMs: number,
): LightLevel {
  const target = LIGHT_MODES[to];
  const targetAux = AUX_LIGHT_MODES[to];
  if (from === to || !Number.isFinite(durationMs) || durationMs <= 0) {
    return {
      ambient: { ...target.ambient },
      point: { ...target.point, position: target.point.position },
      progress: 1,
      aux: { ...targetAux },
    };
  }
  const t = !Number.isFinite(elapsedSinceStepMs) || elapsedSinceStepMs <= 0
    ? 0
    : elapsedSinceStepMs >= durationMs
      ? 1
      : elapsedSinceStepMs / durationMs;

  const start = LIGHT_MODES[from];
  const startAux = AUX_LIGHT_MODES[from];
  return {
    ambient: {
      color: lerpHex(start.ambient.color, target.ambient.color, t),
      intensity: lerp(start.ambient.intensity, target.ambient.intensity, t),
    },
    point: {
      color: lerpHex(start.point.color, target.point.color, t),
      intensity: lerp(start.point.intensity, target.point.intensity, t),
      position: target.point.position,
    },
    progress: t,
    aux: {
      tungstenFillIntensity: lerp(startAux.tungstenFillIntensity, targetAux.tungstenFillIntensity, t),
      coldRedKeyIntensity: lerp(startAux.coldRedKeyIntensity, targetAux.coldRedKeyIntensity, t),
      laptopSpillIntensity: lerp(startAux.laptopSpillIntensity, targetAux.laptopSpillIntensity, t),
      laptopSpillColor: lerpHex(startAux.laptopSpillColor, targetAux.laptopSpillColor, t),
      fogColor: lerpHex(startAux.fogColor, targetAux.fogColor, t),
    },
  };
}

/**
 * Live Flashback light state for the current `mode`, active sequence `kind`,
 * presentation-clock `elapsedMs`, and `reduceEffects` preference.
 * Both variants start their transition at the exact same trigger steps
 * (`rewind.relight` for `dark -> warmDim`, `beat3.frozen` for `warmDim -> coldRed`)
 * and freeze automatically while `presentationClock` is held.
 */
export function flashbackLightStateFor(
  mode: LightMode,
  kind: SequenceKind | null,
  elapsedMs: number,
  reduceEffects: boolean,
): LightLevel {
  const durationMs = lightFadeDurationMs(reduceEffects);
  if (mode === 'warmDim' && kind === 'rewind') {
    return lightLevelAt('dark', 'warmDim', elapsedMs - RELIGHT_AT_MS, durationMs);
  }
  if (mode === 'coldRed' && kind === 'beat3') {
    return lightLevelAt('warmDim', 'coldRed', elapsedMs - FROZEN_AT_MS, durationMs);
  }
  return lightLevelAt(mode, mode, 0, durationMs);
}
