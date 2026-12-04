# Requirements Document — `case-02-the-other-end`

## Introduction

`case-02-the-other-end` specifies the pure deterministic state engine (`src/engine/case02/`), structural case dataset and Zod schema (`src/cases/case02Schema.ts`, `src/cases/validateCase02.ts`, `src/cases/case-02.ts`), bilingual forensic locale dictionaries (`src/locales/case02.en.ts`, `src/locales/case02.vi.ts`, `src/locales/ui.ts`), and dual-store composition bridge (`src/app/case02Bridge.ts`, `src/app/compose.ts`) for **"Case #02: The Other End"** (*Hồ sơ #02 — Đầu dây bên kia*).

Each requirement states either what the player observes or what a read-only Selector exposes to the 3D Study-Parlor (`src/world/case02/`), the timed Rewind/POV presentation layer (`src/presentation/case02/`), and the 2D multi-app forensic screens (`src/ui/case02/`). World, Presentation, and UI render engine state and events; they hold zero investigation, deduction, scare-unlock, or epistemic-review rules.

**Sources.**
1. Canonical case brief: [`docs/story/CASE_02_THE_OTHER_END.md`](../../../docs/story/CASE_02_THE_OTHER_END.md).
2. Expanded authoritative scripts: [`docs/story/case-02-the-other-end.md`](../../../docs/story/case-02-the-other-end.md) (EN) and [`docs/story/case-02-the-other-end.vi.md`](../../../docs/story/case-02-the-other-end.vi.md) (VI), sections 1–11.
3. Workspace steering & governance: `.kiro/steering/{product,tech,structure,visual-direction}.md`, `AGENTS.md`, and the Case #01 engine baseline [`.kiro/specs/case-engine/requirements.md`](../case-engine/requirements.md).

**IDs.** Acceptance criteria use stable `R<requirement>.<item>` IDs (for example `R8.3`). Correctness properties use `P1`–`P22`. Architectural decisions recorded at the end of this document use `DD-1`–`DD-12`.

**Time & Presentation Seam.** Consistent with `tech.md` and `case-engine`, zero rules inside `src/engine/case02/**` read elapsed time, system clocks, `Date`, timers, or `Math.random`. Timed audio-visual sequences—such as the `20:45 -> 19:12` tape-seek blackout rewind (`C2_SCARE_06`), phantom cursor twitches (`C2_SCARE_01`), Privacy Curtain replay (`C2_SCARE_02`), and `ACT3` beat reveal pacing—are Presentation_Effects owned by `.kiro/specs/case-02-investigation-study/` and `.kiro/specs/case-02-rewind-and-notebook/`. When the `ACT3` `19:14` decision UI finishes revealing all three verification options, it reports readiness via an explicit Action (`REPORT_CASE02_DECISION_PRESENTED`, `R11.4`), never via a clock read inside the engine.

**Content, Simulated Dossier Badging, & Non-Stereotyping Framing.**
- `Case02_Data` holds structural, machine-readable identifiers, timestamps, dollar amounts, evidence-to-object mappings, hypothesis verification rules, `POV_Choice` definitions, and the verified official FTC HTTPS URL (`R1.1`). All player-facing strings live in `src/locales/case02.{en,vi}.ts` and are exposed by the engine solely as language-neutral `Text_Key`s (`R2.8`, `Requirement 18`).
- Every simulated browser tab, HTML DOM inspector, OS Event Viewer, remote-session audit log, public search diff, business registry lookup, and bank/invoice document key carries an explicit `"Simulated dossier material"` / `"Tư liệu mô phỏng"` badge (`R18.6`).
- Psychological horror in Case #02 arises strictly from **remote-access sanctuary intrusion, screen-masking ("Privacy Curtain"), and epistemic uncertainty**—never from stereotyping. Zero locale strings, hints, or deduction rules treat a voice, an accent, a nationality, a country name, or a person's face/photo as proof of guilt (`R18.7`).

**Boundaries & Companion Specifications (4-Spec Architecture).**
- **This spec (`case-02-the-other-end`)** owns `src/engine/case02/**`, `src/cases/{case02Schema,validateCase02,case-02}.ts`, `src/locales/case02.{en,vi}.ts`, `src/locales/ui.ts`, and `src/app/{case02Bridge,compose}.ts`.
- **[`.kiro/specs/case-02-investigation-study/`](../case-02-investigation-study/requirements.md)** owns the `7.6 m × 8.4 m × 3.05 m` 3D Study-Parlor layout/rig/targeting/penlight/scares (`src/world/case02/`), the 5 interactive forensic overlays (`BrowserDevToolsInspector`, `TimelineSyncComparator`, `SourceDiffTracer`, `CrossMatchWidget`, `DocumentForensicsLighttable`), `Case02Board` (`ACT2`), `App.tsx` mounting, and `tests/e2e/helpers/virtualPointerLock.ts`.
- **[`.kiro/specs/case-02-rewind-and-notebook/`](../case-02-rewind-and-notebook/requirements.md)** owns the pure timed sequencer (`src/presentation/case02/`), `C2_SCARE_06` `20:45 -> 19:12` tape-seek rewind, `ACT3` 4-beat Margaret POV screens, procedural WebAudio synthesis (`src/app/case02Sound.ts`), `ACT4` *The Notebook* debrief UI, and `1080×1920` Dark-Archival PNG Rule Card export.
- **[`.kiro/specs/case-02-environment-art/`](../case-02-environment-art/requirements.md)** owns the 18-material Mulberry32 `THREE.DataTexture` PBR library, curved/articulated parametric 3D study props (`src/world/case02/art/`), 5 bespoke narrative/forensic SVG illustrations (`src/ui/case02/art/`), and the 20-shot WebGL `perfProbe` capture suite.
- **Zero Case #01 Regression & Zero OS Mouse Lock:** Case #01 engine, data, locales, 3D room, and 38 property tests remain 100% untouched (`R4.9`). All tests in this spec run in Node (`vitest`); all companion Playwright specs run strictly in `chromium-headless` with `virtualPointerLock.ts` (never `--headed` and never invoking Win32 cursor lock).

**Out of Scope.** 3D Study-Parlor geometry, camera movement, `OBJ_01`–`OBJ_06` raycast targeting, virtual/DOM Pointer Lock, and `InvestigatorPenlightRig` (`case-02-investigation-study`); procedural PBR `DataTexture` synthesis, parametric 3D furniture meshes, and inline `<svg>` illustrations (`case-02-environment-art`); rendering of the HUD, Windows 11 multi-app desktop, portrait smartphone, catenary-yarn Corkboard, Pause Menu, and Restart Confirmation modal (`case-02-investigation-study`); timed sequencer playback, `C2_SCARE_01`–`C2_SCARE_06` audio-visual enactments and `Reduce_Effects` attenuation, `Case02ChoiceGate` `450 ms` input-readiness pacing, procedural WebAudio synthesis, `ACT4` *The Notebook* layout, and `1080×1920` Canvas 2D PNG Rule Card rendering (`case-02-rewind-and-notebook`); pause presentation (pausing alters zero engine rules because zero engine rules depend on elapsed time); and any network, telemetry, LLM, or Case #03 gameplay implementation.

---

## Glossary

- **Case02_Engine**: Plain-TypeScript module in `src/engine/case02/` comprising `createCase02Engine`, `dispatchCase02`, `createCase02Store`, read-only Selectors, 4-tier hint logic, 4-pillar epistemic review derivation, and `requiredCase02TextKeys`.
- **createCase02Engine**: Entry point accepting a `Case02ValidationResult` and returning either `{ ok: true, state }` (with `language: 'EN'` default and `active` in `'IDLE'`) or `{ ok: false, error: { kind: 'INVALID_CASE_DATA', issues } }`.
- **Case02_Data**: Structural, text-free Case #02 definition in `src/cases/case-02.ts`: `caseId` (`'case_02'`), `presentTime` (`'20:45'`), `preCallStartTime` (`'19:12'`), `outgoingCallTime` (`'19:14'`), `outgoingCallDuration` (`'26m 18s'`), `remoteSessionTime` (`'19:22'`), `remoteSessionExactTime` (`'19:22:08'`), `fraudAlertSmsTime` (`'19:52'`), `emilyCallTime` (`'19:58'`), `lossAmountUsd` (`48500`), `wireTransfers` (`WIRE_01` `19:31` `$24,000` + `WIRE_02` `19:39` `$24,500`), `evidences` (`E1`–`E6`), `hypotheses` (`H1`–`H3`), `povChoices` (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`), and `ftcResourceUrl`.
- **Case02_Schema**: Zod 4 schema (`src/cases/case02Schema.ts`) plus cross-reference and bilingual locale validator (`src/cases/validateCase02.ts`).
- **Case02_State**: Root immutable state `{ prefs, nextRunId, caseData, active }`. The active run slice is named `active`—**never** `run`—so every consumer in `src/ui/**` and `src/world/**` satisfies `src/ui/selectors-only.test.ts`.
- **Case02_Active_State**: All per-run facts for the current Case #02 attempt (`runId`, `nextSeq`, `phase`, `Inspection_Marks`, `collectedEvidence`, `solvedHypotheses`, deduction counters/flags, `playedScares`, `hintCount`, `currentHint`, `act3Step`, `decisionPresented`, `primaryPovChoice`, `attentionActive`, `debriefPreviewChoice`, `restartConfirmationVisible`).
- **Case02_Preferences**: Session-scoped `{ language: 'VI' | 'EN', reduceEffects: boolean, case02Finished: boolean }`, initialized to `{ language: 'EN', reduceEffects: false, case02Finished: false }`.
- **Case02_Lifecycle_Phase**: `'IDLE' | 'CASE_BRIEFING' | 'ACT1' | 'ACT2' | 'ACT3' | 'ACT4'`. (`'IDLE'` means Case #02 is inactive while shared `START_MENU`, `CASE_SELECT`, or Case #01 owns the viewport.)
- **Case02_Engine_Phase**: Projection `'CASE_SELECT' | 'CASE_BRIEFING' | 'ACT1' | 'ACT2' | 'ACT3' | 'ACT4'` exposed by `getCase02EnginePhase` for `Case02_Bridge_Store` compatibility with shared `InteractionChannel`, `inputGate`, and `PauseMenu`.
- **Case02_Store**: Minimal framework-free reactive store (`getState`, `dispatch`, `subscribe`, `subscribeEvents`) in `src/engine/case02/store.ts`.
- **Case02_Bridge_Store**: Adapter in `src/app/case02Bridge.ts` projecting `Case02_Store` into an `EngineStore` interface for shared pause/restart/settings/overlay utilities.
- **Run_Identity (`runId`)**: Monotonically increasing integer (`1000`, `1001`, ...) uniquely identifying each Case #02 Run within a browser session and stamped on every `Case02Event`.
- **Fresh_Active_Run**: Clean `Case02_Active_State` created at game load (`phase = 'IDLE', runId = 1000`) or on any Restart/Exit (`runId = nextRunId++`), with all marks, clues, hypotheses, scares, hints, and choices reset.
- **Inspection_Marks**: Granular `ACT1` sub-evidence facts driving the 5 forensic tools and exposed via `getCase02InspectionMarks(state)` so reopened overlays preserve checkmarks without reading state fields directly:
  - `e1AlertTabOpened`: Hijacked *Ohio Daily Digest* tab inspected on `OBJ_04`.
  - `e1DomFlags`: Canonical subset of `['NEWS_ARTICLE_ORIGIN', 'MODAL_ONMOUSELEAVE_TRAP']` flagged in `BrowserDevToolsInspector` (`OBJ_04`).
  - `e2SecurityCompared`: OS Event Viewer (`19:00`–`19:30`: `0` system threats) checked in `TimelineSyncComparator` (`OBJ_04`).
  - `e2GuideChecked`: Bookmarked Official Support Guide checked on `OBJ_04`.
  - `notebookChecked`: Spiral Teacher's Planner entry `"Daniel — Westbridge Support"` checked on `OBJ_01`.
  - `callLogChecked`: Portrait Phone `19:14` (`26m 18s`) outgoing call to `+1 (800) 555-0194` checked on `OBJ_05`.
  - `e4SessionInspected`: `19:22:08` Remote Support Session Audit + Privacy Curtain file-access log (`Retirement_403b.pdf`, `CountyBank_Wire.pdf`) inspected on `OBJ_04`.
  - `e5InvoicesMatched`: `$48,500 USD` wire receipts (`19:31` `$24,000` + `19:39` `$24,500`) matched against unauthenticated `"Westbridge Support"` invoice in `DocumentForensicsLighttable` (`OBJ_02`).
  - `articleSourceTraced`: Shared `"According to the announcement…"` / `"Theo thông báo…"` press-release clause traced across both articles in `SourceDiffTracer` (`OBJ_04`).
  - `sameNameChecked`: Unlinked dissolved `"Westbridge Support LLC"` registry record checked on `OBJ_04`.
- **Evidence_Card (`E1`–`E6`)**: One of the six canonical dossier items collected in `ACT1`, each carrying a `title` and `summary` `Text_Key`.
- **Psychological_Cyber_Scare (`C2_SCARE_01`–`C2_SCARE_06`)**: Six deterministic, once-per-run `Case02Event`s (`kind: 'C2_SCARE'`) emitted at pivotal cyber-intrusion discoveries (`Requirement 7`).
- **Hypothesis_Card (`H1`–`H3`)**: One of the three claims evaluated on the `ACT2` Corkboard (`H1` origin of alert, `H2` sequence of call and remote session, `H3` caller identity and location in India).
- **Verdict**: One of `'REFUTED'` (*Bác bỏ*), `'SUPPORTED'` (*Có căn cứ*), or `'INSUFFICIENT'` (*Chưa đủ căn cứ*).
- **Chronology_Order**: Two-slot ordering `[earlier, later]` required to solve `H2` (`['E3', 'E4']`, placing the `19:14` outgoing call before the `19:22` remote session).
- **H3_Single_Source_Callout**: Non-punitive educational callout triggered when the player submits `H3` with `verdict: 'SUPPORTED'`, spotlighting `"According to the announcement…"` / `"Theo thông báo…"` while keeping all collected clues and solved hypotheses intact.
- **Causal_Timeline**: Five-step chronological reconstruction (`case02.timeline.1`..`5`) revealed on the `ACT2` board once `H1`, `H2`, and `H3` are all solved.
- **Hint_Tier**: Four-tier progressive assistant nudge (`AREA`, `HYPOTHESIS_QUESTION`, `HYPOTHESIS_PAIR_HIGHLIGHT`, `HYPOTHESIS_FULL_GUIDE`, plus `RECONSTRUCT_POINTER` once all 3 hypotheses are solved).
- **Act3_Step**: Four-beat player-paced sequence in `ACT3`: `'BEAT_1'` (`19:12` pop-up hijack), `'BEAT_2'` (`19:13` competing anchors), `'DECISION'` (`19:14` choice gate), and `'OUTCOME'` (`19:14` enacted consequence).
- **Decision_Presented (`decisionPresented`)**: Per-run boolean recorded via `REPORT_CASE02_DECISION_PRESENTED` while `act3Step === 'DECISION'` and `primaryPovChoice === null`, enabling the three `POV_Choice` controls cleanly without carryover clicks.
- **POV_Choice**: One of `'CALL_POPUP'`, `'BOOKMARKED_SUPPORT'`, or `'CALL_EMILY'` at `19:14`.
- **Historical_Record_Disclaimer**: Persistent notice in `ACT3` and `ACT4` stating that testing choices at `19:14` never erases or promises recovery of the `$48,500` loss recorded in Margaret's original dossier.
- **Case02_Pillar_Review (`Case02PillarReview`)**: Case #02's dedicated 4-pillar epistemic review in `ACT4` (`originVerification`, `sequenceReconstruction`, `sourceIndependence`, `epistemicRestraint`), each graded `'NEEDS_ATTENTION' | 'VERIFIED' | 'EXEMPLARY'` from `Epistemic_Facts` with zero Case #01 `scoreDelta` or skill formulas.
- **Epistemic_Facts**: Derived read-only projection of `Case02_Active_State` (`h1WrongAttempts`, `h2ChronologyReversed`, `h2WrongAttempts`, `h3SingleSourceTriggered`, `h3WrongAttempts`, `primaryPovChoice`) feeding `Case02_Pillar_Review`.
- **Inline_1914_Simulator**: Read-only `ACT4` preview (`PREVIEW_CASE02_DEBRIEF_CHOICE`) allowing the player to inspect the two unchosen `19:14` paths without altering `primaryPovChoice` or `Case02_Pillar_Review`.
- **Unavailable_Result**: Fixed out-of-phase return value (`null`, `false`, or `[]`) defined per Selector (`Requirement 16`).

---

## Requirements

### Requirement 1: Case #02 structural dataset, Zod schema, and cross-reference validation

**User Story:** As a case author and maintainer, I want Case #02's machine-readable structure and bilingual locales validated at startup before any store is created, so that malformed IDs, mismatched timestamps/wire sums, bad URLs, or missing translations fail fast with exact field paths.

#### Acceptance Criteria

1. `R1.1` THE `Case02_Data` (`src/cases/case-02.ts`) SHALL contain structural fields only—`caseId` (`'case_02'`), optional `devTitle`, `presentTime` (`'20:45'`), `preCallStartTime` (`'19:12'`), `outgoingCallTime` (`'19:14'`), `outgoingCallDuration` (`'26m 18s'`), `remoteSessionTime` (`'19:22'`), `remoteSessionExactTime` (`'19:22:08'`), `fraudAlertSmsTime` (`'19:52'`), `emilyCallTime` (`'19:58'`), `lossAmountUsd` (`48500`), `wireTransfers` (`[{ id: 'WIRE_01', time: '19:31', amountUsd: 24000 }, { id: 'WIRE_02', time: '19:39', amountUsd: 24500 }]`), `evidences` (`E1`–`E6` with `sourceObjects`, `forensicTool`, `pillarTag`), `hypotheses` (`H1`–`H3`), `povChoices` (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`), and `ftcResourceUrl`—and SHALL store zero player-facing prose (illustrative `roomBoundsMeters` / `requiredMarks` / `scareEvents` in §11 are documentation metadata owned by their respective World/Reducer specs).
2. `R1.2` WHEN `validateCase02Data(case02, { vi: case02Vi, en: case02En })` runs on production data and locales, THE `Case02_Schema` SHALL return `{ ok: true, data }`.
3. `R1.3` IF `caseId !== 'case_02'`, `lossAmountUsd !== 48500`, the sum of `wireTransfers[*].amountUsd` does not equal `lossAmountUsd`, `wireTransfers` are not strictly ascending in `HH:MM` after `remoteSessionTime` (`'19:22'`), or `preCallStartTime` (`'19:12'`) < `outgoingCallTime` (`'19:14'`) < `remoteSessionTime` (`'19:22'`) < `wireTransfers[0].time` (`'19:31'`) < `wireTransfers[1].time` (`'19:39'`) < `fraudAlertSmsTime` (`'19:52'`) < `emilyCallTime` (`'19:58'`) < `presentTime` (`'20:45'`) fails to hold strictly, THEN `validateCase02Data` SHALL reject the data naming the offending field path.
4. `R1.4` IF `evidences` does not contain each of `'E1'`..`'E6'` exactly once in order, or lists a `sourceObjects` entry outside `'OBJ_01' | 'OBJ_02' | 'OBJ_04' | 'OBJ_05'` (`'OBJ_03'` decorative mantel and `'OBJ_06'` board are forbidden), or lists duplicate `sourceObjects`, or carries an invalid `forensicTool` / `pillarTag`, THEN `validateCase02Data` SHALL reject the data naming the offending path.
5. `R1.5` IF `hypotheses` does not contain each of `'H1'`, `'H2'`, `'H3'` exactly once with expected verdicts `H1 -> 'REFUTED'` (`['E1','E2']`), `H2 -> 'SUPPORTED'` (`['E3','E4']`, `expectedChronology: ['E3','E4']`), and `H3 -> 'INSUFFICIENT'` (`['E5','E6']`), or if two hypotheses share the same `requiredEvidence` set, or if `expectedChronology` appears when `requiresChronology` is `false` (or is missing/outside `requiredEvidence` when `requiresChronology` is `true`), THEN `validateCase02Data` SHALL reject the data naming the offending path.
6. `R1.6` IF `povChoices` does not contain `'CALL_POPUP'` (`easesAttention: false`), `'BOOKMARKED_SUPPORT'` (`easesAttention: true`), and `'CALL_EMILY'` (`easesAttention: true`) each once, THEN `validateCase02Data` SHALL reject the data naming `povChoices`.
7. `R1.7` IF `ftcResourceUrl` is not a valid absolute `https://` URL equal to `'https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams'`, THEN `validateCase02Data` SHALL reject the data naming `ftcResourceUrl`.
8. `R1.8` IF any `Text_Key` in `requiredCase02TextKeys(data)` is missing in `'VI'` or `'EN'`, is empty/whitespace-only, is not NFC-normalized, or contains whole-word placeholder markers (`TODO`, `TODOs`, `TODO_fix`, `TODO1`, or `lorem ipsum`—allowing ordinary words like `Mastodon` or `dolorem ipsum`), THEN `validateCase02Data` SHALL reject the locales naming `<lang>:<key>`.
9. `R1.9` FOR ALL accepted `Case02_Data` values, `validateCase02Data(JSON.parse(JSON.stringify(data)), locales)` SHALL succeed and produce a value deeply equal to `data` (JSON round-trip).
10. `R1.10` IF `createCase02Engine` receives `{ ok: false, issues }`, THEN IT SHALL return `{ ok: false, error: { kind: 'INVALID_CASE_DATA', issues } }` and create no `Case02_State`.

---

### Requirement 2: Pure deterministic reducer, module boundaries, and zero-`.run` AST safety

**User Story:** As an engine and UI developer, I want Case #02's state managed by one pure, total, deterministic reducer that passes every ESLint and AST boundary gate in the repository, so every bug or sequence is reproducible in Node.

#### Acceptance Criteria

1. `R2.1` THE `Case02_Engine` SHALL hold `prefs`, `nextRunId`, a deep-frozen copy of `caseData`, and `active` (`Case02_Active_State`) inside `Case02_State` as the single source of Case #02 truth.
2. `R2.2` THE `Case02_Engine` SHALL mutate nothing in place and SHALL advance `Case02_State` exclusively via `dispatchCase02(state, action): { state: Case02State; events: Case02Event[] }`.
3. `R2.3` WHEN `dispatchCase02` receives an action invalid in `state.active.phase`, blocked by `restartConfirmationVisible`, naming an unknown ID (including any unknown entry in `SUBMIT_HYPOTHESIS.evidenceIds` or non-`null` `chronology` checked before deduplication), or repeating an already-recorded inspection mark / preference value, THE `Case02_Engine` SHALL return the exact input `state` reference (`Object.is(next, state) === true`) and `events: []`.
4. `R2.4` WHEN two engines initialized from the same `Case02ValidationResult` and equal `Case02_Preferences` process the same `Case02Action` sequence, `dispatchCase02` SHALL produce deeply equal `Case02_State` snapshots (including `runId` and `nextSeq`) and deeply equal `Case02Event` arrays (including `{ runId, seq }`).
5. `R2.5` THE `Case02_Engine` SHALL compute every state transition, scare emission, hint, and pillar grade solely from `caseData`, `state`, and `action`, without reading any clock, timer, or random source.
6. `R2.6` EVERY `Case02Event` emitted during a Run SHALL carry `id: { runId: state.active.runId, seq }` where `seq` starts at `0` on each `Fresh_Active_Run` and increments by `1` per emitted event.
7. `R2.7` PRODUCTION files under `src/engine/case02/**` (excluding `*.test.ts` and `__fixtures__/**`) SHALL import zero modules from `react`, `react-dom`, `three`, `@react-three/*`, Node built-ins, `src/cases`, `src/locales`, `src/interaction`, `src/presentation`, `src/world`, `src/ui`, or `src/app`, and SHALL reference zero DOM, timer, `Date`, `performance`, or `Math.random` globals (`eslint.config.js` `engineBoundary`).
8. `R2.8` `Case02_State` SHALL hold zero localized text and SHALL expose all player-facing strings solely as `Text_Key`s.
9. `R2.9` NO type, interface, state slice, action, event, or selector return object in `src/engine/case02/**` SHALL define a property named `run`, guaranteeing 100% compliance with `src/ui/selectors-only.test.ts`.

---

### Requirement 3: Preferences, EN-default fresh session, and live `VI`/`EN` & `Reduce_Effects` sync

**User Story:** As a player in English or Vietnamese (with or without `Reduce effects`), I want fresh sessions to start in `'EN'` and switch language or effect intensity live at any moment without altering my investigation or emitted events.

#### Acceptance Criteria

1. `R3.1` WHEN `createCase02Engine` initializes a fresh session, `state.prefs` SHALL equal `{ language: 'EN', reduceEffects: false, case02Finished: false }`, `state.nextRunId` SHALL equal `1001`, and `state.active` SHALL equal `freshCase02Active('IDLE', 1000)`.
2. `R3.2` WHEN `SET_CASE02_LANGUAGE` (`'VI' | 'EN'`) or `SET_CASE02_REDUCE_EFFECTS` (`boolean`) is dispatched in any `Case02_Lifecycle_Phase` (including while `restartConfirmationVisible === true`), THE `Case02_Engine` SHALL update `state.prefs` only, keep `state.active` reference-identical (`Object.is`), and emit `[]`.
3. `R3.3` IF `SET_CASE02_LANGUAGE` carries a value outside `'VI' | 'EN'` or equal to `state.prefs.language`, or `SET_CASE02_REDUCE_EFFECTS` equals `state.prefs.reduceEffects`, THEN `dispatchCase02` SHALL return `state` unchanged.
4. `R3.4` WHERE `state.prefs.reduceEffects` is `true`, `dispatchCase02` SHALL emit the exact same `Case02Event`s (identical count, `kind`, `scare`/`evidenceId`, and `{ runId, seq }`) as when `reduceEffects` is `false`, leaving visual/audio attenuation strictly to World, Presentation, and UI.
5. `R3.5` WHEN `PROCEED_TO_CASE02_DEBRIEF` transitions `active.phase` from `'ACT3'` to `'ACT4'`, THE `Case02_Engine` SHALL latch `state.prefs.case02Finished = true` for the remainder of the session.
6. `R3.6` WHEN any Restart or Exit (`CONFIRM_CASE02_RESTART`, `RESTART_CASE02_PLAY_AGAIN`, `EXIT_CASE_02_TO_BOARD`) runs, `state.prefs` (`language`, `reduceEffects`, `case02Finished`) SHALL remain unchanged.

---

### Requirement 4: Case catalog unlock rules, lifecycle phase machine, and strict Case #01 isolation

**User Story:** As a player at the case board, I want both Case #01 and Case #02 playable from session start, Case #03 promoted to "Coming Soon" once either case finishes, and zero state bleed between Ms. Lan's case and Margaret's case.

#### Acceptance Criteria

1. `R4.1` WHILE shared `Phase` is `'CASE_SELECT'` with `case02Store` wired, both `case_01_dem_xe_so` and `case_02` SHALL be exposed as `'UNLOCKED'` from session start.
2. `R4.2` WHILE `!case01Finished && !case02Finished`, `case_03` SHALL be exposed as `'LOCKED'` and selecting `case_03` SHALL be a no-op on both stores.
3. `R4.3` WHILE `case01Finished || case02Finished`, `case_03` SHALL be exposed as `'COMING_SOON'` and selecting `case_03` SHALL display `caseSelect.case03ComingSoonNotice` (dismissible via button or `Escape`).
4. `R4.4` Case #01's internal `getCaseCatalog` / `getCaseStatus` (`src/engine/selectors.ts`, `p29-case-status.test.ts`) SHALL remain completely untouched when queried directly without `case02Store`.
5. `R4.5` `SELECT_CASE_02` in `'IDLE'` SHALL move `active.phase` to `'CASE_BRIEFING'`.
6. `R4.6` `ACCEPT_CASE_02` in `'CASE_BRIEFING'` SHALL move `active.phase` to `'ACT1'`.
7. `R4.7` `OPEN_CASE02_BOARD` in `'ACT1'` SHALL move `active.phase` to `'ACT2'`; `CLOSE_CASE02_BOARD` in `'ACT2'` SHALL move `active.phase` back to `'ACT1'`.
8. `R4.8` `active.phase` SHALL transition ONLY along the 11 allowed edges: `IDLE -> CASE_BRIEFING` (`SELECT_CASE_02`), `CASE_BRIEFING -> ACT1` (`ACCEPT_CASE_02`), `ACT1 -> ACT2` (`OPEN_CASE02_BOARD`), `ACT2 -> ACT1` (`CLOSE_CASE02_BOARD`), `ACT2 -> ACT3` (`PRESS_CASE02_RECONSTRUCT`), `ACT3 -> ACT4` (`PROCEED_TO_CASE02_DEBRIEF`), `CASE_BRIEFING -> IDLE` (`EXIT_CASE_02_TO_BOARD`), `ACT4 -> IDLE` (`EXIT_CASE_02_TO_BOARD`), `ACT4 -> CASE_BRIEFING` (`RESTART_CASE02_PLAY_AGAIN`), and `ACT1 | ACT2 | ACT3 -> CASE_BRIEFING` (`CONFIRM_CASE02_RESTART`).
9. `R4.9` DISPATCHING any sequence of `Case02Action`s on `case02Store` (aside from synchronized `language`/`reduceEffects` preferences) SHALL leave Case #01's `store.getState().run` (`collectedClues`, `solvedConclusions`, `phoneUnlocked`, `pinKnown`, `trap`, `mistakenTransfer`, `finalChoice`, `emittedScares`) 100% unchanged, and Case #02 SHALL contain zero references to PIN `2009`, `TRAP_01`, `CLUE_01`–`CLUE_07`, `DED_01`–`DED_03`, or Ms. Lan's 5-skill `scoreDelta` scoring.

---

### Requirement 5: HUD header, 6-stage objective progression, clock labels (`20:45` / `19:12`–`19:14`), and Journal

**User Story:** As an investigator in Margaret's study, I want the HUD to reflect my current stage, open investigative question, `20:45` vs `19:12`–`19:14` clock, and `X/6` evidence journal accurately at every step.

Stage resolution (`ACT1`–`ACT3`) picks the **highest-priority matching row** (last row below whose condition holds in `ACT1`/`ACT2`; `ACT3` rows in `ACT3`):

| Priority | Stage ID | Condition |
|---|---|---|
| 1 | `'investigate'` | `phase` is `'ACT1'` or `'ACT2'` |
| 2 | `'matchCall'` | `phase` is `'ACT1'` or `'ACT2'` and `notebookChecked !== callLogChecked` (one half of `E3` checked) |
| 3 | `'deduce'` | `phase` is `'ACT1'` or `'ACT2'` and `collectedEvidence.length === 6` |
| 4 | `'reconstruct'` | `phase` is `'ACT1'` or `'ACT2'`, `solvedHypotheses.length === 3`, and `!rewindHappened` |
| 5 | `'flashback'` | `phase === 'ACT3'` and `act3Step` is `'BEAT_1'` or `'BEAT_2'` |
| 6 | `'decision'` | `phase === 'ACT3'` and `act3Step` is `'DECISION'` or `'OUTCOME'` |

#### Acceptance Criteria

1. `R5.1` WHILE `active.phase` is `'ACT1'` or `'ACT2'`, `getCase02HudHeader(state)` SHALL return `{ caseTitleKey: 'case02.case.title', locationKey: 'case02.hud.location', foundCount: active.collectedEvidence.length, totalCount: 6, counterKey: 'case02.hud.evidenceCounter' }`, and `null` in every other phase.
2. `R5.2` WHILE `active.phase` is `'ACT1'`, `'ACT2'`, or `'ACT3'`, `getCase02Stage(state)` SHALL return `{ stage, objectiveKey: 'case02.hud.stage.<stage>.objective', questionKey: 'case02.hud.stage.<stage>.question' }` per the Stage table above, and `null` outside `'ACT1'`–`'ACT3'`.
3. `R5.3` `getCase02ClockKey(state)` SHALL return `'case02.clock.present'` (`20:45`) in `'ACT1'` and `'ACT2'`, `'case02.clock.beat1'` (`19:12`) in `'ACT3'` `'BEAT_1'`, `'case02.clock.beat2'` (`19:13`) in `'ACT3'` `'BEAT_2'`, `'case02.clock.decision'` (`19:14`) in `'ACT3'` `'DECISION'` and `'OUTCOME'`, and `null` outside `'ACT1'`–`'ACT3'`.
4. `R5.4` WHILE `active.phase` is `'ACT1'`, `'ACT2'`, `'ACT3'`, or `'ACT4'`, `getCase02Journal(state)` SHALL return `Case02JournalCard[]` (`{ evidenceId, titleKey, summaryKey }`) in canonical `'E1'`..`'E6'` order for all collected evidence, and `[]` in `'IDLE'` or `'CASE_BRIEFING'`.
5. `R5.5` WHILE `active.phase` is `'ACT1'`–`'ACT4'`, `getCase02CollectedEvidence(state)` SHALL return `active.collectedEvidence` (`[]` in `'IDLE'` or `'CASE_BRIEFING'`).

---

### Requirement 6: Granular multi-tool forensic clue acquisition (`E1`–`E6`) and non-gating `OBJ_03`

**User Story:** As a player using Margaret's desktop DevTools, Timeline Sync Comparator, Source Diff Tracer, Portrait Phone Cross-Match Widget, and Credenza Lighttable, I want each forensic sub-check recorded idempotently in any order—while decorative life details on the fireplace mantel never block progress.

| Evidence | Forensic Tool & Prop(s) | Required Sub-Check Action(s) in `ACT1` |
|---|---|---|
| `E1` | `OBJ_04` `BrowserDevToolsInspector` (*Ohio Daily Digest* + pop-up) | `INSPECT_SAVED_ALERT_TAB` (`e1AlertTabOpened = true`) **AND** `FLAG_E1_DOM_ANOMALY` for both `'NEWS_ARTICLE_ORIGIN'` and `'MODAL_ONMOUSELEAVE_TRAP'` (`e1DomFlags.length === 2`), in any order |
| `E2` | `OBJ_04` `TimelineSyncComparator` (Event Viewer + Official Support Guide) | `CHECK_OS_SECURITY_LOG` (`e2SecurityCompared = true`) **AND** `CHECK_OFFICIAL_SUPPORT_GUIDE` (`e2GuideChecked = true`) in either order (or `COMPARE_SECURITY_AND_GUIDE` setting both) |
| `E3` | `OBJ_01` Planner + `OBJ_05` Portrait Phone `CrossMatchWidget` | `CHECK_NOTEBOOK_ENTRY` (`notebookChecked = true`) **AND** `CHECK_OUTGOING_CALL` (`callLogChecked = true`, `19:14`, `26m 18s`) in either order |
| `E4` | `OBJ_04` `TimelineSyncComparator` (`19:22:08` Remote Session + Privacy Curtain Audit) | `INSPECT_SESSION_LOG` (`e4SessionInspected = true`) |
| `E5` | `OBJ_02` Credenza `DocumentForensicsLighttable` (`$48,500` wires + invoice) | `INSPECT_INVOICES` (`e5InvoicesMatched = true`: `19:31` `$24,000` + `19:39` `$24,500` = `$48,500 USD`) |
| `E6` | `OBJ_04` `SourceDiffTracer` + Business Registry | `TRACE_PUBLIC_ARTICLES` (`articleSourceTraced = true`) **AND** `CHECK_SAME_NAME_BUSINESS` (`sameNameChecked = true`) in either order |

#### Acceptance Criteria

1. `R6.1` WHEN `INSPECT_SAVED_ALERT_TAB` is dispatched in `'ACT1'` while `!e1AlertTabOpened`, THE `Case02_Engine` SHALL set `e1AlertTabOpened = true`, and IF `e1DomFlags.length === 2` and `'E1'` is uncollected, SHALL also collect `'E1'` and emit `EVIDENCE_COLLECTED('E1')`.
2. `R6.2` WHEN `FLAG_E1_DOM_ANOMALY` is dispatched in `'ACT1'` with a valid unmarked `Case02E1DomAnomaly` (`'NEWS_ARTICLE_ORIGIN'` or `'MODAL_ONMOUSELEAVE_TRAP'`), THE `Case02_Engine` SHALL record that anomaly in canonical order `['NEWS_ARTICLE_ORIGIN', 'MODAL_ONMOUSELEAVE_TRAP']`, emit `C2_SCARE_01` when `e1DomFlags.length` transitions `0 -> 1` (`R7.1`), and IF `e1AlertTabOpened === true && e1DomFlags.length === 2` and `'E1'` is uncollected, SHALL also collect `'E1'` and emit `EVIDENCE_COLLECTED('E1')`.
3. `R6.3` WHILE `!e1AlertTabOpened || e1DomFlags.length < 2`, THE `Case02_Engine` SHALL keep `'E1'` uncollected.
4. `R6.4` WHEN `CHECK_OS_SECURITY_LOG` is dispatched in `'ACT1'` while `!e2SecurityCompared`, THE `Case02_Engine` SHALL set `e2SecurityCompared = true`, and IF `e2GuideChecked` is already `true` and `'E2'` is uncollected, SHALL collect `'E2'` and emit `EVIDENCE_COLLECTED('E2')`.
5. `R6.5` WHEN `CHECK_OFFICIAL_SUPPORT_GUIDE` is dispatched in `'ACT1'` while `!e2GuideChecked`, THE `Case02_Engine` SHALL set `e2GuideChecked = true`, and IF `e2SecurityCompared` is already `true` and `'E2'` is uncollected, SHALL collect `'E2'` and emit `EVIDENCE_COLLECTED('E2')`.
6. `R6.6` WHEN `COMPARE_SECURITY_AND_GUIDE` is dispatched in `'ACT1'` while `!e2SecurityCompared || !e2GuideChecked`, THE `Case02_Engine` SHALL set both `e2SecurityCompared = true` and `e2GuideChecked = true`, collect `'E2'` if uncollected, and emit `EVIDENCE_COLLECTED('E2')`; WHILE only one of `e2SecurityCompared` or `e2GuideChecked` is `true`, `'E2'` SHALL remain uncollected.
7. `R6.7` WHEN `CHECK_NOTEBOOK_ENTRY` (`OBJ_01`) or `CHECK_OUTGOING_CALL` (`OBJ_05`) is dispatched in `'ACT1'`, THE `Case02_Engine` SHALL record the corresponding boolean (`notebookChecked` or `callLogChecked`), keep `'E3'` uncollected while only one is `true`, and—on the action that makes both `true`—collect `'E3'`, emit `EVIDENCE_COLLECTED('E3')`, and emit `C2_SCARE_03` (`R7.3`).
8. `R6.8` WHEN `INSPECT_SESSION_LOG` is dispatched in `'ACT1'` while `!e4SessionInspected`, THE `Case02_Engine` SHALL set `e4SessionInspected = true`, collect `'E4'`, emit `EVIDENCE_COLLECTED('E4')`, and emit `C2_SCARE_02` (`R7.2`).
9. `R6.9` WHEN `INSPECT_INVOICES` is dispatched in `'ACT1'` while `!e5InvoicesMatched`, THE `Case02_Engine` SHALL set `e5InvoicesMatched = true`, collect `'E5'`, emit `EVIDENCE_COLLECTED('E5')`, and emit `C2_SCARE_04` (`R7.4`).
10. `R6.10` WHEN `TRACE_PUBLIC_ARTICLES` or `CHECK_SAME_NAME_BUSINESS` is dispatched in `'ACT1'`, THE `Case02_Engine` SHALL record `articleSourceTraced` or `sameNameChecked`, keep `'E6'` uncollected while only one is `true`, and—on the action that makes both `true`—collect `'E6'` and emit `EVIDENCE_COLLECTED('E6')`.
11. `R6.11` THE `Case02_Engine` SHALL accept `ACT1` inspection actions in any permutation, store `collectedEvidence` in canonical ascending order `'E1'`..`'E6'` without duplicates, emit `EVIDENCE_COLLECTED` at most once per evidence ID per Run, and treat any repeated mark or out-of-`ACT1` inspection action as a strict no-op (`Object.is(next, state) === true`, `events: []`).
12. `R6.12` `OBJ_03` (East Fireplace Mantel portrait of Margaret & Emily, `"34 Years — Maple Grove Elementary"` plaque, and mantel clock) SHALL have zero engine actions, collect zero evidence, and never gate `ACT2`, `ACT3`, or `ACT4`.

---

### Requirement 7: Six psychological cyber-intrusion scare events (`C2_SCARE_01`–`C2_SCARE_06`)

**User Story:** As a World, Audio, and Presentation developer, I want the engine to emit deterministic one-shot cyber-intrusion scare events at Case #02's six narrative revelations so that atmospheric dread is tied strictly to forensic discovery rather than random timers.

#### Acceptance Criteria

1. `R7.1` WHEN `FLAG_E1_DOM_ANOMALY` transitions `e1DomFlags.length` from `0` to `1` in `'ACT1'`, THE `Case02_Engine` SHALL emit `{ kind: 'C2_SCARE', scare: 'C2_SCARE_01', id }` (*Phantom Cursor & Webcam LED Blink*).
2. `R7.2` WHEN `INSPECT_SESSION_LOG` collects `'E4'` in `'ACT1'`, THE `Case02_Engine` SHALL emit `{ kind: 'C2_SCARE', scare: 'C2_SCARE_02', id }` (*Privacy Curtain Blackout*) immediately after `EVIDENCE_COLLECTED('E4')`.
3. `R7.3` WHEN `'E3'` becomes collected (`notebookChecked && callLogChecked`) in `'ACT1'`, THE `Case02_Engine` SHALL emit `{ kind: 'C2_SCARE', scare: 'C2_SCARE_03', id }` (*26m 18s Dead Air Echo*) immediately after `EVIDENCE_COLLECTED('E3')`.
4. `R7.4` WHEN `INSPECT_INVOICES` collects `'E5'` in `'ACT1'`, THE `Case02_Engine` SHALL emit `{ kind: 'C2_SCARE', scare: 'C2_SCARE_04', id }` (*Transformer Arc & Chair Reflection Silhouette*) immediately after `EVIDENCE_COLLECTED('E5')`.
5. `R7.5` WHEN a valid `SUBMIT_HYPOTHESIS` in `'ACT2'` targets unsolved `'H3'` with `verdict === 'SUPPORTED'` and `'C2_SCARE_05'` is not yet in `active.playedScares`, THE `Case02_Engine` SHALL record `'C2_SCARE_05'` in `playedScares` and emit `{ kind: 'C2_SCARE', scare: 'C2_SCARE_05', id }` (*Echo Chamber Yarn Snap*); subsequent `'H3' + 'SUPPORTED'` submissions in the same Run SHALL re-expose the callout without re-emitting `C2_SCARE_05`.
6. `R7.6` WHEN `PRESS_CASE02_RECONSTRUCT` succeeds in `'ACT2'`, THE `Case02_Engine` SHALL record `'C2_SCARE_06'` in `playedScares` and emit `{ kind: 'CASE02_RECONSTRUCTED', id }` followed by `{ kind: 'C2_SCARE', scare: 'C2_SCARE_06', id }` (*Tape-Seek Blackout Rewind `20:45 -> 19:12`*).
7. `R7.7` EACH of `C2_SCARE_01`–`C2_SCARE_06` SHALL be emitted at most once per Run (`active.playedScares` sorted in canonical `C2_SCARE_01`..`06` order) and reset to `[]` on every Restart/Exit.

---

### Requirement 8: Three-verdict Hypothesis Board (`ACT2`), `H2` chronology, and `H3` single-source callout

**User Story:** As an investigator on the West Wall Corkboard, I want to judge each hypothesis as Refuted, Supported, or Insufficient Evidence—and learn why two articles quoting one announcement cannot establish `H3`—without ever losing collected clues or solved hypotheses.

#### Acceptance Criteria

1. `R8.1` WHILE `active.phase === 'ACT2'`, `getCase02BoardView(state)` SHALL return `collectedEvidence`, the three `hypotheses` (`H1`–`H3` with `statementKey`, `solved`, `verdict`, `verdictKey`, `summaryKey`, `requiresChronology`), `solvedHypotheses`, `h3SingleSourceCalloutVisible`, `h3CalloutKey`, `lastFeedback`, `feedbackKey`, `wrongAttempts`, `timelineVisible`, `timelineKeys`, and `reconstructAvailable`; outside `'ACT2'` it SHALL return `null`.
2. `R8.2` IF `SUBMIT_HYPOTHESIS` is dispatched outside `'ACT2'`, or carries an unknown `hypothesisId` (outside `'H1'`..`'H3'`), an unknown `verdict` (outside `'REFUTED' | 'SUPPORTED' | 'INSUFFICIENT'`), any entry in `evidenceIds` outside `CASE02_EVIDENCE_IDS` (`'E1'`..`'E6'`, checked before deduplication), any non-`null` entry in `chronology` outside `CASE02_EVIDENCE_IDS` (`'E1'`..`'E6'`), or an already-solved `hypothesisId`, THEN `dispatchCase02` SHALL return `state` unchanged and `events: []`.
3. `R8.3` WHEN `SUBMIT_HYPOTHESIS` passes `R8.2` in `'ACT2'` for unsolved `'H3'` with `verdict === 'SUPPORTED'`, THE `Case02_Engine` SHALL set `h3SingleSourceCalloutVisible = true`, set `h3SingleSourceTriggered = true`, set `lastFeedback = 'H3_SINGLE_SOURCE'` (exposing `case02.board.h3Callout` spotlighting `"According to the announcement…"` / `"Theo thông báo…"`), increment `wrongAttempts` and `h3WrongAttempts` by `1`, emit `C2_SCARE_05` if not yet emitted (`R7.5`), and preserve `collectedEvidence` and `solvedHypotheses` completely intact.
4. `R8.4` WHEN `DISMISS_H3_CALLOUT` is dispatched in `'ACT2'` while `h3SingleSourceCalloutVisible` is `true` (or `lastFeedback === 'H3_SINGLE_SOURCE'`), THE `Case02_Engine` SHALL clear `h3SingleSourceCalloutVisible = false` and `lastFeedback = null` while leaving `collectedEvidence`, `solvedHypotheses`, `wrongAttempts`, and `h3SingleSourceTriggered` unchanged; otherwise `DISMISS_H3_CALLOUT` SHALL be a no-op.
5. `R8.5` WHEN `SUBMIT_HYPOTHESIS` passes `R8.2` in `'ACT2'` for an unsolved hypothesis (other than `'H3'` + `'SUPPORTED'`), THE `Case02_Engine` SHALL evaluate in strict order:
   - **Evidence match:** `evidenceIds` has zero duplicate entries, every entry belongs to `active.collectedEvidence`, and `new Set(evidenceIds)` equals `requiredEvidence` (`{'E1','E2'}` for `H1`, `{'E3','E4'}` for `H2`, `{'E5','E6'}` for `H3`); otherwise increment `wrongAttempts` and that hypothesis's wrong-attempt counter, set `h3SingleSourceCalloutVisible = false`, and set `lastFeedback = 'WRONG_EVIDENCE'`.
   - **Verdict match:** `verdict === expectedVerdict` (`'REFUTED'` for `H1`, `'SUPPORTED'` for `H2`, `'INSUFFICIENT'` for `H3`); otherwise increment `wrongAttempts` and that hypothesis's wrong-attempt counter, set `h3SingleSourceCalloutVisible = false`, and set `lastFeedback = 'WRONG_VERDICT'`.
   - **Chronology match (for `H2` only):** `chronology` equals `['E3', 'E4']` (`19:14` outgoing call before `19:22` remote session); otherwise increment `wrongAttempts` and `h2WrongAttempts`, set `h2ChronologyReversed = true`, set `h3SingleSourceCalloutVisible = false`, and set `lastFeedback = 'WRONG_ORDER'`.
6. `R8.6` WHEN `SUBMIT_HYPOTHESIS` satisfies evidence, verdict, and (for `H2`) chronology, THE `Case02_Engine` SHALL add `hypothesisId` to `solvedHypotheses` in canonical order `'H1'`..`'H3'`, set `h3SingleSourceCalloutVisible = false`, and set `lastFeedback = null`.
7. `R8.7` `H1`, `H2`, and `H3` SHALL be solvable in all `6` permutation orders, and NEVER SHALL any board action (`SUBMIT_HYPOTHESIS`, `DISMISS_H3_CALLOUT`, `CLOSE_CASE02_BOARD`) remove any item from `collectedEvidence`, `solvedHypotheses`, or `Inspection_Marks`.
8. `R8.8` WHILE `active.phase` is `'ACT1'`, `'ACT2'`, `'ACT3'`, or `'ACT4'`, `getCase02SolvedHypotheses(state)` SHALL return `active.solvedHypotheses` in canonical `'H1'`..`'H3'` order (allowing 3D `CorkPinboard3D` in `'ACT1'` to render solved yarn threads while `getCase02BoardView` returns `null`); in `'IDLE'` and `'CASE_BRIEFING'` it SHALL return `[]`.

---

### Requirement 9: Five-step Causal Timeline, `ACT1 <-> ACT2` persistence, and Tape-Seek Rewind handoff

**User Story:** As a player who has resolved all three hypotheses, I want to review the verified 5-step timeline on the corkboard and trigger the `20:45 -> 19:12` reconstruction on my own command.

#### Acceptance Criteria

1. `R9.1` WHILE fewer than `3` hypotheses are solved (including if `H3` is solved first), `timelineVisible` and `reconstructAvailable` SHALL both be `false`.
2. `R9.2` WHEN the third hypothesis is solved in `'ACT2'`, THE `Case02_Engine` SHALL remain in `'ACT2'`, expose `timelineVisible = true` with the 5 `Causal_Timeline` keys (`case02.timeline.1`..`5`), and expose `reconstructAvailable = !active.rewindHappened`.
3. `R9.3` CLOSING (`CLOSE_CASE02_BOARD`: `'ACT2' -> 'ACT1'`) and reopening (`OPEN_CASE02_BOARD`: `'ACT1' -> 'ACT2'`) the board SHALL preserve `collectedEvidence`, `Inspection_Marks`, `solvedHypotheses`, `wrongAttempts`, `h3SingleSourceCalloutVisible`, `timelineVisible`, and `reconstructAvailable`.
4. `R9.4` WHEN `PRESS_CASE02_RECONSTRUCT` is dispatched while `active.phase === 'ACT2'`, `active.solvedHypotheses.length === 3`, and `!active.rewindHappened`, THE `Case02_Engine` SHALL set `rewindHappened = true`, move `active.phase` to `'ACT3'`, set `act3Step = 'BEAT_1'`, set `decisionPresented = false`, set `attentionActive = true`, clear `currentHint` to `null`, Clear `h3SingleSourceCalloutVisible` to `false`, and emit `CASE02_RECONSTRUCTED` + `C2_SCARE_06` (`R7.6`).
5. `R9.5` IF `PRESS_CASE02_RECONSTRUCT` is dispatched outside `'ACT2'`, with `< 3` solved hypotheses, or after `rewindHappened === true`, THEN IT SHALL be a strict no-op emitting zero events.

---

### Requirement 10: Four-tier Assistant Hints (`H`) and automatic stale-hint clearing

**User Story:** As a stuck investigator, I want pressing `H` to give a deterministic, progressive nudge toward the next unverified area or hypothesis without spoiling the whole board or penalizing my epistemic review.

#### Acceptance Criteria

1. `R10.1` WHEN `REQUEST_CASE02_HINT` is dispatched in `'ACT1'` or `'ACT2'` while `collectedEvidence.length < 6`, THE `Case02_Engine` SHALL increment `hintCount` by `1` and set `currentHint` to `{ tier: 'AREA', object }` naming the lowest-ID object in `['OBJ_01', 'OBJ_02', 'OBJ_04', 'OBJ_05']` that still has an uncompleted inspection (`OBJ_03` and `OBJ_06` SHALL NEVER be named).
2. `R10.2` WHEN `REQUEST_CASE02_HINT` is dispatched in `'ACT1'` or `'ACT2'` while `collectedEvidence.length === 6`, `solvedHypotheses.length < 3` (targeting the lowest unsolved `hypothesisId` in `['H1', 'H2', 'H3']`), and `wrongAttempts < 2`, THE `Case02_Engine` SHALL increment `hintCount` and set `currentHint` to `{ tier: 'HYPOTHESIS_QUESTION', hypothesisId }`.
3. `R10.3` WHEN `REQUEST_CASE02_HINT` is dispatched under `R10.2`'s conditions with `2 <= wrongAttempts <= 3`, THE `Case02_Engine` SHALL increment `hintCount` and set `currentHint` to `{ tier: 'HYPOTHESIS_PAIR_HIGHLIGHT', hypothesisId, evidenceIds: requiredEvidence }`.
4. `R10.4` WHEN `REQUEST_CASE02_HINT` is dispatched under `R10.2`'s conditions with `wrongAttempts >= 4`, THE `Case02_Engine` SHALL increment `hintCount` and set `currentHint` to `{ tier: 'HYPOTHESIS_FULL_GUIDE', hypothesisId, evidenceIds: requiredEvidence, verdict: expectedVerdict, chronology: expectedChronology ?? null }`.
5. `R10.5` WHEN `REQUEST_CASE02_HINT` is dispatched in `'ACT1'` or `'ACT2'` while `solvedHypotheses.length === 3 && !rewindHappened`, THE `Case02_Engine` SHALL increment `hintCount` and set `currentHint` to `{ tier: 'RECONSTRUCT_POINTER' }`.
6. `R10.6` OUTSIDE `'ACT1'` and `'ACT2'`, `REQUEST_CASE02_HINT` SHALL be a strict no-op, and `REQUEST_CASE02_HINT` SHALL never alter `Epistemic_Facts` or `Case02_Pillar_Review`.
7. `R10.7` AFTER every dispatch, `maybeClearCase02Hint` SHALL clear `currentHint` to `null` (without computing a replacement) whenever: (a) an `'AREA'` hint's `object` now has zero remaining uncompleted inspections; (b) a `'HYPOTHESIS_*'` hint's `hypothesisId` becomes solved; or (c) `rewindHappened` becomes `true` (or a Restart occurs).

---

### Requirement 11: Four-beat player-paced Margaret POV (`19:12`–`19:14`), choice gate, and attention easing

**User Story:** As a player seated in Margaret's study chair at `19:12`–`19:14`, I want to step through the pop-up hijack without a countdown timer, choose one verification path once all options are shown, see the alert pressure ease if I leave the pop-up, and always see that the `$48,500` historical dossier remains intact.

#### Acceptance Criteria

1. `R11.1` WHILE `active.phase === 'ACT3'`, `getCase02Act3View(state)` SHALL expose `step` (`'BEAT_1' | 'BEAT_2' | 'DECISION' | 'OUTCOME'`), `clockKey` (`19:12`, `19:13`, `19:14`), `attentionActive`, `disclaimerKey` (`case02.act3.historicalDisclaimer` naming `$48,500` / `48.500 USD`), `beatContentKey` (`TextKey | null`), `canAdvance` (`step === 'BEAT_1' || step === 'BEAT_2'`), `decisionPresented`, `choices` (`readonly Case02Act3ChoiceView[]` in `'DECISION'`, `[]` otherwise), `chosenPov` (`primaryPovChoice` in `'OUTCOME'`, `null` otherwise), `outcomeReactionKey` (`TextKey | null`), `outcomeExplanationKey` (`TextKey | null`), and `canProceedToDebrief` (`step === 'OUTCOME' && primaryPovChoice !== null`); outside `'ACT3'` it SHALL return `null`. `isCase02AttentionAlertActive(state)` SHALL return `active.phase === 'ACT3' && active.attentionActive`.
2. `R11.2` `ADVANCE_CASE02_ACT3` in `'ACT3'` SHALL move `act3Step` from `'BEAT_1'` to `'BEAT_2'` and from `'BEAT_2'` to `'DECISION'` (keeping `decisionPresented = false` and `attentionActive = true`); in `'DECISION'`, `'OUTCOME'`, or outside `'ACT3'` it SHALL be a strict no-op.
3. `R11.3` THE `Case02_Engine` SHALL NEVER advance `act3Step` or choose a `POV_Choice` automatically or on a timer.
4. `R11.4` WHEN `REPORT_CASE02_DECISION_PRESENTED` is dispatched while `active.phase === 'ACT3' && active.act3Step === 'DECISION' && active.primaryPovChoice === null && !active.decisionPresented`, THE `Case02_Engine` SHALL set `decisionPresented = true` as an explicit presentation marker; in all other states it SHALL be a strict no-op.
5. `R11.5` WHEN `CHOOSE_CASE02_POV` is dispatched with a valid `Case02PovChoice` while `active.phase === 'ACT3' && active.act3Step === 'DECISION' && active.primaryPovChoice === null` (invoked by `Case02ChoiceGate` in `case-02-rewind-and-notebook` once its `450 ms` `choices_ready` presentation guard passes), THE `Case02_Engine` SHALL record `primaryPovChoice = choice`, set `decisionPresented = true`, move `act3Step` to `'OUTCOME'`, and set `attentionActive = !choiceSpec.easesAttention` (`true` for `'CALL_POPUP'`; `false` for `'BOOKMARKED_SUPPORT'` and `'CALL_EMILY'`).
6. `R11.6` IF `CHOOSE_CASE02_POV` arrives outside `'DECISION'`, outside `'ACT3'`, with an unknown `choice`, or after `primaryPovChoice !== null`, THEN `dispatchCase02` SHALL leave `Case02_State` unchanged (`primaryPovChoice` is immutable for the rest of the Run).
7. `R11.7` WHEN `PROCEED_TO_CASE02_DEBRIEF` is dispatched while `active.phase === 'ACT3' && active.act3Step === 'OUTCOME' && active.primaryPovChoice !== null`, THE `Case02_Engine` SHALL transition `active.phase` to `'ACT4'`, set `act3Step = null`, set `attentionActive = false`, and set `prefs.case02Finished = true`; otherwise it SHALL be a strict no-op.

---

### Requirement 12: `ACT4` *The Notebook* Debrief, 4-Pillar Epistemic Review, Inline `19:14` Simulator, and FTC Resource

**User Story:** As a player closing Margaret's case in *The Notebook*, I want to see the unverified-identity note beneath `"Daniel"`, read a non-blaming 4-pillar review of my investigative discipline, preview the other `19:14` choices safely, download the 3-step Rule Card, and open the verified FTC guide.

#### Four-Pillar Epistemic Review (`Case02PillarReview`) Rules

Computed purely from `Epistemic_Facts` (zero `scoreDelta`, zero numeric total, zero dependence on `hintCount`):

| Pillar ID | `'EXEMPLARY'` | `'VERIFIED'` | `'NEEDS_ATTENTION'` |
|---|---|---|---|
| `'originVerification'` | `h1WrongAttempts === 0` AND `primaryPovChoice !== 'CALL_POPUP'` | `h1WrongAttempts > 0` AND `primaryPovChoice !== 'CALL_POPUP'` | `primaryPovChoice === 'CALL_POPUP'` |
| `'sequenceReconstruction'` | `!h2ChronologyReversed && h2WrongAttempts === 0` | `!h2ChronologyReversed && h2WrongAttempts > 0` | `h2ChronologyReversed === true` |
| `'sourceIndependence'` | `!h3SingleSourceTriggered && h3WrongAttempts === 0` | `!h3SingleSourceTriggered && h3WrongAttempts > 0` | `h3SingleSourceTriggered === true` |
| `'epistemicRestraint'` | `!h3SingleSourceTriggered` AND `primaryPovChoice !== 'CALL_POPUP'` | `h3SingleSourceTriggered` AND `primaryPovChoice !== 'CALL_POPUP'` | `primaryPovChoice === 'CALL_POPUP'` |

#### Acceptance Criteria

1. `R12.1` WHILE `active.phase === 'ACT4'`, `getCase02DebriefView(state)` SHALL expose:
   - `notebookEntryKey` (`'case02.obj01.entryText'`) and `notebookNoteKey` (`'case02.debrief.notebookNote'`: *"Name given on the call. Identity unverified."* / *"Tên được cung cấp trong cuộc gọi. Danh tính chưa xác minh."*),
   - `margaretLineKey` and `emilyLineKey`,
   - `summaryKeys` (`whatHappenedKey`, `decisiveEvidenceKey`, `whatRemainsUnknownKey`),
   - `primaryChoice`, `primaryLabelKey`, `primaryReactionKey`, and `primaryExplanationKey`,
   - `pillarReviews` (`readonly Case02PillarReview[]` of length `4` in canonical order `originVerification`, `sequenceReconstruction`, `sourceIndependence`, `epistemicRestraint`, each carrying `{ pillarId, titleKey, tier, tierKey, summaryKey }`),
   - `historicalDisclaimerKey`, `alternativeChoices` (the `2` non-chosen `Case02DebriefAlternativeView`s `{ choice, labelKey, reactionKey, explanationKey }` in canonical order), `previewChoice`, and `previewView`,
   - `ruleCardTakeawayKey` and `ruleCardKeys` (`3` rules: `case02.debrief.rule.1`..`3`),
   - `ftcResource` (`{ url: caseData.ftcResourceUrl, titleKey, descriptionKey }`), and `fictionNoteKey`;
   outside `'ACT4'`, `getCase02DebriefView(state)` SHALL return `null`.
2. `R12.2` `getCase02PillarReview(state)` SHALL return the 4 `Case02PillarReview` items in `'ACT4'` and `[]` outside `'ACT4'`, computed solely from `Epistemic_Facts` of the current Run and completely invariant to `hintCount` and `debriefPreviewChoice`.
3. `R12.3` WHEN `PREVIEW_CASE02_DEBRIEF_CHOICE` is dispatched in `'ACT4'` with one of the `2` non-chosen `Case02PovChoice`s (or `null` to clear), THE `Case02_Engine` SHALL update `active.debriefPreviewChoice` only and leave `primaryPovChoice`, `pillarReviews`, `collectedEvidence`, `solvedHypotheses`, `runId`, and `prefs` completely unchanged; passing `primaryPovChoice` or an unknown value SHALL leave `state` unchanged (`choice === primaryPovChoice` is rejected as a no-op so only alternative choices preview).

---

### Requirement 13: Restart confirmation guard, `ACT4` exits, and clean `Fresh_Active_Run` reset

**User Story:** As a player restarting from the Pause Menu or replaying from *The Notebook*, I want a clean Run with a fresh `runId` while keeping my language, `Reduce effects`, and `case02Finished` preferences.

#### Acceptance Criteria

1. `R13.1` `REQUEST_CASE02_RESTART` in `'ACT1'`, `'ACT2'`, or `'ACT3'` (while `!restartConfirmationVisible`) SHALL set `restartConfirmationVisible = true` and leave every other field unchanged; outside `'ACT1'`–`'ACT3'` it SHALL be a no-op.
2. `R13.2` WHILE `restartConfirmationVisible === true`, every `Case02Action` other than `CONFIRM_CASE02_RESTART`, `CANCEL_CASE02_RESTART`, `SET_CASE02_LANGUAGE`, and `SET_CASE02_REDUCE_EFFECTS` SHALL leave `Case02_State` unchanged and emit `[]`.
3. `R13.3` `CANCEL_CASE02_RESTART` while `restartConfirmationVisible === true` SHALL set `restartConfirmationVisible = false`, restoring `Case02_Active_State` identically to before `REQUEST_CASE02_RESTART`.
4. `R13.4` `CONFIRM_CASE02_RESTART` (while `restartConfirmationVisible === true`) and `RESTART_CASE02_PLAY_AGAIN` (in `'ACT4'`) SHALL replace `state.active` with `freshCase02Active('CASE_BRIEFING', state.nextRunId)`, increment `state.nextRunId` by `1`, keep `state.prefs` unchanged, and emit `[]`.
5. `R13.5` `EXIT_CASE_02_TO_BOARD` in `'CASE_BRIEFING'` or `'ACT4'` SHALL replace `state.active` with `freshCase02Active('IDLE', state.nextRunId)`, increment `state.nextRunId` by `1`, keep `state.prefs` unchanged, and emit `[]`.
6. `R13.6` EVERY `freshCase02Active` reset SHALL clear all 10 `Inspection_Marks`, `collectedEvidence`, `solvedHypotheses`, `h3SingleSourceCalloutVisible`, `h1WrongAttempts`, `h2ChronologyReversed`, `h2WrongAttempts`, `h3SingleSourceTriggered`, `h3WrongAttempts`, `wrongAttempts`, `lastFeedback`, `rewindHappened`, `playedScares`, `hintCount`, `currentHint`, `act3Step`, `decisionPresented`, `primaryPovChoice`, `attentionActive`, `debriefPreviewChoice`, `restartConfirmationVisible`, and reset `nextSeq = 0`.

---

### Requirement 14: `Case02_Store` snapshot notification, FIFO re-entrancy, and stale-run event discipline

**User Story:** As a World, Presentation, or UI subscriber, I want `Case02_Store` to obey the exact same commit-before-notify, eligibility-snapshot, and FIFO re-entrancy guarantees as Case #01's `Engine_Store`.

#### Acceptance Criteria

1. `R14.1` `createCase02Store(initial)` SHALL expose `{ getState, dispatch, subscribe, subscribeEvents }` and import zero React, Three, DOM, or external state libraries.
2. `R14.2` `dispatch(action)` SHALL compute `{ state: next, events }` via `dispatchCase02`, commit `next` before notifying any listener, notify zero listeners when `next === committed`, and—when `next !== committed`—notify eligible State_Listeners first and then deliver each `Case02Event` in emission order to eligible Event_Listeners.
3. `R14.3` AT the start of each notification round, `Case02_Store` SHALL snapshot both listener sets: listeners added mid-round SHALL NOT fire in that round (they fire on subsequent rounds, including queued ones), and listeners unsubscribed mid-round SHALL receive zero further calls immediately.
4. `R14.4` RE-ENTRANT `dispatch()` calls inside a listener SHALL append to a FIFO queue behind a `processing` flag and execute after the current notification round finishes, maintaining exact reducer-fold equivalence (`P21`).
5. `R14.5` AFTER any Restart or Exit, `Case02_Store` SHALL never deliver a `Case02Event` carrying an earlier Run's `runId`.

---

### Requirement 15: `Case02_Bridge_Store` and `Composition_Root` dual-case wiring

**User Story:** As an application integrator, I want `composeApp()` to validate both cases up front, synchronize `language` and `reduceEffects` without loops, and project `case02Store` cleanly for shared pause/overlay components.

#### Acceptance Criteria

1. `R15.1` `composeApp` (`src/app/compose.ts`) SHALL validate both `case01` and `case02` before creating any store or `InteractionChannel`; if either fails validation, `composeApp` SHALL return `{ ok: false, issues }` and create zero stores/channels.
2. `R15.2` WHEN both validations pass, `composeApp` SHALL create `case02Store`, `bridgeStore = createCase02BridgeStore(store, case02Store)`, and destructure `const { channel: case02Channel, writers: case02Writers } = createInteractionChannel(bridgeStore, port)`, exposing `result.case02 = { store: case02Store, bridgeStore, channel: case02Channel, pressureWriter: case02Writers.pressure }`, registering audio/presentation cleanup on `case02Channel.onRunReset`, and synchronizing `language` and `reduceEffects` bidirectionally between `store` and `case02Store` behind a `syncingPrefs` guard.
3. `R15.3` `createCase02BridgeStore` (`src/app/case02Bridge.ts`) SHALL project `runId = getCase02RunId`, `phase = getCase02EnginePhase` (`'IDLE' -> 'CASE_SELECT'`), `restartConfirmationVisible = getCase02RestartConfirmation`, and `prefs = { language, reduceEffects, case01Finished }`, and route `SET_LANGUAGE`, `SET_REDUCE_EFFECTS`, `OPEN_DEDUCTION_BOARD`, `CLOSE_DEDUCTION_BOARD`, `REQUEST_HINT`, `REQUEST_RESTART`, `CONFIRM_RESTART`, and `CANCEL_RESTART` to `case02Store`.

---

### Requirement 16: Phase-scoped Selector availability and explicit `Unavailable_Result`

**User Story:** As a UI or World consumer, I want every phase-scoped Selector to return a fixed `Unavailable_Result` outside its valid phases so stale data from an earlier phase or Run never leaks onto screen.

| Selector | Available Phases | Narrower Condition | `Unavailable_Result` |
|---|---|---|---|
| `getCase02LifecyclePhase`, `getCase02EnginePhase`, `getCase02RunId`, `getCase02Preferences` | Every phase | — | — |
| `getCase02RestartConfirmation` | `ACT1`, `ACT2`, `ACT3` | `restartConfirmationVisible` | `false` |
| `getCase02HudHeader` | `ACT1`, `ACT2` | — | `null` |
| `getCase02Stage`, `getCase02ClockKey` | `ACT1`, `ACT2`, `ACT3` | — | `null` |
| `getCase02Journal`, `getCase02CollectedEvidence`, `getCase02SolvedHypotheses`, `getCase02PlayedScares` | `ACT1`, `ACT2`, `ACT3`, `ACT4` | — | `[]` |
| `getCase02InspectionMarks` | `ACT1` | — | `null` |
| `getCase02CurrentHint` | `ACT1`, `ACT2` | `currentHint !== null` | `null` |
| `getCase02BoardView` | `ACT2` | — | `null` |
| `getCase02Act3View` | `ACT3` | `act3Step !== null` | `null` |
| `isCase02AttentionAlertActive` | `ACT3` | `attentionActive` | `false` |
| `getCase02DebriefView` | `ACT4` | `primaryPovChoice !== null` | `null` |
| `getCase02PillarReview` | `ACT4` | `primaryPovChoice !== null` | `[]` |

#### Acceptance Criteria

1. `R16.1` EVERY Selector in `src/engine/case02/selectors.ts` SHALL return its exact `Unavailable_Result` outside its listed phases and whenever its narrower condition is false.
2. `R16.2` EVERY Selector SHALL be pure and read-only over `Case02_State` alone, mutating nothing and emitting zero events.

---

### Requirement 17: `getCase02InspectionMarks` selector for stateless overlay reopen fidelity

**User Story:** As a UI developer building the 5 forensic tools, I want one read-only Selector returning all `ACT1` sub-check marks in canonical order so closing and reopening Margaret's desktop, phone, planner, or credenza lighttable restores exact checkmarks without component-shadowed state.

#### Acceptance Criteria

1. `R17.1` WHILE `active.phase === 'ACT1'`, `getCase02InspectionMarks(state)` SHALL return `{ e1AlertTabOpened, e1DomFlags, e2SecurityCompared, e2GuideChecked, notebookChecked, callLogChecked, e4SessionInspected, e5InvoicesMatched, articleSourceTraced, sameNameChecked, e1Collected, e2Collected, e3Collected, e4Collected, e5Collected, e6Collected, e1Inspected, e2Inspected, e4Inspected, e5Inspected }` with `e1DomFlags` in fixed canonical order `['NEWS_ARTICLE_ORIGIN', 'MODAL_ONMOUSELEAVE_TRAP']`.
2. `R17.2` OUTSIDE `'ACT1'`, `getCase02InspectionMarks(state)` SHALL return `null`, and after any Restart into a new Run's `'ACT1'`, all booleans SHALL be `false` and `e1DomFlags` SHALL be `[]`.

---

### Requirement 18: Complete `Required_Key_Set` contract, simulated badges, and non-stereotyping locales

**User Story:** As a bilingual player and reviewer, I want complete, culturally respectful `EN` and `VI` copy with 100% key parity, explicit `"Simulated dossier material"` / `"Tư liệu mô phỏng"` badges, and zero stereotyping or Case #01 key collisions.

#### Acceptance Criteria

1. `R18.1` `requiredCase02TextKeys(caseData)` SHALL enumerate every `Text_Key` that `Case02_Data` or any Case #02 Selector/prop helper exposes, using language-neutral dot-namespaced keys (`case02.*` plus `caseSelect.case03ComingSoonNotice`).
2. `R18.2` `Object.keys(case02En)` and `Object.keys(case02Vi)` SHALL both equal `requiredCase02TextKeys(case02)` (`100%` key parity) and SHALL have zero key collisions with `src/locales/{vi,en,ui.vi,ui.en}.ts`.
3. `R18.3` `src/locales/ui.ts` (`t(language, key, vars?)`) SHALL resolve `case02En` / `case02Vi` seamlessly alongside `ui.{en,vi}.ts` and Case #01 `locales.{en,vi}`, substituting `{found}` / `{total}` placeholders identically across `'EN'` and `'VI'`.
4. `R18.4` `case02En` and `case02Vi` SHALL carry exact canonical timestamps (`20:45`, `19:14`, `26m 18s`, `19:22:08`, `19:31`, `19:39`), exact wire amounts (`$24,000` + `$24,500` = `$48,500` / `48.500 USD`), `Retirement_403b.pdf` & `CountyBank_Wire.pdf` Privacy Curtain trace lines, verbatim `"According to the announcement…"` / `"Theo thông báo…"`, *The Notebook* unverified-identity note, all `12` `(pillar, grade)` lines, the `3` Rule Card takeaways, and the FTC link metadata.
5. `R18.5` EVERY `Text_Key` in `requiredCase02TextKeys(case02)` (`202` keys, including localized SVG `aria-label`/step keys for `OhioHouseMapArt`, `MargaretEmilyPortraitArt`, `RetirementPlaqueArt`, `OhioDigestPhotoArt`, and `RemotePrivacyDiagramArt`, plus PNG Rule Card `ruleCardStamp`, `ruleCardTitle`, and `ruleCardFooter`) SHALL be exposed by at least one Selector or exported `CASE02_*_KEYS` constant map in `src/engine/case02/textkeys.ts` so World, Presentation, and UI never hand-concatenate key strings.
6. `R18.6` `case02En['case02.simulatedBadge']` SHALL equal `'Simulated dossier material'` and `case02Vi['case02.simulatedBadge']` SHALL equal `'Tư liệu mô phỏng'`, exposed for every simulated browser tab, DevTools pane, OS Event Viewer, remote session log, public search diff, business registry lookup, and invoice/wire record.
7. `R18.7` ZERO strings in `case02.{en,vi}.ts` SHALL treat a voice, an accent, a nationality, a country name, or a person's face/photo as proof of guilt, blame Margaret for being deceived, or promise recovery of the `$48,500`.

---

## Correctness Properties (`@fast-check/vitest`)

| ID | Property | Validates |
|---|---|---|
| `P1` | **Evidence collection idempotency & canonical order:** `collectedEvidence` is duplicate-free in `'E1'`..`'E6'` order (`length <= 6`), `foundCount === collectedEvidence.length`, `EVIDENCE_COLLECTED` fires at most once per ID per Run, and repeated marks are strict no-ops. | `R2.3`, `R5.1`, `R6.11` |
| `P2` | **`E1` `BrowserDevToolsInspector` 3-part gate:** `'E1'` is collected iff `e1AlertTabOpened === true` AND both `'NEWS_ARTICLE_ORIGIN'` and `'MODAL_ONMOUSELEAVE_TRAP'` are flagged in `e1DomFlags`, in any of the `6` action orders. | `R6.1`, `R6.2`, `R6.3` |
| `P3` | **`E2` `TimelineSyncComparator` dual-check gate:** `'E2'` is collected iff both `e2SecurityCompared` and `e2GuideChecked` are `true` (via either order of individual checks or `COMPARE_SECURITY_AND_GUIDE`). | `R6.4`, `R6.5`, `R6.6` |
| `P4` | **Bidirectional pairing for `E3` and `E6`:** `'E3'` is collected iff `notebookChecked && callLogChecked` (either order); `'E6'` is collected iff `articleSourceTraced && sameNameChecked` (either order). | `R6.7`, `R6.10` |
| `P5` | **Decorative `OBJ_03` non-gating invariant:** Every evidence item `E1`–`E6`, hypothesis `H1`–`H3`, `ACT3`, and `ACT4` is reachable without `OBJ_03`, and `getCase02CurrentHint` never names `'OBJ_03'` or `'OBJ_06'`. | `R6.12`, `R10.1` |
| `P6` | **One-shot `C2_SCARE_01`–`C2_SCARE_06` & unique `EventId`s:** Each scare fires at most once per Run at its exact forensic trigger (`e1DomFlags 0->1`, `E4`, `E3`, `E5`, `H3+SUPPORTED`, `PRESS_CASE02_RECONSTRUCT`), and every emitted `Case02Event` has strictly increasing `seq` (`0, 1, 2, ...`) stamped with `active.runId`. | `R2.6`, `R7.1`–`R7.7` |
| `P7` | **Three-verdict deduction & raw-ID vs duplicate separation:** Unknown IDs in `hypothesisId`, `verdict`, `evidenceIds`, or non-`null` `chronology` leave `state` reference-identical (`Object.is`), whereas valid-ID duplicate, uncollected, or wrong-set `evidenceIds` set `lastFeedback = 'WRONG_EVIDENCE'` and increment `wrongAttempts`. | `R2.3`, `R8.2`, `R8.5`, `R8.6` |
| `P8` | **`H2` `19:14 -> 19:22` chronology enforcement:** `H2` solves iff `verdict === 'SUPPORTED'`, duplicate-free collected `evidenceIds` equals `{'E3','E4'}`, and `chronology` equals `['E3','E4']`; `['E4','E3']` leaves `H2` unsolved, sets `lastFeedback = 'WRONG_ORDER'`, and latches `h2ChronologyReversed = true`. | `R8.5`, `R8.6` |
| `P9` | **`H3` single-source callout & zero clue loss:** Valid `SUBMIT_HYPOTHESIS` for unsolved `'H3'` with `'SUPPORTED'` sets `h3SingleSourceCalloutVisible = true`, `lastFeedback = 'H3_SINGLE_SOURCE'`, and `h3SingleSourceTriggered = true`, emits `C2_SCARE_05` at most once, preserves all clues/hypotheses/marks, and clears cleanly on `DISMISS_H3_CALLOUT`. | `R7.5`, `R8.3`, `R8.4`, `R8.7` |
| `P10` | **Six-permutation solve invariance & `Causal_Timeline`:** Solving `(H1, H2, H3)` in any of the `6` permutations keeps `phase === 'ACT2'`, exposes `getCase02SolvedHypotheses(state) === ['H1','H2','H3']` across `ACT1`–`ACT4`, exposes the fixed 5-step `Causal_Timeline`, and sets `reconstructAvailable === !rewindHappened` (never before all 3 are solved). | `R8.7`, `R8.8`, `R9.1`, `R9.2` |
| `P11` | **`ACT1 <-> ACT2` board round-trip:** Appending `k >= 1` pairs of `OPEN_CASE02_BOARD` + `CLOSE_CASE02_BOARD` from `'ACT1'` (when not confirming restart) returns to `'ACT1'` with all marks, evidence, solved hypotheses, and counters unchanged. | `R4.7`, `R8.7`, `R9.3` |
| `P12` | **At-most-once Reconstruct & hint clearing:** `PRESS_CASE02_RECONSTRUCT` succeeds at most once per Run, transitions `'ACT2' -> 'ACT3'` (`'BEAT_1'`), emits `CASE02_RECONSTRUCTED` + `C2_SCARE_06`, and clears `currentHint` to `null`. | `R7.6`, `R9.4`, `R9.5`, `R10.7` |
| `P13` | **Player-paced 4-beat `ACT3` & `DECISION` choice step:** `act3Step` advances `'BEAT_1' -> 'BEAT_2' -> 'DECISION'` solely via `ADVANCE_CASE02_ACT3`, `choices` is non-empty iff `step === 'DECISION'`, `REPORT_CASE02_DECISION_PRESENTED` idempotently marks `decisionPresented = true` in `'DECISION'`, and `CHOOSE_CASE02_POV` outside `'DECISION'` is a strict no-op. | `R11.1`–`R11.6` |
| `P14` | **Immutable `primaryPovChoice` & `attentionActive` easing:** The first valid `CHOOSE_CASE02_POV` in `'DECISION'` records `primaryPovChoice` permanently, moves to `'OUTCOME'`, sets `attentionActive` (`isCase02AttentionAlertActive`) to `true` for `'CALL_POPUP'` and `false` for `'BOOKMARKED_SUPPORT'` / `'CALL_EMILY'`, and sets `attentionActive = false` upon entering `'ACT4'`. | `R11.5`, `R11.6`, `R11.7` |
| `P15` | **No `ACT4` ending without a valid `19:14` choice:** Any action sequence containing no valid `CHOOSE_CASE02_POV` in `'DECISION'` leaves `primaryPovChoice === null` (`chosenPov === null`) and never enters `'ACT4'`. | `R4.8`, `R11.5`–`R11.7` |
| `P16` | **4-Pillar Epistemic Review determinism & `hintCount` independence:** Two runs producing equal `Epistemic_Facts` yield identical `getCase02PillarReview(state)` (`debrief.pillarReviews`) tiers and keys regardless of action interleaving or `REQUEST_CASE02_HINT` count, with all `12` `(pillarId, tier)` pairs reachable and zero Case #01 `scoreDelta` dependency. | `R10.6`, `R12.1`, `R12.2` |
| `P17` | **`ACT4` *Notebook* stability & inline `19:14` simulator isolation:** Arbitrary `PREVIEW_CASE02_DEBRIEF_CHOICE` sequences in `'ACT4'` preview only the `2` non-chosen options (or `null`) and never mutate `primaryPovChoice`, `pillarReviews`, `collectedEvidence`, `solvedHypotheses`, `runId`, or `prefs`. | `R12.1`, `R12.2`, `R12.3` |
| `P18` | **Assistant hint validity, 4-tier monotonicity, & clear-only rule:** Every exposed `currentHint` targets an unfinished `OBJ_01`/`02`/`04`/`05` or unsolved `H1`–`H3` (or `RECONSTRUCT_POINTER`); deduction hint tiers never decrease within a Run (`QUESTION < PAIR_HIGHLIGHT < FULL_GUIDE`); and non-`REQUEST_CASE02_HINT` actions only ever leave `currentHint` unchanged or clear it to `null`. | `R10.1`–`R10.7` |
| `P19` | **Determinism across engines & live `Language`/`Reduce_Effects` invariance:** Identical action sequences on two fresh engines produce deeply equal `{ state, events }`, and inserting arbitrary `SET_CASE02_LANGUAGE` / `SET_CASE02_REDUCE_EFFECTS` actions anywhere leaves `state.active` and emitted `Case02Event`s (including `C2_SCARE_01`–`06`) identical. | `R2.4`, `R2.5`, `R3.2`–`R3.4` |
| `P20` | **Restart modal guard, `REQUEST -> CANCEL` round-trip, clean reset, & Case #01 isolation:** While `restartConfirmationVisible` is `true`, gameplay actions are no-ops; `REQUEST -> CANCEL` is an exact identity; `CONFIRM_CASE02_RESTART` / `RESTART_CASE02_PLAY_AGAIN` / `EXIT_CASE_02_TO_BOARD` yield `freshCase02Active` up to monotonic `runId` while keeping `prefs`; and zero `Case02Action` sequences mutate Case #01 `store.getState().run`. | `R3.6`, `R4.9`, `R13.1`–`R13.6` |
| `P21` | **`Case02_Store` reducer-oracle equivalence & stale-run guard:** Under arbitrary interleaved `dispatch`, `subscribe`, `subscribeEvents`, mid-round `unsubscribe`, and re-entrant `dispatch` commands, `store.getState()` matches `dispatchCase02` folded FIFO, no-ops notify nobody, and post-Restart listeners never receive older-`runId` events. | `R14.1`–`R14.5` |
| `P22` | **Selector `Unavailable_Result`, zero-`.run` AST invariant, & `Case02_Schema` mutations:** Every phase-scoped Selector returns its fixed `Unavailable_Result` outside its valid phase/condition (`getCase02InspectionMarks` is `null` outside `'ACT1'`); zero `.run` properties exist on Case #02 state/views; and `validateCase02Data` round-trips JSON while rejecting every single-field schema/locale mutation with exact path/`<lang>:<key>`. | `R1.1`–`R1.10`, `R2.9`, `R16.1`, `R16.2`, `R17.1`, `R17.2`, `R18.1`, `R18.2` |

**Checked by examples and static checks:** `R2.7` (ESLint `lintText` boundary test on `src/engine/case02/x.ts`), `R2.9` (`src/ui/selectors-only.test.ts`), `R3.1` & `R4.1`–`R4.4` (fresh `'EN'` session and `CASE_SELECT` catalog statuses), `R15.1`–`R15.3` (`composeApp` validation failure screen and bidirectional preference sync), and `R18.3`–`R18.5` (exact canonical anchors, non-stereotyping check, and reachable Text_Key exposure walk).

---

## Decision Log

| ID | Decision | Requirements |
|---|---|---|
| `DD-1` | Fresh sessions default to `language: 'EN'` (`reduceEffects: false`, `case02Finished: false`), matching `src/engine/state.ts` at `701ab88` while keeping instant live `VI`/`EN` sync across both stores. | `R3.1`, `R3.2`, `R15.2` |
| `DD-2` | `Case02_State` names its per-attempt slice `active` (never `run`), and no Case #02 type, action, event, or selector view uses a `.run` property so `src/ui/selectors-only.test.ts` passes cleanly. | `R2.1`, `R2.9`, `P22` |
| `DD-3` | Present aftermath time is `20:45` (`19:12` pop-up -> `19:14` `26m 18s` call -> `19:22:08` Privacy Curtain session -> `19:31` `$24,000` + `19:39` `$24,500` wires = `$48,500` -> `19:52` bank SMS -> `19:58` Emily call -> `20:45` investigator entry), giving `C2_SCARE_06` a concrete `20:45 -> 19:12` clock-rewind span. | `R1.1`, `R1.3`, `R5.3`, `R7.6` |
| `DD-4` | `E1` requires both opening the saved alert tab and flagging both `BrowserDevToolsInspector` DOM anomalies (`NEWS_ARTICLE_ORIGIN`, `MODAL_ONMOUSELEAVE_TRAP`); the first DOM flag triggers `C2_SCARE_01` (*Phantom Cursor & Webcam LED Blink*). | `R6.1`–`R6.3`, `R7.1`, `P2`, `P6` |
| `DD-5` | `E2` supports both granular `TimelineSyncComparator` sub-checks (`CHECK_OS_SECURITY_LOG` + `CHECK_OFFICIAL_SUPPORT_GUIDE` in either order) and the composite `COMPARE_SECURITY_AND_GUIDE` action so UI panels and legacy callers stay aligned. | `R6.4`–`R6.6`, `P3` |
| `DD-6` | All 6 psychological cyber-intrusion scares (`C2_SCARE_01`–`C2_SCARE_06`) are pure reducer-emitted `Case02Event`s tracked in `playedScares` (once per Run, identical under `reduceEffects: true/false`). | `R3.4`, `R7.1`–`R7.7`, `P6`, `P19` |
| `DD-7` | `SUBMIT_HYPOTHESIS` validates every raw ID (`hypothesisId`, `verdict`, `evidenceIds`, non-`null` `chronology`) before deduplication or `H3 + SUPPORTED` handling so unknown IDs are always strict `Object.is` no-ops (`R2.3`, `R8.2`). | `R2.3`, `R8.2`–`R8.5`, `P7` |
| `DD-8` | `ACT3` keeps engine progression strictly player-paced (`BEAT_1 -> BEAT_2 -> DECISION -> OUTCOME`) while `Case02ChoiceGate` (`case-02-rewind-and-notebook`) enforces the `450 ms` `choices_ready` presentation guard and `REPORT_CASE02_DECISION_PRESENTED` provides an idempotent presentation marker. | `R11.4`–`R11.6`, `P13` |
| `DD-9` | Case #02 replaces Case #01's `scoreDelta` / 5-skill scorecard with a dedicated, non-blaming **4-Pillar Epistemic Review** (`originVerification`, `sequenceReconstruction`, `sourceIndependence`, `epistemicRestraint`), completely independent of `hintCount` and Case #01 scoring. | `R4.9`, `R10.6`, `R12.1`, `R12.2`, `P16` |
| `DD-10` | `OBJ_03` (East Fireplace Mantel portrait, retirement plaque, and mantel clock) is strictly non-gating life context: zero engine actions, zero clues, and never targeted by `AREA` hints. | `R1.4`, `R6.12`, `R10.1`, `P5` |
| `DD-11` | `ACT4` *The Notebook* inline `19:14` simulator (`PREVIEW_CASE02_DEBRIEF_CHOICE`) updates `debriefPreviewChoice` only, keeping `primaryPovChoice`, `Case02PillarReview`, and `$48,500` dossier history immutable. | `R12.3`, `P17` |
| `DD-12` | Official external resource is verified HTTPS `https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams`, validated by `Case02_Schema`. | `R1.7`, `R12.1` |
