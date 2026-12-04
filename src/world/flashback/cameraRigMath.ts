// The pure half of the camera rig (design "One camera writer per frame",
// `CameraRig.tsx`, R8.6, R18.4, R19.3). No React or Three import.
// `cameraRigFrame` decides the pose (including deterministic Beat 3 shake);
// the helpers around it keep the ease state and the presentation-time delta so
// that `CameraRig.tsx` only reads the clock, calls these and writes the Camera.
// The rig has no Player control (D-1).
import type { Phase } from '../../engine';
import type { SequenceKind, StepRef } from '../../interaction/presentationContract';
import { variantOf } from '../../presentation/effects';
import { SEQUENCES } from '../../presentation/sequences';
import { cameraOwner } from '../cameraOwner';
import type { CameraPose } from '../room/layout';
import {
  BEAT3_STEP_IDS,
  REWIND_STEP_IDS,
  type Beat3StepId,
  type RewindStepId,
  type RoomLook,
} from './roomLook';
import { FRAMING_EASE_MS, framingFor } from './seatFraming';

const DEG = Math.PI / 180;

function beat3FrozenAtMs(): number {
  const step = SEQUENCES.beat3.steps.find((entry) => entry.id === 'frozen');
  if (step === undefined) throw new Error('Missing beat3.frozen step in SEQUENCES');
  return step.atMs;
}

/** Beat 3 camera shake starts at `beat3.frozen` (2200 ms) and lasts 500 ms: `[2200, 2700)`. */
export const BEAT3_SHAKE_START_MS = beat3FrozenAtMs();
export const BEAT3_SHAKE_DURATION_MS = 500;
export const BEAT3_SHAKE_END_MS = BEAT3_SHAKE_START_MS + BEAT3_SHAKE_DURATION_MS;

export type CameraShakeOffset = {
  readonly dx: number;
  readonly dy: number;
  readonly yawDeg: number;
  readonly pitchDeg: number;
  readonly active: boolean;
};

export const ZERO_SHAKE: CameraShakeOffset = Object.freeze({
  dx: 0,
  dy: 0,
  yawDeg: 0,
  pitchDeg: 0,
  active: false,
});

export type RigShakeInput = {
  readonly kind: SequenceKind | null;
  readonly elapsedMs: number;
  readonly reduceEffects: boolean;
};

/**
 * Deterministic camera jitter for the Beat 3 `frozen` shock (R8.6, R18.4, R19.3).
 * Active strictly inside `[2200, 2700)` ms of `beat3` when Reduce effects is off;
 * strictly zero outside that window or under Reduce effects. Uses fixed harmonics
 * of presentation time (no `Math.random`), so it freezes cleanly while paused.
 */
export function beat3ShakeAt(
  kind: SequenceKind | null,
  elapsedMs: number,
  reduceEffects: boolean,
): CameraShakeOffset {
  if (kind !== 'beat3') return ZERO_SHAKE;
  if (variantOf('beat3Shake', reduceEffects).look !== 'canvasShake') return ZERO_SHAKE;
  if (!Number.isFinite(elapsedMs)) return ZERO_SHAKE;
  if (elapsedMs < BEAT3_SHAKE_START_MS || elapsedMs >= BEAT3_SHAKE_END_MS) return ZERO_SHAKE;

  const localMs = elapsedMs - BEAT3_SHAKE_START_MS;
  const env = 1 - localMs / BEAT3_SHAKE_DURATION_MS;
  const tau = (localMs / 1000) * 2 * Math.PI;
  return {
    dx: 0.018 * env * Math.cos(tau * 11),
    dy: 0.014 * env * (0.7 * Math.sin(tau * 17) + 0.3 * Math.cos(tau * 7)),
    yawDeg: 0.85 * env * Math.cos(tau * 13 + 0.4),
    pitchDeg: 0.65 * env * Math.sin(tau * 19 + 0.8),
    active: true,
  };
}

/** Progress 0..1 of an 800 ms ease after `elapsedMs` of presentation time (smoothstep). */
export function easeProgress(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
  if (elapsedMs >= FRAMING_EASE_MS) return 1;
  const s = elapsedMs / FRAMING_EASE_MS;
  return s * s * (3 - 2 * s);
}

/** `from` to `to` after `elapsedMs`. The yaw turns the short way round. */
export function easePose(from: CameraPose, to: CameraPose, elapsedMs: number): CameraPose {
  const t = easeProgress(elapsedMs);
  if (t <= 0) return { ...from };
  if (t >= 1) return { ...to };
  const yawDelta = ((((to.yawDeg - from.yawDeg) % 360) + 540) % 360) - 180;
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    z: from.z + (to.z - from.z) * t,
    yawDeg: from.yawDeg + yawDelta * t,
    pitchDeg: from.pitchDeg + (to.pitchDeg - from.pitchDeg) * t,
  };
}

