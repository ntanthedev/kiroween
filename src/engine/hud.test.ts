// The HUD by example, per Phase and Stage (case-engine task 12.9).
// R4.1 (header: case title, location, clue counter), R4.2 (X is the number of
// distinct collected clues, the total is the number of clues in Case_Data),
// R4.3 (Loan note Stage), R4.4-R4.6 (clock label Text_Keys), R4.8 (objective and
// open question per Stage, "last row whose condition holds"), R9.8 (Reconstruct
// Stage in ACT1 after the Deduction_Board is closed) and R20 (`null` outside the
// Phases a Selector applies to).
//
// Every expected Text_Key is a literal here, never built by a production key
// function. States are built through the reducer with the shared reach helpers
// and the public Action constructors; a few assertions read the Selectors
// `getPhase`, `getBeat`, `getFinalChoice`, `isPhoneLocked` and
// `getCollectedClues` only to show that a scenario starts where it says.
import { describe, expect, it } from 'vitest';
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
  reachPhoneUnlocked,
  reachSolved,
} from './__fixtures__/reach';
import {
  advanceBeat,
  checkDomain,
  closeDeductionBoard,
  closeVerify,
  confirmTestDeposit,
  examineObj03,
  getBeat,
  getClockLabel,
  getCollectedClues,
  getFinalChoice,
  getHudHeader,
  getPhase,
  getStage,
  isPhoneLocked,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  selectCase,
  startGame,
  submitPin,
  xrayThread1,
  type ChoiceId,
  type EngineState,
  type Phase,
} from './index';

// --- States -------------------------------------------------------------------

/** ACT1, phone unlocked, CLUE_02 (loan note) and CLUE_07 (Officer_Finding) collected, nothing else. */
const clue02AndClue07 = (): EngineState => {
  const { state } = applyAll(reachPhoneUnlocked(), [
    pickUpLoanNote(),
    openThread(2),
    closeVerify(),
    markOfficerFinding('INSIGNIA'),
  ]);
  expect([...getCollectedClues(state)].sort()).toEqual(['CLUE_02', 'CLUE_07']);
  return state;
};

/** ACT1, the phone opened once while locked, still locked. */
const phoneOpenedLocked = (): EngineState => {
  const { state } = applyAll(reachAct1(), [openPhone()]);
  expect(isPhoneLocked(state)).toBe(true);
  return state;
};

/** ACT1 -> ACT2 through the Deduction_Board. */
const openBoard = (state: EngineState): EngineState => {
  const next = applyAll(state, [openDeductionBoard()]).state;
  expect(getPhase(next)).toBe('ACT2');
  return next;
};

/** ACT2 -> ACT1 by closing the Deduction_Board. */
const closeBoard = (state: EngineState): EngineState => {
  const next = applyAll(state, [closeDeductionBoard()]).state;
  expect(getPhase(next)).toBe('ACT1');
  return next;
};

/** ACT3 at Beat 1 -> Beat `beat`, confirming the test deposit on the way. */
const atBeat = (beat: 1 | 2 | 3): EngineState => {
  const steps = beat === 1 ? [] : beat === 2 ? [confirmTestDeposit(), advanceBeat()] : [confirmTestDeposit(), advanceBeat(), advanceBeat()];
  const { state } = applyAll(reachAct3(), steps);
  expect(getPhase(state)).toBe('ACT3');
  expect(getBeat(state)).toBe(beat);
  return state;
};

// --- Literal expectations -----------------------------------------------------

type StageCase = {
  stage: string;
  objective: string;
  question: string;
  clock: string;
  phase: Phase;
  build: () => EngineState;
};

