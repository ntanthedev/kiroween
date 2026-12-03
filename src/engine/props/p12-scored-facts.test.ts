// Feature: case-engine, Property 12: Skill_Results depend only on Scored_Facts
// Two sequences that record the same Scored_Facts give the same Skill_Results, whatever the order of other Actions and whatever Hint requests they contain.
//
// **Validates: Requirements 12.9, 14.2, 14.3, 14.4, 14.5, 14.6, 14.8, 14.10**
//
// How the test works:
//
// - The test carries its own small model of the Scored_Facts and of the level
//   table of the design ("Skill_Result computation"), with the level and key
//   strings written as literals. It never calls scoredFactsOf, skillLevelOf or
//   skillResultsOf.
// - Every ACT4 state is played by `playPlan(plan)`, a generated Run that records
//   the Scored_Facts of the plan but differs in everything else: the order in
//   which the clues are collected (an interleaving of independent chains), a
//   wrong PIN before the right one, closing the Mistaken_Transfer warning or
//   not, the order of the Officer_Findings and of the Conclusions, Wrong_
//   Combinations, extra opens and closes of the Deduction_Board, Hint requests,
//   Language and Reduce_Effects changes, repeated Actions that are no-ops, and
//   an abandoned earlier Run that is Restarted. After the Run, the plan checks
//   that the recorded Scored_Facts are the ones it asked for.
// - Property A: two plans with the same facts give equal Skill_Results, equal to
//   the model and to the canonical `reachAct4(...)` Run.
// - Property B: two plans whose facts differ in exactly one Scored_Fact give
//   Skill_Results that differ only in the skills that fact feeds.
// - Property C: rewriting every clue's skillTag, or setting any Hint count, does
//   not change the Skill_Results (R14.10).
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  applyAll,
  reachAct1,
  reachAct4,
  reachAllClues,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
  reachAct3,
  reachTrap,
  restartTo,
} from '../__fixtures__/reach';
import {
  acceptCase,
  advanceBeat,
  checkDomain,
  choose,
  closeDeductionBoard,
  closeObj01Closeup,
  closeVerify,
  closeWarning,
  confirmTestDeposit,
  examineObj03,
  getDebrief,
  getPhase,
  getSkillResults,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressReconstruct,
  pressTransfer,
  proceedFromConsequence,
  readLeaflet,
  reportBeat4Presented,
  requestHint,
  setLanguage,
  setReduceEffects,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type ChoiceId,
  type EngineState,
} from '../index';

// ---------------------------------------------------------------------------
// The model: Scored_Facts and the level table, written independently
// ---------------------------------------------------------------------------

type Skill = 'findSource' | 'analyze' | 'evaluate' | 'actCorrectly' | 'shareResponsibly';
type Level = 'good' | 'pass' | 'needsAttention';

const SKILLS: readonly Skill[] = ['findSource', 'analyze', 'evaluate', 'actCorrectly', 'shareResponsibly'];

type ModelFacts = {
  checkDomainUsed: boolean;
  leafletRead: boolean;
  tab2SixFinger: boolean;
  tab2CertText: boolean;
  xRayThread1: boolean;
  officerFindings: number;
  mistakenTransfer: boolean;
  finalChoice: ChoiceId | null;
};

/** The levels of design table, one skill at a time. Case #01 scoreDeltas: A -30, B 10, C 50. */
function modelLevel(skill: Skill, f: ModelFacts): Level {
  switch (skill) {
    case 'findSource':
      if (!f.checkDomainUsed) return 'needsAttention';
      return f.leafletRead ? 'good' : 'pass';
    case 'analyze':
      if (!(f.tab2SixFinger && f.tab2CertText && f.xRayThread1) || f.officerFindings < 1) {
        return 'needsAttention';
      }
      return f.officerFindings === 3 ? 'good' : 'pass';
    case 'evaluate':
      return f.mistakenTransfer ? 'needsAttention' : 'good';
    case 'actCorrectly':
      if (f.finalChoice === 'CHOICE_C') return 'good';
      if (f.finalChoice === 'CHOICE_B') return 'pass';
      return 'needsAttention';
    case 'shareResponsibly':
      return f.finalChoice === 'CHOICE_C' ? 'good' : 'needsAttention';
  }
}

