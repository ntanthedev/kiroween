// Feature: rewind-and-debrief, Property 5: Beat 4 is reported only at the right moments
// For any interleaving of clock advances, pause open and close, Restart_Confirmation
// open and cancel, UI remounts, Language changes and a restart, driven against the
// real Engine store at Beat 4, and for a controller created either before Beat 4 or
// over a Beat 4 state with no `presentationStep`: `reportBeat4Presented` is
// dispatched only when the Beat 4 Run equals `getRunIdentity`, `getBeat` is 4, the
// `settled` step has been reached or Beat 4 was adopted as done,
// `getPhoneActions().enabled` is false and `getRestartConfirmation` is false; it is
// never dispatched before `settled` in a played sequence; it is never dispatched by
// a remount; the number of dispatches does not exceed one plus the number of
// pause-close and confirmation-cancel events that followed `settled` (or the
// adoption) while the Engine had not recorded it; and once
// `getPhoneActions().enabled` is true no further dispatch happens.
//
// **Validates: Requirements 9.5, 9.6, 9.14, 17.3**
//
// How the test works:
//
// - Each generated step is one fc.Command. fc.modelRun runs it on a real harness
//   (real Engine store, real Presentation_Contract, FakeClock, FakeAudio, the real
//   controller) and on `Beat4Model`.
// - `Beat4Model` is written from the requirement, not from `beat4Reporter.ts`. It
//   keeps the Beat 4 Run, the running time of the Beat 4 sequence (counted only
//   while the Pause_Menu is closed, `settled` at the literal 6000 ms), whether
//   `settled` was reached (or Beat 4 was adopted as done), and how many retry events
//   (pause close, confirmation cancel) followed while the Engine had not recorded
//   the report.
// - Every `REPORT_BEAT4_PRESENTED` dispatch is observed in the harness `drop` hook,
//   before the Engine processes it, with the Run, Beat, `enabled` and
//   Restart_Confirmation read through Engine selectors at that moment. The same hook
//   makes the Engine "not record" the first N reports (N generated), so the retry
//   path is exercised.
// - After every step: each observed dispatch meets every condition of the property;
//   the number of dispatches in the step equals what the model predicts (one for a
//   trigger step whose conditions all hold, none for every other step, so a remount,
//   a Language change or a clock advance short of `settled` never reports); the total
//   stays within one plus the retry events.
// - Run changes are part of the interleaving: a restart ends the Beat 4 Run and no
//   dispatch may follow.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  advanceBeat,
  cancelRestart,
  confirmRestart,
  confirmTestDeposit,
  getBeat,
  getPhoneActions,
  getRestartConfirmation,
  getRunIdentity,
  requestRestart,
  setLanguage,
  type Action,
  type EngineState,
} from '../../engine';
import { applyAll, reachAct3, reachBeat4 } from '../../engine/__fixtures__/reach';
import { createHarness, type Harness } from '../__fixtures__/harness';

/** `settled` of the Beat 4 sequence, as the design table gives it. */
const SETTLED_MS = 6000;

/** ACT3 Beat 3 through the normal play path: the controller is created before Beat 4. */
const BEAT3: EngineState = applyAll(reachAct3(), [confirmTestDeposit(), advanceBeat(), advanceBeat()]).state;
/** Beat 4 with the report not recorded and the Restart_Confirmation exposed. */
const BEAT4_WITH_CONFIRMATION: EngineState = applyAll(reachBeat4(false), [requestRestart()]).state;

type StartLabel = 'played' | 'adopted' | 'adoptedConfirmation' | 'adoptedPresented';

function startStateFor(label: StartLabel): EngineState {
  switch (label) {
    case 'played':
      return BEAT3;
    case 'adopted':
      return reachBeat4(false);
    case 'adoptedConfirmation':
      return BEAT4_WITH_CONFIRMATION;
    case 'adoptedPresented':
      return reachBeat4(true);
  }
}

type Snapshot = {
  readonly runId: number;
  readonly beat: number | null;
  readonly enabled: boolean;
  readonly confirmation: boolean;
  readonly pauseOpen: boolean;
};

function snapshotOf(state: EngineState, pauseOpen: boolean): Snapshot {
  return {
    runId: getRunIdentity(state),
    beat: getBeat(state),
    enabled: getPhoneActions(state)?.enabled === true,
    confirmation: getRestartConfirmation(state),
    pauseOpen,
  };
}

/** What the world looked like when one `REPORT_BEAT4_PRESENTED` was dispatched. */
type Observed = Omit<Snapshot, 'pauseOpen'>;

type Real = {
  readonly h: Harness;
  /** Dispatches observed since the last check, in order. */
  readonly observed: Observed[];
};

class Beat4Model {
  /** The Run that Beat 4 belongs to; null before Beat 4 and after a restart. */
  beat4Run: number | null = null;
  /** Running time of the Beat 4 sequence in ms (played sequences only). */
  elapsedMs = 0;
  /** `settled` was reached, or Beat 4 was adopted as done. */
  complete = false;
  /** Pause-close and confirmation-cancel events after completion while not recorded. */
  retryEvents = 0;
  /** Every dispatch so far. */
  reports = 0;
}

