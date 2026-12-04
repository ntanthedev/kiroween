import { describe, expect, it } from 'vitest';
import {
  PHASES,
  advanceBeat,
  choose,
  confirmTestDeposit,
  getBeat,
  getPhase,
  proceedFromConsequence,
  type EngineState,
} from '../../engine';
import { reachBeat4 } from '../../engine/__fixtures__/reach';
import type { SequenceKind, StepRef } from '../../interaction/presentationContract';
import { createHarness, type Harness } from '../../presentation/__fixtures__/harness';
import { adoptedStepFor, readStep } from '../../presentation/router';
import { SEQUENCES } from '../../presentation/sequences';
import { cameraOwner } from '../cameraOwner';
import type { CameraPose } from '../room/layout';
import {
  BEAT3_SHAKE_DURATION_MS,
  BEAT3_SHAKE_END_MS,
  BEAT3_SHAKE_START_MS,
  ZERO_SHAKE,
  beat3ShakeAt,
  cameraRigFrame,
  easePose,
  easeProgress,
  nextEase,
  poseOfCamera,
  presentationDeltaMs,
  reachedSteps,
  threeAngles,
  type ClockReading,
  type RigEase,
} from './cameraRigMath';
import { roomLookFor, type RoomLook } from './roomLook';

const PRESENT_LOOK: RoomLook = {
  variant: 'present',
  lights: 'present',
  laptop: 'redText',
  phone: 'faceDownShelf',
  rain: 'present',
  framing: 'spawn',
};
const DARK_PRESENT_LOOK: RoomLook = { ...PRESENT_LOOK, lights: 'dark' };
const BEAT1_LOOK: RoomLook = {
  variant: 'flashback',
  lights: 'warmDim',
  laptop: 'greenProfit',
  phone: 'onDeskIdle',
  rain: 'heavy',
  framing: 'beat1',
};
const BEAT3_LOOK: RoomLook = { ...BEAT1_LOOK, framing: 'beat3' };
const BEAT4_LOOK: RoomLook = { ...BEAT1_LOOK, lights: 'coldRed', laptop: 'redFrozen', framing: 'beat4' };
const CONSEQUENCE_LOOK: RoomLook = { ...BEAT4_LOOK, framing: 'consequence' };

// Literal poses, worked out by hand from design "Seat_View framings": DESK_ANCHOR
// is (-1.1, 0.74, -0.95); yaw 180 faces -Z.
const BEAT1_POSE: CameraPose = { x: -0.9, y: 1.2, z: -0.15, yawDeg: 163.6105, pitchDeg: -15.1565 };
const BEAT3_POSE: CameraPose = { x: -0.8, y: 1.2, z: -0.4, yawDeg: 165.9638, pitchDeg: -21.2091 };
const BEAT4_POSE: CameraPose = { x: -1.0, y: 1.1, z: -0.15, yawDeg: 148.3925, pitchDeg: -22.7472 };
const LEFT_BY_PLAYER: CameraPose = { x: -1.1, y: 1.6, z: 0.4, yawDeg: 200, pitchDeg: -12 };

function expectPose(actual: CameraPose | null, expected: CameraPose): void {
  expect(actual).not.toBeNull();
  const pose = actual as CameraPose;
  expect(pose.x).toBeCloseTo(expected.x, 3);
  expect(pose.y).toBeCloseTo(expected.y, 3);
  expect(pose.z).toBeCloseTo(expected.z, 3);
  expect(pose.yawDeg).toBeCloseTo(expected.yawDeg, 3);
  expect(pose.pitchDeg).toBeCloseTo(expected.pitchDeg, 3);
}

describe('easeProgress', () => {
  it.each([
    [-50, 0],
    [0, 0],
    [200, 0.15625],
    [400, 0.5],
    [600, 0.84375],
    [800, 1],
    [5000, 1],
    [Number.NaN, 0],
    [Number.POSITIVE_INFINITY, 0],
  ])('after %s ms it is %s', (elapsedMs, expected) => {
    expect(easeProgress(elapsedMs)).toBeCloseTo(expected, 10);
  });
});

