# Design Document: Case #02 — The Other End

## Overview

`case-02-the-other-end` adds **Case #02: The Other End** (*Hồ sơ #02 — Đầu dây bên kia*) as a self-contained vertical slice alongside Case #01 without altering Case #01's engine state machine, 36-action union, 120 required text keys, or Properties P1–P38.

Architecture summary:
- **`src/engine/case02/`** — Isolated plain-TypeScript engine (`types.ts`, `actions.ts`, `state.ts`, `reducer.ts`, `selectors.ts`, `store.ts`, `index.ts`). Strictly satisfies `eslint.config.js` `src/engine/**` rules (no React, Three.js, DOM, `Date`, `Math.random`, `src/cases`, `src/locales`, `src/world`, or `src/ui`). Never defines a property named `run` (uses `active` instead) so `src/ui/selectors-only.test.ts` remains valid across all UI/World files.
- **`src/cases/`** — `case02Schema.ts`, `validateCase02.ts`, `case-02.ts`, re-exported from `src/cases/index.ts`. Validates structural invariants (`caseId: 'case_02'`, `lossAmountUsd: 48500`, `outgoingCallTime: '19:14'`, `remoteSessionTime: '19:22'`, `E1`–`E6`, `H1`–`H3`, 3 POV choices, FTC HTTPS URL) and bilingual locale coverage.
- **`src/locales/`** — `case02.vi.ts`, `case02.en.ts`, integrated into `t()` (`src/locales/ui.ts`) via a fallback lookup chain (`uiDictionaries -> engineDictionaries -> case02Dictionaries`) without modifying `vi.ts`, `en.ts`, `ui.vi.ts`, or `ui.en.ts`.
- **`src/app/` & `src/ui/` & `src/world/`** — Composition root holds both `case01` store and `case02` store (or coordinates active case selection cleanly from `CASE_SELECT`), routes `case_02` lifecycle phases (`CASE_BRIEFING` -> `ACT1` -> `ACT2` -> `ACT3` -> `ACT4`), reuses the 3D room shell/camera/pointer-lock infrastructure with Case #02's 5 props (`OBJ_01`–`OBJ_05`) + pinboard (`OBJ_06`), and renders Case #02's dedicated ACT1 overlays, ACT2 3-verdict Hypothesis Board, ACT3 Margaret POV Reconstruction, and ACT4 Notebook Debrief.

---

## Architecture

### Dependency & Isolation Boundaries

```text
src/app ──► src/engine, src/engine/case02, src/cases, src/locales, src/world, src/ui
src/world ──► src/engine, src/engine/case02, src/interaction
src/ui ──► src/engine, src/engine/case02, src/interaction, src/locales
src/cases ──► src/engine, src/engine/case02, src/locales, zod
src/locales ──► (plain data only; imports nothing external)
```

1. **Zero leakage from Case #01:** Case #02 never shares `RunState`, `PhonePin` (`2009`), `TRAP_01` (20M flood), `CLUE_01`–`CLUE_07`, `DED_01`–`DED_03`, or Ms. Lan's 5-skill scoring logic.
2. **Case Selection & Dual-Case Status Rule:**
   - `case_01_dem_xe_so`: always `UNLOCKED`.
   - `case_02`: always `UNLOCKED` alongside Case #01.
   - `case_03`: `LOCKED` until `case01Finished || case02Finished` becomes `true` in the current session, at which point `case_03` becomes `COMING_SOON`. Selecting `case_03` while `COMING_SOON` displays `caseSelect.case03ComingSoonNotice` (dismissible via button or `Escape`).
   - Case #01's internal `caseStatusOf` in `src/engine/catalog.ts` stays intact so Case #01 property tests (`p29-case-status.test.ts`) continue to pass unmodified; the application-level catalog view (selector helper in `src/app/` or `CaseSelect.tsx`) computes the unified board status from `case01Finished || case02Finished` and dispatches `SELECT_CASE_02` when the user chooses `case_02`.

### Phase State Machine (`Case02LifecyclePhase`)

