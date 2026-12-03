// The three Flashback lighting modes (design "src/world/flashback",
// `FlashbackLights.tsx`, R4.4, R4.5, R8.2) and the mapping from `RoomLook.lights`.
// Pure data: no React or Three import. RD-M1 applies a mode at the step that
// sets it, with no fade; the Reduce-effects fades come with task 11.1.
import type { RoomLook } from './roomLook';

export type LightMode = 'dark' | 'warmDim' | 'coldRed';

export type LightSetting = {
  ambient: { color: string; intensity: number };
  point: { color: string; intensity: number; position: readonly [number, number, number] };
};

const DESK_LIGHT_POSITION = [-1.1, 2.0, -0.2] as const;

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
