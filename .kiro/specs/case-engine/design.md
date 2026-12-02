# Design Document

## Overview

`case-engine` is two plain-TypeScript modules:

- **`src/engine`** — the single source of Run_State and the holder of the Preferences. It is a pure reducer: `dispatch(state, action)` returns the next state and the Engine_Events that action emits. It reads nothing but Case_Data and the Action sequence (no clock, no randomness, no React/Three/DOM), so every run is reproducible.
- **`src/cases`** — the Case #01 Case_Data (structural fields only) plus the Zod `Case_Schema` and the cross-reference checks that validate the data against `src/locales` (VI, EN) before the Engine will build a Run from it.

World (`src/world`) and UI (`src/ui`) dispatch Actions and read Selectors; they hold no rules. This design fixes the items the requirements left open: the Case_Data shape beyond §11, the `skillTag` set (R1.4), the Text_Key scheme and how Case_Data references keys, the hint tie-breaks, and the build scripts the scaffold task records.

Requirement references use the `R<req>.<item>` IDs from `requirements.md`; correctness properties reuse its `P<n>` IDs; script sections use `§n`.

### Decisions that close open items

| Decision | Closes | Note |
|---|---|---|
| Player-facing wording (clue titles/summaries, conclusions, captions, consequences, hints, HUD lines, debrief lines) lives **only** in `src/locales`, keyed by convention. Case_Data holds structural fields only. | tech.md "how case data references text keys"; R1.5 | Reinterprets the §11 skeleton's `title`/`summary`/`conclusion` literal strings as the EN Locale_Text entries for the derived keys. AGENTS.md puts dialogue/wording under the script → locales, and IDs/conditions under `src/cases`. Flagged as **Open item 1** because it deviates from the literal §11 JSON. |
| `skillTag` allowed set is exactly `{ "source_check", "analyze", "evaluate" }`. | R1.4 | Validated only; never read by scoring (PDC-3). |
| The HUD case title is a Text_Key (`case.<caseId>.title`), not a literal, so VI/EN differ. | R4.1, R1.5 | §11's literal `title` is kept as a dev-facing label, not shown to the player. |
| Area-hint object choice and unsolved-conclusion choice break ties by **lowest ID in fixed order** (OBJ_01→OBJ_06; DED_01→DED_03). | R12.1, R12.4, R12.2, R12.6 | Requirements say "an object"/"one conclusion" without fixing which; the engine must be deterministic (R2.5). |
| `scoreDelta` values stay as in §11 (−30 / 10 / 50). Scoring reads only their **rank**, never the magnitudes. | R14.5, R1.10 | R1.10 enforces strictly increasing bad<neutral<best. |
| Build scripts: `typecheck` (`tsc --noEmit`), `test` (`vitest --run`), `test:watch` (`vitest`), `lint` (`eslint .`). | structure.md Commands table | The scaffold task adds these to `package.json` and records the ones that run green in `structure.md`. |

### Library choices (re-check at install, per tech.md)

| Library | Version at design time | Why |
|---|---|---|
| TypeScript | `~5.9` | Within `typescript-eslint` 8.x's peer range (`>=4.8.4 <6.1.0`). TS 7.0 (the Go port, current `latest`) is **not** yet supported by typescript-eslint 8.74, so the engine pins 5.9 for lint compatibility; revisit when typescript-eslint supports TS 7. TS 6.0.x is also acceptable. |
| Zod | `^4.6` | Zod 4 API: `z.strictObject`, `z.url({ protocol })`, `.superRefine`/`.check`, `z.treeifyError`. Used for `Case_Schema`. |
| Vitest | `^5.1` | Test runner. Requires Node ≥22.12 and Vite `^6.4 \|\| ^7 \|\| ^8` as a (non-optional) peer; Vite is present anyway for the app. |
| fast-check | `^4.11` | Property-based testing engine. |
| @fast-check/vitest | `^0.6` | `test.prop` binding; supports fast-check `^4.10.3 \|\| ^5` and Vitest `^4.1 \|\| ^5`. |
| ESLint + typescript-eslint | `^9` / `^8` | Import-boundary rule for R2.7 (engine imports no React/Three/DOM). `dependency-cruiser` `^18` is an alternative; a source-scan unit test is the fallback. |

Node 22 (≥22.12). The engine itself has no runtime dependency on Zod — only `src/cases` (validation) does; the engine consumes already-validated Case_Data.

## Architecture

### Dependency direction

```text
src/locales (VI, EN)  ──►  src/cases  ──►  src/engine  ◄──  src/world
   (plain data)              (Zod)        (pure reducer)       ▲
        ▲                                                      │
        └──────────────────────  src/ui  ──────────────────────┘
```

- `src/engine` imports only plain-TS modules. It does not import `src/cases`, `src/world`, `src/ui`, `src/locales`, React, Three or the DOM. Case_Data reaches it as a plain value through `createEngine`.
- `src/cases` imports `src/engine` types (for the Case_Data type), Zod, and the `src/locales` tables (to check key coverage). `src/cases` → `src/engine` is the arrow in tech.md.
- `src/locales` is plain data (`Record<TextKey, string>` per language), imported by `src/cases` (validation) and later by `src/ui` (rendering). No cycles.
- `src/world` and `src/ui` import `src/engine` only; they never import each other.

### The dispatch cycle

```mermaid
flowchart LR
  WUI["world / ui<br/>(dispatch Actions)"] -->|Action| D["dispatch(state, action)"]
  D -->|next EngineState| S[(EngineState)]
  D -->|EngineEvent[]| EV["events this action emitted"]
  S -->|Selectors| WUI
  EV -->|SCARE_xx, CLUE_COLLECTED| WUI
```

`dispatch` is the only way Run_State changes (R2.2). It is pure and total: for any `(state, action)` it returns `{ state, events }`, defaulting to the unchanged state and an empty event list when the action is not valid in the current Phase/Run_State or names an unknown ID (R2.6, P13).

### Phase state machine

```mermaid
stateDiagram-v2
  [*] --> START_MENU
  START_MENU --> CASE_SELECT: START_GAME
  CASE_SELECT --> CASE_BRIEFING: SELECT_CASE (UNLOCKED)
  CASE_BRIEFING --> ACT1: ACCEPT_CASE
  ACT1 --> ACT2: OPEN_DEDUCTION_BOARD
  ACT2 --> ACT1: CLOSE_DEDUCTION_BOARD
  ACT2 --> ACT3: PRESS_RECONSTRUCT (available)
  ACT3 --> ACT4: PROCEED_FROM_CONSEQUENCE

  ACT4 --> CASE_BRIEFING: RESTART_PLAY_AGAIN
  ACT4 --> CASE_SELECT: RESTART_TO_BOARD
  ACT1 --> CASE_BRIEFING: CONFIRM_RESTART
  ACT2 --> CASE_BRIEFING: CONFIRM_RESTART
  ACT3 --> CASE_BRIEFING: CONFIRM_RESTART
```

These are the only Phase changes (R3.10, P14). `SELECT_CASE` on a LOCKED or COMING_SOON case does not change Phase (R3.5, R3.12). A Restart replaces the whole Run_State with a Fresh_Run at the target Phase (R15.1); the arrows above labelled `RESTART_*`/`CONFIRM_RESTART` are those replacements.

### Module layout

