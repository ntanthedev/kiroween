# Design Document: Case #02 — The Other End (`case-02-the-other-end`)

## Overview

`case-02-the-other-end` delivers the pure deterministic engine, structural schema, bilingual locale dictionaries, and dual-store composition seam for **Case #02: The Other End** (*Hồ sơ #02 — Đầu dây bên kia*) alongside **Case #01: The Torn Passbook**, without modifying any Case #01 engine file (`src/engine/*.ts`, `src/engine/handlers/*`, `src/engine/props/*`), Case #01 schema/data (`src/cases/{case-01,schema,crossref,validate}.ts`), Case #01 dictionaries (`src/locales/{vi,en,ui.vi,ui.en}.ts`), or Case #01 specs.

It comprises four narrow modules:

1. **`src/engine/case02/`** — Plain deterministic TypeScript engine (`types.ts`, `actions.ts`, `state.ts`, `hints.ts`, `reducer.ts`, `selectors.ts`, `store.ts`, `textkeys.ts`, `index.ts`). Obeys `eslint.config.js` `engineBoundary` (zero React, Three.js, DOM, Node built-ins, timers, `Date`, `Math.random`, or imports from `src/cases`, `src/locales`, `src/world`, `src/ui`) and exposes zero `.run` property names anywhere (`state.active` replaces `state.run`, keeping `src/ui/selectors-only.test.ts` green).
2. **`src/cases/`** — `case02Schema.ts`, `validateCase02.ts`, and `case-02.ts` (re-exported from `src/cases/index.ts`), validating structural invariants (`caseId: 'case_02'`, `lossAmountUsd: 48500`, `outgoingCallTime: '19:14'`, `remoteSessionTime: '19:22'`, `E1`–`E6`, `H1`–`H3`, 3 `POV_Choice`s, verified `https` FTC URL) and full `EN`/`VI` locale key coverage.
3. **`src/locales/`** — `case02.en.ts` and `case02.vi.ts`, wired into `src/locales/ui.ts`'s `t(language, key, vars)` lookup chain (`uiDictionaries -> engineDictionaries -> case02Dictionaries`) with zero collisions against Case #01 keys.
4. **`src/app/case02Bridge.ts` & `src/app/compose.ts`** — Validates both cases at startup, instantiates `case02Store` + `case02BridgeStore` + `case02Channel`, and synchronizes `language` (default `'EN'`) and `reduceEffects` (`false`) bidirectionally behind a re-entrancy guard.

### Decisions Recorded

| Decision | Closes | Rationale |
|---|---|---|
| Fresh session default is `language: 'EN'`, `reduceEffects: false`, `case02Finished: false`. | `R3.1`, `R3.6` | Matches `src/engine/state.ts` (`701ab88`) so both stores start in `'EN'` with zero initial mismatch. |
| Active playthrough slice is named `state.active` (`Case02ActiveState`), never `run`. | `R2.9` | `src/ui/selectors-only.test.ts` flags any `.run` or `['run']` property read across `src/ui` and `src/world`, regardless of receiver type. |
| `E3` (`OBJ_01` + `OBJ_05`) and `E6` (`TRACE_PUBLIC_ARTICLES` + `CHECK_SAME_NAME_BUSINESS`) unlock via orthogonal boolean marks in `Case02ActiveState`. | `R5.3`–`R5.5`, `R5.8`–`R5.10`, `P2` | Guarantees order-independent collection and clean `ACT1` UI persistence on overlay close/reopen. |
| `OBJ_03` (Fireplace Mantel portrait, `"34 Years — Maple Grove Elementary"` plaque, mantel clock) dispatches zero engine actions and is skipped by `computeCase02Hint`. | `R5.12`, `R8.1` | Preserves the brief's rule that everyday life details never gate progression. |
| Submitting `H3` with `verdict === 'SUPPORTED'` is intercepted before generic verdict mismatch to expose `h3SingleSourceCalloutVisible = true` and `lastFeedback = 'H3_SINGLE_SOURCE'`. | `R7.3`, `P4` | Directly teaches why two articles reprinting `"According to the announcement..."` count as one source, whether or not the player already linked `E5 + E6`. |
| Case #01's `src/engine/catalog.ts` stays untouched; dual-case unlock (`case_02` `'UNLOCKED'`, `case_03` `'COMING_SOON'` iff `case01Finished \|\| case02Finished`) lives at the `CaseSelect` / composition layer when `case02Store` is supplied. | `R4.1`–`R4.4` | Keeps Case #01 property test `p29-case-status.test.ts` and `CaseSelect.test.tsx` 100% green without editing Case #01 engine rules. |

---

## Architecture

### Module Dependency & Dual-Store Composition

