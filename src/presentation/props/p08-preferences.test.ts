// Feature: rewind-and-debrief, Property 8: Preferences change appearance, not progress
//
// For any state in ACT3 or ACT4 and any `setLanguage` or `setReduceEffects`
// Action, the controller's progress (step reached, status, `presentationClock`
// time, Beat 4 state, in-flight lock, report count, scheduled timers, audio
// calls) is identical before and after, and the catalogue returns the same
// trigger step and moment for `full` and `reduced`.
//
// **Validates: Requirements 18.1, 18.5, 18.6, 20.2**
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  advanceBeat,
  cancelRestart,
  confirmTestDeposit,
  getBeat,
  getConsequence,
  getFinalChoice,
  getPhase,
  getPhoneActions,
  getPreferences,
  getRunIdentity,
  getTestDepositResult,
  proceedFromConsequence,
  reportBeat4Presented,
  requestRestart,
  setLanguage,
  setReduceEffects,
  type Action,
  type ChoiceId,
  type EngineState,
  type Language,
  type PhoneAction,
} from '../../engine';
import { cachedStarts, reachAct3, reachAct4, reachAllSolved, reachBeat4, reachConsequence } from '../../engine/__fixtures__/reach';
import { beat4StateOf } from '../beat4State';
import { EFFECT_IDS, EFFECTS, maxFlashesInAnyOneSecond, variantOf, type EffectId } from '../effects';
import { SEQUENCES } from '../sequences';
import { createHarness, type Harness } from '../__fixtures__/harness';

const NUM_RUNS = 200;
const TIMEOUT_MS = 60_000;

type StartKind =
  | 'ACT2'
  | 'ACT3'
  | 'BEAT4'
  | 'BEAT4_PRESENTED'
  | 'CONSEQUENCE_A'
  | 'CONSEQUENCE_B'
  | 'CONSEQUENCE_C'
  | 'ACT4_A'
  | 'ACT4_B'
  | 'ACT4_C';

const startState = cachedStarts<StartKind>((kind) => {
  switch (kind) {
    case 'ACT2':
      return reachAllSolved();
    case 'ACT3':
      return reachAct3();
    case 'BEAT4':
      return reachBeat4(false);
    case 'BEAT4_PRESENTED':
      return reachBeat4(true);
    case 'CONSEQUENCE_A':
      return reachConsequence('CHOICE_A');
    case 'CONSEQUENCE_B':
      return reachConsequence('CHOICE_B');
    case 'CONSEQUENCE_C':
      return reachConsequence('CHOICE_C');
    case 'ACT4_A':
      return reachAct4({ choice: 'CHOICE_A', mistakenTransfer: true, leafletRead: false, officerFindings: 1 });
    case 'ACT4_B':
      return reachAct4({ choice: 'CHOICE_B', mistakenTransfer: false, leafletRead: true, officerFindings: 2 });
    case 'ACT4_C':
      return reachAct4({ choice: 'CHOICE_C', mistakenTransfer: false, leafletRead: true, officerFindings: 3 });
  }
});

const startKindArb: fc.Arbitrary<StartKind> = fc.constantFrom<StartKind>(
  'ACT2',
  'ACT3',
  'BEAT4',
  'BEAT4_PRESENTED',
  'CONSEQUENCE_A',
  'CONSEQUENCE_B',
  'CONSEQUENCE_C',
  'ACT4_A',
  'ACT4_B',
  'ACT4_C',
);

type PrefAction =
  | { readonly kind: 'setLanguage'; readonly language: Language }
  | { readonly kind: 'setReduceEffects'; readonly on: boolean };

type PlayOp =
  | { readonly kind: 'advance'; readonly ms: number }
  | { readonly kind: 'reconstruct' }
  | { readonly kind: 'confirm' }
  | { readonly kind: 'advanceBeat' }
  | { readonly kind: 'report' }
  | { readonly kind: 'choose'; readonly phoneAction: PhoneAction }
  | { readonly kind: 'proceed' }
  | { readonly kind: 'openPause' }
  | { readonly kind: 'closePause' }
  | { readonly kind: 'requestRestart' }
  | { readonly kind: 'cancelRestart' }
  | { readonly kind: 'remount' };

type StepOp = PlayOp | { readonly kind: 'pref'; readonly pref: PrefAction };

const prefArb: fc.Arbitrary<PrefAction> = fc.oneof(
  fc.constantFrom<Language>('VI', 'EN').map((language): PrefAction => ({ kind: 'setLanguage', language })),
  fc.boolean().map((on): PrefAction => ({ kind: 'setReduceEffects', on })),
);