const NAME_KEY: Record<Skill, string> = {
  findSource: 'debrief.skill.findSource.name',
  analyze: 'debrief.skill.analyze.name',
  evaluate: 'debrief.skill.evaluate.name',
  actCorrectly: 'debrief.skill.actCorrectly.name',
  shareResponsibly: 'debrief.skill.shareResponsibly.name',
};
const LEVEL_KEY: Record<Level, string> = {
  good: 'debrief.level.good',
  pass: 'debrief.level.pass',
  needsAttention: 'debrief.level.needsAttention',
};
/** The 11 reachable "what you did" lines, as literals (R14.9). */
const LINE_KEY: Record<Skill, Partial<Record<Level, string>>> = {
  findSource: { pass: 'debrief.line.findSource.pass', good: 'debrief.line.findSource.good' },
  analyze: { pass: 'debrief.line.analyze.pass', good: 'debrief.line.analyze.good' },
  evaluate: {
    needsAttention: 'debrief.line.evaluate.needsAttention',
    good: 'debrief.line.evaluate.good',
  },
  actCorrectly: {
    needsAttention: 'debrief.line.actCorrectly.needsAttention',
    pass: 'debrief.line.actCorrectly.pass',
    good: 'debrief.line.actCorrectly.good',
  },
  shareResponsibly: {
    needsAttention: 'debrief.line.shareResponsibly.needsAttention',
    good: 'debrief.line.shareResponsibly.good',
  },
};

type ExpectedResult = { skill: Skill; skillNameKey: string; level: Level; levelKey: string; lineKey: string };

function modelResults(f: ModelFacts): ExpectedResult[] {
  return SKILLS.map((skill) => {
    const level = modelLevel(skill, f);
    const lineKey = LINE_KEY[skill][level];
    if (lineKey === undefined) throw new Error(`model: no line for ${skill} at ${level}`);
    return { skill, skillNameKey: NAME_KEY[skill], level, levelKey: LEVEL_KEY[level], lineKey };
  });
}

/** What a Run must record. In ACT4 the clue facts are fixed (R14 note); the other four vary. */
type Facts = {
  leafletRead: boolean;
  officerFindings: 1 | 2 | 3;
  mistakenTransfer: boolean;
  finalChoice: ChoiceId;
};
const toModelFacts = (f: Facts): ModelFacts => ({
  checkDomainUsed: true,
  leafletRead: f.leafletRead,
  tab2SixFinger: true,
  tab2CertText: true,
  xRayThread1: true,
  officerFindings: f.officerFindings,
  mistakenTransfer: f.mistakenTransfer,
  finalChoice: f.finalChoice,
});

/** The Scored_Facts a state actually recorded, read from the Run fields directly. */
function recordedFacts(state: EngineState): ModelFacts {
  const { run } = state;
  return {
    checkDomainUsed: run.collectedClues.includes('CLUE_04'),
    leafletRead: run.leafletRead,
    tab2SixFinger: run.tab2.sixFinger,
    tab2CertText: run.tab2.certText,
    xRayThread1: run.collectedClues.includes('CLUE_06'),
    officerFindings: run.officerFindings.length,
    mistakenTransfer: run.mistakenTransfer,
    finalChoice: run.finalChoice,
  };
}

/** Which skills each changeable Scored_Fact feeds (design table). */
const FEEDS: Record<keyof Facts, readonly Skill[]> = {
  leafletRead: ['findSource'],
  officerFindings: ['analyze'],
  mistakenTransfer: ['evaluate'],
  finalChoice: ['actCorrectly', 'shareResponsibly'],
};