```mermaid
stateDiagram-v2
  [*] --> IDLE
  IDLE --> CASE_BRIEFING: SELECT_CASE_02
  CASE_BRIEFING --> ACT1: ACCEPT_CASE_02
  ACT1 --> ACT2: OPEN_CASE02_BOARD
  ACT2 --> ACT1: CLOSE_CASE02_BOARD
  ACT2 --> ACT3: PRESS_CASE02_RECONSTRUCT (all 3 solved)
  ACT3 --> ACT4: PROCEED_TO_CASE02_DEBRIEF (in OUTCOME)

  CASE_BRIEFING --> IDLE: EXIT_CASE_02_TO_BOARD
  ACT4 --> CASE_BRIEFING: RESTART_CASE02_PLAY_AGAIN
  ACT4 --> IDLE: EXIT_CASE_02_TO_BOARD
  ACT1 --> CASE_BRIEFING: CONFIRM_CASE02_RESTART
  ACT2 --> CASE_BRIEFING: CONFIRM_CASE02_RESTART
  ACT3 --> CASE_BRIEFING: CONFIRM_CASE02_RESTART
```

`getCase02EnginePhase(state)` maps `'IDLE'` -> `'CASE_SELECT'` and returns `phase` otherwise, matching the outer UI shell's phase expectations.

---

## Components and Interfaces

### 1. Case #02 Core Types (`src/engine/case02/types.ts`)

```ts
export const CASE02_ID = 'case_02' as const;
export const CASE02_EVIDENCE_IDS = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6'] as const;
export const CASE02_HYPOTHESIS_IDS = ['H1', 'H2', 'H3'] as const;
export const CASE02_VERDICTS = ['REFUTED', 'SUPPORTED', 'INSUFFICIENT'] as const;
export const CASE02_POV_CHOICES = ['CALL_POPUP', 'BOOKMARKED_SUPPORT', 'CALL_EMILY'] as const;
export const CASE02_ACT3_STEPS = ['BEAT_1', 'BEAT_2', 'DECISION', 'OUTCOME'] as const;
export const CASE02_OBJ_IDS = ['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05'] as const;

export type Case02EvidenceId = (typeof CASE02_EVIDENCE_IDS)[number];
export type Case02HypothesisId = (typeof CASE02_HYPOTHESIS_IDS)[number];
export type Case02Verdict = (typeof CASE02_VERDICTS)[number];
export type Case02PovChoice = (typeof CASE02_POV_CHOICES)[number];
export type Case02Act3Step = (typeof CASE02_ACT3_STEPS)[number];
export type Case02ObjId = (typeof CASE02_OBJ_IDS)[number];
export type Case02LifecyclePhase = 'IDLE' | 'CASE_BRIEFING' | 'ACT1' | 'ACT2' | 'ACT3' | 'ACT4';
```

`Case02Data` contains structural fields only:
- `caseId: 'case_02'`
- `lossAmountUsd: 48500`
- `outgoingCallTime: '19:14'`
- `remoteSessionTime: '19:22'`
- `evidences`: `readonly { id: Case02EvidenceId; sourceObject: Case02ObjId }[]`
- `hypotheses`: `readonly { id: Case02HypothesisId; expectedVerdict: Case02Verdict; requiredEvidence: readonly Case02EvidenceId[]; requiredChronology?: readonly [Case02EvidenceId, Case02EvidenceId] }[]`
- `povChoices`: `readonly { id: Case02PovChoice; easesAttention: boolean }[]`
- `ftcUrl: string` (`https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams`)

### 2. State (`src/engine/case02/state.ts`)