```mermaid
flowchart LR
  subgraph c01["src/engine (Case #01 - unmodified)"]
    E1["EngineStore + Case #01 Selectors"]
  end
  subgraph c02["src/engine/case02 (Pure TS - zero DOM/React/Three)"]
    E2["Case02Store + dispatchCase02 + Selectors + requiredCase02TextKeys"]
  end
  subgraph cases["src/cases"]
    CS["case-02.ts + case02Schema.ts + validateCase02.ts"]
  end
  subgraph locales["src/locales"]
    LC["case02.en.ts + case02.vi.ts + ui.ts t()"]
  end
  subgraph inter["src/interaction"]
    IC["createInteractionChannel"]
  end
  subgraph app["src/app (Composition Root)"]
    BR["case02Bridge.ts + compose.ts"]
  end
  W["src/world/case02"]
  U["src/ui/case02"]

  CS --> c02
  CS --> locales
  IC --> c01
  W --> c02
  W --> inter
  U --> c02
  U --> inter
  U --> locales
  BR --> c01
  BR --> c02
  BR --> CS
  BR --> locales
  BR --> inter
  BR --> W
  BR --> U
```

### Pure Dispatch & Notification Cycle

```mermaid
flowchart LR
  CALLER["src/world/case02 or src/ui/case02"] -->|"Case02Action"| STORE["Case02Store.dispatch (FIFO queue)"]
  STORE -->|"pure total call"| RED["dispatchCase02(committed, action)"]
  RED -->|"next === committed"| NOOP["0 notifications"]
  RED -->|"next !== committed"| COMMIT["Commit next state"]
  COMMIT --> SL["Snapshot State_Listeners"]
  SL --> EL["Snapshot Event_Listeners (runId, seq)"]
  COMMIT -->|"Read-only Selectors"| CALLER
```

### Case #02 Lifecycle & `ACT3` Step State Machine

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> CASE_BRIEFING: SELECT_CASE_02
  CASE_BRIEFING --> IDLE: EXIT_CASE_02_TO_BOARD
  CASE_BRIEFING --> ACT1: ACCEPT_CASE_02
  ACT1 --> ACT2: OPEN_CASE02_BOARD
  ACT2 --> ACT1: CLOSE_CASE02_BOARD
  ACT2 --> ACT3: PRESS_CASE02_RECONSTRUCT
  ACT3 --> ACT4: PROCEED_TO_CASE02_DEBRIEF

  ACT4 --> CASE_BRIEFING: RESTART_CASE02_PLAY_AGAIN
  ACT4 --> IDLE: EXIT_CASE_02_TO_BOARD
  ACT1 --> CASE_BRIEFING: CONFIRM_CASE02_RESTART
  ACT2 --> CASE_BRIEFING: CONFIRM_CASE02_RESTART
  ACT3 --> CASE_BRIEFING: CONFIRM_CASE02_RESTART

  state ACT3 {
    [*] --> BEAT_1
    BEAT_1 --> BEAT_2: ADVANCE_CASE02_ACT3
    BEAT_2 --> DECISION: ADVANCE_CASE02_ACT3
    DECISION --> OUTCOME: CHOOSE_CASE02_POV
  }
```

---

## Components and Interfaces

### 1. Core IDs & Structural `Case02Data` (`src/engine/case02/types.ts`)

```ts
export const CASE02_ID = 'case_02' as const;
export const CASE02_EVIDENCE_IDS = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6'] as const;
export type Case02EvidenceId = (typeof CASE02_EVIDENCE_IDS)[number];

export const CASE02_HYPOTHESIS_IDS = ['H1', 'H2', 'H3'] as const;
export type Case02HypothesisId = (typeof CASE02_HYPOTHESIS_IDS)[number];

export const CASE02_VERDICTS = ['REFUTED', 'SUPPORTED', 'INSUFFICIENT'] as const;
export type Case02Verdict = (typeof CASE02_VERDICTS)[number];

export const CASE02_POV_CHOICES = ['CALL_POPUP', 'BOOKMARKED_SUPPORT', 'CALL_EMILY'] as const;
export type Case02PovChoice = (typeof CASE02_POV_CHOICES)[number];

export const CASE02_ACT3_STEPS = ['BEAT_1', 'BEAT_2', 'DECISION', 'OUTCOME'] as const;
export type Case02Act3Step = (typeof CASE02_ACT3_STEPS)[number];

export const CASE02_OBJ_IDS = ['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05'] as const;
export type Case02ObjId = (typeof CASE02_OBJ_IDS)[number];

export const CASE02_LANGUAGES = ['VI', 'EN'] as const;
export type Case02Language = (typeof CASE02_LANGUAGES)[number];

export type Case02LifecyclePhase = 'IDLE' | 'CASE_BRIEFING' | 'ACT1' | 'ACT2' | 'ACT3' | 'ACT4';
export type Case02EnginePhase = 'CASE_SELECT' | 'CASE_BRIEFING' | 'ACT1' | 'ACT2' | 'ACT3' | 'ACT4';

