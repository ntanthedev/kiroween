# Requirements Document

## Introduction

`case-02-the-other-end` specifies **Case #02: The Other End** (*Hồ sơ #02 — Đầu dây bên kia*) as a complete, independently playable 5–7 minute desktop case alongside **Case #01: The Torn Passbook** (*Hồ sơ #01 — Đêm Xé Sổ*). Sources of truth: [`docs/story/CASE_02_THE_OTHER_END.md`](../../../docs/story/CASE_02_THE_OTHER_END.md) for plot, `E1`–`E6` evidence, `H1`–`H3` hypotheses, Margaret's POV reconstruction choices, The Notebook debrief, and acceptance criteria; and `.kiro/steering/{product,tech,structure}.md` for architecture, dependency boundaries, and quality constraints.

**Player Promise.** In Case #01, the player learned to recognize the second trap. In Case #02 (Margaret Wilson, 67, retired teacher in Ohio, $48,500 USD loss), the player learns when to say **"this is where the evidence stops"** (*"đến đây thì bằng chứng dừng lại"*): proving where the browser alert originated, establishing the sequence of events (`19:14` outgoing call before `19:22` remote session), and keeping the caller's identity ("Daniel — Westbridge Support") explicitly **unverified** rather than overclaiming from a single republished press release or a same-name business.

**IDs and Stability.** Acceptance criteria use `C2-R<req>.<item>` (e.g., `C2-R3.2`). Correctness properties use `C2-P1` through `C2-P10`. Case #01 specs (`.kiro/specs/{case-engine,investigation-room,rewind-and-debrief,case-01-environment-art}/*`), Case #01 engine rules (`src/engine/*.ts`), PIN `2009`, `TRAP_01` 20M VND flood, and Ms. Lan's 5-skill scoring rules MUST NOT be modified or reused as Case #02 logic.

**Boundaries.**
- `src/engine/case02/` is pure, deterministic TypeScript: zero React, Three.js, DOM, `Date`, `Math.random`, `src/cases`, `src/locales`, `src/world`, or `src/ui` imports.
- Because `src/ui/selectors-only.test.ts` bans any `.run` property access in `src/ui` and `src/world`, no Case #02 state or selector type may name a property `run` (use `active` instead).
- All internal browser pages and search results are labeled `"Tư liệu mô phỏng"` (VI) / `"Simulated dossier material"` (EN). Fictional Westbridge dossier content is strictly separated from the real educational FTC link in ACT4.

## Glossary

- **Case_02_Catalog_Entry**: The `case_02` entry in `CASE_CATALOG` (`Case #02 — The Other End` / `Hồ sơ #02 — Đầu dây bên kia`).
- **Case_03_Catalog_Entry**: The `case_03` entry in `CASE_CATALOG`, which stays `LOCKED` until either Case #01 or Case #02 finishes in the session, then becomes `COMING_SOON`.
- **Case02Engine**: The isolated, pure deterministic state engine in `src/engine/case02/` managing Case #02 `active` run state, `prefs`, reducer, events, and selectors.
- **Case02Data**: Structural Case #02 definition in `src/cases/case-02.ts` validated by `case02Schema.ts` and `validateCase02.ts`: `caseId: 'case_02'`, `lossAmountUsd: 48500`, `outgoingCallTime: '19:14'`, `remoteSessionTime: '19:22'`, 6 evidences (`E1`–`E6`), 3 hypotheses (`H1`–`H3`), 3 POV choices, and the real FTC URL.
- **Evidence (`E1`–`E6`)**: The six investigable evidence items in Case #02 ACT1:
  - `E1`: Saved article page containing the embedded fake "support" frame and phone number (`OBJ_04` Tab 1).
  - `E2`: Security event log + simulated official support guide comparison (`OBJ_04` Tab 2).
  - `E3`: Cross-match between `"Daniel — Westbridge Support"` in the teacher's notebook (`OBJ_01`) and the `19:14` outgoing call record (`OBJ_05`), unlocked in either order.
  - `E4`: Remote support session log showing session start at `19:22` (`OBJ_04` Session Log tab).
  - `E5`: Redacted invoices and bank statements totaling `$48,500 USD` (`OBJ_02`), showing the name "Westbridge Support" on paper does not self-verify the issuer.
  - `E6`: Public lookup dossier (`OBJ_04` Tab 3) tracing BOTH the shared `"Theo thông báo..."` / `"According to the announcement..."` India call-center press release AND the unconnected same-name business, unlocked in either order.
