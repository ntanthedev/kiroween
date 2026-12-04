# Requirements Document

## Introduction

`case-02-the-other-end` specifies the isolated state engine (`src/engine/case02/`), structural case dataset and Zod cross-reference validator (`src/cases/case-02.ts`, `src/cases/case02Schema.ts`, `src/cases/validateCase02.ts`), bilingual locale dictionaries (`src/locales/case02.en.ts`, `src/locales/case02.vi.ts`, `src/locales/ui.ts`), and dual-case store bridge (`src/app/case02Bridge.ts`, `src/app/compose.ts`) for **"Case #02: The Other End"** (*Hồ sơ #02 — Đầu dây bên kia*).

**Sources.**
1. Canonical case brief: [`docs/story/CASE_02_THE_OTHER_END.md`](../../../docs/story/CASE_02_THE_OTHER_END.md) (kept unmodified).
2. Expanded authoritative English script: [`docs/story/case-02-the-other-end.md`](../../../docs/story/case-02-the-other-end.md) (§1–§11).
3. Expanded Vietnamese companion script: [`docs/story/case-02-the-other-end.vi.md`](../../../docs/story/case-02-the-other-end.vi.md) (§1–§11).
4. Workspace steering and agent rules: `.kiro/steering/{product,tech,structure,visual-direction}.md` and `AGENTS.md`.

Section references below (`§6`, `§7`, `§9`, `§10`) refer to `docs/story/case-02-the-other-end.md` and its 1-to-1 Vietnamese companion `docs/story/case-02-the-other-end.vi.md`.

**Player Promise.** In Case #01 (*The Torn Passbook*), the player learned to recognize the second trap. In Case #02 (Margaret Wilson, 67, retired elementary teacher in suburban Ohio; documented loss `$48,500 USD`), the player learns when to say **"this is where the evidence stops"** (*"đến đây thì bằng chứng dừng lại"*): proving that the tech-support alert originated inside a web page (`E1`, `E2`), establishing that Margaret's `19:14` outgoing call preceded the `19:22` remote session (`E3`, `E4`), and keeping the caller's real identity (`"Daniel — Westbridge Support"`) explicitly **unverified** (`INSUFFICIENT`, `E5`, `E6`) rather than overclaiming from two reprints of a single announcement (`"According to the announcement..."` / `"Theo thông báo..."`) or an unlinked same-name business.

**IDs.** Acceptance criteria use stable `R<requirement>.<item>` IDs (for example `R7.4`). Correctness properties use `P1`–`P12`. Removed criteria are marked *withdrawn* without renumbering siblings.

**Time.** No rule in Case #02 depends on elapsed wall-clock time. `ACT1`, `ACT2`, `ACT3`, and `ACT4` have zero countdown timers and zero automatic transitions. `src/engine/case02/` therefore takes no clock input and reads neither `Date` nor `performance.now()`.

**Content.** `Case02Data` holds structural, machine-readable identifiers and constants only (`R1.1`). All player-facing copy lives in `src/locales/case02.en.ts` and `src/locales/case02.vi.ts`, exposed by the engine strictly as language-neutral `Text_Key`s (`case02.*` plus `caseSelect.case03ComingSoonNotice`). Every internal browser page, event log, session audit log, and public lookup result carries a simulated-material badge (`"Simulated dossier material"` / `"Tư liệu mô phỏng"`), and no text uses voice, accent, nationality, or facial photographs as proof of identity (`R12.4`, `R12.5`).

**Boundaries.**
- `src/engine/case02/**` production code is pure deterministic TypeScript obeying `eslint.config.js` `engineBoundary`: zero imports from `react`, `three`, `@react-three/*`, Node built-ins, `src/cases`, `src/locales`, `src/world`, or `src/ui`, and zero DOM, timer, `Date`, or `Math.random` globals (`R2.7`).
- Because `src/ui/selectors-only.test.ts` rejects any `.run` or `['run']` property access across `src/ui` and `src/world`, no Case #02 state object, action, event, or selector view may define a property named `run`; `Case02State` names its run slice `active` (`R2.9`).
- Case #01 files (`src/engine/*.ts`, `src/engine/handlers/*`, `src/engine/props/*`, `src/cases/case-01.ts`, `src/cases/schema.ts`, `src/cases/crossref.ts`, `src/cases/validate.ts`, `src/locales/{vi,en,ui.vi,ui.en}.ts`) and Case #01 specs MUST NOT be modified or reused as Case #02 rules (`R4.9`).

**Out of Scope.** Rendering of the bespoke 6.4 m × 7.2 m × 2.85 m Suburban Ohio Study-Den (`MargaretStudyRoom`), procedural PBR `THREE.DataTexture` materials, `Case02PlayerRig` / `Case02Targeting` / `Case02InteractionMarkers`, enlarged compact Mission HUD, Windows 11-inspired Multi-App Desktop OS (`OBJ_04`), Portrait 5-App Smartphone (`OBJ_05`), skeuomorphic Teacher's Planner (`OBJ_01`) and Accordion Invoices (`OBJ_02`), SVG-yarn 3-Verdict Corkboard (`ACT2`), seated `19:12`–`19:14` POV screen (`ACT3`), *The Notebook* Debrief UI and `1080×1920` Canvas PNG export (`ACT4`), `App.tsx` routing, and Playwright E2E journeys with `virtualPointerLock.ts` belong to the companion spec **`.kiro/specs/case-02-ohio-study-room/`**.

---

## Glossary

- **Case02_Engine**: The pure TypeScript module in `src/engine/case02/`: types, action constructors, `createCase02Engine`, pure reducer `dispatchCase02`, hint resolver, read-only Selectors, `requiredCase02TextKeys`, and `createCase02Store`.
- **createCase02Engine**: Entry point accepting a `Case02_Validation_Result` and returning either `{ ok: true, state }` (with `language: 'EN'`, `reduceEffects: false`, `case02Finished: false`, and `active` in `IDLE`) or `{ ok: false, error: { kind: 'INVALID_CASE_DATA', issues } }`.
- **Case02_Store**: Framework-independent store around `dispatchCase02` exposing `getState`, `dispatch`, `subscribe`, and `subscribeEvents`.
- **Case02_Bridge_Store**: Adapter in `src/app/case02Bridge.ts` projecting `Case02_Store` into an `EngineStore`-compatible interface so shared shell controls (`InteractionChannel`, `TopLayer`, `PauseMenu`, `RestartConfirmation`, `ClickToContinue`, `closeOverlay`) operate without duplicating Case #01 rules.
- **Case02_Data**: Immutable structural dataset in `src/cases/case-02.ts`: `caseId: 'case_02'`, `lossAmountUsd: 48500`, `outgoingCallTime: '19:14'`, `remoteSessionTime: '19:22'`, `evidences` (`E1`–`E6`), `hypotheses` (`H1`–`H3`), `povChoices` (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`), and `ftcResourceUrl`.
- **Case02_Schema**: The Zod 4 schema (`src/cases/case02Schema.ts`) and cross-reference + locale validator (`src/cases/validateCase02.ts`) executed outside `Case02_Engine`.
- **Case02_Validation_Result**: `{ ok: true; data: Case02Data } | { ok: false; issues: Case02ValidationIssue[] }`.
- **Case02_Lifecycle_Phase**: `'IDLE' | 'CASE_BRIEFING' | 'ACT1' | 'ACT2' | 'ACT3' | 'ACT4'`. `'IDLE'` means Case #02 is inactive and the outer shell routes Case #01 / `START_MENU` / `CASE_SELECT`.
- **Case02_Engine_Phase**: Mapping of `Case02_Lifecycle_Phase` where `'IDLE'` maps to `'CASE_SELECT'` and all active phases map to themselves, used by `inputGate` and `Case02_Bridge_Store`.
- **Case02_Active_State**: Everything `Case02_Engine` holds for the current Case #02 playthrough under `state.active` (never named `run`).
- **Case02_Preferences**: Session-scoped `{ language: 'VI' | 'EN'; reduceEffects: boolean; case02Finished: boolean }` stored under `state.prefs` outside `state.active`.
- **Evidence_Card (`E1`–`E6`)**: One of the six forensic evidence items of §6:
  - `E1`: Open news article tab (*Ohio Daily Digest* + embedded alert box & phone number + HTML Source Inspector, `OBJ_04`).
  - `E2`: OS Security Event Viewer + Simulated Official Support Guide comparison (`OBJ_04`).
  - `E3`: Bidirectional cross-match between `"Daniel — Westbridge Support"` in the Teacher's Planner (`OBJ_01`) and the `19:14` (`26m 18s`) Outgoing Call log (`OBJ_05`).
  - `E4`: Remote Support Session Audit Log showing session start at `19:22:08` (`19:22`, `OBJ_04`).
  - `E5`: `"Westbridge Support"` invoices + redacted County Bank statements totaling `$48,500 USD` (`OBJ_02`).
  - `E6`: Bidirectional Simulated Public Lookup combining the Shared-Source Article Diff (`"According to the announcement..."` / `"Theo thông báo..."`) and the unlinked Same-Name Business Registry check (`OBJ_04`).
- **Inspection_Marks**: Sub-evidence boolean facts in `Case02_Active_State` (`notebookChecked`, `callLogChecked`, `articleSourceTraced`, `sameNameChecked`) exposed in `ACT1` via `getCase02InspectionMarks`.
- **Hypothesis (`H1`–`H3`)**: One of the three claims evaluated on the `ACT2` Hypothesis Board (§7).
- **Verdict**: `'REFUTED'` (*Bác bỏ*), `'SUPPORTED'` (*Có căn cứ*), or `'INSUFFICIENT'` (*Chưa đủ căn cứ*).
- **H2_Chronology**: The ordered pair `[earlier, later]` submitted for `H2`, valid iff `['E3', 'E4']` (`19:14` outgoing call before `19:22` remote session).
- **H3_Single_Source_Callout**: Targeted misconception callout triggered when the player submits `H3` with verdict `'SUPPORTED'`, highlighting `"According to the announcement…"` / `"Theo thông báo…"` while keeping all collected evidence and solved hypotheses intact.
- **Causal_Timeline**: The 5-step sequence (`case02.timeline.1`..`5`) revealed on the `ACT2` board once `H1`, `H2`, and `H3` are all solved.
- **Margaret_POV_Step**: `'BEAT_1'` (`19:12`), `'BEAT_2'` (`19:13`), `'DECISION'` (`19:14`), or `'OUTCOME'` in `ACT3` (§9).
- **POV_Choice**: `'CALL_POPUP'`, `'BOOKMARKED_SUPPORT'`, or `'CALL_EMILY'`.
- **Attention_Active**: Boolean state in `ACT3` (`true` on entering `BEAT_1` through `DECISION`, remaining `true` in `OUTCOME` iff `primaryPovChoice === 'CALL_POPUP'`, and easing to `false` when `BOOKMARKED_SUPPORT` or `CALL_EMILY` is chosen or when entering `ACT4`).
- **Historical_Disclaimer**: Persistent notice in `ACT3` and `ACT4` stating that testing or previewing a choice at `19:14` does not alter the original `$48,500` dossier or promise recovery of lost funds.
- **Debrief_Preview_Choice**: Optional `POV_Choice | null` selected in `ACT4`'s inline *"Try another choice from the same moment"* simulator without mutating `primaryPovChoice`.
- **FTC_Resource_URL**: `https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams`.

---

## Requirements

### Requirement 1: Case #02 structural data, Zod schema, and validation

**User Story:** As a case author, I want Case #02's structural dataset and bilingual text validated before any run begins, so that malformed IDs, mismatched chronology rules, bad URLs, or missing translations fail fast at startup.

#### Acceptance Criteria

1. `R1.1` THE `Case02_Data` (`src/cases/case-02.ts`) SHALL define `caseId: 'case_02'`, optional non-player-facing `devTitle`, `lossAmountUsd: 48500`, `outgoingCallTime: '19:14'`, `remoteSessionTime: '19:22'`, the six `evidences` `E1`–`E6` with their `sourceObjects` (`OBJ_01`–`OBJ_05` only; `OBJ_06` holds no evidence), the three `hypotheses` `H1`–`H3` with their `expectedVerdict`, `requiredEvidence`, `requiresChronology`, and `expectedChronology`, the three `povChoices` (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`) with `easesAttention`, and `ftcResourceUrl` equal to `FTC_Resource_URL`, containing zero player-facing copy.
2. `R1.2` WHEN production `Case02_Data` and production `case02Locales` (`{ vi: case02Vi, en: case02En }`) are checked by `validateCase02Data`, THE `Case02_Schema` SHALL accept them and return `{ ok: true, data }`.
3. `R1.3` IF `Case02_Data` has a `caseId` other than `'case_02'`, a `lossAmountUsd` other than `48500`, an `outgoingCallTime` other than `'19:14'`, a `remoteSessionTime` other than `'19:22'`, or an unrecognized object key, THEN THE `Case02_Schema` SHALL reject the input with an issue naming the offending path.
4. `R1.4` IF `Case02_Data` omits, duplicates, or adds any ID outside `E1`–`E6`, `H1`–`H3`, or `CALL_POPUP` / `BOOKMARKED_SUPPORT` / `CALL_EMILY`, or lists a `sourceObjects` entry outside `OBJ_01`–`OBJ_05` or with repeated `sourceObjects`, THEN THE `Case02_Schema` SHALL reject the input with an issue naming the offending field.
5. `R1.5` IF any hypothesis lists fewer than two distinct `requiredEvidence` IDs, shares the exact same `requiredEvidence` set (order-independent) with another hypothesis, sets `requiresChronology: true` without a distinct two-element `expectedChronology` drawn from its `requiredEvidence`, or sets `requiresChronology: false` while providing `expectedChronology`, THEN THE `Case02_Schema` SHALL reject the input naming that hypothesis path.
6. `R1.6` IF `ftcResourceUrl` is not an absolute `https` URL equal to `https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams`, THEN THE `Case02_Schema` SHALL reject the input naming `ftcResourceUrl`.
7. `R1.7` IF any `Text_Key` returned by `requiredCase02TextKeys(data)` is missing in `VI` or `EN`, is empty or whitespace-only, or contains whole-word `TODO` / `TODOs` or `lorem ipsum` (case-insensitive, using the word-boundary rule of `src/cases/crossref.ts`), THEN `validateCase02Data` SHALL reject the locales with an issue naming `<lang>:<key>`.
8. `R1.8` IF `createCase02Engine` receives a rejected `Case02_Validation_Result` (`ok: false`), THEN `createCase02Engine` SHALL return `{ ok: false, error: { kind: 'INVALID_CASE_DATA', issues } }` carrying a defensive copy of the issues and SHALL create no `Case02_State`.
9. `R1.9` FOR ALL `Case02_Data` accepted by `validateCase02Data`, `JSON.parse(JSON.stringify(data))` SHALL re-validate to `{ ok: true, data }` deeply equal to the original.
10. `R1.10` WHEN `composeApp` runs, THE Composition_Root SHALL validate both Case #01 (`validateCaseData`) and Case #02 (`validateCase02Data`); IF either fails, `composeApp` SHALL return `{ ok: false, issues }` without creating any store or `InteractionChannel`.

---

### Requirement 2: Pure deterministic engine, store discipline, and `selectors-only` safety

**User Story:** As a World or UI developer, I want Case #02's state owned by one pure deterministic reducer and store that complies with all repo lint and AST checks, so that every interaction is reproducible in Node without browser globals.

#### Acceptance Criteria

1. `R2.1` THE `Case02_Engine` SHALL hold `prefs`, `nextRunId`, a deep-frozen copy of `caseData`, and `active` (`Case02_Active_State`) as the single source of Case #02 truth.
2. `R2.2` THE `Case02_Engine` SHALL change `Case02_State` only through `dispatchCase02(state, action)`.
3. `R2.3` WHEN `dispatchCase02` receives an action invalid in the current `Case02_Lifecycle_Phase`, blocked by `restartConfirmationVisible`, naming an unknown ID, or repeating an already-completed inspection/preference value, THE `Case02_Engine` SHALL return the exact input `state` reference (`Object.is(next, state) === true`) and an empty `events` array (`[]`).
4. `R2.4` WHEN two fresh `Case02_Engine` states with equal `Case02_Preferences` process the same `Case02Action` sequence, `dispatchCase02` SHALL produce deeply equal `Case02_State` values and deeply equal `Case02Event` sequences (including `runId` and `seq`).
5. `R2.5` THE `Case02_Engine` SHALL compute every transition and hint strictly from `caseData`, `state`, and `action`, without reading any clock, timer, or random source.
6. `R2.6` EVERY `Case02Event` emitted during an `active` run SHALL carry `{ runId: active.runId, seq }` where `seq` starts at `0` for each fresh run and increments by `1` per emitted event.
7. `R2.7` THE production files under `src/engine/case02/**` (excluding `*.test.ts` and `__fixtures__/**`) SHALL import zero modules from `react`, `react-dom`, `three`, `@react-three/*`, Node built-ins, `src/cases`, `src/locales`, `src/world`, or `src/ui`, and SHALL reference zero DOM, timer, `globalThis`/`self`, `Date`, or `Math.random` globals.
8. `R2.8` THE `Case02_Engine` SHALL store zero localized strings in `Case02_State` and SHALL expose player-facing copy exclusively as `Text_Key`s.
9. `R2.9` NO type, state object, action, event, or selector return value in `src/engine/case02/**` SHALL define a property named `run`, so that every consumer under `src/ui/**` and `src/world/**` passes `src/ui/selectors-only.test.ts`.
10. `R2.10` THE `Case02_Store` (`createCase02Store`) SHALL commit `next` state before notifying listeners, notify zero listeners when `next === committed`, take an eligibility snapshot of state and event listeners at the start of each notification round, honor `unsubscribe()` immediately within the same round, and queue re-entrant `dispatch()` calls FIFO behind a `processing` guard.

---

### Requirement 3: Preferences, EN-default fresh session, and live VI/EN & Reduce_Effects sync

**User Story:** As a bilingual or photosensitive player, I want fresh sessions to start in English (`EN`) with instant live switching between `EN` and `VI` and `Reduce effects` in any screen, so that changing preferences never interrupts or alters my investigation.

#### Acceptance Criteria

1. `R3.1` WHEN `createCase02Engine` creates an initial `Case02_State`, THE `Case02_Engine` SHALL initialize `prefs` to `{ language: 'EN', reduceEffects: false, case02Finished: false }`, `nextRunId` to `1001`, and `active` to `freshCase02Active('IDLE', 1000)` (matching `src/engine/state.ts`'s `language: 'EN'` session default).
2. `R3.2` WHEN `SET_CASE02_LANGUAGE` (`'VI'` or `'EN'`) or `SET_CASE02_REDUCE_EFFECTS` (`boolean`) is dispatched in any `Case02_Lifecycle_Phase` (including while `restartConfirmationVisible` is `true`), THE `Case02_Engine` SHALL update `state.prefs` only, leave `state.active` identical by reference, and emit zero events.
3. `R3.3` IF `SET_CASE02_LANGUAGE` carries a value outside `'VI' | 'EN'` or equal to `state.prefs.language`, or `SET_CASE02_REDUCE_EFFECTS` carries a value equal to `state.prefs.reduceEffects`, THEN `dispatchCase02` SHALL return `state` unchanged.
4. `R3.4` WHEN `PROCEED_TO_CASE02_DEBRIEF` transitions `active.phase` from `'ACT3'` to `'ACT4'`, THE `Case02_Engine` SHALL set `prefs.case02Finished = true` for the remainder of the browser session.
5. `R3.5` WHEN Case #02 restarts (`CONFIRM_CASE02_RESTART`, `RESTART_CASE02_PLAY_AGAIN`) or exits to the case board (`EXIT_CASE_02_TO_BOARD`), THE `Case02_Engine` SHALL preserve `state.prefs` (`language`, `reduceEffects`, `case02Finished`) unchanged.
6. `R3.6` WHEN `composeApp` wires Case #01 `store` and Case #02 `case02Store`, THE Composition_Root SHALL synchronize `language` and `reduceEffects` bidirectionally between both stores behind a re-entrancy guard so changing either preference in `START_MENU`, `PauseMenu`, `DebriefScreen`, or `Case02Debrief` updates both stores in the same synchronous turn without infinite recursion.
7. `R3.7` WHEN `Case02_Bridge_Store` receives `SET_LANGUAGE` or `SET_REDUCE_EFFECTS` from shared UI controls (`PauseMenu`, `SettingsControls`), THE `Case02_Bridge_Store` SHALL forward them to `case02Store` as `SET_CASE02_LANGUAGE` and `SET_CASE02_REDUCE_EFFECTS`.

---

### Requirement 4: Case catalog unlock rules, lifecycle routing, and strict Case #01 isolation

**User Story:** As a player on the case board, I want to launch either Case #01 or Case #02 cleanly and see Case #03 unlock to "Coming Soon" once I finish a case, without any state from one case bleeding into the other.

#### Acceptance Criteria

1. `R4.1` WHILE the application is in `CASE_SELECT` with `case02Store` provided, THE Case_Select view SHALL expose both `case_01_dem_xe_so` and `case_02` as `'UNLOCKED'` from session start.
2. `R4.2` WHILE neither `case01Finished` nor `case02Finished` is `true` in the current session, THE Case_Select view SHALL expose `case_03` as `'LOCKED'`, and activating `case_03` SHALL leave both stores unchanged.
3. `R4.3` WHILE `case01Finished || case02Finished` is `true` in the current session, THE Case_Select view SHALL expose `case_03` as `'COMING_SOON'`, and activating `case_03` SHALL show the dismissible notice `caseSelect.case03ComingSoonNotice` (closable by button or `Escape` with focus restored).
4. `R4.4` WHEN `CaseSelect` is rendered without `case02Store` (or when Case #01's internal `getCaseStatus` is queried directly), Case #01's built-in catalog rules (`p29-case-status.test.ts`) SHALL remain 100% unchanged.
5. `R4.5` WHEN `SELECT_CASE_02` is dispatched while `active.phase === 'IDLE'`, THE `Case02_Engine` SHALL transition `active.phase` to `'CASE_BRIEFING'`.
6. `R4.6` WHEN `ACCEPT_CASE_02` is dispatched while `active.phase === 'CASE_BRIEFING'`, THE `Case02_Engine` SHALL transition `active.phase` to `'ACT1'`.
7. `R4.7` WHEN `OPEN_CASE02_BOARD` is dispatched in `'ACT1'`, THE `Case02_Engine` SHALL transition `active.phase` to `'ACT2'`; WHEN `CLOSE_CASE02_BOARD` is dispatched in `'ACT2'`, THE `Case02_Engine` SHALL transition `active.phase` back to `'ACT1'`.
8. `R4.8` THE `Case02_Engine` SHALL change `active.phase` only along the edges `IDLE -> CASE_BRIEFING`, `CASE_BRIEFING -> ACT1`, `ACT1 <-> ACT2`, `ACT2 -> ACT3` (`PRESS_CASE02_RECONSTRUCT`), `ACT3 -> ACT4` (`PROCEED_TO_CASE02_DEBRIEF`), `CASE_BRIEFING | ACT4 -> IDLE` (`EXIT_CASE_02_TO_BOARD`), `ACT4 -> CASE_BRIEFING` (`RESTART_CASE02_PLAY_AGAIN`), and `ACT1 | ACT2 | ACT3 -> CASE_BRIEFING` (`CONFIRM_CASE02_RESTART`).
9. `R4.9` DISPATCHING any sequence of `Case02Action`s on `case02Store` (other than shared `language`/`reduceEffects` sync) SHALL leave Case #01 `store.getState().run` (`collectedClues`, `solvedConclusions`, `phoneUnlocked`, `pinKnown`, `trap`, `mistakenTransfer`, `finalChoice`) untouched, and Case #02 SHALL never reference PIN `2009`, `TRAP_01`, `CLUE_01`–`CLUE_07`, `DED_01`–`DED_03`, or Ms. Lan's 5-skill scoring.
10. `R4.10` `getCase02EnginePhase(state)` SHALL return `'CASE_SELECT'` when `active.phase === 'IDLE'` and `active.phase` otherwise, and `Case02_Bridge_Store` SHALL forward `OPEN_DEDUCTION_BOARD`, `CLOSE_DEDUCTION_BOARD`, `REQUEST_HINT`, `REQUEST_RESTART`, `CONFIRM_RESTART`, and `CANCEL_RESTART` to their corresponding `Case02Action`s.

---

### Requirement 5: Multi-app forensic clue acquisition (`E1`–`E6`) and decorative non-gating `OBJ_03`

**User Story:** As a player investigating Margaret's study at `20:15`, I want to inspect her planner, invoices, multi-app desktop computer, and phone in any order—including cross-matching paired records in either direction—so that my evidence journal reflects genuine forensic work without pixel-hunting decorative items.

#### Acceptance Criteria

1. `R5.1` WHEN `INSPECT_SAVED_ALERT_TAB` is dispatched in `'ACT1'` (`OBJ_04` Browser Tab 1 — *Ohio Daily Digest* + pop-up + HTML Source Inspector) while `'E1'` is uncollected, THE `Case02_Engine` SHALL add `'E1'` to `collectedEvidence` and emit `EVIDENCE_COLLECTED('E1')`.
2. `R5.2` WHEN `COMPARE_SECURITY_AND_GUIDE` is dispatched in `'ACT1'` (`OBJ_04` OS Event Viewer + Official Support Guide) while `'E2'` is uncollected, THE `Case02_Engine` SHALL add `'E2'` to `collectedEvidence` and emit `EVIDENCE_COLLECTED('E2')`.
3. `R5.3` WHEN `CHECK_NOTEBOOK_ENTRY` is dispatched in `'ACT1'` (`OBJ_01` Teacher's Planner `"Daniel — Westbridge Support"`), THE `Case02_Engine` SHALL set `notebookChecked = true`, and IF `callLogChecked` is already `true` and `'E3'` is uncollected, SHALL also add `'E3'` to `collectedEvidence` and emit `EVIDENCE_COLLECTED('E3')`.
4. `R5.4` WHEN `CHECK_OUTGOING_CALL` is dispatched in `'ACT1'` (`OBJ_05` Recents `19:14` `26m 18s` outgoing call to `+1 (800) 555-0194`), THE `Case02_Engine` SHALL set `callLogChecked = true`, and IF `notebookChecked` is already `true` and `'E3'` is uncollected, SHALL also add `'E3'` to `collectedEvidence` and emit `EVIDENCE_COLLECTED('E3')`.
5. `R5.5` WHILE only one of `notebookChecked` or `callLogChecked` is `true`, THE `Case02_Engine` SHALL keep `'E3'` uncollected.
6. `R5.6` WHEN `INSPECT_SESSION_LOG` is dispatched in `'ACT1'` (`OBJ_04` Remote Support Session Audit Log `19:22:08` / `19:22`) while `'E4'` is uncollected, THE `Case02_Engine` SHALL add `'E4'` to `collectedEvidence` and emit `EVIDENCE_COLLECTED('E4')`.
7. `R5.7` WHEN `INSPECT_INVOICES` is dispatched in `'ACT1'` (`OBJ_02` `"Westbridge Support"` invoices + redacted bank statements `$48,500`) while `'E5'` is uncollected, THE `Case02_Engine` SHALL add `'E5'` to `collectedEvidence` and emit `EVIDENCE_COLLECTED('E5')`.
8. `R5.8` WHEN `TRACE_PUBLIC_ARTICLES` is dispatched in `'ACT1'` (`OBJ_04` Shared-Source Diff highlighting `"According to the announcement..."` / `"Theo thông báo..."`), THE `Case02_Engine` SHALL set `articleSourceTraced = true`, and IF `sameNameChecked` is already `true` and `'E6'` is uncollected, SHALL also add `'E6'` to `collectedEvidence` and emit `EVIDENCE_COLLECTED('E6')`.
9. `R5.9` WHEN `CHECK_SAME_NAME_BUSINESS` is dispatched in `'ACT1'` (`OBJ_04` Business Registry same-name `"Westbridge Support"` check), THE `Case02_Engine` SHALL set `sameNameChecked = true`, and IF `articleSourceTraced` is already `true` and `'E6'` is uncollected, SHALL also add `'E6'` to `collectedEvidence` and emit `EVIDENCE_COLLECTED('E6')`.
10. `R5.10` WHILE only one of `articleSourceTraced` or `sameNameChecked` is `true`, THE `Case02_Engine` SHALL keep `'E6'` uncollected.
11. `R5.11` THE `Case02_Engine` SHALL accept `ACT1` inspection actions in any order, store `collectedEvidence` in canonical ascending order (`'E1'`..`'E6'`) without duplicates, and treat any repeated inspection action or any `ACT1` inspection action dispatched outside `'ACT1'` as a strict no-op emitting zero events.
12. `R5.12` `OBJ_03` (East Fireplace Mantel portrait of Margaret & Emily, `"34 Years — Maple Grove Elementary"` plaque, and mantel clock) SHALL require zero engine actions, collect zero evidence, and never gate `ACT2`, `ACT3`, or `ACT4`.

---

### Requirement 6: HUD stage, clock, journal, and inspection-mark selectors

**User Story:** As a UI developer, I want read-only selectors for the Case #02 HUD, clock, journal, and `ACT1` inspection marks with explicit unavailable values outside their phases, so that UI components render purely from selectors.

#### Acceptance Criteria

1. `R6.1` WHILE `active.phase` is `'ACT1'` or `'ACT2'`, `getCase02HudHeader(state)` SHALL return `{ caseTitleKey: 'case02.case.title', locationKey: 'case02.hud.location', foundCount, totalCount: 6, counterKey: 'case02.hud.evidenceCounter' }` where `foundCount === active.collectedEvidence.length`; outside `'ACT1'`/`'ACT2'` it SHALL return `null`.
2. `R6.2` WHILE `active.phase` is `'ACT1'`, `'ACT2'`, or `'ACT3'`, `getCase02Stage(state)` SHALL return `{ stage, objectiveKey, questionKey }` using this priority order:
   - In `'ACT3'`: `'decision'` when `act3Step` is `'DECISION'` or `'OUTCOME'`, else `'flashback'`.
   - In `'ACT1'` or `'ACT2'`: `'reconstruct'` when all 3 hypotheses are solved and `!rewindHappened`; else `'deduce'` when all 6 evidence items are collected; else `'matchCall'` when `notebookChecked !== callLogChecked`; else `'investigate'`.
   Outside `'ACT1'`–`'ACT3'`, `getCase02Stage(state)` SHALL return `null`.
3. `R6.3` `getCase02ClockKey(state)` SHALL return `'case02.clock.present'` (`20:15`) in `'ACT1'` and `'ACT2'`, `'case02.clock.beat1'` (`19:12`) in `'ACT3'` `BEAT_1`, `'case02.clock.beat2'` (`19:13`) in `'ACT3'` `BEAT_2`, `'case02.clock.decision'` (`19:14`) in `'ACT3'` `DECISION` and `OUTCOME`, and `null` outside `'ACT1'`–`'ACT3'`.
4. `R6.4` WHILE `active.phase` is `'ACT1'`, `'ACT2'`, `'ACT3'`, or `'ACT4'`, `getCase02Journal(state)` SHALL return `Case02JournalCard[]` (`{ evidenceId, titleKey, summaryKey }`) in canonical `E1`..`E6` order for all collected evidence, and `[]` in `'IDLE'` or `'CASE_BRIEFING'`.
5. `R6.5` WHILE `active.phase` is `'ACT1'`, `'ACT2'`, `'ACT3'`, or `'ACT4'`, `getCase02CollectedEvidence(state)` SHALL return `active.collectedEvidence`, and `[]` in `'IDLE'` or `'CASE_BRIEFING'`.
6. `R6.6` WHILE `active.phase === 'ACT1'`, `getCase02InspectionMarks(state)` SHALL return `{ notebookChecked, callLogChecked, articleSourceTraced, sameNameChecked, e1Inspected, e2Inspected, e4Inspected, e5Inspected }`, and `null` in every phase other than `'ACT1'`.
7. `R6.7` EVERY Case #02 selector SHALL be a pure read-only function that mutates no state and emits no events.
8. `R6.8` EVERY phase-scoped Case #02 selector (`getCase02HudHeader`, `getCase02Stage`, `getCase02ClockKey`, `getCase02InspectionMarks`, `getCase02CurrentHint`, `getCase02BoardView`, `getCase02Act3View`, `getCase02DebriefView`) SHALL return its documented `Unavailable_Result` (`null` or `[]`) outside its applicable phases.

---

### Requirement 7: Three-verdict Hypothesis Board (`ACT2`), `H2` chronology, and `H3` single-source callout

**User Story:** As a player on the Hypothesis Board, I want to judge each claim as Refuted, Supported, or Insufficient Evidence—and see why two articles quoting one press release cannot prove `H3`—without ever losing my collected clues when I revise a verdict.

#### Acceptance Criteria

1. `R7.1` WHILE `active.phase === 'ACT2'`, `getCase02BoardView(state)` SHALL expose `collectedEvidence`, the three `hypotheses` (`H1`–`H3`, each with `statementKey`, `solved`, `verdict`, `verdictKey`, `summaryKey`, `requiresChronology`), `solvedHypotheses`, `h3SingleSourceCalloutVisible`, `h3CalloutKey`, `lastFeedback`, `feedbackKey`, `wrongAttempts`, `timelineVisible`, `timelineKeys`, and `reconstructAvailable`; outside `'ACT2'` it SHALL return `null`.
2. `R7.2` IF `SUBMIT_HYPOTHESIS` is dispatched outside `'ACT2'`, or carries an unknown `hypothesisId` (outside `'H1'`..`'H3'`), an unknown `verdict` (outside `'REFUTED' | 'SUPPORTED' | 'INSUFFICIENT'`), any entry in `evidenceIds` outside `CASE02_EVIDENCE_IDS` (`'E1'`..`'E6'`), any non-`null` entry in `chronology` outside `CASE02_EVIDENCE_IDS` (`'E1'`..`'E6'`), or an already-solved `hypothesisId`, THEN `dispatchCase02` SHALL leave `Case02_State` unchanged (`Object.is(next, state) === true` and `events: []`).
3. `R7.3` WHEN `SUBMIT_HYPOTHESIS` passes `R7.2` in `'ACT2'` for unsolved `'H3'` with `verdict === 'SUPPORTED'`, THE `Case02_Engine` SHALL set `h3SingleSourceCalloutVisible = true`, set `lastFeedback = 'H3_SINGLE_SOURCE'` (exposing `case02.board.h3Callout` highlighting `"According to the announcement…"` / `"Theo thông báo…"`), increment `wrongAttempts` by `1`, and keep `collectedEvidence` and `solvedHypotheses` completely intact.
4. `R7.4` WHEN `DISMISS_H3_CALLOUT` is dispatched in `'ACT2'` while `h3SingleSourceCalloutVisible` is `true` (or `lastFeedback === 'H3_SINGLE_SOURCE'`), THE `Case02_Engine` SHALL clear `h3SingleSourceCalloutVisible` to `false` and `lastFeedback` to `null` while keeping `collectedEvidence`, `solvedHypotheses`, and `wrongAttempts` unchanged.
5. `R7.5` WHEN `SUBMIT_HYPOTHESIS` passes `R7.2` in `'ACT2'` for an unsolved hypothesis (other than `'H3'` + `'SUPPORTED'`), THE `Case02_Engine` SHALL check in order:
   - **Evidence match:** `evidenceIds` contains no duplicate entries, every entry is in `active.collectedEvidence`, and as a set `evidenceIds` equals the hypothesis's `requiredEvidence` (`{'E1','E2'}` for `H1`, `{'E3','E4'}` for `H2`, `{'E5','E6'}` for `H3`); otherwise increment `wrongAttempts`, set `h3SingleSourceCalloutVisible = false`, and set `lastFeedback = 'WRONG_EVIDENCE'`.
   - **Verdict match:** `verdict === expectedVerdict` (`'REFUTED'` for `H1`, `'SUPPORTED'` for `H2`, `'INSUFFICIENT'` for `H3`); otherwise increment `wrongAttempts`, set `h3SingleSourceCalloutVisible = false`, and set `lastFeedback = 'WRONG_VERDICT'`.
   - **Chronology match (for `H2`):** `chronology` equals `['E3', 'E4']` (`19:14` outgoing call before `19:22` remote session); if `chronology` is `['E4', 'E3']` or otherwise mismatched, increment `wrongAttempts`, set `h3SingleSourceCalloutVisible = false`, and set `lastFeedback = 'WRONG_ORDER'`.
6. `R7.6` WHEN a `SUBMIT_HYPOTHESIS` action satisfies evidence, verdict, and (for `H2`) chronology, THE `Case02_Engine` SHALL add `hypothesisId` to `solvedHypotheses` (canonical order `H1`..`H3`), set `h3SingleSourceCalloutVisible = false`, and set `lastFeedback = null`.
7. `R7.7` THE `Case02_Engine` SHALL allow `H1`, `H2`, and `H3` to be solved in any of the 6 permutation orders, and solving `H3` while `H1` or `H2` remains unsolved SHALL keep `timelineVisible = false` and `reconstructAvailable = false`.
8. `R7.8` NEVER SHALL any `SUBMIT_HYPOTHESIS`, `DISMISS_H3_CALLOUT`, or `CLOSE_CASE02_BOARD` action remove an entry from `collectedEvidence` or `solvedHypotheses` or clear an `ACT1` inspection mark.
9. `R7.9` WHEN all three hypotheses (`H1`, `H2`, `H3`) are solved in `'ACT2'`, THE `Case02_Engine` SHALL keep `active.phase === 'ACT2'`, set `timelineVisible = true`, expose the 5 `Causal_Timeline` keys (`case02.timeline.1`..`5`), and set `reconstructAvailable = !active.rewindHappened`.
10. `R7.10` WHEN the player closes the board (`CLOSE_CASE02_BOARD`: `'ACT2' -> 'ACT1'`) and later reopens it (`OPEN_CASE02_BOARD`: `'ACT1' -> 'ACT2'`), THE `Case02_Engine` SHALL preserve `collectedEvidence`, `solvedHypotheses`, `wrongAttempts`, `timelineVisible`, and `reconstructAvailable`.

---

### Requirement 8: Deterministic assistant hints

**User Story:** As a player who gets stuck during investigation or hypothesis evaluation, I want `H` to give a deterministic, non-punitive nudge toward what remains unchecked, without ever spoiling unrelated steps or pointing to decorative props.

#### Acceptance Criteria

1. `R8.1` WHEN `REQUEST_CASE02_HINT` is dispatched in `'ACT1'` or `'ACT2'` while fewer than 6 evidence items are collected, THE `Case02_Engine` SHALL increment `hintCount` and set `currentHint` to `{ tier: 'AREA', object }` for the first object in fixed order `['OBJ_01', 'OBJ_02', 'OBJ_04', 'OBJ_05']` that still has an uncompleted forensic check (`OBJ_03` is never selected).
2. `R8.2` WHEN `REQUEST_CASE02_HINT` is dispatched in `'ACT1'` or `'ACT2'` while all 6 evidence items are collected, at least one hypothesis is unsolved, and `wrongAttempts < 2`, THE `Case02_Engine` SHALL increment `hintCount` and set `currentHint` to `{ tier: 'HYPOTHESIS_QUESTION', hypothesisId }` for the first unsolved hypothesis in `['H1', 'H2', 'H3']`.
3. `R8.3` WHEN `REQUEST_CASE02_HINT` is dispatched in `'ACT1'` or `'ACT2'` while all 6 evidence items are collected, at least one hypothesis is unsolved, and `wrongAttempts >= 2`, THE `Case02_Engine` SHALL increment `hintCount` and set `currentHint` to `{ tier: 'HYPOTHESIS_GUIDE', hypothesisId, evidenceIds, verdict }` for the first unsolved hypothesis in `['H1', 'H2', 'H3']`.
4. `R8.4` WHEN `REQUEST_CASE02_HINT` is dispatched in `'ACT1'` or `'ACT2'` while all 3 hypotheses are solved and `!rewindHappened`, THE `Case02_Engine` SHALL increment `hintCount` and set `currentHint` to `{ tier: 'RECONSTRUCT_POINTER' }`.
5. `R8.5` AFTER any action in `'ACT1'` or `'ACT2'`, IF `currentHint` names an `AREA` object whose forensic checks are now all complete, names a hypothesis that is now solved, or `rewindHappened` becomes `true`, THEN `maybeClearCase02Hint` SHALL clear `currentHint` to `null` without auto-computing a replacement hint.
6. `R8.6` IF `REQUEST_CASE02_HINT` is dispatched outside `'ACT1'` and `'ACT2'`, THEN `dispatchCase02` SHALL leave `Case02_State` unchanged.
7. `R8.7` REQUESTING hints SHALL never alter `collectedEvidence`, `solvedHypotheses`, `primaryPovChoice`, or `prefs.case02Finished`.

---

### Requirement 9: Reconstruct gate and Margaret `19:12`–`19:14` POV (`ACT3`)

**User Story:** As a player stepping into Margaret's shoes before the `19:14` call, I want to read the scene at my own pace with zero countdown timer, see the `$48,500` historical-record disclaimer throughout, and experience how switching verification sources immediately eases the alert's pressure.

#### Acceptance Criteria

1. `R9.1` WHEN `PRESS_CASE02_RECONSTRUCT` is dispatched in `'ACT2'` while all 3 hypotheses are solved and `!rewindHappened`, THE `Case02_Engine` SHALL set `rewindHappened = true`, transition `active.phase` to `'ACT3'`, set `act3Step = 'BEAT_1'`, set `attentionActive = true`, clear `h3SingleSourceCalloutVisible`, `lastFeedback`, and `currentHint`, and emit `CASE02_RECONSTRUCTED` once.
2. `R9.2` IF `PRESS_CASE02_RECONSTRUCT` is dispatched outside `'ACT2'`, before all 3 hypotheses are solved, or after `rewindHappened` is `true`, THEN `dispatchCase02` SHALL leave `Case02_State` unchanged and emit zero events.
3. `R9.3` WHILE `active.phase === 'ACT3'`, `getCase02Act3View(state)` SHALL expose `step`, `clockKey` (`19:12` -> `19:13` -> `19:14`), `attentionActive`, `disclaimerKey` (`case02.act3.historicalDisclaimer`, stating the `$48,500` historical dossier remains unchanged), `beatContentKey`, `canAdvance`, `choices`, `chosenPov`, `outcomeReactionKey`, `outcomeExplanationKey`, and `canProceedToDebrief`.
4. `R9.4` WHEN `ADVANCE_CASE02_ACT3` is dispatched in `'ACT3'`, THE `Case02_Engine` SHALL advance `'BEAT_1' -> 'BEAT_2'` and `'BEAT_2' -> 'DECISION'`, and SHALL leave `Case02_State` unchanged in `'DECISION'`, in `'OUTCOME'`, or outside `'ACT3'`.
5. `R9.5` WHILE `act3Step === 'DECISION'`, `getCase02Act3View(state)` SHALL expose the 3 `POV_Choice` options (`'CALL_POPUP'`, `'BOOKMARKED_SUPPORT'`, `'CALL_EMILY'`) with zero countdown and zero automatic choice.
6. `R9.6` WHEN `CHOOSE_CASE02_POV` is dispatched in `'ACT3'` while `act3Step === 'DECISION'` with a valid `POV_Choice`, THE `Case02_Engine` SHALL record `primaryPovChoice = action.choice`, transition `act3Step` to `'OUTCOME'`, and set `attentionActive` to `true` for `'CALL_POPUP'` and `false` for `'BOOKMARKED_SUPPORT'` and `'CALL_EMILY'`.
7. `R9.7` IF `CHOOSE_CASE02_POV` is dispatched outside `'ACT3'`, in `'BEAT_1'`, `'BEAT_2'`, or `'OUTCOME'` (after `primaryPovChoice` is already recorded), or with an invalid choice value, THEN `dispatchCase02` SHALL leave `Case02_State` unchanged so `primaryPovChoice` is recorded at most once per run.
8. `R9.8` WHILE `act3Step === 'OUTCOME'`, `getCase02Act3View(state)` SHALL expose the chosen option's `outcomeReactionKey` and 1-sentence `outcomeExplanationKey` (§9) and set `canProceedToDebrief = true`.
9. `R9.9` WHEN `PROCEED_TO_CASE02_DEBRIEF` is dispatched in `'ACT3'` while `act3Step === 'OUTCOME'` and `primaryPovChoice !== null`, THE `Case02_Engine` SHALL transition `active.phase` to `'ACT4'`, set `act3Step = null`, set `attentionActive = false`, and set `prefs.case02Finished = true`.
10. `R9.10` IF `PROCEED_TO_CASE02_DEBRIEF` is dispatched before `OUTCOME` or outside `'ACT3'`, THEN `dispatchCase02` SHALL leave `Case02_State` unchanged, ensuring `'ACT4'` is unreachable without a recorded `primaryPovChoice`.

---

### Requirement 10: *The Notebook* Debrief (`ACT4`), inline `19:14` preview isolation, Rule Card, and FTC link

**User Story:** As a player concluding the case in *The Notebook*, I want to see what was proven alongside what remains unverified, preview another `19:14` verification choice without rewriting the `$48,500` historical record, export the 3-step Rule Card, and open the verified FTC guide.

#### Acceptance Criteria

1. `R10.1` WHILE `active.phase === 'ACT4'` and `primaryPovChoice !== null`, `getCase02DebriefView(state)` SHALL expose:
   - `notebookNoteKey` (`"Name given on the call. Identity unverified."` / `"Tên được cung cấp trong cuộc gọi. Danh tính chưa xác minh."` beneath `"Daniel — Westbridge Support"`),
   - `margaretLineKey` and `emilyLineKey`,
   - `summaryKeys` (`whatHappenedKey`, `decisiveEvidenceKey`, `whatRemainsUnknownKey`),
   - `primaryChoice`, `primaryLabelKey`, `primaryReactionKey`, `primaryExplanationKey`,
   - `historicalDisclaimerKey` (`case02.debrief.historicalDisclaimer`),
   - `alternativeChoices` (the 2 `POV_Choice` options not equal to `primaryChoice`),
   - `previewChoice` and `previewView` (`null` until a preview choice is selected),
   - `ruleCardKeys` (`case02.debrief.rule.1`..`3`) and `ruleCardTakeawayKey`,
   - `ftcResource` (`{ url: FTC_Resource_URL, titleKey, descriptionKey }`),
   - `fictionNoteKey`;
   and SHALL return `null` outside `'ACT4'`.
2. `R10.2` WHEN `PREVIEW_CASE02_DEBRIEF_CHOICE` is dispatched in `'ACT4'` with a valid `POV_Choice` or `null`, THE `Case02_Engine` SHALL update `active.debriefPreviewChoice` only and SHALL leave `primaryPovChoice`, `collectedEvidence`, `solvedHypotheses`, `runId`, and `prefs.case02Finished` unchanged.
3. `R10.3` IF `PREVIEW_CASE02_DEBRIEF_CHOICE` is dispatched outside `'ACT4'` or with an invalid non-null choice value, THEN `dispatchCase02` SHALL leave `Case02_State` unchanged.
4. `R10.4` THE `historicalDisclaimerKey` and `POV_Choice` reaction/explanation entries SHALL state clearly that previewing an alternative choice simulates only the next verification step at `19:14`, keep the original `$48,500` dossier intact, and make zero promise of recovering lost funds.
5. `R10.5` THE `ruleCardTakeawayKey` and `ruleCardKeys` (`1`..`3`) SHALL expose the 3-step Case #02 takeaway in both languages (*"Close the alert. Find support independently. Check the original source before trusting two accounts."* / *"Đóng cảnh báo. Tự tìm kênh hỗ trợ. Kiểm tra nguồn gốc trước khi tin hai lời kể."*) for the `1080×1920` portrait PNG Rule Card exporter.
6. `R10.6` THE `ftcResource.url` exposed by `getCase02DebriefView` SHALL equal `https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams` in both `EN` and `VI`, paired with `fictionNoteKey` separating the fictional `"Westbridge Support"` dossier from the real FTC resource.

---

### Requirement 11: Restart confirmation, replay, and run-identity reset

**User Story:** As a player pausing mid-run or finishing *The Notebook*, I want restarting or returning to the case board to ask confirmation when in progress, wipe run facts cleanly with a new run ID, and keep my preferences.

#### Acceptance Criteria

1. `R11.1` WHEN `REQUEST_CASE02_RESTART` is dispatched in `'ACT1'`, `'ACT2'`, or `'ACT3'` while `restartConfirmationVisible` is `false`, THE `Case02_Engine` SHALL set `restartConfirmationVisible = true` and leave every other field of `active` unchanged; outside `'ACT1'`–`'ACT3'` it SHALL be a no-op.
2. `R11.2` WHILE `active.restartConfirmationVisible` is `true`, THE `Case02_Engine` SHALL accept only `CONFIRM_CASE02_RESTART`, `CANCEL_CASE02_RESTART`, `SET_CASE02_LANGUAGE`, and `SET_CASE02_REDUCE_EFFECTS`, treating every other `Case02Action` as a no-op.
3. `R11.3` WHEN `CANCEL_CASE02_RESTART` is dispatched while `restartConfirmationVisible` is `true`, THE `Case02_Engine` SHALL set `restartConfirmationVisible = false`, restoring `active` to the exact value it held before `REQUEST_CASE02_RESTART`.
4. `R11.4` WHEN `CONFIRM_CASE02_RESTART` is dispatched while `restartConfirmationVisible` is `true`, THE `Case02_Engine` SHALL replace `active` with `freshCase02Active('CASE_BRIEFING', state.nextRunId)`, increment `nextRunId` by `1`, and preserve `state.prefs`.
5. `R11.5` WHEN `RESTART_CASE02_PLAY_AGAIN` is dispatched in `'ACT4'`, THE `Case02_Engine` SHALL replace `active` with `freshCase02Active('CASE_BRIEFING', state.nextRunId)`, increment `nextRunId` by `1`, and preserve `state.prefs`.
6. `R11.6` WHEN `EXIT_CASE_02_TO_BOARD` is dispatched in `'CASE_BRIEFING'` or `'ACT4'`, THE `Case02_Engine` SHALL replace `active` with `freshCase02Active('IDLE', state.nextRunId)`, increment `nextRunId` by `1`, and preserve `state.prefs`.
7. `R11.7` EVERY fresh `Case02_Active_State` created by `CONFIRM_CASE02_RESTART`, `RESTART_CASE02_PLAY_AGAIN`, or `EXIT_CASE_02_TO_BOARD` SHALL reset `nextSeq = 0`, all 4 `Inspection_Marks` to `false`, `collectedEvidence` to `[]`, `solvedHypotheses` to `[]`, `h3SingleSourceCalloutVisible = false`, `lastFeedback = null`, `wrongAttempts = 0`, `rewindHappened = false`, `hintCount = 0`, `currentHint = null`, `act3Step = null`, `primaryPovChoice = null`, `attentionActive = false`, `debriefPreviewChoice = null`, and `restartConfirmationVisible = false`.

---

### Requirement 12: Bilingual locale parity, simulated-dossier badges, and non-stereotyping guardrails

**User Story:** As a maintainer of an educational bilingual game, I want automated checks guaranteeing full EN/VI parity, forensic timestamp consistency, simulated-material labeling, non-stereotyping copy, and zero Case #01 text collisions.

#### Acceptance Criteria

1. `R12.1` `Object.keys(case02En)` and `Object.keys(case02Vi)` SHALL be identical sets equal to `requiredCase02TextKeys(case02).map((k) => k.key)`, with every string NFC-normalized, non-empty, and free of `TODO`/`TODOs` and `lorem ipsum`.
2. `R12.2` NO key in `case02En` or `case02Vi` SHALL collide with any key in Case #01's dictionaries (`src/locales/{vi,en,ui.vi,ui.en}.ts`), and `t(language, key, vars)` in `src/locales/ui.ts` SHALL resolve every `case02.*` key and `caseSelect.case03ComingSoonNotice` in both `'EN'` and `'VI'` with matching `{placeholder}` variables (`{found}`, `{total}`).
3. `R12.3` THE `case02En` and `case02Vi` entries SHALL preserve the exact narrative anchors from `docs/story/case-02-the-other-end.{md,vi.md}`:
   - `$48,500` / `48.500 USD` historical loss,
   - `19:14` outgoing call (`+1 (800) 555-0194`, `26m 18s`) and `"Daniel — Westbridge Support"` planner note,
   - `19:22:08` (`19:22`) remote support session audit timestamp,
   - `"According to the announcement"` (EN) / `"Theo thông báo"` (VI) in both `E6` articles and in `case02.board.h3Callout`,
   - `"Simulated dossier material"` (EN) / `"Tư liệu mô phỏng"` (VI) in `case02.simulatedBadge`.
4. `R12.4` NO entry in `case02En` or `case02Vi` SHALL cite a person's voice, accent, nationality, ethnicity, or facial photograph as evidence of scammer identity or guilt.
5. `R12.5` NO entry in `case02En` or `case02Vi` SHALL contain Case #01 artefacts (`2009`, `20,000,000`, `20.000.000`, `300,000,000`, `300.000.000`, `ProTrade`, `Master Quang`, `Trần Quang`, `Lt. Col. Hung`, `Trung tá Hùng`).

---

## Summary of Correctness Properties (`P1`–`P12`)

| ID | Property | Validates |
|---|---|---|
| `P1` | Evidence collection idempotency, canonical `E1..E6` ordering, and once-per-run `EVIDENCE_COLLECTED` emission | `R5.1`–`R5.12`, `R6.1` |
| `P2` | Bidirectional cross-match completeness for `E3` (`OBJ_01` + `OBJ_05`) and `E6` (Shared-Source Diff + Business Registry) | `R5.3`–`R5.5`, `R5.8`–`R5.10` |
| `P3` | Three-verdict hypothesis resolution (`H1` `REFUTED`, `H2` `SUPPORTED` + `['E3','E4']`, `H3` `INSUFFICIENT`) across all 6 solve permutations | `R7.2`, `R7.5`–`R7.7`, `R7.9` |
| `P4` | `H3` single-source misconception (`SUPPORTED` on `H3`) exposes callout and never removes collected evidence or solved hypotheses | `R7.3`, `R7.4`, `R7.8` |
| `P5` | `ACT1 <-> ACT2` board open/close round-trip preserves evidence, marks, solved hypotheses, and `wrongAttempts` | `R4.7`, `R7.8`, `R7.10` |
| `P6` | Reconstruct gate availability and at-most-once `CASE02_RECONSTRUCTED` transition to `ACT3` `BEAT_1` | `R7.9`, `R9.1`, `R9.2` |
| `P7` | Player-paced `ACT3` progression, single immutable `primaryPovChoice`, `attentionActive` easing, and `ACT4` reachability guard | `R9.4`–`R9.10` |
| `P8` | `ACT4` *The Notebook* inline `19:14` preview isolation (`PREVIEW_CASE02_DEBRIEF_CHOICE` never mutates historical record or `primaryPovChoice`) | `R10.1`–`R10.4` |
| `P9` | Pure reducer determinism and live preference (`VI`/`EN`, `reduceEffects`) invariance | `R2.3`–`R2.6`, `R3.1`–`R3.3` |
| `P10` | Restart confirmation modal guard, cancel round-trip, monotonic `runId` reset, and Case #01 state isolation | `R3.5`, `R4.9`, `R11.1`–`R11.7` |
| `P11` | `Case02Store` reducer-oracle equivalence, snapshot listener discipline, and zero stale-run events | `R2.10`, `R11.4`–`R11.6` |
| `P12` | Phase-scoped selector `Unavailable_Result` discipline and `Case02_Schema` JSON round-trip & mutation rejection | `R1.2`–`R1.9`, `R6.1`–`R6.8` |