export type Case02EvidenceSpec = {
  readonly id: Case02EvidenceId;
  readonly sourceObjects: readonly Case02ObjId[];
};

export type Case02HypothesisSpec = {
  readonly id: Case02HypothesisId;
  readonly expectedVerdict: Case02Verdict;
  readonly requiredEvidence: readonly Case02EvidenceId[];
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
  readonly lossAmountUsd: number;        // 48500
  readonly outgoingCallTime: string;     // '19:14'
  readonly remoteSessionTime: string;    // '19:22'
  readonly evidences: readonly Case02EvidenceSpec[];
  readonly hypotheses: readonly Case02HypothesisSpec[];
  readonly povChoices: readonly Case02PovChoiceSpec[];
  readonly ftcResourceUrl: string;
};
```

### 2. State Model & `createCase02Engine` (`src/engine/case02/state.ts`)

```ts
export type Case02Preferences = {
  language: Case02Language;   // Default 'EN' on fresh session (R3.1)
  reduceEffects: boolean;     // Default false
  case02Finished: boolean;    // Set true when entering ACT4 (R3.4)
};

export type Case02BoardFeedback =
  | 'WRONG_EVIDENCE'
  | 'WRONG_VERDICT'
  | 'WRONG_ORDER'
  | 'H3_SINGLE_SOURCE';

export type Case02Hint =
  | { tier: 'AREA'; object: Case02ObjId }
  | { tier: 'HYPOTHESIS_QUESTION'; hypothesisId: Case02HypothesisId }
  | {
      tier: 'HYPOTHESIS_GUIDE';
      hypothesisId: Case02HypothesisId;
      evidenceIds: readonly Case02EvidenceId[];
      verdict: Case02Verdict;
    }
  | { tier: 'RECONSTRUCT_POINTER' };

export type Case02IdSet<T extends string> = readonly T[];

export type Case02ActiveState = {
  runId: number;              // Starts at 1000; increments monotonically via nextRunId
  nextSeq: number;            // Per-run event sequence counter (starts at 0)
  phase: Case02LifecyclePhase;

  // ACT1 sub-checks & collected evidence
  notebookChecked: boolean;         // OBJ_01 spiral planner ("Daniel — Westbridge Support")
  callLogChecked: boolean;          // OBJ_05 19:14 (26m 18s) outgoing call
  articleSourceTraced: boolean;     // OBJ_04 Shared-Source Diff ("According to the announcement...")
  sameNameChecked: boolean;         // OBJ_04 Business Registry lookup
  collectedEvidence: Case02IdSet<Case02EvidenceId>;

  // ACT2 3-verdict Hypothesis Board
  solvedHypotheses: Case02IdSet<Case02HypothesisId>;
  h3SingleSourceCalloutVisible: boolean;
  lastFeedback: Case02BoardFeedback | null;
  wrongAttempts: number;
  rewindHappened: boolean;

  // Assistant hints
  hintCount: number;
  currentHint: Case02Hint | null;

  // ACT3 Margaret 19:12–19:14 POV
  act3Step: Case02Act3Step | null;
  primaryPovChoice: Case02PovChoice | null;
  attentionActive: boolean;

  // ACT4 The Notebook Debrief inline simulator
  debriefPreviewChoice: Case02PovChoice | null;

  // Shared Pause / Restart modal
  restartConfirmationVisible: boolean;
};

