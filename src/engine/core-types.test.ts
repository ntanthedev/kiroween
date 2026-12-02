import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  acceptCase,
  advanceBeat,
  cancelRestart,
  checkDomain,
  choose,
  closeDeductionBoard,
  closeObj01Closeup,
  closeVerify,
  closeWarning,
  confirmRestart,
  confirmTestDeposit,
  dismissComingSoonNotice,
  examineObj03,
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
  requestRestart,
  restartPlayAgain,
  restartToBoard,
  selectCase,
  setLanguage,
  setReduceEffects,
  startGame,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
} from './actions';
import { CASE_CATALOG, type CaseId, type CaseStatus } from './catalog';
import type { EngineEvent, EventId } from './events';
import {
  CHOICE_IDS,
  CLUE_IDS,
  DED_IDS,
  OBJ_IDS,
  OUTCOMES,
  SCARE_IDS,
  SKILL_IDS,
  SKILL_LEVELS,
  SKILL_TAGS,
  type ChoiceId,
  type ClueId,
  type DedId,
  type ObjId,
  type Outcome,
  type ScareId,
  type SkillId,
  type SkillLevel,
  type SkillTag,
} from './ids';
import { ALLOWED_TRANSITIONS, PHASES, type Phase } from './phase';
import { caseTitleKey, clueSummaryKey, clueTitleKey, type TextKey } from './textkeys';

describe('ID unions', () => {
  it('lists the Case #01 IDs', () => {
    expect(CLUE_IDS).toEqual([
      'CLUE_01',
      'CLUE_02',
      'CLUE_03',
      'CLUE_04',
      'CLUE_05',
      'CLUE_06',
      'CLUE_07',
    ]);
    // OBJ_06 (the board) holds no clue, so it is not an ObjId (R1.3).
    expect(OBJ_IDS).toEqual(['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05']);
    expect(DED_IDS).toEqual(['DED_01', 'DED_02', 'DED_03']);
    expect(CHOICE_IDS).toEqual(['CHOICE_A', 'CHOICE_B', 'CHOICE_C']);
    expect(SCARE_IDS).toEqual(['SCARE_01', 'SCARE_02', 'SCARE_03', 'SCARE_04', 'SCARE_05']);
    expect(OUTCOMES).toEqual(['bad', 'neutral', 'best']);
    expect(SKILL_IDS).toEqual([
      'findSource',
      'analyze',
      'evaluate',
      'actCorrectly',
      'shareResponsibly',
    ]);
    expect(SKILL_LEVELS).toEqual(['good', 'pass', 'needsAttention']);
  });

  it('allows exactly source_check, analyze and evaluate as SkillTag (R1.4)', () => {
    expect([...SKILL_TAGS].sort()).toEqual(['analyze', 'evaluate', 'source_check']);
    expectTypeOf<SkillTag>().toEqualTypeOf<'source_check' | 'analyze' | 'evaluate'>();
  });

  it('derives each union from its list', () => {
    expectTypeOf<ClueId>().toEqualTypeOf<(typeof CLUE_IDS)[number]>();
    expectTypeOf<ObjId>().toEqualTypeOf<(typeof OBJ_IDS)[number]>();
    expectTypeOf<DedId>().toEqualTypeOf<(typeof DED_IDS)[number]>();
    expectTypeOf<ChoiceId>().toEqualTypeOf<(typeof CHOICE_IDS)[number]>();
    expectTypeOf<ScareId>().toEqualTypeOf<(typeof SCARE_IDS)[number]>();
    expectTypeOf<Outcome>().toEqualTypeOf<(typeof OUTCOMES)[number]>();
    expectTypeOf<SkillId>().toEqualTypeOf<(typeof SKILL_IDS)[number]>();
    expectTypeOf<SkillLevel>().toEqualTypeOf<(typeof SKILL_LEVELS)[number]>();
  });
});

describe('Case_Catalog (R3.14)', () => {
  it('has the three cases in catalog order with their title Text_Keys', () => {
    expect(CASE_CATALOG).toEqual([
      { caseId: 'case_01_dem_xe_so', titleKey: 'case.case_01_dem_xe_so.title' },
      { caseId: 'case_02', titleKey: 'case.case_02.title' },
      { caseId: 'case_03', titleKey: 'case.case_03.title' },
    ]);
  });

  it('uses the title key the builder produces for every entry', () => {
    for (const entry of CASE_CATALOG) {
      expect(entry.titleKey).toBe(caseTitleKey(entry.caseId));
    }
  });

  it('types CaseId as the three catalog ids and CaseStatus as the three statuses', () => {
    expectTypeOf<CaseId>().toEqualTypeOf<'case_01_dem_xe_so' | 'case_02' | 'case_03'>();
    expectTypeOf<CaseStatus>().toEqualTypeOf<'UNLOCKED' | 'LOCKED' | 'COMING_SOON'>();
  });
});