// ---------------------------------------------------------------------------
// Plans: a Run that records the given facts by a generated route
// ---------------------------------------------------------------------------

const PHONE_ACTION: Record<ChoiceId, 'TRANSFER' | 'DECLINE' | 'ANSWER'> = {
  CHOICE_A: 'TRANSFER',
  CHOICE_B: 'DECLINE',
  CHOICE_C: 'ANSWER',
};
const DED_SETS: Record<string, string[]> = {
  DED_01: ['CLUE_01', 'CLUE_05', 'CLUE_06'],
  DED_02: ['CLUE_03', 'CLUE_04'],
  DED_03: ['CLUE_02', 'CLUE_07'],
};
/** Combinations that are none of the three exact sets. */
const WRONG_COMBINATIONS: string[][] = [
  ['CLUE_01', 'CLUE_02'],
  ['CLUE_03', 'CLUE_07'],
  ['CLUE_04', 'CLUE_05'],
  ['CLUE_01', 'CLUE_03', 'CLUE_05'],
  ['CLUE_02', 'CLUE_04', 'CLUE_06'],
  ['CLUE_05', 'CLUE_06'],
];
const FINDINGS = ['INSIGNIA', 'NAMEPLATE', 'ACCOUNT'] as const;
const ABANDONED = ['none', 'partial', 'mistaken', 'solved', 'decided'] as const;
type Abandoned = (typeof ABANDONED)[number];
type NoiseKind = 'hint' | 'language' | 'reduce' | 'replay' | 'boardPair';
type Noise = { kind: NoiseKind; n: number };

type Plan = {
  facts: Facts;
  abandoned: Abandoned;
  order: number[];
  wrongPinFirst: boolean;
  thread2First: boolean;
  closeWarningFirst: boolean;
  findingOrder: (typeof FINDINGS)[number][];
  boardOrder: string[];
  wrongBefore: number[][];
  reopenAfterFirst: boolean;
  reopenAtEnd: boolean;
  noise: Noise[][];
};

const factsArb: fc.Arbitrary<Facts> = fc.record({
  leafletRead: fc.boolean(),
  officerFindings: fc.constantFrom<1 | 2 | 3>(1, 2, 3),
  mistakenTransfer: fc.boolean(),
  finalChoice: fc.constantFrom<ChoiceId>('CHOICE_A', 'CHOICE_B', 'CHOICE_C'),
});

const noiseArb: fc.Arbitrary<Noise> = fc.record({
  kind: fc.constantFrom<NoiseKind>('hint', 'hint', 'language', 'reduce', 'replay', 'replay', 'boardPair'),
  n: fc.nat({ max: 100 }),
});

const planArb = (facts: fc.Arbitrary<Facts>): fc.Arbitrary<Plan> =>
  fc.record({
    facts,
    abandoned: fc.constantFrom<Abandoned>(...ABANDONED),
    order: fc.array(fc.nat({ max: 1000 }), { minLength: 40, maxLength: 40 }),
    wrongPinFirst: fc.boolean(),
    thread2First: fc.boolean(),
    closeWarningFirst: fc.boolean(),
    findingOrder: fc.shuffledSubarray([...FINDINGS], { minLength: 3, maxLength: 3 }),
    boardOrder: fc.shuffledSubarray(['DED_01', 'DED_02', 'DED_03'], { minLength: 3, maxLength: 3 }),
    wrongBefore: fc.array(fc.array(fc.nat({ max: 20 }), { maxLength: 2 }), { minLength: 3, maxLength: 3 }),
    reopenAfterFirst: fc.boolean(),
    reopenAtEnd: fc.boolean(),
    noise: fc.array(fc.array(noiseArb, { maxLength: 2 }), { minLength: 60, maxLength: 60 }),
  });

