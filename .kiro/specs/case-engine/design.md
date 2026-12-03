# Design Document

## Overview

`case-engine` is two plain-TypeScript modules plus a small framework-independent store:

- **`src/engine`** — the single source of Run_State and the holder of the Preferences. `dispatch(state, action)` is a pure, total reducer returning the next state and the Engine_Events that action emitted. It reads nothing but Case_Data and the Action sequence (no clock, no randomness, no React/Three/DOM, no `src/cases`/`src/locales`), so every Run is reproducible. It also defines the shared types (`CaseData`, `ValidationResult`, `TextKey`, the ID unions and `CaseCatalog`), the Required_Key_Set builder `requiredTextKeys`, and the `Engine_Store`.
- **`src/cases`** — the Case #01 Case_Data (structural fields only), the Zod `Case_Schema` and the cross-reference checks. `validateCaseData(data, locales)` produces the `ValidationResult` the Engine consumes. This module (not the Engine) imports `src/locales` to check key coverage.

World (`src/world`) and UI (`src/ui`) dispatch Actions and read Selectors through one shared `Engine_Store`; they hold no rules and never import each other. The `Composition_Root` (`src/app`, entered from `src/main.tsx`) validates the data, calls `createEngine`, creates the store, and renders World and UI; nothing imports `src/app`.

Requirement references use the `R<req>.<item>` IDs from `requirements.md`; correctness properties reuse its `P<n>` IDs; script sections use `§n`. Where a requirement and the owner-approved decisions differ, the requirement wins and the difference is reported in "Decisions recorded".

### Decisions that close open items

| Decision | Closes | Note |
|---|---|---|
| Player-facing wording lives **only** in `src/locales`, keyed by convention; Case_Data holds structural fields only. Clue wording from §6 "Clue obtained" lines (R1.15), Conclusion heading+text from §7 (R1.17), Case_Catalog titles from §2 (R1.18). | R1.1, R1.15, R1.17, R1.18, R2.8, OQ-16, OQ-28, OQ-29 | The §11 sample's `title`/`summary`/`conclusion` strings are a data sample for agents, not a source. |
| `skillTag` allowed set is exactly `{ "source_check", "analyze", "evaluate" }`. | R1.4 | Validated only; never read by scoring (PDC-3, R14.10). |
| The Case_Catalog is a fixed engine-side constant of exactly three entries in catalog order; each entry carries one title Text_Key, also used for the HUD title of Case #01. `SELECT_CASE` and `getCaseStatus` resolve caseIds against the catalog. | R1.18, R3.14, OQ-18, OQ-29 | Only `case_01_dem_xe_so` has Case_Data. |
| Area-hint object choice and unsolved-conclusion choice break ties by **lowest ID in fixed order** (OBJ_01→OBJ_05; DED_01→DED_03). | R12.1, R12.4, R12.2, R12.6 | The engine must be deterministic (R2.5); area Hints name only OBJ_01–OBJ_05 (OBJ_06 holds no clue). |
| `scoreDelta` values stay as in §11 (−30 / 10 / 50). Scoring reads only their **rank**. | R14.5, R1.10 | R1.10 enforces strictly increasing bad<neutral<best. |
| Build scripts: `typecheck` (`tsc --noEmit`), `test` (`vitest --run`), `test:watch` (`vitest`), `lint` (`eslint .`). | structure.md Commands table | The scaffold task adds these to `package.json` and records the green ones in `structure.md`. |

### Library choices (re-verified on npm 2026-12-02; re-verify at scaffold, per tech.md)

| Library | Version at design time | Why |
|---|---|---|
| TypeScript | `~5.9` | typescript-eslint 8.74 requires `typescript >=4.8.4 <6.1.0`; TS `latest` (7.0.2, the Go port) is outside that range, so the engine pins 5.9 for lint compatibility and revisits when typescript-eslint supports TS 7. TS 6.0.x is also acceptable. |
| Zod | `^4.6` | Zod 4 API: `z.strictObject`, `z.url({ protocol })` (uses `new URL()`, so `http` and relative URLs are rejected), `.superRefine`/`.check`, `z.treeifyError`. Used only by `src/cases`. |
| Vitest | `^5.1` | Test runner (latest 5.1.2). Requires Node ≥22.12 and Vite `^6.4 \|\| ^7 \|\| ^8` as a peer; Vite is present for the app. |
| fast-check | `^4.11` | Property-based testing engine (4.11.0). |
| @fast-check/vitest | `^0.6` | `test.prop` binding (0.6.1); peer Vitest `^4.1 \|\| ^5`. |
| ESLint + typescript-eslint | `^10` / `^8.74` | typescript-eslint 8.74 peer is eslint `^8.57 \|\| ^9 \|\| ^10`. ESLint 9 reached end of life 2026-08-06 and 10 is current, so the scaffold uses ESLint 10 (within the peer range); do not jump majors beyond the peer range without need. ESLint 10 (latest 10.16.0) declares `engines.node` `^20.19.0 \|\| ^22.13.0 \|\| >=24`, which sets the project floor at Node ≥22.13. The import boundary (R2.7) uses `no-restricted-imports` `patterns`/`regex`, scoped with flat-config `files`/`ignores`. |

Node 22 (≥22.13). The floor comes from ESLint 10's `engines.node` (`^22.13.0` on the 22 line), which is stricter than Vitest's ≥22.12. The scaffold task verifies peer compatibility with Node 22 and commits the lockfile. The Engine has no runtime dependency on Zod; only `src/cases` does.

## Architecture

### Dependency direction

```text
src/main.tsx ──► src/app (Composition_Root, creates the one Engine_Store)
                    │
                    └──► src/engine, src/cases, src/locales, src/world, src/ui

src/world ──► src/engine ◄── src/cases ──► src/locales
                  ▲                             ▲
                  └─────────── src/ui ──────────┘
```

Every arrow points from the importer to the imported module: `A ──► B` means A imports B, as in tech.md.

- `src/engine` production source imports only plain-TS modules. It imports no React, Three or DOM, and no module from `src/cases`, `src/locales`, `src/world` or `src/ui` (R2.7). Case_Data reaches it as a plain value inside a `ValidationResult` passed to `createEngine`. `EngineState` holds **no** Locale_Text (R2.8).
- `src/cases` imports `src/engine` types (for `CaseData`, `ValidationResult`, `TextKey`, `CaseCatalog`, `requiredTextKeys`), Zod, and `src/locales` (to check key coverage). `src/cases` → `src/engine` is the arrow in tech.md.
- `src/locales` is plain data that imports nothing: one `Record<string, string>` per Language. `src/cases` checks those dictionaries against `requiredTextKeys`. `src/locales` is imported by `src/cases` (validation), `src/ui` (rendering) and `src/app`; the Engine never imports it.
- `src/world` imports `src/engine` only; `src/ui` imports `src/engine` and `src/locales` (to render the wording for Text_Keys). They never import each other. Each reads the shared store through a `useSyncExternalStore` hook in its own layer.
- `src/app` (and only it) imports everything and wires the one `Engine_Store`; nothing imports `src/app`.

The import boundary is enforced by an ESLint `no-restricted-imports` rule scoped with flat-config `files: ['src/engine/**']` and `ignores: ['src/engine/**/*.test.ts', 'src/engine/**/__fixtures__/**']`, so test and fixture files under `src/engine` may import `src/cases`, `src/locales`, Vitest and fast-check without widening what production source may import.

### The dispatch cycle

```mermaid
flowchart LR
  WUI["world / ui<br/>(dispatch via store)"] -->|Action| ST["Engine_Store.dispatch"]
  ST -->|pure reducer| D["dispatch(state, action)"]
  D -->|next EngineState| S[(committed state)]
  D -->|EngineEvent[]| EV["events this action emitted"]
  S -->|getState + Selectors| WUI
  EV -->|SCARE_xx, CLUE_COLLECTED| WUI
```

`dispatch` is the only way Run_State changes (R2.2). It is pure and total: for any `(state, action)` it returns `{ state, events }`, defaulting to the unchanged state and an empty event list when the action is invalid in the current Phase/Run_State or names an unknown ID (R2.6, P13).

### Phase state machine

```mermaid
stateDiagram-v2
  [*] --> START_MENU
  START_MENU --> CASE_SELECT: START_GAME
  CASE_SELECT --> CASE_BRIEFING: SELECT_CASE(case_01_dem_xe_so)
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

These are the only Phase changes (R3.10, P14). `SELECT_CASE` on a LOCKED or COMING_SOON case does not change Phase (R3.5, R3.12). Selecting Case #01 while the Coming_Soon_Notice is exposed hides the notice and moves to CASE_BRIEFING (R3.17). A Restart replaces the whole Run_State with a Fresh_Run at the Restart_Target (R15.1); the `RESTART_*`/`CONFIRM_RESTART` arrows are those replacements.

### Module layout

```text
src/main.tsx       Vite entry: imports src/app and mounts it. No logic.
src/app/
  compose.ts       validateCaseData(case01, locales) -> createEngine -> createStore
  App.tsx          renders the error screen on validation failure, else World + UI
  (nothing imports src/app)

src/engine/
  index.ts        public API: createEngine, createStore, selectors, requiredTextKeys, all exported types
  store.ts        Engine_Store: getState, dispatch, subscribe, subscribeEvents (Requirement 18)
  state.ts        EngineState, RunState, Preferences, freshRun(), freshEngine()
  actions.ts      Action union + action constructors (helpers for world/ui)
  events.ts       EngineEvent union, EventId, the per-run seq stamp
  phase.ts        Phase union, ALLOWED_TRANSITIONS table
  ids.ts          ClueId, DedId, ChoiceId, ObjId, ScareId, SkillId, SkillLevel, Outcome, SkillTag unions
  catalog.ts      CaseCatalog constant (three entries, title Text_Keys)
  reducer.ts      dispatch(): routing (prefs -> restart-confirmation guard -> restart -> phase handler), stamps events, clears hints
  handlers/
    menu.ts          START_MENU, CASE_SELECT, CASE_BRIEFING (incl. DISMISS_COMING_SOON_NOTICE)
    investigation.ts ACT1: objects, clues, phone, PIN, TRAP_01, scares, OPEN_DEDUCTION_BOARD, REQUEST_HINT
    deduction.ts     ACT2: SUBMIT_COMBINATION, CLOSE_DEDUCTION_BOARD, PRESS_RECONSTRUCT, REQUEST_HINT
    flashback.ts     ACT3: CONFIRM_TEST_DEPOSIT, ADVANCE_BEAT, REPORT_BEAT4_PRESENTED, CHOOSE, PROCEED_FROM_CONSEQUENCE
    restart.ts       restart targets + Restart_Confirmation (run before phase handlers)
    preferences.ts   SET_LANGUAGE, SET_REDUCE_EFFECTS, Case_01_Finished
  selectors.ts    read-only functions over EngineState (listed below)
  hints.ts        computeHint / computeHintTier (pure); maybeClearHint
  scoring.ts      ScoredFacts -> SkillResults, debrief assembly
  textkeys.ts     Text_Key builders + requiredTextKeys(caseData)

src/cases/
  schema.ts       Zod schemas: clue, deduction, choice, CaseDataSchema
  crossref.ts     cross-reference checks (ids, requiredClues, duplicate sets, choices, locale coverage)
  validate.ts     validateCaseData(data, locales) -> ValidationResult (safeParse + crossref)
  case-01.ts      the Case #01 Case_Data value (structural)
  index.ts        re-exports case01, validateCaseData

src/locales/      plain data, imports nothing
  vi.ts, en.ts    Record<string, string>
  index.ts        { vi, en } and enMeta (USD rate + date, §4), read by no engine rule
```

## Components and Interfaces

### Phases

```ts
type Phase =
  | 'START_MENU' | 'CASE_SELECT' | 'CASE_BRIEFING'
  | 'ACT1' | 'ACT2' | 'ACT3' | 'ACT4';
```

`ACT1`=ACT1_INVESTIGATION_3D, `ACT2`=ACT2_DEDUCTION_BOARD, `ACT3`=ACT3_FLASHBACK_POV, `ACT4`=ACT4_DEBRIEF (glossary). Whether the Deduction_Board is open is exactly `phase === 'ACT2'`; no separate flag.

### Case_Catalog

```ts
type CaseStatus = 'UNLOCKED' | 'LOCKED' | 'COMING_SOON';