/** One row per Stage: the literal objective, question and clock Text_Keys of the Stage. */
const PER_STAGE: readonly StageCase[] = [
  {
    stage: 'arrival',
    objective: 'hud.stage.arrival.objective',
    question: 'hud.stage.arrival.question',
    clock: 'clock.present',
    phase: 'ACT1',
    build: () => reachAct1(),
  },
  {
    stage: 'phoneLocked',
    objective: 'hud.stage.phoneLocked.objective',
    question: 'hud.stage.phoneLocked.question',
    clock: 'clock.present',
    phase: 'ACT1',
    build: phoneOpenedLocked,
  },
  {
    stage: 'loanNote',
    objective: 'hud.stage.loanNote.objective',
    question: 'hud.stage.loanNote.question',
    clock: 'clock.present',
    phase: 'ACT1',
    build: () => applyAll(reachAct1(), [pickUpLoanNote()]).state,
  },
  {
    stage: 'connect',
    objective: 'hud.stage.connect.objective',
    question: 'hud.stage.connect.question',
    clock: 'clock.present',
    phase: 'ACT1',
    build: clue02AndClue07,
  },
  {
    stage: 'allClues',
    objective: 'hud.stage.allClues.objective',
    question: 'hud.stage.allClues.question',
    clock: 'clock.present',
    phase: 'ACT1',
    build: () => reachAllClues(),
  },
  {
    stage: 'reconstruct',
    objective: 'hud.stage.reconstruct.objective',
    question: 'hud.stage.reconstruct.question',
    clock: 'clock.present',
    phase: 'ACT2',
    build: () => reachAllSolved(),
  },
  {
    stage: 'flashback',
    objective: 'hud.stage.flashback.objective',
    question: 'hud.stage.flashback.question',
    clock: 'clock.beat1Date',
    phase: 'ACT3',
    build: () => reachAct3(),
  },
  {
    stage: 'decision',
    objective: 'hud.stage.decision.objective',
    question: 'hud.stage.decision.question',
    clock: 'clock.decision',
    phase: 'ACT3',
    build: () => reachBeat4(true),
  },
];

/** The Stage view for a Stage name, from the literal table above. */
const stageView = (stage: string) => {
  const row = PER_STAGE.find((candidate) => candidate.stage === stage);
  if (row === undefined) throw new Error(`stageView: unknown Stage ${stage}`);
  return { stage: row.stage, objectiveKey: row.objective, questionKey: row.question };
};

/** Asserts the Stage (with its objective and question keys) and the clock label of `state`. */
const expectHud = (state: EngineState, stage: string, clock: string): void => {
  expect(getStage(state)).toEqual(stageView(stage));
  expect(getClockLabel(state)).toBe(clock);
};

// --- One assertion per Stage --------------------------------------------------

describe('R4.8: the objective, question and clock keys of each Stage', () => {
  it.each(PER_STAGE)('$stage in $phase', ({ stage, objective, question, clock, phase, build }) => {
    const state = build();
    expect(getPhase(state)).toBe(phase);
    expect(getStage(state)).toEqual({ stage, objectiveKey: objective, questionKey: question });
    expect(getClockLabel(state)).toBe(clock);
  });

  it('the eight Stages expose sixteen different keys', () => {
    const keys = PER_STAGE.flatMap((row) => [row.objective, row.question]);
    expect(PER_STAGE).toHaveLength(8);
    expect(new Set(keys).size).toBe(16);
  });
});

// --- Arrival, Phone locked ----------------------------------------------------