```ts
export type Case02Preferences = {
  readonly language: 'VI' | 'EN';
  readonly reduceEffects: boolean;
  readonly case02Finished: boolean;
};

export type Case02Feedback =
  | null
  | 'SOLVED'
  | 'WRONG_VERDICT'
  | 'WRONG_EVIDENCE'
  | 'WRONG_ORDER'
  | 'H3_SINGLE_SOURCE'
  | 'ALREADY_SOLVED'
  | 'UNCOLLECTED_EVIDENCE';

export type Case02ActiveState = {
  readonly runId: number;
  readonly nextSeq: number;
  readonly phase: Case02LifecyclePhase;

  // ACT1 inspection marks (enable bidirectional E3 and E6 unlocks)
  readonly notebookChecked: boolean;       // OBJ_01
  readonly callLogChecked: boolean;        // OBJ_05 (19:14 outgoing)
  readonly articleSourceTraced: boolean;   // OBJ_04 Tab 3 ("Theo thông báo...")
  readonly sameNameChecked: boolean;       // OBJ_04 Tab 3 (same-name business)

  readonly collectedEvidence: readonly Case02EvidenceId[];

  // ACT2 board
  readonly solvedHypotheses: readonly Case02HypothesisId[];
  readonly h3SingleSourceCalloutVisible: boolean;
  readonly lastFeedback: Case02Feedback;
  readonly wrongAttempts: number;
  readonly rewindHappened: boolean;

  // Hints
  readonly hintCount: number;
  readonly currentHint: Case02Hint | null;

  // ACT3 Margaret POV
  readonly act3Step: Case02Act3Step | null;
  readonly primaryPovChoice: Case02PovChoice | null;
  readonly attentionActive: boolean;

  // ACT4 Debrief
  readonly debriefPreviewChoice: Case02PovChoice | null;

  // Pause modal
  readonly restartConfirmationVisible: boolean;
};

export type Case02State = {
  readonly prefs: Case02Preferences;
  readonly nextRunId: number;
  readonly caseData: Case02Data;
  readonly active: Case02ActiveState; // NEVER named `run`
};
```

Initial state: `nextRunId = 1001`, `active.runId = 1000`, `active.phase = 'IDLE'`, `prefs = { language: 'VI', reduceEffects: false, case02Finished: false }`.

### 3. Actions & Events (`src/engine/case02/actions.ts`, `reducer.ts`)

Actions:
- Lifecycle & Navigation: `SELECT_CASE_02`, `ACCEPT_CASE_02`, `EXIT_CASE_02_TO_BOARD`, `OPEN_CASE02_BOARD`, `CLOSE_CASE02_BOARD`
- `ACT1` Investigations:
  - `INSPECT_SAVED_ALERT_TAB` (`OBJ_04` Tab 1 -> `E1`)
  - `COMPARE_SECURITY_AND_GUIDE` (`OBJ_04` Tab 2 -> `E2`)
  - `CHECK_NOTEBOOK_ENTRY` (`OBJ_01` -> `notebookChecked`; unlocks `E3` if `callLogChecked`)
  - `CHECK_OUTGOING_CALL` (`OBJ_05` -> `callLogChecked`; unlocks `E3` if `notebookChecked`)
  - `INSPECT_SESSION_LOG` (`OBJ_04` Session Log tab -> `E4`)
  - `INSPECT_INVOICES` (`OBJ_02` -> `E5`)
  - `TRACE_PUBLIC_ARTICLES` (`OBJ_04` Tab 3 -> `articleSourceTraced`; unlocks `E6` if `sameNameChecked`)
  - `CHECK_SAME_NAME_BUSINESS` (`OBJ_04` Tab 3 -> `sameNameChecked`; unlocks `E6` if `articleSourceTraced`)
- `ACT2` Hypothesis Board:
  - `SUBMIT_HYPOTHESIS` (`{ hypothesisId, verdict, evidenceIds, chronology? }`)
  - `DISMISS_H3_CALLOUT`
  - `PRESS_CASE02_RECONSTRUCT`
- `ACT3` Margaret POV:
  - `ADVANCE_CASE02_ACT3` (`BEAT_1` -> `BEAT_2` -> `DECISION`)
  - `CHOOSE_CASE02_POV` (`{ choice: Case02PovChoice }` in `DECISION` -> `OUTCOME`, sets `primaryPovChoice`, sets `attentionActive = (choice === 'CALL_POPUP')`)
  - `PROCEED_TO_CASE02_DEBRIEF` (in `OUTCOME` -> `ACT4`, sets `prefs.case02Finished = true`)