const CASE_CATALOG = [
  { caseId: 'case_01_dem_xe_so', titleKey: 'case.case_01_dem_xe_so.title' },
  { caseId: 'case_02',           titleKey: 'case.case_02.title' },
  { caseId: 'case_03',           titleKey: 'case.case_03.title' },
] as const;
```

A fixed engine-side constant (R3.14, OQ-18). `getCaseStatus(caseId)` and `SELECT_CASE` resolve `caseId` against it; a caseId outside the catalog is a no-op (R2.6, R3.5). The Case #01 `titleKey` is also the HUD case title (R4.1, OQ-29). Only `case_01_dem_xe_so` has Case_Data; `CaseData.caseId` must equal the catalog's Case #01 id (R1.14).

### Actions

The full Action alphabet dispatched by World/UI. Unknown IDs and out-of-phase actions are absorbed by the no-op default (R2.6, P13).

```ts
type Action =
  // flow
  | { type: 'START_GAME' }                                   // R3.2
  | { type: 'SELECT_CASE'; caseId: string }                  // R3.4, R3.5, R3.12, R3.17
  | { type: 'ACCEPT_CASE' }                                  // R3.6
  | { type: 'DISMISS_COMING_SOON_NOTICE' }                   // R3.15, R3.16
  | { type: 'OPEN_DEDUCTION_BOARD' }                         // R3.7
  | { type: 'CLOSE_DEDUCTION_BOARD' }                        // R3.13
  // ACT1 objects / clues
  | { type: 'OPEN_OBJ01_CLOSEUP' }                           // CLUE_01, PIN_Known (R6.1)
  | { type: 'CLOSE_OBJ01_CLOSEUP' }                          // SCARE_01 first close after first open (R13.1)
  | { type: 'PICK_UP_LOAN_NOTE' }                            // OBJ_02 -> CLUE_02, SCARE_02
  | { type: 'READ_LEAFLET' }                                 // OBJ_02 -> Leaflet_Read (R5.6)
  | { type: 'EXAMINE_OBJ03' }                                // -> CLUE_03
  | { type: 'CHECK_DOMAIN' }                                 // OBJ_04 tab1 -> CLUE_04
  | { type: 'MARK_TAB2_ANOMALY'; anomaly: 'SIX_FINGER' | 'CERT_TEXT' } // both -> CLUE_05; six-finger first -> SCARE_03
  | { type: 'USE_XRAY_THREAD1' }                             // OBJ_05 -> CLUE_06 (phone must be unlocked)
  // ACT1 phone
  | { type: 'OPEN_PHONE' }                                   // OBJ_05: clears Wrong_Passcode_Message; records opened-while-locked
  | { type: 'SUBMIT_PIN'; pin: string }                      // R6.4 / R6.5
  | { type: 'OPEN_THREAD'; thread: 1 | 2 }                   // thread 2 first open -> TRAP_01 (R7.1)
  | { type: 'PRESS_TRANSFER' }                               // R7.3 / R7.8 / R7.14
  | { type: 'CLOSE_WARNING' }                                // R7.5 / R7.13
  | { type: 'CLOSE_VERIFY' }                                 // R7.6 / R7.12
  | { type: 'MARK_OFFICER_FINDING'; finding: 'INSIGNIA' | 'NAMEPLATE' | 'ACCOUNT' } // R7.7 / R7.11
  // ACT2 board
  | { type: 'SUBMIT_COMBINATION'; clues: string[] }          // R8.1-8.5, 8.10, 8.11 (every entry checked before dedup)
  | { type: 'PRESS_RECONSTRUCT' }                            // R9.4 (only when available)
  // ACT3 flashback
  | { type: 'CONFIRM_TEST_DEPOSIT' }                         // Beat 1 (R10.2, R10.9)
  | { type: 'ADVANCE_BEAT' }                                 // R10.3 / R10.4 / R10.8
  | { type: 'REPORT_BEAT4_PRESENTED' }                       // UI reports presentation done (R11.7, R11.11)
  | { type: 'CHOOSE'; phoneAction: 'TRANSFER' | 'DECLINE' | 'ANSWER' } // -> CHOICE_A/B/C (R11.6)
  | { type: 'PROCEED_FROM_CONSEQUENCE' }                     // R11.5 / R11.13 -> ACT4
  // hints
  | { type: 'REQUEST_HINT' }                                 // press H (R12)
  // restart
  | { type: 'RESTART_PLAY_AGAIN' }                           // ACT4 -> CASE_BRIEFING (R15.4)
  | { type: 'RESTART_TO_BOARD' }                             // ACT4 -> CASE_SELECT (R15.5)
  | { type: 'REQUEST_RESTART' }                              // Pause (ACT1-3) -> Restart_Confirmation (R15.7)
  | { type: 'CONFIRM_RESTART' }                              // R15.6 -> CASE_BRIEFING
  | { type: 'CANCEL_RESTART' }                               // R15.8
  // preferences (valid in any phase; never touch Run_State)
  | { type: 'SET_LANGUAGE'; language: 'VI' | 'EN' }          // R16.2
  | { type: 'SET_REDUCE_EFFECTS'; on: boolean };             // R16.2
```

`REPORT_BEAT4_PRESENTED` is how the UI reports Beat-4 presentation completion as an Action rather than as elapsed time (requirements "Time" note; R11.7). The Engine never advances beats or ends Beat 4 on its own (R10.8, R10.6).

### Engine_Events

```ts
type ScareId = 'SCARE_01' | 'SCARE_02' | 'SCARE_03' | 'SCARE_04' | 'SCARE_05';
type EventId = { runId: number; seq: number }; // seq increases per event within the Run

type EngineEvent =
  | { kind: 'SCARE'; scare: ScareId; id: EventId }
  | { kind: 'CLUE_COLLECTED'; clueId: ClueId; id: EventId };
```

`dispatch` returns the events a single Action emitted; concatenating per-Action arrays over a sequence gives the Run's event sequence (R2.3, R13.5). Each event carries the Run's Run_Identity (`runId`) and a `seq` unique within the Run, so World/UI play each once (R13.5, R15.10). The Engine emits the **same** events whether Reduce_Effects is on or off (R16.6, P25); toning down is World/UI rendering. Events are stamped in `reducer.ts` from `run.nextSeq`, so emission is deterministic.

### Reducer routing

```ts
function dispatch(state: EngineState, action: Action): { state: EngineState; events: EngineEvent[] };
```

Routing order, evaluated top to bottom; the first step that owns the Action handles it (this removes the old contradiction where `REQUEST_RESTART` fell through to a phase handler):

1. **Preference actions** (`SET_LANGUAGE`, `SET_REDUCE_EFFECTS`): update `state.prefs` only, in any Phase, never touching `state.run` and emitting no event (R16.2, P25).
2. **Restart_Confirmation guard**: while `run.restartConfirmationVisible` is true, only `CONFIRM_RESTART` (Restart to CASE_BRIEFING, R15.6) and `CANCEL_RESTART` (clear the flag, R15.8) do anything; every other Action, including `REQUEST_RESTART` and preference-less actions, is a no-op (R15.11).
3. **Restart routing** (no confirmation visible), evaluated before any phase rule (R15.12):
   - `REQUEST_RESTART`: in ACT1/ACT2/ACT3 set `restartConfirmationVisible = true` and change nothing else; elsewhere no-op (R15.7, R15.9).
   - `RESTART_PLAY_AGAIN`: in ACT4 Restart to CASE_BRIEFING; elsewhere no-op (R15.4, R15.9).
   - `RESTART_TO_BOARD`: in ACT4 Restart to CASE_SELECT; elsewhere no-op (R15.5, R15.9).
   - `CONFIRM_RESTART` / `CANCEL_RESTART` with no confirmation visible: no-op (R15.9).
4. **Phase handler**: the remaining Action is routed to the handler for `state.run.phase`. Each handler is a pure function `(run, action, caseData, emit) => run'` where `emit` appends an event (the reducer assigns the `EventId` from `nextSeq`). A handler returns the input `run` unchanged for any Action it does not recognise in its Phase (R2.6, P13). ID-bearing Actions resolve against Case_Data/Catalog first: `SELECT_CASE` checks its `caseId`, and `SUBMIT_COMBINATION` checks every entry of `clues` as dispatched, before dedup. Any unknown ID makes the whole Action a no-op (R2.6, R8.11, P10, P13).
5. **Hint clearing**: after the phase handler, `maybeClearHint(run')` clears `run.currentHint` if its target is no longer valid (R12.10, R12.11) or the Rewind just happened (R12.12). Restart clears it by building a Fresh_Run. The Current_Hint is never *set* here, only cleared (R12.13, P31).

Because `REQUEST_RESTART` only sets the flag, `CANCEL_RESTART` restoring Run_State is just clearing that flag; no pre-request snapshot is needed, and request-then-cancel is an exact round trip (R15.8, P28).

Handler ownership (each Action owned by exactly one step/handler):

| Handler | Phases | Actions it owns |
|---|---|---|
| preferences (step 1) | any | SET_LANGUAGE, SET_REDUCE_EFFECTS |
| restart (steps 2–3) | any | REQUEST_RESTART, CONFIRM_RESTART, CANCEL_RESTART, RESTART_PLAY_AGAIN, RESTART_TO_BOARD |
| menu | START_MENU, CASE_SELECT, CASE_BRIEFING | START_GAME, SELECT_CASE, DISMISS_COMING_SOON_NOTICE, ACCEPT_CASE |
| investigation | ACT1 | OPEN/CLOSE_OBJ01_CLOSEUP, PICK_UP_LOAN_NOTE, READ_LEAFLET, EXAMINE_OBJ03, CHECK_DOMAIN, MARK_TAB2_ANOMALY, USE_XRAY_THREAD1, OPEN_PHONE, SUBMIT_PIN, OPEN_THREAD, PRESS_TRANSFER, CLOSE_WARNING, CLOSE_VERIFY, MARK_OFFICER_FINDING, OPEN_DEDUCTION_BOARD, REQUEST_HINT |
| deduction | ACT2 | SUBMIT_COMBINATION, CLOSE_DEDUCTION_BOARD, PRESS_RECONSTRUCT, REQUEST_HINT |
| flashback | ACT3 | CONFIRM_TEST_DEPOSIT, ADVANCE_BEAT, REPORT_BEAT4_PRESENTED, CHOOSE, PROCEED_FROM_CONSEQUENCE |

`REQUEST_HINT` is owned only by the ACT1 and ACT2 handlers; in any other Phase no handler claims it, so it is a no-op (R12.14). ACT4 has no non-restart Action, matching the menu/restart-only exit from the debrief.

### OBJ_01 close-up, clue collection and SCARE_01

OBJ_01 is tracked by two facts: `obj01EverOpened` (ever opened in the Run) and the once-per-run `SCARE_01` membership in `emittedScares`. No "currently open" flag is kept, because a flag that flips on reopen would change Run_State and so violate R5.7 and P1 (see "Decisions recorded").

- `OPEN_OBJ01_CLOSEUP`: if `!obj01EverOpened`, collect CLUE_01 (emit `CLUE_COLLECTED`), set `pinKnown`, set `obj01EverOpened`. If already opened, no change and no event (R5.7, R6.1, P1).
- `CLOSE_OBJ01_CLOSEUP`: if `obj01EverOpened` and `SCARE_01` is not yet emitted, emit `SCARE_01` and add it to `emittedScares` (R13.1). Otherwise no change and no event — a close before any opening, or after `SCARE_01` was emitted, is a no-op (R13.6, P16).

Each other Collecting_Interaction (requirements Requirement 5 table) maps to one Action; collecting a clue adds it once and emits `CLUE_COLLECTED` once; repeating is a no-op with no event (R5.1, R5.2, R5.8, P1). All collection is ACT1-only (R5.4). CLUE_05 needs **both** tab-2 anomalies; marking one keeps CLUE_05 uncollected but records the mark (R5.3). A not-yet-marked Officer_Finding or the second tab-2 anomaly still records after its clue is collected, because the marks feed "Analyze" (R5.3, R7.7, R14.3).

| Clue | Action | Extra effects |
|---|---|---|
| CLUE_01 | `OPEN_OBJ01_CLOSEUP` (first open) | sets `pinKnown` (R6.1) |
| CLUE_02 | `PICK_UP_LOAN_NOTE` | emits SCARE_02 (R13.2) |
| CLUE_03 | `EXAMINE_OBJ03` | — |
| CLUE_04 | `CHECK_DOMAIN` | drives Find-the-source scoring |
| CLUE_05 | `MARK_TAB2_ANOMALY` ×2 | six-finger first time emits SCARE_03 (R13.3) |
| CLUE_06 | `USE_XRAY_THREAD1` | needs phone unlocked (R6.6); drives Analyze scoring |
| CLUE_07 | `MARK_OFFICER_FINDING` (after Close_Verify) | records Officer_Finding; count feeds Analyze |

### Phone PIN gate

- `OPEN_PHONE` (OBJ_05): clears `wrongPasscodeVisible` (R6.8); if the phone is still locked, records `obj05OpenedWhileLocked` for the Phone-locked Stage (R4.8, OQ-15).
- `SUBMIT_PIN { pin }` in ACT1 while locked: if `pin === caseData.phonePin`, unlock the phone for the rest of the Run and clear `wrongPasscodeVisible` (R6.4, R6.9); the correct PIN is accepted whether or not `pinKnown` is recorded (R6.4) and with no attempt limit (R6.7). Any other PIN keeps the phone locked and sets `wrongPasscodeVisible` (R6.5). A submission while unlocked is a no-op (R6.11).
- While the phone is locked, exactly these thread Actions are no-ops: `OPEN_THREAD`, `USE_XRAY_THREAD1`, `PRESS_TRANSFER`, `CLOSE_VERIFY`, `MARK_OFFICER_FINDING` (R6.6). Every other Action takes effect under its own rules.

`wrongPasscodeVisible` and `pinKnown` are independent, so the Find_Passcode_Message and the Wrong_Passcode_Message can be exposed at once (R6.10, P34).

### TRAP_01 sub-state machine

`run.trap` is one enum plus `run.mistakenTransfer` and the Officer_Finding set. The message flood and the Transfer_Button are visible **iff** `trap === 'FLOODING'` (R7.14): the Transfer_Button never exists without the flood.

```mermaid
stateDiagram-v2
  [*] --> UNOPENED
  UNOPENED --> FLOODING: OPEN_THREAD(2) / TRAP_01 active, SCARE_04 (first ever)
  FLOODING --> FLOODING: OPEN_THREAD(2) / flood again, no SCARE_04 (R7.9)
  FLOODING --> WARNING:  PRESS_TRANSFER / record Mistaken_Transfer once, stop flood (R7.3/R7.8)
  WARNING  --> CALM:     CLOSE_WARNING  / messages readable, Close_Verify available (R7.5)
  WARNING  --> FLOODING: OPEN_THREAD(2) / reopened while active -> flood again (R7.9)
  CALM     --> FLOODING: OPEN_THREAD(2) / reopened while active -> flood again (R7.9)
  FLOODING --> ENDED:    CLOSE_VERIFY   / dismiss flood, remove button for run (R7.6)
  WARNING  --> ENDED:    CLOSE_VERIFY   / dismiss flood + warning, remove button (R7.6, OQ-19)
  CALM     --> ENDED:    CLOSE_VERIFY   / dismiss flood, remove button for run (R7.6)
  ENDED    --> ENDED:    OPEN_THREAD(2) / readable, marking enabled (R7.10)
```

- TRAP_01 is "active" in `FLOODING`, `WARNING`, `CALM`; it ends only at `CLOSE_VERIFY`, in every active state including while the Mistaken_Transfer warning shows (R7.2, R7.6, OQ-19), never on a timer (the Engine has no time input).
- `PRESS_TRANSFER` takes effect only in `FLOODING` (flood exposed); elsewhere it is a no-op (R7.14). The first press records a Mistaken_Transfer; later presses re-show the warning and leave Scored_Facts unchanged (R7.8, OQ-3), so press+close-warning is idempotent after the first (P20).
- `CLOSE_WARNING` takes effect only in `WARNING` (R7.5); elsewhere no-op (R7.13).
- `MARK_OFFICER_FINDING` takes effect only in `ENDED` (R7.7); before Close_Verify it is a no-op (R7.11). The first finding marked in `ENDED` collects CLUE_07 if uncollected, whether or not a Mistaken_Transfer happened (R7.7, P7).
- SCARE_04 fires once, on the first entry to `FLOODING` from `UNOPENED` (R7.1, P26).

