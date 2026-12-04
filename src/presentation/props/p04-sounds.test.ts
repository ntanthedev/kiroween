// Feature: rewind-and-debrief, Property 4: Sounds play once and hold their position
//
// For any sequence with cues and any interleaving of pauses and resumes, each
// cue is played exactly once, a handle's `positionMs` equals the running time
// since it started (it does not advance while paused), a pause pauses every
// live handle (including the ringtone the controller holds after `beat4` is
// done), a resume resumes the same handles, and after a run change every
// handle of the old run is stopped.
//
// **Validates: Requirements 9.12, 9.13, 17.1**
//
// How the test works:
//
// - Property A drives one `Sequencer` over arbitrary sequence definitions that
//   have cues (both the real ACT3 sequence tables and generated definitions
//   containing one-shots, sequence-ending loops and outliving loops) and any
//   interleaving of clock advances, pauses and resumes, ending with a Run
//   change (`cancel`). An independent model tracks running time and expects:
//   each reached cue played once, exact `positionMs` equal to running time
//   since its step's `atMs`, every live handle paused while held and resumed
//   with the same handle IDs, and every handle stopped after cancellation.
// - Property B drives the real `PresentationController` through the harness
//   (real Engine store, real Presentation_Contract, FakeClock, FakeAudio) over
//   ACT3 sequences with cues (heavily exercising Beat 4 so the ringtone is
//   taken over after `settled`), interleaving advances, pauses, resumes,
//   remounts and preference changes, and ending with either a Final_Choice or
//   a Restart (while running or while paused, with the channel reset listener
//   subscribed before or after the controller). An independent model tracks
//   the Beat 4 ringtone's exact running time across both `running` and `done`
//   states, verifies pause/resume of the same handle without replay, verifies
//   ringtone stop on Final_Choice, and verifies every handle of the old Run is
//   stopped once with zero later calls after a Restart.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  advanceBeat,
  confirmRestart,
  confirmTestDeposit,
  getPhoneActions,
  requestRestart,
  setLanguage,
  setReduceEffects,
  type EngineState,
} from '../../engine';
import { applyAll, reachAct3 } from '../../engine/__fixtures__/reach';
import { createFakeAudio } from '../__fixtures__/FakeAudio';
import { createFakeClock } from '../__fixtures__/FakeClock';
import { createHarness, type Harness } from '../__fixtures__/harness';
import type { CueId } from '../ports';
import { createSequencer } from '../sequencer';
import { SEQUENCES, type SequenceDef, type StepCue, type StepDef } from '../sequences';

const NUM_RUNS = 200;
const TIMEOUT_MS = 60_000;

// ---------------------------------------------------------------------------
// Property A: Sequencer over arbitrary cue-bearing sequences
// ---------------------------------------------------------------------------

const CUE_IDS: readonly CueId[] = [
  'rewindCassette',
  'heavyBreathing',
  'ting',
  'messagePing',
  'phoneVibrate',
  'ringtone',
  'frozenThud',
];

const stepCueArb: fc.Arbitrary<StepCue> = fc.oneof(
  { weight: 5, arbitrary: fc.constantFrom(...CUE_IDS).map((cue): StepCue => ({ cue })) },
  {
    weight: 1,
    arbitrary: fc.constantFrom(...CUE_IDS).map((cue): StepCue => ({ cue, loop: true, stopAt: 'sequenceEnd' })),
  },
  {
    weight: 2,
    arbitrary: fc.constantFrom<CueId>('ringtone').map((cue): StepCue => ({ cue, loop: true, stopAt: 'never' })),
  },
);

const randomCueDefArb: fc.Arbitrary<SequenceDef> = fc
  .array(
    fc.record({
      gap: fc.integer({ min: 0, max: 1500 }),
      cues: fc.array(stepCueArb, { minLength: 0, maxLength: 2 }),
    }),
    { minLength: 1, maxLength: 7 },
  )
  .filter((rows) => rows.some((row) => row.cues.length > 0))
  .map((rows) => {
    let at = 0;
    const steps: StepDef[] = rows.map((row, index) => {
      at += row.gap;
      return { id: `s${index}`, atMs: at, cues: row.cues };
    });
    return { kind: 'beat4', steps };
  });

