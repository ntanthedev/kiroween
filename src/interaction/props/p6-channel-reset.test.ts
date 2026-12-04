// Feature: investigation-room, Property 6: A Run change resets every Interaction_Channel field to its new-Run value
//
// For all sequences of `target`/`overlay` writes, Pointer_Lock transitions and
// Presentation_Contract writes tagged with a run, followed by a Run change to a
// new `runId`, the Interaction_Channel's `target` is `null`, `overlay` is
// `null`, Pointer_Lock is `'unlocked'`, and `presentationContract.getPressure`
// / `getStep` for the new `runId` both return their new-Run values, regardless
// of what was written before the change.
//
// **Validates: Requirements 3.5, 3.10, 29.4, 29.6**
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  confirmRestart,
  createStore,
  getPhase,
  getRunIdentity,
  requestRestart,
  restartPlayAgain,
  restartToBoard,
} from '../../engine';
import {
  cachedStarts,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
} from '../../engine/__fixtures__/reach';
import {
  createInteractionChannel,
  type OverlayKind,
  type PointerLockPort,
} from '../channel';
import {
  PRESSURE_OFF,
  type PressureState,
  type SequenceKind,
  type StepRef,
} from '../presentationContract';
import type { PointId } from '../targetGeometry';

const NUM_RUNS = 200;
const TIMEOUT_MS = 60_000;

type StartKind = 'ACT1' | 'ACT2' | 'ACT3' | 'BEAT4' | 'CONSEQUENCE' | 'ACT4';

const startState = cachedStarts<StartKind>((kind) => {
  switch (kind) {
    case 'ACT1':
      return reachAct1();
    case 'ACT2':
      return reachAllSolved();
    case 'ACT3':
      return reachAct3();
    case 'BEAT4':
      return reachBeat4(true);
    case 'CONSEQUENCE':
      return reachConsequence('CHOICE_C');
    case 'ACT4':
      return reachAct4({ choice: 'CHOICE_C' });
  }
});

const startKindArb = fc.constantFrom<StartKind>('ACT1', 'ACT2', 'ACT3', 'BEAT4', 'CONSEQUENCE', 'ACT4');
const pointIdArb = fc.constantFrom<PointId | null>(null, 'OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05', 'OBJ_06');
const overlayArb = fc.constantFrom<OverlayKind | null>(null, 'OBJ_01', 'WASTEBASKET', 'CABINET', 'LAPTOP', 'PHONE', 'NOTEBOOK');
const sequenceKindArb = fc.constantFrom<SequenceKind>('rewind', 'beat1Result', 'beat2', 'beat3', 'beat4', 'consequence');
const stepRefArb: fc.Arbitrary<StepRef | null> = fc.oneof(
  fc.constant(null),
  fc.record({
    kind: sequenceKindArb,
    index: fc.integer({ min: -1, max: 5 }),
    status: fc.constantFrom<StepRef['status']>('running', 'held', 'done'),
  }),
);
const pressureArb: fc.Arbitrary<PressureState> = fc.oneof(
  fc.constant<PressureState>({ on: false }),
  fc.integer({ min: 200, max: 1200 }).map((periodMs): PressureState => ({ on: true, periodMs })),
);

type ChannelWriteOp =
  | { readonly kind: 'target'; readonly value: PointId | null }
  | { readonly kind: 'overlay'; readonly value: OverlayKind | null }
  | { readonly kind: 'transition'; readonly value: boolean }
  | { readonly kind: 'lockRequest' }
  | { readonly kind: 'lockChange'; readonly lockedToTarget: boolean }
  | { readonly kind: 'lockError' }
  | { readonly kind: 'lockRelease' }
  | { readonly kind: 'pauseOpen' }
  | { readonly kind: 'pauseClose' }
  | { readonly kind: 'pressure'; readonly value: PressureState; readonly tagOffset: number }
  | { readonly kind: 'step'; readonly value: StepRef | null; readonly tagOffset: number };

const channelWriteOpArb: fc.Arbitrary<ChannelWriteOp> = fc.oneof(
  { weight: 3, arbitrary: pointIdArb.map((value): ChannelWriteOp => ({ kind: 'target', value })) },
  { weight: 3, arbitrary: overlayArb.map((value): ChannelWriteOp => ({ kind: 'overlay', value })) },
  { weight: 2, arbitrary: fc.boolean().map((value): ChannelWriteOp => ({ kind: 'transition', value })) },
  { weight: 2, arbitrary: fc.constant<ChannelWriteOp>({ kind: 'lockRequest' }) },
  { weight: 2, arbitrary: fc.boolean().map((lockedToTarget): ChannelWriteOp => ({ kind: 'lockChange', lockedToTarget })) },
  { weight: 1, arbitrary: fc.constant<ChannelWriteOp>({ kind: 'lockError' }) },
  { weight: 1, arbitrary: fc.constant<ChannelWriteOp>({ kind: 'lockRelease' }) },
  { weight: 2, arbitrary: fc.constant<ChannelWriteOp>({ kind: 'pauseOpen' }) },
  { weight: 2, arbitrary: fc.constant<ChannelWriteOp>({ kind: 'pauseClose' }) },
  {
    weight: 3,
    arbitrary: fc.record({
      kind: fc.constant('pressure' as const),
      value: pressureArb,
      tagOffset: fc.constantFrom(0, 0, -1, 1),
    }),
  },
  {
    weight: 3,
    arbitrary: fc.record({
      kind: fc.constant('step' as const),
      value: stepRefArb,
      tagOffset: fc.constantFrom(0, 0, -1, 1),
    }),
  },
);