### Deduction board

`SUBMIT_COMBINATION` first validates the raw list, then evaluates it as a **set** of clue IDs (R8.2, R8.11, P10, OQ-30):

- If any entry of `action.clues` as dispatched, checked before duplicates are removed, is not a clue ID of Case_Data → no-op: Run_State is unchanged, including `wrongCombinations`, and no event is emitted (R2.6, R8.11).

Only then is `S` built by removing duplicates (order-independent), and the rules below apply:

- If any member is uncollected, or `|S| < 2` → no-op (R8.5).
- Else if `S` equals the `requiredClues` of an **unsolved** Conclusion → mark it solved and expose its heading and text Text_Keys (R8.1).
- Else if `S` equals the `requiredClues` of an **already-solved** Conclusion → no-op (R8.4).
- Else (no Conclusion has exactly `S`, including subsets/supersets) → `wrongCombinations += 1`, no Conclusion solved (R8.3).

Examples, with CLUE_03 and CLUE_04 collected, DED_02 unsolved and `wrongCombinations = 0`:

- `[CLUE_03, CLUE_04, CLUE_99]` → no-op; `wrongCombinations` stays 0 and no event is emitted.
- `[CLUE_04, CLUE_03, CLUE_04]` → `S = {CLUE_03, CLUE_04}` solves DED_02; `wrongCombinations` stays 0.

A solved Conclusion is exposed with its heading and text Text_Keys from the Action that solves it until the Run ends, in every Phase, through `getSolvedConclusionCards` in the order DED_01, DED_02, DED_03 (R8.1, R8.12, P37).

Conclusions solve in any order (R8.6); solving DED_03 first keeps ACT2 with Reconstruct unavailable (R8.7). Closing the board keeps clues, solved set and `wrongCombinations` (R8.9, P18). `wrongCombinations` counts from run start, including submissions made before all seven clues are collected (R8.10, R12.8).

### Reconstruct / Rewind

`reconstructAvailable(run)` = `phase === 'ACT2' && solvedCount === 3 && !rewindHappened` (R9.1, R9.2, R9.9). `PRESS_RECONSTRUCT` while available records the Rewind, emits SCARE_05, moves to ACT3 and exposes Beat 1 (R9.4); while unavailable (including after the Rewind, and always in ACT1) it is a no-op with no event (R9.5, R9.9, P3). The Conclusion_Chain selector returns the cards of DED_01, DED_02, DED_03 in that order, each with its heading and text keys, regardless of solve order when all three are solved (R9.3, R9.6, P2). In ACT1, with all three solved and no Rewind, the Reconstruct Stage objective points to the board (R9.8), while the Reconstruct_Action itself stays unavailable (R9.9).

### Flashback beats and the final choice

`run.beat ∈ {1,2,3,4}` while a Beat is exposed in ACT3, and `null` otherwise (including while the Consequence is exposed). Order is fixed (R10.1).

- `CONFIRM_TEST_DEPOSIT`: only in Beat 1 and only once; sets `beat1Confirmed`, exposing the `+2,400,000 VND` result (R10.2). Outside Beat 1 or after Confirm → no-op (R10.9).
- `ADVANCE_BEAT`: moves 2→3, 3→4, and 1→2 only after `beat1Confirmed` (R10.3). It is a no-op in Beat 1 before Confirm, in Beat 4, and while no Beat is exposed (incl. the Consequence) (R10.4). Nothing advances automatically (R10.8). Actions in Beats 1–3 never touch Scored_Facts (R10.7).
- `REPORT_BEAT4_PRESENTED`: sets `beat4Presented` only while Beat 4 is the exposed Beat and no Final_Choice is recorded (R11.7); reported in any other Beat/Phase, or after the choice, it is a no-op (R11.11, P13).
- `CHOOSE`: records `finalChoice` only when `beat === 4 && beat4Presented && finalChoice === null`, mapping `TRANSFER→CHOICE_A`, `DECLINE→CHOICE_B`, `ANSWER→CHOICE_C` (R11.1, R11.6). Recording sets `beat = null` and exposes the Consequence, with the Phase kept at ACT3 (R11.1). A `CHOOSE` before `beat4Presented`, outside Beat 4, or after a Final_Choice is recorded is a no-op (R11.2, R11.3, R11.8, P4, P24). Beat 4 and the Consequence are never exposed together (R11.12, P30).
- `PROCEED_FROM_CONSEQUENCE`: valid iff the Consequence is exposed (`phase === 'ACT3' && finalChoice !== null`); it then moves to ACT4 and sets the `Case_01_Finished` Preference (R11.5, R16.4). While no Consequence is exposed it is a no-op (R11.13).

Consequence money/text per outcome come from fixed Text_Keys (R11.10).

**Explanations (R10.10–R10.12, R11.14, P38, OQ-34).** The §9 explanation lines need no new Action, no new RunState field and no Scored_Fact (R10.7). Every condition they depend on is already in Run_State:

- **Beat 1**: `beat.1.explanation` is exposed with `beat.1.depositResult` once `beat1Confirmed` is true, and neither is exposed before Confirm (R10.10, R10.12).
- **Beats 2 and 3**: `beat.2.explanation` / `beat.3.explanation` are exposed for as long as that Beat is exposed (R10.11). Showing the line only after the Beat's effect has played is UI presentation, so the Engine needs no "effect finished" fact.
- **Beat 4**: no explanation key is exposed (R10.12).
- **Consequence**: the existing `consequence.<outcome>.text` key holds the §9 Result sentence followed by the §9 Explanation sentence of that outcome; `consequence.<outcome>.money` stays the R11.10 money statement. Only the recorded Final_Choice's outcome is exposed (R11.14).

State was not added because each line is a function of `beat`, `beat1Confirmed` and `finalChoice`. An extra flag would duplicate those facts, enlarge the Restart reset list, and add Run_State that P11, P25 and P30 would have to cover without any behavior gain.

### Hints (`hints.ts`)

`computeHintTier(run, caseData)` is a pure function of the run facts, separate from `run.currentHint`. `REQUEST_HINT` (ACT1/ACT2 only) increments `hintRequestCount` (R12.3), never changes Scored_Facts (R12.9, P12), and sets `run.currentHint` to the Hint for the tier the request computes:

```text
function computeHint(run, caseData):
  if phoneLocked and not pinKnown:          # R12.5 (takes priority over the area tier)
      return PasscodeAreaHint(object = OBJ_01)
  if clueCount < 7:                          # R12.1
      return AreaHint(object = lowest of OBJ_01..OBJ_05 holding an uncollected clue)
  if solvedCount < 3:                        # all 7 collected, some conclusion unsolved
      target = first unsolved in [DED_01, DED_02, DED_03]
      if wrongCombinations < 2:  return ConclusionQuestion(target)         # R12.4
      if wrongCombinations <= 3: return PairHighlight(target.requiredClues[0..1])  # R12.2
      return FullHighlight(target.requiredClues)                           # R12.6
  if solvedCount == 3 and not rewindHappened:                             # R12.7
      return ReconstructPointer()
```

`computeHintTier` returns the ordinal `Conclusion_Question < Pair_Highlight < Full_Highlight` used by P21; it is monotonic non-decreasing within a Run because `wrongCombinations` only grows and `solvedCount`/`clueCount` only grow. Area Hints name only OBJ_01–OBJ_05 (OBJ_06 holds no clue). Tie-breaks pick the lowest ID in fixed order.

`maybeClearHint(run)` runs after each dispatch and clears `currentHint` when its target stops being valid: an area Hint whose named object now holds no uncollected clue (R12.10); a passcode Hint (`PASSCODE`, naming OBJ_01) once CLUE_01 is collected (R12.15), which is the same moment R12.10 would clear an OBJ_01 area Hint because OBJ_01 holds only CLUE_01; or a Conclusion-targeting Hint whose Conclusion is now solved (R12.11). The Rewind and a Restart also clear it (R12.12). No clearing computes or reveals a replacement Hint; only a later `REQUEST_HINT` sets one (R12.13). P15 checks that every exposed Hint is valid, including "a passcode Hint only while CLUE_01 is uncollected"; P31 checks that every non-request change is one of the clearings R12.10, R12.11, R12.12 or R12.15.

The stored `run.currentHint` has type `Hint` and holds no Text_Key. `getCurrentHint` adds the key when it builds the `HintView` (see Selectors).

### Skill_Result computation (`scoring.ts`)

Scored_Facts is a derived view of Run_State (glossary, §10.2), not a stored field, so "two sequences that record the same Scored_Facts" (P12) is well defined:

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

Skill_Levels (R14.2–R14.6), computed only from Scored_Facts of the current Run (R14.8, R14.10, P12):

| Skill | Needs_Attention | Pass | Good |
|---|---|---|---|
| Find the source | (unreachable at ACT4, P27) | `checkDomainUsed && !leafletRead` | `checkDomainUsed && leafletRead` |
| Analyze | (unreachable, P27) | both tab-2 anomalies & X-Ray & 1–2 findings | both tab-2 anomalies & X-Ray & 3 findings |
| Evaluate | `mistakenTransfer` | — | otherwise |
| Act correctly | lowest-`scoreDelta` choice (CHOICE_A) | middle (CHOICE_B) | highest (CHOICE_C) |
| Share responsibly | CHOICE_A or CHOICE_B | — | CHOICE_C |

Each result carries the skill name key `debrief.skill.<skill>.name`, the level label key `debrief.level.<level>` and the "what you did" line Text_Key `debrief.line.<skill>.<level>` of its `(skill, level)` pair (R14.9, R19.3, R19.8). "Act correctly" ranks the recorded Final_Choice's `scoreDelta` against the other two in Case_Data (R14.5). Reaching ACT4 requires all three Conclusions, hence CLUE_04–CLUE_07 and the facts behind them, so "Find the source" and "Analyze" can only be Pass or Good (R14 note, P27). `skillTag` and Hint counts never enter scoring (R14.10, PDC-3).

The debrief (`getDebrief`, R14.1, R17) additionally exposes: the single four-step Debrief_Timeline, each step one Text_Key naming its event and its tactic (R14.13, no separate tactics list); the two shared news links, each with title and description Text_Keys, and in EN only a language-note Text_Key marking it as a Vietnamese article (R17.5, R17.7, R17.8); the three Rule Card rules (R17.6); the Alternative_Consequences of the two non-chosen outcomes, reusing those outcomes' consequence Text_Keys, placed right after Skill_Results (R17.1); the "If you have been scammed" line (R17.3); the fiction note (R17.4); the non-blaming line when a Mistaken_Transfer happened (R14.11); and the "send the Rule Card to family" invitation when Share responsibly is Needs_Attention (R14.12). All are fixed Text_Keys; none change while in ACT4 (R17.2, P23).

### Restart and Run_Identity

`EngineState` holds a session-scoped `nextRunOrdinal`. The initial Run has `runId = 0` and `nextRunOrdinal = 1`. A Restart:

1. computes the Restart_Target (R15.4 `CASE_BRIEFING`, R15.5 `CASE_SELECT`, R15.6/confirmation `CASE_BRIEFING`);
2. replaces `state.run` with `freshRun(target, runId = state.nextRunOrdinal++)`, resetting every run fact listed in R15.2 to Fresh_Run values (collected clues, PIN_Known, the OBJ_01 first-open fact, phone lock, Wrong_Passcode_Message, TRAP_01 state, Scored_Facts source facts, solved Conclusions, Wrong_Combinations, Hint requests, Current_Hint, emitted scares, Rewind, Beat, the test-deposit Confirm, Beat4_Presented, Final_Choice, Coming_Soon_Notice, Restart_Confirmation);
3. keeps every Preference unchanged, including `Case_01_Finished` (R15.3, R16.3);
4. resets the per-run event `seq` to 0, so all later events carry the new `runId` (R15.3, R15.10, P22).

`REQUEST_RESTART` (Pause, ACT1–3) sets `restartConfirmationVisible` and changes nothing else (R15.7); `CANCEL_RESTART` clears it, an exact round trip (R15.8, P28); `CONFIRM_RESTART` performs the Restart to CASE_BRIEFING (R15.6). A Restart Action out of context is a no-op (R15.9).

### Preferences and Case_Status

`state.prefs = { language, reduceEffects, case01Finished }` lives outside `run` (R16.1). Defaults at game load (fixed here per requirements): `language = 'VI'`, `reduceEffects = false`, `case01Finished = false` (R16.5). Entering ACT4 sets `case01Finished` (R16.4). Case_Status (R3.3, R3.11, P29): Case #01 always UNLOCKED; Case #02 LOCKED until `case01Finished`, then COMING_SOON; Case #03 always LOCKED. Because `case01Finished` is session-scoped and survives Restart, Case #02 stays COMING_SOON across later Restarts in the Session (P29); a page reload makes a new Session with it unset (R16.5).

### Coming_Soon_Notice

`run.comingSoonNoticeVisible` is set only in CASE_SELECT, when `SELECT_CASE` names a COMING_SOON case (R3.12). `DISMISS_COMING_SOON_NOTICE` clears it (R3.15); dismissing while it is not exposed is a no-op (R3.16). Selecting Case #01 while it is exposed clears it and moves to CASE_BRIEFING (R3.17). No Phase other than CASE_SELECT exposes it; leaving CASE_SELECT clears it (R3.18). While exposed, `getComingSoonNotice` returns the Text_Key `caseSelect.comingSoonNotice`; otherwise, and in every Phase other than CASE_SELECT, it returns `null`. Request-notice then dismiss is a round trip (P36).

### Engine_Store (`src/engine/store.ts`, Requirement 18)

A minimal, framework-independent store wrapping the pure reducer. It imports no React, Three, DOM or state-management library (R18.1). No Redux/Zustand.

