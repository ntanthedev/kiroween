# Implementation Plan: Case #02 — The Other End

## Overview

This checklist delivers **Case #02: The Other End** (*Hồ sơ #02 — Đầu dây bên kia*) as a playable 5–7 minute desktop case alongside Case #01 without breaking any Case #01 invariant or test.

### Constraints

- Do NOT edit existing Case #01 engine files (`src/engine/*.ts`, `src/engine/handlers/*`, `src/engine/props/*`), `src/cases/{schema,validate,crossref,case-01}.ts`, `src/locales/{vi,en,ui.vi,ui.en}.ts`, or Case #01 specs.
- `src/engine/case02/` MUST pass `eslint.config.js` engine boundary rules and NEVER name any property `run` (use `active`).
- Verification commands (Windows PowerShell: use `npm.cmd`): `npm.cmd run typecheck`, `npm.cmd run test`, `npm.cmd run lint`, `npm.cmd run build`, and `npm.cmd run test:e2e`.

---

## Tasks

### M1 — Case #02 Engine, Schema, Data & Locales

- [ ] 1. Build Case #02 pure engine, structural data, Zod validation, and VI/EN locales
  - [ ] 1.1 Add `.agents/` to `eslint.config.js` top-level ignores
    - Covers: toolchain hygiene
    - Owns: `eslint.config.js`
  - [ ] 1.2 Define Case #02 types, actions, state, reducer, selectors, and store
    - Covers: `C2-R1.4`, `C2-R1.5`, `C2-R2.4`, `C2-R3.3`–`C2-R3.8`, `C2-R4.1`–`C2-R4.6`, `C2-R5.1`–`C2-R5.5`, `C2-R6.1`–`C2-R6.6`
    - Owns: `src/engine/case02/{types,actions,state,reducer,selectors,store,index}.ts`
    - Details: bidirectional `E3` (`OBJ_01` + `OBJ_05`) & `E6` (`TRACE_PUBLIC_ARTICLES` + `CHECK_SAME_NAME_BUSINESS`), 3-verdict Hypothesis Board (`H1` REFUTED, `H2` SUPPORTED + `19:14` before `19:22` chronology, `H3` INSUFFICIENT + `H3_SINGLE_SOURCE` callout), player-paced `ACT3` (`BEAT_1`, `BEAT_2`, `DECISION`, `OUTCOME`) with `attentionActive` easing, `ACT4` preview isolation, `active` (no `.run` property).
  - [ ] 1.3 Define Case #02 Zod schema, structural data, and cross-reference validator
    - Covers: `C2-R2.1`, `C2-R2.2`, `C2-R2.3`
    - Owns: `src/cases/case02Schema.ts`, `src/cases/validateCase02.ts`, `src/cases/case-02.ts`, `src/cases/index.ts`
    - Details: `lossAmountUsd: 48500`, `outgoingCallTime: '19:14'`, `remoteSessionTime: '19:22'`, `E1`–`E6`, `H1`–`H3`, 3 POV choices, FTC HTTPS URL, full locale coverage check.
  - [ ] 1.4 Author Case #02 VI/EN dictionaries and wire into `t()`
    - Covers: `C2-R2.5`, `C2-R2.6`, `C2-R3.9`, `C2-R6.1`–`C2-R6.5`
    - Owns: `src/locales/case02.vi.ts`, `src/locales/case02.en.ts`, `src/locales/ui.ts`
    - Details: full bilingual copy from `docs/story/CASE_02_THE_OTHER_END.md`, `"Tư liệu mô phỏng"` / `"Simulated dossier material"` labels, `"Theo thông báo..."` / `"According to the announcement..."`, `$48,500` historical disclaimers, `"Identity unverified"`, 3-step rule card, `caseSelect.case03ComingSoonNotice`.
  - [ ] 1.5 Write Case #02 engine unit tests, fast-check properties (`C2-P1`–`C2-P10`), schema tests, and locale tests
    - Covers: `C2-R7.1`–`C2-R7.10`
    - Owns: `src/engine/case02/engine.test.ts`, `src/engine/case02/props.test.ts`, `src/cases/case-02.test.ts`, `src/locales/case02.test.ts`

### M2 — Dual-Case Selection, Composition Root & App Routing