- `ACT4` Debrief:
  - `PREVIEW_CASE02_DEBRIEF_CHOICE` (`{ choice: Case02PovChoice | null }`)
- Hints, Restart, Preferences:
  - `REQUEST_CASE02_HINT`
  - `RESTART_CASE02_PLAY_AGAIN` (`ACT4` -> `CASE_BRIEFING`)
  - `REQUEST_CASE02_RESTART` (`ACT1`/`ACT2`/`ACT3` -> shows confirmation)
  - `CONFIRM_CASE02_RESTART` (resets `active` to `CASE_BRIEFING` with `nextRunId++`)
  - `CANCEL_CASE02_RESTART`
  - `SET_CASE02_LANGUAGE`, `SET_CASE02_REDUCE_EFFECTS`

Events:
- `{ kind: 'EVIDENCE_COLLECTED'; evidenceId: Case02EvidenceId; id: { runId: number; seq: number } }`
- `{ kind: 'CASE02_RECONSTRUCTED'; id: { runId: number; seq: number } }`

### 4. Reducer Rules

1. **Routing order:** `SET_CASE02_*` preferences -> `restartConfirmationVisible` modal guard (only `CONFIRM_CASE02_RESTART` / `CANCEL_CASE02_RESTART` allowed) -> global restart/exit actions -> phase handler -> hint clearing.
2. **Evidence Collection (`ACT1`):**
   - Each evidence `E1`–`E6` is added at most once, sorted in canonical `E1..E6` order.
   - `E3` unlocks iff `notebookChecked && callLogChecked`.
   - `E6` unlocks iff `articleSourceTraced && sameNameChecked`.
   - Repeating an already completed inspection is a strict no-op (same object reference, 0 events).
3. **Hypothesis Evaluation (`ACT2`):**
   - Validate `hypothesisId`, `verdict`, and every raw entry of `evidenceIds` against Case #02 IDs and `collectedEvidence`. Unknown or uncollected entries are no-ops.
   - Already-solved hypothesis -> `lastFeedback = 'ALREADY_SOLVED'` (or no-op without removing evidence).
   - Special `H3` check: if `hypothesisId === 'H3' && verdict === 'SUPPORTED'`, set `h3SingleSourceCalloutVisible = true`, `lastFeedback = 'H3_SINGLE_SOURCE'`, increment `wrongAttempts`, and preserve all `collectedEvidence` and `solvedHypotheses`.
   - Otherwise check evidence set equality against `requiredEvidence`, verdict equality against `expectedVerdict`, and (for `H2`) `chronology === ['E3', 'E4']` (`['E4', 'E3']` or mismatched order -> `lastFeedback = 'WRONG_ORDER'`, increment `wrongAttempts`).
   - On match: add `hypothesisId` to `solvedHypotheses`, clear `h3SingleSourceCalloutVisible`, set `lastFeedback = 'SOLVED'`.
4. **Reconstruct (`ACT2` -> `ACT3`):**
   - Available iff `phase === 'ACT2' && solvedHypotheses.length === 3 && !rewindHappened`.
   - Sets `rewindHappened = true`, `phase = 'ACT3'`, `act3Step = 'BEAT_1'`, `attentionActive = true`, emits `CASE02_RECONSTRUCTED`.
5. **ACT3 Margaret POV:**
   - `ADVANCE_CASE02_ACT3`: `BEAT_1 -> BEAT_2 -> DECISION`; no-op in `DECISION` or `OUTCOME`. No timers or auto-advance.
   - `CHOOSE_CASE02_POV`: accepted iff `phase === 'ACT3' && act3Step === 'DECISION' && primaryPovChoice === null`. Records `primaryPovChoice`, sets `act3Step = 'OUTCOME'`, sets `attentionActive = (choice === 'CALL_POPUP')`.
   - `PROCEED_TO_CASE02_DEBRIEF`: accepted iff `phase === 'ACT3' && act3Step === 'OUTCOME' && primaryPovChoice !== null`. Sets `phase = 'ACT4'`, `act3Step = null`, `attentionActive = false`, `prefs.case02Finished = true`.
