# Design Document — `case-02-the-other-end`

## Overview

`case-02-the-other-end` provides the pure, framework-independent state engine, structural schema, bilingual forensic dictionaries, and dual-store composition bridge for **"Case #02: The Other End"** (*Hồ sơ #02 — Đầu dây bên kia*):

- **`src/engine/case02/`** — Single source of Case #02 per-run state (`Case02ActiveState`), session preferences (`Case02Preferences`), 6 psychological cyber-intrusion scare events (`C2_SCARE_01`–`C2_SCARE_06`), 4-tier progressive Assistant Hints, and the 4-Pillar Epistemic Review (`Case02PillarReview`). Zero React, Three.js, DOM, timer, clock, or `Math.random` imports (`R2.5`, `R2.7`), and zero `.run` property names anywhere (`R2.9`).
- **`src/cases/{case02Schema,validateCase02,case-02}.ts`** — Structural `Case02Data` (zero prose), Zod 4 schema, timestamp/wire-sum cross-reference validator, and `EN`/`VI` locale key & placeholder auditor (`R1.1`–`R1.9`).
- **`src/locales/case02.{en,vi}.ts` & `src/locales/ui.ts`** — Complete NFC-normalized English and Vietnamese forensic copy with `"Simulated dossier material"` / `"Tư liệu mô phỏng"` badges and non-stereotyping framing (`R18.1`–`R18.5`).
- **`src/app/{case02Bridge,compose}.ts`** — Validates both cases before mounting, synchronizes `language` and `reduceEffects` bidirectionally without recursion, and projects `Case02Store` into an `EngineStore` bridge for shared `InteractionChannel`, `PauseMenu`, and `RestartConfirmation` components (`R15.1`–`R15.3`).

### Key Architectural Decisions Summary

| ID | Architectural Choice | Closes | Rationale |
|---|---|---|---|
| `DD-1` | Fresh session defaults `language: 'EN'`, `reduceEffects: false`, `case02Finished: false` | `R3.1`, `R15.2` | Matches `src/engine/state.ts` at `701ab88`; live `VI`/`EN` toggle syncs across both stores in 1 synchronous hop. |
| `DD-2` | Per-run slice named `active` (never `run`); zero `.run` properties on any exported type or view | `R2.1`, `R2.9`, `P22` | `src/ui/selectors-only.test.ts` AST-scans `src/ui/**` and `src/world/**` and forbids any `.run` or `['run']` access. |
| `DD-3` | Evening timeline anchored at `19:12` pop-up -> `19:14` (`26m 18s`) call -> `19:22:08` Privacy Curtain -> `19:31` `$24,000` + `19:39` `$24,500` wires (`$48,500`) -> `20:45` investigator aftermath | `R1.1`, `R1.3`, `R5.3`, `R7.6` | Gives `TimelineSyncComparator`, `DocumentForensicsLighttable`, and `C2_SCARE_06` (`20:45 -> 19:12` tape-seek rewind) exact machine-verified anchors. |
| `DD-4` | Granular `Inspection_Marks` (`e1AlertTabOpened`, `e1DomFlags`, `e2SecurityCompared`, `e2GuideChecked`, `notebookChecked`, `callLogChecked`, `e4SessionInspected`, `e5InvoicesMatched`, `articleSourceTraced`, `sameNameChecked`) | `R6.1`–`R6.11`, `R17.1`, `P2`–`P4` | Drives all 5 interactive forensic tools (`BrowserDevToolsInspector`, `TimelineSyncComparator`, `CrossMatchWidget`, `DocumentForensicsLighttable`, `SourceDiffTracer`) and restores exact UI checkmarks on overlay reopen. |
| `DD-5` | Pure reducer-emitted `C2_SCARE_01`–`C2_SCARE_06` tracked in `active.playedScares` | `R3.4`, `R7.1`–`R7.7`, `P6` | Deterministic psychological cyber-intrusion dread (phantom cursor, Privacy Curtain blackout, dead-air echo, transformer arc, yarn snap, tape-seek rewind) with zero random timers and identical event streams under `reduceEffects`. |
| `DD-6` | Raw-ID validation in `SUBMIT_HYPOTHESIS` before deduplication or `H3 + SUPPORTED` handling | `R2.3`, `R8.2`–`R8.5`, `P7` | Preserves `Object.is(next, state)` on unknown IDs while surfacing `'WRONG_EVIDENCE'` on duplicate/uncollected valid IDs. |
| `DD-7` | Explicit `REPORT_CASE02_DECISION_PRESENTED` (`decisionPresented`) gate in `ACT3` `'DECISION'` | `R11.4`–`R11.6`, `P13` | Mirrors `case-engine`'s `REPORT_BEAT4_PRESENTED` contract for `.kiro/specs/case-02-rewind-and-notebook/`'s `Case02ChoiceGate`, preventing carryover clicks. |
| `DD-8` | Dedicated 4-Pillar Epistemic Review (`Case02PillarReview`) over `Case02EpistemicFacts` | `R4.9`, `R12.1`, `R12.2`, `P16` | Evaluates *Origin Verification*, *Sequence Reconstruction*, *Source Independence*, and *Epistemic Restraint* (`NEEDS_ATTENTION | VERIFIED | EXEMPLARY`) with zero `scoreDelta`, zero numeric score, and zero Case #01 bleed. |

---

## Architecture

### Dependency Direction Across the 4 Case #02 Specs

```text
src/main.tsx ──► src/app/{compose,case02Bridge,App,case02Sound}.ts(x)
                    │
                    ├──► src/engine/case02/**          (THIS SPEC: pure TS, zero external imports)
                    ├──► src/cases/*case02*.ts         (THIS SPEC: imports engine/case02, zod, locales)
                    ├──► src/locales/case02.{en,vi}.ts (THIS SPEC: plain data, zero imports)
                    ├──► src/interaction/**            (shared pure channel & presentationContract)
                    ├──► src/presentation/case02/**    (case-02-rewind-and-notebook: imports engine/case02 + interaction)
                    ├──► src/world/case02/**           (case-02-investigation-study + case-02-environment-art)
                    └──► src/ui/case02/**              (case-02-investigation-study + case-02-rewind-and-notebook + art)
```

### Dispatch & Dual-Store Bridge Cycle

```mermaid
flowchart LR
  UIW["src/ui/case02 & src/world/case02"] -->|"Case02Action"| C2S["Case02Store.dispatch"]
  SH["Shared TopLayer / PauseMenu / closeOverlay"] -->|"Engine Action"| BRS["Case02BridgeStore.dispatch"]
  BRS -->|"mapped Case02Action"| C2S
  C2S -->|"pure reducer"| RED["dispatchCase02(state, action)"]
  RED -->|"next Case02State"| SNAP["Committed Case02State"]
  RED -->|"Case02Event[]"| EVT["EVIDENCE_COLLECTED, C2_SCARE_01..06, CASE02_RECONSTRUCTED"]
  SNAP -->|"Read-only Selectors"| UIW
  SNAP -->|"Projected EngineState"| BRS
  EVT -->|"subscribeEvents"| UIW
```

### Lifecycle Phase State Machine (`Case02LifecyclePhase`)

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> CASE_BRIEFING: SELECT_CASE_02
  CASE_BRIEFING --> IDLE: EXIT_CASE_02_TO_BOARD
  CASE_BRIEFING --> ACT1: ACCEPT_CASE_02
  ACT1 --> ACT2: OPEN_CASE02_BOARD
  ACT2 --> ACT1: CLOSE_CASE02_BOARD
  ACT2 --> ACT3: PRESS_CASE02_RECONSTRUCT (3 solved & !rewindHappened)
  ACT3 --> ACT4: PROCEED_TO_CASE02_DEBRIEF (act3Step == OUTCOME)
  ACT4 --> CASE_BRIEFING: RESTART_CASE02_PLAY_AGAIN
  ACT4 --> IDLE: EXIT_CASE_02_TO_BOARD
  ACT1 --> CASE_BRIEFING: CONFIRM_CASE02_RESTART
  ACT2 --> CASE_BRIEFING: CONFIRM_CASE02_RESTART
  ACT3 --> CASE_BRIEFING: CONFIRM_CASE02_RESTART
```

### `E1` `BrowserDevToolsInspector` & `ACT3` Choice-Gate Sub-State Machines

```mermaid
stateDiagram-v2
  state "ACT1 E1 DevTools Gate" as E1Gate {
    [*] --> Unchecked
    Unchecked --> Flag1_Scare01: FLAG_E1_DOM_ANOMALY(first) / emit C2_SCARE_01
    Flag1_Scare01 --> BothFlags: FLAG_E1_DOM_ANOMALY(second)
    Unchecked --> TabOpened: INSPECT_SAVED_ALERT_TAB
    TabOpened --> TabAndFlag1: FLAG_E1_DOM_ANOMALY(first) / emit C2_SCARE_01
    TabAndFlag1 --> E1_Collected: FLAG_E1_DOM_ANOMALY(second) / emit EVIDENCE_COLLECTED(E1)
    BothFlags --> E1_Collected: INSPECT_SAVED_ALERT_TAB / emit EVIDENCE_COLLECTED(E1)
  }

  state "ACT3 19:12-19:14 Margaret POV" as Act3Gate {
    [*] --> BEAT_1_1912
    BEAT_1_1912 --> BEAT_2_1913: ADVANCE_CASE02_ACT3
    BEAT_2_1913 --> DECISION_1914: ADVANCE_CASE02_ACT3 (choices exposed)
    DECISION_1914 --> DECISION_1914: REPORT_CASE02_DECISION_PRESENTED (decisionPresented = true)
    DECISION_1914 --> OUTCOME_1914: CHOOSE_CASE02_POV(choice) (primaryPovChoice locked)
    OUTCOME_1914 --> [*]: PROCEED_TO_CASE02_DEBRIEF (-> ACT4, case02Finished = true)
  }
```

### Module Layout Owned by This Spec

```text
src/engine/case02/
  index.ts                   Public barrel: createCase02Engine, createCase02Store, dispatchCase02,
                             all Selectors, Action constructors, TextKey helpers, and types
  ids.ts                     Canonical readonly ID tuples & literal union types
  types.ts                   Case02Data, Case02WireTransferSpec, Case02EvidenceSpec,
                             Case02HypothesisSpec, Case02PovChoiceSpec, Case02ValidationResult
  phase.ts                   Case02LifecyclePhase, Case02EnginePhase, CASE02_ALLOWED_TRANSITIONS
  actions.ts                 Case02Action union + 27 typed Action constructors
  events.ts                  Case02ScareId, Case02EventId, Case02Event union
  state.ts                   Case02Preferences, Case02ActiveState, Case02State,
                             freshCase02Active(), createCase02Engine()
  reducer.ts                 dispatchCase02(): 6-stage pure routing pipeline + EventId stamper
  handlers/
    preferences.ts           SET_CASE02_LANGUAGE, SET_CASE02_REDUCE_EFFECTS
    restart.ts               Modal guard + REQUEST/CONFIRM/CANCEL_CASE02_RESTART,
                             RESTART_CASE02_PLAY_AGAIN, EXIT_CASE_02_TO_BOARD
    lifecycle.ts             SELECT_CASE_02, ACCEPT_CASE_02, OPEN/CLOSE_CASE02_BOARD
    investigation.ts         ACT1 E1-E6 sub-checks + C2_SCARE_01..04 emission
    deduction.ts             ACT2 SUBMIT_HYPOTHESIS, DISMISS_H3_CALLOUT, PRESS_CASE02_RECONSTRUCT
    flashback.ts             ACT3 ADVANCE_CASE02_ACT3, REPORT_CASE02_DECISION_PRESENTED,
                             CHOOSE_CASE02_POV, PROCEED_TO_CASE02_DEBRIEF
    debrief.ts               ACT4 PREVIEW_CASE02_DEBRIEF_CHOICE
  hints.ts                   computeCase02HintTier(), computeCase02Hint(), maybeClearCase02Hint()
  pillars.ts                 deriveCase02EpistemicFacts(), computeCase02PillarReview()
  selectors.ts               19 pure phase-gated Selectors + view types
  store.ts                   createCase02Store(): snapshot notify + FIFO re-entrant queue
  textkeys.ts                requiredCase02TextKeys() + CASE02_*_KEYS exported lookup maps
  __fixtures__/
    arbitraries.ts           fast-check action/sequence/store/mutation arbitraries
    reach.ts                 deterministic reachAct1/reachAct2AllEvidence/reachAct3/reachAct4 helpers
  props/
    p01..p22-*.test.ts       22 fast-check property test suites (numRuns >= 100)

src/cases/
  case02Schema.ts            Zod 4 strict schema for Case02Data
  validateCase02.ts          validateCase02Data(data, locales) + cross-ref & placeholder checks
  case-02.ts                 Canonical structural Case02Data value
  index.ts                   Re-exports case01, validateCaseData, case02, validateCase02Data

src/locales/
  case02.en.ts               Complete English Case #02 dictionary (NFC-normalized)
  case02.vi.ts               Complete Vietnamese Case #02 dictionary (NFC-normalized)
  ui.ts                      t(language, key, vars?) resolving ui + case01 + case02 keys

src/app/
  case02Bridge.ts            createCase02BridgeStore(case01Store, case02Store): EngineStore
  compose.ts                 Dual-case validation, channel + pressureWriter exposure, & syncingPrefs bridge
```

---

## Components and Interfaces

### 1. Canonical IDs & Structural Types (`src/engine/case02/ids.ts`, `types.ts`, `phase.ts`)

```ts
export type TextKey = string;

export const CASE02_ID = 'case_02' as const;
export const CASE02_LANGUAGES = ['VI', 'EN'] as const;
export type Case02Language = (typeof CASE02_LANGUAGES)[number];

export const CASE02_LIFECYCLE_PHASES = [
  'IDLE',
  'CASE_BRIEFING',
  'ACT1',
  'ACT2',
  'ACT3',
  'ACT4',
] as const;
export type Case02LifecyclePhase = (typeof CASE02_LIFECYCLE_PHASES)[number];
export type Case02EnginePhase = Exclude<Case02LifecyclePhase, 'IDLE'> | 'CASE_SELECT';

export const CASE02_ALLOWED_TRANSITIONS: ReadonlyArray<
  readonly [from: Case02LifecyclePhase, to: Case02LifecyclePhase]
> = [
  ['IDLE', 'CASE_BRIEFING'],
  ['CASE_BRIEFING', 'IDLE'],
  ['CASE_BRIEFING', 'ACT1'],
  ['ACT1', 'ACT2'],
  ['ACT2', 'ACT1'],
  ['ACT2', 'ACT3'],
  ['ACT3', 'ACT4'],
  ['ACT4', 'CASE_BRIEFING'],
  ['ACT4', 'IDLE'],
  ['ACT1', 'CASE_BRIEFING'],
  ['ACT2', 'CASE_BRIEFING'],
  ['ACT3', 'CASE_BRIEFING'],
] as const;

export const CASE02_OBJ_IDS = ['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05'] as const;
export type Case02ObjId = (typeof CASE02_OBJ_IDS)[number];
export type Case02HintObjId = Exclude<Case02ObjId, 'OBJ_03'>; // OBJ_03 is decorative non-gating

export const CASE02_EVIDENCE_IDS = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6'] as const;
export type Case02EvidenceId = (typeof CASE02_EVIDENCE_IDS)[number];

export const CASE02_E1_DOM_ANOMALIES = [
  'NEWS_ARTICLE_ORIGIN',
  'MODAL_ONMOUSELEAVE_TRAP',
] as const;
export type Case02E1DomAnomaly = (typeof CASE02_E1_DOM_ANOMALIES)[number];

export const CASE02_HYPOTHESIS_IDS = ['H1', 'H2', 'H3'] as const;
export type Case02HypothesisId = (typeof CASE02_HYPOTHESIS_IDS)[number];

export const CASE02_VERDICTS = ['REFUTED', 'SUPPORTED', 'INSUFFICIENT'] as const;
export type Case02Verdict = (typeof CASE02_VERDICTS)[number];

export const CASE02_POV_CHOICES = [
  'CALL_POPUP',
  'BOOKMARKED_SUPPORT',
  'CALL_EMILY',
] as const;
export type Case02PovChoice = (typeof CASE02_POV_CHOICES)[number];

export const CASE02_ACT3_STEPS = ['BEAT_1', 'BEAT_2', 'DECISION', 'OUTCOME'] as const;
export type Case02Act3Step = (typeof CASE02_ACT3_STEPS)[number];

export const CASE02_SCARE_IDS = [
  'C2_SCARE_01',
  'C2_SCARE_02',
  'C2_SCARE_03',
  'C2_SCARE_04',
  'C2_SCARE_05',
  'C2_SCARE_06',
] as const;
export type Case02ScareId = (typeof CASE02_SCARE_IDS)[number];

export const CASE02_PILLAR_IDS = [
  'originVerification',
  'sequenceReconstruction',
  'sourceIndependence',
  'epistemicRestraint',
] as const;
export type Case02PillarId = (typeof CASE02_PILLAR_IDS)[number];

export const CASE02_PILLAR_GRADES = ['NEEDS_ATTENTION', 'VERIFIED', 'EXEMPLARY'] as const;
export type Case02PillarGrade = (typeof CASE02_PILLAR_GRADES)[number];

export const CASE02_FORENSIC_TOOLS = [
  'BrowserDevToolsInspector',
  'TimelineSyncComparator',
  'CrossMatchWidget',
  'DocumentForensicsLighttable',
  'SourceDiffTracer',
] as const;
export type Case02ForensicTool = (typeof CASE02_FORENSIC_TOOLS)[number];

export type Case02WireTransferSpec = {
  readonly id: 'WIRE_01' | 'WIRE_02';
  readonly time: string;       // '19:31' | '19:39'
  readonly amountUsd: number;  // 24000 | 24500
};

export type Case02EvidenceSpec = {
  readonly id: Case02EvidenceId;
  readonly sourceObjects: readonly Case02HintObjId[];
  readonly forensicTool: Case02ForensicTool;
  readonly pillarTag: Case02PillarId;
};

export type Case02HypothesisSpec = {
  readonly id: Case02HypothesisId;
  readonly expectedVerdict: Case02Verdict;
  readonly requiredEvidence: readonly [Case02EvidenceId, Case02EvidenceId];
  readonly requiresChronology: boolean;
  readonly expectedChronology?: readonly [Case02EvidenceId, Case02EvidenceId];
};

export type Case02PovChoiceSpec = {
  readonly id: Case02PovChoice;
  readonly easesAttention: boolean;
};

export type Case02Data = {
  readonly caseId: typeof CASE02_ID;
  readonly devTitle?: string;
  readonly presentTime: string;            // '20:45'
  readonly preCallStartTime: string;       // '19:12'
  readonly outgoingCallTime: string;       // '19:14'
  readonly outgoingCallDuration: string;   // '26m 18s'
  readonly remoteSessionTime: string;      // '19:22'
  readonly remoteSessionExactTime: string; // '19:22:08'
  readonly fraudAlertSmsTime: string;      // '19:52'
  readonly emilyCallTime: string;          // '19:58'
  readonly lossAmountUsd: number;          // 48500
  readonly wireTransfers: readonly [Case02WireTransferSpec, Case02WireTransferSpec];
  readonly evidences: readonly Case02EvidenceSpec[];
  readonly hypotheses: readonly Case02HypothesisSpec[];
  readonly povChoices: readonly Case02PovChoiceSpec[];
  readonly ftcResourceUrl: string;
};

export type Case02ValidationIssue = {
  readonly path: readonly (string | number)[];
  readonly message: string;
};

export type Case02ValidationResult =
  | { readonly ok: true; readonly data: Case02Data }
  | { readonly ok: false; readonly issues: readonly Case02ValidationIssue[] };
```

---

### 2. Action Alphabet & Emitted Events (`src/engine/case02/actions.ts`, `events.ts`)

```ts
export type SubmitHypothesisPayload = {
  readonly hypothesisId: string;
  readonly verdict: string;
  readonly evidenceIds: readonly string[];
  readonly chronology?: readonly [string | null, string | null];
};

export type Case02Action =
  // Lifecycle & Board Navigation
  | { readonly type: 'SELECT_CASE_02' }
  | { readonly type: 'ACCEPT_CASE_02' }
  | { readonly type: 'EXIT_CASE_02_TO_BOARD' }
  | { readonly type: 'OPEN_CASE02_BOARD' }
  | { readonly type: 'CLOSE_CASE02_BOARD' }
  // ACT1 5-Tool Forensic Sub-Checks
  | { readonly type: 'INSPECT_SAVED_ALERT_TAB' }
  | { readonly type: 'FLAG_E1_DOM_ANOMALY'; readonly anomaly: string }
  | { readonly type: 'CHECK_OS_SECURITY_LOG' }
  | { readonly type: 'CHECK_OFFICIAL_SUPPORT_GUIDE' }
  | { readonly type: 'COMPARE_SECURITY_AND_GUIDE' }
  | { readonly type: 'CHECK_NOTEBOOK_ENTRY' }
  | { readonly type: 'CHECK_OUTGOING_CALL' }
  | { readonly type: 'INSPECT_SESSION_LOG' }
  | { readonly type: 'INSPECT_INVOICES' }
  | { readonly type: 'TRACE_PUBLIC_ARTICLES' }
  | { readonly type: 'CHECK_SAME_NAME_BUSINESS' }
  // ACT2 Three-Verdict Corkboard
  | ({ readonly type: 'SUBMIT_HYPOTHESIS' } & SubmitHypothesisPayload)
  | { readonly type: 'DISMISS_H3_CALLOUT' }
  | { readonly type: 'PRESS_CASE02_RECONSTRUCT' }
  // ACT3 19:12-19:14 Margaret POV
  | { readonly type: 'ADVANCE_CASE02_ACT3' }
  | { readonly type: 'REPORT_CASE02_DECISION_PRESENTED' }
  | { readonly type: 'CHOOSE_CASE02_POV'; readonly choice: string }
  | { readonly type: 'PROCEED_TO_CASE02_DEBRIEF' }
  // ACT4 The Notebook Debrief
  | { readonly type: 'PREVIEW_CASE02_DEBRIEF_CHOICE'; readonly choice: string | null }
  // Hints, Restart & Preferences
  | { readonly type: 'REQUEST_CASE02_HINT' }
  | { readonly type: 'RESTART_CASE02_PLAY_AGAIN' }
  | { readonly type: 'REQUEST_CASE02_RESTART' }
  | { readonly type: 'CONFIRM_CASE02_RESTART' }
  | { readonly type: 'CANCEL_CASE02_RESTART' }
  | { readonly type: 'SET_CASE02_LANGUAGE'; readonly language: Case02Language }
  | { readonly type: 'SET_CASE02_REDUCE_EFFECTS'; readonly on: boolean };

export type Case02EventId = { readonly runId: number; readonly seq: number };

export type Case02Event =
  | { readonly kind: 'EVIDENCE_COLLECTED'; readonly evidenceId: Case02EvidenceId; readonly id: Case02EventId }
  | { readonly kind: 'C2_SCARE'; readonly scare: Case02ScareId; readonly id: Case02EventId }
  | { readonly kind: 'CASE02_RECONSTRUCTED'; readonly id: Case02EventId };
```

#### Psychological Cyber-Intrusion Event Catalog (`C2_SCARE_01`–`C2_SCARE_06`)

| Scare ID | Exact Pure Reducer Trigger | Consumer Effect (`case-02-investigation-study` & `case-02-rewind-and-notebook`) | Under `Reduce effects: ON` |
|---|---|---|---|
| `C2_SCARE_01` | First `FLAG_E1_DOM_ANOMALY` (`e1DomFlags.length` `0 -> 1`) in `ACT1` | 24" All-in-One green webcam LED double-blink + subtle Desktop Phantom Cursor drift + relay click | Steady amber DOM highlight badge; zero cursor drift or LED blink |
| `C2_SCARE_02` | First `INSPECT_SESSION_LOG` (`E4` `19:22:08`) in `ACT1` | Brief Privacy Curtain overlay (`[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]`) + emerald banker's-lamp brownout dip + HDD seek/keystroke sound | Static Privacy Curtain callout card + steady lamp brightness |
| `C2_SCARE_03` | `'E3'` collected (`notebookChecked && callLogChecked`) in `ACT1` | Faint `26m 18s` open-line dead-air static + 3 standard telecom disconnect tones + North bay sash rattle (zero voice/accent!) | Disconnect tone + static text indicator; zero window sash motion |
| `C2_SCARE_04` | First `INSPECT_INVOICES` (`E5` `$48,500`) in `ACT1` | Exterior North storm bay cyan-white utility transformer arc + fleeting desk-chair shadow + single low Grandfather Clock chime (`F2`) | Smooth warm-to-cool rim crossfade + chime; zero flash |
| `C2_SCARE_05` | First valid `SUBMIT_HYPOTHESIS` for unsolved `'H3'` with `'SUPPORTED'` in `ACT2` | Echo-chamber red yarn tension snap on `OBJ_06` Corkboard + `"According to the announcement…"` callout reveal | Instant snapped yarn state + static callout box; zero shake |
| `C2_SCARE_06` | `PRESS_CASE02_RECONSTRUCT` (`ACT2 -> ACT3`) | `20:45 -> 19:12` tape-seek blackout rewind: study lights cut, Grandfather Clock & desk clock spin backward, `$48,500` receipts vanish in dark, camera seats at desk | Smooth `600 ms` dark crossfade (`0` flashes) + calm clock change `20:45 -> 19:12` |

---

### 3. State Model & `createCase02Engine` (`src/engine/case02/state.ts`)

```ts
export type Case02Preferences = {
  readonly language: Case02Language;   // 'EN' on fresh session (R3.1)
  readonly reduceEffects: boolean;     // false on fresh session
  readonly case02Finished: boolean;    // latched true upon entering ACT4 (R3.5)
};

export type Case02BoardFeedback =
  | 'WRONG_EVIDENCE'
  | 'WRONG_VERDICT'
  | 'WRONG_ORDER'
  | 'H3_SINGLE_SOURCE';

export type Case02Hint =
  | { readonly tier: 'AREA'; readonly object: Case02HintObjId }
  | { readonly tier: 'HYPOTHESIS_QUESTION'; readonly hypothesisId: Case02HypothesisId }
  | {
      readonly tier: 'HYPOTHESIS_PAIR_HIGHLIGHT';
      readonly hypothesisId: Case02HypothesisId;
      readonly evidenceIds: readonly [Case02EvidenceId, Case02EvidenceId];
    }
  | {
      readonly tier: 'HYPOTHESIS_FULL_GUIDE';
      readonly hypothesisId: Case02HypothesisId;
      readonly evidenceIds: readonly [Case02EvidenceId, Case02EvidenceId];
      readonly verdict: Case02Verdict;
      readonly chronology: readonly [Case02EvidenceId, Case02EvidenceId] | null;
    }
  | { readonly tier: 'RECONSTRUCT_POINTER' };

export type Case02ActiveState = {
  readonly runId: number;              // Starts at 1000; increments monotonically via nextRunId
  readonly nextSeq: number;            // Per-run Case02Event seq counter (starts at 0)
  readonly phase: Case02LifecyclePhase;

  // ACT1 5-Tool Granular Inspection_Marks & Collected Evidence
  readonly e1AlertTabOpened: boolean;
  readonly e1DomFlags: readonly Case02E1DomAnomaly[];
  readonly e2SecurityCompared: boolean;
  readonly e2GuideChecked: boolean;
  readonly notebookChecked: boolean;
  readonly callLogChecked: boolean;
  readonly e4SessionInspected: boolean;
  readonly e5InvoicesMatched: boolean;
  readonly articleSourceTraced: boolean;
  readonly sameNameChecked: boolean;
  readonly collectedEvidence: readonly Case02EvidenceId[];

  // ACT2 Three-Verdict Corkboard & Epistemic Tracking
  readonly solvedHypotheses: readonly Case02HypothesisId[];
  readonly h3SingleSourceCalloutVisible: boolean;
  readonly h1WrongAttempts: number;
  readonly h2ChronologyReversed: boolean;
  readonly h2WrongAttempts: number;
  readonly h3SingleSourceTriggered: boolean;
  readonly h3WrongAttempts: number;
  readonly wrongAttempts: number;
  readonly lastFeedback: Case02BoardFeedback | null;
  readonly rewindHappened: boolean;

  // One-Shot Psychological Cyber-Intrusion Scares
  readonly playedScares: readonly Case02ScareId[];

  // Four-Tier Assistant Hints
  readonly hintCount: number;
  readonly currentHint: Case02Hint | null;

  // ACT3 19:12-19:14 Margaret POV & Choice Gate
  readonly act3Step: Case02Act3Step | null;
  readonly decisionPresented: boolean;
  readonly primaryPovChoice: Case02PovChoice | null;
  readonly attentionActive: boolean;

  // ACT4 The Notebook Inline 19:14 Simulator
  readonly debriefPreviewChoice: Case02PovChoice | null;

  // Shared Pause / Restart Modal Guard
  readonly restartConfirmationVisible: boolean;
};

export type Case02State = {
  readonly prefs: Case02Preferences;
  readonly nextRunId: number;          // Starts at 1001
  readonly caseData: Case02Data;       // Deep-frozen validated copy
  readonly active: Case02ActiveState;  // NEVER named `run` (R2.9)
};

export type CreateCase02EngineResult =
  | { readonly ok: true; readonly state: Case02State }
  | {
      readonly ok: false;
      readonly error: {
        readonly kind: 'INVALID_CASE_DATA';
        readonly issues: readonly Case02ValidationIssue[];
      };
    };
```

---

### 4. Reducer Pipeline & Complete Action Transition Matrix (`src/engine/case02/reducer.ts`, `handlers/*`)

`dispatchCase02(state, action)` evaluates six deterministic stages top-to-bottom:

1. **Preferences (`handlers/preferences.ts`):** `SET_CASE02_LANGUAGE` and `SET_CASE02_REDUCE_EFFECTS` execute in any phase (even under `restartConfirmationVisible`); returns identical `state` if unchanged or invalid, else updates `state.prefs` with `events: []`.
2. **Restart Confirmation Guard (`handlers/restart.ts`):** If `state.active.restartConfirmationVisible === true`, ONLY `CONFIRM_CASE02_RESTART` (`-> freshCase02Active('CASE_BRIEFING', nextRunId++)`) and `CANCEL_CASE02_RESTART` (`restartConfirmationVisible: false`) execute; every other action returns `{ state, events: [] }`.
3. **Global Restart & Exit (`handlers/restart.ts`):** `REQUEST_CASE02_RESTART` (`ACT1`–`ACT3` -> `restartConfirmationVisible: true`), `RESTART_CASE02_PLAY_AGAIN` (`ACT4` -> `freshCase02Active('CASE_BRIEFING', nextRunId++)`), `EXIT_CASE_02_TO_BOARD` (`CASE_BRIEFING | ACT4` -> `freshCase02Active('IDLE', nextRunId++)`).
4. **Phase-Specific Handler (`lifecycle.ts`, `investigation.ts`, `deduction.ts`, `flashback.ts`, `debrief.ts`):** Pure transition returning `{ active: nextActive, drafts }` where each draft event is stamped `{ ...draft, id: { runId: nextActive.runId, seq } }` from `state.active.nextSeq`.
5. **Automatic Stale-Hint Clearing (`maybeClearCase02Hint`):** Clears `nextActive.currentHint` to `null` if its target object/hypothesis is now complete or `rewindHappened` became `true`.
6. **Session Completion Latch:** If `nextActive.phase === 'ACT4'` and `!state.prefs.case02Finished`, sets `prefs.case02Finished = true`.

| Action | Valid Phase & Precondition | State Transition | Emitted Events (in order) |
|---|---|---|---|
| `SELECT_CASE_02` | `IDLE` | `phase = 'CASE_BRIEFING'` | `[]` |
| `ACCEPT_CASE_02` | `CASE_BRIEFING` | `phase = 'ACT1'` | `[]` |
| `EXIT_CASE_02_TO_BOARD` | `CASE_BRIEFING \| ACT4` | `freshCase02Active('IDLE', nextRunId++)` | `[]` |
| `OPEN_CASE02_BOARD` | `ACT1` | `phase = 'ACT2'` | `[]` |
| `CLOSE_CASE02_BOARD` | `ACT2` | `phase = 'ACT1'` | `[]` |
| `INSPECT_SAVED_ALERT_TAB` | `ACT1` & `!e1AlertTabOpened` | `e1AlertTabOpened = true`; if `e1DomFlags.length === 2`, add `'E1'` | `[EVIDENCE_COLLECTED('E1')]` if unlocked, else `[]` |
| `FLAG_E1_DOM_ANOMALY` | `ACT1`, valid unmarked `anomaly` | Add `anomaly` (`NEWS_ARTICLE_ORIGIN`, `MODAL_ONMOUSELEAVE_TRAP`); if 1st flag add `'C2_SCARE_01'`; if `e1AlertTabOpened && len === 2` add `'E1'` | `[C2_SCARE('C2_SCARE_01')]` on 1st; `[EVIDENCE_COLLECTED('E1')]` when `E1` unlocks |
| `CHECK_OS_SECURITY_LOG` | `ACT1` & `!e2SecurityCompared` | `e2SecurityCompared = true`; if `e2GuideChecked` add `'E2'` | `[EVIDENCE_COLLECTED('E2')]` if unlocked |
| `CHECK_OFFICIAL_SUPPORT_GUIDE` | `ACT1` & `!e2GuideChecked` | `e2GuideChecked = true`; if `e2SecurityCompared` add `'E2'` | `[EVIDENCE_COLLECTED('E2')]` if unlocked |
| `COMPARE_SECURITY_AND_GUIDE` | `ACT1` & `(!e2SecurityCompared \|\| !e2GuideChecked)` | `e2SecurityCompared = true`, `e2GuideChecked = true`, add `'E2'` | `[EVIDENCE_COLLECTED('E2')]` |
| `CHECK_NOTEBOOK_ENTRY` | `ACT1` & `!notebookChecked` | `notebookChecked = true`; if `callLogChecked` add `'E3'` + `'C2_SCARE_03'` | `[EVIDENCE_COLLECTED('E3'), C2_SCARE('C2_SCARE_03')]` if paired |
| `CHECK_OUTGOING_CALL` | `ACT1` & `!callLogChecked` | `callLogChecked = true`; if `notebookChecked` add `'E3'` + `'C2_SCARE_03'` | `[EVIDENCE_COLLECTED('E3'), C2_SCARE('C2_SCARE_03')]` if paired |
| `INSPECT_SESSION_LOG` | `ACT1` & `!e4SessionInspected` | `e4SessionInspected = true`, add `'E4'` + `'C2_SCARE_02'` | `[EVIDENCE_COLLECTED('E4'), C2_SCARE('C2_SCARE_02')]` |
| `INSPECT_INVOICES` | `ACT1` & `!e5InvoicesMatched` | `e5InvoicesMatched = true`, add `'E5'` + `'C2_SCARE_04'` | `[EVIDENCE_COLLECTED('E5'), C2_SCARE('C2_SCARE_04')]` |
| `TRACE_PUBLIC_ARTICLES` | `ACT1` & `!articleSourceTraced` | `articleSourceTraced = true`; if `sameNameChecked` add `'E6'` | `[EVIDENCE_COLLECTED('E6')]` if paired |
| `CHECK_SAME_NAME_BUSINESS` | `ACT1` & `!sameNameChecked` | `sameNameChecked = true`; if `articleSourceTraced` add `'E6'` | `[EVIDENCE_COLLECTED('E6')]` if paired |
| `SUBMIT_HYPOTHESIS` | `ACT2`, valid IDs (`R8.2`), unsolved `H*` | `H3+SUPPORTED` -> callout + `wrongAttempts++` + `h3WrongAttempts++`; mismatch -> `WRONG_EVIDENCE \| WRONG_VERDICT \| WRONG_ORDER`; match -> add `H*` to `solvedHypotheses` | `[C2_SCARE('C2_SCARE_05')]` on 1st `H3+SUPPORTED`, else `[]` |
| `DISMISS_H3_CALLOUT` | `ACT2` & callout active | `h3SingleSourceCalloutVisible = false`, `lastFeedback = null` | `[]` |
| `PRESS_CASE02_RECONSTRUCT` | `ACT2`, `3` solved, `!rewindHappened` | `phase = 'ACT3'`, `act3Step = 'BEAT_1'`, `rewindHappened = true`, `attentionActive = true`, `decisionPresented = false` | `[CASE02_RECONSTRUCTED, C2_SCARE('C2_SCARE_06')]` |
| `ADVANCE_CASE02_ACT3` | `ACT3`, `BEAT_1 \| BEAT_2` | `BEAT_1 -> BEAT_2`, `BEAT_2 -> DECISION` | `[]` |
| `REPORT_CASE02_DECISION_PRESENTED` | `ACT3`, `DECISION`, `!decisionPresented`, `primaryPovChoice === null` | `decisionPresented = true` | `[]` |
| `CHOOSE_CASE02_POV` | `ACT3`, `DECISION`, `primaryPovChoice === null`, valid `choice` | `primaryPovChoice = choice`, `decisionPresented = true`, `act3Step = 'OUTCOME'`, `attentionActive = (choice === 'CALL_POPUP')` | `[]` |
| `PROCEED_TO_CASE02_DEBRIEF` | `ACT3`, `OUTCOME`, `primaryPovChoice !== null` | `phase = 'ACT4'`, `act3Step = null`, `attentionActive = false`, `prefs.case02Finished = true` | `[]` |
| `PREVIEW_CASE02_DEBRIEF_CHOICE` | `ACT4`, `choice === null` or `choice !== primaryPovChoice` | `debriefPreviewChoice = choice` (no-op if unchanged or `=== primaryPovChoice`) | `[]` |
| `REQUEST_CASE02_HINT` | `ACT1 \| ACT2` | `hintCount++`, `currentHint = computeCase02Hint(active, caseData)` | `[]` |

---

### 5. Four-Tier Hint Engine (`src/engine/case02/hints.ts`)

```ts
export type Case02DeductionHintOrdinal = 1 | 2 | 3; // QUESTION = 1 < PAIR_HIGHLIGHT = 2 < FULL_GUIDE = 3

export function hasPendingInspectionOnObject(active: Case02ActiveState, obj: Case02HintObjId): boolean {
  switch (obj) {
    case 'OBJ_01': return !active.notebookChecked;
    case 'OBJ_02': return !active.e5InvoicesMatched;
    case 'OBJ_04':
      return (
        !active.e1AlertTabOpened ||
        active.e1DomFlags.length < 2 ||
        !active.e2SecurityCompared ||
        !active.e2GuideChecked ||
        !active.e4SessionInspected ||
        !active.articleSourceTraced ||
        !active.sameNameChecked
      );
    case 'OBJ_05': return !active.callLogChecked;
  }
}
```

- When `collectedEvidence.length < 6`: scans `['OBJ_01', 'OBJ_02', 'OBJ_04', 'OBJ_05']` in fixed order and returns `{ tier: 'AREA', object }` for the first object where `hasPendingInspectionOnObject` is `true` (never `OBJ_03` or `OBJ_06`).
- When `collectedEvidence.length === 6` and `solvedHypotheses.length < 3`: picks the first unsolved `hypothesisId` in `['H1', 'H2', 'H3']`:
  - `wrongAttempts < 2` -> `{ tier: 'HYPOTHESIS_QUESTION', hypothesisId }` (ordinal `1`)
  - `2 <= wrongAttempts <= 3` -> `{ tier: 'HYPOTHESIS_PAIR_HIGHLIGHT', hypothesisId, evidenceIds: spec.requiredEvidence }` (ordinal `2`)
  - `wrongAttempts >= 4` -> `{ tier: 'HYPOTHESIS_FULL_GUIDE', hypothesisId, evidenceIds: spec.requiredEvidence, verdict: spec.expectedVerdict, chronology: spec.expectedChronology ?? null }` (ordinal `3`)
- When `solvedHypotheses.length === 3 && !rewindHappened`: returns `{ tier: 'RECONSTRUCT_POINTER' }`.

---

### 6. Four-Pillar Epistemic Review (`src/engine/case02/pillars.ts`)

```ts
export type Case02EpistemicFacts = {
  readonly h1WrongAttempts: number;
  readonly h2ChronologyReversed: boolean;
  readonly h2WrongAttempts: number;
  readonly h3SingleSourceTriggered: boolean;
  readonly h3WrongAttempts: number;
  readonly primaryPovChoice: Case02PovChoice | null;
};

export type Case02PillarReview = {
  readonly pillarId: Case02PillarId;
  readonly titleKey: TextKey;       // case02.pillar.<pillarId>.name
  readonly tier: Case02PillarGrade; // 'NEEDS_ATTENTION' | 'VERIFIED' | 'EXEMPLARY'
  readonly tierKey: TextKey;        // case02.pillarGrade.<tier>
  readonly summaryKey: TextKey;     // case02.pillar.<pillarId>.<tier>
};
export type Case02PillarReviewItem = Case02PillarReview;

export function deriveCase02EpistemicFacts(active: Case02ActiveState): Case02EpistemicFacts;
export function computeCase02PillarReview(facts: Case02EpistemicFacts): readonly Case02PillarReview[];
```

`computeCase02PillarReview` returns `[]` if `facts.primaryPovChoice === null`; otherwise it evaluates the 4 canonical pillars (`originVerification`, `sequenceReconstruction`, `sourceIndependence`, `epistemicRestraint`) strictly from `facts` per the `Requirement 12` table—with zero reference to `hintCount`, `debriefPreviewChoice`, or Case #01 `scoreDelta`.

---

### 7. Read-Only Selectors & `Case02Store` Contract (`src/engine/case02/selectors.ts`, `store.ts`)

```ts
export type Case02HudHeader = {
  readonly caseTitleKey: TextKey;
  readonly locationKey: TextKey;
  readonly foundCount: number;
  readonly totalCount: number;
  readonly counterKey: TextKey;
};

export type Case02StageId =
  | 'investigate'
  | 'matchCall'
  | 'deduce'
  | 'reconstruct'
  | 'flashback'
  | 'decision';

export type Case02StageView = {
  readonly stage: Case02StageId;
  readonly objectiveKey: TextKey;
  readonly questionKey: TextKey;
};

export type Case02JournalCard = {
  readonly evidenceId: Case02EvidenceId;
  readonly titleKey: TextKey;
  readonly summaryKey: TextKey;
};

export type Case02HintView = Case02Hint & { readonly textKey: TextKey };

export type Case02HypothesisCardView = {
  readonly hypothesisId: Case02HypothesisId;
  readonly statementKey: TextKey;
  readonly solved: boolean;
  readonly verdict: Case02Verdict | null;
  readonly verdictKey: TextKey | null;
  readonly summaryKey: TextKey | null;
  readonly requiresChronology: boolean;
};

export type Case02BoardView = {
  readonly collectedEvidence: readonly Case02EvidenceId[];
  readonly hypotheses: readonly Case02HypothesisCardView[];
  readonly solvedHypotheses: readonly Case02HypothesisId[];
  readonly h3SingleSourceCalloutVisible: boolean;
  readonly h3CalloutKey: TextKey | null;
  readonly lastFeedback: Case02BoardFeedback | null;
  readonly feedbackKey: TextKey | null;
  readonly wrongAttempts: number;
  readonly timelineVisible: boolean;
  readonly timelineKeys: readonly TextKey[];
  readonly reconstructAvailable: boolean;
  readonly reconstructLeadKey: TextKey;
  readonly reconstructLabelKey: TextKey;
};

export type Case02InspectionMarksView = {
  readonly e1AlertTabOpened: boolean;
  readonly e1DomFlags: readonly Case02E1DomAnomaly[];
  readonly e2SecurityCompared: boolean;
  readonly e2GuideChecked: boolean;
  readonly notebookChecked: boolean;
  readonly callLogChecked: boolean;
  readonly e4SessionInspected: boolean;
  readonly e5InvoicesMatched: boolean;
  readonly articleSourceTraced: boolean;
  readonly sameNameChecked: boolean;
  readonly e1Collected: boolean;
  readonly e2Collected: boolean;
  readonly e3Collected: boolean;
  readonly e4Collected: boolean;
  readonly e5Collected: boolean;
  readonly e6Collected: boolean;
  readonly e1Inspected: boolean;
  readonly e2Inspected: boolean;
  readonly e4Inspected: boolean;
  readonly e5Inspected: boolean;
};

export type Case02Act3ChoiceView = {
  readonly choice: Case02PovChoice;
  readonly labelKey: TextKey;
};

export type Case02Act3View = {
  readonly step: Case02Act3Step;
  readonly clockKey: TextKey;
  readonly attentionActive: boolean;
  readonly disclaimerKey: TextKey;
  readonly beatContentKey: TextKey | null;
  readonly canAdvance: boolean;
  readonly decisionPresented: boolean;
  readonly choices: readonly Case02Act3ChoiceView[];
  readonly chosenPov: Case02PovChoice | null;
  readonly outcomeReactionKey: TextKey | null;
  readonly outcomeExplanationKey: TextKey | null;
  readonly canProceedToDebrief: boolean;
};

export type Case02DebriefAlternativeView = {
  readonly choice: Case02PovChoice;
  readonly labelKey: TextKey;
  readonly reactionKey: TextKey;
  readonly explanationKey: TextKey;
};

export type Case02DebriefView = {
  readonly notebookEntryKey: TextKey;
  readonly notebookNoteKey: TextKey;
  readonly margaretLineKey: TextKey;
  readonly emilyLineKey: TextKey;
  readonly summaryKeys: {
    readonly whatHappenedKey: TextKey;
    readonly decisiveEvidenceKey: TextKey;
    readonly whatRemainsUnknownKey: TextKey;
  };
  readonly primaryChoice: Case02PovChoice;
  readonly primaryLabelKey: TextKey;
  readonly primaryReactionKey: TextKey;
  readonly primaryExplanationKey: TextKey;
  readonly pillarReviews: readonly Case02PillarReview[];
  readonly historicalDisclaimerKey: TextKey;
  readonly alternativeChoices: readonly Case02DebriefAlternativeView[];
  readonly previewChoice: Case02PovChoice | null;
  readonly previewView: Case02DebriefAlternativeView | null;
  readonly ruleCardTakeawayKey: TextKey;
  readonly ruleCardKeys: readonly TextKey[];
  readonly ftcResource: {
    readonly url: string;
    readonly titleKey: TextKey;
    readonly descriptionKey: TextKey;
  };
  readonly fictionNoteKey: TextKey;
};

export type Case02Unsubscribe = () => void;

export interface Case02Store {
  getState(): Case02State;
  dispatch(action: Case02Action): void;
  subscribe(listener: () => void): Case02Unsubscribe;
  subscribeEvents(listener: (event: Case02Event) => void): Case02Unsubscribe;
}

export function createCase02Store(initial: Case02State): Case02Store;
export function getCase02SolvedHypotheses(state: Case02State): readonly Case02HypothesisId[];
```

| Selector | Return Type | Available Phases | Narrower Condition | `Unavailable_Result` | Requirements |
|---|---|---|---|---|---|
| `getCase02LifecyclePhase` | `Case02LifecyclePhase` | all | — | — | `R4.5`–`R4.8` |
| `getCase02EnginePhase` | `Case02EnginePhase` | all | — | — | `R15.3` |
| `getCase02RunId` | `number` | all | — | — | `R2.6`, `R13.*` |
| `getCase02Preferences` | `Case02Preferences` | all | — | — | `R3.*` |
| `getCase02RestartConfirmation` | `boolean` | `ACT1`–`ACT3` | `restartConfirmationVisible` | `false` | `R13.1`–`R13.3` |
| `getCase02HudHeader` | `Case02HudHeader \| null` | `ACT1`, `ACT2` | — | `null` | `R5.1`, `P1` |
| `getCase02Stage` | `Case02StageView \| null` | `ACT1`–`ACT3` | — | `null` | `R5.2`, `P22` |
| `getCase02ClockKey` | `TextKey \| null` | `ACT1`–`ACT3` | — | `null` | `R5.3`, `P22` |
| `getCase02Journal` | `readonly Case02JournalCard[]` | `ACT1`–`ACT4` | — | `[]` | `R5.4`, `P22` |
| `getCase02CollectedEvidence` | `readonly Case02EvidenceId[]` | `ACT1`–`ACT4` | — | `[]` | `R5.5`, `P1` |
| `getCase02SolvedHypotheses` | `readonly Case02HypothesisId[]` | `ACT1`–`ACT4` | — | `[]` | `R8.8`, `R16.1`, `P10`, `P22` |
| `getCase02InspectionMarks` | `Case02InspectionMarksView \| null` | `ACT1` | — | `null` | `R17.1`, `R17.2`, `P22` |
| `getCase02PlayedScares` | `readonly Case02ScareId[]` | `ACT1`–`ACT4` | — | `[]` | `R7.7`, `P6` |
| `getCase02CurrentHint` | `Case02HintView \| null` | `ACT1`, `ACT2` | `currentHint !== null` | `null` | `R10.*`, `P18` |
| `getCase02BoardView` | `Case02BoardView \| null` | `ACT2` | — | `null` | `R8.*`, `R9.*`, `P7`–`P12` |
| `getCase02Act3View` | `Case02Act3View \| null` | `ACT3` | `act3Step !== null` | `null` | `R11.*`, `P13`–`P15` |
| `isCase02AttentionAlertActive` | `boolean` | `ACT3` | `attentionActive` | `false` | `R11.1`, `R11.5`, `P14` |
| `getCase02PillarReview` | `readonly Case02PillarReview[]` | `ACT4` | `primaryPovChoice !== null` | `[]` | `R12.2`, `P16` |
| `getCase02DebriefView` | `Case02DebriefView \| null` | `ACT4` | `primaryPovChoice !== null` | `null` | `R12.*`, `P17` |

---

### 8. Required Text Keys Contract (`src/engine/case02/textkeys.ts`, `src/locales/case02.{en,vi}.ts`)

| Group | Key Pattern | Count | Source / Consumer |
|---|---|---|---|
| Catalog & Notice | `case02.case.title`, `caseSelect.case03ComingSoonNotice` | `2` | `CaseSelect`, HUD (`R4.3`) |
| Briefing & Map SVG | `case02.briefing.{heading,caller,callerRole,dialogue,consentNote,accept,backToBoard,houseMapAlt}` (`houseMapAlt` -> `OhioHouseMapArt` `aria-label`) | `8` | `Case02Briefing`, `Case02Board` |
| HUD & Stages | `case02.hud.{location,evidenceCounter,penlightOn,penlightOff}`, `case02.hud.stage.<s∈6>.{objective,question}` | `16` | `Case02Hud` (`R5.1`, `R5.2`) |
| Clock Labels | `case02.clock.{present,beat1,beat2,decision}` (`20:45`, `19:12`, `19:13`, `19:14`) | `4` | `Case02Hud`, `Case02Act3` (`R5.3`) |
| Prop Labels & Badge | `case02.label.OBJ_01..06.{name,action}`, `case02.simulatedBadge` | `13` | `Case02LabelBar`, overlays (`R18.4`) |
| `OBJ_01`–`OBJ_03` & Mantel SVGs | `case02.obj01.*` (`5`), `case02.obj02.*` (`7`: `$24,000` `19:31` + `$24,500` `19:39` = `$48,500` lighttable), `case02.obj03.*` (`6`: `portraitAlt` -> `MargaretEmilyPortraitArt`, `plaqueAlt` + `plaqueHeadline` + `plaqueSchoolLine` + `plaqueHonoreeLine` -> `RetirementPlaqueArt`, `mantelClockNote`) | `18` | `NotebookCloseup`, `InvoicesOverlay`, `MantelKeepsakeOverlay`, `MargaretPhone` |
| `OBJ_04` Multi-App & Forensic SVGs | `case02.obj04.*` (`25`: `digestPhotoAlt` -> `OhioDigestPhotoArt`, `BrowserDevToolsInspector` + `NEWS_ARTICLE_ORIGIN` + `MODAL_ONMOUSELEAVE_TRAP`, `TimelineSyncComparator` OS log + guide + `19:22:08` Privacy Curtain `Retirement_403b.pdf` / `CountyBank_Wire.pdf` + `privacyDiagramAlt` / `privacyStepLocalScreen` / `privacyStepCurtainMask` / `privacyStepBackgroundTransfer` -> `RemotePrivacyDiagramArt`, `SourceDiffTracer` + dissolved `"Westbridge Support LLC"`, plus context apps) | `25` | `MargaretComputer` |
| `OBJ_05` Portrait Phone Copy | `case02.obj05.*` (`9`: `19:14` `26m 18s` outgoing call + `CrossMatchWidget`, `19:52` County Bank SMS, `19:58` Emily call, voicemail, contacts, photos) | `9` | `MargaretPhone` |
| Evidence Cards | `case02.evidence.E1..E6.{title,summary}` | `12` | `Case02Journal`, `Case02ClueNotice`, `Case02Board` |
| Hypothesis Board | `case02.verdict.{REFUTED,SUPPORTED,INSUFFICIENT}`, `case02.hypothesis.H1..H3.{statement,summary}`, `case02.hypothesis.H2.chronologyLabel`, `case02.board.*` (`13`), `case02.timeline.1..5` | `28` | `Case02Board` (`R8.*`, `R9.*`) |
| 4-Tier Assistant Hints | `case02.hint.area.{OBJ_01,OBJ_02,OBJ_04,OBJ_05}`, `case02.hint.question.H1..H3`, `case02.hint.pairHighlight.H1..H3`, `case02.hint.guide.H1..H3`, `case02.hint.reconstruct` | `14` | `Case02HintPanel`, `Case02Board` (`R10.*`) |
| `ACT3` Margaret POV | `case02.act3.*` (`6`), `case02.pov.{CALL_POPUP,BOOKMARKED_SUPPORT,CALL_EMILY}.{label,reaction,explanation}` | `15` | `Case02Act3` (`R11.*`) |
| `ACT4` Notebook, 4 Pillars & Rule Card | `case02.debrief.*` (`16`, including `ruleCardStamp`, `ruleCardTitle`, and `ruleCardFooter` alongside `notebookNote`, `margaretLine`, `emilyLine`, `whatHappened`, `decisiveEvidence`, `whatRemainsUnknown`, `historicalDisclaimer`, `ruleCardTakeaway`, `ftcTitle`, `ftcDescription`, `fictionNote`, `simulatorHeading`, `simulatorClear`), `case02.debrief.rule.1..3` (`3`), `case02.pillar.<p∈4>.name` (`4`), `case02.pillarGrade.{NEEDS_ATTENTION,VERIFIED,EXEMPLARY}` (`3`), `case02.pillar.<p∈4>.<g∈3>` (`12`) | `38` | `Case02Debrief`, `exportCase02RuleCard` (`R12.*`) |

**Total `requiredCase02TextKeys`: `202` keys** (`CASE02_BRIEFING_KEYS`, `CASE02_OBJ03_KEYS`, `CASE02_OBJ04_KEYS`, and `CASE02_DEBRIEF_KEYS` export all SVG `aria-label`/step keys and Rule Card stamp/title/footer keys directly), every one required and audited in both `EN` and `VI`.

---

### 9. Zod 4 Schema & Canonical `Case02Data` (`src/cases/case02Schema.ts`, `case-02.ts`)

```ts
export const case02: Case02Data = {
  caseId: 'case_02',
  devTitle: 'Case #02: The Other End',
  presentTime: '20:45',
  preCallStartTime: '19:12',
  outgoingCallTime: '19:14',
  outgoingCallDuration: '26m 18s',
  remoteSessionTime: '19:22',
  remoteSessionExactTime: '19:22:08',
  fraudAlertSmsTime: '19:52',
  emilyCallTime: '19:58',
  lossAmountUsd: 48500,
  wireTransfers: [
    { id: 'WIRE_01', time: '19:31', amountUsd: 24000 },
    { id: 'WIRE_02', time: '19:39', amountUsd: 24500 },
  ],
  evidences: [
    { id: 'E1', sourceObjects: ['OBJ_04'], forensicTool: 'BrowserDevToolsInspector', pillarTag: 'originVerification' },
    { id: 'E2', sourceObjects: ['OBJ_04'], forensicTool: 'TimelineSyncComparator', pillarTag: 'originVerification' },
    { id: 'E3', sourceObjects: ['OBJ_01', 'OBJ_05'], forensicTool: 'CrossMatchWidget', pillarTag: 'sequenceReconstruction' },
    { id: 'E4', sourceObjects: ['OBJ_04'], forensicTool: 'TimelineSyncComparator', pillarTag: 'sequenceReconstruction' },
    { id: 'E5', sourceObjects: ['OBJ_02'], forensicTool: 'DocumentForensicsLighttable', pillarTag: 'sourceIndependence' },
    { id: 'E6', sourceObjects: ['OBJ_04'], forensicTool: 'SourceDiffTracer', pillarTag: 'epistemicRestraint' },
  ],
  hypotheses: [
    {
      id: 'H1',
      expectedVerdict: 'REFUTED',
      requiredEvidence: ['E1', 'E2'],
      requiresChronology: false,
    },
    {
      id: 'H2',
      expectedVerdict: 'SUPPORTED',
      requiredEvidence: ['E3', 'E4'],
      requiresChronology: true,
      expectedChronology: ['E3', 'E4'],
    },
    {
      id: 'H3',
      expectedVerdict: 'INSUFFICIENT',
      requiredEvidence: ['E5', 'E6'],
      requiresChronology: false,
    },
  ],
  povChoices: [
    { id: 'CALL_POPUP', easesAttention: false },
    { id: 'BOOKMARKED_SUPPORT', easesAttention: true },
    { id: 'CALL_EMILY', easesAttention: true },
  ],
  ftcResourceUrl: 'https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams',
};
```

#### Structural JSON Sample (`JSON.stringify(case02)` round-trip target for `P22`)

```json
{
  "caseId": "case_02",
  "devTitle": "Case #02: The Other End",
  "presentTime": "20:45",
  "preCallStartTime": "19:12",
  "outgoingCallTime": "19:14",
  "outgoingCallDuration": "26m 18s",
  "remoteSessionTime": "19:22",
  "remoteSessionExactTime": "19:22:08",
  "fraudAlertSmsTime": "19:52",
  "emilyCallTime": "19:58",
  "lossAmountUsd": 48500,
  "wireTransfers": [
    { "id": "WIRE_01", "time": "19:31", "amountUsd": 24000 },
    { "id": "WIRE_02", "time": "19:39", "amountUsd": 24500 }
  ],
  "evidences": [
    { "id": "E1", "sourceObjects": ["OBJ_04"], "forensicTool": "BrowserDevToolsInspector", "pillarTag": "originVerification" },
    { "id": "E2", "sourceObjects": ["OBJ_04"], "forensicTool": "TimelineSyncComparator", "pillarTag": "originVerification" },
    { "id": "E3", "sourceObjects": ["OBJ_01", "OBJ_05"], "forensicTool": "CrossMatchWidget", "pillarTag": "sequenceReconstruction" },
    { "id": "E4", "sourceObjects": ["OBJ_04"], "forensicTool": "TimelineSyncComparator", "pillarTag": "sequenceReconstruction" },
    { "id": "E5", "sourceObjects": ["OBJ_02"], "forensicTool": "DocumentForensicsLighttable", "pillarTag": "sourceIndependence" },
    { "id": "E6", "sourceObjects": ["OBJ_04"], "forensicTool": "SourceDiffTracer", "pillarTag": "epistemicRestraint" }
  ],
  "hypotheses": [
    { "id": "H1", "expectedVerdict": "REFUTED", "requiredEvidence": ["E1", "E2"], "requiresChronology": false },
    { "id": "H2", "expectedVerdict": "SUPPORTED", "requiredEvidence": ["E3", "E4"], "requiresChronology": true, "expectedChronology": ["E3", "E4"] },
    { "id": "H3", "expectedVerdict": "INSUFFICIENT", "requiredEvidence": ["E5", "E6"], "requiresChronology": false }
  ],
  "povChoices": [
    { "id": "CALL_POPUP", "easesAttention": false },
    { "id": "BOOKMARKED_SUPPORT", "easesAttention": true },
    { "id": "CALL_EMILY", "easesAttention": true }
  ],
  "ftcResourceUrl": "https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams"
}
```

---

### 10. Dual-Store Bridge & Composition Root Contract (`src/app/case02Bridge.ts`, `src/app/compose.ts`)

```ts
export type Case02ComposedSlice = {
  readonly store: Case02Store;
  readonly bridgeStore: EngineStore;
  readonly channel: InteractionChannel;
  readonly pressureWriter: PressureWriter;
};
```

In `composeApp` (`src/app/compose.ts`), once both `validateCaseData(case01, locales)` and `validateCase02Data(case02, { vi: case02Vi, en: case02En })` succeed:
1. Create `case02Store = createCase02Store(case02EngineResult.state)` and `case02BridgeStore = createCase02BridgeStore(store, case02Store)`.
2. Destructure `const { channel: case02Channel, writers: case02Writers } = createInteractionChannel(case02BridgeStore, port)` and expose `result.case02 = { store: case02Store, bridgeStore: case02BridgeStore, channel: case02Channel, pressureWriter: case02Writers.pressure }` so `Case02RoomSession` (`case-02-investigation-study`) and `createCase02PresentationContract` (`case-02-rewind-and-notebook`) share the single backing `pressureWriter` and `EffectLayer` channel without re-creating `InteractionChannel`.
3. Register audio cleanup on `case02Channel.onRunReset` and synchronize `language` and `reduceEffects` bidirectionally between `store` and `case02Store` behind a `syncingPrefs` boolean guard (`R15.1`–`R15.3`).

---

## Correctness Properties

*Every property is tested via `@fast-check/vitest` (`numRuns >= 100`) under `src/engine/case02/props/`, tagged `// Feature: case-02-the-other-end, Property N: <title>`.*

### Property 1: Evidence collection idempotency, canonical `'E1'`..`'E6'` ordering, and at-most-once event emission
For any `Case02Action` sequence starting from a `Fresh_Active_Run`, `active.collectedEvidence` contains zero duplicates, is sorted in canonical `'E1'`..`'E6'` order (`length <= 6`), `getCase02HudHeader(state)?.foundCount` (in `ACT1`/`ACT2`) equals `active.collectedEvidence.length`, `EVIDENCE_COLLECTED` is emitted at most once per `evidenceId` per `runId`, and repeating an already-recorded `ACT1` inspection action leaves `state` `Object.is`-identical and emits `[]`.
**Validates: Requirements R2.3, R5.1, R6.11**

### Property 2: `E1` `BrowserDevToolsInspector` 3-part gate and permutation invariance
Within any single Run, `'E1'` belongs to `active.collectedEvidence` if and only if `active.e1AlertTabOpened === true` AND `active.e1DomFlags` equals `['NEWS_ARTICLE_ORIGIN', 'MODAL_ONMOUSELEAVE_TRAP']`, regardless of which of the `6` action orders (`INSPECT_SAVED_ALERT_TAB`, `FLAG_E1_DOM_ANOMALY('NEWS_ARTICLE_ORIGIN')`, `FLAG_E1_DOM_ANOMALY('MODAL_ONMOUSELEAVE_TRAP')`) was dispatched.
**Validates: Requirements R6.1, R6.2, R6.3**

### Property 3: `E2` `TimelineSyncComparator` dual-verification gate and composite equivalence
Within any single Run, `'E2'` belongs to `active.collectedEvidence` if and only if both `active.e2SecurityCompared` and `active.e2GuideChecked` are `true`, whether reached via `CHECK_OS_SECURITY_LOG` + `CHECK_OFFICIAL_SUPPORT_GUIDE` in either order or via `COMPARE_SECURITY_AND_GUIDE`, and never when only one sub-check is `true`.
**Validates: Requirements R6.4, R6.5, R6.6**

### Property 4: Bidirectional pairing for `E3` (`CrossMatchWidget`) and `E6` (`SourceDiffTracer` + Registry)
Within any single Run, `'E3'` belongs to `active.collectedEvidence` iff `active.notebookChecked && active.callLogChecked` (in either order, never when only one is `true`), and `'E6'` belongs to `active.collectedEvidence` iff `active.articleSourceTraced && active.sameNameChecked` (in either order, never when only one is `true`).
**Validates: Requirements R6.7, R6.10**

### Property 5: Decorative `OBJ_03` non-gating invariant
No `Case02Action` targets `'OBJ_03'`, every `Evidence_Card` `E1`–`E6`, `Hypothesis_Card` `H1`–`H3`, `'ACT3'`, and `'ACT4'` is reachable without `'OBJ_03'`, and `getCase02CurrentHint(state)` never names `'OBJ_03'` or `'OBJ_06'`.
**Validates: Requirements R6.12, R10.1**

### Property 6: One-shot `C2_SCARE_01`–`C2_SCARE_06` emission and unique `{ runId, seq }` `EventId`s
Across any `Case02Action` sequence within a Run, each of `C2_SCARE_01`–`C2_SCARE_06` is emitted at most once, fires only on the exact transition specified in `R7.1`–`R7.6`, matches membership in `active.playedScares`, and every emitted `Case02Event` carries `id.runId === active.runId` with `id.seq` strictly increasing `0, 1, 2, ...` without gaps or duplicates.
**Validates: Requirements R2.6, R7.1, R7.2, R7.3, R7.4, R7.5, R7.6, R7.7**

### Property 7: Three-verdict hypothesis resolution and raw unknown-ID vs valid duplicate separation
In `'ACT2'`, any `SUBMIT_HYPOTHESIS` naming an unknown `hypothesisId`, an unknown `verdict`, or any entry in `evidenceIds` / non-`null` `chronology` outside `CASE02_EVIDENCE_IDS` (`'E1'`..`'E6'`, checked before deduplication) returns `{ state, events: [] }` with `Object.is(next, state) === true` and `wrongAttempts` unchanged; whereas for valid `E1`–`E6` IDs on unsolved `H1`/`H2`/`H3` (other than `H3 + SUPPORTED`), duplicate entries, uncollected entries, or mismatched sets leave the hypothesis unsolved with `lastFeedback === 'WRONG_EVIDENCE'` and `wrongAttempts` incremented by `1`.
**Validates: Requirements R2.3, R8.2, R8.5, R8.6**

### Property 8: `H2` `19:14 -> 19:22` chronology enforcement
In `'ACT2'` with `'E3'` and `'E4'` collected and `'H2'` unsolved, `SUBMIT_HYPOTHESIS` for `'H2'` with `verdict: 'SUPPORTED'` and `evidenceIds: ['E3','E4']` (or `['E4','E3']`) solves `'H2'` iff `chronology` equals `['E3', 'E4']`; submitting `chronology: ['E4', 'E3']` or missing slots leaves `'H2'` unsolved, sets `lastFeedback = 'WRONG_ORDER'`, increments `wrongAttempts` and `h2WrongAttempts`, and latches `h2ChronologyReversed = true`.
**Validates: Requirements R8.5, R8.6**

### Property 9: `H3` `SUPPORTED` single-source callout, `C2_SCARE_05` once, and zero clue/hypothesis loss
For any `'ACT2'` state where `'H3'` is unsolved and `SUBMIT_HYPOTHESIS` passes `R8.2` with `hypothesisId: 'H3'` and `verdict: 'SUPPORTED'`, `dispatchCase02` sets `h3SingleSourceCalloutVisible = true`, `lastFeedback = 'H3_SINGLE_SOURCE'`, and `h3SingleSourceTriggered = true`, emits `C2_SCARE_05` on the first such attempt only, preserves `collectedEvidence`, `solvedHypotheses`, and all `Inspection_Marks` unchanged, and clears `h3SingleSourceCalloutVisible` and `lastFeedback` cleanly on `DISMISS_H3_CALLOUT`.
**Validates: Requirements R7.5, R8.3, R8.4, R8.7**

### Property 10: Six-permutation solve invariance and `Causal_Timeline` / Reconstruct gate
Solving `(H1, H2, H3)` in any of the `6` permutation orders (interleaved with arbitrary board closes/reopens) yields `solvedHypotheses === ['H1', 'H2', 'H3']` (`getCase02SolvedHypotheses(state)` across `ACT1`–`ACT4`), keeps `active.phase === 'ACT2'`, exposes the fixed 5-step `Causal_Timeline`, and sets `reconstructAvailable === !active.rewindHappened` (and `false` whenever `solvedHypotheses.length < 3`).
**Validates: Requirements R8.7, R8.8, R9.1, R9.2**

### Property 11: `ACT1 <-> ACT2` board open/close round-trip preserves investigation and deduction state
From any `'ACT1'` state with `restartConfirmationVisible === false`, appending `k >= 1` pairs of `OPEN_CASE02_BOARD` + `CLOSE_CASE02_BOARD` returns `active` to `'ACT1'` with all 10 `Inspection_Marks`, `collectedEvidence`, `solvedHypotheses`, wrong-attempt counters, and `h3SingleSourceCalloutVisible` identical to before opening.
**Validates: Requirements R4.7, R8.7, R9.3**

### Property 12: Reconstruct transition happens at most once per Run and clears `currentHint`
Across any `Case02Action` sequence within a Run, `PRESS_CASE02_RECONSTRUCT` succeeds at most once, transitions `'ACT2' -> 'ACT3'` (`act3Step = 'BEAT_1'`, `decisionPresented = false`, `attentionActive = true`), clears `currentHint` to `null`, and emits `CASE02_RECONSTRUCTED` followed by `C2_SCARE_06` at most once.
**Validates: Requirements R7.6, R9.4, R9.5, R10.7**

### Property 13: Player-paced 4-beat `ACT3` progression and `DECISION` choice step
Within `'ACT3'`, `act3Step` moves `'BEAT_1' -> 'BEAT_2' -> 'DECISION'` exclusively via `ADVANCE_CASE02_ACT3`, `getCase02Act3View(state)?.choices` is non-empty iff `act3Step === 'DECISION'`, `REPORT_CASE02_DECISION_PRESENTED` idempotently marks `decisionPresented = true` in `'DECISION'`, and any `CHOOSE_CASE02_POV` dispatched outside `'DECISION'` leaves `state` unchanged.
**Validates: Requirements R11.1, R11.2, R11.3, R11.4, R11.5, R11.6**

### Property 14: Immutable `primaryPovChoice`, `OUTCOME` mutual exclusion, and `attentionActive` easing
The first valid `CHOOSE_CASE02_POV` in `'DECISION'` permanently records `primaryPovChoice`, moves `act3Step` to `'OUTCOME'` (setting `choices` to `[]` and `chosenPov` to `primaryPovChoice`), sets `attentionActive` (`isCase02AttentionAlertActive(state)`) to `true` for `'CALL_POPUP'` and `false` for `'BOOKMARKED_SUPPORT'` / `'CALL_EMILY'`, ignores all subsequent `CHOOSE_CASE02_POV` / `ADVANCE_CASE02_ACT3` dispatches, and sets `attentionActive = false` upon `PROCEED_TO_CASE02_DEBRIEF`.
**Validates: Requirements R11.5, R11.6, R11.7**

### Property 15: No `ACT4` debrief without a recorded `primaryPovChoice`
For any `Case02Action` sequence containing no valid `CHOOSE_CASE02_POV` in `'DECISION'`, `active.primaryPovChoice` remains `null`, `getCase02Act3View(state)?.chosenPov` remains `null`, and `active.phase` never reaches `'ACT4'`.
**Validates: Requirements R4.8, R11.5, R11.6, R11.7**

### Property 16: 4-Pillar Epistemic Review determinism, `hintCount` independence, and all 12 pairs reachable
Two runs reaching `'ACT4'` with equal `Case02EpistemicFacts` produce identical `getCase02PillarReview(state)` (`debrief.pillarReviews`) items regardless of action order or `REQUEST_CASE02_HINT` count; all `12` `(pillarId, tier)` pairs are reachable via valid action sequences; and zero Case #01 `scoreDelta` or skill formulas appear anywhere in `pillars.ts`.
**Validates: Requirements R4.9, R10.6, R12.1, R12.2**

### Property 17: `ACT4` *The Notebook* stability and inline `19:14` simulator isolation
For any `'ACT4'` state and any sequence of `PREVIEW_CASE02_DEBRIEF_CHOICE` actions, `debriefPreviewChoice` holds only `null` or one of the `2` non-chosen `Case02PovChoice`s, while `primaryPovChoice`, `getCase02PillarReview(state)` (`debrief.pillarReviews`), `collectedEvidence`, `solvedHypotheses`, `runId`, and `prefs` remain completely invariant.
**Validates: Requirements R12.1, R12.2, R12.3**

### Property 18: Assistant hint validity, 4-tier monotonic deduction progression, and clear-only transitions
In every state of every sequence: (a) an exposed `currentHint` is valid for that state (`ACT1`/`ACT2` only, targeting an unfinished `OBJ_01`/`02`/`04`/`05` or unsolved `H1`–`H3` or `RECONSTRUCT_POINTER`); (b) across `REQUEST_CASE02_HINT` calls targeting the same unsolved hypothesis once all `6` clues are collected, `Case02DeductionHintOrdinal` (`QUESTION = 1 < PAIR_HIGHLIGHT = 2 < FULL_GUIDE = 3`) is monotonically non-decreasing; and (c) `currentHint` changes to a non-`null` value ONLY on `REQUEST_CASE02_HINT` (every other change clears it to `null`).
**Validates: Requirements R10.1, R10.2, R10.3, R10.4, R10.5, R10.6, R10.7**

### Property 19: Pure reducer determinism and live `Language` / `Reduce_Effects` preference invariance
For any initial preferences and any `Case02Action` sequence `S`, two fresh engines folded over `S` produce deeply equal `{ state, events }` (including `runId` and `seq`); furthermore, inserting arbitrary `SET_CASE02_LANGUAGE` and `SET_CASE02_REDUCE_EFFECTS` actions anywhere into `S` leaves `state.active` and the emitted `Case02Event` list (including `C2_SCARE_01`–`C2_SCARE_06`) identical.
**Validates: Requirements R2.4, R2.5, R3.2, R3.3, R3.4**

### Property 20: Restart confirmation guard, `REQUEST -> CANCEL` round-trip, clean reset, and Case #01 isolation
In `'ACT1'`–`'ACT3'` (when not confirming), `REQUEST_CASE02_RESTART` + arbitrary non-confirm/non-cancel gameplay actions + `CANCEL_CASE02_RESTART` restores `state.active` identically; `CONFIRM_CASE02_RESTART`, `RESTART_CASE02_PLAY_AGAIN`, and `EXIT_CASE_02_TO_BOARD` reset every `active` field to `freshCase02Active` with strictly greater `runId` and `nextSeq === 0` while preserving `prefs`; and zero `Case02Action` sequences on `composeApp()` ever mutate Case #01 `store.getState().run`.
**Validates: Requirements R3.6, R4.9, R13.1, R13.2, R13.3, R13.4, R13.5, R13.6**

### Property 21: `Case02Store` reducer-oracle equivalence, listener snapshot discipline, and zero stale-run events
For any interleaved command program of `dispatch`, `subscribe`, `subscribeEvents`, mid-round `unsubscribe`, and re-entrant `dispatch` on `createCase02Store`, `store.getState()` matches `dispatchCase02` folded in FIFO order both inside each listener and after queue drain, no-ops notify nobody, unsubscribed listeners receive zero further calls, and post-Restart listeners never receive an older `runId`.
**Validates: Requirements R14.1, R14.2, R14.3, R14.4, R14.5**

### Property 22: Selector `Unavailable_Result` contract, zero-`.run` AST invariant, and `Case02_Schema` mutations
Across all reachable `Case02State`s, every phase-scoped Selector returns its exact `Unavailable_Result` outside its valid phase/condition (`getCase02InspectionMarks` is `null` outside `'ACT1'`); zero `.run` properties exist on Case #02 state/actions/events/views; and `validateCase02Data` round-trips JSON while rejecting every single-field mutation (bad `caseId`, wire sum `!= 48500`, misordered timestamps, duplicate/missing IDs, bad FTC URL, missing/empty/non-NFC/`TODO`/`lorem ipsum` locale entry) naming the offending path or `<lang>:<key>`.
**Validates: Requirements R1.1, R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R1.8, R1.9, R1.10, R2.9, R16.1, R16.2, R17.1, R17.2, R18.1, R18.2**

---

## Error Handling

| Condition | Deterministic Engine / Validator Behavior |
|---|---|
| `validateCase02Data` fails (malformed `Case02Data`, wire sum `!= 48500`, bad timestamp order, bad FTC URL, or missing/placeholder `EN`/`VI` key) | Returns `{ ok: false, issues }` with exact `path` or `<lang>:<key>`; `createCase02Engine` returns `{ ok: false, error: { kind: 'INVALID_CASE_DATA', issues } }`; `composeApp` returns `{ ok: false, issues }` and mounts `ErrorScreen` with zero stores or channels created (`R1.10`, `R15.1`). |
| Out-of-phase `Case02Action`, already-solved `hypothesisId`, out-of-step `CHOOSE_CASE02_POV` (`act3Step !== 'DECISION'` or `primaryPovChoice !== null`), or unknown raw ID (`hypothesisId`, `verdict`, `anomaly`, `choice`, or any entry in `evidenceIds` / non-`null` `chronology` outside `E1`–`E6`) | Pure no-op: returns `{ state, events: [] }` with `Object.is(next, state) === true` and `wrongAttempts` unchanged (`R2.3`, `R8.2`, `R11.6`). |
| Valid-ID `SUBMIT_HYPOTHESIS` in `'ACT2'` for unsolved `'H3'` with `verdict: 'SUPPORTED'` | Non-punitive misconception recovery: sets `h3SingleSourceCalloutVisible = true`, `lastFeedback = 'H3_SINGLE_SOURCE'`, `h3SingleSourceTriggered = true`, increments `wrongAttempts` & `h3WrongAttempts`, emits `C2_SCARE_05` once per Run, and preserves 100% of clues and solved hypotheses (`R7.5`, `R8.3`). |
| Valid-ID `SUBMIT_HYPOTHESIS` in `'ACT2'` with duplicate, uncollected, or wrong-set `evidenceIds`, wrong `verdict`, or reversed `H2` `chronology` | Increments `wrongAttempts` (and hypothesis-specific counter / `h2ChronologyReversed`), sets `h3SingleSourceCalloutVisible = false`, and sets `lastFeedback` to `'WRONG_EVIDENCE'`, `'WRONG_VERDICT'`, or `'WRONG_ORDER'` without losing clues (`R8.5`, `R8.7`). |
| Gameplay action dispatched while `restartConfirmationVisible === true` | Blocked by reducer stage 2; only `CONFIRM_CASE02_RESTART`, `CANCEL_CASE02_RESTART`, and preference actions take effect (`R13.2`). |
| Bidirectional preference sync between `store` and `case02Store` | Guarded by `syncingPrefs` boolean + equality pre-check in `composeApp`, terminating in 1 hop (`R15.2`). |

---

## Testing Strategy

All checks in this spec execute in Node via Vitest, TypeScript, and ESLint (**zero Playwright `--headed` and zero Win32 OS pointer lock**):

1. **Static Boundary & AST Checks:**
   - `src/engine/case02/boundary.test.ts`: ESLint `lintText` check verifying `src/engine/case02/*.ts` rejects `react`, `three`, `src/cases`, `src/locales`, `src/interaction`, `src/presentation`, `src/world`, `src/ui`, `window`, `Date`, `performance`, `Math.random`, and timers.
   - `src/ui/selectors-only.test.ts` + property/static check asserting zero `.run` properties across all Case #02 types, state snapshots, actions, events, and selector views.
2. **Generators & Reach Helpers (`src/engine/case02/__fixtures__/{arbitraries,reach}.ts`):**
   - `case02ActionArb` spanning all 30 action shapes (including unknown IDs, duplicate `evidenceIds`, reversed `chronology`, premature `CHOOSE_CASE02_POV`, and interleaved preference toggles).
   - `reachCase02Act1()`, `reachCase02AllEvidence()`, `reachCase02Act3Decision(presented)`, `reachCase02Act4(options)`, and `case02MutationArb` (16 schema/locale mutation kinds).
3. **22 Fast-Check Property Suites + Spec Coverage Gate:**
   - `src/engine/case02/props/p01..p22-*.test.ts` (`numRuns >= 100`), verified for completeness by `src/engine/case02/spec-coverage.test.ts` (asserting each tag `// Feature: case-02-the-other-end, Property N:` for `N = 1..22` appears exactly once).
4. **Schema, Locale Parity, Key-Exposure Walk, & Bridge Tests:**
   - `src/cases/case-02.test.ts`, `src/locales/case02.test.ts`, `src/engine/case02/key-exposure.test.ts`, `src/app/case02Bridge.test.ts`, and `src/app/compose.test.ts`.
