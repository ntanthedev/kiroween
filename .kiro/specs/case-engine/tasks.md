# Implementation Plan: case-engine

## Overview

This plan builds `src/engine`, `src/cases`, `src/locales`, the minimal composition root (`src/main.tsx`, `src/app/`) and the root config files in TypeScript, following the approved `design.md`. Work is grouped into milestones M0–M8. Each milestone ends with a checkpoint where typecheck, test and lint all pass. Milestone M1 (checkpoint task 4) is the **earliest milestone commit**: the first commit that `investigation-room` and `rewind-and-debrief` may take as their base. `src/world`, `src/ui`, 3D and Playwright journeys are out of scope.

### Conventions for every task

- **Branch and worktree** (AGENTS.md): `git worktree add -b task/case-engine-<id> ../kiroween-case-engine-<id> <BASE>`, one writer per branch. Edit only the paths in the task's **Owns** field. If a file outside Owns must change, stop and report to the case-engine spec owner.
- **Green** means all three recorded commands pass: `npm run typecheck` → exit 0, no errors; `npm run test` → every test file passes; `npm run lint` → 0 errors. Before task 1.3 records them, use the equivalent `npx tsc --noEmit`, `npx vitest --run`, `npx eslint .`.
- **Handoff note** (AGENTS.md), carried by the last commit of the task branch:

  ```text
  Task: case-engine/<id>   Base: <sha>   Head: <sha>
  Files: <changed files, all inside Owns>
  Commands: <command> → <actual result>
  Try it: <steps>
  Open: <one remaining risk or question>
  ```

  Commit messages use `case-engine/<id>: <behavior>`. Push `task/case-engine-<id>`; do not merge into `main`. The integrator updates checkbox status in this file.
- **Property tests**: one test file per property under `src/engine/props/` (or `src/cases/props/` for P17), using `test.prop` from `@fast-check/vitest` with `{ numRuns: 100 }` or more, tagged with the comment `// Feature: case-engine, Property N: <statement>`. Only P6 compares up to Run_Identity; P11, P16, P22, P32 and P33 compare actual `runId` and `seq`.
- **Optional (`*`) test sub-tasks** may be skipped to reach a milestone faster, except in M1: checkpoint 4 depends on every task 3.1–3.15, so all M1 tasks, including the tests 3.3, 3.9, 3.11–3.15 and the fixtures 3.10, are required and carry no `*`. Task 20.1 still requires every optional test before the spec closes.

## Tasks

### M0 — Scaffold

