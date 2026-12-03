// Feature: rewind-and-debrief, Property 7: Screens depend on state and progress, not on history
//
// Validates: Requirements 1.1, 1.5, 9.10
//
// The expected values are literals (the sequence order and step counts of the
// design's "Sequence data" table); no production helper is used as the oracle
// for the thing it computes.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  advanceBeat,
  cancelRestart,
  choose,
  confirmTestDeposit,
  getBeat,
  getConsequence,
  getFinalChoice,
  getPhase,
  getPhoneActions,
  getTestDepositResult,
  reportBeat4Presented,
  requestRestart,
  setLanguage,
  setReduceEffects,
  type Action,
  type EngineState,
} from '../../engine';
import { applyAll, reachAct3 } from '../../engine/__fixtures__/reach';
import type { SequenceKind, StepRef } from '../../interaction/presentationContract';
import { createHarness } from '../__fixtures__/harness';
import { progressOf } from '../progress';
import { act3ScreenFor, adoptedStepFor, type Act3Screen } from '../router';

const NUM_RUNS = 200;

// Literal oracle: the kinds in ACT3 order and the index of each one's last step.
const KINDS: readonly SequenceKind[] = ['rewind', 'beat1Result', 'beat2', 'beat3', 'beat4', 'consequence'];
const LAST_INDEX: Readonly<Record<SequenceKind, number>> = {
  rewind: 5,
  beat1Result: 1,
  beat2: 4,
  beat3: 3,
  beat4: 5,
  consequence: 1,
};

/** The index of the last step of `kind` that `ref` says has been reached; -1 before the first. */
function literalReached(kind: SequenceKind, ref: StepRef): number {
  const order = KINDS.indexOf(kind) - KINDS.indexOf(ref.kind);
  if (order < 0) return LAST_INDEX[kind];
  if (order > 0) return -1;
  return ref.index;
}

// --- Engine states reached by legal play in ACT3 -----------------------------

type Op =
  | 'confirm'
  | 'advance'
  | 'report'
  | 'transfer'
  | 'decline'
  | 'answer'
  | 'language'
  | 'reduce'
  | 'requestRestart'
  | 'cancelRestart';

const OP_ARB: fc.Arbitrary<Op> = fc.constantFrom<Op>(
  'confirm',
  'advance',
  'advance',
  'advance',
  'report',
  'report',
  'transfer',
  'decline',
  'answer',
  'language',
  'reduce',
  'requestRestart',
  'cancelRestart',
);

function actionOf(op: Op): Action {
  switch (op) {
    case 'confirm':
      return confirmTestDeposit();
    case 'advance':
      return advanceBeat();
    case 'report':
      return reportBeat4Presented();
    case 'transfer':
      return choose('TRANSFER');
    case 'decline':
      return choose('DECLINE');
    case 'answer':
      return choose('ANSWER');
    case 'language':
      return setLanguage('EN');
    case 'reduce':
      return setReduceEffects(true);
    case 'requestRestart':
      return requestRestart();
    case 'cancelRestart':
      return cancelRestart();
  }
}

const ACT3_START = reachAct3();

/** An ACT3 state reached from the Beat 1 start by Actions the Engine accepts or ignores. */
const act3StateArb: fc.Arbitrary<EngineState> = fc
  .array(OP_ARB, { maxLength: 16 })
  .map((ops) => applyAll(ACT3_START, ops.map(actionOf)).state);

const stepRefArb: fc.Arbitrary<StepRef> = fc
  .constantFrom<SequenceKind>(...KINDS)
  .chain((kind) =>
    fc.record({
      kind: fc.constant(kind),
      index: fc.integer({ min: -1, max: LAST_INDEX[kind] }),
      status: fc.constantFrom<StepRef['status']>('running', 'held', 'done'),
    }),
  );

const maybeRefArb: fc.Arbitrary<StepRef | null> = fc.oneof(fc.constant(null), stepRefArb);

// --- Literal expectations read from the Engine selectors ---------------------

/** The screen the Engine selectors alone call for (no rewind). */
function selectorScreen(state: EngineState): Exclude<Act3Screen, { kind: 'rewind' }> {
  if (getConsequence(state) !== null) return { kind: 'consequence' };
  if (getFinalChoice(state) !== null) return { kind: 'beat', beat: 4 };
  const beat = getBeat(state);
  if (beat === null) throw new Error('ACT3 state with no Beat, no Consequence and no Final_Choice');
  return { kind: 'beat', beat };
}