```ts
type Unsubscribe = () => void;
interface EngineStore {
  getState(): EngineState;                               // exposes run.runId as Run_Identity (R18.8)
  dispatch(action: Action): void;
  subscribe(listener: () => void): Unsubscribe;          // State_Listeners (R18.3)
  subscribeEvents(listener: (e: EngineEvent) => void): Unsubscribe; // Event_Listeners (R18.5)
}
function createStore(initial: EngineState): EngineStore;
```

Dispatch semantics:

1. Compute `{ state: next, events }` with the pure reducer from the current committed state (R18.2, R18.13).
2. **Commit** `next` (so `getState` returns it) **before** notifying any listener (R18.2); listeners therefore read the committed next state.
3. If `next` equals the previous state in both Run_State and Preferences (and `events` is empty — a no-op action never emits), notify no listener (R18.4).
4. Otherwise notify in this fixed order: each State_Listener once (R18.3), then deliver each Engine_Event in emission order to each Event_Listener (R18.5). R18 does not fix the State-vs-Event order; state-before-events is chosen and documented so UI state is current when effects fire.
5. **Eligibility snapshot** (R18.3, R18.5, R18.7, R18.14, OQ-32): when the notifications of a dispatch begin, the store copies both lists (State_Listeners and Event_Listeners). Only listeners in that snapshot are eligible for this dispatch. A listener that subscribes during the round is not in the snapshot, so it is not called for this dispatch; it is in the snapshot of every later processed dispatch, including queued ones. An unsubscribe takes effect immediately: before each call the store re-checks that the listener is still subscribed and skips it otherwise, so it receives nothing further, including later in the same round. The Engine_Events of a dispatch are produced by the reducer in step 1, before its notifications begin, so an Event_Listener that subscribes during the round receives none of them and only events of later dispatches; R18.5 and R18.6 therefore agree.
6. **Re-entrant dispatch** (R18.12): a listener that calls `dispatch` during notification has its Action appended to a FIFO queue and the call returns at once; the store finishes delivering every notification of the current dispatch, then processes the queue in call order, each queued Action getting its own steps 1–5. A `processing` flag plus the FIFO queue implement this.
7. **Model equivalence** (R18.13): processing order is call order, with each queued Action processed after the Action being notified, first in first out. (a) Inside a listener notified for the k-th processed Action, `getState()` equals the reducer folded over the first k processed Actions, also right after that listener's own `dispatch` call returns, because that call only queued its Action. (b) When the outermost `dispatch` call returns with the queue drained, `getState()` equals the reducer folded over every processed Action in processing order.

Worked example (requirements, R18.3, R18.5–R18.7, R18.12–R18.14). L1 and L2 are subscribed State_Listeners. `dispatch(X)` changes state and emits E1. The snapshot for X is {L1, L2}. Inside L1's call for X, L1 subscribes L3, unsubscribes L2, subscribes an Event_Listener EL, and dispatches Y (queued; `getState()` still equals the state after X). L2 is skipped for X because it unsubscribed before its turn; L3 is not called for X because it is outside X's snapshot; EL does not receive E1. After X's round, Y is processed: its snapshot is {L1, L3} and {EL}, so L1 and L3 are notified for Y, L2 is not, and EL receives Y's events once each, in emission order.

Run_Identity across a Restart: the reducer builds the Fresh_Run with the new `runId` and resets `seq`, and events are delivered synchronously inside their dispatch, so no Event_Listener receives an event whose `runId` belongs to an earlier Run after a Restart, and `getState().run.runId` after the Restart differs from every earlier Run's (R18.9, P33). Delayed Presentation_Effects (for example the knock 3 s after SCARE_04, §8) are World/UI timers: the consumer captures the event's `runId` when it schedules the effect and, when the timer fires, plays it only if that `runId` equals `getState().run.runId`, discarding it otherwise (R18.10, consumer obligation verified by the World/UI specs).

The wrong-PIN shake needs no event: a repeated wrong PIN that changes nothing notifies no listener (R18.4), and the UI that dispatched `SUBMIT_PIN` reads `getWrongPasscodeMessage` right after its own `dispatch` returns.

**React integration (World/UI layers).** The `Composition_Root` creates exactly one store (R18.11) and passes it to World and UI explicitly (via props or a layer-local context), never relying on React context crossing into an R3F `<Canvas>` boundary; if any future code does rely on that, it must be verified against Context7 for the installed R3F version first. Each layer defines its own tiny hook over `useSyncExternalStore`: the `subscribe` function is module-stable, and the snapshot is the whole `EngineState` reference, which the reducer keeps identical on a no-op so `getSnapshot` returns a cached value as React requires. Components derive values by calling pure Selectors on that stable snapshot during render; hooks return only the stable `EngineState` snapshot or a primitive Selector result, never a freshly built object, and any derived object is memoized with `useMemo` keyed on the snapshot, which avoids the "new object every render" loop without an extra package. World and UI do not import each other.

### Selectors

Read-only functions over `EngineState`. World/UI never read `run`/`prefs` directly. Every Selector returns a fixed Unavailable_Result (`null`, the string `'UNAVAILABLE'`, or an empty list) outside the Phases its content applies to, and also inside a listed Phase whenever the narrower condition in the "Narrower condition" column does not hold (Requirement 20, R20.3, R20.4, P35); the form is fixed per Selector below and is part of its return type. Run facts not tied to a Phase (collected clues and the Notebook, solved Conclusions, their cards and their count, Wrong_Combination and Hint-request counts, the Final_Choice, the Preferences, the Run_Identity) are exposed in every Phase.

Every Text_Key the Engine can expose is returned ready-made by a Selector; World and UI never build a Text_Key themselves (R19.8, OQ-33).

Selector-only view types (built on read, never stored):

```ts
type SolvedConclusionCard = { ded: DedId; headingKey: TextKey; textKey: TextKey }; // ded.<ID>.heading / .text
type HintView = Hint & { textKey: TextKey };
// AREA -> hint.area.<OBJ>; PASSCODE -> hint.passcode; CONCLUSION_QUESTION -> hint.question.<DED>;
// PAIR_HIGHLIGHT -> hint.pairHighlight; FULL_HIGHLIGHT -> hint.fullHighlight; RECONSTRUCT_POINTER -> hint.reconstruct
type SkillResultView = {
  skill: SkillId; skillNameKey: TextKey;   // debrief.skill.<skill>.name
  level: SkillLevel; levelKey: TextKey;    // debrief.level.<level>
  lineKey: TextKey;                        // debrief.line.<skill>.<level>
};
type PhoneActionsView = {
  enabled: boolean;                        // === run.beat4Presented
  actions: { phoneAction: 'TRANSFER' | 'DECLINE' | 'ANSWER'; choice: ChoiceId; captionKey: TextKey }[];
  // TRANSFER->CHOICE_A, DECLINE->CHOICE_B, ANSWER->CHOICE_C; captionKey = choice.<CHOICE>.caption
};
type BeatContentView = { beat: 1 | 2 | 3 | 4; contentKeys: TextKey[]; explanationKey: TextKey | null };
type EvidenceMarksView = {                                // getEvidenceMarks, ACT1 only (Requirement 21)
  tab2Anomalies: readonly ('SIX_FINGER' | 'CERT_TEXT')[]; // fixed order SIX_FINGER, CERT_TEXT
  officerFindings: readonly OfficerFinding[];             // fixed order INSIGNIA, NAMEPLATE, ACCOUNT
  leafletRead: boolean;                                   // === run.leafletRead
};
```

| Selector | Returns | Available in | Narrower condition | Unavailable_Result | Requirements |
|---|---|---|---|---|---|
| `getPhase` | `Phase` | every Phase | — | — | R3.* |
| `getCaseCatalog` | ordered `{ caseId, titleKey, status }[]` | CASE_SELECT | — | `[]` | R3.14, R3.3, R3.11, P29 |
| `getCaseStatus(caseId: string)` | `CaseStatus \| 'UNAVAILABLE'` | CASE_SELECT | `caseId` is in the Case_Catalog | `'UNAVAILABLE'` | R2.6, R3.3, R3.11, P29 |
| `getComingSoonNotice` | `TextKey \| null` (`'caseSelect.comingSoonNotice'` while exposed) | CASE_SELECT | `run.comingSoonNoticeVisible` | `null` | R3.12, R3.15, R3.18, P36 |
| `getHudHeader` | `{ caseTitleKey, locationKey, cluesFound, cluesTotal, clueCounterKey }` | ACT1, ACT2 | — | `null` | R4.1, R4.2 |
| `getStage` | `{ stage, objectiveKey, questionKey }` | ACT1, ACT2, ACT3 | — | `null` | R4.3, R4.8, R9.8 |
| `getClockLabel` | `TextKey \| null` | ACT1, ACT2, ACT3 | — | `null` | R4.4–R4.6, R19.4 |
| `getNotebook` | collected Clue_Cards (ids + title/summary keys) | every Phase | — | `[]` | R4.7 |
| `getCollectedClues` / `getClueCount` | clue id set / `X` | every Phase | — | — | R4.2, R5.* |
| `isPhoneLocked` | `boolean \| 'UNAVAILABLE'` | ACT1 | — | `'UNAVAILABLE'` | R6.* |
| `getFindPasscodeMessage` | `TextKey \| null` (`phone.findPasscode`) | ACT1 | phone locked and `!pinKnown` | `null` | R6.2, P34 |
| `getWrongPasscodeMessage` | `TextKey \| null` (`phone.wrongPasscode`) | ACT1 | phone locked and `wrongPasscodeVisible` | `null` | R6.5, R6.8–R6.10, P34 |
| `getThread1View` | `{ xRayEnabled }` | ACT1 | — | `null` | R5.* |
| `getThread2View` | `{ floodVisible, transferButtonVisible, warningVisible, warningKey: TextKey \| null, messagesReadable, closeVerifyAvailable, officerMarkingEnabled }`; `warningKey` is `phone.trapWarning` while the warning is exposed (`trap === 'WARNING'`), else `null` | ACT1 | — | `null` | R7.*, R19.8 |
| `getEvidenceMarks` | `EvidenceMarksView \| null`: `{ tab2Anomalies, officerFindings, leafletRead }` in the fixed orders SIX_FINGER, CERT_TEXT and INSIGNIA, NAMEPLATE, ACCOUNT | ACT1 | — | `null` | R21.1–R21.8, P35 |
| `getSolvedConclusions` / `getSolvedCount` | set / `0..3` | every Phase | — | — | R8.8 |
| `getSolvedConclusionCards` | `SolvedConclusionCard[]`, solved ones only, in DED_01, DED_02, DED_03 order | every Phase | — | `[]` (none solved) | R8.1, R8.8, R8.12, P37 |
| `getConclusionChain` | `SolvedConclusionCard[]` of all three, in DED order | ACT2 | all three solved | `null` | R9.3, R9.6 |
| `getReconstruct` | `{ available, leadLineKey }` | ACT2 | — | `null` | R9.1, R9.2, R9.3 |
| `getWrongCombinationCount` | `number` | every Phase | — | — | R12.8 |
| `getBeat` | `1..4 \| null` | ACT3 | a Beat is exposed | `null` | R10.1, R10.3 |
| `getBeatContentKeys` | `BeatContentView \| null`; `contentKeys`: `beat.<n>.content` for Beats 1–3, `beat.4.officerMessage` + `beat.4.incomingCall` for Beat 4; `explanationKey`: `beat.1.explanation` only after `beat1Confirmed`, `beat.2.explanation` / `beat.3.explanation` while Beat 2/3 is exposed, `null` in Beat 4 | ACT3 | a Beat is exposed | `null` | R10.5, R10.10–R10.12, P38 |
| `getTestDepositResult` | `TextKey \| null` (`beat.1.depositResult`) | ACT3 | Beat 1 exposed and `beat1Confirmed` | `null` | R10.2, R10.10 |
| `getPhoneActions` | `PhoneActionsView \| null` | ACT3 | `beat === 4` (which implies no Final_Choice); `enabled === beat4Presented` | `null` (Beats 1–3, Consequence exposed, outside ACT3) | R10.5, R11.6, R11.9, R20.4, P24 |
| `getConsequence` | `{ outcome, titleKey, textKey, moneyKey } \| null`, for the recorded Final_Choice's outcome only | ACT3 | `finalChoice !== null` | `null` | R11.1, R11.10, R11.12, R11.14, P38 |
| `getFinalChoice` | `ChoiceId \| null` | every Phase | — | `null` | R11.1 |
| `getCurrentHint` | `HintView \| null` | ACT1, ACT2 | a Current_Hint is set | `null` | R12.*, R19.8, P15 |
| `getHintRequestCount` | `number` | every Phase | — | — | R12.3 |
| `getSkillResults` | 5× `SkillResultView` | ACT4 | — | `[]` | R14.2–R14.6, R14.9, R19.8 |
| `getDebrief` | timeline, news links, Rule Card, Alternative_Consequences, extra lines | ACT4 | — | `null` | R14.1, R17.* |
| `getPreferences` | `{ language, reduceEffects, case01Finished }` | every Phase | — | — | R16.1 |
| `getRestartConfirmation` | `boolean` | ACT1, ACT2, ACT3 | — | `false` | R15.7 |
| `getRunIdentity` | `number` | every Phase | — | — | R15.10, R18.8 |

`getClockLabel` returns a Text_Key, never a literal: `clock.present` (23:40) in ACT1/ACT2 and as the ACT3 default; `clock.beat1Date`/`clock.beat2Date`/`clock.beat3Date` while Beat 1/2/3 is exposed; `clock.decision` (23:15) while Beat 4 or the Consequence is exposed (R4.4–R4.6, R19.4). `getThread2View` fields are all `false` (and `warningKey` is `null`) while the phone is locked. `getConsequence` returns `null` unless `phase === 'ACT3' && finalChoice !== null`, and `getPhoneActions` returns `null` unless `phase === 'ACT3' && beat === 4`; since a valid `CHOOSE` sets `beat = null`, Beat 4 and the Consequence are never both exposed (R11.12, R20.4).