export type Case02State = {
  prefs: Case02Preferences;
  nextRunId: number;          // Starts at 1001
  caseData: Case02Data;       // Deep-frozen field-by-field copy
  active: Case02ActiveState;  // NEVER named `run` (R2.9)
};
```

### 3. Action Alphabet & Events (`src/engine/case02/actions.ts`, `reducer.ts`)

```ts
export type Case02Action =
  // Lifecycle & Board Navigation
  | { type: 'SELECT_CASE_02' }
  | { type: 'ACCEPT_CASE_02' }
  | { type: 'EXIT_CASE_02_TO_BOARD' }
  | { type: 'OPEN_CASE02_BOARD' }
  | { type: 'CLOSE_CASE02_BOARD' }
  // ACT1 Multi-App Forensic Inspections
  | { type: 'INSPECT_SAVED_ALERT_TAB' }          // OBJ_04 Browser + HTML Source Inspector -> E1
  | { type: 'COMPARE_SECURITY_AND_GUIDE' }       // OBJ_04 Event Viewer + Official Guide -> E2
  | { type: 'CHECK_NOTEBOOK_ENTRY' }             // OBJ_01 Spiral Planner -> notebookChecked (+ E3 if callLogChecked)
  | { type: 'CHECK_OUTGOING_CALL' }              // OBJ_05 19:14 (26m 18s) Call -> callLogChecked (+ E3 if notebookChecked)
  | { type: 'INSPECT_SESSION_LOG' }              // OBJ_04 Remote Support Audit Log 19:22:08 -> E4
  | { type: 'INSPECT_INVOICES' }                 // OBJ_02 $48,500 Invoices & Redacted Statements -> E5
  | { type: 'TRACE_PUBLIC_ARTICLES' }            // OBJ_04 Shared-Source Diff -> articleSourceTraced (+ E6 if sameNameChecked)
  | { type: 'CHECK_SAME_NAME_BUSINESS' }         // OBJ_04 Business Registry -> sameNameChecked (+ E6 if articleSourceTraced)
  // ACT2 Hypothesis Board
  | {
      type: 'SUBMIT_HYPOTHESIS';
      hypothesisId: string;
      verdict: string;
      evidenceIds: readonly string[];
      chronology?: readonly [string | null, string | null];
    }
  | { type: 'DISMISS_H3_CALLOUT' }
  | { type: 'PRESS_CASE02_RECONSTRUCT' }
  // ACT3 Margaret POV (19:12 -> 19:13 -> 19:14)
  | { type: 'ADVANCE_CASE02_ACT3' }
  | { type: 'CHOOSE_CASE02_POV'; choice: Case02PovChoice }
  | { type: 'PROCEED_TO_CASE02_DEBRIEF' }
  // ACT4 The Notebook Debrief
  | { type: 'PREVIEW_CASE02_DEBRIEF_CHOICE'; choice: Case02PovChoice | null }
  // Hints, Restart & Preferences
  | { type: 'REQUEST_CASE02_HINT' }
  | { type: 'RESTART_CASE02_PLAY_AGAIN' }
  | { type: 'REQUEST_CASE02_RESTART' }
  | { type: 'CONFIRM_CASE02_RESTART' }
  | { type: 'CANCEL_CASE02_RESTART' }
  | { type: 'SET_CASE02_LANGUAGE'; language: Case02Language }
  | { type: 'SET_CASE02_REDUCE_EFFECTS'; on: boolean };

export type Case02EventId = { runId: number; seq: number };
export type Case02Event =
  | { kind: 'EVIDENCE_COLLECTED'; evidenceId: Case02EvidenceId; id: Case02EventId }
  | { kind: 'CASE02_RECONSTRUCTED'; id: Case02EventId };
