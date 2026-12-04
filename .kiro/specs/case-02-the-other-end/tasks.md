# Implementation Plan: `case-02-the-other-end`

## Overview

This plan builds the pure deterministic state engine (`src/engine/case02/`), structural case schema and dataset (`src/cases/case02Schema.ts`, `src/cases/validateCase02.ts`, `src/cases/case-02.ts`), bilingual forensic locale dictionaries (`src/locales/case02.en.ts`, `src/locales/case02.vi.ts`, `src/locales/ui.ts`), dual-store composition bridge (`src/app/case02Bridge.ts`, `src/app/compose.ts`), and all 22 `@fast-check/vitest` property suites (`Property 1`–`Property 22`) for **"Case #02: The Other End"** (*Hồ sơ #02 — Đầu dây bên kia*), following the approved `requirements.md` and `design.md`.

Work is organized into five milestones (`C2E-M1` through `C2E-M5`):

- **`C2E-M1` — Pure `src/engine/case02/` Core, Modular Handlers, Cyber-Scares, 4-Tier Hints, 4-Pillar Review, Selectors & Store** (Checkpoint `1.7`): Ships the complete pure TypeScript `src/engine/case02/` module (`EN` default, `active` slice with zero `.run` properties, 5-tool granular `Inspection_Marks`, `C2_SCARE_01`–`C2_SCARE_06`, 3-verdict Corkboard + `H2` chronology + `H3` single-source callout, 4-tier progressive hints, 4-beat `ACT3` with `decisionPresented` choice gate, 4-Pillar Epistemic Review, and snapshot-safe `Case02Store`).
- **`C2E-M2` — Structural `Case02Data`, Zod 4 Schema, Cross-Reference Validator & 202-Key Bilingual Locales** (Checkpoint `2.4`): Ships `case02Schema.ts`, `validateCase02.ts`, `case-02.ts` (`20:45` present aftermath, `19:14` `26m 18s` outgoing call, `19:22:08` Privacy Curtain session, `19:31` `$24,000` + `19:39` `$24,500` = `$48,500 USD` wires, verified FTC HTTPS URL), and all `202` NFC-normalized `EN`/`VI` keys in `case02.{en,vi}.ts` + `ui.ts`.
- **`C2E-M3` — Dual-Store `Case02BridgeStore` & `composeApp` Preference Sync** (Checkpoint `3.3`): Wires dual-case startup validation, `createCase02BridgeStore`, `case02.channel`, and loop-free bidirectional `language` / `reduceEffects` sync.
- **`C2E-M4` — Shared Generators, One-File-Per-Property Suites (`P1`–`P22`), Key-Exposure Walk & `spec-coverage.test.ts`** (Tasks `4.0`–`4.23`): Proves every requirement and all 22 fast-check properties (`numRuns >= 100`) across 22 parallelizable property files under `src/engine/case02/props/`.
- **`C2E-M5` — Milestone Checkpoint (`case-02-the-other-end/5`)**: Earliest verified engine head for companion specs `.kiro/specs/case-02-investigation-study/`, `.kiro/specs/case-02-rewind-and-notebook/`, and `.kiro/specs/case-02-environment-art/`.

---

### Conventions for Every Task

- **Base:** `701ab88` (or latest docs commit on `task/case-02-the-other-end` containing all 4 approved Case #02 specs and both story scripts).
- **Branch and worktree** (`AGENTS.md`): `task/case-02-the-other-end` in `D:/ntancode/Code/kiroween-case-02` (or per-task sub-worktree `git worktree add -b task/case-02-the-other-end-<id> ../kiroween-case-02-the-other-end-<id> <BASE>`, one writer per branch). **Never** read, write, or modify `D:/ntancode/Code/kiroween` (`main`) directly.
- **Protected files (DO NOT MODIFY):**
  - `docs/story/CASE_02_THE_OTHER_END.md`
  - `.kiro/specs/{case-engine,investigation-room,rewind-and-debrief,case-01-environment-art}/**`
  - Case #01 production & test files: `src/engine/*.ts`, `src/engine/handlers/**`, `src/engine/props/**`, `src/cases/{case-01,schema,crossref,validate}.ts`, `src/locales/{vi,en,ui.vi,ui.en}.ts`, `src/world/room/**`, `src/world/art/**`, `src/ui/overlays/**`
- **Cross-spec ownership & `701ab88` v1 UI transition seam:**
  - This spec never edits `src/world/case02/**`, `src/presentation/case02/**`, or `src/ui/case02/**` (owned by `case-02-investigation-study`, `case-02-rewind-and-notebook`, and `case-02-environment-art`).
  - Keep pre-existing symbol exports in `src/engine/case02/{actions,textkeys,selectors,index}.ts` (`CASE02_*_KEYS`, `compareSecurityAndGuide`, flat `primaryLabelKey`/`primaryReactionKey`/`primaryExplanationKey` on `Case02DebriefView`) intact so `src/ui/case02/*.tsx` at `701ab88` continues passing `npm.cmd run typecheck`, `npm.cmd run lint`, and `npm.cmd run build` at every `C2E` task before `C2I`/`C2N` rewrite those UI files.
  - Because `701ab88`'s disposable v1 UI tests (`src/ui/case02/{Case02Room,Case02BoardDebrief}.test.tsx` and `src/app/case02.integration.test.tsx`, owned by `C2I`/`C2N`) hardcode v1 `20:15` / single-action `E1` / un-gated `ACT3` assumptions, `C2E` exit checks run `npx vitest --run src/engine src/cases src/locales src/interaction src/presentation src/ui/selectors-only.test.ts src/app/boundaries.test.ts src/app/compose.test.ts src/app/case02Bridge.test.ts` (100% of Case #01 tests + 100% of `C2E` tests); full unfiltered `npm.cmd run test` turns green once `C2I` and `C2N` replace those 3 v1 UI test files.
- **Static AST & Zero-OS-Mouse-Lock rules:**
  - Never name any property `run` on `Case02State`, `Case02ActiveState`, actions, events, or selector views (`src/ui/selectors-only.test.ts`).
  - All checks in this spec run strictly in Node (`tsc`, `eslint`, `vitest`, `vite build`). Never run Playwright `--headed` (`headless: false`).
- **Property tests:** One file per property under `src/engine/case02/props/` (`p01-*.test.ts` through `p22-*.test.ts`), using `test.prop` from `@fast-check/vitest` with `{ numRuns: 100 }` or higher, tagged with `// Feature: case-02-the-other-end, Property N: <title>`.
- **Handoff note** (`AGENTS.md`), carried by the final commit of each task:

  ```text
  Task: case-02-the-other-end/<id>   Base: <sha>   Head: <sha>
  Files: <changed files, all inside Owns>
  Commands: <command> → <actual result>
  Try it: <steps>
  Open: <one remaining risk or question>
  ```

---

## Tasks

### C2E-M1 — Pure `src/engine/case02/` Core, Modular Handlers, Cyber-Scares, Hints, 4-Pillar Review, Selectors & Store

- [x] 1. Build the pure deterministic `src/engine/case02/` module
  - [x] 1.1 Define canonical Case #02 IDs, phase transition table, structural types, actions, events, and core-types test
    - ID: `case-02-the-other-end/1.1`
    - Covers: `R1.1`, `R1.10`, `R2.6`, `R2.7`, `R2.8`, `R2.9`, `R4.8`, `R7.1`–`R7.7`
    - Depends on: none
    - Owns: `src/engine/case02/ids.ts`, `src/engine/case02/phase.ts`, `src/engine/case02/types.ts`, `src/engine/case02/actions.ts`, `src/engine/case02/events.ts`, `src/engine/case02/core-types.test.ts`
    - Work:
      - `ids.ts`: Define `CASE02_ID` (`'case_02'`), `CASE02_LANGUAGES` (`['VI', 'EN']`), `CASE02_LIFECYCLE_PHASES`, `CASE02_OBJ_IDS` (`OBJ_01`–`OBJ_05`), `Case02HintObjId` (`Exclude<Case02ObjId, 'OBJ_03'>`), `CASE02_EVIDENCE_IDS` (`E1`–`E6`), `CASE02_E1_DOM_ANOMALIES` (`['NEWS_ARTICLE_ORIGIN', 'MODAL_ONMOUSELEAVE_TRAP']`), `CASE02_HYPOTHESIS_IDS` (`H1`–`H3`), `CASE02_VERDICTS` (`REFUTED`, `SUPPORTED`, `INSUFFICIENT`), `CASE02_POV_CHOICES` (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`), `CASE02_ACT3_STEPS` (`BEAT_1`, `BEAT_2`, `DECISION`, `OUTCOME`), `CASE02_SCARE_IDS` (`C2_SCARE_01`–`C2_SCARE_06`), `CASE02_PILLAR_IDS` (`originVerification`, `sequenceReconstruction`, `sourceIndependence`, `epistemicRestraint`), and `CASE02_PILLAR_GRADES` (`NEEDS_ATTENTION`, `VERIFIED`, `EXEMPLARY`).
      - `phase.ts`: Define `Case02LifecyclePhase`, `Case02EnginePhase`, and the exact 12-pair `CASE02_ALLOWED_TRANSITIONS` table.
      - `types.ts`: Define `Case02WireTransferSpec`, `Case02EvidenceSpec`, `Case02HypothesisSpec`, `Case02PovChoiceSpec`, `Case02Data`, `Case02ValidationIssue`, and `Case02ValidationResult`.
      - `actions.ts`: Define `Case02Action` union + all 27 typed action constructors (`selectCase02`, `acceptCase02`, `exitCase02ToBoard`, `openCase02Board`, `closeCase02Board`, `inspectSavedAlertTab`, `flagE1DomAnomaly`, `checkOsSecurityLog`, `checkOfficialSupportGuide`, `compareSecurityAndGuide`, `checkNotebookEntry`, `checkOutgoingCall`, `inspectSessionLog`, `inspectInvoices`, `tracePublicArticles`, `checkSameNameBusiness`, `submitHypothesis`, `dismissH3Callout`, `pressCase02Reconstruct`, `advanceCase02Act3`, `reportCase02DecisionPresented`, `chooseCase02Pov`, `proceedToCase02Debrief`, `previewCase02DebriefChoice`, `requestCase02Hint`, `restartCase02PlayAgain`, `requestCase02Restart`, `confirmCase02Restart`, `cancelCase02Restart`, `setCase02Language`, `setCase02ReduceEffects`).
      - `events.ts` & `core-types.test.ts`: Define `Case02EventId` (`{ runId, seq }`) and `Case02Event` (`EVIDENCE_COLLECTED`, `C2_SCARE`, `CASE02_RECONSTRUCTED`), and assert canonical ID order, allowed transitions, and zero `.run` property names.
    - Exit check: `npx vitest --run src/engine/case02/core-types.test.ts` → pass; `npx eslint src/engine/case02/{ids,phase,types,actions,events}.ts` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/1.1: define Case #02 IDs, phases, structural types, actions and events`.
    - _Requirements: R1.1, R1.10, R2.6, R2.7, R2.8, R2.9, R4.8, R7.1, R7.2, R7.3, R7.4, R7.5, R7.6, R7.7_

  - [x] 1.2 Implement `state.ts` (`EN` default, `freshCase02Active`, `createCase02Engine`) and `state.test.ts`
    - ID: `case-02-the-other-end/1.2`
    - Covers: `R1.10`, `R2.1`, `R2.8`, `R2.9`, `R3.1`, `R13.6`
    - Depends on: `1.1`
    - Owns: `src/engine/case02/state.ts`, `src/engine/case02/state.test.ts`
    - Work: Implement `Case02Preferences` (`language: 'EN'`, `reduceEffects: false`, `case02Finished: false`), `Case02BoardFeedback`, `Case02Hint`, `Case02ActiveState` (all 10 granular `Inspection_Marks`, `collectedEvidence`, `solvedHypotheses`, `h1WrongAttempts`, `h2ChronologyReversed`, `h2WrongAttempts`, `h3SingleSourceTriggered`, `h3WrongAttempts`, `wrongAttempts`, `lastFeedback`, `rewindHappened`, `playedScares`, `hintCount`, `currentHint`, `act3Step`, `decisionPresented`, `primaryPovChoice`, `attentionActive`, `debriefPreviewChoice`, `restartConfirmationVisible`), `Case02State` (`active` slice, deep-frozen `caseData`), `freshCase02Active(phase, runId)`, and `createCase02Engine(validation)`. Test both accepted (`ok: true`, `language: 'EN'`, `runId: 1000`, `nextRunId: 1001`) and rejected (`ok: false`, issues preserved) `Case02ValidationResult`s.
    - Exit check: `npx vitest --run src/engine/case02/state.test.ts` → pass; `npx eslint src/engine/case02/state.ts` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/1.2: implement EN-default Case02State, freshCase02Active and createCase02Engine`.
    - _Requirements: R1.10, R2.1, R2.8, R2.9, R3.1, R13.6_

  - [x] 1.3 Implement `textkeys.ts` (`requiredCase02TextKeys`, `CASE02_*_KEYS`) and `textkeys.test.ts`
    - ID: `case-02-the-other-end/1.3`
    - Covers: `R2.8`, `R18.1`, `R18.5`
    - Depends on: `1.1`
    - Owns: `src/engine/case02/textkeys.ts`, `src/engine/case02/textkeys.test.ts`
    - Work: Implement `requiredCase02TextKeys(caseData)` returning all `202` language-neutral keys from the design table (including `caseSelect.case03ComingSoonNotice`, `20:45` / `19:12`–`19:14` clock keys, 5-tool prop keys, localized SVG `aria-label`/step keys for `OhioHouseMapArt`, `MargaretEmilyPortraitArt`, `RetirementPlaqueArt`, `OhioDigestPhotoArt`, and `RemotePrivacyDiagramArt`, `E1`–`E6`, `H1`–`H3`, 4-tier hint keys, `ACT3` POV keys, and `ACT4` *Notebook* + `12` `(pillar, grade)` keys + `ruleCardStamp`/`ruleCardTitle`/`ruleCardFooter`) and export all `CASE02_*_KEYS` constant maps + key builders. Verify `202` unique language-neutral keys with zero `.vi`/`.en` key-name segments in `textkeys.test.ts`.
    - Exit check: `npx vitest --run src/engine/case02/textkeys.test.ts` → pass; `npx eslint src/engine/case02/textkeys.ts` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/1.3: implement 202-key Case #02 TextKey contract and exported key maps`.
    - _Requirements: R2.8, R18.1, R18.5_

  - [x] 1.4 Implement 4-tier Assistant Hints (`hints.ts`) and 4-Pillar Epistemic Review (`pillars.ts`)
    - ID: `case-02-the-other-end/1.4`
    - Covers: `R4.9`, `R6.12`, `R10.1`–`R10.7`, `R12.1`, `R12.2`
    - Depends on: `1.2`, `1.3`
    - Owns: `src/engine/case02/hints.ts`, `src/engine/case02/pillars.ts`
    - Work:
      - `hints.ts`: Implement `hasPendingInspectionOnObject`, `computeCase02HintTier`, `computeCase02Hint` (`AREA` over `['OBJ_01','OBJ_02','OBJ_04','OBJ_05']` never naming `OBJ_03`/`OBJ_06`; `HYPOTHESIS_QUESTION` `< 2`; `HYPOTHESIS_PAIR_HIGHLIGHT` `2..3`; `HYPOTHESIS_FULL_GUIDE` `>= 4`; `RECONSTRUCT_POINTER`), and `maybeClearCase02Hint`.
      - `pillars.ts`: Implement `deriveCase02EpistemicFacts(active)` and `computeCase02PillarReview(facts)` grading `originVerification`, `sequenceReconstruction`, `sourceIndependence`, and `epistemicRestraint` (`NEEDS_ATTENTION | VERIFIED | EXEMPLARY`) with zero `scoreDelta`, zero numeric total, and zero `hintCount` dependency.
    - Exit check: `npx eslint src/engine/case02/{hints,pillars}.ts` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/1.4: implement 4-tier progressive hints and 4-Pillar Epistemic Review`.
    - _Requirements: R4.9, R6.12, R10.1, R10.2, R10.3, R10.4, R10.5, R10.6, R10.7, R12.1, R12.2_

  - [x] 1.5 Implement modular phase handlers (`handlers/*`) and `reducer.ts` (`dispatchCase02`)
    - ID: `case-02-the-other-end/1.5`
    - Covers: `R2.2`–`R2.6`, `R3.2`–`R3.6`, `R4.5`–`R4.8`, `R6.1`–`R6.12`, `R7.1`–`R7.7`, `R8.2`–`R8.7`, `R9.1`–`R9.5`, `R10.1`–`R10.7`, `R11.2`–`R11.7`, `R12.3`, `R13.1`–`R13.6`
    - Depends on: `1.4`
    - Owns: `src/engine/case02/handlers/preferences.ts`, `src/engine/case02/handlers/restart.ts`, `src/engine/case02/handlers/lifecycle.ts`, `src/engine/case02/handlers/investigation.ts`, `src/engine/case02/handlers/deduction.ts`, `src/engine/case02/handlers/flashback.ts`, `src/engine/case02/handlers/debrief.ts`, `src/engine/case02/reducer.ts`
    - Work:
      - `preferences.ts` & `restart.ts`: Live `SET_CASE02_LANGUAGE` / `SET_CASE02_REDUCE_EFFECTS` in any phase, modal guard when `restartConfirmationVisible === true`, and `REQUEST/CONFIRM/CANCEL_CASE02_RESTART`, `RESTART_CASE02_PLAY_AGAIN`, `EXIT_CASE_02_TO_BOARD`.
      - `lifecycle.ts` & `investigation.ts`: `IDLE <-> CASE_BRIEFING -> ACT1 <-> ACT2`, 3-part `E1` (`INSPECT_SAVED_ALERT_TAB` + 2 `FLAG_E1_DOM_ANOMALY`s + `C2_SCARE_01` on 1st flag), dual-check `E2` (`CHECK_OS_SECURITY_LOG` + `CHECK_OFFICIAL_SUPPORT_GUIDE` or `COMPARE_SECURITY_AND_GUIDE`), bidirectional `E3` (`OBJ_01` + `OBJ_05` + `C2_SCARE_03`), `E4` (`INSPECT_SESSION_LOG` + `C2_SCARE_02`), `E5` (`INSPECT_INVOICES` + `C2_SCARE_04`), and bidirectional `E6` (`TRACE_PUBLIC_ARTICLES` + `CHECK_SAME_NAME_BUSINESS`).
      - `deduction.ts`: Raw unknown-ID pre-validation (`R8.2` -> strict `Object.is` no-op before dedup or `H3 + SUPPORTED`), `H3 + SUPPORTED` callout + once-per-run `C2_SCARE_05` + zero clue loss, `WRONG_EVIDENCE` / `WRONG_VERDICT` / `WRONG_ORDER` (`h2ChronologyReversed`), `DISMISS_H3_CALLOUT`, and `PRESS_CASE02_RECONSTRUCT` (`CASE02_RECONSTRUCTED` + `C2_SCARE_06`).
      - `flashback.ts`, `debrief.ts`, & `reducer.ts`: `ADVANCE_CASE02_ACT3`, `REPORT_CASE02_DECISION_PRESENTED` (`decisionPresented = true`), `CHOOSE_CASE02_POV` (`attentionActive` easing), `PROCEED_TO_CASE02_DEBRIEF` (`case02Finished = true`), `PREVIEW_CASE02_DEBRIEF_CHOICE`, `{ runId, seq }` event stamping, and `maybeClearCase02Hint`.
    - Exit check: `npx eslint src/engine/case02/handlers src/engine/case02/reducer.ts` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/1.5: implement modular Case #02 handlers, cyber-scares and pure reducer`.
    - _Requirements: R2.2, R2.3, R2.4, R2.5, R2.6, R3.2, R3.3, R3.4, R3.5, R3.6, R4.5, R4.6, R4.7, R4.8, R6.1, R6.2, R6.3, R6.4, R6.5, R6.6, R6.7, R6.8, R6.9, R6.10, R6.11, R6.12, R7.1, R7.2, R7.3, R7.4, R7.5, R7.6, R7.7, R8.2, R8.3, R8.4, R8.5, R8.6, R8.7, R9.1, R9.2, R9.3, R9.4, R9.5, R10.1, R10.2, R10.3, R10.4, R10.5, R10.6, R10.7, R11.2, R11.3, R11.4, R11.5, R11.6, R11.7, R12.3, R13.1, R13.2, R13.3, R13.4, R13.5, R13.6_

  - [x] 1.6 Implement all 19 phase-gated Selectors (`selectors.ts`), `Case02Store` (`store.ts`), `store.test.ts`, and `index.ts`
    - ID: `case-02-the-other-end/1.6`
    - Covers: `R5.1`–`R5.5`, `R8.1`, `R8.8`, `R11.1`, `R12.1`, `R12.2`, `R14.1`–`R14.5`, `R15.3`, `R16.1`, `R16.2`, `R17.1`, `R17.2`
    - Depends on: `1.5`
    - Owns: `src/engine/case02/selectors.ts`, `src/engine/case02/store.ts`, `src/engine/case02/store.test.ts`, `src/engine/case02/index.ts`
    - Work: Implement all 19 read-only Selectors (`getCase02LifecyclePhase`, `getCase02EnginePhase`, `getCase02RunId`, `getCase02Preferences`, `getCase02RestartConfirmation`, `getCase02HudHeader`, `getCase02Stage`, `getCase02ClockKey`, `getCase02Journal`, `getCase02CollectedEvidence`, `getCase02SolvedHypotheses`, `getCase02InspectionMarks`, `getCase02PlayedScares`, `getCase02CurrentHint`, `getCase02BoardView`, `getCase02Act3View`, `isCase02AttentionAlertActive`, `getCase02PillarReview`, `getCase02DebriefView` exposing `pillarReviews: readonly Case02PillarReview[]`), `createCase02Store` (commit-before-notify, eligibility snapshot, immediate unsubscribe, FIFO re-entrancy), `store.test.ts` (L1/L2/L3/EL worked scenario + zero React/DOM import check), and `index.ts` public barrel.
    - Exit check: `npx vitest --run src/engine/case02/{core-types,state,textkeys,store}.test.ts` → pass; `npx eslint src/engine/case02` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/1.6: implement phase-gated Case #02 selectors, snapshot store and barrel`.
    - _Requirements: R5.1, R5.2, R5.3, R5.4, R5.5, R8.1, R8.8, R11.1, R12.1, R12.2, R14.1, R14.2, R14.3, R14.4, R14.5, R15.3, R16.1, R16.2, R17.1, R17.2_

  - [x] 1.7 Checkpoint `C2E-M1` — Pure `src/engine/case02/` module complete
    - ID: `case-02-the-other-end/1.7`
    - Depends on: `1.1`–`1.6`
    - Owns: no source files
    - Exit check: `npx vitest --run src/engine/case02/{core-types,state,textkeys,store}.test.ts` → pass; `npx eslint src/engine/case02` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/1.7: checkpoint C2E-M1 pure engine core green` (`git commit --allow-empty`).

---

### C2E-M2 — Structural `Case02Data`, Zod 4 Schema, Cross-Reference Validator & 202-Key Bilingual Locales

- [x] 2. Implement Case #02 structural dataset, Zod validator, and 202-key `EN`/`VI` forensic locales
  - [x] 2.1 Implement `case02Schema.ts`, `validateCase02.ts`, `case-02.ts`, and `src/cases/index.ts`
    - ID: `case-02-the-other-end/2.1`
    - Covers: `R1.1`–`R1.9`
    - Depends on: `1.7`
    - Owns: `src/cases/case02Schema.ts`, `src/cases/validateCase02.ts`, `src/cases/case-02.ts`, `src/cases/index.ts`
    - Work: Implement strict Zod 4 `Case02DataSchema` + cross-reference checks (`caseId === 'case_02'`, strict ascending timeline `preCallStartTime` `'19:12'` < `outgoingCallTime` `'19:14'` `'26m 18s'` < `remoteSessionTime` `'19:22'` `'19:22:08'` < `WIRE_01` `'19:31'` `$24,000` < `WIRE_02` `'19:39'` `$24,500` < `fraudAlertSmsTime` `'19:52'` < `emilyCallTime` `'19:58'` < `presentTime` `'20:45'`, wire sum `=== 48500`, exact `E1`–`E6` with `sourceObjects`/`forensicTool`/`pillarTag` and zero `OBJ_03`/`OBJ_06`/duplicates, exact `H1`–`H3` verdicts/distinct evidence sets/`expectedChronology: ['E3','E4']`, exact 3 `POV_Choice`s with `easesAttention`, exact FTC URL `https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams`, and `requiredCase02TextKeys` `EN`/`VI` coverage + NFC + placeholder rejection), author `case02` matching the design JSON sample, and re-export from `src/cases/index.ts`.
    - Exit check: `npx eslint src/cases/{case02Schema,validateCase02,case-02,index}.ts` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/2.1: implement Case #02 structural dataset, Zod 4 schema and cross-ref validator`.
    - _Requirements: R1.1, R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R1.8, R1.9_

  - [x] 2.2 Author 202-key `src/locales/case02.en.ts` and `src/locales/case02.vi.ts` and wire `src/locales/ui.ts`
    - ID: `case-02-the-other-end/2.2`
    - Covers: `R18.1`–`R18.7`
    - Depends on: `2.1`
    - Owns: `src/locales/case02.en.ts`, `src/locales/case02.vi.ts`, `src/locales/ui.ts`
    - Work: Author complete NFC-normalized `EN` and `VI` copy from `docs/story/case-02-the-other-end.{md,vi.md}` for all `202` `requiredCase02TextKeys`: Margaret & Emily intake call + `OhioHouseMapArt` `aria-label`, `'Simulated dossier material'` / `'Tư liệu mô phỏng'` (`R18.6`), `BrowserDevToolsInspector` (`OhioDigestPhotoArt` `aria-label`, `NEWS_ARTICLE_ORIGIN`, `MODAL_ONMOUSELEAVE_TRAP` -> `E1`), `TimelineSyncComparator` (`19:00–19:30` `0` threats + Official Guide -> `E2`; `19:22:08` Privacy Curtain `Retirement_403b.pdf` & `CountyBank_Wire.pdf` + `RemotePrivacyDiagramArt` `aria-label` & 3 step labels -> `E4`), `OBJ_01` `"Daniel — Westbridge Support"` + `OBJ_05` `19:14` `26m 18s` outgoing call (`+1 (800) 555-0194`, `19:52` bank SMS, `19:58` Emily call -> `E3`), `OBJ_02` `$48,500` lighttable (`19:31` `$24,000` + `19:39` `$24,500` -> `E5`), `OBJ_03` `MargaretEmilyPortraitArt` & `RetirementPlaqueArt` copy, `SourceDiffTracer` `"According to the announcement…"` / `"Theo thông báo…"` + dissolved `"Westbridge Support LLC"` (`E6`), `H1`–`H3` verdicts/callout/5-step timeline, 4-tier hints, `ACT3` `19:12`–`19:14` POV + `$48,500` disclaimer, and `ACT4` *Notebook* inscription, 4-Pillar Epistemic Review (`12` `(pillar, grade)` lines), Rule Card (`ruleCardStamp`, `ruleCardTitle`, `ruleCardFooter`, rules `1`–`3`), and FTC link, enforcing strict non-stereotyping / non-blaming framing (`R18.7`) and zero Case #01 key collisions.
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/2.2: author 202-key EN and VI forensic locales and t() lookup`.
    - _Requirements: R18.1, R18.2, R18.3, R18.4, R18.5, R18.6, R18.7_

  - [x] 2.3 Write schema, cross-reference, and bilingual locale parity tests (`case-02.test.ts`, `case02.test.ts`)
    - ID: `case-02-the-other-end/2.3`
    - Covers: `R1.1`–`R1.9`, `R18.1`–`R18.7`
    - Depends on: `2.2`
    - Owns: `src/cases/case-02.test.ts`, `src/locales/case02.test.ts`
    - Work: Test `validateCase02Data(case02, { vi: case02Vi, en: case02En }) === { ok: true }`, exact rejection paths per cross-reference rule, `202`-key `EN`/`VI` parity, NFC normalization, placeholder parity, `'Simulated dossier material'` / `'Tư liệu mô phỏng'`, canonical anchors (`20:45`, `19:14`, `26m 18s`, `19:22:08`, `19:31`, `19:39`, `$24,000`, `$24,500`, `$48,500`, `Retirement_403b.pdf`, `CountyBank_Wire.pdf`, `"According to the announcement"`, `"Theo thông báo"`), non-stereotyping check, and zero Case #01 collisions (`src/cases/case-01.test.ts` stays green).
    - Exit check: `npx vitest --run src/cases/case-02.test.ts src/cases/case-01.test.ts src/locales/case02.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/2.3: schema, cross-reference and 202-key locale parity tests`.
    - _Requirements: R1.1, R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R1.8, R1.9, R18.1, R18.2, R18.3, R18.4, R18.5, R18.6, R18.7_

  - [x] 2.4 Checkpoint `C2E-M2` — Validated `Case02Data` and 202-key `EN`/`VI` locales green
    - ID: `case-02-the-other-end/2.4`
    - Depends on: `2.1`–`2.3`
    - Owns: no source files
    - Exit check: `npx vitest --run src/cases src/locales` → pass; `npm.cmd run typecheck` & `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/2.4: checkpoint C2E-M2 schema and 202-key locales green` (`git commit --allow-empty`).

---

### C2E-M3 — Dual-Store `Case02BridgeStore` & Composition Root Wiring

- [x] 3. Wire `case02Bridge.ts` and `compose.ts` with EN-default preference sync and Case #01 isolation
  - [x] 3.1 Implement `src/app/case02Bridge.ts` and wire dual-case validation & store sync in `src/app/compose.ts`
    - ID: `case-02-the-other-end/3.1`
    - Covers: `R3.1`, `R3.2`, `R4.1`–`R4.4`, `R4.9`, `R15.1`–`R15.3`
    - Depends on: `2.4`
    - Owns: `src/app/case02Bridge.ts`, `src/app/compose.ts`
    - Work: Validate both `case01` and `case02` in `composeApp` before creating stores/channels; return `{ ok: false, issues }` on any validation failure; project `case02Store` via `createCase02BridgeStore(store, case02Store)` (`runId`, `getCase02EnginePhase`, `getCase02RestartConfirmation`, `prefs`), destructure `{ channel: case02Channel, writers: case02Writers } = createInteractionChannel(case02BridgeStore, port)` and expose `result.case02 = { store: case02Store, bridgeStore: case02BridgeStore, channel: case02Channel, pressureWriter: case02Writers.pressure }`, wire `case02Channel.onRunReset` audio cleanup, and synchronize `language` and `reduceEffects` bidirectionally behind `syncingPrefs`.
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors; `npm.cmd run build` → exit 0.
    - Handoff evidence: commit `case-02-the-other-end/3.1: wire Case #02 bridge store, pressureWriter and composeApp preference sync`.
    - _Requirements: R3.1, R3.2, R4.1, R4.2, R4.3, R4.4, R4.9, R15.1, R15.2, R15.3_

  - [x] 3.2 Write dual-store bridge & `composeApp` tests (`case02Bridge.test.ts`, `compose.test.ts`)
    - ID: `case-02-the-other-end/3.2`
    - Covers: `R3.1`, `R3.2`, `R4.1`–`R4.4`, `R4.9`, `R15.1`–`R15.3`
    - Depends on: `3.1`
    - Owns: `src/app/case02Bridge.test.ts`, `src/app/compose.test.ts`
    - Work: Verify `composeApp()` starts both stores in `'EN'`, exposes `result.case02.pressureWriter` backed by `case02.channel.presentationContract`, rejects malformed `case02` with zero stores/channels created, syncs `language` and `reduceEffects` bidirectionally in 1 hop with zero recursion, routes `OPEN/CLOSE_DEDUCTION_BOARD`, `REQUEST_HINT`, and `REQUEST/CONFIRM/CANCEL_RESTART` through `case02Bridge`, and keeps Case #01 `store.getState().run` 100% isolated.
    - Exit check: `npx vitest --run src/app/case02Bridge.test.ts src/app/compose.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/3.2: add Case02BridgeStore and dual-case composeApp tests`.
    - _Requirements: R3.1, R3.2, R4.1, R4.2, R4.3, R4.4, R4.9, R15.1, R15.2, R15.3_

  - [x] 3.3 Checkpoint `C2E-M3` — Dual-store bridge & `composeApp` green
    - ID: `case-02-the-other-end/3.3`
    - Depends on: `3.1`, `3.2`
    - Owns: no source files
    - Exit check: `npx vitest --run src/app/case02Bridge.test.ts src/app/compose.test.ts src/app/notebook-store.integration.test.ts` → pass; `npm.cmd run build` → exit 0.
    - Handoff evidence: commit `case-02-the-other-end/3.3: checkpoint C2E-M3 dual-store bridge green` (`git commit --allow-empty`).

---

### C2E-M4 — Shared Generators, One-File-Per-Property Suites (`P1`–`P22`), Key-Exposure Walk & `spec-coverage.test.ts`

- [x] 4. Build shared fast-check fixtures, 22 parallel property suites (`p01`–`p22`), boundary/key-exposure suites, and `spec-coverage.test.ts`
  - Parallel note: Once `4.0` lands, tasks `4.1` through `4.22` own 22 completely disjoint files under `src/engine/case02/props/` and can run in parallel in Wave 11; `4.23` closes `C2E-M4` with `spec-coverage.test.ts`.
  - [x] 4.0 Implement shared Case #02 arbitraries, reach helpers, and schema mutation generators
    - ID: `case-02-the-other-end/4.0`
    - Covers: `R2.7` (fixture exemption), generator infrastructure for `P1`–`P22`
    - Depends on: `3.3`
    - Owns: `src/engine/case02/__fixtures__/arbitraries.ts`, `src/engine/case02/__fixtures__/reach.ts`, `src/cases/__fixtures__/case02Mutations.ts`, `src/engine/case02/props.test.ts` *(delete legacy v1 monolithic property file superseded by `props/p01..p22-*.test.ts`)*
    - Work: Build `case02ActionArb` (all action shapes, unknown IDs, duplicate/uncollected `evidenceIds`, reversed `chronology`, premature `CHOOSE_CASE02_POV`, preference toggles), `case02SequenceArb`, `case02StoreScenarioArb`, deterministic `reachCase02Act1()`, `reachCase02AllEvidence()`, `reachCase02Act2Solved()`, `reachCase02Act3Decision(presented)`, `reachCase02Act4(options)`, and `case02MutationArb` (16 structural & locale mutation kinds); delete legacy `src/engine/case02/props.test.ts`.
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/4.0: add Case #02 fast-check arbitraries, reach helpers and schema mutations`.
    - _Requirements: R2.7_

  - [x] 4.1 Write property test `P1` — Evidence collection idempotency & canonical `'E1'`..`'E6'` ordering
    - ID: `case-02-the-other-end/4.1` · Depends on: `4.0` · Owns: `src/engine/case02/props/p01-evidence-idempotency.test.ts`
    - **Property 1: Evidence collection idempotency, canonical `'E1'`..`'E6'` ordering, and at-most-once event emission**
    - **Validates: Requirements R2.3, R5.1, R6.11**
    - Exit check: `npx vitest --run src/engine/case02/props/p01-evidence-idempotency.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.1: property P1`.
    - _Requirements: R2.3, R5.1, R6.11_

  - [x] 4.2 Write property test `P2` — `E1` `BrowserDevToolsInspector` 3-part gate & permutation invariance
    - ID: `case-02-the-other-end/4.2` · Depends on: `4.0` · Owns: `src/engine/case02/props/p02-e1-devtools-gate.test.ts`
    - **Property 2: `E1` `BrowserDevToolsInspector` 3-part gate and permutation invariance**
    - **Validates: Requirements R6.1, R6.2, R6.3**
    - Exit check: `npx vitest --run src/engine/case02/props/p02-e1-devtools-gate.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.2: property P2`.
    - _Requirements: R6.1, R6.2, R6.3_

  - [x] 4.3 Write property test `P3` — `E2` `TimelineSyncComparator` dual-verification gate & composite equivalence
    - ID: `case-02-the-other-end/4.3` · Depends on: `4.0` · Owns: `src/engine/case02/props/p03-e2-comparator-gate.test.ts`
    - **Property 3: `E2` `TimelineSyncComparator` dual-verification gate and composite equivalence**
    - **Validates: Requirements R6.4, R6.5, R6.6**
    - Exit check: `npx vitest --run src/engine/case02/props/p03-e2-comparator-gate.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.3: property P3`.
    - _Requirements: R6.4, R6.5, R6.6_

  - [x] 4.4 Write property test `P4` — Bidirectional pairing for `E3` (`CrossMatchWidget`) & `E6` (`SourceDiffTracer` + Registry)
    - ID: `case-02-the-other-end/4.4` · Depends on: `4.0` · Owns: `src/engine/case02/props/p04-e3-e6-bidirectional.test.ts`
    - **Property 4: Bidirectional pairing for `E3` (`CrossMatchWidget`) and `E6` (`SourceDiffTracer` + Registry)**
    - **Validates: Requirements R6.7, R6.10**
    - Exit check: `npx vitest --run src/engine/case02/props/p04-e3-e6-bidirectional.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.4: property P4`.
    - _Requirements: R6.7, R6.10_

  - [x] 4.5 Write property test `P5` — Decorative `OBJ_03` non-gating invariant
    - ID: `case-02-the-other-end/4.5` · Depends on: `4.0` · Owns: `src/engine/case02/props/p05-obj03-non-gating.test.ts`
    - **Property 5: Decorative `OBJ_03` non-gating invariant**
    - **Validates: Requirements R6.12, R10.1**
    - Exit check: `npx vitest --run src/engine/case02/props/p05-obj03-non-gating.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.5: property P5`.
    - _Requirements: R6.12, R10.1_

  - [x] 4.6 Write property test `P6` — One-shot `C2_SCARE_01`–`C2_SCARE_06` emission & unique `{ runId, seq }` `EventId`s
    - ID: `case-02-the-other-end/4.6` · Depends on: `4.0` · Owns: `src/engine/case02/props/p06-scares-once.test.ts`
    - **Property 6: One-shot `C2_SCARE_01`–`C2_SCARE_06` emission and unique `{ runId, seq }` `EventId`s**
    - **Validates: Requirements R2.6, R6.8, R6.9, R7.1, R7.2, R7.3, R7.4, R7.5, R7.6, R7.7**
    - Exit check: `npx vitest --run src/engine/case02/props/p06-scares-once.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.6: property P6`.
    - _Requirements: R2.6, R6.8, R6.9, R7.1, R7.2, R7.3, R7.4, R7.5, R7.6, R7.7_

  - [x] 4.7 Write property test `P7` — Three-verdict resolution & raw unknown-ID vs valid duplicate separation
    - ID: `case-02-the-other-end/4.7` · Depends on: `4.0` · Owns: `src/engine/case02/props/p07-hypothesis-validation.test.ts`
    - **Property 7: Three-verdict hypothesis resolution and raw unknown-ID vs valid duplicate separation**
    - **Validates: Requirements R2.3, R8.2, R8.5, R8.6**
    - Exit check: `npx vitest --run src/engine/case02/props/p07-hypothesis-validation.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.7: property P7`.
    - _Requirements: R2.3, R8.2, R8.5, R8.6_

  - [x] 4.8 Write property test `P8` — `H2` `19:14 -> 19:22` chronology enforcement
    - ID: `case-02-the-other-end/4.8` · Depends on: `4.0` · Owns: `src/engine/case02/props/p08-h2-chronology.test.ts`
    - **Property 8: `H2` `19:14 -> 19:22` chronology enforcement**
    - **Validates: Requirements R8.5, R8.6**
    - Exit check: `npx vitest --run src/engine/case02/props/p08-h2-chronology.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.8: property P8`.
    - _Requirements: R8.5, R8.6_

  - [x] 4.9 Write property test `P9` — `H3` `SUPPORTED` single-source callout, `C2_SCARE_05` once, & zero clue loss
    - ID: `case-02-the-other-end/4.9` · Depends on: `4.0` · Owns: `src/engine/case02/props/p09-h3-single-source-callout.test.ts`
    - **Property 9: `H3` `SUPPORTED` single-source callout, `C2_SCARE_05` once, and zero clue/hypothesis loss**
    - **Validates: Requirements R7.5, R8.3, R8.4, R8.7**
    - Exit check: `npx vitest --run src/engine/case02/props/p09-h3-single-source-callout.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.9: property P9`.
    - _Requirements: R7.5, R8.3, R8.4, R8.7_

  - [x] 4.10 Write property test `P10` — Six-permutation solve invariance & `Causal_Timeline` / Reconstruct gate
    - ID: `case-02-the-other-end/4.10` · Depends on: `4.0` · Owns: `src/engine/case02/props/p10-solve-permutations-timeline.test.ts`
    - **Property 10: Six-permutation solve invariance and `Causal_Timeline` / Reconstruct gate**
    - **Validates: Requirements R8.7, R8.8, R9.1, R9.2**
    - Exit check: `npx vitest --run src/engine/case02/props/p10-solve-permutations-timeline.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.10: property P10`.
    - _Requirements: R8.7, R8.8, R9.1, R9.2_

  - [x] 4.11 Write property test `P11` — `ACT1 <-> ACT2` board open/close round-trip
    - ID: `case-02-the-other-end/4.11` · Depends on: `4.0` · Owns: `src/engine/case02/props/p11-board-roundtrip.test.ts`
    - **Property 11: `ACT1 <-> ACT2` board open/close round-trip preserves investigation and deduction state**
    - **Validates: Requirements R4.7, R8.7, R9.3**
    - Exit check: `npx vitest --run src/engine/case02/props/p11-board-roundtrip.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.11: property P11`.
    - _Requirements: R4.7, R8.7, R9.3_

  - [x] 4.12 Write property test `P12` — At-most-once Reconstruct & `currentHint` clearing
    - ID: `case-02-the-other-end/4.12` · Depends on: `4.0` · Owns: `src/engine/case02/props/p12-reconstruct-once.test.ts`
    - **Property 12: Reconstruct transition happens at most once per Run and clears `currentHint`**
    - **Validates: Requirements R7.6, R9.4, R9.5, R10.7**
    - Exit check: `npx vitest --run src/engine/case02/props/p12-reconstruct-once.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.12: property P12`.
    - _Requirements: R7.6, R9.4, R9.5, R10.7_

  - [x] 4.13 Write property test `P13` — Player-paced 4-beat `ACT3` & `DECISION` choice step
    - ID: `case-02-the-other-end/4.13` · Depends on: `4.0` · Owns: `src/engine/case02/props/p13-act3-choice-gate.test.ts`
    - **Property 13: Player-paced 4-beat `ACT3` progression and `DECISION` choice step**
    - **Validates: Requirements R11.1, R11.2, R11.3, R11.4, R11.5, R11.6**
    - Exit check: `npx vitest --run src/engine/case02/props/p13-act3-choice-gate.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.13: property P13`.
    - _Requirements: R11.1, R11.2, R11.3, R11.4, R11.5, R11.6_

  - [x] 4.14 Write property test `P14` — Immutable `primaryPovChoice`, `OUTCOME` mutual exclusion, & `attentionActive` easing
    - ID: `case-02-the-other-end/4.14` · Depends on: `4.0` · Owns: `src/engine/case02/props/p14-pov-choice-attention.test.ts`
    - **Property 14: Immutable `primaryPovChoice`, `OUTCOME` mutual exclusion, and `attentionActive` easing**
    - **Validates: Requirements R11.5, R11.6, R11.7**
    - Exit check: `npx vitest --run src/engine/case02/props/p14-pov-choice-attention.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.14: property P14`.
    - _Requirements: R11.5, R11.6, R11.7_

  - [x] 4.15 Write property test `P15` — No `ACT4` debrief without a recorded `primaryPovChoice`
    - ID: `case-02-the-other-end/4.15` · Depends on: `4.0` · Owns: `src/engine/case02/props/p15-no-choice-no-debrief.test.ts`
    - **Property 15: No `ACT4` debrief without a recorded `primaryPovChoice`**
    - **Validates: Requirements R4.8, R11.5, R11.6, R11.7**
    - Exit check: `npx vitest --run src/engine/case02/props/p15-no-choice-no-debrief.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.15: property P15`.
    - _Requirements: R4.8, R11.5, R11.6, R11.7_

  - [x] 4.16 Write property test `P16` — 4-Pillar Epistemic Review determinism, `hintCount` independence, & 12 reachable pairs
    - ID: `case-02-the-other-end/4.16` · Depends on: `4.0` · Owns: `src/engine/case02/props/p16-epistemic-pillars.test.ts`
    - **Property 16: 4-Pillar Epistemic Review determinism, `hintCount` independence, and all 12 pairs reachable**
    - **Validates: Requirements R4.9, R10.6, R12.1, R12.2**
    - Exit check: `npx vitest --run src/engine/case02/props/p16-epistemic-pillars.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.16: property P16`.
    - _Requirements: R4.9, R10.6, R12.1, R12.2_

  - [x] 4.17 Write property test `P17` — `ACT4` *The Notebook* stability & inline `19:14` simulator isolation
    - ID: `case-02-the-other-end/4.17` · Depends on: `4.0` · Owns: `src/engine/case02/props/p17-debrief-simulator-isolation.test.ts`
    - **Property 17: `ACT4` *The Notebook* stability and inline `19:14` simulator isolation**
    - **Validates: Requirements R12.1, R12.2, R12.3**
    - Exit check: `npx vitest --run src/engine/case02/props/p17-debrief-simulator-isolation.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.17: property P17`.
    - _Requirements: R12.1, R12.2, R12.3_

  - [x] 4.18 Write property test `P18` — Assistant hint validity, 4-tier monotonicity, & clear-only transitions
    - ID: `case-02-the-other-end/4.18` · Depends on: `4.0` · Owns: `src/engine/case02/props/p18-hints-monotonic-valid.test.ts`
    - **Property 18: Assistant hint validity, 4-tier monotonic deduction progression, and clear-only transitions**
    - **Validates: Requirements R10.1, R10.2, R10.3, R10.4, R10.5, R10.6, R10.7**
    - Exit check: `npx vitest --run src/engine/case02/props/p18-hints-monotonic-valid.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.18: property P18`.
    - _Requirements: R10.1, R10.2, R10.3, R10.4, R10.5, R10.6, R10.7_

  - [x] 4.19 Write property test `P19` — Pure reducer determinism & live `Language`/`Reduce_Effects` preference invariance
    - ID: `case-02-the-other-end/4.19` · Depends on: `4.0` · Owns: `src/engine/case02/props/p19-determinism-preferences.test.ts`
    - **Property 19: Pure reducer determinism and live `Language` / `Reduce_Effects` preference invariance**
    - **Validates: Requirements R2.4, R2.5, R3.2, R3.3, R3.4**
    - Exit check: `npx vitest --run src/engine/case02/props/p19-determinism-preferences.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.19: property P19`.
    - _Requirements: R2.4, R2.5, R3.2, R3.3, R3.4_

  - [x] 4.20 Write property test `P20` — Restart confirmation guard, `REQUEST -> CANCEL` round-trip, clean reset, & Case #01 isolation
    - ID: `case-02-the-other-end/4.20` · Depends on: `4.0` · Owns: `src/engine/case02/props/p20-restart-and-case01-isolation.test.ts`
    - **Property 20: Restart confirmation guard, `REQUEST -> CANCEL` round-trip, clean reset, and Case #01 isolation**
    - **Validates: Requirements R3.5, R3.6, R4.5, R4.6, R4.8, R4.9, R13.1, R13.2, R13.3, R13.4, R13.5, R13.6**
    - Exit check: `npx vitest --run src/engine/case02/props/p20-restart-and-case01-isolation.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.20: property P20`.
    - _Requirements: R3.5, R3.6, R4.5, R4.6, R4.8, R4.9, R13.1, R13.2, R13.3, R13.4, R13.5, R13.6_

  - [x] 4.21 Write property test `P21` — `Case02Store` FIFO reducer-oracle equivalence & stale-run guard
    - ID: `case-02-the-other-end/4.21` · Depends on: `4.0` · Owns: `src/engine/case02/props/p21-store-model.test.ts`
    - **Property 21: `Case02Store` reducer-oracle equivalence, listener snapshot discipline, and zero stale-run events**
    - **Validates: Requirements R14.1, R14.2, R14.3, R14.4, R14.5**
    - Exit check: `npx vitest --run src/engine/case02/props/p21-store-model.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.21: property P21`.
    - _Requirements: R14.1, R14.2, R14.3, R14.4, R14.5_

  - [x] 4.22 Write property test `P22` — Selector `Unavailable_Result`, zero-`.run` AST invariant, & `Case02_Schema` mutations
    - ID: `case-02-the-other-end/4.22` · Depends on: `4.0` · Owns: `src/engine/case02/props/p22-selectors-schema-ast.test.ts`
    - **Property 22: Selector `Unavailable_Result` contract, zero-`.run` AST invariant, and `Case02_Schema` mutations**
    - **Validates: Requirements R1.1, R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R1.8, R1.9, R1.10, R2.9, R5.2, R5.3, R5.4, R5.5, R8.1, R16.1, R16.2, R17.1, R17.2, R18.1, R18.2**
    - Exit check: `npx vitest --run src/engine/case02/props/p22-selectors-schema-ast.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.22: property P22`.
    - _Requirements: R1.1, R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R1.8, R1.9, R1.10, R2.9, R5.2, R5.3, R5.4, R5.5, R8.1, R16.1, R16.2, R17.1, R17.2, R18.1, R18.2_

  - [x] 4.23 Write `boundary.test.ts`, `engine.test.ts`, `key-exposure.test.ts`, and `spec-coverage.test.ts`
    - ID: `case-02-the-other-end/4.23`
    - Covers: `R2.7`–`R2.9`, `R18.5`, full `P1`–`P22` traceability
    - Depends on: `4.1`–`4.22`
    - Owns: `src/engine/case02/boundary.test.ts`, `src/engine/case02/engine.test.ts`, `src/engine/case02/key-exposure.test.ts`, `src/engine/case02/spec-coverage.test.ts`
    - Work:
      - `boundary.test.ts`: ESLint `lintText` check proving `src/engine/case02/x.ts` rejects React, Three, DOM, `src/cases`, `src/locales`, `src/interaction`, `src/presentation`, `src/world`, `src/ui`, timers, `Date`, `performance`, and `Math.random`.
      - `engine.test.ts` & `key-exposure.test.ts`: Worked linear walkthroughs across all 6 stages, all 6 scares, all 3 `POV_Choice`s, all `12` `(pillar, grade)` pairs, and reachable-state key-exposure walk verifying `requiredCase02TextKeys(case02)` equals Selector-exposed + exported prop keys (`202` keys).
      - `spec-coverage.test.ts`: Read `src/engine/case02/props/*.test.ts` via `node:fs` and assert each tag `// Feature: case-02-the-other-end, Property N:` for `N = 1..22` appears exactly once and all example/boundary files exist.
    - Exit check: `npx vitest --run src/engine/case02` → 100% pass.
    - Handoff evidence: commit `case-02-the-other-end/4.23: boundary, key-exposure, walkthrough and P1-P22 spec-coverage tests`.
    - _Requirements: R2.7, R2.8, R2.9, R18.5_

---

### C2E-M5 — Final Milestone Checkpoint (Engine Ready for Companion Specs)

- [x] 5. Checkpoint `C2E-M5` — Case #02 engine, schema, 202-key locales, bridge & `P1`–`P22` verified green
  - ID: `case-02-the-other-end/5`
  - Depends on: `1.7`, `2.4`, `3.3`, `4.23`
  - Owns: no source files (verification checkpoint unlocking `.kiro/specs/case-02-investigation-study/`, `.kiro/specs/case-02-rewind-and-notebook/`, and `.kiro/specs/case-02-environment-art/`)
  - Exit check:
    - `npm.cmd run typecheck` → exit 0
    - `npm.cmd run lint` → 0 errors
    - `npx vitest --run src/engine src/cases src/locales src/interaction src/presentation src/ui/selectors-only.test.ts src/app/boundaries.test.ts src/app/compose.test.ts src/app/case02Bridge.test.ts` → 100% pass (all Case #01 `P1`–`P38` and all Case #02 `P1`–`P22` + `spec-coverage.test.ts` green)
    - `npm.cmd run build` → exit 0
  - Handoff evidence: commit `case-02-the-other-end/5: checkpoint C2E-M5 engine, schema, locales and P1-P22 green` (`git commit --allow-empty`), recording in `Open:` that disposable v1 UI tests (`src/ui/case02/{Case02Room,Case02BoardDebrief}.test.tsx` and `src/app/case02.integration.test.tsx`) are owned and replaced by `case-02-investigation-study` and `case-02-rewind-and-notebook`.

---

## Notes

- **Massive Wave-11 Parallelism:** Tasks `4.1` through `4.22` own 22 distinct files under `src/engine/case02/props/` with zero shared writes, allowing up to 22 subagents to implement and verify `P1`–`P22` concurrently.
- **Consumer obligations verified by companion specs:**
  1. Discarding delayed `C2_SCARE_01`–`C2_SCARE_06` presentation effects when `event.id.runId !== getCase02RunId(case02Store.getState())` (`R14.5`) and attenuating motion/flash/sirens when `getCase02Preferences(state).reduceEffects === true` (`R3.4`) are verified in `.kiro/specs/case-02-investigation-study/` and `.kiro/specs/case-02-rewind-and-notebook/`.
  2. Headless Zero-OS-Mouse-Lock Playwright execution (`tests/e2e/helpers/virtualPointerLock.ts`, `chromium-headless`) is owned and verified by those companion specs.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["1.4"] },
    { "id": 3, "tasks": ["1.5"] },
    { "id": 4, "tasks": ["1.6"] },
    { "id": 5, "tasks": ["1.7"] },
    { "id": 6, "tasks": ["2.1"] },
    { "id": 7, "tasks": ["2.2"] },
    { "id": 8, "tasks": ["2.3"] },
    { "id": 9, "tasks": ["2.4"] },
    { "id": 10, "tasks": ["3.1"] },
    { "id": 11, "tasks": ["3.2"] },
    { "id": 12, "tasks": ["3.3"] },
    { "id": 13, "tasks": ["4.0"] },
    {
      "id": 14,
      "tasks": [
        "4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7", "4.8", "4.9", "4.10", "4.11",
        "4.12", "4.13", "4.14", "4.15", "4.16", "4.17", "4.18", "4.19", "4.20", "4.21", "4.22"
      ]
    },
    { "id": 15, "tasks": ["4.23"] },
    { "id": 16, "tasks": ["5"] }
  ]
}
```
