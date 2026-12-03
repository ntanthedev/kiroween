import { describe, expect, it } from 'vitest';
import {
  advanceBeat,
  confirmTestDeposit,
  getRunIdentity,
  type ChoiceId,
  type EngineState,
} from '../engine';
import {
  applyAll,
  reachAct3,
  reachAct4,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
} from '../engine/__fixtures__/reach';
import { createPresentationContract, type StepRef } from '../interaction/presentationContract';
import { act3ScreenFor, adoptedStepFor, readStep, type Act3Screen } from './router';

const CHOICES: readonly ChoiceId[] = ['CHOICE_A', 'CHOICE_B', 'CHOICE_C'];

const beat1Before = (): EngineState => reachAct3();
const beat1After = (): EngineState => applyAll(reachAct3(), [confirmTestDeposit()]).state;
const beat2 = (): EngineState => applyAll(beat1After(), [advanceBeat()]).state;
const beat3 = (): EngineState => applyAll(beat2(), [advanceBeat()]).state;
const beat4 = (): EngineState => reachBeat4(false);

type Row = { name: string; state: () => EngineState; screen: Act3Screen; adopted: StepRef };
const ROWS: readonly Row[] = [
  {
    name: 'Beat 1 before Confirm',
    state: beat1Before,
    screen: { kind: 'beat', beat: 1 },
    adopted: { kind: 'rewind', index: 5, status: 'done' },
  },
  {
    name: 'Beat 1 after Confirm',
    state: beat1After,
    screen: { kind: 'beat', beat: 1 },
    adopted: { kind: 'beat1Result', index: 1, status: 'done' },
  },
  {
    name: 'Beat 2',
    state: beat2,
    screen: { kind: 'beat', beat: 2 },
    adopted: { kind: 'beat2', index: 4, status: 'done' },
  },
  {
    name: 'Beat 3',
    state: beat3,
    screen: { kind: 'beat', beat: 3 },
    adopted: { kind: 'beat3', index: 3, status: 'done' },
  },
  {
    name: 'Beat 4 before the report',
    state: beat4,
    screen: { kind: 'beat', beat: 4 },
    adopted: { kind: 'beat4', index: 5, status: 'done' },
  },
  {
    name: 'Beat 4 after the report',
    state: () => reachBeat4(true),
    screen: { kind: 'beat', beat: 4 },
    adopted: { kind: 'beat4', index: 5, status: 'done' },
  },
  ...CHOICES.map(
    (choice): Row => ({
      name: `Consequence of ${choice}`,
      state: () => reachConsequence(choice),
      screen: { kind: 'consequence' },
      adopted: { kind: 'consequence', index: 1, status: 'done' },
    }),
  ),
];

describe('act3ScreenFor and adoptedStepFor', () => {
  it.each(ROWS)('$name: the null ref shows the screen with its content already shown', (row) => {
    const state = row.state();
    expect(adoptedStepFor(state)).toEqual(row.adopted);
    expect(act3ScreenFor(state, null)).toEqual(row.screen);
    expect(act3ScreenFor(state, adoptedStepFor(state))).toEqual(row.screen);
  });

  it.each(ROWS)('$name: a running or held ref of the screen sequence agrees with the Selectors', (row) => {
    const state = row.state();
    // A running or held rewind ref is the rewind screen (next test), so that kind only has `done`.
    const statuses = row.adopted.kind === 'rewind' ? (['done'] as const) : (['running', 'held', 'done'] as const);
    for (const status of statuses) {
      expect(act3ScreenFor(state, { ...row.adopted, index: 0, status })).toEqual(row.screen);
    }
  });

  it.each(ROWS)('$name: a running or held rewind ref gives the rewind screen', (row) => {
    const state = row.state();
    expect(act3ScreenFor(state, { kind: 'rewind', index: -1, status: 'running' })).toEqual({ kind: 'rewind' });
    expect(act3ScreenFor(state, { kind: 'rewind', index: 3, status: 'running' })).toEqual({ kind: 'rewind' });
    expect(act3ScreenFor(state, { kind: 'rewind', index: 3, status: 'held' })).toEqual({ kind: 'rewind' });
  });

  it.each(ROWS)('$name: a done rewind ref and a null ref never give the rewind screen', (row) => {
    const state = row.state();
    expect(act3ScreenFor(state, { kind: 'rewind', index: 5, status: 'done' })).not.toEqual({ kind: 'rewind' });
    expect(act3ScreenFor(state, null)).not.toEqual({ kind: 'rewind' });
  });

  it('keeps Beat 4 when a Final_Choice is recorded and Case_Data has no Consequence for it', () => {
    const recorded = reachConsequence('CHOICE_C');
    const mismatched: EngineState = {
      ...recorded,
      caseData: {
        ...recorded.caseData,
        flashbackChoices: recorded.caseData.flashbackChoices.filter((entry) => entry.id !== 'CHOICE_C'),
      },
    };
    expect(act3ScreenFor(mismatched, null)).toEqual({ kind: 'beat', beat: 4 });
    expect(adoptedStepFor(mismatched)).toEqual({ kind: 'beat4', index: 5, status: 'done' });
    expect(act3ScreenFor(mismatched, { kind: 'consequence', index: 0, status: 'running' })).toEqual({
      kind: 'beat',
      beat: 4,
    });
  });
});

describe('readStep', () => {
  const ref: StepRef = { kind: 'beat2', index: 2, status: 'running' };

  it('returns the stored ref in ACT3', () => {
    const state = beat2();
    const { contract, step } = createPresentationContract();
    expect(readStep(state, contract)).toBeNull();
    step.set(getRunIdentity(state), ref);
    expect(readStep(state, contract)).toEqual(ref);
  });

  it('returns a done ref of the current Run as stored', () => {
    const state = beat2();
    const { contract, step } = createPresentationContract();
    step.set(getRunIdentity(state), { kind: 'beat1Result', index: 1, status: 'done' });
    expect(readStep(state, contract)).toEqual({ kind: 'beat1Result', index: 1, status: 'done' });
  });

  it('returns null for a ref tagged with another Run', () => {
    const state = beat2();
    const { contract, step } = createPresentationContract();
    step.set(getRunIdentity(state) + 1, ref);
    expect(readStep(state, contract)).toBeNull();
    step.set(getRunIdentity(state) - 1, ref);
    expect(readStep(state, contract)).toBeNull();
  });

  it('returns null outside ACT3 even when a ref of the current Run is stored', () => {
    for (const state of [reachAllSolved(), reachAct4()]) {
      const { contract, step } = createPresentationContract();
      step.set(getRunIdentity(state), ref);
      expect(contract.getStep(getRunIdentity(state))).toEqual(ref);
      expect(readStep(state, contract)).toBeNull();
    }
  });
});
