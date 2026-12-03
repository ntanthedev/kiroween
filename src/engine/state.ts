// Engine state (design "Data Models", "Fresh_Run and Restart reset", R1.6, R2.1,
// R2.8, R3.1, R16.1, R16.5).
//
// The Engine holds no Locale_Text (R2.8): every player-facing string is reached
// through a Text_Key, and `src/cases` / `src/locales` own the wording.
import type {
  Beat,
  ChoiceId,
  ClueId,
  DedId,
  Language,
  ObjId,
  OfficerFinding,
  Outcome,
  ScareId,
  SkillTag,
} from './ids';
import type { Phase } from './phase';

// ---------------------------------------------------------------------------
// Case_Data and validation (design "Case_Data schema and cross-reference").
// The Zod schema and the cross-reference checks live in `src/cases`; the
// Engine only needs the shape of the accepted value and of a rejection.
// ---------------------------------------------------------------------------

/**
 * Readonly all the way down: the Engine keeps a deep-frozen copy of the accepted
 * Case_Data for the Session (see `freshEngine`), so the type says it cannot be
 * changed. Mutable values, such as a Zod result or an object literal, are still
 * assignable to it.
 */
export type CaseData = {
  readonly caseId: string; // must equal CASE_CATALOG[0].caseId (R1.14)
  readonly devTitle?: string; // §11 literal label, never player-facing (R1.1)
  readonly phonePin: string; // exactly 4 digits (R1.4)
  readonly clues: readonly {
    readonly id: ClueId;
    readonly sourceObject: ObjId;
    readonly skillTag: SkillTag;
  }[];
  readonly deductions: readonly {
    readonly id: DedId;
    readonly requiredClues: readonly ClueId[];
  }[];
  readonly flashbackChoices: readonly {
    readonly id: ChoiceId;
    readonly outcome: Outcome;
    readonly scoreDelta: number;
  }[];
  readonly newsLinks: readonly string[]; // the two §10.3 URLs, absolute https, shared VI/EN (R1.9)
};

export type ValidationIssue = { path: (string | number)[]; message: string };

export type ValidationResult =
  | { ok: true; data: CaseData }
  | { ok: false; issues: ValidationIssue[] };

// ---------------------------------------------------------------------------
// Preferences, Hint, RunState, EngineState
// ---------------------------------------------------------------------------

/** Session-scoped, held outside Run_State so a Restart keeps them (R16.1, R16.3). */
export type Preferences = {
  language: Language;
  reduceEffects: boolean;
  case01Finished: boolean;
};

export type Hint =
  | { tier: 'AREA'; object: ObjId }
  | { tier: 'PASSCODE'; object: 'OBJ_01' }
  | { tier: 'CONCLUSION_QUESTION'; ded: DedId }
  | { tier: 'PAIR_HIGHLIGHT'; ded: DedId; cards: [ClueId, ClueId] }
  | { tier: 'FULL_HIGHLIGHT'; ded: DedId; cards: ClueId[] }
  | { tier: 'RECONSTRUCT_POINTER' };

/**
 * A set of IDs kept as a readonly array in ascending code-unit order, with no
 * duplicates. Two sets with the same members are then `toEqual` and also
 * iterate in the same order, whatever order the members were added in, so every
 * Selector built from one is a pure function of its contents (P6, P11, P28).
 * Build updates with `addToIdSet`; do not push or sort in place.
 */
export type IdSet<T extends string> = readonly T[];

export type RunState = {
  runId: number; // Run_Identity, unique within the Session
  nextSeq: number; // next EngineEvent seq within this Run (starts at 0)
  phase: Phase;

  // investigation
  collectedClues: IdSet<ClueId>;
  obj01EverOpened: boolean; // first open collects CLUE_01 + PIN_Known; gates SCARE_01
  pinKnown: boolean;
  phoneUnlocked: boolean;
  wrongPasscodeVisible: boolean; // set on wrong PIN; cleared on OPEN_PHONE, unlock, Restart
  obj05OpenedWhileLocked: boolean; // Phone-locked Stage (R4.8, OQ-15)
  leafletRead: boolean;
  tab2: { sixFinger: boolean; certText: boolean };
  trap: 'UNOPENED' | 'FLOODING' | 'WARNING' | 'CALM' | 'ENDED';
  mistakenTransfer: boolean;
  officerFindings: IdSet<OfficerFinding>;

  // deduction
  solvedConclusions: IdSet<DedId>;
  wrongCombinations: number;
  rewindHappened: boolean;

  // hints
  hintRequestCount: number;
  currentHint: Hint | null;

  // flashback
  beat: Beat | null;
  beat1Confirmed: boolean;
  beat4Presented: boolean;
  finalChoice: ChoiceId | null;

  // flow / misc
  emittedScares: IdSet<ScareId>; // each scare once (R13.5); reset on Restart
  comingSoonNoticeVisible: boolean;
  restartConfirmationVisible: boolean;
};

export type EngineState = {
  prefs: Preferences; // session-scoped, outside Run_State (R16.1)
  nextRunOrdinal: number; // session-scoped Run_Identity source (starts at 1)
  caseData: CaseData; // validated, immutable for the Session
  run: RunState; // the current Run
};