/** Where the Run starts: ACT1 of a Fresh_Run, or ACT1 after Restarting an abandoned Run. */
function startOf(abandoned: Abandoned): { state: EngineState; log: Action[] } {
  if (abandoned === 'none') return { state: reachAct1(), log: [] };
  const before: EngineState = (() => {
    switch (abandoned) {
      case 'partial':
        return applyAll(reachAct1(), [pickUpLoanNote(), readLeaflet(), checkDomain(), requestHint(), requestHint()])
          .state;
      case 'mistaken':
        return reachTrap('CALM', true);
      case 'solved':
        return reachAllSolved(reachAllClues());
      default:
        return reachConsequence('CHOICE_A', reachBeat4(true, reachAct3()));
    }
  })();
  const restarted = restartTo(before, 'CASE_BRIEFING');
  const log: Action[] = [acceptCase()];
  const { state } = applyAll(restarted, log);
  if (state.run.phase !== 'ACT1') throw new Error(`startOf: expected ACT1, got ${state.run.phase}`);
  return { state, log };
}

/** The independent chains of groups of ACT1 Actions. A group is never split by noise. */
function act1Chains(plan: Plan): Action[][][] {
  const { facts } = plan;
  const thread2: Action[][] = [[openThread(2)]];
  if (facts.mistakenTransfer) {
    thread2.push([pressTransfer()]);
    if (plan.closeWarningFirst) thread2.push([closeWarning()]);
  }
  thread2.push([closeVerify()]);
  for (const finding of plan.findingOrder.slice(0, facts.officerFindings)) {
    thread2.push([markOfficerFinding(finding)]);
  }
  const xray: Action[][] = [[xrayThread1()]];
  const phone: Action[][] = [[openPhone()]];
  if (plan.wrongPinFirst) phone.push([submitPin('0000')]);
  phone.push([submitPin('2009')]);
  phone.push(...(plan.thread2First ? [...thread2, ...xray] : [...xray, ...thread2]));
  return [
    [[openObj01Closeup(), closeObj01Closeup()]],
    facts.leafletRead ? [[pickUpLoanNote()], [readLeaflet()]] : [[pickUpLoanNote()]],
    [[examineObj03()]],
    [[checkDomain()]],
    [[markTab2Anomaly('SIX_FINGER')]],
    [[markTab2Anomaly('CERT_TEXT')]],
    phone,
  ];
}

/** Takes groups from the chains in the order the plan's numbers choose. */
function interleave(chains: Action[][][], order: readonly number[]): Action[][] {
  const next = chains.map(() => 0);
  const groups: Action[][] = [];
  for (let step = 0; groups.length < chains.reduce((sum, chain) => sum + chain.length, 0); step += 1) {
    const open = chains.map((_, index) => index).filter((index) => next[index] < chains[index].length);
    const pick = open[order[step % order.length] % open.length];
    groups.push(chains[pick][next[pick]]);
    next[pick] += 1;
  }
  return groups;
}

