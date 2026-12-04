// The Flashback lighting (design "src/world/flashback", DD-17): applies the mode
// of `RoomLook.lights` at the step that sets it: warm tungsten at 23:15 Beats 1-2
// (and Beat 3 intro) shifting to oppressive cold red from Beat 3 `frozen` through
// Beat 4 and the Consequence. Kept lean (<= 3 PointLights) for fast shader compile.
import '@react-three/fiber';
import { DESK } from '../room/layout';
import { LIGHT_MODES, lightModeFor } from './lightModes';
import type { RoomLook } from './roomLook';

export type FlashbackLightsProps = { look: RoomLook };

export function FlashbackLights({ look }: FlashbackLightsProps) {
  const mode = lightModeFor(look.lights);
  if (mode === null) return null;
  const { ambient, point } = LIGHT_MODES[mode];

  const fogColor = mode === 'warmDim' ? '#120d08' : mode === 'coldRed' ? '#120407' : '#05070b';
  const laptopSpillColor =
    look.laptop === 'greenProfit' ? '#27c46a' : look.laptop === 'redFrozen' ? '#ff283a' : '#c42a35';
  const laptopSpillIntensity = mode === 'dark' ? 0 : look.laptop === 'redFrozen' ? 0.65 : 0.38;

  return (
    <>
      <fog attach="fog" args={[fogColor, 2.8, 8.8]} />
      <group name="flashback-lights" userData={{ lightMode: mode }}>
        <ambientLight color={ambient.color} intensity={ambient.intensity * 0.62} />
        <pointLight
          position={[...point.position]}
          color={point.color}
          intensity={point.intensity * 0.78}
          distance={8.5}
          decay={2}
        />
        {mode === 'warmDim' ? (
          <pointLight
            name="fb-tungsten-desk-fill"
            position={[-1.18, DESK.box.maxY + 0.62, -0.92]}
            color="#ffbf75"
            intensity={3.2}
            distance={2.4}
            decay={2}
          />
        ) : null}
        {mode === 'coldRed' ? (
          <pointLight
            name="fb-cold-red-desk-key"
            position={[-0.95, DESK.box.maxY + 0.58, -0.88]}
            color="#ff1e38"
            intensity={3.6}
            distance={2.6}
            decay={2}
          />
        ) : null}
        <pointLight
          name="fb-laptop-spill"
          position={[-0.65, DESK.box.maxY + 0.16, -0.88]}
          color={laptopSpillColor}
          intensity={laptopSpillIntensity}
          distance={0.95}
          decay={2}
        />
      </group>
    </>
  );
}