- **Hypothesis (`H1`–`H3`)**: The three claims evaluated on the ACT2 Hypothesis Board:
  - `H1`: "This is an official alert sent by the security system." -> Verdict `REFUTED` (`E1` + `E2`).
  - `H2`: "The support session recorded in the dossier began after Margaret's call." -> Verdict `SUPPORTED` (`E3` + `E4` + chronology `E3` (`19:14`) before `E4` (`19:22`)).
  - `H3`: "Daniel is a member of the call center named in the article and is located in India." -> Verdict `INSUFFICIENT` (`E5` + `E6`).
- **Verdict**: One of the three Case #02 board judgments: `REFUTED` (*Bác bỏ*), `SUPPORTED` (*Có căn cứ*), `INSUFFICIENT` (*Chưa đủ căn cứ*).
- **H3_Single_Source_Callout**: The highlighted callout shown when the player submits `H3` with verdict `SUPPORTED`, highlighting `"Theo thông báo..."` / `"According to the announcement..."` to explain that two articles citing one press release are a single source, while letting the player return to the dossier or re-select without losing collected evidence.
- **POV_Choice**: One of Margaret's three choices at `19:14` in ACT3 (`DECISION`): `CALL_POPUP`, `BOOKMARKED_SUPPORT`, or `CALL_EMILY`.
- **Attention_Effect**: Subtle visual/audio focus pressure while the fake pop-up alert is active in ACT3 (`BEAT_1`, `BEAT_2`, `DECISION`, and `OUTCOME` only for `CALL_POPUP`); eases immediately when leaving the pop-up (`BOOKMARKED_SUPPORT` or `CALL_EMILY`) and respects `Reduce_Effects`.
- **Rule_Card**: The 3-step Case #02 takeaway card exportable as PNG in ACT4: *"Close the alert. Find support independently. Check the original source before trusting two accounts."* / *"Đóng cảnh báo. Tự tìm kênh hỗ trợ. Kiểm tra nguồn gốc trước khi tin hai lời kể."*

## Requirements

### Requirement 1: Case selection, unlocking, and per-case lifecycle isolation

**User Story:** As a player, I want Case #02 available from the case board alongside Case #01 and completely isolated from Case #01's state, so that I can play either case cleanly without Case #01 progress, IDs, or dialogue leaking in.

#### Acceptance Criteria

1. `C2-R1.1` WHILE the application is in `CASE_SELECT`, THE Case_Board SHALL expose both `case_01_dem_xe_so` and `case_02` as `UNLOCKED` from session start.
2. `C2-R1.2` WHILE neither Case #01 nor Case #02 has reached `ACT4` in the current session, THE Case_Board SHALL expose `case_03` as `LOCKED`, and selecting a `LOCKED` entry SHALL leave state unchanged.
3. `C2-R1.3` WHEN either Case #01 reaches `ACT4` (`case01Finished`) OR Case #02 reaches `ACT4` (`case02Finished`), THE Case_Board SHALL expose `case_03` as `COMING_SOON` for the remainder of the session across restarts; selecting `case_03` while `COMING_SOON` SHALL display the Case #03 coming-soon notice (`caseSelect.case03ComingSoonNotice`) dismissible by button or `Escape`.
4. `C2-R1.4` WHEN the player selects `case_02`, THE System SHALL initialize a fresh Case #02 run in `CASE_BRIEFING` using `Case02Engine`, without reading or mutating Case #01 `RunState`, clues (`CLUE_01`–`CLUE_07`), deductions (`DED_01`–`DED_03`), PIN `2009`, or `TRAP_01`.
5. `C2-R1.5` WHEN the player restarts Case #02 (from Pause Menu confirmation or ACT4 "Play again") or exits Case #02 back to `CASE_SELECT` (`EXIT_CASE_02_TO_BOARD` / `RESTART_CASE02_PLAY_AGAIN`), THE Case02Engine SHALL reset `active` run state to a fresh run with a strictly new `runId` and reset `nextSeq`, while preserving `prefs` (`language`, `reduceEffects`, `case02Finished`).
6. `C2-R1.6` Existing Case #01 engine behavior (`src/engine/*.ts`, `src/cases/case-01.ts`, `src/locales/{vi,en,ui.vi,ui.en}.ts`, Properties P1–P38, and Case #01 E2E journeys) SHALL remain regression-free.