const playOpArb: fc.Arbitrary<PlayOp> = fc.oneof(
  {
    weight: 6,
    arbitrary: fc.constantFrom(0, 100, 300, 600, 900, 1400, 1600, 2200, 3800, 5400, 6000).map((ms): PlayOp => ({ kind: 'advance', ms })),
  },
  { weight: 2, arbitrary: fc.integer({ min: 0, max: 5000 }).map((ms): PlayOp => ({ kind: 'advance', ms })) },
  { weight: 3, arbitrary: fc.constant<PlayOp>({ kind: 'reconstruct' }) },
  { weight: 3, arbitrary: fc.constant<PlayOp>({ kind: 'confirm' }) },
  { weight: 4, arbitrary: fc.constant<PlayOp>({ kind: 'advanceBeat' }) },
  { weight: 2, arbitrary: fc.constant<PlayOp>({ kind: 'report' }) },
  {
    weight: 3,
    arbitrary: fc.constantFrom<PhoneAction>('TRANSFER', 'DECLINE', 'ANSWER').map((phoneAction): PlayOp => ({ kind: 'choose', phoneAction })),
  },
  { weight: 3, arbitrary: fc.constant<PlayOp>({ kind: 'proceed' }) },
  { weight: 2, arbitrary: fc.constant<PlayOp>({ kind: 'openPause' }) },
  { weight: 2, arbitrary: fc.constant<PlayOp>({ kind: 'closePause' }) },
  { weight: 1, arbitrary: fc.constant<PlayOp>({ kind: 'requestRestart' }) },
  { weight: 1, arbitrary: fc.constant<PlayOp>({ kind: 'cancelRestart' }) },
  { weight: 1, arbitrary: fc.constant<PlayOp>({ kind: 'remount' }) },
);

const stepOpArb: fc.Arbitrary<StepOp> = fc.oneof(
  { weight: 5, arbitrary: playOpArb },
  { weight: 4, arbitrary: prefArb.map((pref): StepOp => ({ kind: 'pref', pref })) },
);

const stepOpsArb: fc.Arbitrary<StepOp[]> = fc.array(stepOpArb, { minLength: 1, maxLength: 35, size: 'max' });

function toEngineAction(pref: PrefAction): Action {
  return pref.kind === 'setLanguage' ? setLanguage(pref.language) : setReduceEffects(pref.on);
}

function applyPlayOp(h: Harness, op: PlayOp): void {
  switch (op.kind) {
    case 'advance':
      h.advance(op.ms);
      break;
    case 'reconstruct':
      h.reconstruct();
      break;
    case 'confirm':
      h.store.dispatch(confirmTestDeposit());
      break;
    case 'advanceBeat':
      h.store.dispatch(advanceBeat());
      break;
    case 'report':
      h.store.dispatch(reportBeat4Presented());
      break;
    case 'choose':
      h.controller.choiceGate.activate(op.phoneAction, { kind: 'click', detail: 1 });
      break;
    case 'proceed':
      h.store.dispatch(proceedFromConsequence());
      break;
    case 'openPause':
      h.openPause();
      break;
    case 'closePause':
      h.closePause();
      break;
    case 'requestRestart':
      h.store.dispatch(requestRestart());
      break;
    case 'cancelRestart':
      h.store.dispatch(cancelRestart());
      break;
    case 'remount':
      h.remount();
      break;
  }
}

/** Everything that defines controller progress and ACT3/ACT4 run progress. */
function progressSnapshot(h: Harness) {
  const state: EngineState = h.state();
  const ref = h.step();
  return {
    phase: getPhase(state),
    runId: getRunIdentity(state),
    beat: getBeat(state),
    depositResult: getTestDepositResult(state),
    phoneActions: getPhoneActions(state),
    finalChoice: getFinalChoice(state),
    consequence: getConsequence(state),
    step: ref,
    stepWriteCount: h.stepWrites.length,
    pressureWriteCount: h.pressureWrites.length,
    clockElapsedMs: h.controller.presentationClock.elapsedMs(),
    clockCurrent: h.controller.presentationClock.current(),
    beat4State: beat4StateOf(state, ref),
    choiceGate: h.controller.choiceGate.getSnapshot(),
    reportCount: h.reports(),
    pendingTimers: h.clock.pendingCount,
    audioCalls: h.audio.calls.map((c) => ({ ...c })),
    audioHandles: h.audio.handles.map((handle) => ({
      id: handle.id,
      cue: handle.cue,
      loop: handle.loop,
      state: handle.state,
      positionMs: handle.positionMs,
    })),
  };
}