/** The sequence whose items the shown panel lists. */
function itemKindOf(state: EngineState, screen: Exclude<Act3Screen, { kind: 'rewind' }>): SequenceKind {
  if (screen.kind === 'consequence') return 'consequence';
  if (screen.beat === 1) return getTestDepositResult(state) === null ? 'rewind' : 'beat1Result';
  return screen.beat === 2 ? 'beat2' : screen.beat === 3 ? 'beat3' : 'beat4';
}

/** Indexes of the items a panel shows given the effective ref. */
function visibleItems(kind: SequenceKind, ref: StepRef): number[] {
  const reached = progressOf(kind, ref).reached;
  return Array.from({ length: LAST_INDEX[kind] + 1 }, (_, index) => index).filter((index) => index <= reached);
}

function literalItems(kind: SequenceKind, ref: StepRef): number[] {
  const reached = literalReached(kind, ref);
  const items: number[] = [];
  for (let index = 0; index <= LAST_INDEX[kind]; index += 1) if (index <= reached) items.push(index);
  return items;
}

function allItems(kind: SequenceKind): number[] {
  return Array.from({ length: LAST_INDEX[kind] + 1 }, (_, index) => index);
}

function countRuns(property: (counter: () => void) => void): number {
  let runs = 0;
  property(() => {
    runs += 1;
  });
  return runs;
}

