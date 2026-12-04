// Feature: investigation-room, Property 7: Reduce_Effects and Language changes never change run progress
//
// For all Engine states and all sequences of `setReduceEffects`/`setLanguage`
// Actions interleaved with reads of `getPhase`, `getCollectedClues`,
// `getSolvedConclusions`, the open Overlay, the Camera position/rotation and
// the Pointer_Lock state, every one of those values is identical immediately
// before and immediately after each preference-only Action.
//
// **Validates: Requirements 23.10, 25.2**
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  createStore,
  getBeat,
  getCollectedClues,
  getConsequence,
  getEvidenceMarks,
  getFinalChoice,
  getPhase,
  getPreferences,
  getRestartConfirmation,
  getRunIdentity,
  getSolvedConclusions,
  setLanguage,
  setReduceEffects,
  type Action,
  type Language,
} from '../../engine';
import { actionArb } from '../../engine/__fixtures__/arbitraries';
import {
  cachedStarts,
  freshEngineForTest,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllSolved,
} from '../../engine/__fixtures__/reach';
import { resolveMove } from '../../world/collision';
import { applyLook, walkDisplacement } from '../../world/movement';
import { LOOK_SENSITIVITY } from '../../world/PlayerRig';
import { COLLISION_SET, SPAWN_POINT } from '../../world/room/layout';
import { createInteractionChannel, type OverlayKind } from '../channel';
import { inputGate } from '../inputGate';
import type { PointId } from '../targetGeometry';

const NUM_RUNS = 200;
const TIMEOUT_MS = 60_000;

type StartKind = 'FRESH' | 'ACT1' | 'ACT2' | 'ACT3' | 'ACT4';

const startState = cachedStarts<StartKind>((kind) => {
  switch (kind) {
    case 'FRESH':
      return freshEngineForTest();
    case 'ACT1':
      return reachAct1();
    case 'ACT2':
      return reachAllSolved();
    case 'ACT3':
      return reachAct3();
    case 'ACT4':
      return reachAct4({ choice: 'CHOICE_C', leafletRead: true, officerFindings: 2 });
  }
});

const startKindArb = fc.constantFrom<StartKind>('FRESH', 'ACT1', 'ACT2', 'ACT3', 'ACT4');
const WALK_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'] as const;
const pointIdArb = fc.constantFrom<PointId | null>(null, 'OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05', 'OBJ_06');
const overlayArb = fc.constantFrom<OverlayKind | null>(null, 'OBJ_01', 'WASTEBASKET', 'CABINET', 'LAPTOP', 'PHONE', 'NOTEBOOK');

type Pose = { x: number; z: number; yawDeg: number; pitchDeg: number };

type MoveInput = {
  readonly keys: readonly string[];
  readonly dx: number;
  readonly dy: number;
  readonly deltaSec: number;
};

const moveInputArb: fc.Arbitrary<MoveInput> = fc.record({
  keys: fc.subarray([...WALK_KEYS]),
  dx: fc.double({ min: -120, max: 120, noNaN: true }),
  dy: fc.double({ min: -120, max: 120, noNaN: true }),
  deltaSec: fc.double({ min: 0.005, max: 0.1, noNaN: true }),
});

type Op =
  | { readonly kind: 'engine'; readonly action: Action }
  | { readonly kind: 'target'; readonly value: PointId | null }
  | { readonly kind: 'overlay'; readonly value: OverlayKind | null }
  | { readonly kind: 'lockRequest' }
  | { readonly kind: 'lockGrant' }
  | { readonly kind: 'pauseOpen' }
  | { readonly kind: 'pauseClose' }
  | { readonly kind: 'move'; readonly input: MoveInput }
  | { readonly kind: 'setLanguage'; readonly language: Language; readonly probe: MoveInput }
  | { readonly kind: 'setReduceEffects'; readonly on: boolean; readonly probe: MoveInput };

const opArb: fc.Arbitrary<Op> = fc.oneof(
  {
    weight: 6,
    arbitrary: actionArb
      .filter((a) => a.type !== 'SET_LANGUAGE' && a.type !== 'SET_REDUCE_EFFECTS')
      .map((action): Op => ({ kind: 'engine', action })),
  },
  { weight: 2, arbitrary: pointIdArb.map((value): Op => ({ kind: 'target', value })) },
  { weight: 2, arbitrary: overlayArb.map((value): Op => ({ kind: 'overlay', value })) },
  { weight: 2, arbitrary: fc.constant<Op>({ kind: 'lockRequest' }) },
  { weight: 2, arbitrary: fc.constant<Op>({ kind: 'lockGrant' }) },
  { weight: 1, arbitrary: fc.constant<Op>({ kind: 'pauseOpen' }) },
  { weight: 1, arbitrary: fc.constant<Op>({ kind: 'pauseClose' }) },
  { weight: 3, arbitrary: moveInputArb.map((input): Op => ({ kind: 'move', input })) },
  {
    weight: 4,
    arbitrary: fc.record({
      kind: fc.constant('setLanguage' as const),
      language: fc.constantFrom<Language>('VI', 'EN'),
      probe: moveInputArb,
    }),
  },
  {
    weight: 4,
    arbitrary: fc.record({
      kind: fc.constant('setReduceEffects' as const),
      on: fc.boolean(),
      probe: moveInputArb,
    }),
  },
);