describe('Property 8: Preferences change appearance, not progress', () => {
  test.prop([startKindArb, stepOpsArb], { numRuns: NUM_RUNS })(
    'setLanguage and setReduceEffects in ACT3 or ACT4 leave every controller progress field identical',
    (startKind, ops) => {
      const h = createHarness({ start: startState(startKind) });
      try {
        for (const op of ops) {
          if (op.kind !== 'pref') {
            applyPlayOp(h, op);
            continue;
          }
          const phaseBefore = getPhase(h.state());
          const before = progressSnapshot(h);
          h.store.dispatch(toEngineAction(op.pref));
          if (phaseBefore === 'ACT3' || phaseBefore === 'ACT4') {
            const after = progressSnapshot(h);
            expect(after).toEqual(before);
          }
          const prefs = getPreferences(h.state());
          if (op.pref.kind === 'setLanguage') expect(prefs.language).toBe(op.pref.language);
          else expect(prefs.reduceEffects).toBe(op.pref.on);
        }
      } finally {
        h.dispose();
      }
    },
    TIMEOUT_MS,
  );

  test.prop([startKindArb, stepOpsArb], { numRuns: NUM_RUNS })(
    'interleaving preference Actions produces the exact same future schedule, steps, reports and audio cues as omitting them',
    (startKind, ops) => {
      const withPrefs = createHarness({ start: startState(startKind) });
      const withoutPrefs = createHarness({ start: startState(startKind) });
      try {
        for (const op of ops) {
          if (op.kind === 'pref') {
            withPrefs.store.dispatch(toEngineAction(op.pref));
          } else {
            applyPlayOp(withPrefs, op);
            applyPlayOp(withoutPrefs, op);
          }
          expect(progressSnapshot(withPrefs)).toEqual(progressSnapshot(withoutPrefs));
        }
        // Advancing past every pending timer still yields identical outcomes.
        withPrefs.advance(10_000);
        withoutPrefs.advance(10_000);
        expect(progressSnapshot(withPrefs)).toEqual(progressSnapshot(withoutPrefs));
        expect(withPrefs.stepWrites).toEqual(withoutPrefs.stepWrites);
      } finally {
        withPrefs.dispose();
        withoutPrefs.dispose();
      }
    },
    TIMEOUT_MS,
  );

  test.prop([fc.constantFrom<EffectId>(...EFFECT_IDS), fc.boolean()], { numRuns: NUM_RUNS })(
    'the effect catalogue returns the same trigger step and sequence moment for full and reduced, with no sound field on variants',
    (effectId, reduceEffects) => {
      const def = EFFECTS[effectId];
      const full = variantOf(effectId, false);
      const reduced = variantOf(effectId, true);
      const selected = variantOf(effectId, reduceEffects);

      expect(selected).toBe(reduceEffects ? reduced : full);
      expect(def.triggers.length).toBeGreaterThan(0);

      // Every trigger resolves to a real step and a single fixed atMs independent of reduceEffects.
      const moments = def.triggers.map((trigger) => {
        const steps = SEQUENCES[trigger.kind].steps;
        const stepIndex = steps.findIndex((s) => s.id === trigger.step);
        expect(stepIndex).toBeGreaterThanOrEqual(0);
        return { kind: trigger.kind, step: trigger.step, stepIndex, atMs: steps[stepIndex].atMs };
      });
      expect(moments.every((m) => m.atMs >= 0)).toBe(true);

      // Neither variant carries trigger overrides or sound/audio fields (R18.1, R18.5).
      for (const variant of [full, reduced]) {
        const keys = Object.keys(variant);
        expect(keys).not.toContain('triggers');
        expect(keys).not.toContain('triggerStep');
        expect(keys).not.toContain('atMs');
        expect(keys).not.toContain('flashTimesMs');
        for (const key of keys) {
          expect(key).not.toMatch(/sound|audio|cue|volume|play/i);
        }
      }

      // Flash count stays within the 3-per-second limit.
      expect(maxFlashesInAnyOneSecond(def.flashTimesMs)).toBeLessThanOrEqual(3);
    },
  );

  it('toggling Language and Reduce effects mid-rewind, mid-Beat-4 and in ACT4 changes preferences without touching progress', () => {
    const h = createHarness({ start: 'ACT2' });
    try {
      h.reconstruct();
      h.advance(1000);
      const rewindBefore = progressSnapshot(h);
      h.store.dispatch(setLanguage('EN'));
      h.store.dispatch(setReduceEffects(true));
      expect(progressSnapshot(h)).toEqual(rewindBefore);
      expect(getPreferences(h.state())).toMatchObject({ language: 'EN', reduceEffects: true });

      // Advance through Beats 1-3 to Beat 4 mid-sequence.
      h.advance(4000);
      h.store.dispatch(confirmTestDeposit());
      h.store.dispatch(advanceBeat());
      h.store.dispatch(advanceBeat());
      h.store.dispatch(advanceBeat());
      h.advance(2200);
      const beat4Before = progressSnapshot(h);
      expect(beat4Before.beat4State).toBe('running');
      h.store.dispatch(setLanguage('VI'));
      h.store.dispatch(setReduceEffects(false));
      expect(progressSnapshot(h)).toEqual(beat4Before);

      // Finish Beat 4, choose, proceed to ACT4, and toggle preferences there.
      h.advance(5000);
      expect(h.controller.choiceGate.activate('ANSWER', { kind: 'click', detail: 1 })).toEqual({
        kind: 'recorded',
        choice: 'CHOICE_C' satisfies ChoiceId,
      });
      h.store.dispatch(proceedFromConsequence());
      expect(getPhase(h.state())).toBe('ACT4');
      const act4Before = progressSnapshot(h);
      h.store.dispatch(setLanguage('EN'));
      h.store.dispatch(setReduceEffects(true));
      expect(progressSnapshot(h)).toEqual(act4Before);
    } finally {
      h.dispose();
    }
  });
});