- [ ] 2. Wire dual-case catalog and Case #02 lifecycle into `src/app/` and `CaseSelect`
  - [ ] 2.1 Compose `case02Store` in `src/app/compose.ts` alongside `store` (Case #01)
    - Covers: `C2-R1.1`–`C2-R1.5`, `C2-R2.3`
    - Owns: `src/app/compose.ts`, `src/app/compose.test.ts`
  - [ ] 2.2 Update `CaseSelect.tsx` and `App.tsx` to unlock `case_02` and gate `case_03` behind `case01Finished || case02Finished`
    - Covers: `C2-R1.1`–`C2-R1.5`
    - Owns: `src/ui/screens/CaseSelect.tsx`, `src/ui/screens/CaseSelect.test.tsx`, `src/app/App.tsx`, `src/app/App.test.tsx`
    - Details: `case_01_dem_xe_so` and `case_02` both `UNLOCKED`; `case_03` `LOCKED` until either finishes, then `COMING_SOON` showing `caseSelect.case03ComingSoonNotice`; active-case routing switches cleanly between Case #01 and Case #02 without leaking state.

### M3 — Case #02 Investigation Room (`ACT1`) & Overlays

- [ ] 3. Implement Case #02 `ACT1` 3D props, HUD, Journal, and interactive overlays
  - [ ] 3.1 Render Case #02 `ACT1` room props (`OBJ_01`–`OBJ_05`, pinboard `OBJ_06`, decorative family photo) and bind targeting/interactions to `case02Store`
    - Covers: `C2-R3.1`, `C2-R3.2`, `C2-R3.10`
    - Owns: `src/world/` Case #02 prop layout/markers, Case #02 HUD/Journal bindings
  - [ ] 3.2 Implement Case #02 `OBJ_01`–`OBJ_05` overlays (`src/ui/case02/`):
    - `OBJ_01`: Teacher's notebook (`"Daniel — Westbridge Support"`) -> `CHECK_NOTEBOOK_ENTRY`
    - `OBJ_02`: Redacted invoices & statements (`$48,500 USD`) -> `INSPECT_INVOICES`
    - `OBJ_03`: Decorative Margaret & Emily family photo (non-gating)
    - `OBJ_04`: 4-tab Computer Browser (`"Tư liệu mô phỏng"` / `"Simulated dossier material"` badge on every tab): Tab 1 alert article (`E1`), Tab 2 security log & official guide (`E2`), Session Log tab (`19:22`, `E4`), Tab 3 public search (`TRACE_PUBLIC_ARTICLES` + `CHECK_SAME_NAME_BUSINESS` -> `E6`)
    - `OBJ_05`: Phone outgoing call log (`19:14`, no PIN) -> `CHECK_OUTGOING_CALL`
    - Covers: `C2-R3.3`–`C2-R3.10`
    - Owns: `src/ui/case02/` ACT1 overlay components + Vitest tests

### M4 — Case #02 Hypothesis Board (`ACT2`), Margaret POV (`ACT3`) & Notebook Debrief (`ACT4`)

- [ ] 4. Implement `ACT2`, `ACT3`, and `ACT4` screens for Case #02
  - [ ] 4.1 Implement `ACT2` 3-verdict Hypothesis Board (`H1` REFUTED, `H2` SUPPORTED + chronology, `H3` INSUFFICIENT) with `H3_SINGLE_SOURCE` callout, 5-step timeline, and Reconstruct button
    - Covers: `C2-R4.1`–`C2-R4.6`
    - Owns: `src/ui/case02/HypothesisBoard.tsx` + tests
  - [ ] 4.2 Implement `ACT3` Margaret POV Reconstruction (`BEAT_1` 19:12, `BEAT_2` 19:13 + `$48,500` disclaimer, `DECISION` 19:14 with NO countdown and 3 choices, `OUTCOME` in-place reaction + 1-sentence explanation + `attentionActive` easing + `Reduce_Effects` support)
    - Covers: `C2-R5.1`–`C2-R5.5`
    - Owns: `src/ui/case02/MargaretReconstruction.tsx` + tests
  - [ ] 4.3 Implement `ACT4` The Notebook Debrief: investigator note (`"Identity unverified"`), Margaret & Emily lines, 3 summary rows, inline hypothetical POV preview, 3-step Rule Card PNG export, verified FTC link, and replay/board navigation
    - Covers: `C2-R6.1`–`C2-R6.6`
    - Owns: `src/ui/case02/NotebookDebrief.tsx` + tests

### M5 — Verification, E2E Journeys & Case #01 Regression

- [ ] 5. Verify full-stack build, Playwright journeys, and Case #01 regression
  - [ ] 5.1 Add Playwright E2E tests covering Case #02 end-to-end (`CASE_SELECT` -> `ACT1` `E1`–`E6` -> `ACT2` `H3` callout + `H2` chronology + timeline -> `ACT3` POV choice -> `ACT4` Debrief + FTC link + `case_03` `COMING_SOON`) in VI and EN
    - Covers: `C2-R1.1`–`C2-R6.6`
    - Owns: `tests/e2e/case-02.spec.ts`
  - [ ] 5.2 Run all repository gates (`typecheck`, `test`, `lint`, `build`, `test:e2e`) and confirm zero Case #01 regressions
    - Covers: `C2-R1.6`
