# Implementation Plan: `case-02-the-other-end`

## Overview

This plan implements and verifies the pure deterministic engine (`src/engine/case02/`), structural schema and dataset (`src/cases/case-02.ts`, `case02Schema.ts`, `validateCase02.ts`), bilingual forensic dictionaries (`src/locales/case02.{en,vi}.ts`, `src/locales/ui.ts`), and dual-case store bridge (`src/app/case02Bridge.ts`, `src/app/compose.ts`) for **Case #02: The Other End** (*Hồ sơ #02 — Đầu dây bên kia*), following `requirements.md` and `design.md`.

### Conventions for Every Task

- **Base:** `701ab88`
- **Branch and worktree:** `task/case-02-the-other-end` in `D:/ntancode/Code/kiroween-case-02` (`git worktree add -b task/case-02-the-other-end ../kiroween-case-02 701ab88`). Never modify `D:/ntancode/Code/kiroween` (`main`) directly.
- **Protected files (DO NOT MODIFY):**
  - `docs/story/CASE_02_THE_OTHER_END.md`
  - `.kiro/specs/{case-engine,investigation-room,rewind-and-debrief,case-01-environment-art}/**`
  - Case #01 engine, schema, and locale files: `src/engine/*.ts`, `src/engine/handlers/**`, `src/engine/props/**`, `src/cases/{case-01,schema,crossref,validate}.ts`, `src/locales/{vi,en,ui.vi,ui.en}.ts`
- **`selectors-only` rule:** Never name any property `run` on `Case02State`, `Case02ActiveState`, actions, events, or selector views (`src/ui/selectors-only.test.ts`).
- **Zero OS mouse lock:** All checks in this spec run in Node (`npm.cmd run typecheck`, `npm.cmd run test`, `npm.cmd run lint`, `npm.cmd run build`). Never run Playwright `--headed` (`headless: false`).
- **Handoff note** (`AGENTS.md`), carried by the final commit of each task/milestone:

  ```text
  Task: case-02-the-other-end/<id>   Base: 701ab88   Head: <sha>
  Files: <changed files, all inside Owns>
  Commands: <command> → <actual result>
  Try it: <steps>
  Open: <one remaining risk or question>
  ```

---

## Tasks

### C2E-M1 — Pure Case #02 Engine Core, Reducer, Hints, Selectors & Store

