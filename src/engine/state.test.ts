import { describe, expect, it } from 'vitest';
import { PHASES } from './phase';
import {
  addToIdSet,
  createEngine,
  freshEngine,
  freshRun,
  type CaseData,
  type EngineState,
  type RunState,
  type ValidationIssue,
  type ValidationResult,
} from './state';

// The structural Case #01 data (design "The Case #01 Case_Data value"). It is
// written out here, not imported from `src/cases`: this file checks the Engine
// alone, and the Case_Schema runs outside it (R1.16).
const caseData: CaseData = {
  caseId: 'case_01_dem_xe_so',
  devTitle: 'Case #01: The Torn Passbook',
  phonePin: '2009',
  clues: [
    { id: 'CLUE_01', sourceObject: 'OBJ_01', skillTag: 'analyze' },
    { id: 'CLUE_02', sourceObject: 'OBJ_02', skillTag: 'analyze' },
    { id: 'CLUE_03', sourceObject: 'OBJ_03', skillTag: 'evaluate' },
    { id: 'CLUE_04', sourceObject: 'OBJ_04', skillTag: 'source_check' },
    { id: 'CLUE_05', sourceObject: 'OBJ_04', skillTag: 'analyze' },
    { id: 'CLUE_06', sourceObject: 'OBJ_05', skillTag: 'source_check' },
    { id: 'CLUE_07', sourceObject: 'OBJ_05', skillTag: 'evaluate' },
  ],
  deductions: [
    { id: 'DED_01', requiredClues: ['CLUE_01', 'CLUE_05', 'CLUE_06'] },
    { id: 'DED_02', requiredClues: ['CLUE_03', 'CLUE_04'] },
    { id: 'DED_03', requiredClues: ['CLUE_02', 'CLUE_07'] },
  ],
  flashbackChoices: [
    { id: 'CHOICE_A', outcome: 'bad', scoreDelta: -30 },
    { id: 'CHOICE_B', outcome: 'neutral', scoreDelta: 10 },
    { id: 'CHOICE_C', outcome: 'best', scoreDelta: 50 },
  ],
  newsLinks: ['https://example.gov.vn/one', 'https://example.vn/two'],
};

const accepted: ValidationResult = { ok: true, data: caseData };

type DeepMutable<T> = T extends readonly (infer U)[]
  ? DeepMutable<U>[]
  : T extends object
    ? { -readonly [K in keyof T]: DeepMutable<T[K]> }
    : T;

/** A separate, editable copy of the Case #01 data. */
const editableCopy = (): DeepMutable<CaseData> =>
  JSON.parse(JSON.stringify(caseData)) as DeepMutable<CaseData>;

/** `createEngine` on accepted data, failing the test if it rejects. */
function loaded(validation: ValidationResult = accepted): EngineState {
  const result = createEngine(validation);
  if (!result.ok) throw new Error('expected createEngine to accept the Validation_Result');
  return result.state;
}

/** Every run fact at its Fresh_Run value, written out from the design. */
const freshFacts = {
  nextSeq: 0,
  collectedClues: [],
  obj01EverOpened: false,
  pinKnown: false,
  phoneUnlocked: false,
  wrongPasscodeVisible: false,
  obj05OpenedWhileLocked: false,
  leafletRead: false,
  tab2: { sixFinger: false, certText: false },
  trap: 'UNOPENED',
  mistakenTransfer: false,
  officerFindings: [],
  solvedConclusions: [],
  wrongCombinations: 0,
  rewindHappened: false,
  hintRequestCount: 0,
  currentHint: null,
  beat: null,
  beat1Confirmed: false,
  beat4Presented: false,
  finalChoice: null,
  emittedScares: [],
  comingSoonNoticeVisible: false,
  restartConfirmationVisible: false,
} as const;