describe('R4.8, OQ-15: Arrival before the first OBJ_05 opening, Phone locked after it', () => {
  it('shows Arrival at the start of ACT1, with the phone locked and never opened', () => {
    const state = reachAct1();
    expect(isPhoneLocked(state)).toBe(true);
    expect(state.run.obj05OpenedWhileLocked).toBe(false);
    expectHud(state, 'arrival', 'clock.present');
  });

  it('keeps Arrival after other clues are collected, while OBJ_05 was never opened and CLUE_02 is missing', () => {
    const { state } = applyAll(reachAct1(), [
      openObj01Closeup(),
      examineObj03(),
      checkDomain(),
      markTab2Anomaly('SIX_FINGER'),
      markTab2Anomaly('CERT_TEXT'),
    ]);
    expect([...getCollectedClues(state)].sort()).toEqual(['CLUE_01', 'CLUE_03', 'CLUE_04', 'CLUE_05']);
    expectHud(state, 'arrival', 'clock.present');
  });

  it('shows Phone locked once OBJ_05 is opened while the phone is locked', () => {
    const state = phoneOpenedLocked();
    expect(state.run.obj05OpenedWhileLocked).toBe(true);
    expectHud(state, 'phoneLocked', 'clock.present');
  });

  it('keeps Phone locked on a second opening and after a wrong PIN', () => {
    const reopened = applyAll(phoneOpenedLocked(), [openPhone()]).state;
    expectHud(reopened, 'phoneLocked', 'clock.present');
    const wrong = applyAll(phoneOpenedLocked(), [submitPin('0000')]).state;
    expect(isPhoneLocked(wrong)).toBe(true);
    expectHud(wrong, 'phoneLocked', 'clock.present');
  });

  it('keeps Phone locked when CLUE_01 is collected, since CLUE_01 is not a Stage row', () => {
    const { state } = applyAll(phoneOpenedLocked(), [openObj01Closeup()]);
    expect([...getCollectedClues(state)]).toEqual(['CLUE_01']);
    expectHud(state, 'phoneLocked', 'clock.present');
  });

  it('goes back to Arrival once the phone is unlocked, although the opening stays recorded', () => {
    const state = reachPhoneUnlocked();
    expect(isPhoneLocked(state)).toBe(false);
    expect(state.run.obj05OpenedWhileLocked).toBe(true);
    expectHud(state, 'arrival', 'clock.present');
    expectHud(applyAll(state, [openPhone()]).state, 'arrival', 'clock.present');
  });

  it('shows Arrival when CLUE_07 is collected without CLUE_02', () => {
    const { state } = applyAll(reachPhoneUnlocked(), [openThread(2), closeVerify(), markOfficerFinding('NAMEPLATE')]);
    expect([...getCollectedClues(state)]).toEqual(['CLUE_07']);
    expectHud(state, 'arrival', 'clock.present');
  });
});

// --- Loan note, Connect, All clues ----------------------------------------------