`getEvidenceMarks` (Requirement 21, appendix task case-engine/22) reads only `run.tab2.sixFinger`, `run.tab2.certText`, `run.officerFindings` and `run.leafletRead` (`src/engine/state.ts`), and no other Run_State field, Preference or Case_Data (R21.7). It builds each list by filtering a fixed order list, `['SIX_FINGER', 'CERT_TEXT']` for `tab2Anomalies` and `OFFICER_FINDINGS` (INSIGNIA, NAMEPLATE, ACCOUNT, `ids.ts`) for `officerFindings`, keeping each entry that is recorded; it never follows insertion order or the order the player marked them in (R21.2, R21.3). Because the result depends on those four facts alone, a close and reopen of the laptop, phone or wastebasket screen, which records none of them, gives a result equal by value (R21.4), and the Fresh_Run of a Restart gives `{ tab2Anomalies: [], officerFindings: [], leafletRead: false }` once the Phase is ACT1 again (R21.5). Outside ACT1 it returns `null`, the same in every other Phase (R21.6, P35). The call dispatches nothing, changes no Run_State and emits no Engine_Event (R21.8). `EvidenceMarksView` is declared and exported in `src/engine/selectors.ts` next to `getEvidenceMarks`, as `Thread2View` is, and both become public through the existing `export * from './selectors'` in `src/engine/index.ts`, so `index.ts` needs no edit (R21.1). It follows the allocation and caller contract in the `selectors.ts` header for Selectors that build a new array or object: each call returns a new object with new arrays, and a caller that needs a stable value across renders memoizes on the state snapshot ("React integration").

### HUD Stage model

`getStage` picks the **last** row of the Requirement 4 Stage table whose condition holds, from `phase`, `collectedClues`, `obj05OpenedWhileLocked`, `phoneUnlocked`, `solvedConclusions`, `rewindHappened`, `beat` and whether the Consequence is exposed:

| # | Stage | Condition |
|---|---|---|
| 1 | Arrival | Phase ACT1 or ACT2 |
| 2 | Phone locked | ACT1/ACT2, `obj05OpenedWhileLocked`, phone still locked |
| 3 | Loan note | ACT1/ACT2, CLUE_02 collected |
| 4 | Connect | ACT1/ACT2, CLUE_02 and CLUE_07 collected |
| 5 | All clues | ACT1/ACT2, all seven collected |
| 6 | Reconstruct | ACT1/ACT2, three Conclusions solved, no Rewind (objective points to the board) |
| 7 | Flashback | ACT3, Beat 1, 2 or 3 exposed |
| 8 | Decision | ACT3, Beat 4 or the Consequence exposed |

Each Stage maps to an `objective` and a `question` Text_Key (OQ-12). This matches the requirements' "last row whose condition holds" rule and the Arrival-vs-Phone-locked distinction of OQ-15.

### Text_Key scheme (`textkeys.ts`, `src/locales`)

A `TextKey` is a dot-namespaced, language-neutral string with no Language code (R19.2). Case_Data stores **IDs only**; wording lives in `src/locales/{vi,en}.ts`. `requiredTextKeys(caseData)` returns exactly the set below (derived per-ID keys for the clue/Conclusion/choice IDs in the data, plus the fixed catalog/HUD/debrief keys). `crossref.ts` checks every key has a non-empty VI and EN entry — EN only for the two news language-note keys (R19.7) — and that no required entry is empty, whitespace-only, or contains `TODO` (or `TODOs`) or `lorem ipsum` as whole words, in any case (R1.5, R1.11). Only a letter or a combining mark next to a marker makes it part of a longer word: `Mastodon` and `dolorem ipsum` are ordinary text, `TODOs`, `TODO1` and `TODO_fix` are markers. The table below is one-to-one with the Requirement 19 Required_Key_Set.

| Group | Keys | Count | Source |
|---|---|---|---|
| Case_Catalog titles | `case.case_01_dem_xe_so.title`, `case.case_02.title`, `case.case_03.title`. The `case_02` title follows §2, currently pending PDC-4 ("Case #02 — The Other End" / "Hồ sơ #02 — Đầu dây bên kia"); the caseId `case_02` is unchanged either way | 3 | §2 (R1.18) |
| CASE_SELECT | `caseSelect.comingSoonNotice` | 1 | authored |
| HUD header | `hud.location`, `hud.clueCounter` (template with found/total) | 2 | §3 |
| HUD stages | `hud.stage.<s>.objective` and `.question` for s ∈ {arrival, phoneLocked, loanNote, connect, allClues, reconstruct, flashback, decision} | 16 | §3, §6, partly authored |
| Clock labels | `clock.present`, `clock.decision`, `clock.beat1Date`, `clock.beat2Date`, `clock.beat3Date` | 5 | §3, §9 |
| Clue cards | `clue.<ID>.title` and `.summary` for CLUE_01–CLUE_07 | 14 | §6 "Clue obtained" (R1.15) |
| Conclusions | `ded.<ID>.heading` and `.text` for DED_01–DED_03 | 6 | §7 (R1.17) |
| Reconstruct | `reconstruct.leadLine` | 1 | §7 |
| Phone | `phone.findPasscode`, `phone.wrongPasscode`, `phone.trapWarning` | 3 | §6 |
| Hints | `hint.area.OBJ_01`..`hint.area.OBJ_05`; `hint.passcode`; `hint.question.DED_01`..`DED_03`; `hint.pairHighlight`; `hint.fullHighlight`; `hint.reconstruct` | 12 | §7, partly authored |
| Flashback | `beat.1.content`, `beat.1.depositResult`, `beat.1.explanation`, `beat.2.content`, `beat.2.explanation`, `beat.3.content`, `beat.3.explanation`, `beat.4.officerMessage`, `beat.4.incomingCall`; `choice.CHOICE_A.caption`, `choice.CHOICE_B.caption`, `choice.CHOICE_C.caption` | 12 | §9 (R10.10, R10.11) |
| Consequences | `consequence.<outcome>.title`, `.text`, `.money` for outcome ∈ {bad, neutral, best}; `.text` is the §9 Result sentence followed by the §9 Explanation sentence of that outcome (R11.14); `.money` is the R11.10 money statement | 9 | §9 (R11.10, R11.14) |
| Debrief timeline | `debrief.timeline.1`..`debrief.timeline.4` | 4 | §10.1 (R14.13) |
| Debrief skills | `debrief.skill.<skill>.name` for skill ∈ {findSource, analyze, evaluate, actCorrectly, shareResponsibly} | 5 | §10.2 |
| Skill levels | `debrief.level.good`, `debrief.level.pass`, `debrief.level.needsAttention` | 3 | §10.2 |
| "What you did" lines | `debrief.line.findSource.{pass,good}`, `debrief.line.analyze.{pass,good}`, `debrief.line.evaluate.{needsAttention,good}`, `debrief.line.actCorrectly.{needsAttention,pass,good}`, `debrief.line.shareResponsibly.{needsAttention,good}` | 11 | §10.2 (R19.3) |
| Debrief lines | `debrief.mistakenTransferLine`, `debrief.shareInvite`, `debrief.scammedLine`, `debrief.fictionNote` | 4 | §10.2, §10.5, §10.6 |
| Rule Card | `debrief.rule.1`, `debrief.rule.2`, `debrief.rule.3` | 3 | §10.4 |
| News links | `debrief.news.1.title`, `debrief.news.1.description`, `debrief.news.2.title`, `debrief.news.2.description` (VI+EN); `debrief.news.1.languageNote`, `debrief.news.2.languageNote` (EN only, R19.7) | 6 | §10.3 |

`requiredTextKeys(case01)` equals the union of the Text_Keys the Selectors can return over all reachable states (R19.1, R19.8). An example test walks a fixed set of reachable states that covers every Stage, Hint kind, Beat, outcome, Skill_Result pair and Language, collects every key the Selectors return, and asserts the two sets are equal.

Alternative_Consequences reuse the `consequence.<outcome>.*` keys of the two non-chosen outcomes, so they add no keys (R17.1). Debrief section headings (for example "If Ms. Lan had chosen differently") are UI chrome shown without a Selector and are out of scope. EN entries may embed an approximate USD amount next to VND (§4); `src/locales/index.ts` records the USD rate and its date as `enMeta`, read by no engine rule.

### Case_Data schema and cross-reference (`src/cases`)

Case_Data is structural (wording is in locales, R1.1):

```ts
type ClueId = 'CLUE_01'|'CLUE_02'|'CLUE_03'|'CLUE_04'|'CLUE_05'|'CLUE_06'|'CLUE_07';
type ObjId  = 'OBJ_01'|'OBJ_02'|'OBJ_03'|'OBJ_04'|'OBJ_05';  // OBJ_06 (the board) holds no clue (R1.3)
type DedId  = 'DED_01'|'DED_02'|'DED_03';
type ChoiceId = 'CHOICE_A'|'CHOICE_B'|'CHOICE_C';
type Outcome = 'bad'|'neutral'|'best';
type SkillTag = 'source_check'|'analyze'|'evaluate';

type CaseData = {
  caseId: string;                   // must equal CASE_CATALOG[0].caseId (R1.14)
  devTitle?: string;                // §11 literal label, never player-facing (R1.1)
  phonePin: string;                 // exactly 4 digits (R1.4)
  clues: { id: ClueId; sourceObject: ObjId; skillTag: SkillTag }[];
  deductions: { id: DedId; requiredClues: ClueId[] }[];
  flashbackChoices: { id: ChoiceId; outcome: Outcome; scoreDelta: number }[];
  newsLinks: string[];              // the two §10.3 URLs, absolute https, shared VI/EN (R1.9)
};
```

Zod schema (`schema.ts`, Zod 4):

```ts
const clue = z.strictObject({
  id: z.enum(CLUE_IDS),
  sourceObject: z.enum(OBJ_IDS),            // OBJ_01..OBJ_05 only -> R1.3
  skillTag: z.enum(SKILL_TAGS),             // R1.4
});
const deduction = z.strictObject({
  id: z.enum(DED_IDS),
  requiredClues: z.array(z.enum(CLUE_IDS)).min(2),  // length >= 2 (R1.12; distinctness in crossref)
});
const choice = z.strictObject({
  id: z.enum(CHOICE_IDS),
  outcome: z.enum(['bad','neutral','best']),
  scoreDelta: z.number().int(),
});
const CaseDataSchema = z.strictObject({
  caseId: z.string().min(1),
  devTitle: z.string().min(1).optional(),
  phonePin: z.string().regex(/^\d{4}$/),              // R1.4
  clues: z.array(clue),
  deductions: z.array(deduction),
  flashbackChoices: z.array(choice),
  newsLinks: z.array(z.url({ protocol: /^https$/ })).length(2), // R1.8 (http/relative rejected), R1.9
});
```

`z.url({ protocol: /^https$/ })` parses with `new URL()`, so a relative or `http` link fails (verified against Zod 4 docs). Cross-reference checks (`crossref.ts`) run after `safeParse` succeeds and add issues whose `path` names the offending field:

1. Exactly the IDs CLUE_01–CLUE_07, DED_01–DED_03, CHOICE_A–CHOICE_C, each once; any missing or extra ID is rejected naming it (R1.13). A duplicate ID anywhere is rejected naming it (R1.3).
2. Each `requiredClues` has at least two **distinct** clue IDs and no repeat (R1.12); a member naming no defined clue is rejected naming the entry (R1.3).
3. No two deductions share the same `requiredClues` set (order-independent); a clash is rejected naming them (R1.3).
4. `caseId` equals `CASE_CATALOG[0].caseId`, else rejected naming `caseId` (R1.14).
5. Exactly one choice per outcome and `scoreDelta` strictly increasing bad < neutral < best, else rejected naming `flashbackChoices` (R1.10).
6. Locale coverage: every key in `requiredTextKeys(data)` has a non-empty VI and EN entry (EN only for the two news `languageNote` keys, R19.7), and no required entry is empty, whitespace-only, or contains `TODO` (or `TODOs`) or `lorem ipsum` (any whitespace between its words) as whole words, in any case; a violation is rejected naming the key and the Language (R1.5, R1.11).

