// Feature: investigation-room, Property 5: Each Engine_Event plays at most once, and never for a stale run
//
// For all finite interleavings of Engine_Events (including duplicate deliveries
// of the same `EventId` and events carrying a `runId` that does not equal the
// `runId` of a later Restart), and for all delayed-effect firing times, a
// scare's visible/audible output occurs at most once per distinct `EventId`, and
// never at all once a Restart has produced a different `getRunIdentity()`
// value, however the delayed timer's firing is interleaved with that Restart.
//
// **Validates: Requirements 3.6, 3.7, 3.9, 3.10, 23.7**
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  acceptCase,
  checkDomain,
  closeObj01Closeup,
  confirmRestart,
  createStore,
  getRunIdentity,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  requestRestart,
  setReduceEffects,
  submitPin,
  type EngineEvent,
  type EventId,
  type ScareId,
} from '../../engine';
import { case01 } from '../../cases';
import { reachAct1 } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import {
  createPlaybackGuard,
  createScarePlayback,
  isWorldScare,
  scarePlan,
  type Scheduler,
  type WorldScareId,
} from '../scares/playback';
import type { WorldSound, WorldSoundCue } from '../sound';

const NUM_RUNS = 200;
const TIMEOUT_MS = 60_000;

/** Deterministic scheduler: fires due timers in due-time (then insertion) order. */
function createFakeScheduler() {
  let now = 0;
  let nextHandle = 1;
  const timers = new Map<number, { readonly due: number; readonly seq: number; readonly run: () => void }>();

  const scheduler: Scheduler = {
    set(run, delayMs) {
      const handle = nextHandle;
      nextHandle += 1;
      timers.set(handle, { due: now + Math.max(0, delayMs), seq: handle, run });
      return handle;
    },
    clear(handle) {
      timers.delete(handle as number);
    },
  };

  function earliestDueBy(limit: number): [number, { readonly due: number; readonly seq: number; readonly run: () => void }] | undefined {
    let best: [number, { readonly due: number; readonly seq: number; readonly run: () => void }] | undefined;
    for (const entry of timers) {
      if (entry[1].due > limit) continue;
      if (
        best === undefined ||
        entry[1].due < best[1].due ||
        (entry[1].due === best[1].due && entry[1].seq < best[1].seq)
      ) {
        best = entry;
      }
    }
    return best;
  }

  return {
    scheduler,
    now: () => now,
    size: () => timers.size,
    advance(ms: number) {
      const target = now + ms;
      for (let next = earliestDueBy(target); next !== undefined; next = earliestDueBy(target)) {
        const [handle, timer] = next;
        timers.delete(handle);
        now = Math.max(now, timer.due);
        timer.run();
      }
      now = target;
    },
  };
}

// --- Property A: createPlaybackGuard directly ------------------------------

type GuardOp =
  | { readonly kind: 'deliver'; readonly runDelta: number; readonly seq: number; readonly delayMs: number }
  | { readonly kind: 'advance'; readonly ms: number }
  | { readonly kind: 'restart'; readonly withCancel: boolean };

const guardOpArb: fc.Arbitrary<GuardOp> = fc.oneof(
  {
    weight: 6,
    arbitrary: fc.record({
      kind: fc.constant('deliver' as const),
      // Mix of current run (0), earlier runs (-1, -2) and a future run (+1).
      runDelta: fc.constantFrom(0, 0, 0, -1, -2, 1),
      // Small seq pool so duplicate EventIds occur often.
      seq: fc.integer({ min: 0, max: 4 }),
      delayMs: fc.integer({ min: 0, max: 4000 }),
    }),
  },
  {
    weight: 4,
    arbitrary: fc.integer({ min: 0, max: 5000 }).map((ms): GuardOp => ({ kind: 'advance', ms })),
  },
  {
    weight: 2,
    arbitrary: fc.boolean().map((withCancel): GuardOp => ({ kind: 'restart', withCancel })),
  },
);

const guardOpsArb = fc.array(guardOpArb, { minLength: 1, maxLength: 60, size: 'max' });

const eventKey = (id: EventId): string => `${id.runId}:${id.seq}`;

// --- Property B: createScarePlayback with real EngineStore + Channel -------

type PlaybackOp =
  | { readonly kind: 'triggerScare01' }
  | { readonly kind: 'triggerScare02' }
  | { readonly kind: 'triggerScare03' }
  | { readonly kind: 'triggerScare04' }
  | { readonly kind: 'deliverDuplicate'; readonly index: number }
  | { readonly kind: 'deliverSynthetic'; readonly scare: ScareId; readonly runDelta: number; readonly seq: number }
  | { readonly kind: 'deliverClue'; readonly seq: number }
  | { readonly kind: 'setReduce'; readonly on: boolean }
  | { readonly kind: 'advance'; readonly ms: number }
  | { readonly kind: 'restart' };

const scareIdArb = fc.constantFrom<ScareId>('SCARE_01', 'SCARE_02', 'SCARE_03', 'SCARE_04', 'SCARE_05');