describe('R4.3, R4.8: Loan note, Connect and All clues', () => {
  it('shows Loan note after CLUE_02 with the phone never opened', () => {
    const { state } = applyAll(reachAct1(), [pickUpLoanNote()]);
    expect([...getCollectedClues(state)]).toEqual(['CLUE_02']);
    expectHud(state, 'loanNote', 'clock.present');
  });

  it('shows Loan note after CLUE_02 with the phone unlocked and no CLUE_07', () => {
    const { state } = applyAll(reachPhoneUnlocked(), [pickUpLoanNote()]);
    expect([...getCollectedClues(state)]).toEqual(['CLUE_02']);
    expectHud(state, 'loanNote', 'clock.present');
  });

  it('shows Loan note after CLUE_02 together with other clues but not CLUE_07', () => {
    const { state } = applyAll(reachAct1(), [openObj01Closeup(), pickUpLoanNote(), examineObj03(), checkDomain()]);
    expect([...getCollectedClues(state)].sort()).toEqual(['CLUE_01', 'CLUE_02', 'CLUE_03', 'CLUE_04']);
    expectHud(state, 'loanNote', 'clock.present');
  });

  it('shows Connect after CLUE_02 and CLUE_07', () => {
    expectHud(clue02AndClue07(), 'connect', 'clock.present');
  });

  it('shows Connect after CLUE_02 and CLUE_07 in ACT2', () => {
    const state = openBoard(clue02AndClue07());
    expectHud(state, 'connect', 'clock.present');
  });

  it('shows Connect when CLUE_07 comes first and CLUE_02 second', () => {
    const { state } = applyAll(reachPhoneUnlocked(), [
      openThread(2),
      closeVerify(),
      markOfficerFinding('ACCOUNT'),
      pickUpLoanNote(),
    ]);
    expect([...getCollectedClues(state)].sort()).toEqual(['CLUE_02', 'CLUE_07']);
    expectHud(state, 'connect', 'clock.present');
  });

  it('shows Connect, not All clues, with six clues collected (CLUE_01 missing), in ACT1 and in ACT2', () => {
    const { state } = applyAll(reachAct1(), [
      pickUpLoanNote(),
      examineObj03(),
      checkDomain(),
      markTab2Anomaly('SIX_FINGER'),
      markTab2Anomaly('CERT_TEXT'),
      openPhone(),
      submitPin('2009'),
      xrayThread1(),
      openThread(2),
      closeVerify(),
      markOfficerFinding('INSIGNIA'),
    ]);
    expect([...getCollectedClues(state)].sort()).toEqual(['CLUE_02', 'CLUE_03', 'CLUE_04', 'CLUE_05', 'CLUE_06', 'CLUE_07']);
    expectHud(state, 'connect', 'clock.present');
    expectHud(openBoard(state), 'connect', 'clock.present');
  });

  it('shows All clues with all seven clues in ACT1, and in ACT2 with no Conclusion solved', () => {
    const state = reachAllClues();
    expect(getPhase(state)).toBe('ACT1');
    expectHud(state, 'allClues', 'clock.present');
    expectHud(openBoard(state), 'allClues', 'clock.present');
  });

  it('shows All clues, not Reconstruct, while only one or two Conclusions are solved', () => {
    const pairs = [
      ['DED_01'],
      ['DED_02', 'DED_03'],
      ['DED_01', 'DED_03'],
      ['DED_01', 'DED_02'],
    ] as const;
    for (const solved of pairs) {
      const state = reachSolved(solved);
      expect(getPhase(state)).toBe('ACT2');
      expectHud(state, 'allClues', 'clock.present');
      expectHud(closeBoard(state), 'allClues', 'clock.present');
    }
  });
});

// --- Same Stage in ACT1 and ACT2 ---------------------------------------------

describe('R4.8: the Stage of ACT1 and ACT2 depends on the facts, not on the board being open', () => {
  const ACT1_STAGES = ['arrival', 'phoneLocked', 'loanNote', 'connect', 'allClues'] as const;

  it.each(ACT1_STAGES)('%s stays the Stage when the Deduction_Board is opened and closed', (stage) => {
    const row = PER_STAGE.find((candidate) => candidate.stage === stage);
    if (row === undefined) throw new Error(`no row for ${stage}`);
    const inAct1 = row.build();
    expect(getPhase(inAct1)).toBe('ACT1');
    expectHud(inAct1, stage, 'clock.present');
    const inAct2 = openBoard(inAct1);
    expectHud(inAct2, stage, 'clock.present');
    expectHud(closeBoard(inAct2), stage, 'clock.present');
  });
});

// --- The last row whose condition holds wins -------------------------------------

describe('R4: when two rows hold, the last one wins', () => {
  it('Phone locked and Loan note both hold: CLUE_02 collected after the phone was opened locked', () => {
    const { state } = applyAll(phoneOpenedLocked(), [pickUpLoanNote()]);
    expect(isPhoneLocked(state)).toBe(true);
    expect(state.run.obj05OpenedWhileLocked).toBe(true);
    expect([...getCollectedClues(state)]).toEqual(['CLUE_02']);
    expectHud(state, 'loanNote', 'clock.present');
  });

  it('Phone locked and Loan note both hold: CLUE_02 collected before the phone was opened locked', () => {
    const { state } = applyAll(reachAct1(), [pickUpLoanNote(), openPhone()]);
    expect(isPhoneLocked(state)).toBe(true);
    expect(state.run.obj05OpenedWhileLocked).toBe(true);
    expectHud(state, 'loanNote', 'clock.present');
  });

  it('Loan note and Connect both hold: Connect wins', () => {
    const state = clue02AndClue07();
    expect([...getCollectedClues(state)]).toContain('CLUE_02');
    expectHud(state, 'connect', 'clock.present');
  });

  it('Connect and All clues both hold: All clues wins', () => {
    const state = reachAllClues();
    expect([...getCollectedClues(state)]).toEqual(['CLUE_01', 'CLUE_02', 'CLUE_03', 'CLUE_04', 'CLUE_05', 'CLUE_06', 'CLUE_07']);
    expectHud(state, 'allClues', 'clock.present');
  });

  it('All clues and Reconstruct both hold: Reconstruct wins', () => {
    const state = reachAllSolved();
    expect([...getCollectedClues(state)]).toHaveLength(7);
    expectHud(state, 'reconstruct', 'clock.present');
  });
});