`validate.ts` returns the Engine-defined `ValidationResult` (the requirements' Validation_Result):

```ts
type ValidationIssue = { path: (string|number)[]; message: string };
type ValidationResult =
  | { ok: true; data: CaseData }
  | { ok: false; issues: ValidationIssue[] };
```

`createEngine(validation: ValidationResult)` returns a typed error carrying the issues and creates no Run when `validation.ok === false` (R1.6); otherwise it returns the initial `EngineState` with a Fresh_Run in START_MENU (R3.1). Round-trip: `JSON.parse(JSON.stringify(validData))` re-validates to an equal value (R1.7, P17).

### The Case #01 Case_Data value (`src/cases/case-01.ts`)

```ts
export const case01: CaseData = {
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
    { id: 'CHOICE_A', outcome: 'bad',     scoreDelta: -30 },
    { id: 'CHOICE_B', outcome: 'neutral', scoreDelta: 10 },
    { id: 'CHOICE_C', outcome: 'best',    scoreDelta: 50 },
  ],
  newsLinks: [
    'https://www.bocongan.gov.vn/bai-viet/catp-hai-phong-boc-go-triet-pha-o-nhom-toi-pham-su-dung-cong-nghe-cao-loi-dung-khong-gian-mang-lua-dao-chiem-doat-hon-44-5-ty-dong-1788697801',
    'https://nhandan.vn/canh-bao-thu-doan-mao-danh-bo-cong-an-ho-tro-lay-lai-tien-bi-lua-post804831.html',
  ],
};
```

This matches §11's structural fields exactly (IDs, `requiredClues`, `phonePin` `2009`, outcomes, `scoreDelta` −30/10/50) and holds the two verified §10.3 links shared across Languages (OQ-14). No `title`/`summary`/`conclusion` strings are carried, per R1.1/OQ-16.

## Data Models

### EngineState

```ts
type EngineState = {
  prefs: Preferences;      // session-scoped, outside Run_State (R16.1)
  nextRunOrdinal: number;  // session-scoped Run_Identity source (starts at 1)
  caseData: CaseData;      // validated, immutable for the Session
  run: RunState;           // the current Run
};

type Preferences = {
  language: 'VI' | 'EN';
  reduceEffects: boolean;
  case01Finished: boolean;
};
```

`EngineState` holds **no** Locale_Text (R2.8): the Engine exposes only Text_Keys, and `src/cases`/`src/locales` own the wording.

### RunState

```ts
type Hint =
  | { tier: 'AREA'; object: ObjId }
  | { tier: 'PASSCODE'; object: 'OBJ_01' }
  | { tier: 'CONCLUSION_QUESTION'; ded: DedId }
  | { tier: 'PAIR_HIGHLIGHT'; ded: DedId; cards: [ClueId, ClueId] }
  | { tier: 'FULL_HIGHLIGHT'; ded: DedId; cards: ClueId[] }
  | { tier: 'RECONSTRUCT_POINTER' };

type RunState = {
  runId: number;             // Run_Identity, unique within the Session
  nextSeq: number;           // next EngineEvent seq within this Run (starts at 0)
  phase: Phase;

  // investigation
  collectedClues: ReadonlySet<ClueId>;
  obj01EverOpened: boolean;             // first open collects CLUE_01 + PIN_Known; gates SCARE_01
  pinKnown: boolean;
  phoneUnlocked: boolean;
  wrongPasscodeVisible: boolean;        // set on wrong PIN; cleared on OPEN_PHONE, unlock, Restart
  obj05OpenedWhileLocked: boolean;      // Phone-locked Stage (R4.8, OQ-15)
  leafletRead: boolean;
  tab2: { sixFinger: boolean; certText: boolean };
  trap: 'UNOPENED' | 'FLOODING' | 'WARNING' | 'CALM' | 'ENDED';
  mistakenTransfer: boolean;
  officerFindings: ReadonlySet<'INSIGNIA'|'NAMEPLATE'|'ACCOUNT'>;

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
  comingSoonNoticeVisible: boolean;
  restartConfirmationVisible: boolean;
};
```

`Scored_Facts` is a derived view (`scoring.ts`), not a stored field, so P12 is well defined. Sets are immutable values compared by contents for the determinism and equality properties (P6, P11); the implementation may keep readonly ID-sorted arrays so structural equality is cheap and deterministic.

### Fresh_Run and Restart reset

```ts
function freshRun(phase: Phase, runId: number): RunState;
```

A Fresh_Run sets every run fact to its initial value: all sets empty, all counters 0 (`nextSeq`, `wrongCombinations`, `hintRequestCount`), all booleans false, `trap = 'UNOPENED'`, `currentHint = null`, `finalChoice = null`, and `beat = (phase === 'ACT3' ? 1 : null)` (ACT3 is never a Restart_Target, so in practice `null`). A Fresh_Run at game load is `freshRun('START_MENU', 0)` with `nextRunOrdinal = 1` (R3.1); after a Restart it is `freshRun(target, nextRunOrdinal++)` (R15.1). Every field above is reset by `freshRun`, covering the R15.2 reset list: `collectedClues`, `pinKnown`, `obj01EverOpened`, `phoneUnlocked`, `wrongPasscodeVisible`, `obj05OpenedWhileLocked`, `leafletRead`, `tab2`, `trap`, `mistakenTransfer`, `officerFindings`, `solvedConclusions`, `wrongCombinations`, `rewindHappened`, `hintRequestCount`, `currentHint`, `beat`, `beat1Confirmed`, `beat4Presented`, `finalChoice`, `emittedScares`, `comingSoonNoticeVisible`, `restartConfirmationVisible`. Preferences and `nextRunOrdinal` live in `EngineState`, not `RunState`, so they survive (R15.3, R16.3).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The Engine is a pure deterministic reducer, so almost every functional rule is property-amenable. These properties mirror the `requirements.md` P1–P38 table one-to-one: same numbers, same statements, same `Validates` lists. Each runs on Action sequences generated by fast-check over the **full Action alphabet** (including actions invalid for the current Phase, unknown IDs and Preference changes); P32 and P33 also generate store subscribe/unsubscribe and re-entrant dispatch steps. "Fresh" means the Fresh_Run state; "Fresh at T" means the Fresh_Run at Restart_Target T. Only P6 compares **up to Run_Identity** (ignoring `runId` and event identities); every other property compares actual values, and P11, P16, P22, P32, P33 compare the actual `runId` and `seq` of every Engine_Event.

### Property 1: Collected set is duplicate-free and counted once
For any sequence, the collected set has no duplicates, X equals its size, X ≤ 7, and at most one clue-collected Engine_Event is emitted per clue per Run. Repeating an interaction already completed in the Run (reopening the OBJ_01 close-up, repeating another Collecting_Interaction of a collected clue, re-marking a marked tab 2 anomaly or Officer_Finding, re-reading the Leaflet) leaves Run_State unchanged and emits no Engine_Event. Marking a not-yet-marked Officer_Finding after CLUE_07 is collected still records it, and marking the second tab 2 anomaly records it and collects CLUE_05.
**Validates: Requirements 4.2, 5.1, 5.2, 5.3, 5.7, 5.8, 7.7**

### Property 2: Reconstruct availability and the fixed chain
For every one of the six solve orders of DED_01–DED_03, interleaved with arbitrary other Actions including closing and reopening the Deduction_Board, the Reconstruct_Action is available exactly when the Phase is ACT2, all three Conclusions are solved and no Rewind has happened, and the exposed Conclusion_Chain is always DED_01, DED_02, DED_03.
**Validates: Requirements 8.6, 8.7, 9.1, 9.2, 9.3, 9.6, 9.9**

### Property 3: Rewind and SCARE_05 happen at most once
For any sequence, at most one Rewind is recorded and SCARE_05 is emitted at most once.
**Validates: Requirements 9.4, 9.5, 13.4**

### Property 4: Final_Choice is the first valid choice and never changes
For any sequence containing choice Actions (repeated, duplicated or differing, before and after Beat4_Presented), the recorded Final_Choice is the choice mapped from the first choice Action received in Beat 4 after Beat4_Presented, and changes no further.
**Validates: Requirements 11.1, 11.2, 11.3, 11.6, 11.8**

### Property 5: No choice means no ending
For any sequence without a choice Action in Beat 4 after Beat4_Presented, no Final_Choice is recorded, no Consequence is exposed and the Phase never reaches ACT4.
**Validates: Requirements 10.6, 11.4, 11.8, 11.13**

### Property 6: Restart gives a clean run that keeps Preferences
For any sequence s and Restart_Target T offered at the end of s, s + Restart(T) gives Fresh at T up to Run_Identity, with the Preferences equal to those after s. For any s and t, s + Restart(T) + t gives the same Run_State and Skill_Results as t applied to Fresh at T with the same Preferences, up to Run_Identity.
**Validates: Requirements 12.12, 14.8, 15.1, 15.2, 16.3**

### Property 7: CLUE_07 is still collectable after a mistaken transfer
From any state with Phase ACT1, no Restart_Confirmation exposed, the phone unlocked, TRAP_01 active (flood, warning or calm), CLUE_07 uncollected and a Mistaken_Transfer recorded, appending close-warning (a no-op unless the warning is exposed), Close_Verify and marking one Officer_Finding ends TRAP_01 and collects CLUE_07.
**Validates: Requirements 7.4, 7.5, 7.6, 7.7**

### Property 8: Phone unlocks exactly on the correct PIN
For any sequence, the phone is unlocked exactly when the current Run contains a submission of the phonePin dispatched in ACT1 while no Restart_Confirmation was exposed (an evaluated submission), whether or not PIN_Known was recorded. Every other evaluated submission leaves the phone locked, with no limit on attempts. A submission dispatched while a Restart_Confirmation is exposed changes nothing.
**Validates: Requirements 6.4, 6.5, 6.7**

### Property 9: Only exact requiredClues sets solve conclusions
For any Combination of collected clues that does not equal a requiredClues set, submission solves no Conclusion. Every solved Conclusion had its exact requiredClues set submitted, whether or not all seven clues were collected at the time.
**Validates: Requirements 8.1, 8.3, 8.4, 8.5, 8.10**

### Property 10: Combination evaluation is set-based and rejects unknown entries
From the same state, any permutation, or duplication of entries, of a Combination whose entries are all clue IDs of Case_Data gives the same Run_State. Adding an entry that is not a clue ID of Case_Data to any Combination leaves Run_State unchanged, including the Wrong_Combination count, and emits no Engine_Event. Example: with CLUE_03 and CLUE_04 collected, DED_02 unsolved and no Wrong_Combination, [CLUE_03, CLUE_04, CLUE_99] changes nothing, and [CLUE_04, CLUE_03, CLUE_04] solves DED_02 with the count still 0.
**Validates: Requirements 2.6, 8.2, 8.11**

### Property 11: Determinism across engines
Applying the same sequence to two Engines created by createEngine from the same Validation_Result gives equal Run_State, including Run_Identity, and equal Engine_Event sequences, including runId and seq.
**Validates: Requirements 2.4, 2.5**

### Property 12: Skill_Results depend only on Scored_Facts
Two sequences that record the same Scored_Facts give the same Skill_Results, whatever the order of other Actions and whatever Hint requests they contain.
**Validates: Requirements 12.9, 14.2, 14.3, 14.4, 14.5, 14.6, 14.8, 14.10**

### Property 13: Invalid actions are no-ops
For any state and any Action that the listed requirements make invalid in its Phase or in the current Run_State (for example a thread Action while the phone is locked, closing the OBJ_01 close-up before its first opening, a Beat 4 presentation report while Beat 4 is not the exposed Beat, or a Combination containing an unknown clue ID), or that names an unknown ID, Run_State is unchanged and no Engine_Event is emitted.
**Validates: Requirements 2.6, 3.5, 3.16, 5.4, 6.6, 6.11, 7.11, 7.12, 7.13, 7.14, 8.11, 10.4, 10.9, 11.3, 11.8, 11.11, 11.13, 12.14, 13.6, 15.9, 15.11**

### Property 14: Only allowed Phase transitions occur
Every Phase change in any sequence is one of the allowed transitions.
**Validates: Requirements 3.10**

### Property 15: Current_Hint is always valid and matches its request tier
In every state of every sequence, a Current_Hint, when one is exposed, is valid for that state: the Phase is ACT1 or ACT2; an area Hint names an object among OBJ_01–OBJ_05 that holds an uncollected clue; a Conclusion_Question, Pair_Highlight or Full_Highlight targets one unsolved Conclusion, a Pair_Highlight naming two cards of its requiredClues and a Full_Highlight all of them; a Reconstruct_Pointer appears only while all three Conclusions are solved and no Rewind has happened; a passcode area Hint appears only while CLUE_01 is uncollected; each exposed Hint carries the Text_Key of its kind and target. The Hint produced by each H request has the Hint_Tier that R12.1, R12.2 and R12.4–R12.7 give for the run facts at that request, and is the passcode area Hint naming OBJ_01 while the phone is locked and PIN_Known is not recorded.
**Validates: Requirements 12.1, 12.2, 12.4, 12.5, 12.6, 12.7, 12.10, 12.11, 12.12, 12.15, 20.1**

### Property 16: SCARE_01–03 once and event identities unique
SCARE_01, SCARE_02 and SCARE_03 are each emitted at most once per Run; SCARE_01 is emitted only by the first close of the OBJ_01 close-up after its first opening; every Engine_Event identity (actual runId and seq) is unique within the Run.
**Validates: Requirements 13.1, 13.2, 13.3, 13.5, 13.6**

### Property 17: Schema round trip and mutation rejection
Validating, serializing to JSON and validating again returns an equal value. Generated mutations of the Case #01 data and Locale_Text are rejected with the offending field, key or Language named: duplicate ID, unknown clue reference, sourceObject OBJ_06 or unknown object, duplicate requiredClues set, requiredClues with fewer than two or repeated IDs, missing or extra clue, Conclusion or choice ID, caseId differing from the Case_Catalog, bad PIN, bad skillTag or outcome, non-https or relative news link, equal or misordered scoreDelta, a missing VI or EN entry of a required key (including any of the 11 "what you did" lines, and the EN-only label), and a required entry that is empty, whitespace-only, TODO or Lorem Ipsum.
**Validates: Requirements 1.3, 1.4, 1.5, 1.7, 1.8, 1.10, 1.11, 1.12, 1.13, 1.14, 19.3, 19.7**

### Property 18: Opening and closing the board preserves investigation state
From any state with Phase ACT1 and no Restart_Confirmation exposed, appending k ≥ 1 pairs of opening and closing the Deduction_Board returns the Phase to ACT1 and leaves the collected clues, solved Conclusions, Wrong_Combinations and Scored_Facts unchanged.
**Validates: Requirements 3.7, 3.13, 8.9**

### Property 19: The chain and Reconstruct survive reopening the board
From any state with Phase ACT2, no Restart_Confirmation exposed, all three Conclusions solved and no Rewind, closing the Deduction_Board gives the Reconstruct Stage with the Reconstruct_Action unavailable, and reopening it exposes the Conclusion_Chain and an available Reconstruct_Action again.
**Validates: Requirements 9.7, 9.8, 9.9**

### Property 20: Press-transfer then close-warning is idempotent
From any state where TRAP_01 is active, pressing the Transfer_Button k ≥ 1 times, each press followed by closing the warning, gives the same Run_State as one press followed by closing the warning.
**Validates: Requirements 7.3, 7.5, 7.8, 7.13, 7.14**

### Property 21: Hint tier and wrong-combination count never decrease
For any sequence, take in order the H requests of one Run made while all seven clues are collected and at least one Conclusion is unsolved: the Hint_Tier computed at each such request (Conclusion_Question below Pair_Highlight below Full_Highlight) is never lower than the Hint_Tier computed at the previous such request, and the Wrong_Combination count never decreases within a Run. The property is about the computed Hint_Tier, not the Current_Hint, which can be cleared.
**Validates: Requirements 12.2, 12.4, 12.6, 12.8**

### Property 22: Events after a Restart carry only the new Run_Identity
For any s, Restart(T) and continuation t, every Engine_Event exposed after the Restart carries the actual Run_Identity of the current Run, and none carries the Run_Identity of an earlier Run.
**Validates: Requirements 15.3, 15.10**

### Property 23: ACT4 is stable and shows the two non-chosen outcomes
In every state with Phase ACT4, the Alternative_Consequences are exactly the two outcomes other than the Final_Choice's outcome, and no Action other than a Restart changes the Final_Choice or any Skill_Result.
**Validates: Requirements 17.1, 17.2**

### Property 24: Phone_Actions enable exactly on the Beat 4 gate
A choice Action outside Beat 4, or in Beat 4 before Beat4_Presented, leaves Run_State unchanged. The Phone_Actions are exposed as enabled exactly when Beat 4 is exposed and Beat4_Presented is recorded, and no Phone_Actions are exposed (Unavailable_Result) during Beats 1–3 or while the Consequence is exposed.
**Validates: Requirements 11.3, 11.8, 11.9, 20.4**

### Property 25: Preference changes do not affect Run_State or events
Inserting Language or Reduce_Effects changes anywhere in a sequence gives the same Run_State and the same Engine_Event sequence (same count, types and order) as the sequence without them.
**Validates: Requirements 16.2, 16.6**

### Property 26: TRAP_01 lifecycle and SCARE_04 once
For any sequence, SCARE_04 is emitted at most once per Run. While TRAP_01 is active, every opening of thread 2 exposes the message flood and the Transfer_Button. Close_Verify in any active TRAP_01 state, including while the Mistaken_Transfer warning is exposed, ends TRAP_01, and no later state in the Run exposes the flood, the Transfer_Button or the warning.
**Validates: Requirements 7.1, 7.2, 7.6, 7.9, 7.10**

### Property 27: Find-the-source and Analyze are Pass or Good at ACT4
In every state with Phase ACT4, "Find the source" and "Analyze" are Pass or Good.
**Validates: Requirements 14.2, 14.3**

### Property 28: Request-restart then cancel is a round trip
From any state in ACT1, ACT2 or ACT3 without a Restart_Confirmation, requesting "Play this case again" and then cancelling returns an equal Run_State (round trip).
**Validates: Requirements 15.7, 15.8**

### Property 29: Case_Status across the Session
Within a Session, every CASE_SELECT before the first Run that reaches ACT4 exposes Case #02 as LOCKED, and every CASE_SELECT after it exposes Case #02 as COMING_SOON, across Restarts. Case #01 is always UNLOCKED and Case #03 always LOCKED, and the three Case_Catalog entries appear in catalog order.
**Validates: Requirements 3.3, 3.11, 3.14, 16.3, 16.4**

### Property 30: Beat 4 and Consequence are never both exposed
In every state of every sequence, Beat 4 and the Consequence are never both exposed. Once a Final_Choice is recorded, no Beat is exposed for the rest of the Run, the Consequence is exposed while the Phase is ACT3, and every later choice or advance-beat Action leaves Run_State unchanged.
**Validates: Requirements 10.4, 10.5, 11.1, 11.2, 11.12**

### Property 31: Current_Hint changes only on an H request or clearing
In every sequence, the Current_Hint changes from none, or from one Hint, to a different Hint only on an H request accepted in ACT1 or ACT2; every other change of the Current_Hint is a clearing under R12.10, R12.11, R12.12 or R12.15.
**Validates: Requirements 12.10, 12.11, 12.12, 12.13, 12.15**

### Property 32: Engine_Store model equivalence and notification discipline
For any Action sequence dispatched through one Engine_Store, with State_Listeners and Event_Listeners subscribing, unsubscribing and dispatching re-entrantly at generated points, and processing order as defined in R18.13: inside a listener notified for the k-th processed Action, getState equals the reducer applied to the first k processed Actions, also right after that listener's own dispatch call returns; after the outermost dispatch call returns with the queue drained, getState equals the reducer applied to every processed Action; State_Listeners are notified exactly once for each dispatch that changes Run_State or the Preferences and never for other dispatches; a listener that subscribes during the notifications of a dispatch is not notified for that dispatch and is notified for every later processed dispatch; a listener that unsubscribes during the notifications receives no further notification from that moment, including later in the same round; each Event_Listener receives each Engine_Event of every dispatch whose notifications began while it was subscribed and which it had not left before its turn, each once, in emission order, compared by actual runId and seq.
**Validates: Requirements 18.2, 18.3, 18.4, 18.5, 18.6, 18.7, 18.12, 18.13, 18.14**

### Property 33: No old-Run events after a Restart through the store
For any s, Restart(T) and t dispatched through one Engine_Store, no Event_Listener receives, after the Restart, an Engine_Event whose actual runId belongs to an earlier Run, and the Run_Identity exposed through getState after the Restart differs from the Run_Identity of every earlier Run of the Session.
**Validates: Requirements 15.3, 18.8, 18.9**

### Property 34: Find-passcode and wrong-passcode messages are independent
For any sequence, counting only openings of OBJ_05 and wrong PIN submissions dispatched in ACT1 while no Restart_Confirmation was exposed (wrong PIN submissions also only while the phone was locked), the Wrong_Passcode_Message is exposed exactly when the Phase is ACT1, the phone is locked, and the latest such wrong PIN submission of the Run came after the latest such opening of OBJ_05; the Find_Passcode_Message is exposed exactly when the Phase is ACT1, the phone is locked and PIN_Known is not recorded; the two are independent, so both can be exposed at once.
**Validates: Requirements 6.2, 6.5, 6.8, 6.9, 6.10**

### Property 35: Selectors return Unavailable_Result outside their Phases
In every state of every sequence, each Selector content of the Requirement 20 table returns its Unavailable_Result whenever the Phase is outside the Phases listed for it, and also, inside a listed Phase, whenever the narrower condition of the Requirement 20 note does not hold (Beat content for a Beat that is not exposed; the Beat 1 explanation and test deposit result before Confirm; the Phone_Actions outside Beat 4; the Consequence before the Final_Choice). The Evidence_Marks_Selector `getEvidenceMarks` (Requirement 21) returns null in every state whose Phase is other than ACT1.
**Validates: Requirements 3.18, 20.1, 20.2, 20.4, 21.6**

### Property 36: Coming_Soon_Notice round trip and scope
From any CASE_SELECT state where the Coming_Soon_Notice is not exposed, selecting a COMING_SOON case exposes the Coming_Soon_Notice as its Text_Key, and then dismissing the Coming_Soon_Notice returns an equal Run_State (round trip). Dismissing while no Coming_Soon_Notice is exposed leaves Run_State unchanged, and no state outside CASE_SELECT exposes the Coming_Soon_Notice.
**Validates: Requirements 3.12, 3.15, 3.16, 3.17, 3.18**

### Property 37: Solved Conclusions are exposed with their keys in DED order
In every state of every sequence, the solved-Conclusion selector returns exactly the solved Conclusions in the order DED_01, DED_02, DED_03, each with its heading and text Text_Keys, starting with the Action that solves it.
**Validates: Requirements 8.1, 8.8, 8.12**

### Property 38: Beat explanations and the chosen Consequence only
In every state of every sequence in ACT3, a Beat explanation Text_Key is exposed exactly for Beat 1 after Confirm, Beat 2 and Beat 3; none in Beat 4; and while the Consequence is exposed, only the Consequence of the recorded Final_Choice is exposed.
**Validates: Requirements 10.10, 10.11, 10.12, 11.12, 11.14**

## Error Handling

The Engine has no I/O and throws nothing on the play path; "errors" are invalid inputs, which it absorbs, plus data validation, which `src/cases` reports.

### Invalid actions (play path)

`dispatch` is total. Every handler returns the input Run_State unchanged and emits no event for an Action it does not recognise in the current Phase/Run_State, and ID-bearing Actions resolve against Case_Data/Catalog first so an unknown ID is a no-op; for `SUBMIT_COMBINATION` every entry is checked as dispatched, before dedup, so one unknown entry voids the whole submission without counting a Wrong_Combination (R2.6, R8.11, P10, P13). There are no thrown errors, no partial state changes and no silent event emission on a rejected Action. The two cross-cutting guards run before phase routing: the Restart_Confirmation guard (so a `SUBMIT_COMBINATION` or any non-confirm Action while a confirmation shows changes nothing, R15.11) and, inside the ACT1 handler, the phone-lock guard (so a thread Action while the phone is locked changes nothing, R6.6).

### Data validation (build path)

`validateCaseData(data, locales)` in `src/cases` is the single choke point. It runs `CaseDataSchema.safeParse` (shape, enums, PIN format, URL protocol, link count), then the cross-reference checks (exact ID sets, at-least-two-distinct `requiredClues`, dangling clue refs, duplicate `requiredClues` sets, caseId vs catalog, one-choice-per-outcome with strictly increasing `scoreDelta`, VI/EN key coverage and content rules). It returns the discriminated `ValidationResult`:

- On success: `{ ok: true, data }`.
- On failure: `{ ok: false, issues: [{ path, message }, ...] }`, each `path` naming the offending field, the `requiredClues` index, `phonePin`, `flashbackChoices`, the `newsLinks` index, or the missing key plus Language. Zod issues carry `path` natively (`z.treeifyError` available for display); cross-reference issues are built with the same `{ path, message }` shape.

`createEngine(validation)` returns a typed error carrying the issues and builds no Run when `validation.ok === false` (R1.6); the `Composition_Root` renders an error screen in that case. Because validation is pure and the accepted data is frozen for the Session, no validation runs again during play. JSON round-trip equality (R1.7) is a property, not a runtime path.

### Determinism as an error guard

The Engine imports no clock and no random source (R2.5); the ESLint import-boundary rule (R2.7) keeps React/Three/DOM and `src/cases`/`src/locales`/`src/world`/`src/ui` out of `src/engine` production source. Any accidental nondeterminism surfaces immediately as a Property 11 failure.

## Testing Strategy

### Tooling

- **Vitest** (`^5.1`) as the runner; unit and property tests live beside the code (`src/engine/**/*.test.ts`, `src/cases/**/*.test.ts`, `src/app/**/*.test.ts`). Playwright E2E lives in `tests/e2e` and belongs to the room/UI specs, not here.
- **fast-check** (`^4.11`) via **@fast-check/vitest** (`^0.6`) `test.prop` for property tests. Every property test runs **≥ 100 iterations** (`{ numRuns: 100 }`, raised where the input space is large) and shrinks on failure.
- **Scripts** (added by the scaffold task, recorded in `structure.md` once green): `typecheck` → `tsc --noEmit`; `test` → `vitest --run`; `test:watch` → `vitest`; `lint` → `eslint .`. Tests run with `--run` (single pass), never watch mode, in CI/handoff.

### Generators (`src/engine/__fixtures__/arbitraries.ts`)

- `actionArb`: an `fc.oneof` over the **entire** Action union, including `DISMISS_COMING_SOON_NOTICE`, out-of-phase actions, unknown `caseId`/clue IDs, malformed PINs and Preference changes, so sequences exercise the no-op paths (P13, P25). `SUBMIT_COMBINATION.clues` is generated as a list that mixes known clue IDs, duplicated entries and unknown entries (for example `CLUE_99`) at arbitrary positions, plus lists of only known IDs, so both the raw-list rejection and the set evaluation are exercised (P9, P10, P13).
- `sequenceArb = fc.array(actionArb, { maxLength: ~60 })`.
- `reachX` helpers: deterministic Action prefixes that drive a Fresh_Run to a target state (phone unlocked, TRAP_01 in a given active state with a Mistaken_Transfer, all clues collected, a given solved set, Beat 4 presented, a Consequence, ACT4) so state-conditional properties (P2, P7, P15, P18, P19, P21, P23, P27) start valid, then append `sequenceArb`. Each helper ends in the Phase its property requires (ACT1 for P7 and P18, ACT2 for P19) with `restartConfirmationVisible = false`, and the test asserts both before appending.
- `solveOrderArb`: the six permutations of the three winning Combinations (P2).
- `caseMutationArb`: a valid base plus one mutation kind (duplicate id, dangling requiredClues, sourceObject OBJ_06, duplicate requiredClues set, requiredClues with fewer than two or repeated IDs, missing/extra id, caseId ≠ catalog, bad PIN, bad skillTag/outcome, non-https/relative link, equal/misordered scoreDelta, dropped VI/EN entry, empty/whitespace/TODO/Lorem-Ipsum entry) for P17.
- `storeScenarioArb` (P32, P33): a program of dispatches interleaved with subscribe/unsubscribe/re-entrant-dispatch steps, run through one `Engine_Store`; `fc.commands`/`fc.modelRun` model-based testing compares the store against the pure reducer as the oracle. The oracle keeps the FIFO processing order and, for each processed dispatch, the listener snapshot taken when its notifications begin. It checks (a) inside each listener call for the k-th processed Action, `getState()` equals the reducer folded over the first k processed Actions, both on entry and right after that listener's own `dispatch` returns; (b) after the outermost `dispatch` returns with the queue drained, `getState()` equals the fold over every processed Action; and that each listener is called exactly for the dispatches whose snapshot contains it and that it had not left before its turn.

### Property tests

One property-based test per Property 1–38, each tagged with a comment referencing this design:

```ts
// Feature: case-engine, Property 11: Applying the same sequence to two Engines
// from the same Validation_Result gives equal Run_State (incl. runId) and equal events (incl. runId, seq).
test.prop([sequenceArb])('determinism', (actions) => { /* ... */ });
```

Properties compare Run_State and event sequences by actual values, including `runId` and `seq`, except **Property 6**, which compares up to Run_Identity using a normaliser that strips `runId` from the Run and from event identities. No other property uses that normaliser (P11, P16, P22, P32, P33 assert the actual identities). Set-valued fields compare by canonical (ID-sorted) contents.

### Example, edge and static tests

Complementing the properties (the requirements' "checked by examples or static checks" list):

- **Case #01 fixture & locales** (R1.1, R1.2, R1.5, R1.9, R1.15, R1.17, R1.18): the data matches §11 IDs/pin/requiredClues/outcomes; `validateCaseData` is `ok:true`; `requiredTextKeys(case01)` equals the design Text_Key set; every required key exists in VI and EN (EN-only for the two `languageNote` keys); the two §10.3 links are present and shared.
- **createEngine** (R1.6, R1.16): one accepted and one rejected `ValidationResult`; the rejected one yields a typed error and no Run.
- **HUD per Phase/Stage** (R4.1, R4.3–R4.8): one assertion per Stage for objective/question/clock keys, including the Arrival-vs-Phone-locked distinction (OQ-15) and the three clock labels.
- **Phone & trap examples** (R6.1, R6.2, R5.6): lock-screen messages, PIN_Known on OBJ_01, Leaflet_Read.
- **Beats walkthrough** (R10.1–R10.3, R10.5, R10.8, R10.10–R10.12): one linear run through Beats 1→4 asserting order, the `+2,400,000` result, no auto-advance, no explanation key in Beat 1 before Confirm, `beat.1.explanation` with the deposit result after Confirm, `beat.2.explanation` / `beat.3.explanation` in Beats 2 and 3, and none in Beat 4.
- **Beat 4 & debrief per outcome** (R11.7, R11.10, R11.14, R14.1, R14.9, R14.11, R14.12, R14.13, R17.3–R17.8): one run per outcome (A/B/C), with and without a Mistaken_Transfer, asserting that `getConsequence` exposes only the chosen outcome's title, text (result + explanation) and money keys, the five Skill_Results and all eleven "what you did" line keys across the reachable pairs, the non-blaming line, the share invitation, the scammed line, the fiction note, the four-step Debrief_Timeline, the two links with EN language notes (and their absence in VI), and the three Rule Card rules.
- **Catalog & coming-soon** (R3.12, R3.14), **game load** (R16.5).
- **Store API & composition root** (R18.1, R18.11): the store exposes exactly the four methods and imports no React/Three/DOM/state-lib (static check); one example asserts the `Composition_Root` creates a single store and passes it to both consumers. R18.10 is a consumer obligation checked by the World/UI specs.
- **Selector Unavailable_Results** (R20.3): one example per Selector confirming its fixed out-of-phase form, plus `getCaseStatus` with a caseId outside the Case_Catalog returning `'UNAVAILABLE'`.
- **Evidence marks** (R21.1–R21.5, R21.7, R21.8), in `src/engine/selectors.test.ts`, importing `getEvidenceMarks` from `src/engine/index.ts`: in ACT1, marking CERT_TEXT then SIX_FINGER, and ACCOUNT, NAMEPLATE, INSIGNIA, returns `tab2Anomalies` `['SIX_FINGER', 'CERT_TEXT']` and `officerFindings` `['INSIGNIA', 'NAMEPLATE', 'ACCOUNT']`; a close and reopen of the laptop, phone and wastebasket screens (the Actions those screens send, such as `OPEN_PHONE` and `OPEN_THREAD`, plus repeated marks and Leaflet reads) leaves the result equal by value; after marks, a Restart and the way back to ACT1, the result is `{ tab2Anomalies: [], officerFindings: [], leafletRead: false }`; one example per Phase other than ACT1 returns the same fixed `null`; and the call changes no state (the state equals a copy taken before the call) and emits no event (an Event_Listener on an Engine_Store receives nothing). `src/engine/spec-coverage.test.ts` needs no change, because Requirement 21 adds no property number and no example file: it checks that each tag P1–P38 appears once under `src/engine/props` and `src/cases/props` (the P35 tag is in `src/engine/props/p35-unavailable.test.ts`) and that a fixed list of example files exists, which already includes `src/engine/selectors.test.ts`. The task still runs it and edits it only if that turns out false.
- **Key exposure** (R19.1, R19.8): the reachable-state walk described under the Text_Key scheme; the union of keys returned by the Selectors equals `requiredTextKeys(case01)`, and each Consequence `.text` entry in both Languages is checked by the per-outcome run to be non-empty (wording itself is human review, R19.5).
- **Store worked example** (R18.3, R18.5–R18.7, R18.12–R18.14): the L1/L2/L3, X, Y, E1 and mid-round Event_Listener scenario from the Engine_Store section, asserting exactly the calls listed there.
- **Modal no-op example** (R15.11, OQ-31): from the P7 start state with `restartConfirmationVisible = true`, the same appended Actions (close-warning, Close_Verify, marking an Officer_Finding) and `OPEN_DEDUCTION_BOARD` leave Run_State unchanged and emit no Engine_Event; after `CANCEL_RESTART`, the P7 Actions end TRAP_01 and collect CLUE_07.
- **Edge cases folded into generators**: single tab-2 mark keeps CLUE_05 uncollected (R5.3), empty/one-card and uncollected-card combinations (R8.5), duplicate/permuted combinations (R8.2/P10), repeated transfer presses (R7.8/P20), close-before-open of OBJ_01 (R13.6).
- **Import boundary** (R2.7, R2.8): the ESLint `no-restricted-imports` rule scoped to `src/engine/**` production files (ignoring `*.test.ts` and `__fixtures__/**`) asserts no React, Three, DOM, `src/cases`, `src/locales`, `src/world` or `src/ui` import. Static check, not a property.

### Why property-based testing fits here

The Engine is pure logic with a large structured input space (Action sequences) and strong universal invariants (determinism, idempotence, monotonic counters, set-based evaluation, once-per-run events, restart isolation, store notification discipline). That is the sweet spot for PBT: 100+ generated sequences find ordering and interleaving bugs a handful of examples miss. Concrete content (exact wording, per-outcome debrief values, the Case #01 fixture) and the static import boundary are verified by example/smoke tests instead, because their behavior does not vary with generated input.

## Decisions recorded

Owner-approved decisions settled for this design; none is an open question.

1. **Case_Catalog** is a fixed engine-side constant (`catalog.ts`) of three entries in catalog order, each with one title Text_Key also used for the Case #01 HUD title; `SELECT_CASE`/`getCaseStatus` resolve against it. `DISMISS_COMING_SOON_NOTICE` is in the Action union, RunState (`comingSoonNoticeVisible`) and selectors (R3.14–R3.18, P36).
2. **TRAP_01** adds `WARNING → ENDED` on `CLOSE_VERIFY`; the Transfer_Button exists only with the flood (`trap === 'FLOODING'`, R7.14); Mistaken_Transfer and SCARE_04 once per Run; CLUE_07 reachable after a mistake; no countdown, no lockout.
3. **Hints** separate the pure `computeHintTier` from `run.currentHint`; clearing per R12.10–R12.12 and R12.15 with no auto-replacement; area Hints name only OBJ_01–OBJ_05; deterministic lowest-ID tie-breaks. P15 over every state and per request, P21 over the computed tier, P31 over Current_Hint changes.
4. **Dependency boundaries**: `src/engine` defines `CaseData`, `ValidationResult`, `TextKey`, `CaseCatalog`, the ID unions and `requiredTextKeys`; `src/cases` holds the Zod schema, cross-reference checks, Case #01 data and `validateCaseData`; `src/locales` holds plain VI/EN dictionaries; `EngineState` holds no locales; the engine imports neither `src/cases` nor `src/locales`. The import boundary is an ESLint rule scoped to production files.
5. **Engine_Store** (`store.ts`): `getState`/`dispatch`/`subscribe`/`subscribeEvents`; pure reducer; commit before notify; state listeners then event listeners; events once, in order, only to listeners in the dispatch's eligibility snapshot (decision 23), no replay; mid-notification unsubscribe honored; no-op dispatch notifies no one; re-entrant dispatch queued; no old-Run event after a Restart; delayed effects discarded by runId. React via `useSyncExternalStore` hooks in each layer; store passed explicitly, not via R3F context.
6. **Composition root**: `src/main.tsx` + `src/app/`; validates Case #01, calls `createEngine`, creates the store, renders World and UI, shows an error screen on validation failure; nothing imports `src/app`.
7. **Case_Data structural only**; wording from §6/§7/§2; `devTitle` optional; all IDs, `requiredClues`, `phonePin` `2009`, outcomes, `scoreDelta` −30/10/50 and the two shared news URLs preserved.
8. **Schema/cross-reference** enforces R1.3–R1.5, R1.8, R1.10–R1.14 and R19 coverage, each rejection naming the field/key/Language.
9. **Phone PIN**: `wrongPasscodeVisible` set on wrong PIN, cleared on OPEN_PHONE, unlock and Restart; independent find/wrong selectors; unlimited attempts; correct PIN accepted before PIN_Known.
10. **Flashback**: a valid `CHOOSE` sets `beat = null`, records `finalChoice` once, exposes the Consequence in ACT3; clock stays 23:15; further CHOOSE/ADVANCE_BEAT no-ops; Beat 4 and Consequence never both exposed.
11. **Collection idempotency**: OBJ_01 first open collects CLUE_01 and records PIN_Known; SCARE_01 on the first close after that opening; distinct Officer_Findings still recorded after CLUE_07; repeated identical interactions are no-ops with no event. See the OBJ_01 note below.
12. **Debrief**: one four-step timeline (event + tactic per step), five Skill_Results with the 11 line keys, Alternative_Consequences, news links (title, description, EN-only language note), Rule Card rules, scammed line, fiction note, non-blaming line, share invitation.
13. **Text_Key contract**: the exact language-neutral key list above; `requiredTextKeys` returns exactly it; no `labelEN`-style names (the EN-only key is `debrief.news.<n>.languageNote`).
14. **Selectors**: every Selector has a fixed out-of-phase Unavailable_Result that is part of its return type (`getCaseStatus` and `isPhoneLocked` include `'UNAVAILABLE'`); `getClockLabel` returns a Text_Key or `null`, never a literal.
15. **Reducer routing**: preferences → Restart_Confirmation guard → global restart actions → phase handler; `REQUEST_RESTART` no longer falls into a phase handler.
16. **Run_Identity**: initial `runId = 0`, `nextRunOrdinal = 1`; each Restart takes `nextRunOrdinal++`; event `seq` resets per Run.
17. **Properties** P1–P38 mirror requirements exactly; only P6 compares up to Run_Identity; P11, P16, P22, P32, P33 compare actual `runId`/`seq`.
18. **Toolchain** per the Library-choices table: TypeScript `~5.9`, typescript-eslint `^8.74`, ESLint `^10`, Zod `^4.6`, Vitest `^5.1`, fast-check `^4.11`, @fast-check/vitest `^0.6`, Node ≥22.13 (floor set by ESLint 10); re-verify at scaffold.
19. **Raw combination validation** (OQ-30): `SUBMIT_COMBINATION` checks every entry as dispatched, before dedup; one entry outside Case_Data makes the Action a no-op with no Wrong_Combination and no event. Valid entries are then evaluated as a set (R2.6, R8.2, R8.11, P10, P13).
20. **Selector key exposure** (OQ-33): Selectors return every Required_Key_Set key ready-made, so World/UI never build a key: `getComingSoonNotice` returns `caseSelect.comingSoonNotice`; `getSolvedConclusionCards` (every Phase) and `getConclusionChain` return `{ ded, headingKey, textKey }`; `getThread2View.warningKey` returns `phone.trapWarning`; `getCurrentHint` returns a `HintView` whose key is derived on read while `run.currentHint` stays a key-free `Hint`; `getSkillResults` returns skill name, level label and line keys. `requiredTextKeys` equals the union of keys the Selectors can return, checked by an example walk (R8.12, R19.8, P37).
21. **Passcode-hint clear** (R12.15): `maybeClearHint` clears a `PASSCODE` Current_Hint when CLUE_01 is collected and computes no replacement (P15, P31).
22. **Phone_Actions narrowing** (R20.4): `getPhoneActions` is non-null only while `phase === 'ACT3' && beat === 4`, with `enabled === beat4Presented`; it is `null` in Beats 1–3, while the Consequence is exposed and outside ACT3 (P24, P35).
23. **Store eligibility snapshot** (OQ-32): each dispatch's notification round snapshots both listener lists when it begins; listeners added mid-round are not called for that dispatch but are for every later processed one, including queued ones; an unsubscribe takes effect immediately; a dispatch's events exist before its round begins. Model equivalence holds inside a listener (first k processed Actions) and after the outermost dispatch drains the queue (all processed Actions, FIFO) (R18.3, R18.5, R18.13, R18.14, P32).
24. **Flashback explanations without new state** (OQ-34): Beat 1's line follows `beat1Confirmed`, Beats 2–3 expose their line with the Beat and the UI times its reveal, Beat 4 exposes none, and the Consequence uses the existing `consequence.<outcome>.text` key (§9 Result + Explanation). No Action, RunState field or Scored_Fact is added, because every condition is already a function of `beat`, `beat1Confirmed` and `finalChoice`, and extra flags would only duplicate those facts and enlarge the Restart reset list (R10.7, R10.10–R10.12, R11.14, P38).
25. **PDC-4 pending**: the `case.case_02.title` entry follows the §2 Case #02 title, currently the locally edited "Case #02 — The Other End" / "Hồ sơ #02 — Đầu dây bên kia" awaiting owner approval. The caseId `case_02`, the LOCKED → COMING_SOON rule, R1.14 and R1.18 are unchanged; if PDC-4 is rejected only that locale entry reverts with the script.
26. **Evidence_Marks_Selector appendix** (2026-12-03, OQ-35): Requirement 21 adds `getEvidenceMarks` as appendix task case-engine/22, after the case-engine/21 checkpoint. It closes investigation-room dependency CE-M8 and blocks investigation-room milestone M2 (IR-M2) only; IR-M1 does not need it. It adds no Action, RunState field, Engine_Event, Text_Key or property number; P35 covers its `null` outside ACT1 (R21.1–R21.8, P35).

### One deviation from a decision, reported for the owner

Decision 11 suggested an `obj01CloseupOpen` ("currently open") RunState field alongside the ever-opened fact. This design does **not** keep a currently-open flag, because R5.7 and Property 1 require that reopening the OBJ_01 close-up "leaves Run_State unchanged"; a flag that flips false→true on a reopen (after an earlier close) would change Run_State and fail P1. Instead `obj01EverOpened` plus the once-per-run `SCARE_01` membership in `emittedScares` reproduce exactly the required behavior: CLUE_01 and PIN_Known on the first open only; SCARE_01 on the first close after the first open; a close before any open or after SCARE_01 a no-op; reopening a no-op. No behavior is lost, and R5.7/R13.1/R13.6/P1/P16 hold cleanly. The remaining field names match decision 11's intent (`obj01EverOpened` for the ever-opened fact).

No requirement could not be satisfied, and no conflict between the requirements and the script was found that forces a behavior choice.