```text
src/engine/
  index.ts        public API: createEngine, dispatch, selectors, all exported types
  state.ts        EngineState, RunState, Preferences, freshRun(), freshEngine()
  actions.ts      Action union + action constructors (helpers for world/ui)
  events.ts       EngineEvent union, EventId, event-emitter helper (seq per run)
  phase.ts        Phase enum, ALLOWED_TRANSITIONS table
  ids.ts          ClueId, DedId, ChoiceId, ObjId, ScareId, SkillId literal unions
  reducer.ts      dispatch(): validates phase, routes to a domain handler, stamps events
  handlers/
    menu.ts         START_MENU, CASE_SELECT, CASE_BRIEFING
    investigation.ts ACT1: objects, clue collection, phone, PIN, TRAP_01, scares
    deduction.ts     ACT2: board open/close, SUBMIT_COMBINATION, reconstruct availability
    flashback.ts     ACT3: beats, test deposit, beat-4 presentation, final choice, consequence
    restart.ts       restart targets, Restart_Confirmation
    preferences.ts   SET_LANGUAGE, SET_REDUCE_EFFECTS, Case_01_Finished
  selectors.ts    read-only functions over EngineState (listed below)
  hints.ts        hint tier algorithm (pure; called by investigation/deduction + selector)
  scoring.ts      Scored_Facts → Skill_Results, debrief assembly
  textkeys.ts     Text_Key builders + the fixed debrief/stage key list

src/cases/
  schema.ts       Zod schemas: clue, deduction, choice, newsLink, CaseDataSchema
  crossref.ts     cross-reference checks (requiredClues, duplicate sets, locale coverage)
  validate.ts     validateCaseData(data, locales) -> CaseValidation (safeParse + crossref)
  case-01.ts      the Case #01 Case_Data value (structural)
  index.ts        re-exports CaseData type, validateCaseData, case01

src/locales/
  keys.ts         TextKey type (string brand) + helpers
  vi.ts, en.ts    Record<string, string>
  index.ts        { vi, en } and the enMeta (USD rate + date, §4)
```

## Components and Interfaces

### Phases

```ts
type Phase =
  | 'START_MENU' | 'CASE_SELECT' | 'CASE_BRIEFING'
  | 'ACT1' | 'ACT2' | 'ACT3' | 'ACT4';
```

`ACT1`=ACT1_INVESTIGATION_3D, `ACT2`=ACT2_DEDUCTION_BOARD, `ACT3`=ACT3_FLASHBACK_POV, `ACT4`=ACT4_DEBRIEF (glossary). Whether the board is open is exactly `phase === 'ACT2'`; no separate flag (PDC-1).

### Actions

The full Action alphabet dispatched by World/UI. Unknown IDs and out-of-phase actions are handled by the no-op default (R2.6).

```ts
type Action =
  // flow
  | { type: 'START_GAME' }
  | { type: 'SELECT_CASE'; caseId: string }
  | { type: 'ACCEPT_CASE' }
  | { type: 'OPEN_DEDUCTION_BOARD' }
  | { type: 'CLOSE_DEDUCTION_BOARD' }
  // ACT1 objects / clues
  | { type: 'OPEN_OBJ01_CLOSEUP' }           // collects CLUE_01, records PIN_Known (R6.1)
  | { type: 'CLOSE_OBJ01_CLOSEUP' }          // SCARE_01 first close (R13.1)
  | { type: 'PICK_UP_LOAN_NOTE' }            // OBJ_02 -> CLUE_02, SCARE_02
  | { type: 'READ_LEAFLET' }                 // OBJ_02 -> Leaflet_Read (R5.6)
  | { type: 'EXAMINE_OBJ03' }                // -> CLUE_03
  | { type: 'CHECK_DOMAIN' }                 // OBJ_04 tab1 -> CLUE_04
  | { type: 'MARK_TAB2_ANOMALY'; anomaly: 'SIX_FINGER' | 'CERT_TEXT' } // both -> CLUE_05; six-finger first -> SCARE_03
  | { type: 'USE_XRAY_THREAD1' }             // OBJ_05 -> CLUE_06
  // ACT1 phone
  | { type: 'OPEN_PHONE' }                   // OBJ_05
  | { type: 'SUBMIT_PIN'; pin: string }      // R6.4 / R6.5
  | { type: 'OPEN_THREAD'; thread: 1 | 2 }   // thread 2 first open -> TRAP_01 (R7.1)
  | { type: 'PRESS_TRANSFER' }               // R7.3 / R7.8
  | { type: 'CLOSE_WARNING' }                // R7.5
  | { type: 'CLOSE_VERIFY' }                 // R7.6
  | { type: 'MARK_OFFICER_FINDING'; finding: 'INSIGNIA' | 'NAMEPLATE' | 'ACCOUNT' } // R7.7 / R7.11
  // ACT2 board
  | { type: 'SUBMIT_COMBINATION'; clues: string[] }   // R8.1-8.5, 8.10
  | { type: 'PRESS_RECONSTRUCT' }                     // R9.4 (only when available)
  // ACT3 flashback
  | { type: 'CONFIRM_TEST_DEPOSIT' }         // Beat 1 (R10.2)
  | { type: 'ADVANCE_BEAT' }                 // R10.3 / R10.4 / R10.8
  | { type: 'REPORT_BEAT4_PRESENTED' }       // UI reports presentation done (R11.7)
  | { type: 'CHOOSE'; phoneAction: 'TRANSFER' | 'DECLINE' | 'ANSWER' } // -> CHOICE_A/B/C (R11.6)
  | { type: 'PROCEED_FROM_CONSEQUENCE' }     // R11.5 -> ACT4
  // hints
  | { type: 'REQUEST_HINT' }                 // press H (R12)
  // restart
  | { type: 'RESTART_PLAY_AGAIN' }           // ACT4 -> CASE_BRIEFING (R15.4)
  | { type: 'RESTART_TO_BOARD' }             // ACT4 -> CASE_SELECT (R15.5)
  | { type: 'REQUEST_RESTART' }              // Pause (ACT1-3) -> Restart_Confirmation (R15.7)
  | { type: 'CONFIRM_RESTART' }              // R15.6 -> CASE_BRIEFING
  | { type: 'CANCEL_RESTART' }               // R15.8
  // preferences (valid in any phase; never touch Run_State)
  | { type: 'SET_LANGUAGE'; language: 'VI' | 'EN' }   // R16.2
  | { type: 'SET_REDUCE_EFFECTS'; on: boolean };      // R16.2
```

`REPORT_BEAT4_PRESENTED` is how the UI reports Beat-4 presentation completion as an Action rather than as elapsed time (requirements "Time" note; R11.7). The engine never advances beats or ends Beat 4 on its own (R10.8, R10.6).

### Engine_Events

```ts
type ScareId = 'SCARE_01' | 'SCARE_02' | 'SCARE_03' | 'SCARE_04' | 'SCARE_05';
type EventId = { runId: number; seq: number }; // seq increases per event within the run

type EngineEvent =
  | { kind: 'SCARE'; scare: ScareId; id: EventId }
  | { kind: 'CLUE_COLLECTED'; clueId: string; id: EventId };
```

`dispatch` returns the events a single Action emitted; concatenating per-Action arrays over a sequence gives the Run's event sequence (R2.3, R2.4). Each event carries the Run's Run_Identity (`runId`) and a `seq` unique within the Run, so World/UI play each once (R13.5, R15.10). The engine emits the **same** events whether Reduce_Effects is on or off (R16.6, P25); toning down is World/UI rendering. Events are stamped in `reducer.ts` from a per-run `nextSeq` counter kept in `EngineState`, so emission is deterministic.