---

### Requirement 2: Independent Case #02 schema, structural data, and bilingual locales

**User Story:** As a developer, I want Case #02's data, Zod validation, and VI/EN dictionaries isolated and checked before play, so that Case #02 never reuses Case #01's trap mechanics or fails with missing text keys.

#### Acceptance Criteria

1. `C2-R2.1` THE Case #02 structural dataset (`src/cases/case-02.ts`) SHALL define `caseId: 'case_02'`, `lossAmountUsd: 48500`, `outgoingCallTime: '19:14'`, `remoteSessionTime: '19:22'`, exact evidence IDs `E1`–`E6`, exact hypothesis IDs `H1`–`H3` with their expected verdicts and evidence/chronology rules, exact POV choice IDs (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`), and the single verified FTC URL `https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams`, holding no player-facing copy.
2. `C2-R2.2` THE Case #02 Zod schema and cross-reference validator (`src/cases/case02Schema.ts`, `src/cases/validateCase02.ts`) SHALL reject any payload with missing/duplicate/extra IDs, wrong `lossAmountUsd` or timestamps, invalid hypothesis verdict or chronology specification, non-`https` FTC URL, or any missing, empty, whitespace-only, `TODO`/`TODOs`, or `lorem ipsum` locale entry in VI or EN, naming the offending field, key, or language.
3. `C2-R2.3` WHEN `validateCase02Data` rejects input, `createCase02Engine` SHALL return a typed error carrying the issues and create no playable run.
4. `C2-R2.4` `src/engine/case02/` SHALL pass `eslint.config.js` engine boundary rules (zero imports from React, Three.js, DOM, `src/cases`, `src/locales`, `src/world`, or `src/ui`, and zero `Date`, `Math.random`, or global browser APIs), and no Case #02 state or selector type SHALL expose a property named `run`.
5. `C2-R2.5` Case #02 locale dictionaries (`src/locales/case02.vi.ts`, `src/locales/case02.en.ts`) SHALL have exact key parity with `requiredCase02TextKeys`, zero key collisions with Case #01 dictionaries (`vi.ts`, `en.ts`, `ui.vi.ts`, `ui.en.ts`), and NEVER reference PIN `2009`, 20,000,000 VND, "Lt. Col. Hung", or Ms. Lan's 5-skill scoring system.
6. `C2-R2.6` THE `t()` locale helper (`src/locales/ui.ts`) SHALL resolve `case02.*` and `caseSelect.case03ComingSoonNotice` keys seamlessly in both `VI` and `EN`.

---

### Requirement 3: Investigation room (`ACT1`), 5 props + pinboard, and `E1`–`E6` collection

**User Story:** As a player investigating Margaret's room after the incident, I want to inspect her notebook, invoices, session log, computer browser, and phone in any order to gather all six pieces of evidence (`E1`–`E6`), so that I build the facts from the physical and digital dossier.

#### Acceptance Criteria