/**
 * The pose the Camera takes this frame, or `null` when `cameraOwner(phase)`
 * does not name the rig (ACT1 and ACT2 belong to PlayerRig, ACT4 to nobody).
 * `from` is the pose the current move starts at:
 * - Present variant (before the rewind `switch`): the pose PlayerRig left, held as it is.
 *   `null` here means there is nothing to hold, so the rig writes nothing.
 * - Flashback variant: `null` places the `look.framing` pose in one step (the
 *   `switch`, while the Room is dark); a pose eases to the framing over
 *   800 ms of presentation time, `elapsedMs` counted from the start of the move.
 * When `shake` is supplied in the Flashback variant, deterministic Beat 3 `frozen`
 * jitter is added to the pose while active (zero under Reduce effects).
 */
export function cameraRigFrame(
  phase: Phase,
  look: RoomLook,
  elapsedMs: number,
  from: CameraPose | null,
  shake?: RigShakeInput,
): CameraPose | null {
  if (cameraOwner(phase) !== 'rewind') return null;
  if (look.variant === 'present') return from === null ? null : { ...from };
  const target = framingFor(look);
  const base = from === null ? target : easePose(from, target, elapsedMs);
  if (shake === undefined) return base;
  const offset = beat3ShakeAt(shake.kind, shake.elapsedMs, shake.reduceEffects);
  if (!offset.active) return base;
  return {
    x: base.x + offset.dx,
    y: base.y + offset.dy,
    z: base.z,
    yawDeg: base.yawDeg + offset.yawDeg,
    pitchDeg: base.pitchDeg + offset.pitchDeg,
  };
}

/** What `CameraRig` remembers between frames. */
export type RigEase = {
  variant: RoomLook['variant'];
  framing: RoomLook['framing'];
  /** `null`: place the framing in one step. */
  from: CameraPose | null;
  /** Presentation time since the move began. */
  elapsedMs: number;
};

/**
 * The ease state for this frame. `held` is the pose written last frame (or the
 * Camera's own pose on the first frame). A new variant starts a new state: the
 * Flashback is placed in one step, the Present variant holds `held`. A new
 * framing starts an ease from `held`. Otherwise time advances by `deltaMs`.
 */
export function nextEase(prev: RigEase | null, look: RoomLook, held: CameraPose, deltaMs: number): RigEase {
  if (prev === null || prev.variant !== look.variant) {
    return {
      variant: look.variant,
      framing: look.framing,
      from: look.variant === 'flashback' ? null : { ...held },
      elapsedMs: 0,
    };
  }
  if (prev.framing !== look.framing) {
    return { variant: look.variant, framing: look.framing, from: { ...held }, elapsedMs: 0 };
  }
  return { ...prev, elapsedMs: prev.elapsedMs + Math.max(0, deltaMs) };
}

/** One read of the controller's `presentationClock`. `key` names the sequence, `null` when none runs. */
export type ClockReading = { key: string | null; elapsedMs: number };

/** Presentation time that passed between two readings: 0 while the clock is held or no sequence runs. */
export function presentationDeltaMs(prev: ClockReading | null, next: ClockReading): number {
  if (next.key === null || !Number.isFinite(next.elapsedMs)) return 0;
  if (prev === null || prev.key !== next.key) return Math.max(0, next.elapsedMs);
  return Math.max(0, next.elapsedMs - prev.elapsedMs);
}

/** The Three camera angles (radians, order YXZ) of a pose. Our yaw 180 faces -Z, Three's default heading. */
export function threeAngles(pose: CameraPose): { x: number; y: number } {
  return { x: pose.pitchDeg * DEG, y: (pose.yawDeg - 180) * DEG };
}

/** The pose of a Three camera with rotation order YXZ and no roll. */
export function poseOfCamera(position: { x: number; y: number; z: number }, rotation: { x: number; y: number }): CameraPose {
  return {
    x: position.x,
    y: position.y,
    z: position.z,
    yawDeg: rotation.y / DEG + 180,
    pitchDeg: rotation.x / DEG,
  };
}

const isRewindStep = (id: string): id is RewindStepId => (REWIND_STEP_IDS as readonly string[]).includes(id);
const isBeat3Step = (id: string): id is Beat3StepId => (BEAT3_STEP_IDS as readonly string[]).includes(id);

/**
 * The last reached rewind step and Beat 3 step, from the stored step
 * (`StepRef`, or the one `adoptedStepFor` gives a fresh mount). A sequence
 * later than `rewind` counts the rewind as `done`, and one later than `beat3`
 * counts Beat 3 as finished.
 */
export function reachedSteps(ref: StepRef | null): { rewindStep: RewindStepId | null; beat3Step: Beat3StepId | null } {
  if (ref === null) return { rewindStep: null, beat3Step: null };
  const stepId = SEQUENCES[ref.kind].steps[ref.index]?.id ?? null;
  switch (ref.kind) {
    case 'rewind':
      return { rewindStep: stepId !== null && isRewindStep(stepId) ? stepId : null, beat3Step: null };
    case 'beat1Result':
    case 'beat2':
      return { rewindStep: 'done', beat3Step: null };
    case 'beat3':
      return { rewindStep: 'done', beat3Step: stepId !== null && isBeat3Step(stepId) ? stepId : null };
    case 'beat4':
    case 'consequence':
      return { rewindStep: 'done', beat3Step: 'explanation' };
  }
}