const realCueDefArb: fc.Arbitrary<SequenceDef> = fc.constantFrom(
  SEQUENCES.rewind,
  SEQUENCES.beat1Result,
  SEQUENCES.beat2,
  SEQUENCES.beat3,
  SEQUENCES.beat4,
);

const cueDefArb: fc.Arbitrary<SequenceDef> = fc.oneof(realCueDefArb, randomCueDefArb);

type SeqOp =
  | { readonly op: 'advance'; readonly ms: number }
  | { readonly op: 'pause' }
  | { readonly op: 'resume' };

const seqOpArb: fc.Arbitrary<SeqOp> = fc.oneof(
  { weight: 5, arbitrary: fc.integer({ min: 0, max: 2500 }).map((ms): SeqOp => ({ op: 'advance', ms })) },
  { weight: 2, arbitrary: fc.constant<SeqOp>({ op: 'pause' }) },
  { weight: 2, arbitrary: fc.constant<SeqOp>({ op: 'resume' }) },
);

const seqOpsArb = fc.array(seqOpArb, { minLength: 1, maxLength: 35, size: 'max' });

describe('Property 4 (sequencer): sounds play once and hold their position', () => {
  test.prop([cueDefArb, seqOpsArb], { numRuns: NUM_RUNS })(
    'each cue plays once, positionMs tracks running time while not paused, and cancel stops live handles',
    (def, ops) => {
      const clock = createFakeClock();
      const audio = createFakeAudio(clock);
      let currentRun = true;
      const sequencer = createSequencer({
        def,
        runId: 1,
        isCurrentRun: (runId) => currentRun && runId === 1,
        clock,
        audio,
        onStep: () => {},
      });

      // Independent model for every cue started while the sequence runs.
      type ModeledCue = {
        readonly cue: CueId;
        readonly loop: boolean;
        readonly stopAt: 'sequenceEnd' | 'never';
        readonly startedAtRunMs: number;
      };
      const expectedCues: ModeledCue[] = [];
      let runningMs = 0;
      let paused = false;
      let finishedAtRunMs: number | null = null;
      const lastStepAt = def.steps[def.steps.length - 1]?.atMs ?? 0;

      const collectDue = (upToRunMs: number): void => {
        const already = expectedCues.length;
        let seen = 0;
        for (const step of def.steps) {
          if (step.atMs > upToRunMs) break;
          for (const cue of step.cues ?? []) {
            if (seen >= already) {
              expectedCues.push({
                cue: cue.cue,
                loop: cue.loop === true,
                stopAt: cue.stopAt ?? 'sequenceEnd',
                startedAtRunMs: step.atMs,
              });
            }
            seen += 1;
          }
        }
        if (finishedAtRunMs === null && upToRunMs >= lastStepAt) {
          finishedAtRunMs = lastStepAt;
        }
      };

      const checkWhileActive = (): void => {
        // Every reached cue was played exactly once, in order.
        const plays = audio.calls.filter((call) => call.op === 'play');
        expect(plays).toHaveLength(expectedCues.length);
        expect(audio.handles).toHaveLength(expectedCues.length);
        expectedCues.forEach((modeled, index) => {
          const handle = audio.handles[index];
          expect(handle).toBeDefined();
          if (handle === undefined) return;
          expect(handle.cue).toBe(modeled.cue);
          expect(handle.loop).toBe(modeled.loop);
          if (finishedAtRunMs === null) {
            expect(handle.state).toBe(paused ? 'paused' : 'playing');
            expect(handle.positionMs).toBe(runningMs - modeled.startedAtRunMs);
          } else if (modeled.loop && modeled.stopAt === 'sequenceEnd') {
            expect(handle.state).toBe('stopped');
            expect(handle.positionMs).toBe(finishedAtRunMs - modeled.startedAtRunMs);
          }
        });
      };

      sequencer.start();
      collectDue(0);
      checkWhileActive();

      for (const op of ops) {
        if (op.op === 'advance') {
          const positionsBefore = audio.handles.map((handle) => handle.positionMs);
          clock.advance(op.ms);
          if (finishedAtRunMs === null) {
            if (!paused) {
              runningMs += op.ms;
              collectDue(runningMs);
            } else {
              // While paused, no handle's positionMs may advance.
              expect(audio.handles.map((handle) => handle.positionMs)).toEqual(positionsBefore);
            }
          }
        } else if (op.op === 'pause') {
          const playsBefore = audio.calls.filter((call) => call.op === 'play').length;
          sequencer.pause();
          if (finishedAtRunMs === null) paused = true;
          expect(audio.calls.filter((call) => call.op === 'play')).toHaveLength(playsBefore);
        } else {
          const playsBefore = audio.calls.filter((call) => call.op === 'play').length;
          const idsBefore = audio.handles.map((handle) => handle.id);
          sequencer.resume();
          if (finishedAtRunMs === null) paused = false;
          // Resuming continues the exact same handles and replays no cue.
          expect(audio.calls.filter((call) => call.op === 'play')).toHaveLength(playsBefore);
          expect(audio.handles.map((handle) => handle.id)).toEqual(idsBefore);
        }
        checkWhileActive();
      }

      // Run change cancels the sequencer: every still-managed handle stops and no play follows.
      currentRun = false;
      const outlivingIds = sequencer.outlivingLoops();
      sequencer.cancel();
      if (finishedAtRunMs === null) {
        expect(audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
      } else {
        for (const handle of outlivingIds) {
          const fake = audio.handles.find((candidate) => candidate === handle);
          expect(fake?.state).toBe('stopped');
        }
      }
      const callsAfterCancel = audio.calls.length;
      clock.advance(600_000);
      expect(audio.calls).toHaveLength(callsAfterCancel);
    },
    TIMEOUT_MS,
  );
});

// ---------------------------------------------------------------------------
// Property B: Controller sound hold, held ringtone and Run-change cleanup
// ---------------------------------------------------------------------------

/** ACT3 Beat 3 through the normal play path; `advanceBeat()` starts Beat 4 at t = 0. */
const BEAT3: EngineState = applyAll(reachAct3(), [confirmTestDeposit(), advanceBeat(), advanceBeat()]).state;
const BEAT1_AFTER_CONFIRM: EngineState = applyAll(reachAct3(), [confirmTestDeposit()]).state;
const BEAT2_STATE: EngineState = applyAll(BEAT1_AFTER_CONFIRM, [advanceBeat()]).state;

type StartSeq = 'rewind' | 'beat1Result' | 'beat2' | 'beat3' | 'beat4';

type CtlOp =
  | { readonly op: 'advance'; readonly ms: number }
  | { readonly op: 'openPause' }
  | { readonly op: 'closePause' }
  | { readonly op: 'remount' }
  | { readonly op: 'language'; readonly language: 'VI' | 'EN' }
  | { readonly op: 'reduce'; readonly on: boolean };

type EndMode = 'restartRunning' | 'restartPaused' | 'chooseThenRestart';

type CtlScenario = {
  readonly seq: StartSeq;
  readonly resetListener: 'before' | 'after';
  readonly ops: readonly CtlOp[];
  readonly end: EndMode;
  readonly choice: 'TRANSFER' | 'DECLINE' | 'ANSWER';
};

const ctlOpArb: fc.Arbitrary<CtlOp> = fc.oneof(
  {
    weight: 6,
    arbitrary: fc
      .oneof(fc.constantFrom(0, 1, 200, 400, 600, 1000, 1600, 2200, 3800, 5400, 6000), fc.integer({ min: 1, max: 3000 }))
      .map((ms): CtlOp => ({ op: 'advance', ms })),
  },
  { weight: 3, arbitrary: fc.constant<CtlOp>({ op: 'openPause' }) },
  { weight: 3, arbitrary: fc.constant<CtlOp>({ op: 'closePause' }) },
  { weight: 1, arbitrary: fc.constant<CtlOp>({ op: 'remount' }) },
  { weight: 1, arbitrary: fc.constantFrom<'VI' | 'EN'>('VI', 'EN').map((language): CtlOp => ({ op: 'language', language })) },
  { weight: 1, arbitrary: fc.boolean().map((on): CtlOp => ({ op: 'reduce', on })) },
);

const ctlScenarioArb: fc.Arbitrary<CtlScenario> = fc.record({
  // Weight Beat 4 heavily so held-ringtone pause/resume and Final_Choice are thoroughly exercised.
  seq: fc.oneof(
    { weight: 5, arbitrary: fc.constant<StartSeq>('beat4') },
    { weight: 1, arbitrary: fc.constantFrom<StartSeq>('rewind', 'beat1Result', 'beat2', 'beat3') },
  ),
  resetListener: fc.constantFrom<'before' | 'after'>('before', 'after'),
  ops: fc.array(ctlOpArb, { minLength: 1, maxLength: 30, size: 'max' }),
  end: fc.constantFrom<EndMode>('restartRunning', 'restartPaused', 'chooseThenRestart'),
  choice: fc.constantFrom<'TRANSFER' | 'DECLINE' | 'ANSWER'>('TRANSFER', 'DECLINE', 'ANSWER'),
});

/** Starts the target sequence cleanly at clock 0 with zero prior cues. */
function startControllerSequence(seq: StartSeq, resetListener: 'before' | 'after'): Harness {
  switch (seq) {
    case 'rewind': {
      const h = createHarness({ start: 'ACT2', resetListener });
      h.reconstruct();
      return h;
    }
    case 'beat1Result': {
      const h = createHarness({ start: 'ACT3', resetListener });
      h.store.dispatch(confirmTestDeposit());
      return h;
    }
    case 'beat2': {
      const h = createHarness({ start: BEAT1_AFTER_CONFIRM, resetListener });
      h.store.dispatch(advanceBeat());
      return h;
    }
    case 'beat3': {
      const h = createHarness({ start: BEAT2_STATE, resetListener });
      h.store.dispatch(advanceBeat());
      return h;
    }
    case 'beat4': {
      const h = createHarness({ start: BEAT3, resetListener });
      h.store.dispatch(advanceBeat());
      return h;
    }
  }
}

type Stats = {
  pausedDuringBeat4RunningWithRingtone: number;
  pausedDuringBeat4DoneWithHeldRingtone: number;
  resumedHeldRingtone: number;
  choseStoppingRingtone: number;
  restartedPausedWithHeldRingtone: number;
  restartedUnpausedWithHeldRingtone: number;
};

function emptyStats(): Stats {
  return {
    pausedDuringBeat4RunningWithRingtone: 0,
    pausedDuringBeat4DoneWithHeldRingtone: 0,
    resumedHeldRingtone: 0,
    choseStoppingRingtone: 0,
    restartedPausedWithHeldRingtone: 0,
    restartedUnpausedWithHeldRingtone: 0,
  };
}

function runControllerScenario(scenario: CtlScenario, stats: Stats): void {
  const def = SEQUENCES[scenario.seq];
  const lastStepAt = def.steps[def.steps.length - 1]?.atMs ?? 0;
  const h = startControllerSequence(scenario.seq, scenario.resetListener);

  try {
    type ExpectedCue = {
      readonly cue: CueId;
      readonly loop: boolean;
      readonly outlives: boolean;
      readonly startedAtRunMs: number;
    };
    const expected: ExpectedCue[] = [];
    // Total unpaused clock time since the sequence started (keeps counting after `done` for held ringtone!).
    let unpausedMs = 0;
    let paused = false;
    let finished = false;

    const collectDue = (): void => {
      let seen = 0;
      for (const step of def.steps) {
        if (step.atMs > unpausedMs) break;
        for (const cue of step.cues ?? []) {
          if (seen >= expected.length) {
            expected.push({
              cue: cue.cue,
              loop: cue.loop === true,
              outlives: cue.stopAt === 'never',
              startedAtRunMs: step.atMs,
            });
          }
          seen += 1;
        }
      }
      if (unpausedMs >= lastStepAt) finished = true;
    };

    const verifyHandles = (): void => {
      const plays = h.audio.calls.filter((call) => call.op === 'play');
      expect(plays).toHaveLength(expected.length);
      expect(h.audio.handles).toHaveLength(expected.length);
      expected.forEach((modeled, index) => {
        const handle = h.audio.handles[index];
        expect(handle).toBeDefined();
        if (handle === undefined) return;
        expect(handle.cue).toBe(modeled.cue);
        expect(handle.loop).toBe(modeled.loop);
        if (!finished) {
          // While running/held, EVERY live handle pauses and resumes together and tracks running time.
          expect(handle.state).toBe(paused ? 'paused' : 'playing');
          expect(handle.positionMs).toBe(unpausedMs - modeled.startedAtRunMs);
        } else if (modeled.outlives) {
          // After `beat4` finishes, the controller owns the ringtone: pauses on pauseOpen, resumes on close.
          expect(handle.state).toBe(paused ? 'paused' : 'playing');
          expect(handle.positionMs).toBe(unpausedMs - modeled.startedAtRunMs);
        }
      });
    };

    collectDue();
    verifyHandles();

    for (const op of scenario.ops) {
      switch (op.op) {
        case 'advance': {
          const ringtoneIdx = expected.findIndex((entry) => entry.outlives);
          const ringtonePosBefore = ringtoneIdx >= 0 ? h.audio.handles[ringtoneIdx]?.positionMs : undefined;
          const allPosBefore = h.audio.handles.map((handle) => handle.positionMs);
          h.advance(op.ms);
          if (!paused) {
            unpausedMs += op.ms;
            collectDue();
          } else {
            if (!finished) {
              expect(h.audio.handles.map((handle) => handle.positionMs)).toEqual(allPosBefore);
            }
            if (ringtoneIdx >= 0) {
              expect(h.audio.handles[ringtoneIdx]?.positionMs).toBe(ringtonePosBefore);
            }
          }
          break;
        }
        case 'openPause': {
          const playsBefore = h.audio.calls.filter((call) => call.op === 'play').length;
          const wasPaused = paused;
          h.openPause();
          paused = true;
          expect(h.audio.calls.filter((call) => call.op === 'play')).toHaveLength(playsBefore);
          if (!wasPaused && scenario.seq === 'beat4' && expected.some((entry) => entry.outlives)) {
            if (finished) stats.pausedDuringBeat4DoneWithHeldRingtone += 1;
            else stats.pausedDuringBeat4RunningWithRingtone += 1;
          }
          break;
        }
        case 'closePause': {
          const playsBefore = h.audio.calls.filter((call) => call.op === 'play').length;
          const idsBefore = h.audio.handles.map((handle) => handle.id);
          const wasPaused = paused;
          h.closePause();
          paused = false;
          expect(h.audio.calls.filter((call) => call.op === 'play')).toHaveLength(playsBefore);
          expect(h.audio.handles.map((handle) => handle.id)).toEqual(idsBefore);
          if (wasPaused && finished && expected.some((entry) => entry.outlives)) {
            stats.resumedHeldRingtone += 1;
          }
          break;
        }
        case 'remount': {
          const callsBefore = h.audio.calls.length;
          h.remount();
          expect(h.audio.calls).toHaveLength(callsBefore);
          break;
        }
        case 'language': {
          const callsBefore = h.audio.calls.length;
          h.store.dispatch(setLanguage(op.language));
          expect(h.audio.calls).toHaveLength(callsBefore);
          break;
        }
        case 'reduce': {
          const callsBefore = h.audio.calls.length;
          h.store.dispatch(setReduceEffects(op.on));
          expect(h.audio.calls).toHaveLength(callsBefore);
          break;
        }
      }
      verifyHandles();
    }

    // End phase: either choose in Beat 4 (when enabled) then restart, or restart directly.
    if (scenario.end === 'chooseThenRestart' && scenario.seq === 'beat4' && getPhoneActions(h.state())?.enabled === true) {
      if (paused) {
        h.closePause();
        paused = false;
      }
      const ringtone = h.audio.handles.find((handle) => handle.cue === 'ringtone');
      expect(ringtone).toBeDefined();
      const posAtChoose = ringtone?.positionMs;
      const result = h.controller.choiceGate.activate(scenario.choice, { kind: 'click', detail: 1 });
      expect(result.kind).toBe('recorded');
      expect(ringtone?.state).toBe('stopped');
      expect(ringtone?.positionMs).toBe(posAtChoose);
      stats.choseStoppingRingtone += 1;
      // Later pause/resume does not resume the stopped ringtone.
      const ringtoneCallsAfterChoose = h.audio.calls.filter((call) => call.handleId === ringtone?.id).length;
      h.openPause();
      h.advance(1000);
      h.closePause();
      expect(h.audio.calls.filter((call) => call.handleId === ringtone?.id)).toHaveLength(ringtoneCallsAfterChoose);
      h.restart();
    } else if (scenario.end === 'restartPaused') {
      if (!paused) {
        h.openPause();
        paused = true;
      }
      if (finished && expected.some((entry) => entry.outlives)) {
        stats.restartedPausedWithHeldRingtone += 1;
      }
      const resumesBefore = h.audio.calls.filter((call) => call.op === 'resume').length;
      h.store.dispatch(requestRestart());
      h.store.dispatch(confirmRestart());
      expect(h.audio.calls.filter((call) => call.op === 'resume')).toHaveLength(resumesBefore);
    } else {
      if (paused) {
        h.closePause();
        paused = false;
      }
      if (finished && expected.some((entry) => entry.outlives)) {
        stats.restartedUnpausedWithHeldRingtone += 1;
      }
      h.restart();
    }

    // After the Run change: every handle of the old Run is stopped (each stopped exactly once),
    // and no further play/pause/resume/stop call occurs however far time advances.
    expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
    for (const handle of h.audio.handles) {
      expect(h.audio.calls.filter((call) => call.handleId === handle.id && call.op === 'stop')).toHaveLength(1);
    }
    const callsAtEnd = h.audio.calls.length;
    h.closePause();
    h.openPause();
    h.closePause();
    h.advance(600_000);
    expect(h.audio.calls).toHaveLength(callsAtEnd);
  } finally {
    h.dispose();
  }
}

describe('Property 4 (controller): sounds play once, hold position across pauses and stop on Run change', () => {
  test.prop([ctlScenarioArb], { numRuns: NUM_RUNS })(
    'holds running sounds and the post-settled ringtone on pause, resumes the same handles and stops all on Restart',
    (scenario) => {
      runControllerScenario(scenario, emptyStats());
    },
    TIMEOUT_MS,
  );

  it('the generated scenarios cover pauses before and after Beat 4 settles, Final_Choice stop and paused/unpaused Restarts', () => {
    const stats = emptyStats();
    for (const scenario of fc.sample(ctlScenarioArb, { numRuns: 200, seed: 4 })) {
      runControllerScenario(scenario, stats);
    }
    expect(stats.pausedDuringBeat4RunningWithRingtone).toBeGreaterThan(0);
    expect(stats.pausedDuringBeat4DoneWithHeldRingtone).toBeGreaterThan(10);
    expect(stats.resumedHeldRingtone).toBeGreaterThan(5);
    expect(stats.choseStoppingRingtone).toBeGreaterThan(5);
    expect(stats.restartedPausedWithHeldRingtone).toBeGreaterThan(5);
    expect(stats.restartedUnpausedWithHeldRingtone).toBeGreaterThan(5);
  }, TIMEOUT_MS);
});