function snapshotReal(real: Real): Snapshot {
  return snapshotOf(real.h.state(), real.h.bundle.contract.getPauseOpen());
}

type Kind = 'advance' | 'pauseClose' | 'confirmationCancel' | 'other';

/**
 * Applies the effects of one performed step to the model and checks the property.
 * `before` and `after` are the snapshots around the step.
 */
function checkStep(
  model: Beat4Model,
  real: Real,
  label: string,
  kind: Kind,
  advancedMs: number,
  before: Snapshot,
  after: Snapshot,
  reportsBefore: number,
): void {
  // 1. Fold the step into the model.
  const runChanged = after.runId !== before.runId;
  if (runChanged) {
    model.beat4Run = null;
    model.elapsedMs = 0;
    model.complete = false;
  }
  const startedBeat4 = after.beat === 4 && before.beat !== 4;
  if (startedBeat4) {
    model.beat4Run = after.runId;
    model.elapsedMs = 0;
    model.complete = false;
  }
  const inBeat4Run = model.beat4Run !== null && model.beat4Run === after.runId;
  const wasCompleteBefore = model.complete && !startedBeat4 && !runChanged;
  let crossedSettled = false;
  if (kind === 'advance' && inBeat4Run && !model.complete && !before.pauseOpen && !startedBeat4) {
    model.elapsedMs += advancedMs;
    if (model.elapsedMs >= SETTLED_MS) {
      model.complete = true;
      crossedSettled = true;
    }
  }
  const pauseClosed = before.pauseOpen && !after.pauseOpen;
  const cancelled = before.confirmation && !after.confirmation;
  if (
    wasCompleteBefore &&
    !before.enabled &&
    before.beat === 4 &&
    ((kind === 'pauseClose' && pauseClosed) || (kind === 'confirmationCancel' && cancelled))
  ) {
    model.retryEvents += 1;
  }

  // 2. Every dispatch of the step met every condition of the property.
  const observed = real.observed.splice(0);
  const delta = real.h.reports() - reportsBefore;
  expect(observed.length, `observed dispatches after ${label}`).toBe(delta);
  for (const seen of observed) {
    expect(model.beat4Run, `a dispatch needs a Beat 4 Run (${label})`).not.toBeNull();
    expect(seen.runId, `Beat 4 Run equals getRunIdentity (${label})`).toBe(model.beat4Run);
    expect(seen.beat, `getBeat is 4 (${label})`).toBe(4);
    expect(model.complete, `settled reached or adopted as done (${label})`).toBe(true);
    expect(seen.enabled, `getPhoneActions().enabled is false (${label})`).toBe(false);
    expect(seen.confirmation, `getRestartConfirmation is false (${label})`).toBe(false);
  }

  // 3. The number of dispatches in this step is exactly the predicted one.
  const trigger =
    crossedSettled ||
    (kind === 'pauseClose' && pauseClosed) ||
    (kind === 'confirmationCancel' && cancelled);
  const expected =
    trigger && inBeat4Run && after.beat === 4 && model.complete && !before.enabled && !after.confirmation ? 1 : 0;
  expect(delta, `dispatches during ${label}`).toBe(expected);
  if (before.enabled) expect(delta, `none once enabled is true (${label})`).toBe(0);

  // 4. The total stays within one plus the retry events.
  model.reports += delta;
  expect(model.reports, `total dispatches after ${label}`).toBeLessThanOrEqual(1 + model.retryEvents);
}

class StepCommand implements fc.Command<Beat4Model, Real> {
  constructor(
    private readonly label: string,
    private readonly kind: Kind,
    private readonly perform: (h: Harness) => void,
    private readonly advancedMs = 0,
  ) {}
  check(): boolean {
    return true;
  }
  run(model: Beat4Model, real: Real): void {
    const before = snapshotReal(real);
    const reportsBefore = real.h.reports();
    this.perform(real.h);
    checkStep(model, real, this.label, this.kind, this.advancedMs, before, snapshotReal(real), reportsBefore);
  }
  toString(): string {
    return this.label;
  }
}

const advanceMsArb: fc.Arbitrary<number> = fc.oneof(
  fc.constantFrom(0, 1, 599, 600, 1600, 2200, 3800, 5399, 5400, 5999, 6000, 6001, 10_000),
  fc.integer({ min: 1, max: 8000 }),
);