const playbackOpArb: fc.Arbitrary<PlaybackOp> = fc.oneof(
  { weight: 3, arbitrary: fc.constant<PlaybackOp>({ kind: 'triggerScare01' }) },
  { weight: 3, arbitrary: fc.constant<PlaybackOp>({ kind: 'triggerScare02' }) },
  { weight: 2, arbitrary: fc.constant<PlaybackOp>({ kind: 'triggerScare03' }) },
  { weight: 3, arbitrary: fc.constant<PlaybackOp>({ kind: 'triggerScare04' }) },
  { weight: 4, arbitrary: fc.nat({ max: 20 }).map((index): PlaybackOp => ({ kind: 'deliverDuplicate', index })) },
  {
    weight: 4,
    arbitrary: fc.record({
      kind: fc.constant('deliverSynthetic' as const),
      scare: scareIdArb,
      runDelta: fc.constantFrom(0, 0, -1, -2, 1),
      seq: fc.integer({ min: 0, max: 4 }),
    }),
  },
  { weight: 1, arbitrary: fc.integer({ min: 0, max: 4 }).map((seq): PlaybackOp => ({ kind: 'deliverClue', seq })) },
  { weight: 2, arbitrary: fc.boolean().map((on): PlaybackOp => ({ kind: 'setReduce', on })) },
  { weight: 4, arbitrary: fc.constantFrom(0, 100, 300, 500, 1000, 2999, 3000, 5000).map((ms): PlaybackOp => ({ kind: 'advance', ms })) },
  { weight: 2, arbitrary: fc.constant<PlaybackOp>({ kind: 'restart' }) },
);

const playbackOpsArb = fc.array(playbackOpArb, { minLength: 1, maxLength: 50, size: 'max' });