### Reducer structure

```ts
function dispatch(state: EngineState, action: Action): { state: EngineState; events: EngineEvent[] };
```

1. **Preferences actions** (`SET_LANGUAGE`, `SET_REDUCE_EFFECTS`) update `state.prefs` only and never touch `state.run` or emit events (R16.2, P25), in any Phase.
2. **Restart-confirmation guard**: while `run.restartConfirmationVisible` is true, only `CONFIRM_RESTART` and `CANCEL_RESTART` (and preference actions) do anything; every other Action is a no-op (R15.11).
3. **Phase routing**: the action is dispatched to the handler for `state.run.phase`. Each handler is a pure function `(run, action, caseData, emit) => run'` where `emit` appends an event (the reducer assigns the `EventId`). A handler returns the input `run` unchanged for any action it does not recognise in its Phase (R2.6, P13).
4. **Unknown-ID guard**: handlers that take an ID (`SELECT_CASE`, `SUBMIT_COMBINATION` clue members) resolve it against Case_Data first; an unknown ID yields no change and no event (R2.6, P13).

The handler map keeps each rule in exactly one place:

| Handler | Phases | Actions it owns |
|---|---|---|
| `menu` | START_MENU, CASE_SELECT, CASE_BRIEFING | START_GAME, SELECT_CASE, ACCEPT_CASE |
| `investigation` | ACT1 | all OBJ/clue/phone/TRAP actions, OPEN_DEDUCTION_BOARD, REQUEST_HINT |
| `deduction` | ACT2 | SUBMIT_COMBINATION, CLOSE_DEDUCTION_BOARD, PRESS_RECONSTRUCT, REQUEST_HINT |
| `flashback` | ACT3 | CONFIRM_TEST_DEPOSIT, ADVANCE_BEAT, REPORT_BEAT4_PRESENTED, CHOOSE, PROCEED_FROM_CONSEQUENCE |
| `restart` | ACT4 (+ any via confirmation) | RESTART_PLAY_AGAIN, RESTART_TO_BOARD, REQUEST_RESTART, CONFIRM_RESTART, CANCEL_RESTART |