// ---------------------------------------------------------------------------
// ID sets
// ---------------------------------------------------------------------------

const compareIds = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

const emptyIdSet = <T extends string>(): IdSet<T> => Object.freeze([]);

/**
 * Returns `set` with `id` added, keeping the ascending order. When `id` is
 * already a member it returns `set` itself, so a handler can tell "nothing
 * changed" by reference (R5.2, R5.8).
 */
export function addToIdSet<T extends string>(set: IdSet<T>, id: T): IdSet<T> {
  if (set.includes(id)) return set;
  return Object.freeze([...set, id].sort(compareIds));
}

// ---------------------------------------------------------------------------
// Fresh_Run and the initial Engine state
// ---------------------------------------------------------------------------

/**
 * Every run fact at its initial value, in `phase` with Run_Identity `runId`.
 * It covers the whole R15.2 reset list. Preferences and `nextRunOrdinal` are
 * not part of Run_State, so they are not touched here (R15.3, R16.3).
 */
export function freshRun(phase: Phase, runId: number): RunState {
  return {
    runId,
    nextSeq: 0,
    phase,
    collectedClues: emptyIdSet(),
    obj01EverOpened: false,
    pinKnown: false,
    phoneUnlocked: false,
    wrongPasscodeVisible: false,
    obj05OpenedWhileLocked: false,
    leafletRead: false,
    tab2: { sixFinger: false, certText: false },
    trap: 'UNOPENED',
    mistakenTransfer: false,
    officerFindings: emptyIdSet(),
    solvedConclusions: emptyIdSet(),
    wrongCombinations: 0,
    rewindHappened: false,
    hintRequestCount: 0,
    currentHint: null,
    // ACT3 is never a Restart_Target, so in practice this is `null`.
    beat: phase === 'ACT3' ? 1 : null,
    beat1Confirmed: false,
    beat4Presented: false,
    finalChoice: null,
    emittedScares: emptyIdSet(),
    comingSoonNoticeVisible: false,
    restartConfirmationVisible: false,
  };
}

/**
 * A frozen copy of `data` built field by field from the known Case_Data shape.
 * Only strings, numbers and arrays of them are read, so for any value of type
 * `CaseData` this cannot throw and cannot loop: there is no generic clone that
 * could meet a function, a symbol or a cycle. Fields outside the shape are not
 * copied (the Case_Schema is strict, so accepted data has none).
 */
function frozenCaseData(data: CaseData): CaseData {
  const copy: CaseData = {
    caseId: data.caseId,
    ...(data.devTitle === undefined ? {} : { devTitle: data.devTitle }),
    phonePin: data.phonePin,
    clues: Object.freeze(
      data.clues.map((c) =>
        Object.freeze({ id: c.id, sourceObject: c.sourceObject, skillTag: c.skillTag }),
      ),
    ),
    deductions: Object.freeze(
      data.deductions.map((d) =>
        Object.freeze({ id: d.id, requiredClues: Object.freeze([...d.requiredClues]) }),
      ),
    ),
    flashbackChoices: Object.freeze(
      data.flashbackChoices.map((f) =>
        Object.freeze({ id: f.id, outcome: f.outcome, scoreDelta: f.scoreDelta }),
      ),
    ),
    newsLinks: Object.freeze([...data.newsLinks]),
  };
  return Object.freeze(copy);
}

/**
 * The Engine state at game load for already-accepted Case_Data: a Fresh_Run in
 * START_MENU with Run_Identity 0, `nextRunOrdinal` 1 and the default
 * Preferences (R3.1, R16.5). It does not validate; use `createEngine` for that.
 *
 * The Engine keeps its own frozen copy of `caseData`, so the Case_Data is
 * immutable for the Session and the caller's object is neither shared nor frozen.
 */
export function freshEngine(caseData: CaseData): EngineState {
  return {
    prefs: { language: 'VI', reduceEffects: false, case01Finished: false },
    nextRunOrdinal: 1,
    caseData: frozenCaseData(caseData),
    run: freshRun('START_MENU', 0),
  };
}

// ---------------------------------------------------------------------------
// createEngine
// ---------------------------------------------------------------------------

/** What `createEngine` returns for a rejected Validation_Result (R1.6). */
export type EngineLoadError = { kind: 'INVALID_CASE_DATA'; issues: ValidationIssue[] };

export type CreateEngineResult =
  | { ok: true; state: EngineState }
  | { ok: false; error: EngineLoadError };

/**
 * The Engine entry point. An accepted Validation_Result gives the initial
 * Engine state (R3.1). A rejection gives a typed error that carries the
 * rejection's issues, and no Run is created (R1.6). For any argument of type
 * `ValidationResult` it does not throw: the accepted data is copied field by
 * field (`frozenCaseData`), with no generic clone or recursive freeze.
 *
 * The error holds its own copy of the issues, so a caller that later changes or
 * reuses the Validation_Result cannot change an error already returned.
 */
export function createEngine(validation: ValidationResult): CreateEngineResult {
  if (!validation.ok) {
    const issues = validation.issues.map((issue) => ({
      path: [...issue.path],
      message: issue.message,
    }));
    return { ok: false, error: { kind: 'INVALID_CASE_DATA', issues } };
  }
  return { ok: true, state: freshEngine(validation.data) };
}