- [ ] 1. Implement pure deterministic `src/engine/case02/` module
  - [ ] 1.1 Define Case #02 ID constants, structural types, actions, and `Case02State` (`EN` default, `active` slice)
    - ID: `case-02-the-other-end/1.1`
    - Covers: `R1.1`, `R1.8`, `R2.1`, `R2.7`–`R2.9`, `R3.1`
    - Depends on: none (`Base: 701ab88`)
    - Owns: `src/engine/case02/types.ts`, `src/engine/case02/actions.ts`, `src/engine/case02/state.ts`
    - Work: Define `CASE02_ID` (`'case_02'`), `CASE02_EVIDENCE_IDS` (`E1`–`E6`), `CASE02_HYPOTHESIS_IDS` (`H1`–`H3`), `CASE02_VERDICTS` (`REFUTED`, `SUPPORTED`, `INSUFFICIENT`), `CASE02_POV_CHOICES` (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`), `CASE02_ACT3_STEPS` (`BEAT_1`, `BEAT_2`, `DECISION`, `OUTCOME`), `CASE02_OBJ_IDS` (`OBJ_01`–`OBJ_05`), `Case02Data`, `Case02Action` union + action constructors, `Case02State` (`prefs: { language: 'EN', reduceEffects: false, case02Finished: false }`, `nextRunId: 1001`, `active: freshCase02Active('IDLE', 1000)`), and `createCase02Engine(validation)`. Ensure zero `.run` property names anywhere.
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/1.1: define Case #02 types, actions and EN-default state`.
    - _Requirements: R1.1, R1.8, R2.1, R2.7, R2.8, R2.9, R3.1_

  - [ ] 1.2 Implement `textkeys.ts`, `hints.ts`, `reducer.ts`, `selectors.ts`, `store.ts`, and `index.ts`
    - ID: `case-02-the-other-end/1.2`
    - Covers: `R2.2`–`R2.10`, `R3.2`–`R3.5`, `R4.5`–`R4.10`, `R5.1`–`R5.12`, `R6.1`–`R6.8`, `R7.1`–`R7.10`, `R8.1`–`R8.7`, `R9.1`–`R9.10`, `R10.1`–`R10.6`, `R11.1`–`R11.7`
    - Depends on: `1.1`
    - Owns: `src/engine/case02/textkeys.ts`, `src/engine/case02/hints.ts`, `src/engine/case02/reducer.ts`, `src/engine/case02/selectors.ts`, `src/engine/case02/store.ts`, `src/engine/case02/index.ts`
    - Work: Implement `requiredCase02TextKeys`, `computeCase02Hint` / `maybeClearCase02Hint` (skipping decorative `OBJ_03`), `dispatchCase02` (preferences -> restart modal guard -> restart/exit routing -> phase handlers for `E1`–`E6` including bidirectional `E3` and `E6`, `H1`–`H3` 3-verdict & `H2` `['E3','E4']` chronology & `H3_SINGLE_SOURCE` callout, player-paced `ACT3` with `attentionActive` easing, and `ACT4` preview isolation), read-only phase-gated Selectors, and `createCase02Store` with FIFO re-entrancy and snapshot listener discipline.
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/1.2: implement Case #02 reducer, hints, selectors and store`.
    - _Requirements: R2.2, R2.3, R2.4, R2.5, R2.6, R2.7, R2.8, R2.9, R2.10, R3.2, R3.3, R3.4, R3.5, R4.5, R4.6, R4.7, R4.8, R4.10, R5.1, R5.2, R5.3, R5.4, R5.5, R5.6, R5.7, R5.8, R5.9, R5.10, R5.11, R5.12, R6.1, R6.2, R6.3, R6.4, R6.5, R6.6, R6.7, R6.8, R7.1, R7.2, R7.3, R7.4, R7.5, R7.6, R7.7, R7.8, R7.9, R7.10, R8.1, R8.2, R8.3, R8.4, R8.5, R8.6, R8.7, R9.1, R9.2, R9.3, R9.4, R9.5, R9.6, R9.7, R9.8, R9.9, R9.10, R10.1, R10.2, R10.3, R10.4, R10.5, R10.6, R11.1, R11.2, R11.3, R11.4, R11.5, R11.6, R11.7_

---

### C2E-M2 — Structural Dataset, Zod Schema & Bilingual Forensic Locales

- [ ] 2. Author Case #02 structural dataset, Zod validator, and EN/VI forensic copy
  - [ ] 2.1 Implement `case02Schema.ts`, `validateCase02.ts`, `case-02.ts`, and `src/cases/index.ts` exports
    - ID: `case-02-the-other-end/2.1`
    - Covers: `R1.1`–`R1.7`, `R1.9`
    - Depends on: `1.2`
    - Owns: `src/cases/case02Schema.ts`, `src/cases/validateCase02.ts`, `src/cases/case-02.ts`, `src/cases/index.ts`
    - Work: Validate `caseId: 'case_02'`, `lossAmountUsd: 48500`, `outgoingCallTime: '19:14'`, `remoteSessionTime: '19:22'`, `E1`–`E6`, `H1`–`H3` (distinct evidence sets, chronology consistency), 3 `POV_Choice`s, exact `https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams` URL, and `requiredCase02TextKeys` coverage + placeholder rejection (`isPlaceholderText`).
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/2.1: Case #02 structural data, Zod schema and cross-ref validator`.
    - _Requirements: R1.1, R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R1.9_

  - [ ] 2.2 Author `src/locales/case02.en.ts` and `src/locales/case02.vi.ts` and wire `src/locales/ui.ts`
    - ID: `case-02-the-other-end/2.2`
    - Covers: `R10.4`–`R10.6`, `R12.1`–`R12.5`
    - Depends on: `2.1`
    - Owns: `src/locales/case02.en.ts`, `src/locales/case02.vi.ts`, `src/locales/ui.ts`
    - Work: Author complete, NFC-normalized `EN` and `VI` copy from `docs/story/case-02-the-other-end.{md,vi.md}` covering all 157 `requiredCase02TextKeys` (preserving `'case02.hud.evidenceCounter': 'Evidence collected: {found}/{total}'` in `EN` and `'Chứng cứ thu thập: {found}/{total}'` in `VI`, plus `CASE02_*_KEYS` constant exports in `textkeys.ts` so pre-existing UI tests at `701ab88` stay 100% green at `4.2` and `5` before `case-02-ohio-study-room` runs): Margaret & Emily intake call, `"Simulated dossier material"` / `"Tư liệu mô phỏng"` badges, `OBJ_04` HTML Source Inspector (`E1`), OS Event Viewer + Official Support Guide (`E2`), `OBJ_01` `"Daniel — Westbridge Support"` + `OBJ_05` `19:14` `26m 18s` outgoing call (`+1 (800) 555-0194`, `E3`), `OBJ_04` `19:22:08` (`19:22`) Remote Support Audit Log (`E4`), `OBJ_02` `$48,500` `"Westbridge Support"` invoices & redacted bank statements (`E5`), `OBJ_04` `"According to the announcement…"` / `"Theo thông báo…"` Shared-Source Diff + Business Registry (`E6`), `H1`–`H3` statements/verdicts/callout, `ACT3` `19:12`–`19:14` POV + `$48,500` disclaimer, and `ACT4` *The Notebook* inscription, 3 summary rows, Rule Card, and FTC resource. Keep non-stereotyping framing and zero Case #01 collisions.
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/2.2: author bilingual Case #02 forensic locales and t() lookup`.
    - _Requirements: R10.4, R10.5, R10.6, R12.1, R12.2, R12.3, R12.4, R12.5_

---

### C2E-M3 — Dual-Store Bridge & Composition Root Wiring

- [ ] 3. Wire `case02Bridge.ts` and `compose.ts` with EN-default preference sync and Case #01 isolation
  - [ ] 3.1 Implement `src/app/case02Bridge.ts` and wire dual-case validation & store sync in `src/app/compose.ts`
    - ID: `case-02-the-other-end/3.1`
    - Covers: `R1.10`, `R3.6`, `R3.7`, `R4.1`–`R4.4`, `R4.9`, `R4.10`
    - Depends on: `2.2`
    - Owns: `src/app/case02Bridge.ts`, `src/app/compose.ts`
    - Work: Project `case02Store` into an `EngineStore`-compatible bridge (`createCase02BridgeStore`), validate both `case01` and `case02` in `composeApp` before creating stores/channels, expose `case02: { store, bridgeStore, channel }`, register audio reset on `case02Channel.onRunReset`, and synchronize `language` and `reduceEffects` bidirectionally behind `syncingPrefs`.
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-the-other-end/3.1: wire Case #02 bridge store and composeApp sync`.
    - _Requirements: R1.10, R3.6, R3.7, R4.1, R4.2, R4.3, R4.4, R4.9, R4.10_

---

### C2E-M4 — Unit Tests, Boundary Tests & Fast-Check Properties (`Property 1`–`12`)

- [ ] 4. Verify engine boundaries, schema, locales, bridge, and Properties 1–12
  - [ ] 4.1 Write `boundary.test.ts`, `case-02.test.ts`, `case02.test.ts`, and `case02Bridge.test.ts`
    - ID: `case-02-the-other-end/4.1`
    - Covers: `R1.1`–`R1.10`, `R2.7`–`R2.9`, `R3.6`, `R3.7`, `R4.9`, `R12.1`–`R12.5`
    - Depends on: `3.1`
    - Owns: `src/engine/case02/boundary.test.ts`, `src/cases/case-02.test.ts`, `src/locales/case02.test.ts`, `src/app/case02Bridge.test.ts`, `src/app/compose.test.ts`
    - Work: Test ESLint `engineBoundary` enforcement on synthetic `src/engine/case02/x.ts`, verify zero `.run` properties across all Case #02 types/views, test `validateCase02Data` mutations and JSON round-trip, verify 157-key `EN`/`VI` parity + narrative anchors (`26m 18s`, `19:22:08`, `"According to the announcement"`, `"Theo thông báo"`, `"Simulated dossier material"`, `"Tư liệu mô phỏng"`) + zero stereotyping + zero Case #01 bleed, and test `composeApp` + `case02Bridge` sync and isolation.
    - Exit check: `npx vitest --run src/engine/case02/boundary.test.ts src/cases/case-02.test.ts src/locales/case02.test.ts src/app/case02Bridge.test.ts src/app/compose.test.ts src/ui/selectors-only.test.ts` → pass.
    - Handoff evidence: commit `case-02-the-other-end/4.1: boundary, schema, locale parity and bridge tests`.
    - _Requirements: R1.1, R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R1.8, R1.9, R1.10, R2.7, R2.8, R2.9, R3.6, R3.7, R4.9, R12.1, R12.2, R12.3, R12.4, R12.5_

  - [ ] 4.2 Write `engine.test.ts` and `@fast-check/vitest` property suite `props.test.ts` (`Property 1`–`Property 12`)
    - ID: `case-02-the-other-end/4.2`
    - **Properties 1–12:** Evidence idempotency (`P1`), bidirectional `E3`/`E6` (`P2`), 3-verdict + `H2` chronology + 6 solve permutations (`P3`), `H3` single-source callout safety (`P4`), `ACT1 <-> ACT2` round-trip (`P5`), Reconstruct gate (`P6`), `ACT3` player-paced POV & `attentionActive` easing (`P7`), `ACT4` preview isolation (`P8`), determinism & preference invariance (`P9`), restart modal guard & Case #01 isolation (`P10`), `Case02Store` oracle & stale-run guard (`P11`), selector phase gating & schema mutations (`P12`).
    - Depends on: `4.1`
    - Owns: `src/engine/case02/engine.test.ts`, `src/engine/case02/props.test.ts`
    - Work: Implement unit examples and all 12 `@fast-check/vitest` properties (`numRuns >= 100`), each tagged `// Feature: case-02-the-other-end, Property N: ...`.
    - Exit check: `npx vitest --run src/engine/case02` → pass; `npm.cmd run typecheck`, `npm.cmd run test -- --maxWorkers=2`, `npm.cmd run lint`, `npm.cmd run build` → all exit 0.
    - Handoff evidence: commit `case-02-the-other-end/4.2: Case #02 unit examples and Properties 1-12`.
    - _Requirements: R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R1.8, R1.9, R2.3, R2.4, R2.5, R2.6, R2.10, R3.1, R3.2, R3.3, R3.5, R4.7, R4.9, R5.1, R5.2, R5.3, R5.4, R5.5, R5.6, R5.7, R5.8, R5.9, R5.10, R5.11, R5.12, R6.1, R6.2, R6.3, R6.4, R6.5, R6.6, R6.7, R6.8, R7.2, R7.3, R7.4, R7.5, R7.6, R7.7, R7.8, R7.9, R7.10, R9.1, R9.2, R9.4, R9.5, R9.6, R9.7, R9.8, R9.9, R9.10, R10.1, R10.2, R10.3, R10.4, R11.1, R11.2, R11.3, R11.4, R11.5, R11.6, R11.7_

---

### C2E-M5 — Milestone Checkpoint

- [ ] 5. Checkpoint `C2E-M5` — Case #02 engine, schema, locales & bridge verified green
  - ID: `case-02-the-other-end/5`
  - Depends on: `1.1`, `1.2`, `2.1`, `2.2`, `3.1`, `4.1`, `4.2`
  - Owns: no source files (verification checkpoint ready for `.kiro/specs/case-02-ohio-study-room/`)
  - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run test -- --maxWorkers=2` → 100% pass (all Case #01 `P1`–`P38` and Case #02 `P1`–`P12` green); `npm.cmd run lint` → 0 errors; `npm.cmd run build` → exit 0.
  - Handoff evidence: commit `case-02-the-other-end/5: checkpoint C2E-M5 engine, schema and locales green` with full handoff note.