// --- Reconstruct --------------------------------------------------------------

describe('R4.8, R9.8: the Reconstruct Stage', () => {
  it('shows Reconstruct in ACT2 with all three Conclusions solved and no Rewind', () => {
    const state = reachAllSolved();
    expect(getPhase(state)).toBe('ACT2');
    expect(state.run.rewindHappened).toBe(false);
    expectHud(state, 'reconstruct', 'clock.present');
  });

  it('shows Reconstruct in every solve order', () => {
    const orders = [
      ['DED_01', 'DED_02', 'DED_03'],
      ['DED_01', 'DED_03', 'DED_02'],
      ['DED_02', 'DED_01', 'DED_03'],
      ['DED_02', 'DED_03', 'DED_01'],
      ['DED_03', 'DED_01', 'DED_02'],
      ['DED_03', 'DED_02', 'DED_01'],
    ] as const;
    for (const order of orders) {
      expectHud(reachSolved(order), 'reconstruct', 'clock.present');
    }
  });

  it('keeps Reconstruct in ACT1 after the Deduction_Board is closed (R9.8)', () => {
    const state = closeBoard(reachAllSolved());
    expect(getPhase(state)).toBe('ACT1');
    expect(state.run.rewindHappened).toBe(false);
    expectHud(state, 'reconstruct', 'clock.present');
  });

  it('keeps Reconstruct when the board is reopened', () => {
    const state = openBoard(closeBoard(reachAllSolved()));
    expectHud(state, 'reconstruct', 'clock.present');
  });
});

// --- Flashback and Decision -----------------------------------------------------

describe('R4.5, R4.6, R4.8: the Flashback and Decision Stages in ACT3', () => {
  it.each([
    { beat: 1 as const, clock: 'clock.beat1Date' },
    { beat: 2 as const, clock: 'clock.beat2Date' },
    { beat: 3 as const, clock: 'clock.beat3Date' },
  ])('Beat $beat shows Flashback with $clock', ({ beat, clock }) => {
    expectHud(atBeat(beat), 'flashback', clock);
  });

  it('keeps Flashback and the Beat 1 date after the test deposit is confirmed', () => {
    const { state } = applyAll(reachAct3(), [confirmTestDeposit()]);
    expect(getBeat(state)).toBe(1);
    expectHud(state, 'flashback', 'clock.beat1Date');
  });

  it.each([{ presented: false }, { presented: true }])(
    'Beat 4 with Beat4_Presented $presented shows Decision with clock.decision',
    ({ presented }) => {
      const state = reachBeat4(presented);
      expect(getBeat(state)).toBe(4);
      expectHud(state, 'decision', 'clock.decision');
    },
  );

  it.each<ChoiceId>(['CHOICE_A', 'CHOICE_B', 'CHOICE_C'])(
    'the Consequence of %s shows Decision with clock.decision',
    (choice) => {
      const state = reachConsequence(choice);
      expect(getPhase(state)).toBe('ACT3');
      expect(getBeat(state)).toBeNull();
      expect(getFinalChoice(state)).toBe(choice);
      expectHud(state, 'decision', 'clock.decision');
    },
  );
});

// --- The header -----------------------------------------------------------------