1. `C2-R3.1` WHEN the player accepts Case #02 in `CASE_BRIEFING`, THE Engine SHALL transition to `ACT1` in Margaret's desk room containing interactive investigation props (`OBJ_01`, `OBJ_02`, `OBJ_04`, `OBJ_05`), the Hypothesis Board pinboard (`OBJ_06`), and the decorative family photo (`OBJ_03`) as environmental detail that NEVER gates or blocks progression.
2. `C2-R3.2` WHILE in `ACT1`, THE HUD SHALL display Case #02's title, location, collected evidence counter (`X/6`), current objective, and the open questions (*"Where did the alert come from? In what order did the call and support session happen? What remains unknown?"* / *"Cảnh báo đến từ đâu? Cuộc gọi và phiên hỗ trợ xảy ra theo thứ tự nào? Điều gì vẫn chưa biết?"*).
3. `C2-R3.3` Inspecting `OBJ_04` (Computer) Tab 1 (saved article page with embedded support box and phone number) SHALL collect `E1` once and emit `EVIDENCE_COLLECTED('E1')`.
4. `C2-R3.4` Comparing the security log and simulated official support guide on `OBJ_04` Tab 2 SHALL collect `E2` once and emit `EVIDENCE_COLLECTED('E2')`, showing that no system security alert exists for that window and official guidance states real alerts do not ask users to call pop-up numbers (while noting that absence of one log alone does not prove everything).
5. `C2-R3.5` Inspecting the teacher's notebook (`OBJ_01`, last page showing `"Daniel — Westbridge Support"`) AND checking the phone's outgoing call record at `19:14` (`OBJ_05`) SHALL unlock and collect `E3` once and emit `EVIDENCE_COLLECTED('E3')` regardless of which prop was inspected first; inspecting only one of the two SHALL record its mark without collecting `E3` yet.
6. `C2-R3.6` Inspecting the remote support session log (`OBJ_04` Session Log tab) showing session start at `19:22` SHALL collect `E4` once and emit `EVIDENCE_COLLECTED('E4')`.
7. `C2-R3.7` Inspecting the redacted invoices and bank statements (`OBJ_02`, totaling `$48,500 USD`) SHALL collect `E5` once and emit `EVIDENCE_COLLECTED('E5')`, stating that the name "Westbridge Support" on paper does not self-verify the issuer.
8. `C2-R3.8` Tracing the shared India call-center press release (`"Theo thông báo..."` / `"According to the announcement..."`) across the two articles AND checking the unconnected same-name business on `OBJ_04` Tab 3 SHALL unlock and collect `E6` once and emit `EVIDENCE_COLLECTED('E6')` regardless of which Tab 3 action is performed first; performing only one SHALL record its mark without collecting `E6` yet.
9. `C2-R3.9` ALL simulated internal browser pages, security logs, and public search results in `OBJ_04` SHALL display the label `"Tư liệu mô phỏng"` (VI) / `"Simulated dossier material"` (EN), and NO evidence or dialogue SHALL use voice/accent, nationality, or facial photographs as proof of identity.
10. `C2-R3.10` Repeating any already-completed prop inspection in `ACT1` SHALL be an idempotent no-op that emits no duplicate `EVIDENCE_COLLECTED` event; `E1`–`E6` MAY be collected in any order, and opening the Journal (`Tab`) SHALL display all currently collected evidence cards.

---

### Requirement 4: Three-verdict Hypothesis Board (`ACT2`) and timeline unlock

**User Story:** As a player, I want to evaluate each of the three hypotheses with a verdict of Refuted, Supported, or Insufficient Evidence—including getting targeted feedback when two articles only echo one press release—so that I learn where the evidence stops before reconstructing the call.

#### Acceptance Criteria

1. `C2-R4.1` WHEN the player opens the Hypothesis Board (`Q` key or interacting with `OBJ_06`) in `ACT1`, THE Engine SHALL transition to `ACT2` and preserve all collected evidence and inspection marks; closing the board SHALL return to `ACT1` with all `ACT2` progress preserved.
2. `C2-R4.2` Submitting a hypothesis evaluation SHALL support three verdicts (`REFUTED`, `SUPPORTED`, `INSUFFICIENT`), evaluate `evidenceIds` as a set (order- and duplicate-insensitive among valid IDs, rejecting uncollected or unknown IDs without altering state), and solve hypotheses in any order:
   - `H1`: solved when `verdict === 'REFUTED'` and evidence set equals `{'E1', 'E2'}`.
   - `H2`: solved when `verdict === 'SUPPORTED'`, evidence set equals `{'E3', 'E4'}`, and chronology is ordered `['E3', 'E4']` (`19:14` outgoing call before `19:22` remote session). Submitting `H2` with reversed chronology `['E4', 'E3']` SHALL NOT solve `H2` and SHALL expose `'WRONG_ORDER'` feedback.
   - `H3`: solved when `verdict === 'INSUFFICIENT'` and evidence set equals `{'E5', 'E6'}`.