6. **ACT4 Debrief:**
   - `PREVIEW_CASE02_DEBRIEF_CHOICE`: accepted iff `phase === 'ACT4'`. Sets `debriefPreviewChoice` without mutating `primaryPovChoice`, `collectedEvidence`, `solvedHypotheses`, or `prefs.case02Finished`.

### 5. Selectors (`src/engine/case02/selectors.ts`)

Every selector returns an explicit unavailable result (`null`, `[]`, `'IDLE'`) outside its applicable phases:
- `getCase02LifecyclePhase(state)` / `getCase02EnginePhase(state)`
- `getCase02RunId(state)` / `getCase02Preferences(state)` / `getCase02RestartConfirmation(state)`
- `getCase02HudHeader(state)` (`ACT1`, `ACT2`): title key, location key, `collectedCount` (`0..6`), `totalCount` (`6`), open questions key.
- `getCase02Stage(state)` (`ACT1`, `ACT2`, `ACT3`): deterministic objective & open-question keys.
- `getCase02ClockKey(state)` (`ACT1`–`ACT3`): investigation clock key in `ACT1`/`ACT2`; `19:12` (`BEAT_1`), `19:13` (`BEAT_2`), `19:14` (`DECISION`/`OUTCOME`) in `ACT3`.
- `getCase02Journal(state)` & `getCase02CollectedEvidence(state)` & `getCase02InspectionMarks(state)` (`notebookChecked`, `callLogChecked`, `articleSourceTraced`, `sameNameChecked`).
- `getCase02CurrentHint(state)` (`ACT1`, `ACT2`).
- `getCase02BoardView(state)` (`ACT2`): hypothesis definitions + solved status, `h3SingleSourceCalloutVisible`, `lastFeedback`, 5-step timeline keys (revealed iff all 3 solved), `reconstructAvailable`.
- `getCase02Act3View(state)` (`ACT3`): `step`, `attentionActive`, `beat1Key`/`beat2Key`, `historicalDisclaimerKey` (`$48,500`), `choices` (in `DECISION`), `selectedChoice`, `reactionKey`, `explanationKey` (in `OUTCOME`).
- `getCase02DebriefView(state)` (`ACT4`): `investigatorNoteKey` (`"Identity unverified"`), `margaretLineKey`, `emilyLineKey`, `summaryRows` (3 items: what happened, decisive evidence, what remains unknown), `primaryChoice`, `previewChoice` + `previewReactionKey` + `previewExplanationKey` + `historicalDisclaimerKey`, `ruleCardKeys` (3-step rule), `ftcLinkUrl` & `ftcLinkLabelKey`.

### 6. 3D Room, Overlays & UI Integration (`src/world/`, `src/ui/`, `src/app/`)