describe('Property 5: Each Engine_Event plays at most once, and never for a stale run', () => {
  test.prop([guardOpsArb], { numRuns: NUM_RUNS })(
    'playback guard accepts each EventId at most once, drops stale runs even without cancelAll, and clears on cancelAll',
    (ops) => {
      const timers = createFakeScheduler();
      let currentRun = 1;
      const guard = createPlaybackGuard({ currentRunId: () => currentRun, scheduler: timers.scheduler });

      const acceptedCounts = new Map<string, number>();
      const delayedFireCounts = new Map<string, number>();
      const firedStale: string[] = [];

      for (const op of ops) {
        switch (op.kind) {
          case 'deliver': {
            const id: EventId = { runId: currentRun + op.runDelta, seq: op.seq };
            const key = eventKey(id);
            const accepted = guard.accept(id);
            const alreadyAccepted = (acceptedCounts.get(key) ?? 0) > 0;
            const shouldAccept = id.runId === currentRun && !alreadyAccepted;
            expect(accepted).toBe(shouldAccept);

            if (accepted) {
              acceptedCounts.set(key, (acceptedCounts.get(key) ?? 0) + 1);
              guard.later(id, op.delayMs, () => {
                if (id.runId !== currentRun) firedStale.push(`${key}@run=${currentRun}`);
                delayedFireCounts.set(key, (delayedFireCounts.get(key) ?? 0) + 1);
              });
            }
            break;
          }
          case 'advance':
            timers.advance(op.ms);
            break;
          case 'restart':
            currentRun += 1;
            if (op.withCancel) {
              guard.cancelAll();
              expect(guard.pending()).toBe(0);
              expect(timers.size()).toBe(0);
            }
            break;
        }
      }

      // Advance well past every possible delay: nothing from a stale run may fire.
      timers.advance(10_000);
      expect(firedStale).toEqual([]);
      for (const count of acceptedCounts.values()) expect(count).toBe(1);
      for (const count of delayedFireCounts.values()) expect(count).toBe(1);
    },
    TIMEOUT_MS,
  );

  test.prop([playbackOpsArb, fc.boolean()], { numRuns: NUM_RUNS })(
    'createScarePlayback over a real EngineStore plays each world-scare EventId at most once and never emits output for a stale run',
    (ops, wireRunReset) => {
      const store = createStore(reachAct1());
      const { channel } = createInteractionChannel(store);
      const timers = createFakeScheduler();

      let reduceEffects = false;
      const seenEvents: EngineEvent[] = [];
      const startedByRun: { scare: WorldScareId; runAtOutput: number }[] = [];
      const markerByRun: { scare: WorldScareId; runAtOutput: number }[] = [];
      const soundsByRun: { cue: WorldSoundCue; runAtOutput: number }[] = [];
      let stopAllCalls = 0;

      // Track expected counts by EventId directly against what playback.handle receives.
      const acceptedById = new Map<string, { scare: WorldScareId; runId: number; sounds: number }>();
      const staleOutputs: string[] = [];

      const sound: WorldSound = {
        play(cue) {
          soundsByRun.push({ cue, runAtOutput: getRunIdentity(store.getState()) });
        },
        stopAll() {
          stopAllCalls += 1;
        },
      };

      const playback = createScarePlayback({
        currentRunId: () => getRunIdentity(store.getState()),
        scheduler: timers.scheduler,
        sound,
        start(scare) {
          startedByRun.push({ scare, runAtOutput: getRunIdentity(store.getState()) });
        },
        onScarePlayed(scare) {
          markerByRun.push({ scare, runAtOutput: getRunIdentity(store.getState()) });
        },
      });

      if (wireRunReset) channel.onRunReset(() => playback.cancel());

      const deliver = (event: EngineEvent): void => {
        const runNow = getRunIdentity(store.getState());
        const startsBefore = startedByRun.length;
        const markersBefore = markerByRun.length;
        const soundsBefore = soundsByRun.length;

        playback.handle(event, reduceEffects);

        const startedNow = startedByRun.length - startsBefore;
        const markedNow = markerByRun.length - markersBefore;
        const immediateSoundsNow = soundsByRun.length - soundsBefore;

        if (event.kind !== 'SCARE' || !isWorldScare(event.scare)) {
          expect(startedNow).toBe(0);
          expect(markedNow).toBe(0);
          expect(immediateSoundsNow).toBe(0);
          return;
        }

        const key = eventKey(event.id);
        if (event.id.runId !== runNow) {
          if (startedNow > 0 || markedNow > 0 || immediateSoundsNow > 0) {
            staleOutputs.push(`immediate ${key}@run=${runNow}`);
          }
          return;
        }

        if (acceptedById.has(key)) {
          expect(startedNow).toBe(0);
          expect(markedNow).toBe(0);
          expect(immediateSoundsNow).toBe(0);
        } else {
          expect(startedNow).toBe(1);
          expect(markedNow).toBe(1);
          const plan = scarePlan(event.scare, reduceEffects)!;
          const expectedImmediate = plan.sounds.filter((s) => s.atMs <= 0).length;
          expect(immediateSoundsNow).toBe(expectedImmediate);
          acceptedById.set(key, { scare: event.scare, runId: event.id.runId, sounds: plan.sounds.length });
        }
      };

      const unsubscribe = store.subscribeEvents((event) => {
        seenEvents.push(event);
        deliver(event);
      });

      for (const op of ops) {
        switch (op.kind) {
          case 'triggerScare01':
            store.dispatch(openObj01Closeup());
            store.dispatch(closeObj01Closeup());
            break;
          case 'triggerScare02':
            store.dispatch(pickUpLoanNote());
            break;
          case 'triggerScare03':
            store.dispatch(checkDomain());
            break;
          case 'triggerScare04':
            store.dispatch(openPhone());
            store.dispatch(submitPin(case01.phonePin));
            store.dispatch(openThread(2));
            break;
          case 'deliverDuplicate':
            if (seenEvents.length > 0) {
              deliver(seenEvents[op.index % seenEvents.length]);
            }
            break;
          case 'deliverSynthetic':
            deliver({
              kind: 'SCARE',
              scare: op.scare,
              id: { runId: getRunIdentity(store.getState()) + op.runDelta, seq: 1000 + op.seq },
            });
            break;
          case 'deliverClue':
            deliver({
              kind: 'CLUE_COLLECTED',
              clueId: 'CLUE_01',
              id: { runId: getRunIdentity(store.getState()), seq: 2000 + op.seq },
            });
            break;
          case 'setReduce':
            reduceEffects = op.on;
            store.dispatch(setReduceEffects(op.on));
            break;
          case 'advance': {
            const runNow = getRunIdentity(store.getState());
            const soundsBefore = soundsByRun.length;
            timers.advance(op.ms);
            // Any delayed sound fired during this advance must belong to a scare accepted in runNow.
            const activeRunAccepted = [...acceptedById.values()].some((entry) => entry.runId === runNow);
            if (!activeRunAccepted && soundsByRun.length > soundsBefore) {
              staleOutputs.push(`delayed@run=${runNow}`);
            }
            break;
          }
          case 'restart': {
            const stopsBefore = stopAllCalls;
            store.dispatch(requestRestart());
            store.dispatch(confirmRestart());
            if (wireRunReset) {
              expect(timers.size()).toBe(0);
              expect(stopAllCalls).toBe(stopsBefore + 1);
            }
            // Re-enter ACT1 in the new Run so subsequent triggers can emit fresh scares.
            store.dispatch(acceptCase());
            break;
          }
        }
      }

      // Final restart followed by long advance: zero delayed outputs from the old Run may fire!
      store.dispatch(requestRestart());
      store.dispatch(confirmRestart());
      const finalSoundsBefore = soundsByRun.length;
      const finalStartsBefore = startedByRun.length;
      timers.advance(10_000);
      expect(soundsByRun.length).toBe(finalSoundsBefore);
      expect(startedByRun.length).toBe(finalStartsBefore);
      expect(staleOutputs).toEqual([]);

      // Total starts and markers equal total distinct accepted EventIds (never duplicated).
      expect(startedByRun.length).toBe(acceptedById.size);
      expect(markerByRun.length).toBe(acceptedById.size);

      // Total sounds played never exceed the sum of sounds planned for distinct accepted EventIds.
      const maxPlannedSounds = [...acceptedById.values()].reduce((sum, entry) => sum + entry.sounds, 0);
      expect(soundsByRun.length).toBeLessThanOrEqual(maxPlannedSounds);

      unsubscribe();
    },
    TIMEOUT_MS,
  );
});