3. `C2-R4.3` IF the player submits `H3` with verdict `SUPPORTED` (treating the two citing articles as independent confirmation), THEN THE Engine SHALL set `h3SingleSourceCalloutVisible = true` and `lastFeedback = 'H3_SINGLE_SOURCE'`, highlighting `"Theo thông báo..."` / `"According to the announcement..."`, and allowing the player to dismiss the callout, return to the dossier (`ACT1`), or re-select a verdict without losing any collected evidence or solved hypotheses.
4. `C2-R4.4` ANY incorrect hypothesis submission SHALL increment `wrongAttempts` (except unknown IDs/uncollected evidence no-ops), provide constructive feedback, and NEVER remove collected evidence or revert previously solved hypotheses.
5. `C2-R4.5` WHEN all three hypotheses (`H1`, `H2`, `H3`) are solved, THE Hypothesis Board SHALL remain in `ACT2`, reveal the 5-step causal timeline (`web alert → Margaret calls → support session → transactions → loss discovered`), and enable the **Reconstruct** button (*"Tái dựng"* / *"Reconstruct"*).
6. `C2-R4.6` Pressing `H` (`REQUEST_CASE02_HINT`) in `ACT1` or `ACT2` SHALL provide a deterministic contextual hint pointing to uncollected props/sub-checks in `ACT1`, unsolved hypotheses/chronology in `ACT2`, or the Reconstruct button once all three are solved.

---

### Requirement 5: Margaret POV Reconstruction (`ACT3`)

**User Story:** As a player stepping into Margaret's shoes at 19:12–19:14, I want to experience the alert calmly without a countdown timer forcing my hand and see how each verification choice plays out immediately, so that I see how switching sources changes the moment.

#### Acceptance Criteria