- **Room Layout & Props (`ACT1`):** Reuses the existing room architecture/collision/camera rig with Case #02 prop labels and visual cues:
  - `OBJ_01` (Teacher's Notebook on desk): opens close-up showing `"Daniel — Westbridge Support"` and triggers `CHECK_NOTEBOOK_ENTRY`.
  - `OBJ_02` (Redacted Invoices & Statements): opens invoice overlay totaling `$48,500 USD` and triggers `INSPECT_INVOICES`.
  - `OBJ_03` (Cabinet / Family Photo): inspectable decorative family photo of Margaret and Emily; never gates any evidence or phase.
  - `OBJ_04` (Desktop Computer): 4-tab browser UI where every page shows the `"Tư liệu mô phỏng"` / `"Simulated dossier material"` badge:
    - Tab 1: Saved article page with embedded fake support alert + phone number (`INSPECT_SAVED_ALERT_TAB` -> `E1`).
    - Tab 2: Security log vs. simulated official support guide (`COMPARE_SECURITY_AND_GUIDE` -> `E2`).
    - Session Log tab: Remote support session log showing `19:22` session start (`INSPECT_SESSION_LOG` -> `E4`).
    - Tab 3: Public lookup dossier with (a) two articles echoing `"Theo thông báo..."` / `"According to the announcement..."` (`TRACE_PUBLIC_ARTICLES`) and (b) unconnected same-name business (`CHECK_SAME_NAME_BUSINESS`), unlocking `E6` when both are checked.
  - `OBJ_05` (Phone): shows outgoing call record at `19:14` (unlocked, NO PIN gate) and triggers `CHECK_OUTGOING_CALL`.
  - `OBJ_06` (Pinboard): opens `ACT2` Hypothesis Board (`OPEN_CASE02_BOARD`).
- **`ACT2` Hypothesis Board UI:** Displays `H1`, `H2`, `H3` cards, three verdict buttons (`REFUTED`, `SUPPORTED`, `INSUFFICIENT`), evidence card picker (`E1`–`E6`), `H2` chronology selector (`[19:14 Call, 19:22 Session]` vs reversed), `H3_SINGLE_SOURCE` highlighted `"Theo thông báo..."` / `"According to the announcement..."` callout with "Return to Dossier" and "Re-select Verdict" actions, and the 5-step timeline + Reconstruct CTA once all 3 are solved.
- **`ACT3` Margaret POV UI:**
  - `BEAT_1` (19:12) & `BEAT_2` (19:13) player-paced panels with the `$48,500` historical dossier disclaimer.
  - `DECISION` (19:14): 3 clear action buttons (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`), zero countdown bar/timer.
  - `OUTCOME`: in-place reaction card + 1-sentence explanation; visual attention vignette/pulse eases off when `attentionActive === false`, and respects `reduceEffects`.
- **`ACT4` Notebook Debrief UI:**
  - Notebook spread showing `"Daniel — Westbridge Support"` with the handwritten-style investigator note (`"Name provided during the call. Identity unverified."`), Margaret & Emily's lines, and 3 summary rows.
  - Inline hypothetical switcher letting the player inspect another POV choice's simulated next step under a clear `"Hypothetical alternative — Original dossier remains $48,500"` banner.
  - 3-step Rule Card preview + client-side Canvas PNG download button (reusing the existing PNG rule card export utility pattern).
  - Separated real-world educational footer card with the verified FTC link (`https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams`).

---

## Correctness Properties (`C2-P1` – `C2-P10`)

Each property is verified via `@fast-check/vitest` (`numRuns >= 100`) over the full `Case02Action` alphabet (including out-of-phase actions, unknown IDs, and preference toggles).

| ID | Statement | Validates |
|---|---|---|
| `C2-P1` | For any action sequence, `collectedEvidence` contains no duplicates, `collectedEvidence.length <= 6`, each `EVIDENCE_COLLECTED` event fires at most once per `E1`–`E6` per run, and repeating any inspection action in `ACT1` leaves `active` state unchanged and emits 0 events. | `C2-R3.3`–`C2-R3.8`, `C2-R3.10`, `C2-R7.1` |
| `C2-P2` | `E3` is in `collectedEvidence` iff both `notebookChecked` and `callLogChecked` are true (never on only one, regardless of order); `E6` is in `collectedEvidence` iff both `articleSourceTraced` and `sameNameChecked` are true (never on only one, regardless of order). | `C2-R3.5`, `C2-R3.8`, `C2-R7.2` |
| `C2-P3` | `H1` solves iff `REFUTED` + `{'E1','E2'}`; `H2` solves iff `SUPPORTED` + `{'E3','E4'}` + chronology `['E3','E4']` (`['E4','E3']` leaves `H2` unsolved with `'WRONG_ORDER'`); `H3` solves iff `INSUFFICIENT` + `{'E5','E6'}`. All 6 solve permutations succeed. | `C2-R4.2`, `C2-R4.4`, `C2-R7.3` |
| `C2-P4` | Submitting `H3` with `SUPPORTED` sets `h3SingleSourceCalloutVisible = true` and `lastFeedback = 'H3_SINGLE_SOURCE'` and never removes collected evidence or solved hypotheses; dismissing or toggling `ACT2 <-> ACT1` preserves all collected evidence and solved hypotheses. | `C2-R4.1`, `C2-R4.3`, `C2-R4.4`, `C2-R7.4` |
| `C2-P5` | `reconstructAvailable` is true iff `phase === 'ACT2'`, `solvedHypotheses.length === 3`, and `!rewindHappened`. `PRESS_CASE02_RECONSTRUCT` emits `CASE02_RECONSTRUCTED` at most once per run and enters `ACT3` `BEAT_1`. | `C2-R4.5`, `C2-R5.1`, `C2-R7.5` |
| `C2-P6` | In `ACT3`, steps never advance without `ADVANCE_CASE02_ACT3`, `CHOOSE_CASE02_POV` succeeds only in `DECISION` once, `primaryPovChoice` never mutates once set, `attentionActive === (choice === 'CALL_POPUP')` in `OUTCOME`, and `ACT4` is unreachable while `primaryPovChoice === null`. | `C2-R5.2`, `C2-R5.3`, `C2-R5.5`, `C2-R7.6` |
| `C2-P7` | In `ACT4`, `PREVIEW_CASE02_DEBRIEF_CHOICE` changes only `debriefPreviewChoice` and leaves `primaryPovChoice`, `collectedEvidence`, `solvedHypotheses`, and `prefs.case02Finished` unchanged. | `C2-R6.3`, `C2-R7.7` |
| `C2-P8` | Two `Case02Engine` instances driven by the same action sequence produce identical `active` state and event `(kind, payload, runId, seq)` sequences. Interleaving `SET_CASE02_LANGUAGE` or `SET_CASE02_REDUCE_EFFECTS` anywhere leaves `active` state and emitted events identical. | `C2-R2.4`, `C2-R5.4`, `C2-R7.8` |
| `C2-P9` | Restarting Case #02 (`RESTART_CASE02_PLAY_AGAIN`, `CONFIRM_CASE02_RESTART`, `EXIT_CASE_02_TO_BOARD` + `SELECT_CASE_02`) resets all `active` fields to a fresh run with incremented `runId` and `nextSeq = 0`, preserves `prefs` (including `case02Finished`), and leaves Case #01 state untouched. | `C2-R1.4`, `C2-R1.5`, `C2-R7.9` |
| `C2-P10` | Phase-scoped selectors return their unavailable value outside applicable phases, `getCase02EnginePhase` maps `'IDLE'` to `'CASE_SELECT'`, and `validateCase02Data` rejects schema/locale mutations while round-tripping valid JSON identically. | `C2-R2.2`, `C2-R2.3`, `C2-R7.10` |

---

## Error Handling & Testing Strategy

- **Engine:** `dispatch` is pure and total; unknown IDs, uncollected evidence, and out-of-phase actions return the exact previous state reference with `events: []`.
- **Validation:** `validateCase02Data(data, locales)` returns `{ ok: true, data } | { ok: false, issues }`. `createCase02Engine` returns `{ ok: false, error: { issues } }` on invalid data.
- **Test Coverage:**
  1. Unit + Property tests: `src/engine/case02/engine.test.ts`, `src/engine/case02/props.test.ts`, `src/cases/case-02.test.ts`, `src/locales/case02.test.ts`.
  2. UI/World/App integration tests: Case #02 ACT1 overlays, ACT2 Hypothesis Board (`H3` callout + `H2` chronology), ACT3 Margaret POV + Reduce Effects, ACT4 Notebook Debrief + hypothetical preview + PNG card + FTC URL, and `CaseSelect` dual-case unlock + `case_03` `COMING_SOON` rule.
  3. Playwright E2E tests (`tests/e2e/`): full Case #02 playthrough in Chromium alongside full Case #01 regression suite.
  4. Quality gates before merge: `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build`, `npm run test:e2e`.