describe('Phase and ALLOWED_TRANSITIONS (R3.10)', () => {
  it('lists the seven Phases', () => {
    expect(PHASES).toEqual([
      'START_MENU',
      'CASE_SELECT',
      'CASE_BRIEFING',
      'ACT1',
      'ACT2',
      'ACT3',
      'ACT4',
    ]);
  });

  it('holds exactly the 12 edges of the design state diagram', () => {
    const expected: [Phase, Phase][] = [
      ['START_MENU', 'CASE_SELECT'],
      ['CASE_SELECT', 'CASE_BRIEFING'],
      ['CASE_BRIEFING', 'ACT1'],
      ['ACT1', 'ACT2'],
      ['ACT2', 'ACT1'],
      ['ACT2', 'ACT3'],
      ['ACT3', 'ACT4'],
      ['ACT4', 'CASE_BRIEFING'],
      ['ACT4', 'CASE_SELECT'],
      ['ACT1', 'CASE_BRIEFING'],
      ['ACT2', 'CASE_BRIEFING'],
      ['ACT3', 'CASE_BRIEFING'],
    ];
    const edges = ALLOWED_TRANSITIONS.map((t) => `${t.from}->${t.to}`);

    expect(ALLOWED_TRANSITIONS).toHaveLength(12);
    expect(new Set(edges).size).toBe(12);
    expect([...edges].sort()).toEqual(expected.map(([from, to]) => `${from}->${to}`).sort());
  });

  it('has no edge from a Phase to itself', () => {
    for (const t of ALLOWED_TRANSITIONS) expect(t.from).not.toBe(t.to);
  });
});

describe('Text_Key builders (R19.2)', () => {
  it('builds clue and case keys', () => {
    expect(clueTitleKey('CLUE_01')).toBe('clue.CLUE_01.title');
    expect(clueSummaryKey('CLUE_01')).toBe('clue.CLUE_01.summary');
    expect(clueTitleKey('CLUE_07')).toBe('clue.CLUE_07.title');
    expect(clueSummaryKey('CLUE_07')).toBe('clue.CLUE_07.summary');
    expect(caseTitleKey('case_01_dem_xe_so')).toBe('case.case_01_dem_xe_so.title');
    expect(caseTitleKey('case_02')).toBe('case.case_02.title');
    expect(caseTitleKey('case_03')).toBe('case.case_03.title');
  });

  it('returns distinct language-neutral keys for every ID', () => {
    const keys: TextKey[] = [
      ...CLUE_IDS.flatMap((id) => [clueTitleKey(id), clueSummaryKey(id)]),
      ...CASE_CATALOG.map((entry) => caseTitleKey(entry.caseId)),
    ];

    expect(keys).toHaveLength(7 * 2 + 3);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) {
      const segments = key.split('.');
      expect(segments.length).toBeGreaterThanOrEqual(3);
      expect(segments.every((s) => s.length > 0)).toBe(true);
      expect(segments.some((s) => s.toLowerCase() === 'vi' || s.toLowerCase() === 'en')).toBe(
        false,
      );
    }
  });
});

describe('EngineEvent and EventId (R13.5, R15.10)', () => {
  it('carries the Run_Identity and a per-Run seq on every event', () => {
    const id: EventId = { runId: 2, seq: 0 };
    const scare: EngineEvent = { kind: 'SCARE', scare: 'SCARE_01', id };
    const collected: EngineEvent = {
      kind: 'CLUE_COLLECTED',
      clueId: 'CLUE_01',
      id: { runId: 2, seq: 1 },
    };

    expect(scare.id).toEqual({ runId: 2, seq: 0 });
    expect(collected.id).toEqual({ runId: 2, seq: 1 });
    expectTypeOf<EngineEvent['kind']>().toEqualTypeOf<'SCARE' | 'CLUE_COLLECTED'>();
    expectTypeOf<EngineEvent['id']>().toEqualTypeOf<EventId>();
  });
});

