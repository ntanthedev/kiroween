// Feature: case-engine, Property 14: Every Phase change in any sequence is one of the allowed transitions.
//
// **Validates: Requirements 3.10**
//
// How the test works:
//
// - The 12 allowed transitions are written below as literals, copied from the
//   design's "Phase state machine" diagram, each with the Action type the diagram
//   labels it with. The exported `ALLOWED_TRANSITIONS` is not the oracle: a test
//   asserts that it equals the literal list, and the property uses the literal list.
// - Start states are built through the normal play path, one or more per Phase
//   (START_MENU, CASE_SELECT, CASE_BRIEFING, ACT1, ACT2, ACT3 at Beats 1 and 4
//   and at the Consequence, ACT4), and a Restart_Confirmation exposed in ACT1,
//   ACT2 and ACT3. Each is followed by a generated tail in which `actionArb` is
//   mixed with the Actions that move through the flow (menu, board, Rewind,
//   Beats, choice, proceed, Restarts), so the walks leave their Phase often.
// - The tail is folded Action by Action through the pure reducer. For every step
//   whose Phase differs before and after, the pair is one of the 12 literal edges
//   and the Action that caused it is the one the diagram labels the edge with
//   (SELECT_CASE only with Case #01). The Rewind edge (ACT2 -> ACT3) also needs
//   the Reconstruct_Action to have been available: three solved Conclusions and
//   no earlier Rewind.
// - A non-vacuity example samples the same walks and requires every one of the
//   12 edges to be taken, so the property is not satisfied by walks that never
//   change Phase.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb } from '../__fixtures__/arbitraries';
import {
  applyAll,
  freshEngineForTest,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllClues,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
  reachSolved,
} from '../__fixtures__/reach';
import {
  ALLOWED_TRANSITIONS,
  acceptCase,
  advanceBeat,
  cancelRestart,
  choose,
  closeDeductionBoard,
  confirmRestart,
  confirmTestDeposit,
  dispatch,
  openDeductionBoard,
  pressReconstruct,
  proceedFromConsequence,
  reportBeat4Presented,
  requestRestart,
  restartPlayAgain,
  restartToBoard,
  selectCase,
  startGame,
  type Action,
  type EngineState,
  type Phase,
} from '../index';

const CASE_01 = 'case_01_dem_xe_so';

/** One allowed Phase change and the Action type that the design diagram labels it with. */
type Edge = { from: Phase; to: Phase; via: Action['type'] };

/** The 12 edges of the design "Phase state machine", written out by hand. */
const EDGES: readonly Edge[] = [
  { from: 'START_MENU', to: 'CASE_SELECT', via: 'START_GAME' },
  { from: 'CASE_SELECT', to: 'CASE_BRIEFING', via: 'SELECT_CASE' },
  { from: 'CASE_BRIEFING', to: 'ACT1', via: 'ACCEPT_CASE' },
  { from: 'ACT1', to: 'ACT2', via: 'OPEN_DEDUCTION_BOARD' },
  { from: 'ACT2', to: 'ACT1', via: 'CLOSE_DEDUCTION_BOARD' },
  { from: 'ACT2', to: 'ACT3', via: 'PRESS_RECONSTRUCT' },
  { from: 'ACT3', to: 'ACT4', via: 'PROCEED_FROM_CONSEQUENCE' },
  { from: 'ACT4', to: 'CASE_BRIEFING', via: 'RESTART_PLAY_AGAIN' },
  { from: 'ACT4', to: 'CASE_SELECT', via: 'RESTART_TO_BOARD' },
  { from: 'ACT1', to: 'CASE_BRIEFING', via: 'CONFIRM_RESTART' },
  { from: 'ACT2', to: 'CASE_BRIEFING', via: 'CONFIRM_RESTART' },
  { from: 'ACT3', to: 'CASE_BRIEFING', via: 'CONFIRM_RESTART' },
];

const edgeName = ({ from, to }: { from: Phase; to: Phase }): string => `${from} -> ${to}`;

const ALL_PHASES: readonly Phase[] = [
  'START_MENU',
  'CASE_SELECT',
  'CASE_BRIEFING',
  'ACT1',
  'ACT2',
  'ACT3',
  'ACT4',
];

/** What the Reconstruct_Action needs, read from the state: ACT2, three Conclusions solved, no Rewind. */
const reconstructAvailable = (state: EngineState): boolean =>
  state.run.phase === 'ACT2' && state.run.solvedConclusions.length === 3 && !state.run.rewindHappened;

type Step = { before: EngineState; action: Action; after: EngineState };

/** Folds `actions` from `start` and returns every step with the state before and after it. */
function walk(start: EngineState, actions: readonly Action[]): Step[] {
  const steps: Step[] = [];
  let current = start;
  for (const action of actions) {
    const after = dispatch(current, action).state;
    steps.push({ before: current, action, after });
    current = after;
  }
  return steps;
}

/** The Phase changes of a walk, as `from -> to` with the Action that made each one. */
const phaseChanges = (steps: readonly Step[]): Step[] =>
  steps.filter(({ before, after }) => before.run.phase !== after.run.phase);

// ---------------------------------------------------------------------------
// Start states, built through the reducer and cached (states are immutable)
// ---------------------------------------------------------------------------