const opsArb = fc.array(channelWriteOpArb, { minLength: 1, maxLength: 40, size: 'max' });

describe('Property 6: A Run change resets every Interaction_Channel field to its new-Run value', () => {
  test.prop([startKindArb, opsArb, fc.boolean()], { numRuns: NUM_RUNS })(
    'after arbitrary channel, lock and contract writes, a Restart resets every field and runs onRunReset cleanups after reset',
    (startKind, ops, act4ToBoard) => {
      const store = createStore(startState(startKind));
      let exitCalls = 0;
      const port: PointerLockPort = {
        request: () => {},
        exit: () => void (exitCalls += 1),
      };
      const { channel, writers } = createInteractionChannel(store, port);

      let cleanupCalls = 0;
      let cleanupSawCleanChannel = false;
      channel.onRunReset(() => {
        cleanupCalls += 1;
        const runId = getRunIdentity(store.getState());
        cleanupSawCleanChannel =
          channel.target.get() === null &&
          channel.overlay.get() === null &&
          channel.transitionPlaying.get() === false &&
          channel.pointerLock.get() === 'unlocked' &&
          channel.presentationContract.getPauseOpen() === false &&
          channel.presentationContract.getPressure(runId).on === false &&
          channel.presentationContract.getStep(runId) === null;
      });

      const oldRunId = getRunIdentity(store.getState());
      for (const op of ops) {
        switch (op.kind) {
          case 'target':
            channel.target.set(op.value);
            break;
          case 'overlay':
            channel.overlay.set(op.value);
            break;
          case 'transition':
            channel.transitionPlaying.set(op.value);
            break;
          case 'lockRequest':
            channel.pointerLock.request();
            break;
          case 'lockChange':
            channel.pointerLock.onLockChange(op.lockedToTarget);
            break;
          case 'lockError':
            channel.pointerLock.onLockError();
            break;
          case 'lockRelease':
            channel.pointerLock.release();
            break;
          case 'pauseOpen':
            channel.pause.open();
            break;
          case 'pauseClose':
            channel.pause.close();
            break;
          case 'pressure':
            writers.pressure.set(oldRunId + op.tagOffset, op.value);
            break;
          case 'step':
            writers.step.set(oldRunId + op.tagOffset, op.value);
            break;
        }
      }

      const wasLockedOrPending = channel.pointerLock.get() !== 'unlocked';
      const exitsBefore = exitCalls;

      // Trigger a real Run change through the Engine store.
      if (getPhase(store.getState()) === 'ACT4') {
        store.dispatch(act4ToBoard ? restartToBoard() : restartPlayAgain());
      } else {
        store.dispatch(requestRestart());
        store.dispatch(confirmRestart());
      }

      const newRunId = getRunIdentity(store.getState());
      expect(newRunId).toBeGreaterThan(oldRunId);

      // Every Interaction_Channel field is at its new-Run value.
      expect(channel.target.get()).toBeNull();
      expect(channel.overlay.get()).toBeNull();
      expect(channel.transitionPlaying.get()).toBe(false);
      expect(channel.pointerLock.get()).toBe('unlocked');
      if (wasLockedOrPending) expect(exitCalls).toBeGreaterThan(exitsBefore);

      // Every Presentation_Contract field reads its new-Run value and is re-tagged to newRunId.
      expect(channel.presentationContract.getPauseOpen()).toBe(false);
      expect(channel.presentationContract.getPressure(newRunId)).toEqual(PRESSURE_OFF);
      expect(channel.presentationContract.getStep(newRunId)).toBeNull();
      expect(channel.presentationContract.getSnapshot()).toEqual({
        pauseOpen: false,
        pressure: { runId: newRunId, value: PRESSURE_OFF },
        presentationStep: { runId: newRunId, value: null },
      });

      // onRunReset cleanup ran once, after the channel fields were already reset.
      expect(cleanupCalls).toBe(1);
      expect(cleanupSawCleanChannel).toBe(true);
    },
    TIMEOUT_MS,
  );

  test.prop(
    [
      startKindArb,
      pressureArb,
      stepRefArb,
      fc.integer({ min: -5, max: 5 }).filter((delta) => delta !== 0),
    ],
    { numRuns: NUM_RUNS },
  )(
    'contract values written with any stale runId tag always read as off / null for the new Run (R29.6)',
    (startKind, pressure, step, staleDelta) => {
      const store = createStore(startState(startKind));
      const { channel, writers } = createInteractionChannel(store);

      if (getPhase(store.getState()) === 'ACT4') {
        store.dispatch(restartPlayAgain());
      } else {
        store.dispatch(requestRestart());
        store.dispatch(confirmRestart());
      }

      const newRunId = getRunIdentity(store.getState());
      const staleRunId = newRunId + staleDelta;
      writers.pressure.set(staleRunId, pressure);
      writers.step.set(staleRunId, step);

      expect(channel.presentationContract.getPressure(newRunId)).toEqual(PRESSURE_OFF);
      expect(channel.presentationContract.getStep(newRunId)).toBeNull();
    },
    TIMEOUT_MS,
  );
});
