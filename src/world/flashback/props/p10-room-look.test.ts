// Feature: rewind-and-debrief, Property 10: The Flashback Room look is consistent
//
// For any ACT3 input (rewind step, Beat, Beat 3 step, outcome) from `switch`
// onward, `roomLookFor` returns the Flashback variant with the passbook intact,
// no aftermath prop and heavy rain; along any legal progression the lights only
// move `warmDim` to `coldRed`, never back; the phone is `screenOff` exactly for
// the neutral Consequence; and for any Engine state in ACT1 or ACT2, including
// the first state of a new Run after a restart, it returns the Present variant.
//
// **Validates: Requirements 4.2, 4.3, 4.4, 4.5, 4.8, 11.3, 17.5**
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  acceptCase,
  getBeat,
  getConsequence,
  getPhase,
  selectCase,
  startGame,
  type Beat,
  type ChoiceId,
  type EngineState,
  type Outcome,
  type Phase,
} from '../../../engine';
import { sequenceArb } from '../../../engine/__fixtures__/arbitraries';
import {
  applyAll,
  cachedStarts,
  freshEngineForTest,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
  restartTo,
} from '../../../engine/__fixtures__/reach';
import { flashbackSceneFor } from '../flashbackBlocks';
import {
  BEAT3_STEP_IDS,
  REWIND_STEP_IDS,
  roomLookFor,
  scenePlanFor,
  type Beat3StepId,
  type RewindStepId,
  type RoomLook,
  type RoomLookInput,
} from '../roomLook';

const NUM_RUNS = 200;
const TIMEOUT_MS = 60_000;

const PRESENT_LOOK: RoomLook = {
  variant: 'present',
  lights: 'present',
  laptop: 'redText',
  phone: 'faceDownShelf',
  rain: 'present',
  framing: 'spawn',
};

const LIGHT_ORDER: readonly RoomLook['lights'][] = ['present', 'dark', 'warmDim', 'coldRed'];

const AFTERMATH_ID_PATTERN = /torn|toppled|pushed|shelf|aftermath|present/i;

const beatOrNullArb: fc.Arbitrary<Beat | null> = fc.constantFrom<Beat | null>(null, 1, 2, 3, 4);
const outcomeOrNullArb: fc.Arbitrary<Outcome | null> = fc.constantFrom<Outcome | null>(null, 'bad', 'neutral', 'best');
const rewindStepOrNullArb: fc.Arbitrary<RewindStepId | null> = fc.constantFrom<RewindStepId | null>(null, ...REWIND_STEP_IDS);
const fromSwitchRewindStepArb: fc.Arbitrary<RewindStepId> = fc.constantFrom<RewindStepId>('switch', 'relight', 'done');
const beat3StepOrNullArb: fc.Arbitrary<Beat3StepId | null> = fc.constantFrom<Beat3StepId | null>(null, ...BEAT3_STEP_IDS);

/** Every ACT3 input that is at or after the `switch` step (explicitly or via Beat >= 2 / outcome). */
const act3FromSwitchInputArb: fc.Arbitrary<RoomLookInput> = fc.oneof(
  fc.record({
    phase: fc.constant<Phase>('ACT3'),
    beat: beatOrNullArb,
    outcome: outcomeOrNullArb,
    rewindStep: fromSwitchRewindStepArb,
    beat3Step: beat3StepOrNullArb,
  }),
  fc.record({
    phase: fc.constant<Phase>('ACT3'),
    beat: fc.constantFrom<Beat>(2, 3, 4),
    outcome: outcomeOrNullArb,
    rewindStep: rewindStepOrNullArb,
    beat3Step: beat3StepOrNullArb,
  }),
  fc.record({
    phase: fc.constant<Phase>('ACT3'),
    beat: beatOrNullArb,
    outcome: fc.constantFrom<Outcome>('bad', 'neutral', 'best'),
    rewindStep: rewindStepOrNullArb,
    beat3Step: beat3StepOrNullArb,
  }),
);

/** All ACT3 inputs (before and after switch) plus ACT4 inputs. */
const act3Or4InputArb: fc.Arbitrary<RoomLookInput> = fc.record({
  phase: fc.constantFrom<Phase>('ACT3', 'ACT4'),
  beat: beatOrNullArb,
  outcome: outcomeOrNullArb,
  rewindStep: rewindStepOrNullArb,
  beat3Step: beat3StepOrNullArb,
});

