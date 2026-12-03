// Where the 3D scare meshes sit, from layout.ts. Pure data, so a test checks
// them against the window without a renderer.
import { ROOM_BOUNDS, WINDOW } from '../room/layout';

// The lightning light stands in front of the window centre. The shadow is a dark
// strip on the curtain side of the window (the side the Flashback curtain hangs
// on), between the glass and the rain, so it stays inside the window's x and y
// extent.
const SHADOW_WIDTH = 0.4;
const SHADOW_HEIGHT = WINDOW.height - 0.1;
export const SCARE_ANCHORS = {
  lightning: { x: WINDOW.x, y: WINDOW.y, z: ROOM_BOUNDS.minZ + 0.5 },
  shadow: {
    x: WINDOW.x - WINDOW.width / 2 + 0.05 + SHADOW_WIDTH / 2,
    y: WINDOW.y,
    z: ROOM_BOUNDS.minZ + 0.028,
    width: SHADOW_WIDTH,
    height: SHADOW_HEIGHT,
  },
} as const;