describe('createEngine with an accepted Validation_Result (R3.1, R16.5)', () => {
  it('starts a Fresh_Run in START_MENU with Run_Identity 0', () => {
    const state = loaded();
    expect(state.run.phase).toBe('START_MENU');
    expect(state.run.runId).toBe(0);
    expect(state.run.nextSeq).toBe(0);
    expect(state.run).toEqual({ runId: 0, phase: 'START_MENU', ...freshFacts });
  });

  it('starts the Run_Identity counter at 1, so the first Restart gets 1', () => {
    expect(loaded().nextRunOrdinal).toBe(1);
  });

  it('starts with the default Preferences and Case_01_Finished unset', () => {
    const { prefs } = loaded();
    expect(prefs).toEqual({ language: 'EN', reduceEffects: false, case01Finished: false });
    expect(prefs.case01Finished).toBe(false);
  });

  it('holds the accepted Case_Data and nothing else from the Validation_Result', () => {
    const state = loaded();
    expect(state.caseData).toEqual(caseData);
    expect(Object.keys(state).sort()).toEqual(['caseData', 'nextRunOrdinal', 'prefs', 'run']);
  });

  it('is the same state as freshEngine on that data', () => {
    expect(loaded()).toEqual(freshEngine(caseData));
  });

  it('gives equal states from two loads of the same Validation_Result (R2.4)', () => {
    expect(loaded()).toEqual(loaded());
  });

  it('shares no mutable object between two loads', () => {
    const a = loaded();
    const b = loaded();
    expect(a.prefs).not.toBe(b.prefs);
    expect(a.run).not.toBe(b.run);
    expect(a.run.tab2).not.toBe(b.run.tab2);
    expect(a.caseData).not.toBe(b.caseData);
  });

  it('keeps a frozen copy of the Case_Data and leaves the caller object alone', () => {
    const input = editableCopy();
    const { caseData: held } = loaded({ ok: true, data: input });
    expect(held).toEqual(input);
    expect(held).not.toBe(input);
    expect(Object.isFrozen(input)).toBe(false);
    expect(Object.isFrozen(input.clues)).toBe(false);
    for (const frozen of [
      held,
      held.clues,
      held.deductions,
      held.flashbackChoices,
      held.newsLinks,
      ...held.clues,
      ...held.deductions,
      ...held.flashbackChoices,
      ...held.deductions.map((d) => d.requiredClues),
    ]) {
      expect(Object.isFrozen(frozen)).toBe(true);
    }
  });

  it('is not changed by later edits to the object it was loaded from', () => {
    const input = editableCopy();
    const { caseData: held } = loaded({ ok: true, data: input });
    input.newsLinks.push('https://example.vn/three');
    input.deductions[0]!.requiredClues.push('CLUE_07');
    input.phonePin = '0000';
    expect(held).toEqual(caseData);
  });

  it('throws a TypeError when code tries to change the held Case_Data', () => {
    const { caseData: held } = loaded();
    expect(() => (held.newsLinks as string[]).push('https://example.vn/three')).toThrow(TypeError);
    expect(() => {
      (held as { phonePin: string }).phonePin = '0000';
    }).toThrow(TypeError);
  });

  it('keeps devTitle absent when the data has none', () => {
    const { devTitle: _devTitle, ...withoutTitle } = caseData;
    void _devTitle;
    const held = loaded({ ok: true, data: withoutTitle }).caseData;
    expect('devTitle' in held).toBe(false);
    expect(held).toEqual(withoutTitle);
  });

  it('does not check the data itself: checking runs outside the Engine (R1.16)', () => {
    // A phonePin that the Case_Schema would reject. The Engine takes the
    // Validation_Result as given and carries the data through.
    const unchecked: CaseData = { ...caseData, phonePin: '20O9' };
    expect(loaded({ ok: true, data: unchecked }).caseData.phonePin).toBe('20O9');
  });
});

describe('createEngine with a rejected Validation_Result (R1.6)', () => {
  const issues: ValidationIssue[] = [
    { path: ['phonePin'], message: 'phonePin must be exactly four digits' },
    { path: ['newsLinks', 1], message: 'newsLinks.1 must be an absolute https URL' },
    { path: ['key', 'clue.CLUE_01.title', 'EN'], message: 'missing entry' },
  ];

  it('returns a typed error carrying the same issues', () => {
    const result = createEngine({ ok: false, issues });
    expect(result).toEqual({ ok: false, error: { kind: 'INVALID_CASE_DATA', issues } });
  });

  it('creates no Run and no state', () => {
    const result = createEngine({ ok: false, issues });
    expect(result.ok).toBe(false);
    expect('state' in result).toBe(false);
    expect('run' in result).toBe(false);
    if (!result.ok) {
      expect('run' in result.error).toBe(false);
      expect(Object.keys(result.error).sort()).toEqual(['issues', 'kind']);
    }
  });

  it('returns a copy of the issues, so the caller cannot change the error afterwards', () => {
    const own: ValidationIssue[] = issues.map((i) => ({ path: [...i.path], message: i.message }));
    const result = createEngine({ ok: false, issues: own });
    if (result.ok) throw new Error('expected a rejection');
    expect(result.error.issues).not.toBe(own);
    own[0]!.message = 'changed';
    own[1]!.path.push('extra');
    own.push({ path: [], message: 'added' });
    expect(result.error.issues).toEqual(issues);
  });

  it('rejects an empty issue list too, and does not throw', () => {
    expect(createEngine({ ok: false, issues: [] })).toEqual({
      ok: false,
      error: { kind: 'INVALID_CASE_DATA', issues: [] },
    });
  });
});

