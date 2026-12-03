// The Flashback lighting (design "src/world/flashback", DD-17): applies the mode
// of `RoomLook.lights` at the step that sets it, with no fade in RD-M1 (the
// Reduce-effects fades are task 11.1). The mode table is in lightModes.ts.
// Not rendered in jsdom (no WebGL); the rules are tested there.
import '@react-three/fiber';
import { LIGHT_MODES, lightModeFor } from './lightModes';
import type { RoomLook } from './roomLook';

export type FlashbackLightsProps = { look: RoomLook };

export function FlashbackLights({ look }: FlashbackLightsProps) {
  const mode = lightModeFor(look.lights);
  if (mode === null) return null;
  const { ambient, point } = LIGHT_MODES[mode];
  return (
    <group name="flashback-lights" userData={{ lightMode: mode }}>
      <ambientLight color={ambient.color} intensity={ambient.intensity} />
      <pointLight position={[...point.position]} color={point.color} intensity={point.intensity} distance={9} decay={2} />
    </group>
  );
}