const opsArb = fc.array(opArb, { minLength: 1, maxLength: 50, size: 'max' });

/** Pure movement/look step governed by the channel's input gate and Pointer_Lock state. */
function stepPose(
  pose: Pose,
  input: MoveInput,
  live: boolean,
): Pose {
  if (!live) return pose;
  const look = applyLook(pose.yawDeg, pose.pitchDeg, input.dx, input.dy, LOOK_SENSITIVITY);
  const displacement = walkDisplacement(input.keys, look.yawDeg, input.deltaSec);
  const next = resolveMove({ x: pose.x, z: pose.z }, displacement, COLLISION_SET);
  return { x: next.x, z: next.z, yawDeg: look.yawDeg, pitchDeg: look.pitchDeg };
}

describe('Property 7: Reduce_Effects and Language changes never change run progress', () => {
  test.prop([startKindArb, opsArb], { numRuns: NUM_RUNS })(
    'interleaved setLanguage and setReduceEffects leave Engine progress, channel state, lock state and stepped pose identical',
    (startKind, ops) => {
      const store = createStore(startState(startKind));
      const { channel } = createInteractionChannel(store);

      let pose: Pose = {
        x: SPAWN_POINT.x,
        z: SPAWN_POINT.z,
        yawDeg: SPAWN_POINT.yawDeg,
        pitchDeg: SPAWN_POINT.pitchDeg,
      };
      channel.onRunReset(() => {
        pose = {
          x: SPAWN_POINT.x,
          z: SPAWN_POINT.z,
          yawDeg: SPAWN_POINT.yawDeg,
          pitchDeg: SPAWN_POINT.pitchDeg,
        };
      });

      const isMoveLive = (): boolean => {
        const s = store.getState();
        const mode = inputGate(
          getPhase(s),
          channel.overlay.get(),
          channel.presentationContract.getPauseOpen(),
          getRestartConfirmation(s),
          channel.transitionPlaying.get(),
        );
        return mode === 'room' && channel.pointerLock.get() === 'locked';
      };

      const snapshot = () => {
        const s = store.getState();
        const runId = getRunIdentity(s);
        return {
          phase: getPhase(s),
          runId,
          collectedClues: getCollectedClues(s),
          solvedConclusions: getSolvedConclusions(s),
          evidenceMarks: getEvidenceMarks(s),
          beat: getBeat(s),
          finalChoice: getFinalChoice(s),
          consequence: getConsequence(s),
          restartConfirmation: getRestartConfirmation(s),
          target: channel.target.get(),
          overlay: channel.overlay.get(),
          transitionPlaying: channel.transitionPlaying.get(),
          pointerLock: channel.pointerLock.get(),
          pauseOpen: channel.presentationContract.getPauseOpen(),
          pressure: channel.presentationContract.getPressure(runId),
          step: channel.presentationContract.getStep(runId),
          pose: { ...pose },
        };
      };

      for (const op of ops) {
        switch (op.kind) {
          case 'engine':
            store.dispatch(op.action);
            break;
          case 'target':
            channel.target.set(op.value);
            break;
          case 'overlay':
            channel.overlay.set(op.value);
            break;
          case 'lockRequest':
            channel.pointerLock.request();
            break;
          case 'lockGrant':
            channel.pointerLock.onLockChange(true);
            break;
          case 'pauseOpen':
            channel.pause.open();
            break;
          case 'pauseClose':
            channel.pause.close();
            break;
          case 'move':
            pose = stepPose(pose, op.input, isMoveLive());
            break;
          case 'setLanguage':
          case 'setReduceEffects': {
            const before = snapshot();
            const poseAfterProbeBefore = stepPose(pose, op.probe, isMoveLive());
            const prefsBefore = getPreferences(store.getState());

            store.dispatch(op.kind === 'setLanguage' ? setLanguage(op.language) : setReduceEffects(op.on));

            const after = snapshot();
            const poseAfterProbeAfter = stepPose(pose, op.probe, isMoveLive());
            expect(after).toEqual(before);
            expect(poseAfterProbeAfter).toEqual(poseAfterProbeBefore);

            // When Restart_Confirmation is not blocking actions, the preference updates.
            const prefsAfter = getPreferences(store.getState());
            if (!before.restartConfirmation) {
              if (op.kind === 'setLanguage') {
                expect(prefsAfter.language).toBe(op.language);
                expect(prefsAfter.reduceEffects).toBe(prefsBefore.reduceEffects);
              } else {
                expect(prefsAfter.reduceEffects).toBe(op.on);
                expect(prefsAfter.language).toBe(prefsBefore.language);
              }
            }
            break;
          }
        }
      }
    },
    TIMEOUT_MS,
  );
});