/** Build a complete legal progression across ACT3 and ACT4 for one outcome. */
function legalProgression(outcome: Outcome): RoomLookInput[] {
  return [
    { phase: 'ACT3', beat: 1, outcome: null, rewindStep: null, beat3Step: null },
    ...REWIND_STEP_IDS.map((rewindStep): RoomLookInput => ({ phase: 'ACT3', beat: 1, outcome: null, rewindStep, beat3Step: null })),
    { phase: 'ACT3', beat: 2, outcome: null, rewindStep: 'done', beat3Step: null },
    { phase: 'ACT3', beat: 3, outcome: null, rewindStep: 'done', beat3Step: null },
    ...BEAT3_STEP_IDS.map((beat3Step): RoomLookInput => ({ phase: 'ACT3', beat: 3, outcome: null, rewindStep: 'done', beat3Step })),
    { phase: 'ACT3', beat: 4, outcome: null, rewindStep: 'done', beat3Step: 'explanation' },
    { phase: 'ACT3', beat: null, outcome, rewindStep: 'done', beat3Step: 'explanation' },
    { phase: 'ACT4', beat: null, outcome, rewindStep: null, beat3Step: null },
  ];
}

type RestartOrigin = 'ACT1' | 'ACT2' | 'ACT3' | 'BEAT4' | 'CONSEQUENCE' | 'ACT4';
const restartOriginState = cachedStarts<RestartOrigin>((origin) => {
  switch (origin) {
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

const restartOriginArb: fc.Arbitrary<RestartOrigin> = fc.constantFrom<RestartOrigin>(
  'ACT1',
  'ACT2',
  'ACT3',
  'BEAT4',
  'CONSEQUENCE',
  'ACT4',
);

const choiceArb: fc.Arbitrary<ChoiceId> = fc.constantFrom<ChoiceId>('CHOICE_A', 'CHOICE_B', 'CHOICE_C');

function inputFromEngine(state: EngineState, rewindStep: RewindStepId | null, beat3Step: Beat3StepId | null): RoomLookInput {
  return {
    phase: getPhase(state),
    beat: getBeat(state),
    outcome: getConsequence(state)?.outcome ?? null,
    rewindStep,
    beat3Step,
  };
}

describe('Property 10: The Flashback Room look is consistent', () => {
  test.prop([act3FromSwitchInputArb], { numRuns: NUM_RUNS })(
    'from switch onward, returns Flashback variant with intact passbook, no aftermath prop, heavy rain, and neutral-only screenOff',
    (input) => {
      const look = roomLookFor(input);
      expect(look.variant).toBe('flashback');
      expect(look.rain).toBe('heavy');
      expect(look.phone).not.toBe('faceDownShelf');
      expect(look.laptop).not.toBe('redText');
      expect(look.phone === 'screenOff').toBe(input.outcome === 'neutral');
      if (input.outcome !== 'neutral') expect(look.phone).toBe('onDeskIdle');

      // Scene plan hides Present aftermath props and mounts Flashback props.
      const plan = scenePlanFor(look, input.rewindStep);
      expect(plan).toEqual({ present: null, flashback: true });

      // Flashback blocks carry the intact passbook, upright chair, heavy rain and zero aftermath props.
      const scene = flashbackSceneFor(look);
      expect(scene.rain).not.toBeNull();
      const ids = scene.blocks.map((b) => b.id);
      expect(ids).toContain('fb-passbook');
      expect(ids).toContain('fb-chair-seat');
      for (const id of ids) expect(id).not.toMatch(AFTERMATH_ID_PATTERN);

      const phoneScreen = scene.blocks.find((b) => b.id === 'fb-phone-screen');
      expect(phoneScreen).toBeDefined();
      expect(phoneScreen?.emissive === undefined).toBe(input.outcome === 'neutral');
    },
  );

  test.prop([act3Or4InputArb], { numRuns: NUM_RUNS })(
    'phone is screenOff if and only if outcome is neutral (and the look is in Flashback)',
    (input) => {
      const look = roomLookFor(input);
      const expectedScreenOff = look.variant === 'flashback' && input.outcome === 'neutral';
      expect(look.phone === 'screenOff').toBe(expectedScreenOff);
    },
  );

  test.prop(
    [
      fc.constantFrom<Outcome>('bad', 'neutral', 'best'),
      fc.array(fc.integer({ min: 0, max: 14 }), { minLength: 2, maxLength: 20 }),
    ],
    { numRuns: NUM_RUNS },
  )(
    'along any legal progression, lights progress monotonically present -> dark -> warmDim -> coldRed (never coldRed -> warmDim)',
    (outcome, indices) => {
      const full = legalProgression(outcome);
      const ordered = [...indices].sort((a, b) => a - b).map((i) => full[Math.min(i, full.length - 1)]);
      let maxRank = -1;
      for (const step of ordered) {
        const look = roomLookFor(step);
        const rank = LIGHT_ORDER.indexOf(look.lights);
        expect(rank).toBeGreaterThanOrEqual(maxRank);
        maxRank = rank;
      }
      // Specifically verify the whole progression moves from warmDim to coldRed and never back.
      const allLights = full.map((step) => roomLookFor(step).lights);
      const firstWarm = allLights.indexOf('warmDim');
      const firstCold = allLights.indexOf('coldRed');
      expect(firstWarm).toBeGreaterThan(0);
      expect(firstCold).toBeGreaterThan(firstWarm);
      expect(allLights.slice(firstCold).every((l) => l === 'coldRed')).toBe(true);
    },
  );

  test.prop(
    [
      fc.constantFrom<'FRESH' | 'ACT1'>('FRESH', 'ACT1'),
      sequenceArb,
      rewindStepOrNullArb,
      beat3StepOrNullArb,
    ],
    { numRuns: NUM_RUNS },
  )(
    'for any Engine state in ACT1 or ACT2 (or pre-room phases) reached by legal play, returns the Present variant regardless of stale step refs',
    (start, actions, staleRewind, staleBeat3) => {
      let current = start === 'FRESH' ? freshEngineForTest() : reachAct1();
      for (const action of actions) {
        current = applyAll(current, [action]).state;
        const phase = getPhase(current);
        if (phase === 'ACT1' || phase === 'ACT2' || phase === 'START_MENU' || phase === 'CASE_SELECT' || phase === 'CASE_BRIEFING') {
          const look = roomLookFor(inputFromEngine(current, staleRewind, staleBeat3));
          expect(look).toEqual(PRESENT_LOOK);
          expect(scenePlanFor(look, null)).toEqual({
            present: { visible: true, lighting: 'present' },
            flashback: false,
          });
        }
      }
    },
    TIMEOUT_MS,
  );

  test.prop(
    [
      restartOriginArb,
      choiceArb,
      fc.constantFrom<'CASE_BRIEFING' | 'CASE_SELECT'>('CASE_BRIEFING', 'CASE_SELECT'),
      rewindStepOrNullArb,
      beat3StepOrNullArb,
    ],
    { numRuns: NUM_RUNS },
  )(
    'the first state of a new Run after a restart (and re-entering ACT1) always returns the Present variant',
    (origin, choice, target, staleRewind, staleBeat3) => {
      const base = origin === 'CONSEQUENCE' ? reachConsequence(choice) : origin === 'ACT4' ? reachAct4({ choice }) : restartOriginState(origin);
      const restartTarget = getPhase(base) === 'ACT4' ? target : 'CASE_BRIEFING';
      const restarted = restartTo(base, restartTarget);

      // Immediately after restart (CASE_BRIEFING or CASE_SELECT): Present variant.
      expect(roomLookFor(inputFromEngine(restarted, staleRewind, staleBeat3))).toEqual(PRESENT_LOOK);

      // Walk the new Run into ACT1: still Present variant on the first ACT1 state.
      const enterActions =
        restartTarget === 'CASE_SELECT'
          ? [selectCase('case_01_dem_xe_so'), acceptCase()]
          : restartTarget === 'CASE_BRIEFING'
            ? [acceptCase()]
            : [startGame(), selectCase('case_01_dem_xe_so'), acceptCase()];
      const firstAct1 = applyAll(restarted, enterActions).state;
      expect(getPhase(firstAct1)).toBe('ACT1');
      expect(roomLookFor(inputFromEngine(firstAct1, staleRewind, staleBeat3))).toEqual(PRESENT_LOOK);
    },
    TIMEOUT_MS,
  );
});