describe('R4.1, R4.2: the HUD header in ACT1 and ACT2', () => {
  const header = (cluesFound: number) => ({
    caseTitleKey: 'case.case_01_dem_xe_so.title',
    locationKey: 'hud.location',
    cluesFound,
    cluesTotal: 7,
    clueCounterKey: 'hud.clueCounter',
  });

  it('exposes the title, location and counter keys with 0 of 7 at the start of ACT1', () => {
    expect(getHudHeader(reachAct1())).toEqual(header(0));
  });

  it('counts distinct collected clues: a repeated pick-up adds nothing', () => {
    const one = applyAll(reachAct1(), [openObj01Closeup()]).state;
    expect(getHudHeader(one)).toEqual(header(1));
    const again = applyAll(one, [openObj01Closeup(), openObj01Closeup()]).state;
    expect(getHudHeader(again)).toEqual(header(1));
    const two = applyAll(again, [pickUpLoanNote(), pickUpLoanNote()]).state;
    expect(getHudHeader(two)).toEqual(header(2));
  });

  it('counts 2 of 7 for CLUE_02 and CLUE_07', () => {
    expect(getHudHeader(clue02AndClue07())).toEqual(header(2));
  });

  it('counts 7 of 7 with all clues, in ACT1 and in ACT2', () => {
    const state = reachAllClues();
    expect(getHudHeader(state)).toEqual(header(7));
    expect(getHudHeader(openBoard(state))).toEqual(header(7));
  });

  it('exposes the header in ACT2 with the Conclusions solved, and in ACT1 after the board closes', () => {
    const solved = reachAllSolved();
    expect(getPhase(solved)).toBe('ACT2');
    expect(getHudHeader(solved)).toEqual(header(7));
    expect(getHudHeader(closeBoard(solved))).toEqual(header(7));
  });
});

// --- Unavailable_Result outside the Phases --------------------------------------

describe('R20: null outside the Phases of each Selector', () => {
  const preGame: readonly { phase: Phase; build: () => EngineState }[] = [
    { phase: 'START_MENU', build: () => freshEngineForTest() },
    { phase: 'CASE_SELECT', build: () => applyAll(freshEngineForTest(), [startGame()]).state },
    {
      phase: 'CASE_BRIEFING',
      build: () => applyAll(freshEngineForTest(), [startGame(), selectCase('case_01_dem_xe_so')]).state,
    },
  ];

  it.each(preGame)('$phase: header, Stage and clock label are all null', ({ phase, build }) => {
    const state = build();
    expect(getPhase(state)).toBe(phase);
    expect(getHudHeader(state)).toBeNull();
    expect(getStage(state)).toBeNull();
    expect(getClockLabel(state)).toBeNull();
  });

  const act3: readonly { name: string; build: () => EngineState }[] = [
    { name: 'Beat 1', build: () => atBeat(1) },
    { name: 'Beat 2', build: () => atBeat(2) },
    { name: 'Beat 3', build: () => atBeat(3) },
    { name: 'Beat 4', build: () => reachBeat4(true) },
    { name: 'the Consequence', build: () => reachConsequence('CHOICE_B') },
  ];

  it.each(act3)('ACT3 at $name: the header is null, the Stage and clock label are not', ({ build }) => {
    const state = build();
    expect(getPhase(state)).toBe('ACT3');
    expect(getHudHeader(state)).toBeNull();
    expect(getStage(state)).not.toBeNull();
    expect(getClockLabel(state)).not.toBeNull();
  });

  it.each<ChoiceId>(['CHOICE_A', 'CHOICE_B', 'CHOICE_C'])(
    'ACT4 after %s: header, Stage and clock label are all null',
    (choice) => {
      const state = reachAct4({ choice });
      expect(getPhase(state)).toBe('ACT4');
      expect(getHudHeader(state)).toBeNull();
      expect(getStage(state)).toBeNull();
      expect(getClockLabel(state)).toBeNull();
    },
  );
});