/** Plays the plan through the real reducer. Throws unless it ends in ACT4 with the facts it asked for. */
function playPlan(plan: Plan): { state: EngineState; log: Action[] } {
  const start = startOf(plan.abandoned);
  let { state } = start;
  const log = [...start.log];
  let cursor = 0;
  const pool: Action[][] = [];

  const noiseActions = (slot: Noise[], act1: boolean): Action[] =>
    slot.flatMap(({ kind, n }): Action[] => {
      switch (kind) {
        case 'hint':
          return [requestHint()];
        case 'language':
          return [setLanguage(n % 2 === 0 ? 'EN' : 'VI')];
        case 'reduce':
          return [setReduceEffects(n % 2 === 0)];
        case 'replay':
          return act1 && pool.length > 0 ? pool[n % pool.length] : [];
        case 'boardPair':
          return act1 ? [openDeductionBoard(), closeDeductionBoard()] : [];
      }
    });

  const play = (groups: Action[][], act1: boolean): void => {
    for (const group of groups) {
      const next = applyAll(state, group);
      state = next.state;
      log.push(...group);
      if (act1) pool.push(group);
      const noise = noiseActions(plan.noise[cursor % plan.noise.length], act1);
      cursor += 1;
      state = applyAll(state, noise).state;
      log.push(...noise);
    }
  };

  play(interleave(act1Chains(plan), plan.order), true);
  if (state.run.phase !== 'ACT1' || state.run.collectedClues.length !== 7) {
    throw new Error(`playPlan: expected ACT1 with seven clues, got ${state.run.phase}`);
  }

  const board: Action[][] = [[openDeductionBoard()]];
  plan.boardOrder.forEach((ded, index) => {
    for (const wrong of plan.wrongBefore[index]) {
      board.push([submitCombination(WRONG_COMBINATIONS[wrong % WRONG_COMBINATIONS.length])]);
    }
    board.push([submitCombination(DED_SETS[ded])]);
    if (index === 0 && plan.reopenAfterFirst) board.push([closeDeductionBoard()], [openDeductionBoard()]);
  });
  if (plan.reopenAtEnd) board.push([closeDeductionBoard()], [openDeductionBoard()]);
  board.push([pressReconstruct()]);
  play(board, false);

  play(
    [
      [confirmTestDeposit()],
      [advanceBeat()],
      [advanceBeat()],
      [advanceBeat()],
      [reportBeat4Presented()],
      [choose(PHONE_ACTION[plan.facts.finalChoice])],
      [proceedFromConsequence()],
    ],
    false,
  );

  if (getPhase(state) !== 'ACT4') throw new Error(`playPlan: expected ACT4, got ${getPhase(state)}`);
  const recorded = recordedFacts(state);
  const wanted = toModelFacts(plan.facts);
  if (JSON.stringify(recorded) !== JSON.stringify(wanted)) {
    throw new Error(`playPlan: recorded ${JSON.stringify(recorded)}, wanted ${JSON.stringify(wanted)}`);
  }
  return { state, log };
}

/** One changed Scored_Fact: a plan pair where `after` differs from `before` in `changed` only. */
const changeArb: fc.Arbitrary<{ before: Facts; after: Facts; changed: keyof Facts }> = fc
  .tuple(factsArb, fc.constantFrom<keyof Facts>('leafletRead', 'officerFindings', 'mistakenTransfer', 'finalChoice'), fc.nat({ max: 2 }))
  .map(([before, changed, pick]) => {
    const after: Facts = { ...before };
    switch (changed) {
      case 'leafletRead':
        after.leafletRead = !before.leafletRead;
        break;
      case 'mistakenTransfer':
        after.mistakenTransfer = !before.mistakenTransfer;
        break;
      case 'officerFindings': {
        const others = ([1, 2, 3] as const).filter((count) => count !== before.officerFindings);
        after.officerFindings = others[pick % others.length];
        break;
      }
      case 'finalChoice': {
        const others = (['CHOICE_A', 'CHOICE_B', 'CHOICE_C'] as const).filter((choice) => choice !== before.finalChoice);
        after.finalChoice = others[pick % others.length];
        break;
      }
    }
    return { before, after, changed };
  });

/** The canonical Run for the given facts: reachAct4 with the matching options. */
const canonical = (f: Facts): EngineState =>
  reachAct4({
    leafletRead: f.leafletRead,
    officerFindings: f.officerFindings,
    mistakenTransfer: f.mistakenTransfer,
    choice: f.finalChoice,
  });