describe('freshRun (design "Fresh_Run and Restart reset", R15.2)', () => {
  it('sets every run fact to its initial value', () => {
    expect(freshRun('CASE_BRIEFING', 4)).toEqual({
      runId: 4,
      phase: 'CASE_BRIEFING',
      ...freshFacts,
    });
  });

  it('carries exactly the Run_State fields of the design', () => {
    expect(Object.keys(freshRun('ACT1', 0)).sort()).toEqual(
      [
        'runId',
        'nextSeq',
        'phase',
        'collectedClues',
        'obj01EverOpened',
        'pinKnown',
        'phoneUnlocked',
        'wrongPasscodeVisible',
        'obj05OpenedWhileLocked',
        'leafletRead',
        'tab2',
        'trap',
        'mistakenTransfer',
        'officerFindings',
        'solvedConclusions',
        'wrongCombinations',
        'rewindHappened',
        'hintRequestCount',
        'currentHint',
        'beat',
        'beat1Confirmed',
        'beat4Presented',
        'finalChoice',
        'emittedScares',
        'comingSoonNoticeVisible',
        'restartConfirmationVisible',
      ].sort(),
    );
  });

  it('takes the Phase and the Run_Identity it is given', () => {
    for (const phase of PHASES) {
      const run = freshRun(phase, 7);
      expect(run.phase).toBe(phase);
      expect(run.runId).toBe(7);
    }
  });

  it('exposes Beat 1 only in ACT3 and no Beat in any other Phase', () => {
    for (const phase of PHASES) {
      expect(freshRun(phase, 0).beat).toBe(phase === 'ACT3' ? 1 : null);
    }
  });

  it('starts its event numbering at seq 0', () => {
    for (const phase of PHASES) expect(freshRun(phase, 3).nextSeq).toBe(0);
  });

  it('builds a new, independent object each time', () => {
    const a = freshRun('ACT1', 1);
    const b = freshRun('ACT1', 1);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.tab2).not.toBe(b.tab2);
  });

  it('gives every ID set as a frozen empty array', () => {
    const run: RunState = freshRun('ACT1', 0);
    for (const set of [
      run.collectedClues,
      run.officerFindings,
      run.solvedConclusions,
      run.emittedScares,
    ]) {
      expect(set).toEqual([]);
      expect(Object.isFrozen(set)).toBe(true);
    }
  });
});

describe('addToIdSet', () => {
  const empty = freshRun('ACT1', 0).collectedClues;

  it('adds an ID and returns a new frozen array, leaving the input as it was', () => {
    const one = addToIdSet(empty, 'CLUE_03');
    expect(one).toEqual(['CLUE_03']);
    expect(Object.isFrozen(one)).toBe(true);
    expect(empty).toEqual([]);
  });

  it('keeps ascending ID order whatever order the IDs arrive in', () => {
    const set = (['CLUE_07', 'CLUE_01', 'CLUE_05', 'CLUE_03'] as const).reduce(
      (acc: typeof empty, id) => addToIdSet(acc, id),
      empty,
    );
    expect(set).toEqual(['CLUE_01', 'CLUE_03', 'CLUE_05', 'CLUE_07']);
  });

  it('gives equal sets for every order of the same three members', () => {
    const members = ['ACCOUNT', 'INSIGNIA', 'NAMEPLATE'] as const;
    const orders = [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ] as const;
    for (const order of orders) {
      const set = order.reduce<readonly (typeof members)[number][]>(
        (acc, i) => addToIdSet(acc, members[i]!),
        [],
      );
      expect(set).toStrictEqual(members);
    }
  });

  it('returns the same array when the ID is already a member', () => {
    const set = addToIdSet(addToIdSet(empty, 'CLUE_01'), 'CLUE_02');
    expect(addToIdSet(set, 'CLUE_01')).toBe(set);
    expect(addToIdSet(set, 'CLUE_02')).toBe(set);
  });

  it('cannot be changed in place', () => {
    const set = addToIdSet(empty, 'CLUE_01');
    expect(() => (set as string[]).push('CLUE_02')).toThrow(TypeError);
    expect(() => (empty as string[]).push('CLUE_02')).toThrow(TypeError);
  });
});
