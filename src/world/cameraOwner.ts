// One camera owner per Phase (R7.6, D-10, DD-13): exactly one writer touches
// the Camera each frame. ACT1 and ACT2 belong to this spec's PlayerRig; ACT3
// to rewind-and-debrief's CameraRig; ACT4 holds the last still pose.
import type { Phase } from '../engine';

export type CameraOwner = 'player' | 'rewind' | 'none';

export function cameraOwner(phase: Phase): CameraOwner {
  switch (phase) {
    case 'ACT1':
    case 'ACT2':
      return 'player';
    case 'ACT3':
      return 'rewind';
    default:
      return 'none';
  }
}