const startBuilders: Record<string, () => EngineState> = {
  'START_MENU': () => freshEngineForTest(),
  'CASE_SELECT': () => applyAll(freshEngineForTest(), [startGame()]).state,
  'CASE_BRIEFING': () => applyAll(freshEngineForTest(), [startGame(), selectCase(CASE_01)]).state,
  'ACT1': () => reachAct1(),
  'ACT1 all clues': () => reachAllClues(),
  'ACT2 none solved': () => reachSolved([]),
  'ACT2 all solved': () => reachAllSolved(),
  'ACT3 Beat 1': () => reachAct3(),
  'ACT3 Beat 4 presented': () => reachBeat4(true),
  'ACT3 Consequence': () => reachConsequence('CHOICE_C'),
  'ACT4': () => reachAct4(),
  'ACT1 Restart_Confirmation': () => dispatch(reachAct1(), requestRestart()).state,
  'ACT2 Restart_Confirmation': () => dispatch(reachAllSolved(), requestRestart()).state,
  'ACT3 Restart_Confirmation': () => dispatch(reachConsequence('CHOICE_A'), requestRestart()).state,
};

const startCache = new Map<string, EngineState>();
function startState(name: string): EngineState {
  const cached = startCache.get(name);
  if (cached !== undefined) return cached;
  const build = startBuilders[name];
  if (build === undefined) throw new Error(`unknown start state ${name}`);
  const built = build();
  startCache.set(name, built);
  return built;
}

const startNameArb = fc.constantFrom(...Object.keys(startBuilders));

/** The Actions that move between Phases, drawn often so that walks leave their start Phase. */
const flowActionArb: fc.Arbitrary<Action> = fc.constantFrom<Action>(
  startGame(),
  selectCase(CASE_01),
  acceptCase(),
  openDeductionBoard(),
  closeDeductionBoard(),
  pressReconstruct(),
  confirmTestDeposit(),
  advanceBeat(),
  reportBeat4Presented(),
  choose('TRANSFER'),
  choose('DECLINE'),
  choose('ANSWER'),
  proceedFromConsequence(),
  requestRestart(),
  confirmRestart(),
  cancelRestart(),
  restartPlayAgain(),
  restartToBoard(),
);

const tailArb: fc.Arbitrary<Action[]> = fc.array(
  fc.oneof({ weight: 1, arbitrary: actionArb }, { weight: 2, arbitrary: flowActionArb }),
  { maxLength: 60, size: 'max' },
);

const walkArb = fc.tuple(startNameArb, tailArb);

describe('Property 14: only allowed Phase transitions occur', () => {
  it('the literal table has the 12 distinct edges of the design diagram', () => {
    expect(EDGES).toHaveLength(12);
    expect(new Set(EDGES.map(edgeName)).size).toBe(12);
  });

  it('the exported ALLOWED_TRANSITIONS equals the literal table', () => {
    const exported = ALLOWED_TRANSITIONS.map(edgeName).sort();
    expect(exported).toEqual(EDGES.map(edgeName).sort());
  });

  it.each(Object.keys(startBuilders))('the start state "%s" has the expected Phase and no hidden Restart_Confirmation', (name) => {
    const state = startState(name);
    const expectedPhase = ALL_PHASES.find((phase) => name.startsWith(phase));
    expect(state.run.phase).toBe(expectedPhase);
    expect(state.run.restartConfirmationVisible).toBe(name.endsWith('Restart_Confirmation'));
  });

  it('the start states cover every Phase', () => {
    const phases = new Set(Object.keys(startBuilders).map((name) => startState(name).run.phase));
    expect([...phases].sort()).toEqual([...ALL_PHASES].sort());
  });

  test.prop([walkArb], { numRuns: 400 })(
    'every Phase change is a literal edge, caused by the Action the diagram names',
    ([name, tail]) => {
      for (const { before, action, after } of phaseChanges(walk(startState(name), tail))) {
        const edge = EDGES.find((e) => e.from === before.run.phase && e.to === after.run.phase);
        expect(edge, `${edgeName({ from: before.run.phase, to: after.run.phase })} via ${action.type}`).toBeDefined();
        expect(action.type).toBe(edge?.via);
        if (action.type === 'SELECT_CASE') expect(action.caseId).toBe(CASE_01);
        if (action.type === 'PRESS_RECONSTRUCT') expect(reconstructAvailable(before)).toBe(true);
        if (action.type === 'PROCEED_FROM_CONSEQUENCE') expect(before.run.finalChoice).not.toBeNull();
        if (action.type === 'CONFIRM_RESTART') expect(before.run.restartConfirmationVisible).toBe(true);
      }
    },
    30_000,
  );

  it('the walks take all 12 edges across the sample, from starts in every Phase', () => {
    const taken = new Map<string, number>();
    const startPhases = new Set<Phase>();
    for (const [name, tail] of fc.sample(walkArb, { numRuns: 400, seed: 14 })) {
      startPhases.add(startState(name).run.phase);
      for (const { before, after } of phaseChanges(walk(startState(name), tail))) {
        const key = edgeName({ from: before.run.phase, to: after.run.phase });
        taken.set(key, (taken.get(key) ?? 0) + 1);
      }
    }
    expect([...startPhases].sort()).toEqual([...ALL_PHASES].sort());
    for (const edge of EDGES) {
      expect(taken.get(edgeName(edge)) ?? 0, `edge ${edgeName(edge)} taken`).toBeGreaterThanOrEqual(5);
    }
    // And nothing else was taken.
    expect([...taken.keys()].sort()).toEqual(EDGES.map(edgeName).sort());
  });
});