```

**Reducer routing order (`dispatchCase02`):**
1. **Preferences (`SET_CASE02_LANGUAGE`, `SET_CASE02_REDUCE_EFFECTS`):** Handled in any phase (even under `restartConfirmationVisible`); updates `prefs` only, emits `[]`.
2. **Restart Confirmation Modal Guard:** While `active.restartConfirmationVisible === true`, only `CONFIRM_CASE02_RESTART` (`-> CASE_BRIEFING`, `nextRunId++`) and `CANCEL_CASE02_RESTART` (`restartConfirmationVisible = false`) take effect; all other actions return `{ state, events: [] }`.
3. **Restart & Exit Routing:** `REQUEST_CASE02_RESTART` (`ACT1`–`ACT3` -> `restartConfirmationVisible = true`), `RESTART_CASE02_PLAY_AGAIN` (`ACT4` -> fresh `CASE_BRIEFING`), `EXIT_CASE_02_TO_BOARD` (`CASE_BRIEFING | ACT4` -> fresh `IDLE`).
4. **Phase Handler (`IDLE`, `CASE_BRIEFING`, `ACT1`, `ACT2`, `ACT3`, `ACT4`):** Pure phase transition + event emission stamped from `active.nextSeq`.
5. **Stale Hint Clearing (`maybeClearCase02Hint`):** Clears `currentHint` to `null` if its target `AREA` object or `HYPOTHESIS_*` is now complete or `rewindHappened` became `true`.
6. **`case02Finished` latch:** Sets `prefs.case02Finished = true` upon entering `'ACT4'`.

### 4. Selectors Contract (`src/engine/case02/selectors.ts`)

| Selector | Returns | Available in | Narrower condition | Unavailable_Result | Requirements |
|---|---|---|---|---|---|
| `getCase02LifecyclePhase` | `Case02LifecyclePhase` | every phase | — | — | `R4.5`–`R4.8` |
| `getCase02EnginePhase` | `Case02EnginePhase` (`'IDLE'` -> `'CASE_SELECT'`) | every phase | — | — | `R4.10`, `P12` |
| `getCase02RunId` | `number` | every phase | — | — | `R2.6`, `R11.*` |
| `getCase02Preferences` | `Case02Preferences` | every phase | — | — | `R3.*` |
| `getCase02RestartConfirmation` | `boolean` | `ACT1`, `ACT2`, `ACT3` | `restartConfirmationVisible` | `false` | `R11.1`–`R11.4` |
| `getCase02HudHeader` | `Case02HudHeader \| null` | `ACT1`, `ACT2` | — | `null` | `R6.1`, `P1`, `P12` |
| `getCase02Stage` | `Case02StageView \| null` | `ACT1`, `ACT2`, `ACT3` | — | `null` | `R6.2`, `P12` |
| `getCase02ClockKey` | `TextKey \| null` (`20:15` / `19:12` / `19:13` / `19:14`) | `ACT1`, `ACT2`, `ACT3` | — | `null` | `R6.3`, `P12` |
| `getCase02Journal` | `readonly Case02JournalCard[]` | `ACT1`–`ACT4` | `collectedEvidence.length > 0` | `[]` | `R6.4`, `P12` |
| `getCase02CollectedEvidence` | `readonly Case02EvidenceId[]` | `ACT1`–`ACT4` | — | `[]` | `R6.5`, `P1` |
| `getCase02InspectionMarks` | `Case02InspectionMarksView \| null` | `ACT1` | — | `null` | `R6.6`, `P2`, `P12` |
| `getCase02CurrentHint` | `Case02HintView \| null` | `ACT1`, `ACT2` | `currentHint !== null` | `null` | `R8.*`, `P12` |
| `getCase02BoardView` | `Case02BoardView \| null` | `ACT2` | — | `null` | `R7.*`, `P3`–`P6`, `P12` |
| `getCase02Act3View` | `Case02Act3View \| null` | `ACT3` | `act3Step !== null` | `null` | `R9.*`, `P7`, `P12` |
| `getCase02DebriefView` | `Case02DebriefView \| null` | `ACT4` | `primaryPovChoice !== null` | `null` | `R10.*`, `P8`, `P12` |

### 5. Bridge Store & Dual-Case Composition (`src/app/case02Bridge.ts`, `src/app/compose.ts`)

`createCase02BridgeStore(case01Store, case02Store): EngineStore` projects `case02Store` into a memoized `EngineState` snapshot (`runId = getCase02RunId`, `phase = getCase02EnginePhase`, `restartConfirmationVisible = getCase02RestartConfirmation`, `prefs = { language, reduceEffects, case01Finished }`) and routes `SET_LANGUAGE`, `SET_REDUCE_EFFECTS`, `OPEN_DEDUCTION_BOARD`, `CLOSE_DEDUCTION_BOARD`, `REQUEST_HINT`, `REQUEST_RESTART`, `CONFIRM_RESTART`, and `CANCEL_RESTART` to `case02Store`. Because `case02Bridge.ts` lives in `src/app/` (outside `src/ui/` and `src/world/`), `src/ui/selectors-only.test.ts` remains completely clean while shared `TopLayer` / `PauseMenu` / `ClickToContinue` / `closeOverlay` components work unchanged.

### 6. Required Text Keys & Bilingual Locales (`src/engine/case02/textkeys.ts`, `src/locales/case02.{en,vi}.ts`)

| Group | Key Pattern | Count | Source |
|---|---|---|---|
| Catalog & Notice | `case02.case.title`, `caseSelect.case03ComingSoonNotice` | 2 | §2 (`R4.3`) |
| Briefing | `case02.briefing.{heading,caller,callerRole,dialogue,consentNote,accept}` | 6 | §4 |
| HUD & Stages | `case02.hud.{location,evidenceCounter}`, `case02.hud.stage.<s∈6>.{objective,question}` | 14 | §3 (`R6.1`, `R6.2`) |
| Clock Labels | `case02.clock.{present,beat1,beat2,decision}` | 4 | §3, §9 (`R6.3`) |
| Prop Labels & Badge | `case02.label.OBJ_01..06.{name,action}`, `case02.simulatedBadge` | 13 | §6 (`R12.3`) |
| Room Prop Copy | `case02.obj01.*` (5), `case02.obj02.*` (4), `case02.obj03.*` (2), `case02.obj04.*` (19), `case02.obj05.*` (5) ( plus optional desktop/phone context UI keys in `src/ui/case02/uiKeys.ts` if needed by `case-02-ohio-study-room`) | 35 | §6 (`R5.*`, `R12.3`) |
| Evidence Cards | `case02.evidence.E1..E6.{title,summary}` | 12 | §6 (`R5.*`) |
| Hypothesis Board | `case02.verdict.{REFUTED,SUPPORTED,INSUFFICIENT}`, `case02.hypothesis.H1..H3.{statement,summary}`, `case02.hypothesis.H2.chronologyLabel`, `case02.board.*` (13), `case02.timeline.1..5` | 28 | §7 (`R7.*`) |
| Assistant Hints | `case02.hint.area.OBJ_01..05`, `case02.hint.question.H1..H3`, `case02.hint.guide.H1..H3`, `case02.hint.reconstruct` | 12 | §7 (`R8.*`) |
| `ACT3` Margaret POV | `case02.act3.*` (6), `case02.pov.{CALL_POPUP,BOOKMARKED_SUPPORT,CALL_EMILY}.{label,reaction,explanation}` | 15 | §9 (`R9.*`) |
| `ACT4` Notebook Debrief | `case02.debrief.*` (13), `case02.debrief.rule.1..3` | 16 | §10 (`R10.*`) |

Total engine-validated `requiredCase02TextKeys`: **157 keys**, every one required in both `EN` and `VI`.

---

## Correctness Properties

*Each property is verified via `@fast-check/vitest` (`numRuns >= 100`) over arbitrary `Case02Action` sequences drawn from the full action alphabet (including out-of-phase actions, unknown IDs, duplicate evidence lists, and interleaved preference switches).*

### Property 1: Evidence collection idempotency, canonical ordering, and once-per-run event emission
For any `Case02Action` sequence starting from a fresh run, `active.collectedEvidence` contains no duplicate IDs, is sorted in ascending `E1`..`E6` order with length `<= 6`, `getCase02HudHeader(state).foundCount` (in `ACT1`/`ACT2`) equals `active.collectedEvidence.length`, at most one `EVIDENCE_COLLECTED` event is emitted per evidence ID per `runId`, and repeating an already-completed `ACT1` inspection leaves `state` identical by reference and emits `0` events.
**Validates: Requirements R5.1, R5.2, R5.6, R5.7, R5.11, R5.12, R6.1**

### Property 2: Bidirectional cross-match completeness for `E3` and `E6`
For any `Case02Action` sequence within a run, `'E3'` belongs to `active.collectedEvidence` if and only if both `active.notebookChecked` (`CHECK_NOTEBOOK_ENTRY`) and `active.callLogChecked` (`CHECK_OUTGOING_CALL`) are `true` (regardless of which occurred first, and never when only one is `true`); and `'E6'` belongs to `active.collectedEvidence` if and only if both `active.articleSourceTraced` (`TRACE_PUBLIC_ARTICLES`) and `active.sameNameChecked` (`CHECK_SAME_NAME_BUSINESS`) are `true` (regardless of order, and never when only one is `true`).
**Validates: Requirements R5.3, R5.4, R5.5, R5.8, R5.9, R5.10**

### Property 3: Three-verdict hypothesis resolution, permutation invariance, and `H2` chronology enforcement
In `ACT2`, any `SUBMIT_HYPOTHESIS` carrying an unknown `hypothesisId`, an unknown `verdict`, or any entry in `evidenceIds` / non-`null` `chronology` outside `CASE02_EVIDENCE_IDS` (`'E1'`..`'E6'`) is a strict no-op (`Object.is(next, state) === true` and `events: []`); for valid `E1`–`E6` entries with all required evidence collected, `H1` solves iff `verdict === 'REFUTED'`, `evidenceIds` contains no duplicate entries, every entry belongs to `active.collectedEvidence`, and `new Set(evidenceIds)` equals `{'E1', 'E2'}` (whereas duplicate, uncollected, or wrong-set valid `evidenceIds` leave `H1` unsolved with `lastFeedback === 'WRONG_EVIDENCE'` and `wrongAttempts` incremented by `1`); `H2` solves iff `verdict === 'SUPPORTED'`, duplicate-free collected `evidenceIds` equals `{'E3', 'E4'}`, and `chronology` equals `['E3', 'E4']` (whereas `['E4', 'E3']` leaves `H2` unsolved with `lastFeedback === 'WRONG_ORDER'`); `H3` solves iff `verdict === 'INSUFFICIENT'` and duplicate-free collected `evidenceIds` equals `{'E5', 'E6'}`; and all `6` solve permutations of `(H1, H2, H3)` reach `solvedHypotheses === ['H1', 'H2', 'H3']` and `timelineVisible === true`.
**Validates: Requirements R2.3, R7.2, R7.5, R7.6, R7.7, R7.9**

### Property 4: `H3` single-source misconception callout preserves all collected evidence and solved hypotheses
For any `ACT2` state where `'H3'` is unsolved and `SUBMIT_HYPOTHESIS` passes `R7.2` (valid `E1`–`E6` `evidenceIds` and non-`null` `chronology` entries) for `'H3'` with `verdict: 'SUPPORTED'`, `dispatchCase02` sets `h3SingleSourceCalloutVisible === true` and `lastFeedback === 'H3_SINGLE_SOURCE'`, increments `wrongAttempts` by `1`, and leaves `active.collectedEvidence`, `active.solvedHypotheses`, and all four `ACT1` inspection marks unchanged; subsequently dispatching `DISMISS_H3_CALLOUT` clears `h3SingleSourceCalloutVisible` and `lastFeedback` while keeping `collectedEvidence` and `solvedHypotheses` unchanged.
**Validates: Requirements R7.2, R7.3, R7.4, R7.8**

### Property 5: `ACT1 <-> ACT2` board open/close round-trip preserves investigation and deduction state
For any `ACT1` state (with `restartConfirmationVisible === false`), dispatching `OPEN_CASE02_BOARD` followed by `CLOSE_CASE02_BOARD` returns `active` to `'ACT1'` with `collectedEvidence`, all four `ACT1` inspection marks, `solvedHypotheses`, `wrongAttempts`, and `h3SingleSourceCalloutVisible` identical to before opening.
**Validates: Requirements R4.7, R7.8, R7.10**

### Property 6: Reconstruct availability gate and at-most-once `CASE02_RECONSTRUCTED` transition
Across any `Case02Action` sequence in a single run, `getCase02BoardView(state)?.reconstructAvailable === true` holds iff `active.phase === 'ACT2'`, `active.solvedHypotheses.length === 3`, and `!active.rewindHappened`; `PRESS_CASE02_RECONSTRUCT` transitions to `ACT3` `BEAT_1` and emits `CASE02_RECONSTRUCTED` at most once per `runId`.
**Validates: Requirements R7.9, R9.1, R9.2**

### Property 7: Player-paced `ACT3` progression, immutable `primaryPovChoice`, and `attentionActive` easing
Within a run's `ACT3` phase, `act3Step` advances `'BEAT_1' -> 'BEAT_2' -> 'DECISION'` only via `ADVANCE_CASE02_ACT3`, `CHOOSE_CASE02_POV` succeeds only in `'DECISION'`, `primaryPovChoice` once set is never overwritten by subsequent `CHOOSE_CASE02_POV` actions, `attentionActive` in `'OUTCOME'` equals `(primaryPovChoice === 'CALL_POPUP')` (`false` for `'BOOKMARKED_SUPPORT'` and `'CALL_EMILY'`), and `'ACT4'` is unreachable whenever `primaryPovChoice === null`.
**Validates: Requirements R9.4, R9.5, R9.6, R9.7, R9.8, R9.9, R9.10**

### Property 8: `ACT4` *The Notebook* inline `19:14` preview isolation
For any `ACT4` state and any sequence of `PREVIEW_CASE02_DEBRIEF_CHOICE` actions (`'CALL_POPUP'`, `'BOOKMARKED_SUPPORT'`, `'CALL_EMILY'`, `null`), only `active.debriefPreviewChoice` changes while `active.primaryPovChoice`, `active.collectedEvidence`, `active.solvedHypotheses`, `active.runId`, and `prefs.case02Finished` remain invariant.
**Validates: Requirements R10.1, R10.2, R10.3, R10.4**

### Property 9: Pure reducer determinism and live preference invariance
For any initial preferences and any `Case02Action` sequence `S`, two fresh engines folded over `S` produce deeply equal `{ state, events }`; furthermore, inserting arbitrary `SET_CASE02_LANGUAGE` and `SET_CASE02_REDUCE_EFFECTS` actions anywhere into `S` produces the exact same `state.active` and emitted `Case02Event` list as `S` without those preference actions.
**Validates: Requirements R2.3, R2.4, R2.5, R2.6, R3.1, R3.2, R3.3**

### Property 10: Restart confirmation modal guard, cancel round-trip, monotonic `runId` reset, and Case #01 isolation
In `'ACT1'`–`'ACT3'` (when not already confirming), `REQUEST_CASE02_RESTART` followed by arbitrary non-confirm/non-cancel gameplay actions followed by `CANCEL_CASE02_RESTART` restores `state.active` identically; `CONFIRM_CASE02_RESTART`, `RESTART_CASE02_PLAY_AGAIN` (`ACT4`), and `EXIT_CASE_02_TO_BOARD` (`CASE_BRIEFING | ACT4`) reset every `active` field to `freshCase02Active` with strictly greater `runId` and `nextSeq === 0` while preserving `prefs`; and no `Case02Action` sequence on `composeApp()` ever mutates `store.getState().run` (Case #01).
**Validates: Requirements R3.5, R4.9, R11.1, R11.2, R11.3, R11.4, R11.5, R11.6, R11.7**

### Property 11: `Case02Store` reducer-oracle equivalence, listener snapshot discipline, and zero stale-run events
For any interleaved command sequence of `dispatch`, `subscribe`, `subscribeEvents`, mid-notification `unsubscribe`, and re-entrant `dispatch` on `createCase02Store`, `store.getState()` after draining equals `dispatchCase02` folded in FIFO order, no-op dispatches invoke zero listeners, unsubscribed listeners receive zero subsequent calls in the same round, and after any restart/exit no event listener ever receives an event carrying an older `runId`.
**Validates: Requirements R2.10, R11.4, R11.5, R11.6**

### Property 12: Phase-gated selector `Unavailable_Result` discipline and `Case02_Schema` round-trip / mutation rejection
For every reachable `Case02State`, every phase-scoped selector returns its exact `Unavailable_Result` outside its `Available in` phases and `getCase02EnginePhase` maps `'IDLE'` to `'CASE_SELECT'`; and `validateCase02Data` accepts `JSON.parse(JSON.stringify(case02))` identically while rejecting every single-field mutation (wrong `caseId`/`lossAmountUsd`/timestamps/URL, missing/duplicate/extra IDs, shared evidence sets, invalid chronology spec, missing/empty/`TODO`/`lorem ipsum` locale entry) with the offending path or `<lang>:<key>` named.
**Validates: Requirements R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R1.8, R1.9, R6.1, R6.2, R6.3, R6.4, R6.5, R6.6, R6.7, R6.8**

---

## Error Handling

| Condition | Behavior |
|---|---|
| `validateCase02Data` fails (bad `Case02Data` or missing/placeholder `EN`/`VI` locale key) | Returns `{ ok: false, issues }` with concrete `path` / `<lang>:<key>`; `createCase02Engine` returns `{ ok: false, error: { kind: 'INVALID_CASE_DATA', issues } }`; `composeApp` returns `{ ok: false, issues }` and mounts `ErrorScreen` with zero stores/channels created (`R1.8`, `R1.10`). |
| Out-of-phase `Case02Action`, already-solved `hypothesisId`, or unknown ID (`hypothesisId`, `verdict`, `choice`, or any entry in `evidenceIds` / non-`null` `chronology` outside `E1`–`E6`) | Pure no-op: returns `{ state, events: [] }` with identical `state` reference (`Object.is(next, state) === true`) (`R2.3`, `R7.2`). |
| Valid-ID `SUBMIT_HYPOTHESIS` in `'ACT2'` with duplicate, uncollected, or wrong-set `evidenceIds`, wrong `verdict`, or reversed `H2` `chronology` | Records deduction feedback without losing clues: increments `wrongAttempts` by `1`, sets `h3SingleSourceCalloutVisible = true` + `lastFeedback = 'H3_SINGLE_SOURCE'` for unsolved `H3` + `SUPPORTED`, or sets `h3SingleSourceCalloutVisible = false` + `lastFeedback ∈ {'WRONG_EVIDENCE', 'WRONG_VERDICT', 'WRONG_ORDER'}` otherwise (`R7.3`, `R7.5`, `R7.8`). |
| Gameplay action dispatched while `restartConfirmationVisible === true` | Blocked by step 2 of `dispatchCase02`; only `CONFIRM_CASE02_RESTART`, `CANCEL_CASE02_RESTART`, and preference actions execute (`R11.2`). |
| Bidirectional preference sync between `store` and `case02Store` | Guarded by `syncingPrefs` boolean + equality pre-check in `composeApp`, guaranteeing termination in 1 hop (`R3.6`). |

---

## Testing Strategy

All verification for this spec runs in Node under Vitest, TypeScript, and ESLint (**zero Playwright `--headed` or OS pointer-lock capture**):

1. **Boundary & Static AST Gates:**
   - `src/engine/case02/boundary.test.ts` (ESLint `lintText` check proving `src/engine/case02/*.ts` rejects `react`, `three`, `src/cases`, `src/locales`, `src/world`, `src/ui`, `window`, `Date`, `Math.random`, and timers).
   - `src/ui/selectors-only.test.ts` + static check asserting zero `.run` properties on `Case02State` and selector return values.
2. **Schema & Locale Parity Tests:**
   - `src/cases/case-02.test.ts` & `src/locales/case02.test.ts`: validates `case02`, JSON round-trip, mutation rejections (`P12`), 157-key `EN`/`VI` parity, NFC normalization, narrative anchors (`$48,500`, `19:14`, `26m 18s`, `19:22:08`, `"According to the announcement"`, `"Theo thông báo"`, `"Simulated dossier material"`, `"Tư liệu mô phỏng"`), non-stereotyping check, and zero Case #01 bleed/collision.
3. **Engine Unit & Property Suite (`@fast-check/vitest`, `numRuns >= 100`):**
   - `src/engine/case02/engine.test.ts` (worked examples for `E1`–`E6`, `H1`–`H3`, `H3_SINGLE_SOURCE`, `H2` `WRONG_ORDER`, `ACT3` 3 POV choices, `ACT4` preview, hints, and `Case02Store` FIFO re-entrancy).
   - `src/engine/case02/props.test.ts` covering **Properties 1–12** tagged `// Feature: case-02-the-other-end, Property N: ...`.
4. **Dual-Store Bridge & Composition Tests:**
   - `src/app/case02Bridge.test.ts` and `src/app/compose.test.ts` verifying `EN` default, bidirectional `VI`/`EN` + `reduceEffects` sync, and 100% Case #01 state isolation.