- [x] 1. Scaffold the toolchain, the import boundary and the check hook
  - [x] 1.1 Scaffold package.json, TypeScript, Vitest and ESLint with a smoke test
    - ID: case-engine/1.1
    - Covers: design "Library choices" and "Build scripts"; structure.md Commands (prerequisite)
    - Depends on: none
    - Owns: `package.json`, `package-lock.json`, `tsconfig.json`, `vitest.config.ts`, `eslint.config.js`, `.gitignore`, `src/engine/index.ts`, `src/engine/smoke.test.ts`
    - Work: before installing, re-verify each version with Context7 or `npm view` (tech.md): TypeScript `~5.9`, Zod `^4.6`, Vitest `^5.1`, fast-check `^4.11`, @fast-check/vitest `^0.6`, ESLint `^10`, typescript-eslint `^8.74`, Vite (Vitest peer `^6.4 || ^7 || ^8`), React 19 and react-dom within the tech.md R3F bound (below 19.4 unless Context7 says otherwise), `@types/react`, `@types/react-dom`. Set `"type": "module"`, `"engines": { "node": ">=22.13" }` and exactly the scripts `typecheck` (`tsc --noEmit`), `test` (`vitest --run`), `test:watch` (`vitest`), `lint` (`eslint .`). `tsconfig.json`: strict, `noEmit`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`. `vitest.config.ts`: node environment, include `src/**/*.test.ts`. `eslint.config.js`: flat config with typescript-eslint recommended, ignoring `dist/` and `node_modules/`. If a pinned range does not resolve or peers conflict, stop and report to the spec owner instead of changing the design's versions. Commit the lockfile.
    - Checkable behavior: `src/engine/smoke.test.ts` imports `src/engine/index.ts` and runs one `test.prop` with fast-check, proving Vitest and @fast-check/vitest are wired.
    - Handoff evidence: commit `case-engine/1.1: scaffold toolchain and smoke test`. Commands: `npm ci` → exit 0; `npx tsc --noEmit` → exit 0; `npx vitest --run` → `smoke.test.ts` passes; `npx eslint .` → 0 errors. Note fields: Task case-engine/1.1, Base/Head shas, Files = Owns, Commands as above, Try it: `npm ci && npx vitest --run`, Open: any version that differed from the design table at install time.
    - _Requirements: none directly (toolchain prerequisite)_

  - [x] 1.2 Add the src/engine import-boundary lint rule and its test
    - ID: case-engine/1.2
    - Covers: R2.7, R2.8 (no `src/locales` import), R2.5 (no clock or random source in engine production source)
    - Depends on: 1.1
    - Owns: `eslint.config.js`, `src/engine/boundary.test.ts`
    - Work: a flat-config block with `files: ['src/engine/**/*.ts']` and `ignores: ['src/engine/**/*.test.ts', 'src/engine/**/__fixtures__/**']` that applies `no-restricted-imports` `patterns` for `react`, `react-dom`, `react/*`, `three`, `three/*`, `@react-three/*` and any path into `src/cases`, `src/locales`, `src/world`, `src/ui`; `no-restricted-globals` for `window`, `document`, `navigator`, `localStorage`, `sessionStorage`; `no-restricted-properties` for `Math.random` and `Date.now`; `no-restricted-syntax` for `new Date()`.
    - Checkable behavior: `boundary.test.ts` uses the ESLint Node API `lintText` with `filePath` set: a synthetic `src/engine/x.ts` importing `react`, `../cases/case-01` or `../locales/en`, or calling `Math.random()`, reports errors; the same code at `src/engine/x.test.ts` or `src/engine/__fixtures__/x.ts` reports none.
    - Handoff evidence: commit `case-engine/1.2: enforce engine import boundary`. Commands: `npx vitest --run src/engine/boundary.test.ts` → pass; `npx tsc --noEmit`, `npx vitest --run`, `npx eslint .` → green. Note fields: Task case-engine/1.2, Base/Head shas, Files = Owns, Try it: add `import 'react'` to `src/engine/index.ts` and run `npx eslint src/engine` (expect an error, then revert), Open: none expected.
    - _Requirements: 2.5, 2.7, 2.8_

  - [x] 1.3 Run the checks and record the green commands in structure.md
    - ID: case-engine/1.3
    - Covers: structure.md Commands table; AGENTS.md "run the commands listed in the Commands table"
    - Depends on: 1.2
    - Owns: `.kiro/steering/structure.md` (the Commands table and the sentence above it only)
    - Work: run `npm run typecheck`, `npm run test`, `npm run lint`. Only after all three exit 0, replace the empty row with one row per command and what it checks. Do not record `test:watch` (watch mode). Replace "No commands exist yet…" with one sentence saying the commands were added by case-engine/1.1.
    - Checkable behavior: the Commands table lists exactly `npm run typecheck`, `npm run test`, `npm run lint`, each of which exits 0 on the task's head.
    - Handoff evidence: commit `case-engine/1.3: record green commands in structure.md`. Commands: the three recorded commands → exit 0 (paste actual summary lines). Note fields: Task case-engine/1.3, Base/Head shas, Files = `.kiro/steering/structure.md`, Try it: run the three commands from the table, Open: none expected.
    - _Requirements: none directly (process)_

  - [x] 1.4 Create the Kiro hook that re-runs the recorded commands
    - ID: case-engine/1.4
    - Covers: structure.md Commands table (keeps it enforced)
    - Depends on: 1.3
    - Owns: `.kiro/hooks/case-engine-checks.json`
    - Work: create the hook through the Kiro hook UI or `createHook` with id `case-engine-checks`, trigger `PostTaskExec`, action type `command`, command exactly `npm run typecheck && npm run test && npm run lint`. The hook adds no check that is not in the Commands table.
    - Checkable behavior: the JSON file exists, parses, names trigger `PostTaskExec` and its command string equals the three recorded commands joined by `&&`.
    - Handoff evidence: commit `case-engine/1.4: add hook re-running recorded checks`. Commands: `node -e "JSON.parse(require('fs').readFileSync('.kiro/hooks/case-engine-checks.json','utf8'))"` → exit 0; the three recorded commands → green. Note fields: Task case-engine/1.4, Base/Head shas, Files = Owns, Try it: finish any task in Kiro and watch the hook output, Open: whether `&&` behaves the same in every shell the team uses.
    - _Requirements: none directly (process)_

- [x] 2. Checkpoint M0 — toolchain green
  - ID: case-engine/2 · Depends on: 1.4 · Owns: no files (empty commit carrying the handoff note)
  - Checkable behavior: on the M0 head, the three recorded commands are green and the hook fires after a task.
  - Handoff evidence: commit `case-engine/2: M0 toolchain green` (`git commit --allow-empty`), note with Commands → actual results, Try it: `npm ci && npm run test`, Open: none expected.
  - Ensure all tests pass, ask the user if questions arise.

### M1 — Shared store: EARLIEST MILESTONE COMMIT

The head commit of checkpoint task 4 is the earliest milestone commit. World and UI specs may take it as their base: it ships one Engine_Store created by the Composition_Root, the menu flow into ACT1, the OBJ_01 notebook interaction with CLUE_01 and SCARE_01, the Restart_Confirmation path, and the full Action type union.

- [x] 3. Build the engine core, the Engine_Store and the composition root
  - [x] 3.1 Define the core engine types and constants
    - ID: case-engine/3.1
    - Covers: R2.8, R3.10 (transition table), R3.14 (catalog constant), R13.5 and R15.10 (EventId shape), R19.2
    - Depends on: 2
    - Owns: `src/engine/ids.ts`, `src/engine/phase.ts`, `src/engine/events.ts`, `src/engine/catalog.ts`, `src/engine/actions.ts`, `src/engine/textkeys.ts`, `src/engine/core-types.test.ts`
    - Work: ID unions (ClueId, DedId, ChoiceId, ObjId, ScareId, SkillId, SkillLevel, Outcome, SkillTag); `Phase` and `ALLOWED_TRANSITIONS` (the 12 edges of the design state diagram); `EngineEvent` and `EventId { runId, seq }`; `CASE_CATALOG` (three entries in catalog order with title Text_Keys); the **full** `Action` union of the design plus action constructors; `TextKey` and the per-ID key builders (`clue.<ID>.title`/`.summary`, `case.<caseId>.title`). `requiredTextKeys` comes in 5.1.
    - Checkable behavior: `core-types.test.ts` asserts the catalog order and IDs, the exact 12 transitions, and that key builders return language-neutral keys such as `clue.CLUE_01.title`.
    - Handoff evidence: commit `case-engine/3.1: core engine types and constants`. Commands: `npx vitest --run src/engine/core-types.test.ts` → pass; green. Note fields: Task case-engine/3.1, Base/Head shas, Files = Owns, Try it: run the test file, Open: none expected.
    - _Requirements: 2.8, 3.10, 3.14, 13.5, 15.10, 19.2_

  - [x] 3.2 Implement EngineState, freshRun and createEngine
    - ID: case-engine/3.2
    - Covers: R1.6, R2.1, R2.8, R3.1, R16.1, R16.5
    - Depends on: 3.1
    - Owns: `src/engine/state.ts`
    - Work: `CaseData`, `ValidationIssue`, `ValidationResult`, `Preferences`, `Hint`, `RunState`, `EngineState` exactly as in design "Data Models"; `freshRun(phase, runId)`; `freshEngine`; `createEngine(validation)` returning a typed error carrying the issues on rejection, otherwise `freshRun('START_MENU', 0)`, `nextRunOrdinal = 1`, Preferences `VI`/`false`/`false`. Sets are kept as ID-sorted readonly arrays or frozen sets so structural equality is deterministic. No Locale_Text in state.
    - Checkable behavior: typecheck passes; behavior is checked by 3.3 and 3.13.
    - Handoff evidence: commit `case-engine/3.2: engine state and createEngine`. Commands: green. Note fields: Task case-engine/3.2, Base/Head shas, Files = Owns, Try it: `npx tsc --noEmit`, Open: chosen set representation.
    - _Requirements: 1.6, 2.1, 2.8, 3.1, 16.1, 16.5_

  - [x] 3.3 Write example tests for createEngine and game load
    - ID: case-engine/3.3 · Depends on: 3.2 · Owns: `src/engine/state.test.ts` · Required (checkpoint 4 depends on 3.1–3.15)
    - Covers: R1.6, R1.16, R3.1, R16.5 (examples listed in requirements "Checked by examples")
    - Checkable behavior: an accepted ValidationResult yields START_MENU, runId 0, default Preferences, Case_01_Finished unset; a rejected one yields a typed error with the same issues and no Run.
    - Handoff evidence: commit `case-engine/3.3: createEngine examples`; `npx vitest --run src/engine/state.test.ts` → pass; green. Note: Task case-engine/3.3, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 1.6, 1.16, 3.1, 16.5_

  - [x] 3.4 Implement reducer routing, preferences, restart confirmation, menu flow and the OBJ_01 close-up
    - ID: case-engine/3.4
    - Covers: R2.2, R2.6, R3.1–R3.6, R3.11, R3.12, R3.15–R3.18, R5.1 and R5.7 (CLUE_01), R6.1, R13.1, R13.5, R13.6, R15.1–R15.3, R15.6–R15.12, R16.2, R16.6
    - Depends on: 3.2
    - Owns: `src/engine/reducer.ts`, `src/engine/handlers/preferences.ts`, `src/engine/handlers/restart.ts`, `src/engine/handlers/menu.ts`, `src/engine/handlers/investigation.ts`
    - Work: `dispatch(state, action)` with the design routing order: preference actions → Restart_Confirmation guard → restart routing → phase handler → hint clearing hook (a pass-through until 10.1). Total no-op default for unrecognised or out-of-phase Actions (same state reference, no events). Events stamped from `run.nextSeq` with the current `runId`. Restart handler: `REQUEST_RESTART` (ACT1–ACT3), `CONFIRM_RESTART` (Fresh_Run at CASE_BRIEFING with `nextRunOrdinal++`, Preferences kept), `CANCEL_RESTART`; `RESTART_PLAY_AGAIN` and `RESTART_TO_BOARD` stay no-ops until 16.1. Menu handler: START_GAME, SELECT_CASE against the catalog (LOCKED no-op, COMING_SOON notice, Case #01 hides the notice), DISMISS_COMING_SOON_NOTICE, ACCEPT_CASE. Investigation handler (ACT1 only): `OPEN_OBJ01_CLOSEUP` (first open collects CLUE_01, records PIN_Known and `obj01EverOpened`, emits CLUE_COLLECTED), `CLOSE_OBJ01_CLOSEUP` (SCARE_01 on the first close after the first open; otherwise no-op).
    - Checkable behavior: dispatching START_GAME, SELECT_CASE(case_01_dem_xe_so), ACCEPT_CASE, OPEN_OBJ01_CLOSEUP, CLOSE_OBJ01_CLOSEUP from a Fresh_Run yields ACT1, CLUE_01 collected and the events CLUE_COLLECTED then SCARE_01 (shown by 3.13 and 3.14).
    - Handoff evidence: commit `case-engine/3.4: reducer routing, menu flow and OBJ_01 close-up`. Commands: green. Note fields: Task case-engine/3.4, Base/Head shas, Files = Owns, Try it: `npx vitest --run src/app/notebook-store.integration.test.ts` once 3.13 lands, Open: none expected.
    - _Requirements: 2.2, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.11, 3.12, 3.15, 3.16, 3.17, 3.18, 5.1, 5.7, 6.1, 13.1, 13.5, 13.6, 15.1, 15.2, 15.3, 15.6, 15.7, 15.8, 15.9, 15.10, 15.11, 15.12, 16.2, 16.6_

  - [x] 3.5 Implement the M1 Selectors
    - ID: case-engine/3.5
    - Covers: R2.3, R3.3, R3.11, R3.14, R3.18, R4.2, R4.7, R15.7, R15.10, R16.1, R18.8
    - Depends on: 3.2
    - Owns: `src/engine/selectors.ts`
    - Work: `getPhase`, `getCaseCatalog`, `getCaseStatus`, `getComingSoonNotice`, `getNotebook` (collected Clue_Cards with title and summary keys), `getCollectedClues`, `getClueCount`, `getPreferences`, `getRunIdentity`, `getRestartConfirmation`, each with the design's Unavailable_Result form.
    - Checkable behavior: typecheck passes; values are checked by 3.13, 3.14 and 3.15.
    - Handoff evidence: commit `case-engine/3.5: M1 selectors`. Commands: green. Note fields: Task case-engine/3.5, Base/Head shas, Files = Owns, Try it: `npx tsc --noEmit`, Open: none expected.
    - _Requirements: 2.3, 3.3, 3.11, 3.14, 3.18, 4.2, 4.7, 15.7, 15.10, 16.1, 18.8_

  - [x] 3.6 Implement the Engine_Store and the engine public API
    - ID: case-engine/3.6
    - Covers: R18.1–R18.9, R18.12–R18.14
    - Depends on: 3.4, 3.5
    - Owns: `src/engine/store.ts`, `src/engine/index.ts`
    - Work: `createStore(initial)` with `getState`, `dispatch`, `subscribe`, `subscribeEvents`; commit before notify; no notification when the reducer returns the same state; State_Listeners then Event_Listeners in emission order; eligibility snapshot of both lists taken when a dispatch's notifications begin; unsubscribe effective immediately; re-entrant dispatch queued FIFO behind a `processing` flag. No React, Three, DOM or state library. `index.ts` re-exports the public API: `createEngine`, `createStore`, `dispatch`, Selectors, action constructors and all exported types, and re-exports `./textkeys` with `export * from './textkeys'`, so `requiredTextKeys` becomes public as soon as 5.1 adds it to `textkeys.ts` without another edit to `index.ts`.
    - Checkable behavior: checked by 3.9, 3.11, 3.12 and 3.13.
    - Handoff evidence: commit `case-engine/3.6: Engine_Store`. Commands: green. Note fields: Task case-engine/3.6, Base/Head shas, Files = Owns, Try it: `npx vitest --run src/engine/store.test.ts` once 3.9 lands, Open: none expected.
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 18.6, 18.7, 18.8, 18.9, 18.12, 18.13, 18.14_

  - [x] 3.7 Add the Case #01 data, the Zod schema and a minimal validateCaseData
    - ID: case-engine/3.7
    - Covers: R1.1, R1.4 (PIN, skillTag, outcome shape), R1.8, R1.9, R1.16
    - Depends on: 3.2
    - Owns: `src/cases/case-01.ts`, `src/cases/schema.ts`, `src/cases/validate.ts`, `src/cases/index.ts`, `src/cases/validate.test.ts`, `src/locales/vi.ts`, `src/locales/en.ts`, `src/locales/index.ts`
    - Work: `case01` exactly as in the design (structural fields only, `phonePin` `2009`, scoreDelta −30/10/50, the two §10.3 URLs); the Zod 4 `CaseDataSchema` of the design; `validateCaseData(data, locales)` running `safeParse` and mapping issues to `{ path, message }` (cross-reference and locale checks come in 5.3). Locale files start as empty `Record<string, string>` dictionaries for VI and EN; 5.2 authors the text.
    - Checkable behavior: `validate.test.ts` shows `validateCaseData(case01, locales)` is `ok: true` and `createEngine` accepts it; a PIN `20O9` and an `http://` news link are rejected with paths `phonePin` and `newsLinks.<i>`.
    - Handoff evidence: commit `case-engine/3.7: Case #01 data and schema`. Commands: `npx vitest --run src/cases/validate.test.ts` → pass; green. Note fields: Task case-engine/3.7, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 1.1, 1.4, 1.8, 1.9, 1.16_

  - [x] 3.8 Implement the minimal composition root creating exactly one store
    - ID: case-engine/3.8
    - Covers: R1.6 (error screen), R18.11
    - Depends on: 3.6, 3.7
    - Owns: `src/app/compose.ts`, `src/app/App.tsx`, `src/main.tsx`, `index.html`, `src/app/compose.test.ts`
    - Work: `composeApp(deps?)` validates `case01` with the production locales, calls `createEngine`, creates exactly one store and returns `{ ok: true, store, world: { store }, ui: { store } }` or `{ ok: false, issues }`; `deps` lets a test inject the store factory. `App.tsx` is a placeholder that shows an error screen listing issues or an "ok" screen with the Phase name. `src/main.tsx` mounts `App`; `index.html` loads `src/main.tsx`. No `src/world` or `src/ui` code.
    - Checkable behavior: `compose.test.ts` shows the injected store factory is called once and `world.store === ui.store`; a rejected validation returns `ok: false` and creates no store.
    - Handoff evidence: commit `case-engine/3.8: composition root with one store`. Commands: `npx vitest --run src/app/compose.test.ts` → pass; green. Note fields: Task case-engine/3.8, Base/Head shas, Files = Owns, Try it: `npx vite` manually, open the printed URL and see the "ok" placeholder with `START_MENU`, Open: none expected.
    - _Requirements: 1.6, 18.11_

  - [x] 3.9 Write the Engine_Store worked-example and API tests
    - ID: case-engine/3.9 · Depends on: 3.6 · Owns: `src/engine/store.test.ts` · Required (M1 store contract)
    - Covers: R18.1, R18.3, R18.4, R18.5, R18.6, R18.7, R18.12, R18.13, R18.14
    - Checkable behavior: the design worked example (L1, L2, L3, X, Y, E1 and a mid-round Event_Listener) produces exactly the listed calls; a no-op dispatch notifies nobody; the store exposes exactly the four methods; a static check reads `store.ts` and finds no import of React, Three, DOM, Redux or Zustand.
    - Handoff evidence: commit `case-engine/3.9: store worked example`; `npx vitest --run src/engine/store.test.ts` → pass; green. Note: Task case-engine/3.9, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 18.1, 18.3, 18.4, 18.5, 18.6, 18.7, 18.12, 18.13, 18.14_

  - [x] 3.10 Add the shared test fixtures: arbitraries and reach helpers
    - ID: case-engine/3.10 · Depends on: 3.4, 3.7 · Owns: `src/engine/__fixtures__/arbitraries.ts`, `src/engine/__fixtures__/reach.ts` · Required (P32, P33 need it)
    - Covers: design "Generators"
    - Work: `actionArb` over the full Action union (out-of-phase actions, unknown caseIds and clue IDs, malformed PINs, Preference changes; `SUBMIT_COMBINATION.clues` mixing known, duplicated and unknown entries); `sequenceArb` (max length about 60); `storeScenarioArb` (dispatches interleaved with subscribe, unsubscribe and re-entrant dispatch steps); `freshEngineForTest()` from `case01`; `reachAct1()` and `restartTo('CASE_BRIEFING')` helpers that assert their end Phase and no Restart_Confirmation.
    - Checkable behavior: typecheck passes; lint shows fixtures may import `src/cases` without a boundary error.
    - Handoff evidence: commit `case-engine/3.10: test fixtures`; green. Note: Task case-engine/3.10, Base/Head shas, Files = Owns, Try it: `npx eslint src/engine/__fixtures__`, Open: none expected.
    - _Requirements: 2.7_

  - [x] 3.11 Write property test for Engine_Store model equivalence
    - ID: case-engine/3.11 · Depends on: 3.6, 3.10 · Owns: `src/engine/props/p32-store-model.test.ts` · Required
    - **Property 32: Engine_Store model equivalence and notification discipline**
    - **Validates: Requirements 18.2, 18.3, 18.4, 18.5, 18.6, 18.7, 18.12, 18.13, 18.14**
    - Checkable behavior: `fc.commands`/`fc.modelRun` with the pure reducer as oracle, `numRuns` ≥ 100, tagged `// Feature: case-engine, Property 32: ...`; passes.
    - Handoff evidence: commit `case-engine/3.11: property P32`; `npx vitest --run src/engine/props/p32-store-model.test.ts` → pass; green. Note: Task case-engine/3.11, Base/Head shas, Files = Owns, Try it: run the file, Open: the shrunk counterexample if it ever fails.
    - _Requirements: 18.2, 18.3, 18.4, 18.5, 18.6, 18.7, 18.12, 18.13, 18.14_

  - [x] 3.12 Write property test for no old-Run events after a Restart through the store
    - ID: case-engine/3.12 · Depends on: 3.6, 3.10 · Owns: `src/engine/props/p33-store-restart.test.ts` · Required
    - **Property 33: No old-Run events after a Restart through the store**
    - **Validates: Requirements 15.3, 18.8, 18.9**
    - Checkable behavior: s + Restart(CASE_BRIEFING) via REQUEST_RESTART and CONFIRM_RESTART + t through one store; no Event_Listener receives an event with an earlier `runId` after the Restart and `getState().run.runId` is new; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/3.12: property P33`; `npx vitest --run src/engine/props/p33-store-restart.test.ts` → pass; green. Note: Task case-engine/3.12, Base/Head shas, Files = Owns, Try it: run the file, Open: ACT4 restart targets join the generator in 16.1.
    - _Requirements: 15.3, 18.8, 18.9_

  - [x] 3.13 Write the notebook integration test through one real store
    - ID: case-engine/3.13 · Depends on: 3.8, 3.5 · Owns: `src/app/notebook-store.integration.test.ts` · Required (milestone evidence)
    - Covers: R4.7, R5.1, R5.7, R6.1, R13.1, R13.6, R18.2, R18.3, R18.5, R18.11
    - Checkable behavior: `composeApp()` gives one store. A "world-like" consumer holding `world.store` dispatches START_GAME, SELECT_CASE(case_01_dem_xe_so), ACCEPT_CASE, OPEN_OBJ01_CLOSEUP. A separate "ui-like" consumer holding `ui.store` has a State_Listener that reads `getNotebook` (contains CLUE_01 with `clue.CLUE_01.title`) and an Event_Listener that receives CLUE_COLLECTED(CLUE_01) exactly once. CLOSE_OBJ01_CLOSEUP then delivers SCARE_01 once. Reopening and closing again notifies nobody and emits nothing. Every event carries the current `runId`.
    - Handoff evidence: commit `case-engine/3.13: notebook interaction through one store`; `npx vitest --run src/app/notebook-store.integration.test.ts` → pass; green. Note: Task case-engine/3.13, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 4.7, 5.1, 5.7, 6.1, 13.1, 13.6, 18.2, 18.3, 18.5, 18.11_

  - [x] 3.14 Write example tests for the menu flow, the catalog and the OBJ_01 close-up
    - ID: case-engine/3.14 · Depends on: 3.4, 3.5 · Owns: `src/engine/handlers/menu.test.ts`, `src/engine/handlers/obj01.test.ts` · Required (checkpoint 4 depends on 3.1–3.15)
    - Covers: R3.2–R3.6, R3.12, R3.14, R3.17, R5.7, R6.1, R13.1, R13.6
    - Checkable behavior: catalog entries in order with title keys and statuses; LOCKED selection is a no-op; COMING_SOON is not reachable yet without ACT4 (set `case01Finished` in a fixture state); OBJ_01 close before open is a no-op; reopen is a no-op.
    - Handoff evidence: commit `case-engine/3.14: menu and OBJ_01 examples`; `npx vitest --run src/engine/handlers` → pass; green. Note: Task case-engine/3.14, Base/Head shas, Files = Owns, Try it: run the folder, Open: none expected.
    - _Requirements: 3.2, 3.3, 3.4, 3.5, 3.6, 3.12, 3.14, 3.17, 5.7, 6.1, 13.1, 13.6_

  - [x] 3.15 Write property test for the Coming_Soon_Notice
    - ID: case-engine/3.15 · Depends on: 3.5, 3.10 · Owns: `src/engine/props/p36-coming-soon.test.ts` · Required (checkpoint 4 depends on 3.1–3.15)
    - **Property 36: Coming_Soon_Notice round trip and scope**
    - **Validates: Requirements 3.12, 3.15, 3.16, 3.17, 3.18**
    - Checkable behavior: from CASE_SELECT states with `case01Finished` set by fixture, select-then-dismiss is a round trip; no state outside CASE_SELECT exposes the notice; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/3.15: property P36`; `npx vitest --run src/engine/props/p36-coming-soon.test.ts` → pass; green. Note: Task case-engine/3.15, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 3.12, 3.15, 3.16, 3.17, 3.18_

- [x] 4. Checkpoint M1 — EARLIEST MILESTONE COMMIT (shared store ready for world and UI)
  - ID: case-engine/4 · Depends on: 3.1–3.15 · Owns: no files (empty commit carrying the handoff note)
  - Checkable behavior: green on the head; 3.9, 3.11, 3.12 and 3.13 pass. This head sha is the base world/UI specs may use.
  - Handoff evidence: commit `case-engine/4: earliest shared-store milestone`; note with Head = the milestone sha, Commands → actual results, Try it: `npx vitest --run src/app/notebook-store.integration.test.ts`, Open: locales are still empty, so world/UI must not rely on wording until checkpoint 6.
  - Ensure all tests pass, ask the user if questions arise.

### M2 — Text_Key contract, cross-reference checks and locales

- [x] 5. Complete validation and author VI and EN text
  - [x] 5.1 Implement requiredTextKeys
    - ID: case-engine/5.1
    - Covers: R19.1, R19.2, R19.3, R19.4, R19.7
    - Depends on: 4
    - Owns: `src/engine/textkeys.ts`, `src/engine/textkeys.test.ts`
    - Work: `requiredTextKeys(caseData)` returns exactly the design Text_Key table (120 keys), with the two `debrief.news.<n>.languageNote` keys marked EN-only; key builders for every group, including `beat.<n>.explanation`, `consequence.<outcome>.{title,text,money}` and `debrief.line.<skill>.<level>`. It is exported from `textkeys.ts` and reaches the public API through the `export * from './textkeys'` added in 3.6; 5.1 does not edit `src/engine/index.ts`.
    - Checkable behavior: `textkeys.test.ts` imports `requiredTextKeys` from `src/engine/index.ts` (the public API), then asserts 120 keys, 118 requiring VI, exactly 11 `debrief.line.*` keys matching R19.3, the five clock keys, and no key containing `vi`, `en` or translated wording as a segment.
    - Handoff evidence: commit `case-engine/5.1: required Text_Key set`; `npx vitest --run src/engine/textkeys.test.ts` → pass; green. Note: Task case-engine/5.1, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.7_

  - [x] 5.2 Author the VI and EN locale dictionaries
    - ID: case-engine/5.2
    - Covers: R1.15, R1.17, R1.18, R19.5, R19.6, R19.7, R10.10, R10.11, R11.10, R11.14
    - Depends on: 5.1
    - Owns: `src/locales/vi.ts`, `src/locales/en.ts`, `src/locales/index.ts`
    - Work: one entry per required key: VI from `docs/story/case-01-dem-xe-so.vi.md`, EN from `docs/story/case-01-dem-xe-so.md`, wording used as written where the script gives it (clue title and summary from the §6 "Clue obtained" lines, Conclusion heading and text from §7, catalog titles from §2, Beat explanations from §9, `consequence.<outcome>.text` = §9 Result + Explanation, money statements per R11.10). Where the script gives no wording, author complete drafts that add no plot fact. The `case.case_02.title` entry follows §2 as currently in the script ("Case #02 — The Other End" / "Hồ sơ #02 — Đầu dây bên kia"), pending PDC-4; if PDC-4 is rejected, only that entry reverts with the script. `index.ts` exports `{ vi, en }` and `enMeta` (USD rate and its date for the §4 approximations), read by no engine rule. Do not edit the scripts.
    - Checkable behavior: every required key has a non-empty VI and EN entry (EN only for the two language notes), shown by 5.3's coverage check and 5.4.
    - Handoff evidence: commit `case-engine/5.2: VI and EN locale text`; green. Note: Task case-engine/5.2, Base/Head shas, Files = Owns, Try it: `npx vitest --run src/cases` after 5.3, Open: which entries are authored drafts awaiting human review (R19.5, R19.6), and PDC-4 status.
    - _Requirements: 1.15, 1.17, 1.18, 10.10, 10.11, 11.10, 11.14, 19.5, 19.6, 19.7_

  - [x] 5.3 Implement the cross-reference and locale coverage checks
    - ID: case-engine/5.3
    - Covers: R1.2, R1.3, R1.4, R1.5, R1.10, R1.11, R1.12, R1.13, R1.14, R19.3, R19.7
    - Depends on: 5.2 (locales must be complete first, so the composition root keeps validating green)
    - Owns: `src/cases/crossref.ts`, `src/cases/validate.ts`, `src/cases/crossref.test.ts`
    - Work: the six design cross-reference checks, run after `safeParse` succeeds, each issue naming the field, key or Language; wire them into `validateCaseData`. `crossref.ts` imports `requiredTextKeys` from the public engine API (`src/engine/index.ts`), not from `textkeys.ts`.
    - Checkable behavior: `crossref.test.ts` shows `case01` with production locales is accepted, and one hand-built rejection per check names the offending path (for example `deductions.1.requiredClues`, `caseId`, `flashbackChoices`, `en:clue.CLUE_03.summary`).
    - Handoff evidence: commit `case-engine/5.3: cross-reference and locale checks`; `npx vitest --run src/cases/crossref.test.ts` → pass; `npx vitest --run src/app` → pass; green. Note: Task case-engine/5.3, Base/Head shas, Files = Owns, Try it: blank one VI entry locally and run `npx vitest --run src/cases` (expect a named rejection, then revert), Open: none expected.
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.10, 1.11, 1.12, 1.13, 1.14, 19.3, 19.7_

  - [x]* 5.4 Write example tests for the Case #01 fixture and production locales
    - ID: case-engine/5.4 · Depends on: 5.3 · Owns: `src/cases/case-01.test.ts`
    - Covers: R1.1, R1.2, R1.5, R1.9, R1.11, R1.15, R1.17, R1.18, R19.1–R19.4, R19.7
    - Checkable behavior: fixture matches §11 IDs, `requiredClues`, PIN and outcomes and carries no `title`/`summary`/`conclusion`; both news links present and shared; locale keys equal `requiredTextKeys(case01)` per Language; spot checks that `clue.CLUE_02.title` and `ded.DED_03.heading` equal the §6 and §7 wording in both Languages and the catalog titles equal §2.
    - Handoff evidence: commit `case-engine/5.4: fixture and locale examples`; `npx vitest --run src/cases/case-01.test.ts` → pass; green. Note: Task case-engine/5.4, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 1.1, 1.2, 1.5, 1.9, 1.11, 1.15, 1.17, 1.18, 19.1, 19.2, 19.3, 19.4, 19.7_

  - [x]* 5.5 Write property test for schema round trip and mutation rejection
    - ID: case-engine/5.5 · Depends on: 5.3 · Owns: `src/cases/__fixtures__/mutations.ts`, `src/cases/props/p17-schema.test.ts`
    - **Property 17: Schema round trip and mutation rejection**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.7, 1.8, 1.10, 1.11, 1.12, 1.13, 1.14, 19.3, 19.7**
    - Checkable behavior: `caseMutationArb` covers every mutation kind of the design; each is rejected with the offending field, key or Language named; JSON round trip re-validates equal; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/5.5: property P17`; `npx vitest --run src/cases/props/p17-schema.test.ts` → pass; green. Note: Task case-engine/5.5, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 1.3, 1.4, 1.5, 1.7, 1.8, 1.10, 1.11, 1.12, 1.13, 1.14, 19.3, 19.7_

- [x] 6. Checkpoint M2 — validated data and complete VI/EN text
  - ID: case-engine/6 · Depends on: 5.1–5.5 · Owns: no files (empty commit carrying the handoff note)
  - Checkable behavior: green; `composeApp()` validates `case01` against the full locale coverage check.
  - Handoff evidence: commit `case-engine/6: M2 validation and locales green`; note with Commands → actual results, Try it: `npx vitest --run src/cases src/app`, Open: R19.5/R19.6 human copy review not yet done.
  - Ensure all tests pass, ask the user if questions arise.

### M3 — ACT1 investigation: clues, phone PIN, TRAP_01, scares

- [x] 7. Implement the remaining investigation rules
  - [x] 7.1 Implement the OBJ_02–OBJ_04 Collecting_Interactions, SCARE_02 and SCARE_03
    - ID: case-engine/7.1
    - Covers: R5.1–R5.6, R5.8, R13.2, R13.3
    - Depends on: 6
    - Owns: `src/engine/handlers/investigation.ts`
    - Work: PICK_UP_LOAN_NOTE (CLUE_02, SCARE_02), READ_LEAFLET (Leaflet_Read only), EXAMINE_OBJ03 (CLUE_03), CHECK_DOMAIN (CLUE_04), MARK_TAB2_ANOMALY (records the mark; both marks collect CLUE_05; first six-finger mark emits SCARE_03). Each clue and mark once per Run; repeats are no-ops with no event; ACT1 only.
    - Checkable behavior: checked by 7.4, 7.7 and 7.11.
    - Handoff evidence: commit `case-engine/7.1: OBJ_02–OBJ_04 clues and scares`; green. Note: Task case-engine/7.1, Base/Head shas, Files = Owns, Try it: `npx vitest --run src/engine/handlers` after 7.11, Open: none expected.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.8, 13.2, 13.3_

  - [x] 7.2 Implement the phone PIN gate, thread 1 X-Ray and TRAP_01
    - ID: case-engine/7.2
    - Covers: R5.1 (CLUE_06, CLUE_07), R6.2, R6.4–R6.11, R7.1–R7.14, R13.4 (SCARE_04)
    - Depends on: 7.1
    - Owns: `src/engine/handlers/investigation.ts`
    - Work: OPEN_PHONE (clears Wrong_Passcode_Message, records `obj05OpenedWhileLocked`), SUBMIT_PIN (unlock on `phonePin`, wrong PIN sets the message, no attempt limit, no-op while unlocked), the phone-lock guard for exactly the five thread Actions, USE_XRAY_THREAD1 (CLUE_06), and the TRAP_01 sub-state machine of the design (UNOPENED, FLOODING, WARNING, CALM, ENDED) with PRESS_TRANSFER, CLOSE_WARNING, CLOSE_VERIFY, MARK_OFFICER_FINDING (CLUE_07 on the first finding after Close_Verify). SCARE_04 once, on the first entry to FLOODING.
    - Checkable behavior: checked by 7.5, 7.6, 7.8, 7.9, 7.10 and 7.11.
    - Handoff evidence: commit `case-engine/7.2: phone PIN and TRAP_01`; green. Note: Task case-engine/7.2, Base/Head shas, Files = Owns, Try it: `npx vitest --run src/engine/props/p26-trap.test.ts` after 7.9, Open: none expected.
    - _Requirements: 5.1, 6.2, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 7.10, 7.11, 7.12, 7.13, 7.14, 13.4_

  - [x] 7.3 Implement the ACT1 phone Selectors and phone reach helpers
    - ID: case-engine/7.3
    - Covers: R6.2, R6.5, R6.8, R6.9, R6.10, R7.3, R7.5, R7.6, R7.10, R19.8 (`phone.trapWarning`)
    - Depends on: 7.2
    - Owns: `src/engine/selectors.ts`, `src/engine/__fixtures__/reach.ts`
    - Work: `isPhoneLocked`, `getFindPasscodeMessage`, `getWrongPasscodeMessage`, `getThread1View`, `getThread2View` (with `warningKey`), each with its Unavailable_Result. Reach helpers: `reachPhoneUnlocked()`, `reachTrap(state: 'FLOODING' | 'WARNING' | 'CALM', mistaken: boolean)`, `reachAllClues()`.
    - Checkable behavior: typecheck passes; values checked by 7.10 and 7.11.
    - Handoff evidence: commit `case-engine/7.3: phone selectors`; green. Note: Task case-engine/7.3, Base/Head shas, Files = Owns, Try it: `npx tsc --noEmit`, Open: none expected.
    - _Requirements: 6.2, 6.5, 6.8, 6.9, 6.10, 7.3, 7.5, 7.6, 7.10, 19.8_

  - [x]* 7.4 Write property test for clue collection
    - ID: case-engine/7.4 · Depends on: 7.3 · Owns: `src/engine/props/p01-clue-collection.test.ts`
    - **Property 1: Collected set is duplicate-free and counted once**
    - **Validates: Requirements 4.2, 5.1, 5.2, 5.3, 5.7, 5.8, 7.7**
    - Checkable behavior: `numRuns` ≥ 100 over `reachAct1()` + `sequenceArb`; tagged; passes.
    - Handoff evidence: commit `case-engine/7.4: property P1`; `npx vitest --run src/engine/props/p01-clue-collection.test.ts` → pass; green. Note: Task case-engine/7.4, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 4.2, 5.1, 5.2, 5.3, 5.7, 5.8, 7.7_

  - [x]* 7.5 Write property test for CLUE_07 after a Mistaken_Transfer
    - ID: case-engine/7.5 · Depends on: 7.3 · Owns: `src/engine/props/p07-clue07-after-mistake.test.ts`
    - **Property 7: CLUE_07 is still collectable after a mistaken transfer**
    - **Validates: Requirements 7.4, 7.5, 7.6, 7.7**
    - Checkable behavior: start states from `reachTrap(any, true)` in ACT1 with no Restart_Confirmation, asserted before appending; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/7.5: property P7`; `npx vitest --run src/engine/props/p07-clue07-after-mistake.test.ts` → pass; green. Note: Task case-engine/7.5, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 7.4, 7.5, 7.6, 7.7_

  - [x]* 7.6 Write property test for the phone unlock
    - ID: case-engine/7.6 · Depends on: 7.3 · Owns: `src/engine/props/p08-phone-unlock.test.ts`
    - **Property 8: Phone unlocks exactly on the correct PIN**
    - **Validates: Requirements 6.4, 6.5, 6.7**
    - Checkable behavior: `numRuns` ≥ 100; counts only submissions evaluated outside the Restart_Confirmation; tagged.
    - Handoff evidence: commit `case-engine/7.6: property P8`; `npx vitest --run src/engine/props/p08-phone-unlock.test.ts` → pass; green. Note: Task case-engine/7.6, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 6.4, 6.5, 6.7_

  - [x]* 7.7 Write property test for SCARE_01–SCARE_03 and event identities
    - ID: case-engine/7.7 · Depends on: 7.3 · Owns: `src/engine/props/p16-scares-once.test.ts`
    - **Property 16: SCARE_01–03 once and event identities unique**
    - **Validates: Requirements 13.1, 13.2, 13.3, 13.5, 13.6**
    - Checkable behavior: compares actual `runId` and `seq`; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/7.7: property P16`; `npx vitest --run src/engine/props/p16-scares-once.test.ts` → pass; green. Note: Task case-engine/7.7, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 13.1, 13.2, 13.3, 13.5, 13.6_

  - [x]* 7.8 Write property test for repeated transfer presses
    - ID: case-engine/7.8 · Depends on: 7.3 · Owns: `src/engine/props/p20-transfer-idempotent.test.ts`
    - **Property 20: Press-transfer then close-warning is idempotent**
    - **Validates: Requirements 7.3, 7.5, 7.8, 7.13, 7.14**
    - Checkable behavior: `numRuns` ≥ 100 from active TRAP_01 states; tagged.
    - Handoff evidence: commit `case-engine/7.8: property P20`; `npx vitest --run src/engine/props/p20-transfer-idempotent.test.ts` → pass; green. Note: Task case-engine/7.8, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 7.3, 7.5, 7.8, 7.13, 7.14_

  - [x]* 7.9 Write property test for the TRAP_01 lifecycle
    - ID: case-engine/7.9 · Depends on: 7.3 · Owns: `src/engine/props/p26-trap.test.ts`
    - **Property 26: TRAP_01 lifecycle and SCARE_04 once**
    - **Validates: Requirements 7.1, 7.2, 7.6, 7.9, 7.10**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/7.9: property P26`; `npx vitest --run src/engine/props/p26-trap.test.ts` → pass; green. Note: Task case-engine/7.9, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 7.1, 7.2, 7.6, 7.9, 7.10_

  - [x]* 7.10 Write property test for the passcode messages
    - ID: case-engine/7.10 · Depends on: 7.3 · Owns: `src/engine/props/p34-passcode-messages.test.ts`
    - **Property 34: Find-passcode and wrong-passcode messages are independent**
    - **Validates: Requirements 6.2, 6.5, 6.8, 6.9, 6.10**
    - Checkable behavior: `numRuns` ≥ 100; counts only openings and submissions evaluated outside the Restart_Confirmation; tagged.
    - Handoff evidence: commit `case-engine/7.10: property P34`; `npx vitest --run src/engine/props/p34-passcode-messages.test.ts` → pass; green. Note: Task case-engine/7.10, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 6.2, 6.5, 6.8, 6.9, 6.10_

  - [x]* 7.11 Write example tests for the phone, the Leaflet and the modal no-op
    - ID: case-engine/7.11 · Depends on: 7.3 · Owns: `src/engine/handlers/investigation.test.ts`
    - Covers: R5.6, R6.1, R6.2, R15.11
    - Checkable behavior: lock-screen messages before and after OBJ_01; Leaflet_Read collects nothing; from the P7 start state with the Restart_Confirmation exposed, close-warning, Close_Verify, an Officer_Finding mark and OPEN_DEDUCTION_BOARD change nothing and emit nothing, and after CANCEL_RESTART the same Actions collect CLUE_07.
    - Handoff evidence: commit `case-engine/7.11: phone and modal examples`; `npx vitest --run src/engine/handlers/investigation.test.ts` → pass; green. Note: Task case-engine/7.11, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 5.6, 6.1, 6.2, 15.11_

- [x] 8. Checkpoint M3 — ACT1 investigation complete
  - ID: case-engine/8 · Depends on: 7.1–7.11 · Owns: no files (empty commit carrying the handoff note)
  - Checkable behavior: green; all seven clues are collectable through Actions in ACT1.
  - Handoff evidence: commit `case-engine/8: M3 investigation green`; note with Commands → actual results, Try it: `npx vitest --run src/engine/props`, Open: none expected.
  - Ensure all tests pass, ask the user if questions arise.

### M4 — Deduction board, Reconstruct/Rewind and hints

- [x] 9. Implement the Deduction_Board and the Rewind
  - [x] 9.1 Implement board open/close, SUBMIT_COMBINATION and PRESS_RECONSTRUCT
    - ID: case-engine/9.1
    - Covers: R3.7, R3.8, R3.13, R8.1–R8.7, R8.9–R8.11, R9.1, R9.2, R9.4, R9.5, R9.9, R13.4 (SCARE_05)
    - Depends on: 8
    - Owns: `src/engine/handlers/investigation.ts`, `src/engine/handlers/deduction.ts`, `src/engine/reducer.ts`
    - Work: OPEN_DEDUCTION_BOARD in ACT1 → ACT2; the ACT2 handler with CLOSE_DEDUCTION_BOARD → ACT1, SUBMIT_COMBINATION (raw-list check of every entry before dedup; then set evaluation; Wrong_Combination count), PRESS_RECONSTRUCT while available (records Rewind, SCARE_05, ACT3, `beat = 1`); route ACT2 in the reducer.
    - Checkable behavior: checked by 9.3–9.9.
    - Handoff evidence: commit `case-engine/9.1: deduction board and rewind`; green. Note: Task case-engine/9.1, Base/Head shas, Files = Owns, Try it: `npx vitest --run src/engine/props/p10-combination-set.test.ts` after 9.6, Open: none expected.
    - _Requirements: 3.7, 3.8, 3.13, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.9, 8.10, 8.11, 9.1, 9.2, 9.4, 9.5, 9.9, 13.4_

  - [x] 9.2 Implement the deduction and HUD Selectors and deduction reach helpers
    - ID: case-engine/9.2
    - Covers: R4.1–R4.8, R8.8, R8.12, R9.3, R9.6, R9.7, R9.8, R19.4
    - Depends on: 9.1
    - Owns: `src/engine/selectors.ts`, `src/engine/__fixtures__/reach.ts`
    - Work: `getSolvedConclusions`, `getSolvedCount`, `getSolvedConclusionCards`, `getConclusionChain`, `getReconstruct`, `getWrongCombinationCount`, `getHudHeader`, `getStage` (last matching row of the 8-row Stage table, including Flashback and Decision from `beat` and `finalChoice`), `getClockLabel`. Reach helpers: `reachSolved(set)`, `reachAllSolved()`, `reachAct3()`.
    - Checkable behavior: typecheck passes; values checked by 9.3, 9.8, 9.9 and 12.9.
    - Handoff evidence: commit `case-engine/9.2: deduction and HUD selectors`; green. Note: Task case-engine/9.2, Base/Head shas, Files = Owns, Try it: `npx tsc --noEmit`, Open: none expected.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 8.8, 8.12, 9.3, 9.6, 9.7, 9.8, 19.4_

  - [x]* 9.3 Write property test for Reconstruct availability and the chain
    - ID: case-engine/9.3 · Depends on: 9.2 · Owns: `src/engine/props/p02-reconstruct-chain.test.ts`
    - **Property 2: Reconstruct availability and the fixed chain**
    - **Validates: Requirements 8.6, 8.7, 9.1, 9.2, 9.3, 9.6, 9.9**
    - Checkable behavior: `solveOrderArb` over the six orders interleaved with `sequenceArb`; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/9.3: property P2`; `npx vitest --run src/engine/props/p02-reconstruct-chain.test.ts` → pass; green. Note: Task case-engine/9.3, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 8.6, 8.7, 9.1, 9.2, 9.3, 9.6, 9.9_

  - [x]* 9.4 Write property test for the Rewind happening once
    - ID: case-engine/9.4 · Depends on: 9.2 · Owns: `src/engine/props/p03-rewind-once.test.ts`
    - **Property 3: Rewind and SCARE_05 happen at most once**
    - **Validates: Requirements 9.4, 9.5, 13.4**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/9.4: property P3`; `npx vitest --run src/engine/props/p03-rewind-once.test.ts` → pass; green. Note: Task case-engine/9.4, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 9.4, 9.5, 13.4_

  - [x]* 9.5 Write property test for exact requiredClues sets
    - ID: case-engine/9.5 · Depends on: 9.2 · Owns: `src/engine/props/p09-exact-sets.test.ts`
    - **Property 9: Only exact requiredClues sets solve conclusions**
    - **Validates: Requirements 8.1, 8.3, 8.4, 8.5, 8.10**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/9.5: property P9`; `npx vitest --run src/engine/props/p09-exact-sets.test.ts` → pass; green. Note: Task case-engine/9.5, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 8.1, 8.3, 8.4, 8.5, 8.10_

  - [x]* 9.6 Write property test for set-based evaluation and raw-ID rejection
    - ID: case-engine/9.6 · Depends on: 9.2 · Owns: `src/engine/props/p10-combination-set.test.ts`
    - **Property 10: Combination evaluation is set-based and rejects unknown entries**
    - **Validates: Requirements 2.6, 8.2, 8.11**
    - Checkable behavior: includes the design example ([CLUE_03, CLUE_04, CLUE_99] is a no-op with the count still 0; [CLUE_04, CLUE_03, CLUE_04] solves DED_02); `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/9.6: property P10`; `npx vitest --run src/engine/props/p10-combination-set.test.ts` → pass; green. Note: Task case-engine/9.6, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 2.6, 8.2, 8.11_

  - [x]* 9.7 Write property test for opening and closing the board
    - ID: case-engine/9.7 · Depends on: 9.2 · Owns: `src/engine/props/p18-board-toggle.test.ts`
    - **Property 18: Opening and closing the board preserves investigation state**
    - **Validates: Requirements 3.7, 3.13, 8.9**
    - Checkable behavior: start in ACT1 with no Restart_Confirmation, asserted; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/9.7: property P18`; `npx vitest --run src/engine/props/p18-board-toggle.test.ts` → pass; green. Note: Task case-engine/9.7, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 3.7, 3.13, 8.9_

  - [x]* 9.8 Write property test for the chain after reopening the board
    - ID: case-engine/9.8 · Depends on: 9.2 · Owns: `src/engine/props/p19-chain-reopen.test.ts`
    - **Property 19: The chain and Reconstruct survive reopening the board**
    - **Validates: Requirements 9.7, 9.8, 9.9**
    - Checkable behavior: start in ACT2 with all solved and no Restart_Confirmation, asserted; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/9.8: property P19`; `npx vitest --run src/engine/props/p19-chain-reopen.test.ts` → pass; green. Note: Task case-engine/9.8, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 9.7, 9.8, 9.9_

  - [x]* 9.9 Write property test for solved Conclusions in DED order
    - ID: case-engine/9.9 · Depends on: 9.2 · Owns: `src/engine/props/p37-solved-cards.test.ts`
    - **Property 37: Solved Conclusions are exposed with their keys in DED order**
    - **Validates: Requirements 8.1, 8.8, 8.12**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/9.9: property P37`; `npx vitest --run src/engine/props/p37-solved-cards.test.ts` → pass; green. Note: Task case-engine/9.9, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 8.1, 8.8, 8.12_

- [x] 10. Implement the hint assistant
  - [x] 10.1 Implement computeHint, maybeClearHint, REQUEST_HINT and the hint Selectors
    - ID: case-engine/10.1
    - Covers: R12.1–R12.15, R19.8 (HintView keys)
    - Depends on: 9.2
    - Owns: `src/engine/hints.ts`, `src/engine/handlers/investigation.ts`, `src/engine/handlers/deduction.ts`, `src/engine/reducer.ts`, `src/engine/selectors.ts`
    - Work: `computeHintTier` and `computeHint` per the design pseudocode (passcode first, area by lowest OBJ, then Conclusion_Question, Pair_Highlight, Full_Highlight by Wrong_Combination count for the lowest unsolved DED, then Reconstruct_Pointer); REQUEST_HINT in the ACT1 and ACT2 handlers increments `hintRequestCount` and sets `currentHint`; the reducer's step 5 calls `maybeClearHint` (R12.10, R12.11, R12.15) and the Rewind clears it (R12.12); `getCurrentHint` builds `HintView` with its Text_Key; `getHintRequestCount`.
    - Checkable behavior: checked by 10.2–10.5.
    - Handoff evidence: commit `case-engine/10.1: hint assistant`; green. Note: Task case-engine/10.1, Base/Head shas, Files = Owns, Try it: `npx vitest --run src/engine/hints.test.ts` after 10.5, Open: none expected.
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 12.9, 12.10, 12.11, 12.12, 12.13, 12.14, 12.15, 19.8_

  - [x]* 10.2 Write property test for Current_Hint validity
    - ID: case-engine/10.2 · Depends on: 10.1 · Owns: `src/engine/props/p15-hint-valid.test.ts`
    - **Property 15: Current_Hint is always valid and matches its request tier**
    - **Validates: Requirements 12.1, 12.2, 12.4, 12.5, 12.6, 12.7, 12.10, 12.11, 12.12, 12.15, 20.1**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/10.2: property P15`; `npx vitest --run src/engine/props/p15-hint-valid.test.ts` → pass; green. Note: Task case-engine/10.2, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 12.1, 12.2, 12.4, 12.5, 12.6, 12.7, 12.10, 12.11, 12.12, 12.15, 20.1_

  - [x]* 10.3 Write property test for the non-decreasing Hint_Tier
    - ID: case-engine/10.3 · Depends on: 10.1 · Owns: `src/engine/props/p21-hint-tier.test.ts`
    - **Property 21: Hint tier and wrong-combination count never decrease**
    - **Validates: Requirements 12.2, 12.4, 12.6, 12.8**
    - Checkable behavior: `numRuns` ≥ 100 from `reachAllClues()`; tagged.
    - Handoff evidence: commit `case-engine/10.3: property P21`; `npx vitest --run src/engine/props/p21-hint-tier.test.ts` → pass; green. Note: Task case-engine/10.3, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 12.2, 12.4, 12.6, 12.8_

  - [x]* 10.4 Write property test for Current_Hint changes
    - ID: case-engine/10.4 · Depends on: 10.1 · Owns: `src/engine/props/p31-hint-changes.test.ts`
    - **Property 31: Current_Hint changes only on an H request or clearing**
    - **Validates: Requirements 12.10, 12.11, 12.12, 12.13, 12.15**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/10.4: property P31`; `npx vitest --run src/engine/props/p31-hint-changes.test.ts` → pass; green. Note: Task case-engine/10.4, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 12.10, 12.11, 12.12, 12.13, 12.15_

  - [x]* 10.5 Write example tests for the hint counter and hint keys
    - ID: case-engine/10.5 · Depends on: 10.1 · Owns: `src/engine/hints.test.ts`
    - Covers: R12.3, R12.5, R12.14, R12.15
    - Checkable behavior: H requests in ACT1 and ACT2 are counted and in other Phases are no-ops; the passcode Hint carries `hint.passcode` and is cleared without replacement when CLUE_01 is collected.
    - Handoff evidence: commit `case-engine/10.5: hint examples`; `npx vitest --run src/engine/hints.test.ts` → pass; green. Note: Task case-engine/10.5, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 12.3, 12.5, 12.14, 12.15_

- [x] 11. Checkpoint M4 — deduction, rewind and hints
  - ID: case-engine/11 · Depends on: 9.1–9.9, 10.1–10.5 · Owns: no files (empty commit carrying the handoff note)
  - Checkable behavior: green; a run reaches ACT3 Beat 1 through Actions only.
  - Handoff evidence: commit `case-engine/11: M4 deduction and hints green`; note with Commands → actual results, Try it: `npx vitest --run src/engine/props`, Open: none expected.
  - Ensure all tests pass, ask the user if questions arise.

### M5 — Flashback beats and the final choice

- [x] 12. Implement the flashback
  - [x] 12.1 Implement the flashback handler and the move to ACT4
    - ID: case-engine/12.1
    - Covers: R3.9, R10.1–R10.4, R10.6–R10.9, R11.1–R11.8, R11.11, R11.13, R16.4
    - Depends on: 11
    - Owns: `src/engine/handlers/flashback.ts`, `src/engine/reducer.ts`
    - Work: CONFIRM_TEST_DEPOSIT (Beat 1, once), ADVANCE_BEAT (2→3, 3→4, 1→2 after Confirm; otherwise no-op), REPORT_BEAT4_PRESENTED (only in Beat 4 before a Final_Choice), CHOOSE (records the mapped Final_Choice once, sets `beat = null`, stays in ACT3), PROCEED_FROM_CONSEQUENCE (→ ACT4). The reducer routes ACT3 and sets the `case01Finished` Preference when the Phase becomes ACT4.
    - Checkable behavior: checked by 12.3–12.8.
    - Handoff evidence: commit `case-engine/12.1: flashback and final choice`; green. Note: Task case-engine/12.1, Base/Head shas, Files = Owns, Try it: `npx vitest --run src/engine/handlers/flashback.test.ts` after 12.8, Open: none expected.
    - _Requirements: 3.9, 10.1, 10.2, 10.3, 10.4, 10.6, 10.7, 10.8, 10.9, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 11.11, 11.13, 16.4_

  - [x] 12.2 Implement the flashback Selectors and flashback reach helpers
    - ID: case-engine/12.2
    - Covers: R10.5, R10.10, R10.11, R10.12, R11.9, R11.10, R11.12, R11.14, R19.8, R20.4
    - Depends on: 12.1
    - Owns: `src/engine/selectors.ts`, `src/engine/__fixtures__/reach.ts`
    - Work: `getBeat`, `getBeatContentKeys` (explanation keys per the design), `getTestDepositResult`, `getPhoneActions` (non-null only while `beat === 4`, `enabled === beat4Presented`), `getConsequence` (chosen outcome only), `getFinalChoice`. Reach helpers: `reachBeat4(presented: boolean)`, `reachConsequence(choice)`, `reachAct4(options)` with options for Mistaken_Transfer, Leaflet_Read and the number of Officer_Findings.
    - Checkable behavior: typecheck passes; values checked by 12.5, 12.7 and 12.8.
    - Handoff evidence: commit `case-engine/12.2: flashback selectors`; green. Note: Task case-engine/12.2, Base/Head shas, Files = Owns, Try it: `npx tsc --noEmit`, Open: none expected.
    - _Requirements: 10.5, 10.10, 10.11, 10.12, 11.9, 11.10, 11.12, 11.14, 19.8, 20.4_

  - [x]* 12.3 Write property test for the first valid choice
    - ID: case-engine/12.3 · Depends on: 12.2 · Owns: `src/engine/props/p04-final-choice.test.ts`
    - **Property 4: Final_Choice is the first valid choice and never changes**
    - **Validates: Requirements 11.1, 11.2, 11.3, 11.6, 11.8**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/12.3: property P4`; `npx vitest --run src/engine/props/p04-final-choice.test.ts` → pass; green. Note: Task case-engine/12.3, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 11.1, 11.2, 11.3, 11.6, 11.8_

  - [x]* 12.4 Write property test for no choice, no ending
    - ID: case-engine/12.4 · Depends on: 12.2 · Owns: `src/engine/props/p05-no-choice.test.ts`
    - **Property 5: No choice means no ending**
    - **Validates: Requirements 10.6, 11.4, 11.8, 11.13**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/12.4: property P5`; `npx vitest --run src/engine/props/p05-no-choice.test.ts` → pass; green. Note: Task case-engine/12.4, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 10.6, 11.4, 11.8, 11.13_

  - [x]* 12.5 Write property test for the Phone_Actions gate
    - ID: case-engine/12.5 · Depends on: 12.2 · Owns: `src/engine/props/p24-phone-actions.test.ts`
    - **Property 24: Phone_Actions enable exactly on the Beat 4 gate**
    - **Validates: Requirements 11.3, 11.8, 11.9, 20.4**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/12.5: property P24`; `npx vitest --run src/engine/props/p24-phone-actions.test.ts` → pass; green. Note: Task case-engine/12.5, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 11.3, 11.8, 11.9, 20.4_

  - [x]* 12.6 Write property test for Beat 4 and the Consequence never both exposed
    - ID: case-engine/12.6 · Depends on: 12.2 · Owns: `src/engine/props/p30-beat4-consequence.test.ts`
    - **Property 30: Beat 4 and Consequence are never both exposed**
    - **Validates: Requirements 10.4, 10.5, 11.1, 11.2, 11.12**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/12.6: property P30`; `npx vitest --run src/engine/props/p30-beat4-consequence.test.ts` → pass; green. Note: Task case-engine/12.6, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 10.4, 10.5, 11.1, 11.2, 11.12_

  - [x]* 12.7 Write property test for Beat explanations and the chosen Consequence
    - ID: case-engine/12.7 · Depends on: 12.2 · Owns: `src/engine/props/p38-explanations.test.ts`
    - **Property 38: Beat explanations and the chosen Consequence only**
    - **Validates: Requirements 10.10, 10.11, 10.12, 11.12, 11.14**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/12.7: property P38`; `npx vitest --run src/engine/props/p38-explanations.test.ts` → pass; green. Note: Task case-engine/12.7, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 10.10, 10.11, 10.12, 11.12, 11.14_

  - [x]* 12.8 Write example tests for the Beats walkthrough and Beat 4 per outcome
    - ID: case-engine/12.8 · Depends on: 12.2 · Owns: `src/engine/handlers/flashback.test.ts`
    - Covers: R10.1–R10.3, R10.5, R10.8, R10.10–R10.12, R11.7, R11.10, R11.14
    - Checkable behavior: one linear run through Beats 1→4 asserting order, `beat.1.depositResult`, no auto-advance and each explanation key; one Beat 4 run per outcome asserting the Consequence title, text and money keys.
    - Handoff evidence: commit `case-engine/12.8: flashback examples`; `npx vitest --run src/engine/handlers/flashback.test.ts` → pass; green. Note: Task case-engine/12.8, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 10.1, 10.2, 10.3, 10.5, 10.8, 10.10, 10.11, 10.12, 11.7, 11.10, 11.14_

  - [x]* 12.9 Write example tests for the HUD per Phase and Stage
    - ID: case-engine/12.9 · Depends on: 12.2 · Owns: `src/engine/hud.test.ts`
    - Covers: R4.1, R4.3–R4.8
    - Checkable behavior: one assertion per Stage for objective, question and clock keys, including Arrival before the first OBJ_05 opening versus Phone locked after it, and the `clock.present`, Beat date and `clock.decision` labels.
    - Handoff evidence: commit `case-engine/12.9: HUD examples`; `npx vitest --run src/engine/hud.test.ts` → pass; green. Note: Task case-engine/12.9, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 4.1, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_

- [x] 13. Checkpoint M5 — flashback and final choice
  - ID: case-engine/13 · Depends on: 12.1–12.9 · Owns: no files (empty commit carrying the handoff note)
  - Checkable behavior: green; a run reaches ACT4 through Actions only, with each of CHOICE_A, CHOICE_B and CHOICE_C.
  - Handoff evidence: commit `case-engine/13: M5 flashback green`; note with Commands → actual results, Try it: `npx vitest --run src/engine/handlers/flashback.test.ts`, Open: none expected.
  - Ensure all tests pass, ask the user if questions arise.

### M6 — Scoring and debrief

- [x] 14. Implement Skill_Results and the debrief
  - [x] 14.1 Implement scoring.ts, getSkillResults and getDebrief
    - ID: case-engine/14.1
    - Covers: R14.1–R14.6, R14.8–R14.13, R17.1–R17.8, R19.3, R19.8
    - Depends on: 13
    - Owns: `src/engine/scoring.ts`, `src/engine/selectors.ts`
    - Work: derive `ScoredFacts` from Run_State; Skill_Levels per the design table ("Act correctly" by scoreDelta rank); `getSkillResults` returns five `SkillResultView`s with name, level and line keys; `getDebrief` returns the four-step timeline, the two news links with title and description keys and, in EN only, the language-note keys, the three Rule Card rules, the Alternative_Consequences right after the Skill_Results, the scammed line, the fiction note, the Mistaken_Transfer line when recorded and the share invitation when Share responsibly is Needs_Attention.
    - Checkable behavior: checked by 14.2–14.5.
    - Handoff evidence: commit `case-engine/14.1: skill results and debrief`; green. Note: Task case-engine/14.1, Base/Head shas, Files = Owns, Try it: `npx vitest --run src/engine/scoring.test.ts` after 14.5, Open: none expected.
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.8, 14.9, 14.10, 14.11, 14.12, 14.13, 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7, 17.8, 19.3, 19.8_

  - [x]* 14.2 Write property test for Skill_Results from Scored_Facts only
    - ID: case-engine/14.2 · Depends on: 14.1 · Owns: `src/engine/props/p12-scored-facts.test.ts`
    - **Property 12: Skill_Results depend only on Scored_Facts**
    - **Validates: Requirements 12.9, 14.2, 14.3, 14.4, 14.5, 14.6, 14.8, 14.10**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/14.2: property P12`; `npx vitest --run src/engine/props/p12-scored-facts.test.ts` → pass; green. Note: Task case-engine/14.2, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 12.9, 14.2, 14.3, 14.4, 14.5, 14.6, 14.8, 14.10_

  - [x]* 14.3 Write property test for a stable ACT4
    - ID: case-engine/14.3 · Depends on: 14.1 · Owns: `src/engine/props/p23-act4-stable.test.ts`
    - **Property 23: ACT4 is stable and shows the two non-chosen outcomes**
    - **Validates: Requirements 17.1, 17.2**
    - Checkable behavior: `numRuns` ≥ 100 from `reachAct4(...)`; tagged.
    - Handoff evidence: commit `case-engine/14.3: property P23`; `npx vitest --run src/engine/props/p23-act4-stable.test.ts` → pass; green. Note: Task case-engine/14.3, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 17.1, 17.2_

  - [x]* 14.4 Write property test for reachable skill levels at ACT4
    - ID: case-engine/14.4 · Depends on: 14.1 · Owns: `src/engine/props/p27-act4-levels.test.ts`
    - **Property 27: Find-the-source and Analyze are Pass or Good at ACT4**
    - **Validates: Requirements 14.2, 14.3**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/14.4: property P27`; `npx vitest --run src/engine/props/p27-act4-levels.test.ts` → pass; green. Note: Task case-engine/14.4, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 14.2, 14.3_

  - [x]* 14.5 Write example tests for one debrief per outcome
    - ID: case-engine/14.5 · Depends on: 14.1 · Owns: `src/engine/scoring.test.ts`
    - Covers: R14.1, R14.9, R14.11, R14.12, R14.13, R17.3–R17.8
    - Checkable behavior: one ACT4 run per outcome, with and without a Mistaken_Transfer, covering all 11 "what you did" line keys across the reachable pairs, the four timeline keys, the two links with EN language notes and none in VI, and the three Rule Card rules.
    - Handoff evidence: commit `case-engine/14.5: debrief examples`; `npx vitest --run src/engine/scoring.test.ts` → pass; green. Note: Task case-engine/14.5, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 14.1, 14.9, 14.11, 14.12, 14.13, 17.3, 17.4, 17.5, 17.6, 17.7, 17.8_

- [x] 15. Checkpoint M6 — debrief
  - ID: case-engine/15 · Depends on: 14.1–14.5 · Owns: no files (empty commit carrying the handoff note)
  - Checkable behavior: green; ACT4 exposes five Skill_Results and the full debrief for each outcome.
  - Handoff evidence: commit `case-engine/15: M6 debrief green`; note with Commands → actual results, Try it: `npx vitest --run src/engine/scoring.test.ts`, Open: none expected.
  - Ensure all tests pass, ask the user if questions arise.

### M7 — Restart from ACT4, Preferences, Case_Status and cross-cutting properties

- [x] 16. Complete Restart and prove the cross-cutting properties
  - [x] 16.1 Implement the ACT4 Restart_Actions
    - ID: case-engine/16.1
    - Covers: R3.11, R15.1, R15.2, R15.4, R15.5, R15.9, R15.12, R16.3
    - Depends on: 15
    - Owns: `src/engine/handlers/restart.ts`, `src/engine/__fixtures__/reach.ts`
    - Work: RESTART_PLAY_AGAIN (ACT4 → Fresh_Run at CASE_BRIEFING) and RESTART_TO_BOARD (ACT4 → Fresh_Run at CASE_SELECT), each with a new Run_Identity and Preferences kept, so Case #02 is COMING_SOON after a finished Run. Extend the `restartTo(target)` helper to all three Restart_Targets.
    - Checkable behavior: checked by 16.2–16.5 and by the extended P33 generator.
    - Handoff evidence: commit `case-engine/16.1: ACT4 restarts`; `npx vitest --run src/engine/props/p33-store-restart.test.ts` → pass; green. Note: Task case-engine/16.1, Base/Head shas, Files = Owns, Try it: run the P33 file, Open: none expected.
    - _Requirements: 3.11, 15.1, 15.2, 15.4, 15.5, 15.9, 15.12, 16.3_

  - [x]* 16.2 Write property test for a clean Restart
    - ID: case-engine/16.2 · Depends on: 16.1 · Owns: `src/engine/props/p06-restart-clean.test.ts`
    - **Property 6: Restart gives a clean run that keeps Preferences**
    - **Validates: Requirements 12.12, 14.8, 15.1, 15.2, 16.3**
    - Checkable behavior: the only property that compares up to Run_Identity, through a normaliser stripping `runId`; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/16.2: property P6`; `npx vitest --run src/engine/props/p06-restart-clean.test.ts` → pass; green. Note: Task case-engine/16.2, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 12.12, 14.8, 15.1, 15.2, 16.3_

  - [x]* 16.3 Write property test for events after a Restart
    - ID: case-engine/16.3 · Depends on: 16.1 · Owns: `src/engine/props/p22-restart-events.test.ts`
    - **Property 22: Events after a Restart carry only the new Run_Identity**
    - **Validates: Requirements 15.3, 15.10**
    - Checkable behavior: compares actual `runId`; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/16.3: property P22`; `npx vitest --run src/engine/props/p22-restart-events.test.ts` → pass; green. Note: Task case-engine/16.3, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 15.3, 15.10_

  - [x]* 16.4 Write property test for request-restart then cancel
    - ID: case-engine/16.4 · Depends on: 16.1 · Owns: `src/engine/props/p28-restart-cancel.test.ts`
    - **Property 28: Request-restart then cancel is a round trip**
    - **Validates: Requirements 15.7, 15.8**
    - Checkable behavior: `numRuns` ≥ 100 from ACT1, ACT2 and ACT3 states; tagged.
    - Handoff evidence: commit `case-engine/16.4: property P28`; `npx vitest --run src/engine/props/p28-restart-cancel.test.ts` → pass; green. Note: Task case-engine/16.4, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 15.7, 15.8_

  - [x]* 16.5 Write property test for Case_Status across the Session
    - ID: case-engine/16.5 · Depends on: 16.1 · Owns: `src/engine/props/p29-case-status.test.ts`
    - **Property 29: Case_Status across the Session**
    - **Validates: Requirements 3.3, 3.11, 3.14, 16.3, 16.4**
    - Checkable behavior: `numRuns` ≥ 100 across multiple Restarts; tagged.
    - Handoff evidence: commit `case-engine/16.5: property P29`; `npx vitest --run src/engine/props/p29-case-status.test.ts` → pass; green. Note: Task case-engine/16.5, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 3.3, 3.11, 3.14, 16.3, 16.4_

  - [x]* 16.6 Write property test for Preference changes
    - ID: case-engine/16.6 · Depends on: 16.1 · Owns: `src/engine/props/p25-preferences.test.ts`
    - **Property 25: Preference changes do not affect Run_State or events**
    - **Validates: Requirements 16.2, 16.6**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/16.6: property P25`; `npx vitest --run src/engine/props/p25-preferences.test.ts` → pass; green. Note: Task case-engine/16.6, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 16.2, 16.6_

  - [x]* 16.7 Write property test for determinism across engines
    - ID: case-engine/16.7 · Depends on: 16.1 · Owns: `src/engine/props/p11-determinism.test.ts`
    - **Property 11: Determinism across engines**
    - **Validates: Requirements 2.4, 2.5**
    - Checkable behavior: two engines from the same ValidationResult; compares actual `runId` and `seq`; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/16.7: property P11`; `npx vitest --run src/engine/props/p11-determinism.test.ts` → pass; green. Note: Task case-engine/16.7, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 2.4, 2.5_

  - [x]* 16.8 Write property test for allowed Phase transitions
    - ID: case-engine/16.8 · Depends on: 16.1 · Owns: `src/engine/props/p14-transitions.test.ts`
    - **Property 14: Only allowed Phase transitions occur**
    - **Validates: Requirements 3.10**
    - Checkable behavior: every Phase change is in `ALLOWED_TRANSITIONS`; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/16.8: property P14`; `npx vitest --run src/engine/props/p14-transitions.test.ts` → pass; green. Note: Task case-engine/16.8, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 3.10_

  - [x]* 16.9 Write property test for invalid Actions
    - ID: case-engine/16.9 · Depends on: 16.1 · Owns: `src/engine/props/p13-invalid-noop.test.ts`
    - **Property 13: Invalid actions are no-ops**
    - **Validates: Requirements 2.6, 3.5, 3.16, 5.4, 6.6, 6.11, 7.11, 7.12, 7.13, 7.14, 8.11, 10.4, 10.9, 11.3, 11.8, 11.11, 11.13, 12.14, 13.6, 15.9, 15.11**
    - Checkable behavior: a generator of Actions invalid for the current state or naming unknown IDs, drawn from reachable states of every Phase; `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/16.9: property P13`; `npx vitest --run src/engine/props/p13-invalid-noop.test.ts` → pass; green. Note: Task case-engine/16.9, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 2.6, 3.5, 3.16, 5.4, 6.6, 6.11, 7.11, 7.12, 7.13, 7.14, 8.11, 10.4, 10.9, 11.3, 11.8, 11.11, 11.13, 12.14, 13.6, 15.9, 15.11_

- [x] 17. Checkpoint M7 — Restart and cross-cutting properties
  - ID: case-engine/17 · Depends on: 16.1–16.9 · Owns: no files (empty commit carrying the handoff note)
  - Checkable behavior: green; every Phase and every Restart_Target is reachable through Actions.
  - Handoff evidence: commit `case-engine/17: M7 restart green`; note with Commands → actual results, Try it: `npx vitest --run src/engine/props`, Open: none expected.
  - Ensure all tests pass, ask the user if questions arise.

### M8 — Selector Unavailable_Results and Text_Key exposure

- [x] 18. Close the Selector contract
  - [x] 18.1 Complete the Requirement 20 Unavailable_Results in every Selector
    - ID: case-engine/18.1
    - Covers: R3.18, R20.1, R20.2, R20.3, R20.4
    - Depends on: 17
    - Owns: `src/engine/selectors.ts`
    - Work: check every Selector against the design Selectors table (Phases, narrower condition, Unavailable_Result form) and add any missing branch; export the Unavailable_Result forms as part of each return type. No Selector reads anything but the current `EngineState`.
    - Checkable behavior: checked by 18.2 and 18.3.
    - Handoff evidence: commit `case-engine/18.1: selector unavailable results`; green. Note: Task case-engine/18.1, Base/Head shas, Files = Owns, Try it: `npx vitest --run src/engine/selectors.test.ts` after 18.3, Open: none expected.
    - _Requirements: 3.18, 20.1, 20.2, 20.3, 20.4_

  - [x]* 18.2 Write property test for Unavailable_Results outside their Phases
    - ID: case-engine/18.2 · Depends on: 18.1 · Owns: `src/engine/props/p35-unavailable.test.ts`
    - **Property 35: Selectors return Unavailable_Result outside their Phases**
    - **Validates: Requirements 3.18, 20.1, 20.2, 20.4**
    - Checkable behavior: `numRuns` ≥ 100; tagged.
    - Handoff evidence: commit `case-engine/18.2: property P35`; `npx vitest --run src/engine/props/p35-unavailable.test.ts` → pass; green. Note: Task case-engine/18.2, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 3.18, 20.1, 20.2, 20.4_

  - [x]* 18.3 Write one example per Selector for its Unavailable_Result
    - ID: case-engine/18.3 · Depends on: 18.1 · Owns: `src/engine/selectors.test.ts`
    - Covers: R20.3
    - Checkable behavior: each Selector's fixed out-of-phase form, plus `getCaseStatus('case_99')` returning `'UNAVAILABLE'`.
    - Handoff evidence: commit `case-engine/18.3: selector unavailable examples`; `npx vitest --run src/engine/selectors.test.ts` → pass; green. Note: Task case-engine/18.3, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 20.3_

  - [x]* 18.4 Write the Text_Key exposure walk
    - ID: case-engine/18.4 · Depends on: 18.1 · Owns: `src/engine/key-exposure.test.ts`
    - Covers: R19.1, R19.8
    - Checkable behavior: a fixed set of reachable states covering every Stage, Hint kind, Beat, outcome, Skill_Result pair and both Languages; the union of keys returned by Selectors equals `requiredTextKeys(case01)`.
    - Handoff evidence: commit `case-engine/18.4: key exposure walk`; `npx vitest --run src/engine/key-exposure.test.ts` → pass; green. Note: Task case-engine/18.4, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 19.1, 19.8_

- [x] 19. Checkpoint M8 — Selector contract closed
  - ID: case-engine/19 · Depends on: 18.1–18.4 · Owns: no files (empty commit carrying the handoff note)
  - Checkable behavior: green.
  - Handoff evidence: commit `case-engine/19: M8 selectors green`; note with Commands → actual results, Try it: `npx vitest --run src/engine`, Open: none expected.
  - Ensure all tests pass, ask the user if questions arise.

### Remaining checks before closing the spec

- [x] 20. Prove that nothing is left unchecked
  - [x] 20.1 Add the spec coverage test
    - ID: case-engine/20.1
    - Covers: traceability for P1–P38 and the requirements "Checked by examples or static checks" list
    - Depends on: 19, and every optional test sub-task above (3.3, 3.14, 3.15, 5.4, 5.5, 7.4–7.11, 9.3–9.9, 10.2–10.5, 12.3–12.9, 14.2–14.5, 16.2–16.9, 18.2–18.4)
    - Owns: `src/engine/spec-coverage.test.ts`
    - Work: read test files with `node:fs` and assert that each tag `// Feature: case-engine, Property N:` for N = 1–38 appears exactly once, and that every example file named in this plan exists: `state.test.ts`, `boundary.test.ts`, `core-types.test.ts`, `store.test.ts`, `handlers/menu.test.ts`, `handlers/obj01.test.ts`, `handlers/investigation.test.ts`, `handlers/flashback.test.ts`, `hints.test.ts`, `hud.test.ts`, `scoring.test.ts`, `selectors.test.ts`, `key-exposure.test.ts`, `textkeys.test.ts`, `src/cases/validate.test.ts`, `src/cases/crossref.test.ts`, `src/cases/case-01.test.ts`, `src/app/compose.test.ts`, `src/app/notebook-store.integration.test.ts`.
    - Checkable behavior: the test fails while any property or example test is missing and passes when all exist.
    - Handoff evidence: commit `case-engine/20.1: spec coverage test`; `npx vitest --run src/engine/spec-coverage.test.ts` → pass; green. Note: Task case-engine/20.1, Base/Head shas, Files = Owns, Try it: rename one property file locally and rerun (expect a failure naming it, then revert), Open: none expected.
    - _Requirements: all P1–P38 (traceability)_

  - [x] 20.2 Bring the Commands table and the hook up to date
    - ID: case-engine/20.2
    - Covers: structure.md Commands table; hook from 1.4
    - Depends on: 19
    - Owns: `.kiro/steering/structure.md` (Commands table only), `.kiro/hooks/case-engine-checks.json`
    - Work: run the recorded commands on the head; if any script changed since 1.3, update the table to the commands that now run green and make the hook command match it exactly. If nothing changed, record that in the handoff note and commit nothing.
    - Checkable behavior: the hook command string equals the Commands table joined by `&&`, and each command exits 0.
    - Handoff evidence: commit `case-engine/20.2: commands table current` (or no commit if unchanged); Commands: the recorded commands → exit 0. Note: Task case-engine/20.2, Base/Head shas, Files = Owns or none, Try it: run the table's commands, Open: none expected.
    - _Requirements: none directly (process)_

- [x] 21. Final checkpoint — full green run before closing the spec
  - ID: case-engine/21 · Depends on: 20.1, 20.2 · Owns: no files (empty commit carrying the handoff note)
  - Checkable behavior: `npm ci`, then `npm run typecheck`, `npm run test`, `npm run lint` all exit 0 on a clean checkout, with 20.1 passing.
  - Handoff evidence: commit `case-engine/21: case-engine complete`; note with Commands → actual results and an Open field listing the items that are not code: R18.10 is a consumer obligation that the investigation-room and rewind-and-debrief specs must test; R19.5 and R19.6 need a human copy review of VI and EN text; PDC-4 owner approval status for the Case #02 title.
  - Ensure all tests pass, ask the user if questions arise.

### Appendix — Evidence_Marks_Selector (CE-M8 consumer contract)

Requirement 21 adds the read-only Selector `getEvidenceMarks`, which closes investigation-room dependency CE-M8 (design decision 26). It adds no Action, Run_State field, Engine_Event, Text_Key or property number. Tasks 22.2 and 22.3 own different files and can run in parallel after 22.1.

- [ ] 22. Add the Evidence_Marks_Selector
  - [ ] 22.1 Implement getEvidenceMarks and EvidenceMarksView
    - ID: case-engine/22.1
    - Covers: R21.1–R21.3, R21.6–R21.8; design "Selectors" (the `getEvidenceMarks` row and the paragraph below the table)
    - Depends on: 21
    - Owns: `src/engine/selectors.ts` (and `src/engine/index.ts` only if the export is not already covered by `export * from './selectors'`)
    - Work: declare and export `EvidenceMarksView` (`{ tab2Anomalies, officerFindings, leafletRead }`) next to `getEvidenceMarks(state)` in `selectors.ts`, as `Thread2View` is. While the Phase is ACT1, build `tab2Anomalies` by filtering the fixed order list `['SIX_FINGER', 'CERT_TEXT']` against `run.tab2.sixFinger` and `run.tab2.certText`, build `officerFindings` by filtering `OFFICER_FINDINGS` (INSIGNIA, NAMEPLATE, ACCOUNT, `ids.ts`) against `run.officerFindings`, and set `leafletRead` from `run.leafletRead`; never follow insertion or marking order. Outside ACT1 return `null`. Read no other Run_State field, Preference or Case_Data; dispatch nothing and emit nothing. Each call returns a new object with new arrays, per the allocation contract in the `selectors.ts` header. `index.ts` already has `export * from './selectors'`, so no edit there is expected.
    - Checkable behavior: `getEvidenceMarks` and the type `EvidenceMarksView` import from `src/engine/index.ts` and typecheck passes; values are checked by 22.2 and 22.3.
    - Handoff evidence: commit `case-engine/22.1: evidence marks selector`. Commands: green. Note fields: Task case-engine/22.1, Base/Head shas, Files = Owns (say whether `index.ts` changed), Try it: `npx tsc --noEmit`, Open: none expected.
    - _Requirements: 21.1, 21.2, 21.3, 21.6, 21.7, 21.8_

  - [ ] 22.2 Extend property test P35 to getEvidenceMarks
    - ID: case-engine/22.2
    - Covers: R21.6 (P35 includes the Evidence_Marks_Selector)
    - Depends on: 22.1
    - Owns: `src/engine/props/p35-unavailable.test.ts`
    - **Property 35: Selectors return Unavailable_Result outside their Phases**
    - **Validates: Requirements 3.18, 20.1, 20.2, 20.4, 21.6**
    - Work: add `getEvidenceMarks` to the Selectors that P35 checks: in every generated state whose Phase is other than ACT1 it returns the literal `null`. Keep `numRuns` ≥ 100. Keep the existing tag line `// Feature: case-engine, Property 35: Selectors return Unavailable_Result outside their Phases` exactly once in the file; `spec-coverage.test.ts` counts it. Required (no `*`): checkpoint 23 depends on it.
    - Checkable behavior: the extended P35 passes with `numRuns` ≥ 100, and the tag line appears exactly once.
    - Handoff evidence: commit `case-engine/22.2: P35 covers getEvidenceMarks`; `npx vitest --run src/engine/props/p35-unavailable.test.ts` → pass; green. Note fields: Task case-engine/22.2, Base/Head shas, Files = Owns, Try it: make `getEvidenceMarks` return the view in every Phase locally and rerun (expect a failure, then revert), Open: none expected.
    - _Requirements: 3.18, 20.1, 20.2, 20.4, 21.6_

  - [ ] 22.3 Write the evidence-marks examples
    - ID: case-engine/22.3
    - Covers: R21.1–R21.5, R21.7, R21.8; design "Example, edge and static tests" → "Evidence marks"
    - Depends on: 22.1
    - Owns: `src/engine/selectors.test.ts`
    - Work: add examples that import `getEvidenceMarks` from `src/engine/index.ts`, with expected values written as literals and states reached through Actions: in ACT1, marking CERT_TEXT then SIX_FINGER, and ACCOUNT, NAMEPLATE, INSIGNIA, returns `tab2Anomalies` `['SIX_FINGER', 'CERT_TEXT']` and `officerFindings` `['INSIGNIA', 'NAMEPLATE', 'ACCOUNT']`; closing and reopening the laptop, phone and wastebasket screens (the Actions those screens send, such as `OPEN_PHONE` and `OPEN_THREAD`, plus repeated marks and Leaflet reads) leaves the result equal by value; after marks, a Restart and the way back to ACT1, the result is `{ tab2Anomalies: [], officerFindings: [], leafletRead: false }`; one example per Phase other than ACT1 returns the same `null`; the call leaves the state equal to a copy taken before it, and an Event_Listener on an Engine_Store receives nothing. Keep the existing 18.3 examples unchanged. Required (no `*`): checkpoint 23 depends on it.
    - Checkable behavior: `selectors.test.ts` passes, including the existing 18.3 examples.
    - Handoff evidence: commit `case-engine/22.3: evidence marks examples`; `npx vitest --run src/engine/selectors.test.ts` → pass; green. Note fields: Task case-engine/22.3, Base/Head shas, Files = Owns, Try it: run the file, Open: none expected.
    - _Requirements: 21.1, 21.2, 21.3, 21.4, 21.5, 21.7, 21.8_

- [ ] 23. Checkpoint — Evidence_Marks_Selector ready for investigation-room M2
  - ID: case-engine/23 · Depends on: 22.1–22.3 · Owns: no files (empty commit carrying the handoff note)
  - Checkable behavior: `npm run typecheck`, `npm run test` and `npm run lint` all exit 0 on the head. `npm run test` includes `src/engine/spec-coverage.test.ts`, which the task runs unchanged and never edits. If that test fails because the enumeration it checks changed, the checkpoint stops, records `Failing:` and `Next:` in the handoff note and reports to the case-engine owner instead of editing the file. The design expects no change, because Requirement 21 adds no property number and no example file.
  - Handoff evidence: commit `case-engine/23: evidence marks selector ready` (`git commit --allow-empty`); the note says this head unblocks the investigation-room M2 tasks that read `getEvidenceMarks` and that investigation-room M1 never depended on it, with Commands → actual results, Try it: `npx vitest --run src/engine/selectors.test.ts src/engine/props/p35-unavailable.test.ts`, Open: none expected.
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional for reaching milestones M2–M8, but task 20.1 requires them before the spec closes. M1 has no optional task: checkpoint 4 depends on 3.1–3.15.
- Checkpoint 4 is the earliest milestone commit. World and UI specs may branch from its head sha; they should not rely on locale wording before checkpoint 6 or on ACT1 phone rules before checkpoint 8.
- Shared files (`package.json`, `src/engine/state.ts`, `src/engine/actions.ts`, `src/cases/case-01.ts`, `src/cases/schema.ts`) are owned by the case-engine tasks named above. Another spec that needs a change sends a blocking example to the case-engine spec owner.
- `src/engine/selectors.ts`, `src/engine/reducer.ts`, `src/engine/handlers/investigation.ts` and `src/engine/__fixtures__/reach.ts` are edited by several tasks; the dependency graph keeps those tasks in different waves.
- Items that are not code and stay outside this plan: R18.10 (World/UI consumer obligation), R19.5 and R19.6 (human copy review), PDC-4 approval. Task 21 lists them in its handoff note.
- R6.3, R14.7 and the Composure_Penalty and Score glossary entries are withdrawn in requirements.md and have no task.
- case-engine/22–23 is an appendix approved 2026-12-03. It blocks only investigation-room M2 and can run in parallel with investigation-room M1 work, because it owns only `src/engine` files.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3"] },
    { "id": 3, "tasks": ["1.4"] },
    { "id": 4, "tasks": ["2"] },
    { "id": 5, "tasks": ["3.1"] },
    { "id": 6, "tasks": ["3.2"] },
    { "id": 7, "tasks": ["3.3", "3.4", "3.5", "3.7"] },
    { "id": 8, "tasks": ["3.6", "3.10"] },
    { "id": 9, "tasks": ["3.8", "3.9", "3.11", "3.12", "3.14", "3.15"] },
    { "id": 10, "tasks": ["3.13"] },
    { "id": 11, "tasks": ["4"] },
    { "id": 12, "tasks": ["5.1"] },
    { "id": 13, "tasks": ["5.2"] },
    { "id": 14, "tasks": ["5.3"] },
    { "id": 15, "tasks": ["5.4", "5.5"] },
    { "id": 16, "tasks": ["6"] },
    { "id": 17, "tasks": ["7.1"] },
    { "id": 18, "tasks": ["7.2"] },
    { "id": 19, "tasks": ["7.3"] },
    { "id": 20, "tasks": ["7.4", "7.5", "7.6", "7.7", "7.8", "7.9", "7.10", "7.11"] },
    { "id": 21, "tasks": ["8"] },
    { "id": 22, "tasks": ["9.1"] },
    { "id": 23, "tasks": ["9.2"] },
    { "id": 24, "tasks": ["9.3", "9.4", "9.5", "9.6", "9.7", "9.8", "9.9", "10.1"] },
    { "id": 25, "tasks": ["10.2", "10.3", "10.4", "10.5"] },
    { "id": 26, "tasks": ["11"] },
    { "id": 27, "tasks": ["12.1"] },
    { "id": 28, "tasks": ["12.2"] },
    { "id": 29, "tasks": ["12.3", "12.4", "12.5", "12.6", "12.7", "12.8", "12.9"] },
    { "id": 30, "tasks": ["13"] },
    { "id": 31, "tasks": ["14.1"] },
    { "id": 32, "tasks": ["14.2", "14.3", "14.4", "14.5"] },
    { "id": 33, "tasks": ["15"] },
    { "id": 34, "tasks": ["16.1"] },
    { "id": 35, "tasks": ["16.2", "16.3", "16.4", "16.5", "16.6", "16.7", "16.8", "16.9"] },
    { "id": 36, "tasks": ["17"] },
    { "id": 37, "tasks": ["18.1"] },
    { "id": 38, "tasks": ["18.2", "18.3", "18.4"] },
    { "id": 39, "tasks": ["19"] },
    { "id": 40, "tasks": ["20.1", "20.2"] },
    { "id": 41, "tasks": ["21"] },
    { "id": 42, "tasks": ["22.1"] },
    { "id": 43, "tasks": ["22.2", "22.3"] },
    { "id": 44, "tasks": ["23"] }
  ]
}
```