describe('Action constructors', () => {
  // One entry per member of the Action union. A missing or extra key is a
  // type error, so the constructors cover the whole design "Actions" alphabet.
  const built: { [K in Action['type']]: Extract<Action, { type: K }> } = {
    START_GAME: startGame(),
    SELECT_CASE: selectCase('case_01_dem_xe_so'),
    ACCEPT_CASE: acceptCase(),
    DISMISS_COMING_SOON_NOTICE: dismissComingSoonNotice(),
    OPEN_DEDUCTION_BOARD: openDeductionBoard(),
    CLOSE_DEDUCTION_BOARD: closeDeductionBoard(),
    OPEN_OBJ01_CLOSEUP: openObj01Closeup(),
    CLOSE_OBJ01_CLOSEUP: closeObj01Closeup(),
    PICK_UP_LOAN_NOTE: pickUpLoanNote(),
    READ_LEAFLET: readLeaflet(),
    EXAMINE_OBJ03: examineObj03(),
    CHECK_DOMAIN: checkDomain(),
    MARK_TAB2_ANOMALY: markTab2Anomaly('SIX_FINGER'),
    USE_XRAY_THREAD1: xrayThread1(),
    OPEN_PHONE: openPhone(),
    SUBMIT_PIN: submitPin('2009'),
    OPEN_THREAD: openThread(2),
    PRESS_TRANSFER: pressTransfer(),
    CLOSE_WARNING: closeWarning(),
    CLOSE_VERIFY: closeVerify(),
    MARK_OFFICER_FINDING: markOfficerFinding('NAMEPLATE'),
    SUBMIT_COMBINATION: submitCombination(['CLUE_03', 'CLUE_04']),
    PRESS_RECONSTRUCT: pressReconstruct(),
    CONFIRM_TEST_DEPOSIT: confirmTestDeposit(),
    ADVANCE_BEAT: advanceBeat(),
    REPORT_BEAT4_PRESENTED: reportBeat4Presented(),
    CHOOSE: choose('DECLINE'),
    PROCEED_FROM_CONSEQUENCE: proceedFromConsequence(),
    REQUEST_HINT: requestHint(),
    RESTART_PLAY_AGAIN: restartPlayAgain(),
    RESTART_TO_BOARD: restartToBoard(),
    REQUEST_RESTART: requestRestart(),
    CONFIRM_RESTART: confirmRestart(),
    CANCEL_RESTART: cancelRestart(),
    SET_LANGUAGE: setLanguage('EN'),
    SET_REDUCE_EFFECTS: setReduceEffects(true),
  };

  it('covers all 36 Actions of the design, each built with its own type', () => {
    const entries = Object.entries(built);

    expect(entries).toHaveLength(36);
    for (const [type, action] of entries) expect(action.type).toBe(type);
  });

  it('builds the payload each Action carries', () => {
    expect(built.SELECT_CASE).toEqual({ type: 'SELECT_CASE', caseId: 'case_01_dem_xe_so' });
    expect(built.MARK_TAB2_ANOMALY).toEqual({ type: 'MARK_TAB2_ANOMALY', anomaly: 'SIX_FINGER' });
    expect(built.SUBMIT_PIN).toEqual({ type: 'SUBMIT_PIN', pin: '2009' });
    expect(built.OPEN_THREAD).toEqual({ type: 'OPEN_THREAD', thread: 2 });
    expect(built.MARK_OFFICER_FINDING).toEqual({
      type: 'MARK_OFFICER_FINDING',
      finding: 'NAMEPLATE',
    });
    expect(built.SUBMIT_COMBINATION).toEqual({
      type: 'SUBMIT_COMBINATION',
      clues: ['CLUE_03', 'CLUE_04'],
    });
    expect(built.CHOOSE).toEqual({ type: 'CHOOSE', phoneAction: 'DECLINE' });
    expect(built.SET_LANGUAGE).toEqual({ type: 'SET_LANGUAGE', language: 'EN' });
    expect(built.SET_REDUCE_EFFECTS).toEqual({ type: 'SET_REDUCE_EFFECTS', on: true });
  });

  it('builds plain data that survives a JSON round trip', () => {
    for (const action of Object.values(built)) {
      expect(JSON.parse(JSON.stringify(action))).toEqual(action);
    }
  });

  it('keeps every entry of a combination as given, including duplicates and unknown IDs', () => {
    const clues = ['CLUE_04', 'CLUE_03', 'CLUE_04', 'CLUE_99'];
    const action = submitCombination(clues);

    expect(action.clues).toEqual(['CLUE_04', 'CLUE_03', 'CLUE_04', 'CLUE_99']);

    clues.push('CLUE_01');
    expect(action.clues).toHaveLength(4);
  });
});