const ALL_FACTS: Facts[] = [false, true].flatMap((leafletRead) =>
  ([1, 2, 3] as const).flatMap((officerFindings) =>
    [false, true].flatMap((mistakenTransfer) =>
      (['CHOICE_A', 'CHOICE_B', 'CHOICE_C'] as const).map((finalChoice) => ({
        leafletRead,
        officerFindings,
        mistakenTransfer,
        finalChoice,
      })),
    ),
  ),
);

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Property 12: Skill_Results depend only on Scored_Facts', () => {
  it('the model gives the 11 reachable (skill, level) pairs over the 36 fact combinations', () => {
    const pairs = new Set(ALL_FACTS.flatMap((f) => modelResults(toModelFacts(f)).map((r) => r.lineKey)));
    expect([...pairs].sort()).toEqual(
      [
        'debrief.line.actCorrectly.good',
        'debrief.line.actCorrectly.needsAttention',
        'debrief.line.actCorrectly.pass',
        'debrief.line.analyze.good',
        'debrief.line.analyze.pass',
        'debrief.line.evaluate.good',
        'debrief.line.evaluate.needsAttention',
        'debrief.line.findSource.good',
        'debrief.line.findSource.pass',
        'debrief.line.shareResponsibly.good',
        'debrief.line.shareResponsibly.needsAttention',
      ].sort(),
    );
  });

  it.each(ALL_FACTS)('the canonical Run %j gives the model results', (facts) => {
    const state = canonical(facts);
    expect(recordedFacts(state)).toEqual(toModelFacts(facts));
    expect(getSkillResults(state)).toEqual(modelResults(toModelFacts(facts)));
  });

  test.prop([factsArb.chain((facts) => fc.tuple(planArb(fc.constant(facts)), planArb(fc.constant(facts))))], {
    numRuns: 200,
  })(
    'two Runs that record the same Scored_Facts give equal Skill_Results, equal to the model and to the canonical Run',
    ([planA, planB]) => {
      const a = playPlan(planA);
      const b = playPlan(planB);
      const expected = modelResults(toModelFacts(planA.facts));
      expect(getSkillResults(a.state)).toEqual(expected);
      expect(getSkillResults(b.state)).toEqual(expected);
      expect(getSkillResults(a.state)).toEqual(getSkillResults(canonical(planA.facts)));
      // Everything the debrief derives from the facts alone agrees as well.
      const debriefA = getDebrief(a.state);
      const debriefB = getDebrief(b.state);
      expect(debriefA?.skillResults).toEqual(expected);
      expect(debriefB?.skillResults).toEqual(expected);
      expect(debriefA?.mistakenTransferLineKey).toEqual(debriefB?.mistakenTransferLineKey);
      expect(debriefA?.shareInviteKey).toEqual(debriefB?.shareInviteKey);
    },
    30_000,
  );

  test.prop(
    [changeArb.chain((change) => fc.tuple(fc.constant(change), planArb(fc.constant(change.before)), planArb(fc.constant(change.after))))],
    { numRuns: 200 },
  )(
    'changing one Scored_Fact changes only the skills it feeds',
    ([{ changed }, planBefore, planAfter]) => {
      const before = getSkillResults(playPlan(planBefore).state);
      const after = getSkillResults(playPlan(planAfter).state);
      expect(before).toEqual(modelResults(toModelFacts(planBefore.facts)));
      expect(after).toEqual(modelResults(toModelFacts(planAfter.facts)));
      for (const skill of SKILLS) {
        if (FEEDS[changed].includes(skill)) continue;
        expect(after.find((r) => r.skill === skill)).toEqual(before.find((r) => r.skill === skill));
      }
    },
    30_000,
  );

  test.prop(
    [
      planArb(factsArb),
      fc.integer({ min: 0, max: 2 }),
      fc.constantFrom(0, 1, 5, 99),
    ],
    { numRuns: 100 },
  )(
    'rewriting every clue skillTag or the Hint count does not change the Skill_Results (R14.10)',
    (plan, rotation, hintCount) => {
      const { state } = playPlan(plan);
      const tags = ['source_check', 'analyze', 'evaluate'] as const;
      const rewritten: EngineState = {
        ...state,
        caseData: {
          ...state.caseData,
          clues: state.caseData.clues.map((clue, index) => ({ ...clue, skillTag: tags[(index + rotation) % 3] })),
        },
        run: { ...state.run, hintRequestCount: hintCount },
      };
      expect(getSkillResults(rewritten)).toEqual(getSkillResults(state));
      expect(getSkillResults(rewritten)).toEqual(modelResults(toModelFacts(plan.facts)));
    },
    30_000,
  );

  describe('one changed Scored_Fact, each in turn', () => {
    const base = { leafletRead: false, officerFindings: 1, mistakenTransfer: false, finalChoice: 'CHOICE_B' } as const;
    const levels = (state: EngineState): Record<string, string> =>
      Object.fromEntries(getSkillResults(state).map((r) => [r.skill, r.level]));

    it.each([
      ['leafletRead', { ...base, leafletRead: true }, { findSource: 'good' }],
      ['officerFindings (1 to 3)', { ...base, officerFindings: 3 }, { analyze: 'good' }],
      ['mistakenTransfer', { ...base, mistakenTransfer: true }, { evaluate: 'needsAttention' }],
      ['finalChoice (B to C)', { ...base, finalChoice: 'CHOICE_C' }, { actCorrectly: 'good', shareResponsibly: 'good' }],
      ['finalChoice (B to A)', { ...base, finalChoice: 'CHOICE_A' }, { actCorrectly: 'needsAttention', shareResponsibly: 'needsAttention' }],
    ] as const)('%s', (_name, changed, expectedDiff) => {
      const from = levels(canonical(base));
      const to = levels(canonical(changed));
      expect(from).toEqual({
        findSource: 'pass',
        analyze: 'pass',
        evaluate: 'good',
        actCorrectly: 'pass',
        shareResponsibly: 'needsAttention',
      });
      expect(to).toEqual({ ...from, ...expectedDiff });
    });

    it('one or two Officer_Findings give the same Analyze level (R14.3)', () => {
      expect(levels(canonical({ ...base, officerFindings: 2 }))).toEqual(levels(canonical(base)));
    });
  });

  it('the generated Runs vary the route, the noise and the abandoned Run often enough', () => {
    const runs = fc
      .sample(planArb(factsArb), { numRuns: 120, seed: 12 })
      .map((plan) => ({ plan, played: playPlan(plan) }));
    const types = (log: Action[]) => new Set(log.map((action) => action.type));
    const count = (predicate: (r: (typeof runs)[number]) => boolean) => runs.filter(predicate).length;
    expect(count((r) => r.played.state.run.hintRequestCount > 0)).toBeGreaterThanOrEqual(30);
    expect(count((r) => r.played.state.run.wrongCombinations > 0)).toBeGreaterThanOrEqual(30);
    expect(count((r) => r.played.state.run.runId > 0)).toBeGreaterThanOrEqual(30);
    expect(count((r) => types(r.played.log).has('SET_LANGUAGE'))).toBeGreaterThanOrEqual(30);
    expect(count((r) => types(r.played.log).has('SET_REDUCE_EFFECTS'))).toBeGreaterThanOrEqual(20);
    expect(count((r) => types(r.played.log).has('CLOSE_DEDUCTION_BOARD'))).toBeGreaterThanOrEqual(30);
    // Different routes: the Action logs differ from the canonical order in most Runs.
    const routes = new Set(runs.map((r) => JSON.stringify(r.played.log.slice(0, 12))));
    expect(routes.size).toBeGreaterThanOrEqual(60);
    // Every fact value, including every reachable level of every skill, occurs.
    for (const skill of SKILLS) {
      const seen = new Set(runs.map((r) => getSkillResults(r.played.state).find((x) => x.skill === skill)?.level));
      expect(seen.size).toBeGreaterThanOrEqual(2);
    }
    expect(new Set(runs.map((r) => r.plan.facts.finalChoice)).size).toBe(3);
    expect(new Set(runs.map((r) => r.plan.abandoned)).size).toBe(ABANDONED.length);
  });
});