describe('easePose', () => {
  const from: CameraPose = { x: 0, y: 1, z: 2, yawDeg: 100, pitchDeg: -10 };
  const to: CameraPose = { x: 2, y: 3, z: -2, yawDeg: 120, pitchDeg: -30 };

  it('starts at from, ends at to and passes the midpoint at 400 ms', () => {
    expect(easePose(from, to, 0)).toEqual(from);
    expect(easePose(from, to, 800)).toEqual(to);
    expect(easePose(from, to, 400)).toEqual({ x: 1, y: 2, z: 0, yawDeg: 110, pitchDeg: -20 });
  });

  it('turns the short way round the yaw circle', () => {
    const a: CameraPose = { ...from, yawDeg: 170 };
    const b: CameraPose = { ...to, yawDeg: -170 };
    expect(easePose(a, b, 400).yawDeg).toBeCloseTo(180, 10);
    const c: CameraPose = { ...from, yawDeg: -170 };
    const d: CameraPose = { ...to, yawDeg: 170 };
    expect(easePose(c, d, 400).yawDeg).toBeCloseTo(-180, 10);
  });

  it('does not change its inputs', () => {
    const copy = { ...from };
    easePose(from, to, 300);
    expect(from).toEqual(copy);
  });
});

describe('beat3ShakeAt', () => {
  it('starts at the Beat 3 frozen step (2200 ms) and covers [2200, 2700)', () => {
    const frozenStep = SEQUENCES.beat3.steps.find((step) => step.id === 'frozen');
    expect(BEAT3_SHAKE_START_MS).toBe(frozenStep?.atMs);
    expect(BEAT3_SHAKE_START_MS).toBe(2200);
    expect(BEAT3_SHAKE_DURATION_MS).toBe(500);
    expect(BEAT3_SHAKE_END_MS).toBe(2700);
  });

  it('is strictly zero before 2200 ms, at and after 2700 ms, and for non-finite times', () => {
    for (const ms of [-100, 0, 1000, 2199, 2199.9, 2700, 2701, 4000, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(beat3ShakeAt('beat3', ms, false), `ms=${ms}`).toEqual(ZERO_SHAKE);
    }
  });

  it('is strictly zero for every sequence other than beat3 and when kind is null', () => {
    const otherKinds: readonly (SequenceKind | null)[] = [
      null,
      'rewind',
      'beat1Result',
      'beat2',
      'beat4',
      'consequence',
    ];
    for (const kind of otherKinds) {
      expect(beat3ShakeAt(kind, 2200, false), String(kind)).toEqual(ZERO_SHAKE);
      expect(beat3ShakeAt(kind, 2400, false), String(kind)).toEqual(ZERO_SHAKE);
    }
  });

  it('is strictly zero throughout [2200, 2700) when Reduce effects is on', () => {
    for (let ms = 2200; ms < 2700; ms += 17) {
      expect(beat3ShakeAt('beat3', ms, true), `ms=${ms}`).toEqual(ZERO_SHAKE);
    }
  });

  it('produces a deterministic non-zero jitter inside [2200, 2700) when Reduce effects is off', () => {
    const seen = new Set<string>();
    for (const ms of [2200, 2230, 2310, 2450, 2580, 2690]) {
      const a = beat3ShakeAt('beat3', ms, false);
      const b = beat3ShakeAt('beat3', ms, false);
      expect(a).toEqual(b);
      expect(a.active).toBe(true);
      const magnitude = Math.hypot(a.dx, a.dy, a.yawDeg, a.pitchDeg);
      expect(magnitude, `ms=${ms}`).toBeGreaterThan(0);
      seen.add(`${a.dx.toFixed(6)},${a.dy.toFixed(6)},${a.yawDeg.toFixed(6)},${a.pitchDeg.toFixed(6)}`);
    }
    expect(seen.size).toBe(6);
  });

  it('freezes the camera shake offset while presentationClock is held on pause', () => {
    const h = createHarness({ start: 'ACT2' });
    h.reconstruct();
    h.advance(4500);
    h.store.dispatch(confirmTestDeposit());
    h.advance(1000);
    h.store.dispatch(advanceBeat()); // Beat 2
    h.advance(5000);
    h.store.dispatch(advanceBeat()); // Beat 3
    h.advance(2350);

    const clock = h.controller.presentationClock;
    const sample = () => beat3ShakeAt(clock.current()?.kind ?? null, clock.elapsedMs(), false);
    const mid = sample();
    expect(mid.active).toBe(true);

    h.openPause();
    h.advance(5000);
    expect(sample()).toEqual(mid);

    h.closePause();
    h.advance(350); // reaches 2700 ms -> end of window
    expect(sample()).toEqual(ZERO_SHAKE);

    h.dispose();
  });
});

describe('cameraRigFrame', () => {
  it.each(PHASES.filter((phase) => phase !== 'ACT3').map((phase) => [phase] as const))(
    'returns null in %s whatever the look or shake input',
    (phase) => {
      const activeShake = { kind: 'beat3' as const, elapsedMs: 2350, reduceEffects: false };
      for (const look of [PRESENT_LOOK, DARK_PRESENT_LOOK, BEAT1_LOOK, BEAT3_LOOK, CONSEQUENCE_LOOK]) {
        expect(cameraRigFrame(phase, look, 0, LEFT_BY_PLAYER)).toBeNull();
        expect(cameraRigFrame(phase, look, 5000, null)).toBeNull();
        expect(cameraRigFrame(phase, look, 800, BEAT3_POSE, activeShake)).toBeNull();
      }
    },
  );

  it('holds the pose PlayerRig left for the whole Present variant, lit or dark, at any time', () => {
    for (const look of [PRESENT_LOOK, DARK_PRESENT_LOOK]) {
      for (const elapsedMs of [0, 300, 1599, 10_000]) {
        expect(cameraRigFrame('ACT3', look, elapsedMs, LEFT_BY_PLAYER)).toEqual(LEFT_BY_PLAYER);
      }
    }
  });

  it('writes nothing in the Present variant when there is no pose to hold', () => {
    expect(cameraRigFrame('ACT3', DARK_PRESENT_LOOK, 0, null)).toBeNull();
  });

  it('places the beat1 framing in one step at the switch, whatever the elapsed time', () => {
    expectPose(cameraRigFrame('ACT3', BEAT1_LOOK, 0, null), BEAT1_POSE);
    expectPose(cameraRigFrame('ACT3', BEAT1_LOOK, 123, null), BEAT1_POSE);
  });

  it('eases a framing change over 800 ms', () => {
    expectPose(cameraRigFrame('ACT3', BEAT3_LOOK, 0, BEAT1_POSE), BEAT1_POSE);
    expectPose(cameraRigFrame('ACT3', BEAT3_LOOK, 800, BEAT1_POSE), BEAT3_POSE);
    expectPose(cameraRigFrame('ACT3', BEAT3_LOOK, 4000, BEAT1_POSE), BEAT3_POSE);
    expectPose(cameraRigFrame('ACT3', BEAT3_LOOK, 400, BEAT1_POSE), {
      x: (BEAT1_POSE.x + BEAT3_POSE.x) / 2,
      y: (BEAT1_POSE.y + BEAT3_POSE.y) / 2,
      z: (BEAT1_POSE.z + BEAT3_POSE.z) / 2,
      yawDeg: (BEAT1_POSE.yawDeg + BEAT3_POSE.yawDeg) / 2,
      pitchDeg: (BEAT1_POSE.pitchDeg + BEAT3_POSE.pitchDeg) / 2,
    });
  });

  it('applies Beat 3 shake only during [2200, 2700) when Reduce effects is off', () => {
    const base = cameraRigFrame('ACT3', BEAT3_LOOK, 800, BEAT1_POSE);
    const shaken = cameraRigFrame('ACT3', BEAT3_LOOK, 800, BEAT1_POSE, {
      kind: 'beat3',
      elapsedMs: 2250,
      reduceEffects: false,
    });
    const reduced = cameraRigFrame('ACT3', BEAT3_LOOK, 800, BEAT1_POSE, {
      kind: 'beat3',
      elapsedMs: 2250,
      reduceEffects: true,
    });
    const outside = cameraRigFrame('ACT3', BEAT3_LOOK, 800, BEAT1_POSE, {
      kind: 'beat3',
      elapsedMs: 2700,
      reduceEffects: false,
    });

    const expectedOffset = beat3ShakeAt('beat3', 2250, false);
    expect(base).not.toBeNull();
    expect(shaken).toEqual({
      x: (base as CameraPose).x + expectedOffset.dx,
      y: (base as CameraPose).y + expectedOffset.dy,
      z: (base as CameraPose).z,
      yawDeg: (base as CameraPose).yawDeg + expectedOffset.yawDeg,
      pitchDeg: (base as CameraPose).pitchDeg + expectedOffset.pitchDeg,
    });
    expect(reduced).toEqual(base);
    expect(outside).toEqual(base);
  });

  it('is deterministic: the same inputs give the same pose', () => {
    expect(cameraRigFrame('ACT3', BEAT4_LOOK, 321, BEAT3_POSE)).toEqual(cameraRigFrame('ACT3', BEAT4_LOOK, 321, BEAT3_POSE));
    const shake = { kind: 'beat3' as const, elapsedMs: 2345, reduceEffects: false };
    expect(cameraRigFrame('ACT3', BEAT3_LOOK, 800, BEAT1_POSE, shake)).toEqual(
      cameraRigFrame('ACT3', BEAT3_LOOK, 800, BEAT1_POSE, shake),
    );
  });
});

describe('nextEase', () => {
  it('holds the pose PlayerRig left while the variant is Present and counts time', () => {
    const first = nextEase(null, PRESENT_LOOK, LEFT_BY_PLAYER, 0);
    expect(first).toEqual({ variant: 'present', framing: 'spawn', from: LEFT_BY_PLAYER, elapsedMs: 0 });
    const dark = nextEase(first, DARK_PRESENT_LOOK, { ...LEFT_BY_PLAYER, x: 9 }, 16);
    expect(dark.from).toEqual(LEFT_BY_PLAYER);
    expect(dark.elapsedMs).toBe(16);
  });

  it('starts the Flashback with a one-step placement (from null)', () => {
    const present = nextEase(null, DARK_PRESENT_LOOK, LEFT_BY_PLAYER, 0);
    const atSwitch = nextEase(present, BEAT1_LOOK, LEFT_BY_PLAYER, 16);
    expect(atSwitch).toEqual({ variant: 'flashback', framing: 'beat1', from: null, elapsedMs: 0 });
    expectPose(cameraRigFrame('ACT3', BEAT1_LOOK, atSwitch.elapsedMs, atSwitch.from), BEAT1_POSE);
  });

  it('a fresh mount that is already in the Flashback is placed in one step', () => {
    expect(nextEase(null, BEAT3_LOOK, LEFT_BY_PLAYER, 0).from).toBeNull();
  });

  it('a new framing eases from the pose last written, restarting the clock', () => {
    const beat1 = nextEase(null, BEAT1_LOOK, BEAT1_POSE, 0);
    const later = nextEase(beat1, BEAT1_LOOK, BEAT1_POSE, 500);
    expect(later.elapsedMs).toBe(500);
    const changed = nextEase(later, BEAT3_LOOK, BEAT1_POSE, 40);
    expect(changed).toEqual({ variant: 'flashback', framing: 'beat3', from: BEAT1_POSE, elapsedMs: 0 });
  });

  it('never moves time backwards', () => {
    const state: RigEase = { variant: 'flashback', framing: 'beat3', from: BEAT1_POSE, elapsedMs: 100 };
    expect(nextEase(state, BEAT3_LOOK, BEAT1_POSE, -50).elapsedMs).toBe(100);
  });
});

describe('presentationDeltaMs', () => {
  const reading = (key: string | null, elapsedMs: number): ClockReading => ({ key, elapsedMs });

  it('is the difference inside one sequence', () => {
    expect(presentationDeltaMs(reading('1:beat3', 100), reading('1:beat3', 116))).toBe(16);
  });

  it('is 0 while the clock is held (the same reading twice)', () => {
    expect(presentationDeltaMs(reading('1:beat3', 700), reading('1:beat3', 700))).toBe(0);
  });

  it('counts a new sequence from its start', () => {
    expect(presentationDeltaMs(reading('1:beat2', 5000), reading('1:beat3', 16))).toBe(16);
    expect(presentationDeltaMs(null, reading('1:beat3', 16))).toBe(16);
  });

  it('is 0 when no sequence runs, and never negative', () => {
    expect(presentationDeltaMs(reading('1:beat3', 700), reading(null, 0))).toBe(0);
    expect(presentationDeltaMs(reading('1:beat3', 700), reading('1:beat3', 500))).toBe(0);
  });
});

describe('camera angles', () => {
  it('yaw 180 and pitch 0 is the Three default heading', () => {
    expect(threeAngles({ x: 0, y: 0, z: 0, yawDeg: 180, pitchDeg: 0 })).toEqual({ x: 0, y: 0 });
  });

  it('matches the PlayerRig convention: rotation.y = (yaw - 180) deg, rotation.x = pitch deg', () => {
    const angles = threeAngles({ x: 0, y: 0, z: 0, yawDeg: 270, pitchDeg: -90 });
    expect(angles.y).toBeCloseTo(Math.PI / 2, 10);
    expect(angles.x).toBeCloseTo(-Math.PI / 2, 10);
  });

  it('poseOfCamera undoes threeAngles', () => {
    const angles = threeAngles(LEFT_BY_PLAYER);
    const pose = poseOfCamera({ x: LEFT_BY_PLAYER.x, y: LEFT_BY_PLAYER.y, z: LEFT_BY_PLAYER.z }, angles);
    expect(pose.x).toBe(-1.1);
    expect(pose.y).toBe(1.6);
    expect(pose.z).toBe(0.4);
    expect(pose.yawDeg).toBeCloseTo(200, 10);
    expect(pose.pitchDeg).toBeCloseTo(-12, 10);
  });
});

describe('reachedSteps', () => {
  const ref = (kind: StepRef['kind'], index: number, status: StepRef['status'] = 'running'): StepRef => ({
    kind,
    index,
    status,
  });

  it('is empty before any step', () => {
    expect(reachedSteps(null)).toEqual({ rewindStep: null, beat3Step: null });
  });

  it.each([
    [0, 'cut'],
    [1, 'noise'],
    [2, 'breath'],
    [3, 'switch'],
    [4, 'relight'],
    [5, 'done'],
  ] as const)('rewind step %s is %s', (index, id) => {
    expect(reachedSteps(ref('rewind', index))).toEqual({ rewindStep: id, beat3Step: null });
  });

  it('counts the rewind as done from the next sequence on', () => {
    expect(reachedSteps(ref('beat1Result', 0))).toEqual({ rewindStep: 'done', beat3Step: null });
    expect(reachedSteps(ref('beat2', 2))).toEqual({ rewindStep: 'done', beat3Step: null });
  });

  it.each([
    [0, 'intro'],
    [1, 'frozen'],
    [2, 'gone'],
    [3, 'explanation'],
  ] as const)('beat3 step %s is %s', (index, id) => {
    expect(reachedSteps(ref('beat3', index))).toEqual({ rewindStep: 'done', beat3Step: id });
  });

  it('counts Beat 3 as finished in Beat 4 and the Consequence', () => {
    expect(reachedSteps(ref('beat4', 0))).toEqual({ rewindStep: 'done', beat3Step: 'explanation' });
    expect(reachedSteps(ref('consequence', 1, 'done'))).toEqual({ rewindStep: 'done', beat3Step: 'explanation' });
  });

  it('ignores an index outside the sequence', () => {
    expect(reachedSteps(ref('rewind', 99))).toEqual({ rewindStep: null, beat3Step: null });
  });
});

/** What the director computes for one frame, from one store snapshot. */
function lookOf(h: Harness, state: EngineState): RoomLook {
  const phase = getPhase(state);
  const stored = readStep(state, h.bundle.contract);
  const { rewindStep, beat3Step } = reachedSteps(stored ?? (phase === 'ACT3' ? adoptedStepFor(state) : null));
  return roomLookFor({
    phase,
    beat: getBeat(state),
    outcome: null,
    rewindStep,
    beat3Step,
  });
}

describe('one camera writer per frame', () => {
  type FrameReport = { phase: string; owners: number; pose: CameraPose | null };

  function frame(h: Harness, held: CameraPose | null, elapsedMs: number): FrameReport {
    // One snapshot per frame; both writers read the Phase from it.
    const state = h.state();
    const phase = getPhase(state);
    const player = cameraOwner(phase) === 'player';
    const current = h.controller.presentationClock.current();
    const pose = cameraRigFrame(phase, lookOf(h, state), elapsedMs, held, {
      kind: current?.kind ?? null,
      elapsedMs: h.controller.presentationClock.elapsedMs(),
      reduceEffects: false,
    });
    return { phase, owners: (player ? 1 : 0) + (pose !== null ? 1 : 0), pose };
  }

  it('has exactly one owner on every ACT1 to ACT3 frame across the ACT2 to ACT3 edge, and the rig writes only when it owns', () => {
    const h = createHarness({ start: 'ACT2' });
    const reports: FrameReport[] = [];
    for (let i = 0; i < 5; i += 1) {
      reports.push(frame(h, LEFT_BY_PLAYER, 0));
      h.advance(16);
    }
    h.reconstruct();
    // The edge frame: the same snapshot gives ACT3 to both writers.
    expect(getPhase(h.state())).toBe('ACT3');
    for (let i = 0; i < 300; i += 1) {
      reports.push(frame(h, LEFT_BY_PLAYER, h.controller.presentationClock.elapsedMs()));
      h.advance(16);
    }
    expect(reports.slice(0, 5).every((r) => r.phase === 'ACT2' && r.owners === 1 && r.pose === null)).toBe(true);
    const act3 = reports.slice(5);
    expect(act3.length).toBe(300);
    expect(act3.every((r) => r.phase === 'ACT3' && r.owners === 1 && r.pose !== null)).toBe(true);
    h.dispose();
  });

  it('has no owner in ACT4 and the rig returns no pose there', () => {
    const h = createHarness({ start: reachBeat4(true) });
    const before = frame(h, BEAT4_POSE, 0);
    expect(before.phase).toBe('ACT3');
    expect(before.owners).toBe(1);
    h.store.dispatch(choose('ANSWER'));
    h.store.dispatch(proceedFromConsequence());
    h.advance(16);
    for (let i = 0; i < 5; i += 1) {
      const report = frame(h, BEAT4_POSE, 0);
      expect(report.phase).toBe('ACT4');
      expect(report.owners).toBe(0);
      expect(report.pose).toBeNull();
      h.advance(16);
    }
    h.dispose();
  });

  it('freezes the easing while the clock is held and resumes it afterwards', () => {
    const h = createHarness({ start: 'ACT2' });
    h.reconstruct();
    const clock = h.controller.presentationClock;
    expect(clock.current()?.kind).toBe('rewind');
    const read = (): ClockReading => {
      const current = clock.current();
      return { key: current === null ? null : `${current.runId}:${current.kind}`, elapsedMs: clock.elapsedMs() };
    };
    let last: ClockReading | null = null;
    let ease: RigEase | null = nextEase(null, BEAT3_LOOK, BEAT3_POSE, 0);
    let pose: CameraPose = BEAT3_POSE;
    const step = (ms: number): void => {
      h.advance(ms);
      const reading = read();
      ease = nextEase(ease, BEAT4_LOOK, pose, presentationDeltaMs(last, reading));
      last = reading;
      const next = cameraRigFrame('ACT3', BEAT4_LOOK, ease.elapsedMs, ease.from);
      expect(next).not.toBeNull();
      pose = next as CameraPose;
    };
    last = read();
    step(0);
    expectPose(pose, BEAT3_POSE);
    step(200);
    const moving = pose;
    expect(moving.x).not.toBeCloseTo(BEAT3_POSE.x, 3);
    h.openPause();
    step(300);
    step(1000);
    expectPose(pose, moving);
    h.closePause();
    step(100);
    expect(pose.x).not.toBeCloseTo(moving.x, 3);
    step(600);
    expectPose(pose, BEAT4_POSE);
    h.dispose();
  });
});