`REQUEST_HINT` is handled in ACT1 and ACT2 only; in any other Phase it is a no-op (all of R12's criteria are scoped to ACT1/ACT2). `REQUEST_RESTART` is accepted in ACT1, ACT2, ACT3 (R15.7).

### TRAP_01 sub-state machine

`run.trap` is one enum plus `run.mistakenTransfer` and the Officer_Finding set. Flood + Transfer_Button are visible **iff** `trap === 'FLOODING'`.

```mermaid
stateDiagram-v2
  [*] --> UNOPENED
  UNOPENED --> FLOODING: OPEN_THREAD(2)  / TRAP_01 active, SCARE_04 (first ever)
  FLOODING --> FLOODING: OPEN_THREAD(2)  / flood again, no SCARE_04 (R7.9)
  FLOODING --> WARNING:  PRESS_TRANSFER  / record Mistaken_Transfer once, stop flood (R7.3/R7.8)
  WARNING  --> CALM:     CLOSE_WARNING   / messages readable, Close/Verify available (R7.5)
  WARNING  --> FLOODING: OPEN_THREAD(2)  / reopened while active -> flood again (R7.9)
  CALM     --> FLOODING: OPEN_THREAD(2)  / reopened while active -> flood again (R7.9)
  FLOODING --> ENDED:    CLOSE_VERIFY    / dismiss flood, remove button for run (R7.6)
  CALM     --> ENDED:    CLOSE_VERIFY    / dismiss flood, remove button for run (R7.6)
  ENDED    --> ENDED:    OPEN_THREAD(2)  / readable, marking enabled (R7.10)
```

- TRAP_01 is "active" in `FLOODING`, `WARNING`, `CALM`; it ends only at `CLOSE_VERIFY` (R7.2), never on a timer (the engine has no time input).
- `MARK_OFFICER_FINDING` takes effect only in `ENDED` (R7.7); before Close_Verify it is a no-op (R7.11). The first finding marked in `ENDED` collects CLUE_07 if uncollected, whether or not a Mistaken_Transfer happened (R7.7).
- `PRESS_TRANSFER` records a Mistaken_Transfer only the first time; later presses re-show the warning and leave Scored_Facts unchanged (R7.8, OQ-3). This makes press+close idempotent on state after the first (P20).
- While the phone is locked, `OPEN_THREAD`, `USE_XRAY_THREAD1`, `PRESS_TRANSFER`, `CLOSE_VERIFY` and `MARK_OFFICER_FINDING` are no-ops (R6.6).

### Clue collection

Each Collecting_Interaction (requirements Requirement 5 table) maps to one Action. Collecting a clue adds it to `run.collectedClues` once and emits `CLUE_COLLECTED` once; repeating the interaction is a no-op with no event (R5.1, R5.2, P1). All collection is ACT1-only (R5.4). CLUE_05 needs **both** tab-2 anomalies; marking one keeps CLUE_05 uncollected (R5.3). Order is free except the phone gate (R5.5).

| Clue | Action | Extra effects |
|---|---|---|
| CLUE_01 | `OPEN_OBJ01_CLOSEUP` | sets `pinKnown` (R6.1) |
| CLUE_02 | `PICK_UP_LOAN_NOTE` | emits SCARE_02 (R13.2) |
| CLUE_03 | `EXAMINE_OBJ03` | — |
| CLUE_04 | `CHECK_DOMAIN` | sets `checkDomainUsed` scored fact |
| CLUE_05 | `MARK_TAB2_ANOMALY` ×2 | six-finger first time emits SCARE_03 (R13.3) |
| CLUE_06 | `USE_XRAY_THREAD1` | needs phone unlocked; sets `xRayThread1` scored fact |
| CLUE_07 | `MARK_OFFICER_FINDING` (in ENDED) | sets Officer_Finding; count feeds Analyze |

### Deduction board

`SUBMIT_COMBINATION` evaluates `action.clues` as a **set** of clue IDs (dedup, order-independent — R8.2, P10). Let `S` be that set after dropping duplicates:

- If any member is uncollected, or `|S| < 2` → no-op (R8.5).
- Else if `S` equals the `requiredClues` of an **unsolved** Conclusion → mark it solved (R8.1).
- Else if `S` equals the `requiredClues` of an **already-solved** Conclusion → no-op (R8.4).
- Else (no Conclusion has exactly `S`, including subsets/supersets) → `wrongCombinations += 1`, no Conclusion solved (R8.3).

Conclusions solve in any order (R8.6); solving DED_03 first keeps ACT2 with Reconstruct unavailable (R8.7). Closing the board keeps clues, solved set and `wrongCombinations` (R8.9, P18). `wrongCombinations` counts from run start, including submissions made before all seven clues are collected (R8.10, R12.8).

### Reconstruct / Rewind

`reconstructAvailable(run)` = `phase === 'ACT2' && solvedCount === 3 && !rewindHappened` (R9.1, R9.2, R9.9). `PRESS_RECONSTRUCT` while available records the Rewind, emits SCARE_05, moves to ACT3 and exposes Beat 1 (R9.4); while unavailable (including after the Rewind) it is a no-op with no event (R9.5, P3). The Conclusion_Chain selector always returns `[DED_01, DED_02, DED_03]` regardless of solve order (R9.3, R9.6, P2). In ACT1 the Reconstruct_Action is always unavailable but the Reconstruct Stage objective points to the board when all three are solved (R9.8, R9.9).

### Flashback beats and the final choice

`run.beat ∈ {1,2,3,4}` while in ACT3 (null otherwise). Order is fixed (R10.1). `ADVANCE_BEAT` moves 2→3, 3→4, and 1→2 only after `CONFIRM_TEST_DEPOSIT` (R10.3); it is a no-op in Beat 1 before Confirm and in Beat 4 (R10.4). Nothing advances automatically (R10.8). Actions in Beats 1–3 never touch Scored_Facts (R10.7).

Beat 4:
- `REPORT_BEAT4_PRESENTED` sets `beat4Presented` **only** while Beat 4 is the exposed Beat (R11.7); reported in any other Beat/Phase it is a no-op (R11.11, P13).
- The Phone_Actions are enabled iff `beat === 4 && beat4Presented && finalChoice === null` (R11.9, P24).
- `CHOOSE` records `finalChoice` only when enabled, mapping `TRANSFER→CHOICE_A`, `DECLINE→CHOICE_B`, `ANSWER→CHOICE_C` (R11.1, R11.6), then exposes the Consequence. A `CHOOSE` before `beat4Presented`, outside Beat 4, or after a Final_Choice is recorded is a no-op (R11.2, R11.3, R11.8, P4, P5, P24).
- The Consequence is exposed iff `phase === 'ACT3' && finalChoice !== null`; `PROCEED_FROM_CONSEQUENCE` then moves to ACT4 (R11.5). Consequence money results per outcome come from fixed Text_Keys (R11.10).

### Selectors

Read-only functions over `EngineState`. World/UI never read `run`/`prefs` directly.

| Selector | Returns | Requirements |
|---|---|---|
| `getPhase` | `Phase` | R3.* |
| `getCaseStatus(caseId)` | `'UNLOCKED' \| 'LOCKED' \| 'COMING_SOON'` | R3.3, R3.11, P29 |
| `isComingSoonNoticeVisible` | boolean | R3.12 |
| `getHud` | `{ caseTitleKey, locationKey, cluesFound, cluesTotal, objectiveKey, questionKey, clockLabel }` | R4.1–R4.8 |
| `getStage` | current Stage id | R4.8 |
| `getClockLabel` | `'23:40' \| '23:15' \| <beat date>` | R4.4–R4.6 |
| `getNotebook` | collected Clue_Cards (ids + derived Text_Keys) | R4.7 |
| `getCollectedClues` / `getClueCount` | clue id set / `X` | R4.2, R5.* |
| `isPhoneLocked` / `getLockScreenMessageKey` | boolean / Text_Key | R6.2 |
| `getThread2View` | `{ floodVisible, transferButtonVisible, closeVerifyAvailable, warningVisible, messagesReadable, officerMarkingEnabled }` | R7.* |
| `getSolvedConclusions` / `getSolvedCount` | set / `0..3` | R8.8 |
| `getConclusionChain` | `['DED_01','DED_02','DED_03']` when all solved | R9.3, R9.6 |
| `isReconstructAvailable` | boolean | R9.1, R9.2, R9.9 |
| `getWrongCombinationCount` | number | R12.8 |
| `getBeat` / `getBeatContentKeys` | `1..4` / Text_Keys | R10.* |
| `getTestDepositResultKey` | Text_Key (`+2,400,000 VND`) | R10.2 |
| `arePhoneActionsEnabled` | boolean | R11.9 |
| `getConsequence` | `{ outcome, moneyResultKey, textKeys }` | R11.10 |
| `getFinalChoice` | `ChoiceId \| null` | R11.1 |
| `getHint` | current Hint (tier + target, below) | R12.* |
| `getHintRequestCount` | number | R12.3 |
| `getSkillResults` | 5× `{ skill, level, lineKey }` | R14.2–R14.6, R14.9 |
| `getDebrief` | timeline, tactics, news links, Rule Card, Alternative_Consequences, extra lines | R14.1, R17.* |
| `getPreferences` | `{ language, reduceEffects, case01Finished }` | R16.1 |
| `isRestartConfirmationVisible` | boolean | R15.7 |
| `getRunIdentity` | `number` | R15.10 |

### Hint algorithm (`hints.ts`)

`REQUEST_HINT` (ACT1/ACT2) increments `hintRequestCount` (R12.3), never changes Scored_Facts (R12.9, P12), and sets `run.currentHint` to the first matching tier:

```text
function computeHint(run, caseData):
  if phoneLocked and not pinKnown:            # R12.5 (refines the area tier)
      return AreaHint(object = OBJ_01)
  if clueCount < 7:                            # R12.1
      return AreaHint(object = lowest OBJ_01..OBJ_06 with an uncollected clue)
  if solvedCount < 3:                          # all 7 collected, some conclusion unsolved
      target = first unsolved in [DED_01, DED_02, DED_03]
      if wrongCombinations < 2:  return ConclusionQuestion(target)   # R12.4
      if wrongCombinations <= 3: return PairHighlight(target.requiredClues[0..1])  # R12.2
      return FullHighlight(target.requiredClues)                      # R12.6
  if solvedCount == 3 and not rewindHappened:  # R12.7
      return ReconstructPointer()
```

Because `clueCount ≤ 7` always (P1), "≥ 7 distinct clues" is exactly "all clues collected" (requirements note before R12.1). The tier is a pure function of `(phoneLocked, pinKnown, clueCount, solvedCount, wrongCombinations)`; since `wrongCombinations` and `solvedCount` only grow and `clueCount` only grows, the tier never regresses within a Run (P21).

### Skill_Result computation (`scoring.ts`)

Scored_Facts is a record derived from Run_State (glossary, §10.2):

```ts
type ScoredFacts = {
  checkDomainUsed: boolean;      // CLUE_04 collected
  leafletRead: boolean;
  tab2SixFinger: boolean;
  tab2CertText: boolean;
  xRayThread1: boolean;          // CLUE_06 collected
  officerFindings: number;       // 0..3
  mistakenTransfer: boolean;
  finalChoice: ChoiceId | null;
};
```

Skill levels (R14.2–R14.6), computed only from Scored_Facts of the current Run (R14.8, R14.10, P12):

| Skill | Needs_Attention | Pass | Good |
|---|---|---|---|
| Find the source | (unreachable at ACT4, P27) | `checkDomainUsed && !leafletRead` | `checkDomainUsed && leafletRead` |
| Analyze | (unreachable, P27) | both tab-2 anomalies & X-Ray & 1–2 findings | both tab-2 anomalies & X-Ray & 3 findings |
| Evaluate | `mistakenTransfer` | — | otherwise |
| Act correctly | lowest `scoreDelta` choice | middle | highest (so A / B / C) |
| Share responsibly | CHOICE_A or CHOICE_B | — | CHOICE_C |

Each result carries a "what you did" line Text_Key matching its level (R14.9). "Act correctly" ranks the recorded Final_Choice's `scoreDelta` against the other two in Case_Data (R14.5). Reaching ACT4 requires all three Conclusions, hence CLUE_04–CLUE_07 and the facts behind them, so "Find the source" and "Analyze" can only be Pass or Good (R14 note, P27). `skillTag` and hint counts never enter scoring (R14.10, PDC-3).

The debrief (`getDebrief`, R14.1, R17) additionally exposes: the 4-step timeline, 4 tactics, the two verified news links (same links both languages, EN label marks each as a Vietnamese article — R1.9, R17.5), the 3 Rule Card rules (R17.6), the Alternative_Consequences of the two non-chosen outcomes (R17.1, placed right after Skill_Results), the "If you have been scammed" line (R17.3), the fiction note (R17.4), the non-blaming line when a Mistaken_Transfer happened (R14.11), and the "send the Rule Card to family" invitation when Share responsibly is Needs_Attention (R14.12). All of these are fixed Text_Keys; none change while in ACT4 (R17.2, P23).

### Restart and Run_Identity

`EngineState` holds a session-scoped `nextRunOrdinal`. A Restart:

1. computes the Restart_Target (R15.4 `CASE_BRIEFING`, R15.5 `CASE_SELECT`, R15.6/confirmation `CASE_BRIEFING`),
2. replaces `state.run` with `freshRun(target, runId = state.nextRunOrdinal++)`, resetting every run fact listed in R15.2 (clues, PIN_Known, phone lock, TRAP_01, Scored_Facts, solved Conclusions, Wrong_Combinations, Hint requests, emitted scares, Rewind, Beat, Beat4_Presented, Final_Choice, Restart_Confirmation) to Fresh_Run values,
3. keeps every Preference unchanged (R15.3, R16.3),
4. resets the per-run event `seq` to 0, so all later events carry the new `runId` (R15.3, R15.10, P22).

`REQUEST_RESTART` (Pause, ACT1–3) sets `restartConfirmationVisible` and changes nothing else (R15.7); `CANCEL_RESTART` clears it, returning Run_State to its pre-request value (R15.8, P28); `CONFIRM_RESTART` performs the Restart to `CASE_BRIEFING` (R15.6). A Restart Action in START_MENU/CASE_SELECT/CASE_BRIEFING, or a confirm with no confirmation showing, is a no-op (R15.9).

### Preferences and Case_Status

`state.prefs = { language, reduceEffects, case01Finished }` lives outside `run` (R16.1). Defaults at game load: `language = 'VI'`, `reduceEffects = false`, `case01Finished = false` (R16.5; fixed here per requirements "Default ... fixed in the design"). Entering ACT4 sets `case01Finished` (R16.4). Case_Status (R3.3, R3.11, P29): Case #01 always UNLOCKED; Case #02 LOCKED until `case01Finished`, then COMING_SOON; Case #03 always LOCKED. Because `case01Finished` is session-scoped and survives Restart, Case #02 stays COMING_SOON across later Restarts in the Session (P29); a page reload makes a new Session with it unset (R16.5).

### Text_Key scheme (`textkeys.ts`, `src/locales`)

A `TextKey` is a dot-namespaced string. Case_Data stores **IDs only**; the player-facing wording is derived by convention and lives in `src/locales/{vi,en}.ts`. The engine exposes keys; UI renders `locales[language][key]`.

| Content | Key pattern | Example |
|---|---|---|
| Case title / location | `case.<caseId>.title`, `hud.location` | `case.case_01_dem_xe_so.title` |
| Clue card | `clue.<id>.title`, `clue.<id>.summary` | `clue.CLUE_02.title` |
| Conclusion | `ded.<id>.conclusion` | `ded.DED_01.conclusion` |
| HUD stage | `hud.stage.<stage>.objective`, `.question` | `hud.stage.loanNote.objective` |
| Lock screen | `phone.lock.findPasscode`, `phone.lock.wrong` | — |
| TRAP warning | `trap.warning` | — |
| Hints | `hint.area.<OBJ>`, `hint.question.<DED>`, `hint.reconstruct` | `hint.question.DED_03` |
| Flashback | `beat.<n>.*`, `beat.1.depositResult` | `beat.1.depositResult` |
| Choices / consequences | `choice.<id>.caption`, `consequence.<outcome>.money`, `consequence.<outcome>.text` | `consequence.bad.money` |
| Skills | `debrief.skill.<skill>.<level>` | `debrief.skill.evaluate.needsAttention` |
| Debrief fixed | `debrief.timeline.*`, `debrief.tactic.*`, `debrief.news.<n>.labelEN`, `debrief.rule.<n>`, `debrief.scammed`, `debrief.fiction`, `debrief.mistakenLine`, `debrief.shareInvite` | — |

**Key derivation and coverage.** `textkeys.ts` exports `requiredTextKeys(caseData): TextKey[]` — the full set the data references: the derived per-ID keys plus the fixed stage/debrief key list. `crossref.ts` checks every key in that set has a non-empty VI **and** EN entry; a missing one is rejected naming the key and the language (R1.5). EN entries may embed an approximate USD amount next to VND (§4); `src/locales/index.ts` records the USD rate and its date as `enMeta`, read by no engine rule.

### Case_Data schema and cross-reference (`src/cases`)

Case_Data is structural (wording is in locales):

```ts
type ClueId = 'CLUE_01'|...|'CLUE_07';
type ObjId  = 'OBJ_01'|...|'OBJ_06';
type DedId  = 'DED_01'|'DED_02'|'DED_03';
type ChoiceId = 'CHOICE_A'|'CHOICE_B'|'CHOICE_C';
type Outcome = 'bad'|'neutral'|'best';
type SkillTag = 'source_check'|'analyze'|'evaluate';

type CaseData = {
  caseId: string;
  devTitle: string;                 // §11 literal label, not player-facing
  phonePin: string;                 // exactly 4 digits
  clues: { id: ClueId; sourceObject: ObjId; skillTag: SkillTag }[];
  deductions: { id: DedId; requiredClues: ClueId[] }[];
  flashbackChoices: { id: ChoiceId; outcome: Outcome; scoreDelta: number }[];
  newsLinks: string[];              // the two §10.3 links, absolute https, shared VI/EN
};
```

Zod schema (`schema.ts`, Zod 4):

```ts
const clue = z.strictObject({
  id: z.enum(CLUE_IDS),
  sourceObject: z.enum(OBJ_IDS),          // OBJ_01..OBJ_06 -> R1.3 bad sourceObject
  skillTag: z.enum(SKILL_TAGS),           // R1.4 skillTag outside set
});
const deduction = z.strictObject({
  id: z.enum(DED_IDS),
  requiredClues: z.array(z.enum(CLUE_IDS)).min(1),
});
const choice = z.strictObject({
  id: z.enum(CHOICE_IDS),
  outcome: z.enum(['bad','neutral','best']),   // R1.4 bad outcome
  scoreDelta: z.number().int(),
});
const CaseDataSchema = z.strictObject({
  caseId: z.string().min(1),
  devTitle: z.string().min(1),
  phonePin: z.string().regex(/^\d{4}$/),       // R1.4 PIN not 4 digits
  clues: z.array(clue),
  deductions: z.array(deduction),
  flashbackChoices: z.array(choice),
  newsLinks: z.array(z.url({ protocol: /^https$/ })).length(2), // R1.8 non-https/relative link; R1.9 exactly two
});
```

Cross-reference checks (`crossref.ts`) run after `safeParse` succeeds and add issues with a `path` naming the offending field (R1.3, R1.4, R1.10):

1. Duplicate `id` anywhere (clues, deductions, choices) → reject naming the id (R1.3).
2. A `requiredClues` entry naming no defined clue → reject naming the entry (R1.3).
3. Two deductions with the same `requiredClues` **set** (order-independent) → reject naming them (R1.3).
4. Choices: exactly one per outcome, and `scoreDelta` strictly increasing bad < neutral < best → else reject naming `flashbackChoices` (R1.10).
5. Locale coverage: every key in `requiredTextKeys(data)` present and non-empty in VI and EN → else reject naming the key + language (R1.5).

`validate.ts` returns a discriminated result:

```ts
type CaseValidation =
  | { ok: true; data: CaseData }
  | { ok: false; error: { issues: { path: (string|number)[]; message: string }[] } };
```

`createEngine(data, locales)` calls `validateCaseData` first; on `ok:false` it throws/returns the validation error and builds no Run (R1.6). Round-trip: `JSON.parse(JSON.stringify(validData))` re-validates to an equal value (R1.7, P17).

## Data Models

### EngineState

```ts
type EngineState = {
  prefs: Preferences;      // session-scoped, outside Run_State (R16.1)
  nextRunOrdinal: number;  // session-scoped Run_Identity source
  caseData: CaseData;      // validated, immutable for the Session
  locales: { vi: Record<string,string>; en: Record<string,string> };
  run: RunState;           // the current Run
};

type Preferences = {
  language: 'VI' | 'EN';
  reduceEffects: boolean;
  case01Finished: boolean;
};
```

### RunState

```ts
type RunState = {
  runId: number;             // Run_Identity, unique within the Session
  nextSeq: number;           // next EngineEvent seq within this Run
  phase: Phase;

  // investigation
  collectedClues: ReadonlySet<ClueId>;
  pinKnown: boolean;
  phoneUnlocked: boolean;
  obj05OpenedWhileLocked: boolean;      // Phone locked Stage (R4.8, OQ-15)
  leafletRead: boolean;
  tab2: { sixFinger: boolean; certText: boolean };
  trap: 'UNOPENED' | 'FLOODING' | 'WARNING' | 'CALM' | 'ENDED';
  mistakenTransfer: boolean;
  officerFindings: ReadonlySet<'INSIGNIA'|'NAMEPLATE'|'ACCOUNT'>;
  obj01CloseupOpened: boolean;          // for pin/clue + SCARE_01-first-close

  // deduction
  solvedConclusions: ReadonlySet<DedId>;
  wrongCombinations: number;
  rewindHappened: boolean;

  // hints
  hintRequestCount: number;
  currentHint: Hint | null;

  // flashback
  beat: 1 | 2 | 3 | 4 | null;
  beat1Confirmed: boolean;
  beat4Presented: boolean;
  finalChoice: ChoiceId | null;

  // flow / misc
  emittedScares: ReadonlySet<ScareId>;  // each scare once (R13.5); reset on Restart
  restartConfirmationVisible: boolean;
  comingSoonNoticeVisible: boolean;
};
```

`Scored_Facts` is a derived view (`scoring.ts`), not a stored field, so "two sequences that record the same Scored_Facts" (P12) is well defined. Sets are kept as immutable values and compared by contents for the determinism and equality properties (P6, P11); the implementation may use readonly arrays with canonical (ID-sorted) order so structural equality is cheap and deterministic.

### Fresh_Run

```ts
function freshRun(phase: Phase, runId: number): RunState; // all facts at initial values, sets empty,
// counters 0, booleans false, beat = (phase==='ACT3' ? 1 : null), currentHint = null
```

A Fresh_Run at game load is `freshRun('START_MENU', 0)` (R3.1); after a Restart it is `freshRun(target, nextRunOrdinal++)` (R15.1, R15.2).

### HUD Stage model

`getStage` picks the **last** row whose condition holds (requirements Requirement 4 table), computed from `phase`, `collectedClues`, `obj05OpenedWhileLocked`, `phoneUnlocked`, `solvedConclusions`, `rewindHappened`, `beat`, and whether the Consequence is exposed. Each Stage maps to `objective`/`question` Text_Keys (OQ-12). The clock label is derived (R4.4–R4.6): `23:15` while Beat 4 or the Consequence is exposed, each Beat's date while Beats 1–3 are exposed, else `23:40`.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The engine is a pure deterministic reducer, so almost every functional rule is property-amenable. `requirements.md` already carries a consolidated P1–P29 table; this design keeps that numbering so each design property maps 1:1 to a requirement property, and each runs on Action sequences generated by fast-check over the **full Action alphabet** (including actions invalid for the current Phase, unknown IDs, and Preference changes). "Fresh" means the Fresh_Run state; "Fresh at T" means the Fresh_Run at Restart_Target T; "up to Run_Identity" ignores `runId` and the run part of event identities.

**Property reflection.** The prework classified many criteria as PROPERTY; several collapse into one statement and are kept merged here rather than duplicated: all clue-collection invariants (R4.2, R5.1, R5.2) fold into Property 1; every invalid/out-of-phase/unknown-ID no-op (R2.6, R5.4, R6.6, R7.11, R10.4, R11.3, R11.8, R11.11, R15.9, R15.11) folds into Property 13; all "same Scored_Facts ⇒ same Skill_Results" cases (R12.9, R14.2–R14.6, R14.8, R14.10) fold into Property 12; the TRAP_01 lifecycle (R7.1, R7.2, R7.6, R7.9, R7.10) folds into Property 26. The 29 that remain each add unique validation value.

### Property 1: Collected set is a duplicate-free count ≤ 7

For any Action sequence, the collected clue set contains no duplicates, the exposed counter X equals its size, X ≤ 7, and repeating the Collecting_Interaction of an already-collected clue leaves Run_State unchanged.

**Validates: Requirements 4.2, 5.1, 5.2**

### Property 2: Reconstruct availability and the fixed chain

For every one of the six solve orders of DED_01–DED_03, interleaved with arbitrary other Actions including closing and reopening the Deduction_Board, the Reconstruct_Action is available exactly when the Phase is ACT2, all three Conclusions are solved and no Rewind has happened, and the exposed Conclusion_Chain is always DED_01, DED_02, DED_03.

**Validates: Requirements 8.6, 8.7, 9.1, 9.2, 9.3, 9.6, 9.9**

### Property 3: Rewind and SCARE_05 happen at most once

For any Action sequence, at most one Rewind is recorded and SCARE_05 is emitted at most once.

**Validates: Requirements 9.4, 9.5, 13.4**

### Property 4: Final_Choice is the first valid choice and never changes

For any sequence containing choice Actions (repeated, duplicated or differing, before and after Beat4_Presented), the recorded Final_Choice is the choice mapped from the first choice Action received in Beat 4 after Beat4_Presented, and it changes no further.

**Validates: Requirements 11.1, 11.2, 11.3, 11.6, 11.8**

### Property 5: No choice means no ending

For any sequence without a choice Action in Beat 4 after Beat4_Presented, no Final_Choice is recorded and the Phase never reaches ACT4.

**Validates: Requirements 10.6, 11.4, 11.8**

### Property 6: Restart gives a clean run that keeps Preferences

For any sequence s and Restart_Target T offered at the end of s, `s + Restart(T)` gives Fresh at T up to Run_Identity, with the Preferences equal to those after s. For any s and continuation t, `s + Restart(T) + t` gives the same Run_State and Skill_Results as t applied to Fresh at T with the same Preferences, up to Run_Identity.

**Validates: Requirements 14.8, 15.1, 15.2, 16.3**

### Property 7: CLUE_07 is still collectable after a mistaken transfer

For any ACT1 sequence where the phone is unlocked, TRAP_01 is active, CLUE_07 is uncollected and at least one Mistaken_Transfer is recorded, appending close-warning, Close_Verify and marking one Officer_Finding collects CLUE_07.

**Validates: Requirements 7.4, 7.5, 7.6, 7.7**

### Property 8: Phone unlocks exactly on the correct PIN, with no attempt limit

For any sequence, the phone is unlocked exactly when a PIN submission equal to the phonePin occurred in ACT1 of the current Run, whether or not PIN_Known was recorded. Every other submission leaves the phone locked, with no limit on attempts.

**Validates: Requirements 6.4, 6.5, 6.7**

### Property 9: Only exact requiredClues sets solve conclusions

For any Combination of collected clues that does not equal a requiredClues set, submission solves no Conclusion. Every solved Conclusion had its exact requiredClues set submitted, whether or not all seven clues were collected at the time.

**Validates: Requirements 8.1, 8.3, 8.4, 8.5, 8.10**

### Property 10: Combination evaluation is set-based

Any permutation or duplication of the cards in a Combination gives the same Run_State.

**Validates: Requirements 8.2**

### Property 11: Determinism

Applying the same Action sequence to two Fresh_Runs with equal Preferences gives equal Run_State and equal Engine_Event sequences.

**Validates: Requirements 2.4, 2.5**

### Property 12: Skill_Results depend only on Scored_Facts

Two sequences that record the same Scored_Facts give the same Skill_Results, whatever the order of other Actions and whatever Hint requests they contain.

**Validates: Requirements 12.9, 14.2, 14.3, 14.4, 14.5, 14.6, 14.8, 14.10**

### Property 13: Invalid actions are no-ops

For any state and any Action that the listed requirements make invalid in its Phase or in the current Run_State (for example a thread Action while the phone is locked, or a Beat 4 presentation report while Beat 4 is not the exposed Beat), or that names an unknown ID, Run_State is unchanged and no Engine_Event is emitted.

**Validates: Requirements 2.6, 5.4, 6.6, 7.11, 10.4, 11.3, 11.8, 11.11, 15.9, 15.11**

### Property 14: Only allowed Phase transitions occur

Every Phase change in any sequence is one of the allowed transitions.

**Validates: Requirements 3.10**

### Property 15: Hints point at the right target

Every area Hint names an object holding an uncollected clue, and names OBJ_01 while the phone is locked and PIN_Known is not recorded. Every Conclusion_Question, Pair_Highlight and Full_Highlight refers to one unsolved Conclusion; a Pair_Highlight names two cards of its requiredClues and a Full_Highlight names all of them.

**Validates: Requirements 12.1, 12.2, 12.4, 12.5, 12.6**

### Property 16: SCARE_01–03 fire at most once and event identities are unique

SCARE_01, SCARE_02 and SCARE_03 are each emitted at most once per Run, and every Engine_Event identity is unique within the Run.

**Validates: Requirements 13.1, 13.2, 13.3, 13.5**

### Property 17: Schema round trip and mutation rejection

Validating, serializing to JSON and validating again returns an equal value. Generated mutations of Case #01 data (duplicate ID, unknown clue reference, unknown object, duplicate requiredClues set, bad PIN, non-https/relative news link, equal or misordered scoreDelta, missing VI or EN key) are rejected with the offending field named.

**Validates: Requirements 1.3, 1.4, 1.5, 1.7, 1.8, 1.10**

### Property 18: Opening and closing the board preserves investigation state

Opening and closing the Deduction_Board any number of times leaves the collected clues, solved Conclusions, Wrong_Combinations and Scored_Facts unchanged and returns the Phase to ACT1.

**Validates: Requirements 3.7, 3.13, 8.9**

### Property 19: The chain and Reconstruct survive reopening the board

From any state with all three Conclusions solved and no Rewind, closing and reopening the Deduction_Board exposes the Conclusion_Chain and an available Reconstruct_Action again.

**Validates: Requirements 9.7, 9.8**

### Property 20: Pressing Transfer then closing the warning is idempotent

From any state where TRAP_01 is active, pressing the Transfer_Button k ≥ 1 times, each press followed by closing the warning, gives the same Run_State as one press followed by closing the warning.

**Validates: Requirements 7.3, 7.5, 7.8**

### Property 21: Hint tier and wrong-combination count never decrease

With all seven clues collected and at least one Conclusion unsolved, the Hint tier (Conclusion_Question, then Pair_Highlight, then Full_Highlight) never decreases within a Run, and the Wrong_Combination count never decreases within a Run.

**Validates: Requirements 12.2, 12.4, 12.6, 12.8**

### Property 22: Events after a Restart carry only the new Run_Identity

For any s, Restart(T) and continuation t, every Engine_Event exposed after the Restart carries the Run_Identity of the current Run, and none carries the Run_Identity of an earlier Run.

**Validates: Requirements 15.3, 15.10**

### Property 23: ACT4 is stable and shows the two non-chosen outcomes

In every state with Phase ACT4, the Alternative_Consequences are exactly the two outcomes other than the Final_Choice's outcome, and no Action other than a Restart changes the Final_Choice or any Skill_Result.

**Validates: Requirements 17.1, 17.2**

### Property 24: Phone_Actions enable exactly on the Beat 4 gate

A choice Action outside Beat 4, or in Beat 4 before Beat4_Presented, leaves Run_State unchanged. The Phone_Actions are exposed as enabled exactly when Beat 4 is exposed, Beat4_Presented is recorded and no Final_Choice is recorded.

**Validates: Requirements 11.3, 11.8, 11.9**

### Property 25: Preference changes do not affect Run_State or events

Inserting Language or Reduce_Effects changes anywhere in a sequence gives the same Run_State and the same Engine_Event sequence (same count, types and order) as the sequence without them.

**Validates: Requirements 16.2, 16.6**

### Property 26: TRAP_01 lifecycle and SCARE_04 once

For any sequence, SCARE_04 is emitted at most once per Run. While TRAP_01 is active, every opening of thread 2 exposes the message flood and the Transfer_Button. After Close_Verify, no later state in the Run exposes either.

**Validates: Requirements 7.1, 7.2, 7.6, 7.9, 7.10**

### Property 27: Find-the-source and Analyze are Pass or Good at ACT4

In every state with Phase ACT4, "Find the source" and "Analyze" are Pass or Good.

**Validates: Requirements 14.2, 14.3**

### Property 28: Request-restart then cancel is a round trip

From any state in ACT1, ACT2 or ACT3 without a Restart_Confirmation, requesting "Play this case again" and then cancelling returns an equal Run_State.

**Validates: Requirements 15.7, 15.8**

### Property 29: Case_Status across the Session

Within a Session, every CASE_SELECT before the first Run that reaches ACT4 exposes Case #02 as LOCKED, and every CASE_SELECT after it exposes Case #02 as COMING_SOON, across Restarts. Case #01 is always UNLOCKED and Case #03 always LOCKED.

**Validates: Requirements 3.3, 3.11, 16.3, 16.4**

## Error Handling

The engine has no I/O and no exceptions on the play path; "errors" are invalid inputs, which it absorbs, plus data validation, which it reports.

### Invalid actions (play path)

`dispatch` is total. Every handler returns the input Run_State unchanged and emits no event for an Action it does not recognise in the current Phase/Run_State, and ID-bearing Actions resolve against Case_Data first so an unknown ID is a no-op (R2.6, P13). There are no thrown errors, no partial state changes, and no silent event emission on a rejected Action. The Restart_Confirmation guard and the phone-lock guard are enforced before routing so that, for example, a `SUBMIT_COMBINATION` while a confirmation is showing, or a thread Action while the phone is locked, changes nothing (R15.11, R6.6).

### Data validation (build path)

`validateCaseData(data, locales)` is the single choke point. It runs `CaseDataSchema.safeParse` (shape, enums, PIN format, URL protocol, link count), then the cross-reference checks (duplicate IDs, dangling `requiredClues`, duplicate requiredClues sets, one-choice-per-outcome with strictly increasing `scoreDelta`, VI/EN key coverage). It returns a discriminated `CaseValidation`:

- On success: `{ ok: true, data }`.
- On failure: `{ ok: false, error: { issues: [{ path, message }] } }`, where each issue's `path` names the offending field (the id, the `requiredClues` index, `phonePin`, `flashbackChoices`, the `newsLinks` index, or the missing key + language). Zod issues carry `path` natively (`z.treeifyError`/`flattenError` available for display); cross-reference issues are built with the same `{ path, message }` shape.

`createEngine(data, locales)` calls the validator and, on `ok: false`, builds no Run and surfaces the error to the caller (R1.6). Because validation is pure and the accepted data is frozen for the Session, no validation runs again during play. JSON round-trip equality (R1.7) is a property, not a runtime path.

### Determinism as an error guard

The engine imports no clock and no random source (R2.5); the import-boundary check (R2.7) keeps React/Three/DOM out of `src/engine`. Any accidental nondeterminism surfaces immediately as a Property 11 failure.

## Testing Strategy

### Tooling

- **Vitest** (`^5.1`) as the runner; unit and property tests live beside the engine (`src/engine/**/*.test.ts`, `src/cases/**/*.test.ts`). Playwright E2E lives in `tests/e2e` and belongs to the room/UI specs, not here.
- **fast-check** (`^4.11`) via **@fast-check/vitest** (`^0.6`) `test.prop` for property tests. Every property test runs **≥ 100 iterations** (`{ numRuns: 100 }`, raised where the input space is large) and shrinks on failure.
- **Scripts** (added by the scaffold task, recorded in `structure.md` once green): `typecheck` → `tsc --noEmit`; `test` → `vitest --run`; `test:watch` → `vitest`; `lint` → `eslint .`. Tests are always run with `--run` (single pass), never watch mode, in CI/handoff.

### Generators (`src/engine/__fixtures__/arbitraries.ts`)

- `actionArb`: an `fc.oneof` over the **entire** Action union, including out-of-phase actions, unknown `caseId`/clue IDs, malformed PINs, and Preference changes, so sequences exercise the no-op paths (P13, P25).
- `sequenceArb = fc.array(actionArb, { maxLength: ~60 })`.
- `reachX` helpers: deterministic Action prefixes that drive a Fresh_Run to a target state (phone unlocked, all clues collected, a given solved set, Beat 4 presented, ACT4) so state-conditional properties (P2, P7, P15, P21, P23, P27) start from a valid state and then append `sequenceArb`.
- `solveOrderArb`: the six permutations of the three winning Combinations (P2).
- `caseMutationArb`: a valid base plus one mutation kind (duplicate id, dangling requiredClues, bad object, duplicate requiredClues set, bad PIN, bad URL, equal/misordered scoreDelta, dropped VI/EN key) for P17.

### Property tests

One property-based test per Property 1–29, each tagged with a comment referencing this design:

```ts
// Feature: case-engine, Property 11: Applying the same sequence to two Fresh_Runs
// with equal Preferences gives equal Run_State and equal Engine_Event sequences.
test.prop([sequenceArb, prefsArb])('determinism', (actions, prefs) => { /* ... */ });
```

Properties compare Run_State and event sequences **up to Run_Identity** where noted (P6, P11, P22) using a normaliser that strips `runId` and event `seq`. Set-valued fields compare by canonical (ID-sorted) contents.

### Example, edge and static tests

Complementing the properties (the requirements' "checked by examples or static checks" list):

- **Case #01 fixture & locales** (R1.1, R1.2, R1.5, R1.9): the data matches §11 IDs/pin/requiredClues/outcomes; `validateCaseData` is `ok:true`; every required key exists in VI and EN; the two §10.3 links are present and shared.
- **HUD per Phase/Stage** (R4.1, R4.3–R4.8): one assertion per Stage for objective/question/clock keys, including the Arrival-vs-Phone-locked distinction (OQ-15) and the three clock labels.
- **Phone & trap examples** (R6.1, R6.2, R5.6): lock-screen message, PIN_Known on OBJ_01, Leaflet_Read.
- **Beats walkthrough** (R10.1–R10.3, R10.5, R10.8): one linear run through Beats 1→4 asserting order, the `+2,400,000` result and no auto-advance.
- **Beat 4 & debrief per outcome** (R11.7, R11.10, R14.1, R14.9, R14.11, R14.12, R17.3–R17.6): one run per outcome (A/B/C), with and without a Mistaken_Transfer, asserting consequence money keys, the five Skill_Results, the non-blaming line, the share invitation, the scammed line, the fiction note, the two links with EN labels, and the three Rule Card rules.
- **Coming-soon notice** (R3.12), **game load** (R16.5).
- **Edge cases folded into generators**: single tab-2 mark keeps CLUE_05 uncollected (R5.3), empty/one-card and uncollected-card combinations (R8.5), duplicate/permuted combinations (R8.2/P10), repeated transfer presses (R7.8/P20).
- **Import boundary** (R2.7): an ESLint boundary rule (or `dependency-cruiser`, or a source-scan unit test) asserts `src/engine/**` imports no React, Three or DOM module. This is a static/smoke check, not a property.

### Why property-based testing fits here

The engine is pure logic with a large structured input space (Action sequences) and strong universal invariants (determinism, idempotence, monotonic counters, set-based evaluation, once-per-run events, restart isolation). That is the sweet spot for PBT: 100+ generated sequences find ordering and interleaving bugs that a handful of examples miss. Concrete content (exact wording, per-outcome debrief values, the Case #01 fixture) and the static import boundary are verified by example/smoke tests instead, because their behavior does not vary with generated input.

## Open items for the spec owner

1. **Wording moved out of Case_Data.** This design keeps Case_Data structural and moves clue titles/summaries, conclusions, captions and consequences into `src/locales` (keyed by convention), reinterpreting the §11 skeleton's literal `title`/`summary`/`conclusion` strings as the EN Locale_Text entries. This matches AGENTS.md (wording → script/locales; IDs/conditions → `src/cases`) but deviates from the literal §11 JSON. If the owner wants Case_Data to retain literal strings, say so before the schema task.
2. **TypeScript version.** Pinned to `~5.9` for typescript-eslint compatibility rather than the current `latest` (TS 7.0, Go port), per tech.md's instruction to re-check versions at install. Confirm or allow TS 6.0.x.

No conflict between requirements and script was found that forces a behavior choice; both items above are design decisions flagged for confirmation, not contradictions.