describe('Property 7: screens depend on state and progress, not on history', () => {
  it('returns exactly one screen; the rewind only for a running or held rewind ref; else it agrees with the selectors', () => {
    const runs = countRuns((tick) => {
      fc.assert(
        fc.property(act3StateArb, maybeRefArb, (state, ref) => {
          tick();
          expect(getPhase(state)).toBe('ACT3');
          const screen = act3ScreenFor(state, ref);
          const rewinding = ref !== null && ref.kind === 'rewind' && ref.status !== 'done';
          if (rewinding) {
            expect(screen).toEqual({ kind: 'rewind' });
          } else {
            expect(screen.kind).not.toBe('rewind');
            expect(screen).toEqual(selectorScreen(state));
          }
          // Exactly one screen: a single `kind` of the three, with a Beat number only for a Beat.
          expect(['rewind', 'beat', 'consequence']).toContain(screen.kind);
          expect(Object.keys(screen)).toEqual(screen.kind === 'beat' ? ['kind', 'beat'] : ['kind']);
        }),
        { numRuns: NUM_RUNS },
      );
    });
    expect(runs).toBeGreaterThanOrEqual(100);
  });

  it('agrees with getBeat, getConsequence and getFinalChoice whenever it is not the rewind', () => {
    fc.assert(
      fc.property(act3StateArb, maybeRefArb, (state, ref) => {
        const screen = act3ScreenFor(state, ref);
        if (screen.kind === 'rewind') return;
        if (screen.kind === 'consequence') {
          expect(getConsequence(state)).not.toBeNull();
        } else {
          expect(getConsequence(state)).toBeNull();
          expect(screen.beat).toBe(getFinalChoice(state) !== null ? 4 : getBeat(state));
        }
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('with no ref: equals the screen for the adopted ref, is never the rewind, and shows every item', () => {
    const runs = countRuns((tick) => {
      fc.assert(
        fc.property(act3StateArb, (state) => {
          tick();
          const fallback = act3ScreenFor(state, null);
          expect(fallback).toEqual(act3ScreenFor(state, adoptedStepFor(state)));
          expect(fallback.kind).not.toBe('rewind');
          const expected = selectorScreen(state);
          expect(fallback).toEqual(expected);

          const kind = itemKindOf(state, expected);
          const adopted = adoptedStepFor(state);
          expect(adopted).toEqual({ kind, index: LAST_INDEX[kind], status: 'done' });
          expect(progressOf(kind, adopted)).toEqual({ reached: LAST_INDEX[kind], done: true });
          expect(visibleItems(kind, adopted)).toEqual(allItems(kind));
        }),
        { numRuns: NUM_RUNS },
      );
    });
    expect(runs).toBeGreaterThanOrEqual(100);
  });

  it('a Beat panel never shows an item whose step has not been reached', () => {
    const runs = countRuns((tick) => {
      fc.assert(
        fc.property(act3StateArb, stepRefArb, (state, ref) => {
          tick();
          const screen = act3ScreenFor(state, ref);
          if (screen.kind === 'rewind') return;
          const kind = itemKindOf(state, screen);
          const shown = visibleItems(kind, ref);
          expect(shown).toEqual(literalItems(kind, ref));
          for (let index = 0; index <= LAST_INDEX[kind]; index += 1) {
            const reached =
              KINDS.indexOf(kind) < KINDS.indexOf(ref.kind) ||
              (kind === ref.kind && index <= ref.index);
            expect(shown.includes(index)).toBe(reached);
          }
        }),
        { numRuns: NUM_RUNS },
      );
    });
    expect(runs).toBeGreaterThanOrEqual(100);
  });

  it('a controller created late over the same state, and a remount, give the no-step screen and items with no rewind, step, sound or report', () => {
    const runs = countRuns((tick) => {
      fc.assert(
        fc.property(act3StateArb, fc.integer({ min: 0, max: 20_000 }), (state, waitMs) => {
          tick();
          const enabledAtStart = getPhoneActions(state)?.enabled === true;
          const expectedScreen = selectorScreen(state);
          const kind = itemKindOf(state, expectedScreen);
          const h = createHarness({ start: state });
          try {
            h.advance(waitMs);

            // The late controller adopts: one `done` write at most, no sound, no rewind.
            expect(h.stepWrites.length).toBeLessThanOrEqual(1);
            for (const write of h.stepWrites) {
              expect(write.ref).toEqual({ kind, index: LAST_INDEX[kind], status: 'done' });
            }
            expect(h.audio.calls).toEqual([]);
            expect(h.dispatched.every((action) => action.type === 'REPORT_BEAT4_PRESENTED')).toBe(true);
            if (enabledAtStart) expect(h.reports()).toBe(0);
            expect(h.reports()).toBeLessThanOrEqual(1);

            const first = h.screens.view();
            expect(first.screen).toEqual(expectedScreen);
            expect(first.screen).toEqual(act3ScreenFor(h.state(), null));
            const itemsFirst = visibleItems(kind, first.ref ?? adoptedStepFor(h.state()));
            expect(itemsFirst).toEqual(allItems(kind));

            // A remount over the same controller changes nothing.
            const writes = h.stepWrites.length;
            const sounds = h.audio.calls.length;
            const dispatches = h.dispatched.length;
            h.remount();
            h.advance(waitMs);
            const second = h.screens.view();
            expect(second.screen).toEqual(first.screen);
            expect(second.ref).toEqual(first.ref);
            expect(visibleItems(kind, second.ref ?? adoptedStepFor(h.state()))).toEqual(itemsFirst);
            expect(h.stepWrites.length).toBe(writes);
            expect(h.audio.calls.length).toBe(sounds);
            expect(h.dispatched.length).toBe(dispatches);
          } finally {
            h.dispose();
          }
        }),
        { numRuns: NUM_RUNS },
      );
    });
    expect(runs).toBeGreaterThanOrEqual(100);
  });

  it('a remount after a played rewind shows the no-step screen and items, and plays nothing again', () => {
    const runs = countRuns((tick) => {
      fc.assert(
        fc.property(
          fc.array(fc.tuple(fc.integer({ min: 0, max: 1500 }), fc.boolean()), { minLength: 1, maxLength: 8 }),
          (chunks) => {
            tick();
            const h = createHarness({ start: 'ACT2' });
            try {
              h.reconstruct();
              let elapsed = 0;
              for (const [ms, remount] of chunks) {
                h.advance(ms);
                elapsed += ms;
                if (remount) h.remount();
                const view = h.screens.view();
                // The rewind lasts 4000 ms; the screen is the rewind exactly while it runs.
                expect(view.screen).toEqual(elapsed < 4000 ? { kind: 'rewind' } : { kind: 'beat', beat: 1 });
              }
              h.advance(5000);
              const writes = h.stepWrites.length;
              const sounds = h.audio.calls.length;
              const dispatches = h.dispatched.length;
              h.remount();
              h.advance(60_000);
              const after = h.screens.view();
              expect(after.screen).toEqual({ kind: 'beat', beat: 1 });
              expect(after.screen).toEqual(act3ScreenFor(h.state(), null));
              expect(visibleItems('rewind', after.ref ?? adoptedStepFor(h.state()))).toEqual(allItems('rewind'));
              expect(h.stepWrites.length).toBe(writes);
              expect(h.audio.calls.length).toBe(sounds);
              expect(h.dispatched.length).toBe(dispatches);
            } finally {
              h.dispose();
            }
          },
        ),
        { numRuns: NUM_RUNS },
      );
    });
    expect(runs).toBeGreaterThanOrEqual(100);
  });
});