const stepArb: fc.Arbitrary<fc.Command<Beat4Model, Real>> = fc.oneof(
  { weight: 6, arbitrary: advanceMsArb.map((ms) => new StepCommand(`advance(${ms})`, 'advance', (h) => h.advance(ms), ms)) },
  { weight: 3, arbitrary: fc.constant(new StepCommand('openPause', 'other', (h) => h.openPause())) },
  { weight: 3, arbitrary: fc.constant(new StepCommand('closePause', 'pauseClose', (h) => h.closePause())) },
  {
    weight: 3,
    arbitrary: fc.constant(new StepCommand('requestRestart', 'other', (h) => h.store.dispatch(requestRestart()))),
  },
  {
    weight: 3,
    arbitrary: fc.constant(
      new StepCommand('cancelRestart', 'confirmationCancel', (h) => h.store.dispatch(cancelRestart())),
    ),
  },
  { weight: 3, arbitrary: fc.constant(new StepCommand('remount', 'other', (h) => h.remount())) },
  {
    weight: 3,
    arbitrary: fc
      .constantFrom('VI', 'EN')
      .map((language) => new StepCommand(`setLanguage(${language})`, 'other', (h) => h.store.dispatch(setLanguage(language)))),
  },
  { weight: 3, arbitrary: fc.constant(new StepCommand('advanceBeat', 'other', (h) => h.store.dispatch(advanceBeat()))) },
  {
    weight: 1,
    arbitrary: fc.constant(
      new StepCommand('restart', 'other', (h) => {
        h.restart();
      }),
    ),
  },
);

const commandsArb = fc.commands([stepArb], { maxCommands: 40, size: 'max' });

const startArb: fc.Arbitrary<StartLabel> = fc.constantFrom(
  'played',
  'played',
  'adopted',
  'adoptedConfirmation',
  'adoptedPresented',
);
/** How many of the first reports the Engine does not record. */
const notRecordedArb = fc.constantFrom(0, 0, 1, 2, 3);
const resetListenerArb = fc.constantFrom<'before' | 'after'>('before', 'after');

function runScenario(
  start: StartLabel,
  notRecorded: number,
  resetListener: 'before' | 'after',
  commands: Iterable<fc.Command<Beat4Model, Real>>,
): void {
  const initial = startStateFor(start);
  const observed: Observed[] = [];
  let left = notRecorded;
  let created: Harness | null = null;
  const h = createHarness({
    start: initial,
    resetListener,
    drop(action: Action) {
      if (action.type !== 'REPORT_BEAT4_PRESENTED') return false;
      // During creation (adoption) the harness is not assigned yet: the state is the start state.
      const state = created === null ? initial : created.state();
      observed.push({
        runId: getRunIdentity(state),
        beat: getBeat(state),
        enabled: getPhoneActions(state)?.enabled === true,
        confirmation: getRestartConfirmation(state),
      });
      if (left > 0) {
        left -= 1;
        return true;
      }
      return false;
    },
  });
  created = h;
  try {
    const real: Real = { h, observed };
    fc.modelRun(() => {
      const model = new Beat4Model();
      if (start !== 'played') {
        model.beat4Run = getRunIdentity(initial);
        model.complete = true;
      }
      // Creation: an adopted Beat 4 reports at once unless it is recorded or the
      // Restart_Confirmation is exposed; a controller created before Beat 4 does not.
      const adoptedAndOpen = start === 'adopted';
      const created0 = observed.splice(0);
      expect(created0.length, 'dispatches at creation').toBe(adoptedAndOpen ? 1 : 0);
      for (const seen of created0) {
        expect(seen.runId).toBe(getRunIdentity(initial));
        expect(seen.beat).toBe(4);
        expect(seen.enabled).toBe(false);
        expect(seen.confirmation).toBe(false);
      }
      model.reports = h.reports();
      return { model, real };
    }, commands);
  } finally {
    h.dispose();
  }
}

// 200 model runs of up to 40 steps each build a real store, a controller and a
// harness per run; the explicit timeout leaves room for a loaded machine.
const P05_TIMEOUT_MS = 60_000;

test.prop([startArb, notRecordedArb, resetListenerArb, commandsArb], { numRuns: 200 })(
  'Beat 4 is reported only at the right moments (P5)',
  (start, notRecorded, resetListener, commands) => {
    runScenario(start, notRecorded, resetListener, commands);
  },
  P05_TIMEOUT_MS,
);

describe('Beat 4 report, fixed examples behind the property', () => {
  it('a played Beat 4 reports once at settled and not a millisecond before', () => {
    const h = createHarness({ start: BEAT3 });
    try {
      h.store.dispatch(advanceBeat());
      h.advance(5999);
      expect(h.reports()).toBe(0);
      h.advance(1);
      expect(h.reports()).toBe(1);
      expect(getPhoneActions(h.state())?.enabled).toBe(true);
      h.advance(60_000);
      h.remount();
      h.openPause();
      h.closePause();
      expect(h.reports()).toBe(1);
    } finally {
      h.dispose();
    }
  });

  it('an adopted Beat 4 with the Restart_Confirmation exposed reports when it is cancelled', () => {
    const h = createHarness({ start: BEAT4_WITH_CONFIRMATION });
    try {
      expect(h.reports()).toBe(0);
      h.remount();
      expect(h.reports()).toBe(0);
      h.store.dispatch(cancelRestart());
      expect(h.reports()).toBe(1);
    } finally {
      h.dispose();
    }
  });

  it('a restart ends the Beat 4 Run: nothing is reported afterwards', () => {
    const h = createHarness({ start: BEAT3 });
    try {
      h.store.dispatch(advanceBeat());
      h.advance(3000);
      h.store.dispatch(requestRestart());
      h.store.dispatch(confirmRestart());
      h.advance(60_000);
      expect(h.reports()).toBe(0);
    } finally {
      h.dispose();
    }
  });
});