1. `C2-R5.1` WHEN the player presses Reconstruct (`PRESS_CASE02_RECONSTRUCT`) in `ACT2` after all 3 hypotheses are solved, THE Engine SHALL emit `CASE02_RECONSTRUCTED` (once per run), transition to `ACT3` at `BEAT_1` (`19:12`), remove the `$48,500` invoices from the foreground, rewind the desk clock before `19:14`, and activate `Attention_Effect` (`attentionActive = true`).
2. `C2-R5.2` `ACT3` SHALL advance strictly on explicit player action (`ADVANCE_CASE02_ACT3`) with NO auto-advance timers:
   - `BEAT_1` (`19:12`): Margaret is reading the article page; player advances to `BEAT_2`.
   - `BEAT_2` (`19:13`): Fake alert box appears alongside normal support options; displays the historical disclaimer (*"Bạn đang thử một lựa chọn khác tại cùng thời điểm. Hồ sơ gốc vẫn ghi khoản mất 48.500 USD."* / *"You are testing another choice at the same moment. The original dossier still records the $48,500 loss."*). Player advances to `DECISION`.
   - `DECISION` (`19:14`): Presents the 3 POV choices (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`) with **NO countdown timer** and **NO automatic default choice**.
3. `C2-R5.3` WHEN the player chooses one of the 3 choices in `DECISION` (`CHOOSE_CASE02_POV`), THE Engine SHALL record `primaryPovChoice`, transition `act3Step` to `OUTCOME`, and expose that choice's specific in-place reaction and 1-sentence explanation:
   - `CALL_POPUP`: Shows simulated call with display name `"Daniel"`, pauses before remote access is granted, keeps `attentionActive = true`, and explains that the answerer knew the alert's content because both the phone number and introduction came from the same source.
   - `BOOKMARKED_SUPPORT`: Closes the pop-up tab so the alert vanishes, opens the simulated official support page for comparison, sets `attentionActive = false` (easing attention effects), and explains that Margaret switched verification sources because a web page can draw an alert identical to the OS UI.
   - `CALL_EMILY`: Shows Emily's response (*"Mẹ thấy số này ở đâu? Mình cùng mở trang hỗ trợ mẹ vẫn dùng nhé."* / *"Where did you see this number, Mom? Let's open the support page you usually use together."*), sets `attentionActive = false` (easing attention effects), and explains that calling Emily gave Margaret time and another way to verify—someone answering a phone does not validate an alert.
4. `C2-R5.4` In `ACT3`, switching Language (`VI` / `EN`) or toggling `Reduce_Effects` SHALL preserve `act3Step` and `primaryPovChoice` while toning down `Attention_Effect` visuals/audio when `Reduce_Effects` is enabled.
5. `C2-R5.5` WHEN the player proceeds from `OUTCOME` (`PROCEED_TO_CASE02_DEBRIEF`), THE Engine SHALL transition to `ACT4` and set `prefs.case02Finished = true`.

---

### Requirement 6: The Notebook Debrief (`ACT4`) and real educational resource

**User Story:** As a player finishing the case, I want the debrief to bring me back to Margaret's notebook with clear boundaries on what remains unknown, let me preview another POV choice without rewriting the $48,500 dossier, export a 3-step rule card, and link to a real FTC guide, so that I leave with practical verification habits.

#### Acceptance Criteria

1. `C2-R6.1` IN `ACT4`, THE Notebook Debrief SHALL display:
   - The investigator's note beneath `"Daniel"`: `"Tên được cung cấp trong cuộc gọi. Danh tính chưa xác minh."` (VI) / `"Name provided during the call. Identity unverified."` (EN).
   - Margaret's line (*"Mẹ tưởng mình phải tự xử lý được."* / *"I thought I had to handle it myself."*) and Emily's line (*"Mẹ gọi con là được rồi. Mình xem từng việc một nhé."* / *"Calling me was the right thing, Mom. Let's take it one step at a time."*).
2. `C2-R6.2` IN `ACT4`, THE Debrief SHALL present 3 structured summary rows derived from the solved dossier:
   1. What happened (*Điều đã xảy ra*)
   2. Decisive evidence (*Chứng cứ quyết định*)
   3. What remains unknown (*Điều chưa thể kết luận*)
3. `C2-R6.3` IN `ACT4`, THE player SHALL be able to toggle an inline hypothetical preview of any other POV choice (`PREVIEW_CASE02_DEBRIEF_CHOICE`), clearly labeled as a hypothetical next-step simulation separate from the historical `$48,500` dossier (`primaryPovChoice` remains unchanged), and containing NO promise of recovering lost funds or claiming one click guarantees loss or recovery.
4. `C2-R6.4` IN `ACT4`, THE Debrief SHALL display and allow exporting as a PNG image the 3-step Case #02 Rule Card: `"Đóng cảnh báo. Tự tìm kênh hỗ trợ. Kiểm tra nguồn gốc trước khi tin hai lời kể."` (VI) / `"Close the alert. Find support independently. Check the original source before trusting two accounts."` (EN).
5. `C2-R6.5` IN `ACT4`, THE Debrief SHALL provide the verified external FTC link (`https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams`, opening safely in a new tab with `rel="noopener noreferrer"`), visually and structurally separated from the fictional Westbridge dossier.
6. `C2-R6.6` IN `ACT4`, THE player SHALL be able to either replay Case #02 (`RESTART_CASE02_PLAY_AGAIN` -> `CASE_BRIEFING`) or return to the case board (`EXIT_CASE_02_TO_BOARD` -> `CASE_SELECT`).

---

### Requirement 7: Correctness properties (`C2-P1` through `C2-P10`)

**User Story:** As a maintainer, I want formal fast-check and deterministic invariants covering Case #02's reducer, selectors, and schema, so that out-of-order play, hypothesis verification, POV branching, and restart isolation cannot silently regress.

#### Acceptance Criteria

1. `C2-R7.1` **C2-P1 (Evidence idempotency & set integrity):** For any action sequence, `collectedEvidence` is duplicate-free, bounded by `|collectedEvidence| <= 6`, and each `EVIDENCE_COLLECTED` event for `E1`–`E6` is emitted at most once per run; repeating any inspection action in `ACT1` leaves `active` state unchanged and emits no events.
2. `C2-R7.2` **C2-P2 (Bidirectional cross-match `E3` and `E6`):** Regardless of the relative order of `CHECK_NOTEBOOK_ENTRY` vs. `CHECK_OUTGOING_CALL`, `E3` unlocks if and only if both are completed (never on only one). Regardless of the relative order of `TRACE_PUBLIC_ARTICLES` vs. `CHECK_SAME_NAME_BUSINESS`, `E6` unlocks if and only if both are completed (never on only one).
3. `C2-R7.3` **C2-P3 (Three-verdict rules & H2 chronology):** `H1` solves iff `REFUTED` + `{'E1', 'E2'}`; `H2` solves iff `SUPPORTED` + `{'E3', 'E4'}` + chronology `['E3', 'E4']` (reversed `['E4', 'E3']` leaves `H2` unsolved with `'WRONG_ORDER'` feedback); `H3` solves iff `INSUFFICIENT` + `{'E5', 'E6'}`; hypotheses solve in any permutation order.
4. `C2-R7.4` **C2-P4 (H3 single-source trap preserves evidence):** Submitting `H3` with `SUPPORTED` sets `h3SingleSourceCalloutVisible = true` and `lastFeedback = 'H3_SINGLE_SOURCE'`, and NEVER removes any collected evidence or previously solved hypothesis; dismissing the callout or toggling `ACT2 -> ACT1 -> ACT2` preserves all collected evidence and solved hypotheses.
5. `C2-R7.5` **C2-P5 (Reconstruct & Rewind gate):** `reconstructAvailable` is true iff `phase === 'ACT2'`, all 3 hypotheses (`H1`, `H2`, `H3`) are solved, and `!rewindHappened`. `PRESS_CASE02_RECONSTRUCT` succeeds at most once per run, emits `CASE02_RECONSTRUCTED` at most once, and transitions to `ACT3` `BEAT_1`.
6. `C2-R7.6` **C2-P6 (ACT3 player-paced & single primary choice):** In `ACT3`, no step advances without `ADVANCE_CASE02_ACT3`, `CHOOSE_CASE02_POV` is accepted only in `DECISION`, `primaryPovChoice` is set at most once and never overwritten by later choice actions, `attentionActive` becomes `false` iff `choice !== 'CALL_POPUP'`, and `ACT4` is unreachable without a recorded `primaryPovChoice`.
7. `C2-R7.7` **C2-P7 (Debrief preview isolation):** In `ACT4`, `PREVIEW_CASE02_DEBRIEF_CHOICE` updates only `debriefPreviewChoice` and NEVER alters `primaryPovChoice`, `collectedEvidence`, `solvedHypotheses`, or `prefs.case02Finished`.
8. `C2-R7.8` **C2-P8 (Determinism & preference invariance):** Two `Case02Engine` instances receiving the same action sequence produce identical `active` state and event sequences (`runId`, `seq`). Inserting `SET_CASE02_LANGUAGE` or `SET_CASE02_REDUCE_EFFECTS` actions anywhere leaves `active` state and emitted events identical.
9. `C2-R7.9` **C2-P9 (Clean restart & Case #01 isolation):** Restarting Case #02 (`RESTART_CASE02_PLAY_AGAIN`, `CONFIRM_CASE02_RESTART`, or `EXIT_CASE_02_TO_BOARD` + re-enter) resets all `active` run fields to a fresh run with incremented `runId` and `nextSeq = 0`, keeps `prefs` (including `case02Finished`), and never touches Case #01 state.
10. `C2-R7.10` **C2-P10 (Selector phase gating & Case #02 schema validation):** Every Case #02 phase-scoped selector returns its explicit unavailable value (`null` / `[]` / `'IDLE'`) outside its applicable phases, `getCase02EnginePhase` maps `'IDLE'` to `'CASE_SELECT'`, and `validateCase02Data` rejects schema/locale mutations (missing/duplicate IDs, bad URL, empty/TODO/lorem ipsum keys) while round-tripping valid JSON cleanly.
