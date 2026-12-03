# Requirements Document

## Introduction

`case-engine` covers `src/engine` (run state, rules, selectors, events, the shared Engine_Store) and `src/cases` (Case #01 data, its schema and the validation of Locale_Text) for "Case #01: The Torn Passbook". Sources: the approved script [`docs/story/case-01-dem-xe-so.md`](../../../docs/story/case-01-dem-xe-so.md) sections 2–4 and 6–11, its Vietnamese original [`docs/story/case-01-dem-xe-so.vi.md`](../../../docs/story/case-01-dem-xe-so.vi.md), and the steering files. Section numbers below ("§6") refer to the script.

Each requirement describes what the player observes or what a Selector exposes to World and UI. World and UI render it; they do not hold rules.

**IDs.** A criterion's ID is `R<requirement>.<item>`, for example R7.5. IDs are stable: new criteria are appended, and a removed criterion is marked "withdrawn" instead of renumbering the rest. Correctness properties use `P<n>`, open questions `OQ-<n>`, proposals `PDC-<n>`.

**Time.** With the Act 1 and Act 3 countdowns removed, no rule in the approved script depends on elapsed time. The timings left in §8 (0.3 s glitch, knock after 3 s), the rewind animation and beat pacing are Presentation_Effects owned by World and UI. The Engine therefore takes no time input. When the UI finishes presenting Beat 4, it reports that as an Action (R11.7), not as a time. If a later rule needs time, it arrives through an Action (tech.md).

**Content.** Case_Data is structural (R1.1). Clue wording comes from §6, Conclusion wording from §7 and case titles from §2; the §11 sample strings are not a source (R1.15, R1.17, R1.18). All player-facing wording lives in Locale_Text, and the Engine exposes only Text_Keys (R2.8, Requirement 19). Wording the VI or EN script gives is used as written; wording the script does not give is authored as complete VI and EN drafts and polished later by a human review that blocks nothing (R19.5, R19.6, OQ-17). The EN text shows approximate USD next to VND amounts (§4); the rate and its date are recorded with the EN text, and no engine rule depends on them.

**Boundaries.** The Engine is pure TypeScript. Case_Data and Locale_Text are validated outside the Engine, and createEngine receives the Validation_Result (R1.6, R1.16). World and UI share one Engine_Store created by the Composition_Root (Requirement 18). R18.10 is an obligation on World and UI that their own specs verify.

**Out of scope.** 3D room, camera, movement, object targeting, Pointer Lock and input handling, including keeping the Transfer_Button out of default keyboard focus (§6) (`investigation-room`); rendering of HUD, laptop, phone, Deduction Board, flashback, debrief, Pause_Menu, Restart_Confirmation dialog and the PNG Rule Card; text that World or UI show without an Engine Selector (button labels, laptop pages, chat messages) and its keys; audio and visual effects of scares, and how Reduce_Effects tones them down; pause presentation (pausing changes no engine rule because no rule depends on time).

## Glossary

- **Engine**: The plain TypeScript module in `src/engine`: the pure reducer, the Selectors and createEngine. Single source of Run_State and holder of the Preferences. The Engine holds no Locale_Text.
- **createEngine**: The Engine entry point. It receives a Validation_Result and returns either the initial Engine state with a Fresh_Run in START_MENU or a typed error (R1.6, R3.1).
- **Validation_Result**: The outcome of checking Case_Data and Locale_Text with the Case_Schema, outside the Engine: either the accepted Case_Data or a rejection listing issues, each naming the offending field, key or Language.
- **Case_Schema**: The Zod schema in `src/cases` plus the cross-reference checks run over Case_Data, the Case_Catalog title keys and Locale_Text. The Case_Schema runs outside the Engine.
- **Case_Data**: Structural, machine-readable Case #01 content: caseId; phonePin; for each clue its id, sourceObject and skillTag; for each Conclusion its id and requiredClues; for each choice its id, outcome and scoreDelta; the two shared debrief news link URLs; and an optional devTitle that is never shown to the player. Case_Data holds no player-facing wording. The §11 sample's structural fields are Case_Data; its `title`, `summary` and `conclusion` strings are a data sample for agents only and are not a source of Locale_Text (R1.15, R1.17, R1.18).
- **Case_Catalog**: The fixed list of exactly three cases shown in CASE_SELECT, in this order: `case_01_dem_xe_so` (Case #01), `case_02` (Case #02), `case_03` (Case #03), each with a title Text_Key worded from its §2 case name (R1.18). Only `case_01_dem_xe_so` has Case_Data.
- **Locale_Text**: Player-facing text in `src/locales`: one entry per Text_Key for each Language that requires the key (R19.7).
- **Text_Key**: A language-neutral key into Locale_Text. The same Text_Key names a content item in VI and in EN. The Engine exposes Text_Keys; UI renders them in the current Language.
- **Required_Key_Set**: Every Text_Key that Case_Data, the Case_Catalog or an Engine Selector can expose (Requirement 19). The Case_Schema checks Locale_Text against it.
- **World**: `src/world`, the 3D room. Owns which object the player is looking at.
- **UI**: `src/ui`, the 2D screens and HUD.
- **Composition_Root**: The application entry point that calls createEngine, creates the Engine_Store and hands that one instance to World and UI.
- **Engine_Store**: The minimal, framework-independent shared store around the Engine: getState, dispatch, subscribe (State_Listeners) and subscribeEvents (Event_Listeners) (Requirement 18).
- **State_Listener**: A function subscribed with subscribe, called after a dispatch changes the Engine state.
- **Event_Listener**: A function subscribed with subscribeEvents, called with each Engine_Event emitted while it is subscribed.
- **Presentation_Effect**: A delayed or asynchronous World, UI or audio effect started from an Engine_Event, such as the knock 3 s after SCARE_04 (§8).
- **Session**: The life of the loaded page, from game load until the page is reloaded or closed.
- **Run**: One play-through. The first Run starts at game load in START_MENU; each Restart ends the current Run and starts a new one at its Restart_Target.
- **Run_Identity**: The identity of a Run, unique within the Session and carried by every Engine_Event the Run emits.
- **Fresh_Run**: The Run_State of a Run before any Action in it: the start Phase (START_MENU at game load, the Restart_Target after a Restart) with every run fact at its initial value.
- **Run_State**: Everything the Engine holds for the current Run. The Preferences are not part of Run_State.
- **Preferences**: Language, Reduce_Effects and Case_01_Finished. The Engine holds them outside Run_State for the Session (Requirement 16).
- **Language**: A Preference: VI or EN, set in START_MENU or in the Pause_Menu.
- **Reduce_Effects**: A Preference, set in START_MENU or in the Pause_Menu, under which World and UI tone down flicker, VHS noise, glitches and screen shake (§8).
- **Case_01_Finished**: A Preference set when a Run reaches ACT4. It lasts for the Session only.
- **Case_Status**: UNLOCKED, LOCKED or COMING_SOON, exposed for each Case_Catalog entry in CASE_SELECT (§2).
- **Coming_Soon_Notice**: The notice shown in CASE_SELECT after the player selects a COMING_SOON case (§2). The player can dismiss it (R3.15).
- **Phase**: One of the 7 states of §2: START_MENU, CASE_SELECT, CASE_BRIEFING, ACT1_INVESTIGATION_3D (ACT1), ACT2_DEDUCTION_BOARD (ACT2), ACT3_FLASHBACK_POV (ACT3), ACT4_DEBRIEF (ACT4).
- **Action**: A message World or UI dispatches to the Engine, describing what the player did.
- **Selector**: A read-only function over Run_State and the Preferences that World or UI calls to know what to show.
- **Unavailable_Result**: The explicit null, "unavailable" or empty result a Selector returns outside the Phases where its content applies (Requirement 20).
- **Evidence_Marks_Selector**: The read-only Selector `getEvidenceMarks` that returns the tab 2 anomalies, Officer_Findings and Leaflet_Read recorded in the current Run while the Phase is ACT1, and null outside ACT1 (Requirement 21). It closes dependency CE-M8 of `investigation-room`.
- **Engine_Event**: A notification the Engine emits for World and UI to play an effect, such as SCARE_01–SCARE_05.
- **Pause_Menu**: The menu opened with the II button in ACT1, ACT2 or ACT3, offering Language, Reduce_Effects and "Play this case again" (§3).
- **Stage**: One of the HUD objective stages of §3, listed in Requirement 4.
- **Clue_Card**: One of CLUE_01–CLUE_07 (§6), with a title Text_Key and a summary Text_Key worded from its §6 "Clue obtained" line (R1.15).
- **Collecting_Interaction**: The player action that collects a clue, listed in Requirement 5.
- **Notebook**: The Tab screen listing collected Clue_Cards (§3).
- **PIN_Known**: Run fact recorded on the first opening of the OBJ_01 close-up in the Run, where the player reads the passcode note. PIN_Known controls the Find_Passcode_Message (R6.2) and the Hint priority (R12.5); the unlock does not depend on PIN_Known.
- **Find_Passcode_Message**: The OBJ_05 lock-screen message "Find the 4-digit passcode somewhere in the room" (§6), exposed while the phone is locked and PIN_Known is not recorded.
- **Wrong_Passcode_Message**: The OBJ_05 lock-screen result "Wrong passcode" (§6), exposed after a wrong PIN submission until OBJ_05 is opened again, the phone is unlocked or a Restart completes (R6.5, R6.8, R6.9).
- **Leaflet**: The ward police warning leaflet in OBJ_02 (§6). Optional; reading the Leaflet collects no clue.
- **Leaflet_Read**: Run fact recorded when the player reads the Leaflet.
- **TRAP_01**: The message flood on phone thread 2 (§6, OBJ_05). TRAP_01 is active from the first opening of thread 2 in the Run until Close_Verify.
- **Transfer_Button**: The simulated `[TRANSFER 20,000,000 VND NOW]` button, shown together with the message flood while TRAP_01 is active.
- **Mistaken_Transfer**: A press on the Transfer_Button. The effect on Scored_Facts applies once per Run (R7.3, R7.8).
- **Composure_Penalty**: Withdrawn: no total score exists; a Mistaken_Transfer sets the "Evaluate" Skill_Level instead (R14.4).
- **Close_Verify**: The `[Close / Verify]` button in TRAP_01.
- **Officer_Finding**: One of the three findings in the "Lt. Col. Hung" messages of thread 2 that the player marks with the Image Magnifier: the misplaced rank insignia, the distorted name plate, the personal receiving account (§6).
- **Officer_Evidence**: The "Lt. Col. Hung" messages and ID photo in thread 2. Marking the Officer_Evidence means marking at least one Officer_Finding after Close_Verify.
- **Deduction_Board**: The 2D board opened with Q or OBJ_06 and closed with ESC or X (§6, §7).
- **Combination**: A set of Clue_Cards the player submits on the Deduction_Board.
- **Conclusion**: One of DED_01–DED_03 with its requiredClues (§7), a heading Text_Key and a text Text_Key worded from its §7 "Conclusion unlocked" cell (R1.17).
- **Conclusion_Chain**: The three solved Conclusions in the fixed order DED_01 (bait), DED_02 (locking the 300 million), DED_03 (double trap) (§7), each with its heading and text Text_Keys.
- **Wrong_Combination**: A submitted Combination that matches no Conclusion.
- **Hint**: Assistant output for H: an area Hint, a Conclusion_Question, a Highlight, or a Reconstruct_Pointer (§7). Each Hint has a Text_Key (Requirement 19).
- **Hint_Tier**: The kind of Hint an H request produces, computed at the moment of the request from the run facts at that moment (R12.1, R12.2, R12.4–R12.7). With all seven clues collected and a Conclusion unsolved, the tiers rise in the order Conclusion_Question, Pair_Highlight, Full_Highlight.
- **Current_Hint**: The Hint exposed after the most recent H request of the Run, or none. Only a later H request replaces it; R12.10–R12.12 and R12.15 clear it.
- **Conclusion_Question**: A Hint asking the question behind one unsolved Conclusion, one Text_Key per Conclusion (§7).
- **Highlight**: A yellow marking of Clue_Cards on the Deduction_Board (§7). A Pair_Highlight marks two cards of one unsolved Conclusion; a Full_Highlight marks all the requiredClues of one unsolved Conclusion.
- **Reconstruct_Pointer**: A Hint pointing to the Reconstruct_Action on the Deduction_Board (R12.7).
- **Reconstruct_Action**: The "Reconstruct the case" button, shown with its lead-line Text_Key (§7).
- **Rewind**: The one-time switch from ACT2 to ACT3 started by the Reconstruct_Action, including SCARE_05.
- **Beat**: One of the four flashback steps of §9: Beat 1 (Oct 10), Beat 2 (Oct 12), Beat 3 (Oct 15), Beat 4 (23:15).
- **Beat4_Presented**: Run fact recorded when the UI reports, while Beat 4 is the exposed Beat, that the Beat 4 "Lt. Col. Hung" messages and Minh's incoming call are fully shown (R11.7, R11.11).
- **Phone_Action**: One of the three actions on Ms. Lan's phone in Beat 4, each with a caption Text_Key (§9): "Transfer 20,000,000 VND" in the "Lt. Col. Hung" chat, "Decline" on Minh's incoming call, "Answer" on Minh's incoming call. A Phone_Action is the choice Action for the choice it maps to (R11.6).
- **Final_Choice**: The one recorded choice among CHOICE_A, CHOICE_B, CHOICE_C (§9, §11).
- **Consequence**: The outcome shown for the Final_Choice: bad, neutral or best (§9). The Consequence is exposed in ACT3 in place of Beat 4, never together with a Beat (R11.1, R11.12).
- **Alternative_Consequences**: The Consequences of the two choices not taken, shown read-only on the debrief under "If Ms. Lan had chosen differently" (§10.2).
- **Debrief_Timeline**: The single four-step list of §10.1, in the order bait, shills and crowd effect, lock and isolate, double trap. Each step is one Text_Key stating both the event and the psychological tactic it used. It replaces a separate list of tactics (R14.13).
- **Skill_Level**: Good, Pass or Needs_Attention (§10.2).
- **Skill_Result**: The debrief result for one of the 5 Media Literacy skills: a Skill_Level and the "what you did" line Text_Key of its (skill, Skill_Level) pair (§10.2, R19.3).
- **Scored_Facts**: The run facts that Skill_Results depend on (§10.2): Check Domain used, Leaflet_Read, tab 2 anomalies marked, X-Ray used on thread 1, Officer_Findings marked, Mistaken_Transfer recorded, and the Final_Choice.
- **Score**: Withdrawn: no total score is shown (§10.2); Skill_Results replace the Score.
- **Restart**: The Action that ends the current Run and begins a new one at a Restart_Target.
- **Restart_Action**: Any of "Play Case #01 again" and "Back to the case board" in ACT4, "Play this case again" in the Pause_Menu, and confirming or cancelling the Restart_Confirmation.
- **Restart_Target**: The Phase a Restart starts the new Run in: CASE_BRIEFING or CASE_SELECT (R15.4–R15.6).
- **Restart_Confirmation**: The confirmation step the Engine exposes before a Restart requested from the Pause_Menu.

## Requirements

### Requirement 1: Case #01 data and validation

**User Story:** As a case author, I want Case #01 data and its text checked against a schema, so that a wrong ID, clue combination or missing text fails before anyone plays.

#### Acceptance Criteria

1. THE Case_Data SHALL define Case #01 with exactly the structural fields of the §11 sample and their values (caseId, phonePin, each clue's id, sourceObject and skillTag, each Conclusion's id and requiredClues, each choice's id, outcome and scoreDelta), together with the news link URLs (R1.9) and an optional devTitle that is never shown to the player, and with no player-facing wording; the sample's `title`, `summary` and `conclusion` strings are a data sample for agents and are carried into neither Case_Data nor Locale_Text.
2. WHEN the Case #01 Case_Data and the production Locale_Text are checked, THE Case_Schema SHALL accept them.
3. IF Case_Data contains a duplicate ID, a requiredClues entry naming no defined clue, a sourceObject outside OBJ_01–OBJ_05 (OBJ_06, the Deduction_Board, holds no clue), or two Conclusions with the same requiredClues set, THEN THE Case_Schema SHALL reject the data with an error naming the offending field.
4. IF Case_Data contains a phonePin that is not exactly four digits, a skillTag outside the set fixed in the design, or a choice outcome other than bad, neutral or best, THEN THE Case_Schema SHALL reject the data with an error naming the offending field.
5. IF a Text_Key in the Required_Key_Set has no entry in a Language that requires the key (R19.7), THEN THE Case_Schema SHALL reject the Locale_Text with an error naming the key and the missing Language.
6. IF the Validation_Result given to createEngine is a rejection, THEN THE Engine SHALL return a typed error carrying the rejection's issues and SHALL create no Run.
7. FOR ALL Case_Data accepted by the Case_Schema, serializing to JSON and checking the result again SHALL produce a value equal to the original (round trip).
8. IF a debrief news link URL (§10.3) is not an absolute `https` URL, THEN THE Case_Schema SHALL reject the data with an error naming the link.
9. THE Case_Data SHALL hold the two debrief news link URLs of §10.3 as one set used for both Languages; their titles and descriptions are Locale_Text (Requirement 19).
10. IF Case_Data does not define exactly one choice per outcome (bad, neutral, best) with scoreDelta strictly increasing from bad to neutral to best, THEN THE Case_Schema SHALL reject the data with an error naming the offending field.
11. IF a Required_Key_Set entry in a Language that requires the key is empty, contains only whitespace, contains the placeholder marker `TODO` or its plural `TODOs` in any letter case as a whole word, or contains the placeholder text `lorem ipsum` in any letter case as whole words with any whitespace between them, THEN THE Case_Schema SHALL reject the Locale_Text with an error naming the key and the Language. A marker is part of a longer word only when a letter or a combining mark touches it, so `Mastodon`, `custodian` and `dolorem ipsum` are ordinary text, while `TODO:`, `TODOs`, `TODO1` and `TODO_fix` contain the marker.
12. IF a Conclusion's requiredClues lists fewer than two clue IDs or lists the same clue ID more than once, THEN THE Case_Schema SHALL reject the data with an error naming that requiredClues field.
13. IF Case_Data does not contain each of the clue IDs CLUE_01–CLUE_07, the Conclusion IDs DED_01–DED_03 and the choice IDs CHOICE_A–CHOICE_C exactly once, or contains any other clue, Conclusion or choice ID, THEN THE Case_Schema SHALL reject the data with an error naming the missing or extra ID.
14. IF the caseId of Case_Data differs from the ID of the Case #01 entry of the Case_Catalog, THEN THE Case_Schema SHALL reject the data with an error naming caseId.
15. THE Locale_Text SHALL hold, for each clue, the bracketed clue name of its §6 "Clue obtained" line, without the brackets, as the entry of the clue's title Text_Key, and the text after the dash on that line as the entry of the clue's summary Text_Key, with the EN entries from the EN script and the VI entries from the VI script; the §11 sample's `title` and `summary` strings are not a source (OQ-16, OQ-28).
16. THE Case_Schema SHALL check Case_Data, the Case_Catalog title keys and Locale_Text outside the Engine and SHALL deliver the outcome to createEngine as a Validation_Result.
17. THE Locale_Text SHALL hold, for each Conclusion, the bold heading of its §7 "Conclusion unlocked" cell, without the colon that ends the heading, as the entry of the Conclusion's heading Text_Key, and the sentence after the heading as the entry of the Conclusion's text Text_Key, with the EN entries from the EN script and the VI entries from the VI script; the §11 sample's `conclusion` strings are not a source (OQ-16, OQ-28).
18. THE Locale_Text SHALL hold, for each Case_Catalog case, the bold case name of its §2 CASE_SELECT entry as the entry of the case's title Text_Key, with the EN entries from the EN script and the VI entries from the VI script; the §11 sample's `title` string is not a source (OQ-28, OQ-29).

### Requirement 2: Run state, actions and determinism

**User Story:** As a World or UI developer, I want one engine that owns run state and answers through selectors, so that each rule exists in one place and every test is repeatable.

#### Acceptance Criteria

1. THE Engine SHALL hold the Phase, collected clues, solved Conclusions, Hint requests, the Current_Hint, Scored_Facts and Final_Choice of the current Run in Run_State.
2. THE Engine SHALL change Run_State only in response to an Action.
3. THE Engine SHALL expose Run_State to World and UI through Selectors and Engine_Events.
4. WHEN the same Action sequence is applied to two Fresh_Runs with equal Preferences, THE Engine SHALL produce equal Run_State and equal Engine_Event sequences.
5. THE Engine SHALL compute every rule from Case_Data and the Action sequence, without reading the system clock or a random source.
6. IF an Action is not valid in the current Phase, names a case ID outside the Case_Catalog, or names any other ID outside Case_Data or outside the fixed set of values that Action accepts, THEN THE Engine SHALL leave Run_State unchanged and emit no Engine_Event; for an Action that carries a list of IDs, this applies when any one entry of the list as dispatched, before duplicates are removed, is outside Case_Data.
7. THE Engine production source (`src/engine` without its test and fixture files) SHALL import no React, Three.js or DOM module and no module from `src/cases`, `src/locales`, `src/world` or `src/ui`; test and fixture files under `src/engine` may also import Case_Data and test libraries, without changing what production source may import.
8. THE Engine SHALL hold no Locale_Text and SHALL expose player-facing content only as Text_Keys.

### Requirement 3: Game flow

**User Story:** As a player, I want to move from the menu through the investigation, the flashback and the debrief in the order of the script, so that I investigate the aftermath first and then play the insider.

#### Acceptance Criteria

1. WHEN the game loads and createEngine receives a Validation_Result holding accepted Case_Data, THE Engine SHALL create a Fresh_Run in START_MENU.
2. WHEN the player presses Start in START_MENU, THE Engine SHALL move to CASE_SELECT with the Language and Reduce_Effects Preferences as set in START_MENU.
3. WHILE the Phase is CASE_SELECT and Case_01_Finished is not set, THE Engine SHALL expose Case #01 as UNLOCKED and Cases #02 and #03 as LOCKED.
4. WHEN the player selects Case #01 in CASE_SELECT, THE Engine SHALL move to CASE_BRIEFING.
5. IF the player selects a LOCKED case, THEN THE Engine SHALL stay in CASE_SELECT and leave Run_State unchanged.
6. WHEN the player presses "Accept the case & Go to the scene" in CASE_BRIEFING, THE Engine SHALL move to ACT1.
7. WHEN the player opens the Deduction_Board with Q or OBJ_06 in ACT1, THE Engine SHALL move to ACT2, whatever clues are collected.
8. WHEN the Rewind starts (R9.4), THE Engine SHALL move to ACT3.
9. WHEN the player proceeds from the Consequence (R11.5), THE Engine SHALL move to ACT4.
10. THE Engine SHALL change Phase only through the transitions in R3.1–R3.9, R3.13 and R15.1.
11. WHILE the Phase is CASE_SELECT and Case_01_Finished is set, THE Engine SHALL expose Case #01 as UNLOCKED, Case #02 as COMING_SOON and Case #03 as LOCKED.
12. WHEN the player selects a COMING_SOON case, THE Engine SHALL expose the Coming_Soon_Notice and stay in CASE_SELECT.
13. WHEN the player closes the Deduction_Board in ACT2, THE Engine SHALL move to ACT1.
14. WHILE the Phase is CASE_SELECT, THE Engine SHALL expose the three Case_Catalog entries in catalog order, each with its title Text_Key and its Case_Status.
15. WHEN the player dismisses the Coming_Soon_Notice while the Coming_Soon_Notice is exposed, THE Engine SHALL hide the Coming_Soon_Notice and leave the rest of Run_State unchanged.
16. IF the player dismisses the Coming_Soon_Notice while no Coming_Soon_Notice is exposed, THEN THE Engine SHALL leave Run_State unchanged.
17. WHEN the player selects Case #01 while the Coming_Soon_Notice is exposed, THE Engine SHALL hide the Coming_Soon_Notice and move to CASE_BRIEFING (R3.4).
18. WHILE the Phase is other than CASE_SELECT, THE Engine SHALL expose no Coming_Soon_Notice.

### Requirement 4: HUD selectors

**User Story:** As a player, I want the HUD to show the case, the place, my progress and the time, so that I know where I stand in the investigation.

Stages (§3), in order. Several conditions can hold at once; the current Stage is the last row in the table whose condition holds. Each Stage has an objective and an open-question Text_Key; the wording is author content. Until the player first opens OBJ_05 in the Run, the Phone locked Stage does not apply, so the Arrival Stage shows unless a later row holds (OQ-15).

| Stage | Condition |
|---|---|
| Arrival | Phase is ACT1 or ACT2 |
| Phone locked | Phase is ACT1 or ACT2, the player has opened OBJ_05 at least once in the Run while the phone was locked, and the phone is still locked |
| Loan note | Phase is ACT1 or ACT2 and CLUE_02 is collected |
| Connect | Phase is ACT1 or ACT2 and both CLUE_02 and CLUE_07 are collected |
| All clues | Phase is ACT1 or ACT2 and all seven clues are collected |
| Reconstruct | Phase is ACT1 or ACT2, all three Conclusions are solved and no Rewind has happened; the objective points to the Deduction_Board |
| Flashback | Phase is ACT3 and Beat 1, 2 or 3 is exposed |
| Decision | Phase is ACT3 and Beat 4 or the Consequence is exposed |

Clock label (R4.4–R4.6). Every clock label is a Text_Key (R19.4), because VI and EN write dates differently. The `23:40` label is the default, the time of the investigation. While Beat 4 or the Consequence is exposed, the `23:15` label takes precedence over `23:40`. Beat 4 and the Consequence are never exposed together (R11.12). The Engine exposes Beats and the Consequence only in ACT3 (R9.4, R11.1, R11.5), so the clock label in ACT1 and ACT2 is always `23:40`, and exactly one of R4.4–R4.6 applies in any state of ACT1, ACT2 or ACT3. Outside ACT1–ACT3 no clock label is exposed (Requirement 20).

#### Acceptance Criteria

1. WHILE the Phase is ACT1 or ACT2, THE Engine SHALL expose the case title Text_Key (the Case #01 Case_Catalog title), the location Text_Key ("Ms. Lan's living room"), the clue counter Text_Key (`Clues found: X/7`) with X and the total, the current objective and the open question (§3; Stages: R4.8).
2. THE Engine SHALL set X to the number of distinct collected clues and the total to the number of clues in Case_Data.
3. WHILE the current Stage is Loan note, THE Engine SHALL expose the open-question Text_Key whose wording is the OBJ_02 question of §6.
4. WHILE the Phase is ACT1 or ACT2, THE Engine SHALL expose the default clock label Text_Key for `23:40`.
5. WHILE the Phase is ACT3 and Beat 1, 2 or 3 is exposed, THE Engine SHALL expose that Beat's date Text_Key as the clock label.
6. WHILE the Phase is ACT3 and Beat 4 or the Consequence is exposed, THE Engine SHALL expose the clock label Text_Key for `23:15` in place of the default `23:40`.
7. THE Engine SHALL expose the collected Clue_Cards for the Notebook.
8. WHILE the Phase is ACT1, ACT2 or ACT3, THE Engine SHALL expose the objective and open-question Text_Keys of the current Stage from the Stage table.

### Requirement 5: Clue collection

**User Story:** As a player, I want each clue I find to be counted once, so that the counter and the Notebook reflect what I actually found.

Collecting_Interactions (§6):

| Clue | Collecting_Interaction |
|---|---|
| CLUE_01 | The first opening of the OBJ_01 close-up (passbook and notebook) in the Run |
| CLUE_02 | Picking up the loan note in OBJ_02 |
| CLUE_03 | Examining OBJ_03 |
| CLUE_04 | Using Check Domain on the tab 1 address in OBJ_04 |
| CLUE_05 | Marking both tab 2 anomalies in OBJ_04 with the Image Magnifier: the six-finger hand and the distorted certificate text |
| CLUE_06 | Using X-Ray on the members of thread 1 in OBJ_05 |
| CLUE_07 | Marking at least one Officer_Finding in thread 2 of OBJ_05 after Close_Verify (R7.7) |

Idempotency: each clue is collected at most once per Run and its clue-collected Engine_Event fires at most once per Run. Repeating an interaction already completed in the Run changes nothing (R5.2, R5.7, R5.8). A distinct, not-yet-marked tab 2 anomaly or Officer_Finding still counts, even when the clue it belongs to is already collected (R5.3, R7.7), because the marks feed "Analyze" (R14.3).

#### Acceptance Criteria

1. WHEN the player completes the Collecting_Interaction of an uncollected clue in ACT1, THE Engine SHALL add that clue to the collected set and emit a clue-collected Engine_Event.
2. WHEN the player repeats the Collecting_Interaction of a collected clue, THE Engine SHALL leave the collected set unchanged and emit no clue-collected Engine_Event.
3. WHEN the player marks one tab 2 anomaly while the other is unmarked, THE Engine SHALL record the marked anomaly and keep CLUE_05 uncollected.
4. WHILE the Phase is other than ACT1, THE Engine SHALL leave the collected set unchanged on any Collecting_Interaction.
5. THE Engine SHALL accept Collecting_Interactions in any order, limited only by the phone lock of Requirement 6.
6. WHEN the player reads the Leaflet in OBJ_02 in ACT1, THE Engine SHALL record Leaflet_Read and leave the collected set unchanged.
7. WHEN the player opens the OBJ_01 close-up after its first opening in the Run, THE Engine SHALL leave Run_State unchanged and emit no Engine_Event.
8. WHEN the player marks a tab 2 anomaly or an Officer_Finding that is already marked in the Run, or reads the Leaflet while Leaflet_Read is recorded, THE Engine SHALL leave Run_State unchanged and emit no Engine_Event.

### Requirement 6: Phone PIN gate

**User Story:** As a player, I want the phone to open with the passcode hidden in the room, to be told where to look while I lack it and to see when I typed it wrong, so that searching the desk matters.

#### Acceptance Criteria

1. WHEN the OBJ_01 close-up is opened for the first time in the Run in ACT1, THE Engine SHALL record PIN_Known for the Run.
2. WHILE the phone is locked and PIN_Known is not recorded, THE Engine SHALL expose the Find_Passcode_Message on the OBJ_05 lock screen (§6).
3. Withdrawn: the phone accepts the phonePin at any time in ACT1 (§6), see R6.4.
4. WHEN the player submits the phonePin on the OBJ_05 lock screen in ACT1, THE Engine SHALL unlock the phone for the rest of the Run and expose threads 1 and 2, whether or not PIN_Known is recorded.
5. IF a PIN other than the phonePin is submitted on the OBJ_05 lock screen in ACT1 while the phone is locked, THEN THE Engine SHALL keep the phone locked and expose the Wrong_Passcode_Message.
6. WHILE the phone is locked, THE Engine SHALL leave Run_State unchanged on exactly these thread Actions: opening a thread, X-Ray, Transfer_Button, Close_Verify and marking an Officer_Finding; every other Action takes effect under its own requirements, unaffected by this criterion.
7. THE Engine SHALL accept every PIN submission on the locked phone in ACT1, with no attempt limit and no lockout.
8. WHEN the player opens OBJ_05, THE Engine SHALL stop exposing the Wrong_Passcode_Message until the next wrong PIN submission.
9. WHEN the phone is unlocked, THE Engine SHALL stop exposing the Wrong_Passcode_Message.
10. THE Engine SHALL expose the Find_Passcode_Message and the Wrong_Passcode_Message as two independent Selector results, so that both are exposed at the same time when both conditions hold.
11. IF a PIN is submitted while the phone is unlocked, THEN THE Engine SHALL leave Run_State unchanged.

### Requirement 7: Phone trap TRAP_01

**User Story:** As a player reading the fake officer's messages, I want to feel the pressure without a timer deciding for me and still collect the evidence after a mistake, so that I learn how the urgency trap works.

Close_Verify ends TRAP_01 in every active state, including while the Mistaken_Transfer warning is exposed (R7.6, OQ-19). Whether the UI shows the Close_Verify button while the warning is visible is presentation.

#### Acceptance Criteria

1. WHEN the player opens thread 2 of OBJ_05 for the first time in the Run, THE Engine SHALL make TRAP_01 active, expose the message flood and the Transfer_Button, and emit SCARE_04.
2. THE Engine SHALL end TRAP_01 only in response to a Close_Verify Action, with no countdown and no time limit.
3. WHEN the player presses the Transfer_Button while no Mistaken_Transfer is recorded in the Run, THE Engine SHALL record a Mistaken_Transfer, stop the message flood and expose the assistant warning of §6, which names the tactic (a deadline plus a fee) and what to check (who receives the money).
4. WHEN a Mistaken_Transfer is recorded, THE Engine SHALL leave the collected clues, solved Conclusions and Phase unchanged.
5. WHEN the player closes the Mistaken_Transfer warning, THE Engine SHALL expose thread 2 again with its messages readable, the message flood stopped and Close_Verify available.
6. WHEN the player presses Close_Verify while TRAP_01 is active, including while the Mistaken_Transfer warning is exposed, THE Engine SHALL end TRAP_01, dismiss the message flood and the warning, remove the Transfer_Button for the rest of the Run and enable marking Officer_Findings.
7. WHEN the player marks an unmarked Officer_Finding after Close_Verify, THE Engine SHALL record that Officer_Finding and collect CLUE_07 if CLUE_07 is uncollected, whether or not a Mistaken_Transfer was recorded earlier in the Run.
8. WHEN the player presses the Transfer_Button while a Mistaken_Transfer is already recorded in the Run, THE Engine SHALL stop the message flood, expose the assistant warning again and leave every Scored_Fact unchanged.
9. WHEN the player reopens thread 2 while TRAP_01 is active, THE Engine SHALL expose the message flood and the Transfer_Button again and emit no SCARE_04.
10. WHEN the player opens thread 2 after TRAP_01 has ended, THE Engine SHALL expose thread 2 with its messages readable and Officer_Finding marking enabled.
11. IF an Officer_Finding is marked before Close_Verify has been pressed in the Run, THEN THE Engine SHALL leave Run_State unchanged.
12. IF Close_Verify is pressed while TRAP_01 is not active, THEN THE Engine SHALL leave Run_State unchanged.
13. IF the player closes the Mistaken_Transfer warning while the warning is not exposed, THEN THE Engine SHALL leave Run_State unchanged.
14. IF the Transfer_Button is pressed while the message flood is not exposed, THEN THE Engine SHALL leave Run_State unchanged.

### Requirement 8: Deduction board

**User Story:** As a player, I want only the right card groups to form a conclusion, in whatever order I solve them, so that the conclusions reflect my own reasoning.

#### Acceptance Criteria

1. WHEN the player submits a Combination whose clue set equals the requiredClues of an unsolved Conclusion, THE Engine SHALL mark that Conclusion solved and expose its heading Text_Key and its text Text_Key (§7 "Conclusion unlocked"; wording per R1.17).
2. THE Engine SHALL evaluate a Combination as a set of clue IDs, so that card order and repeated cards of clue IDs defined in Case_Data give the same result.
3. IF a submitted Combination equals no Conclusion's requiredClues, including a strict subset or superset of a required set, THEN THE Engine SHALL count one Wrong_Combination and solve no Conclusion.
4. IF a submitted Combination equals the requiredClues of a solved Conclusion, THEN THE Engine SHALL leave Run_State unchanged.
5. IF a submitted Combination contains an uncollected clue or fewer than two cards, THEN THE Engine SHALL leave Run_State unchanged.
6. THE Engine SHALL accept DED_01, DED_02 and DED_03 in any order.
7. WHEN DED_03 is solved while another Conclusion is unsolved, THE Engine SHALL keep the Phase at ACT2 with the Reconstruct_Action unavailable.
8. THE Engine SHALL expose the solved Conclusions and the number solved out of three.
9. WHEN the player closes the Deduction_Board, THE Engine SHALL keep the collected clues, solved Conclusions and Wrong_Combination count unchanged.
10. WHEN the player submits a Combination of collected clues before all seven clues are collected, THE Engine SHALL evaluate the Combination under R8.1–R8.5 in the same way as with all seven clues collected.
11. IF a submitted Combination contains any entry that is not a clue ID of Case_Data, THEN THE Engine SHALL leave Run_State unchanged, including the Wrong_Combination count, and emit no Engine_Event, checking every entry as submitted before duplicates are removed.
12. THE Engine SHALL expose each solved Conclusion with its heading and text Text_Keys, in the order DED_01, DED_02, DED_03, from the Action that solves it until the Run ends, whether or not the other Conclusions are solved.

### Requirement 9: Reconstruct and Rewind

**User Story:** As a player, I want to read the whole chain of conclusions and then choose when to reconstruct the case, so that the rewind happens once and on my action.

#### Acceptance Criteria

1. WHILE the Phase is ACT2, all three Conclusions are solved and no Rewind has happened in the Run, THE Engine SHALL expose the Reconstruct_Action as available.
2. WHILE fewer than three Conclusions are solved, THE Engine SHALL expose the Reconstruct_Action as unavailable.
3. WHEN the third Conclusion is solved, THE Engine SHALL keep the Phase at ACT2 and expose the Conclusion_Chain, the Reconstruct_Action and its lead-line Text_Key (§7).
4. WHEN the player presses the Reconstruct_Action while it is available, THE Engine SHALL record the Rewind, emit SCARE_05, move to ACT3 and expose Beat 1.
5. IF the Reconstruct_Action is pressed while unavailable, including after the Rewind, THEN THE Engine SHALL leave Run_State unchanged and emit no Engine_Event.
6. THE Engine SHALL order the Conclusion_Chain as DED_01, DED_02, DED_03, whatever order the Conclusions were solved in.
7. WHEN the player reopens the Deduction_Board while all three Conclusions are solved and no Rewind has happened, THE Engine SHALL expose the Conclusion_Chain and the Reconstruct_Action as available.
8. WHILE the Phase is ACT1, all three Conclusions are solved and no Rewind has happened, THE Engine SHALL expose the Reconstruct Stage objective pointing to the Deduction_Board (R4.8).
9. WHILE the Phase is ACT1, THE Engine SHALL expose the Reconstruct_Action as unavailable.

### Requirement 10: Flashback beats

**User Story:** As a player in Ms. Lan's place, I want to see how the manipulation built up day by day before the 23:15 decision, so that I understand the pressure she faced.

Beats 1–3 each end with one explanation line (§9), and the Consequence states the result and explanation of the chosen action (R11.14). Explanations add no Action, no Run_State field and no Scored_Fact (R10.7): the Engine derives them from the exposed Beat, the test deposit Confirm and the Final_Choice already in Run_State.

#### Acceptance Criteria

1. THE Engine SHALL order the Beats as in §9: Beat 1 (Oct 10, the bait), Beat 2 (Oct 12, trusting the group), Beat 3 (Oct 15, the crash), Beat 4 (23:15, the decision).
2. WHEN the player presses Confirm on the 2,000,000 VND test deposit in Beat 1, THE Engine SHALL expose the `+2,400,000 VND RECEIVED` result Text_Key.
3. WHEN the player's advance-beat Action arrives in Beat 2, in Beat 3, or in Beat 1 after Confirm, THE Engine SHALL expose the next Beat.
4. IF an advance-beat Action arrives in Beat 1 before Confirm, in Beat 4, or while no Beat is exposed (including while the Consequence is exposed), THEN THE Engine SHALL leave Run_State unchanged.
5. WHILE Beat 4 is exposed, THE Engine SHALL expose the "Lt. Col. Hung" message, Minh's incoming call and the three Phone_Actions with their caption Text_Keys (§9).
6. THE Engine SHALL end Beat 4 only in response to a choice Action accepted under R11.1, with no countdown and no default choice.
7. THE Engine SHALL leave the Scored_Facts unchanged by Actions in Beats 1–3.
8. THE Engine SHALL move from one Beat to the next only in response to the player's advance-beat Action, with no automatic advance.
9. IF Confirm on the test deposit arrives outside Beat 1, or after Confirm was already pressed in the Run, THEN THE Engine SHALL leave Run_State unchanged.
10. WHEN the player presses Confirm in Beat 1, THE Engine SHALL expose the Beat 1 explanation Text_Key together with the test deposit result.
11. WHILE Beat 2 or Beat 3 is exposed, THE Engine SHALL expose that Beat's explanation Text_Key; showing it after the Beat's information is presentation.
12. WHILE Beat 1 is exposed before Confirm, or Beat 4 is exposed, THE Engine SHALL expose no Beat explanation Text_Key.

### Requirement 11: Final choice

**User Story:** As a player, I want my one decision at 23:15 to be recorded exactly as I made it, so that the ending is the consequence of my choice.

#### Acceptance Criteria

1. WHEN the player performs a choice Action in Beat 4 while Beat4_Presented is recorded and no Final_Choice is recorded, THE Engine SHALL record the Final_Choice that the choice Action maps to (R11.6), stop exposing Beat 4 so that no Beat is exposed, and expose the Consequence for its outcome (§9), with the Phase kept at ACT3.
2. IF a choice Action arrives after a Final_Choice is recorded, THEN THE Engine SHALL keep the recorded Final_Choice and leave Run_State unchanged, whether the repeated choice is the same or different.
3. IF a choice Action arrives outside Beat 4, THEN THE Engine SHALL leave Run_State unchanged.
4. THE Engine SHALL record a Final_Choice only from a choice Action in Beat 4 after Beat4_Presented is recorded.
5. WHEN the player proceeds from the Consequence, THE Engine SHALL move to ACT4.
6. THE Engine SHALL map the Phone_Actions as in §9: "Transfer 20,000,000 VND" in the "Lt. Col. Hung" chat to CHOICE_A, "Decline" on Minh's call to CHOICE_B, and "Answer" on Minh's call to CHOICE_C.
7. WHILE Beat 4 is the exposed Beat, WHEN the UI reports that the "Lt. Col. Hung" messages and Minh's incoming call are fully shown, THE Engine SHALL record Beat4_Presented.
8. IF a choice Action arrives in Beat 4 before Beat4_Presented is recorded, THEN THE Engine SHALL leave Run_State unchanged.
9. WHILE Beat 4 is exposed, THE Engine SHALL expose the Phone_Actions as enabled exactly when Beat4_Presented is recorded.
10. WHEN a Consequence is exposed, THE Engine SHALL expose the money result Text_Key of its outcome, whose wording states the money result of §9: for bad, an extra 20,000,000 VND lost (320,000,000 VND in total plus the loan debt); for neutral and best, the 20,000,000 VND kept; for every outcome, the 300,000,000 VND lost before 23:15; for best, a statement that the ending does not promise the 300,000,000 VND will come back.
11. IF the UI reports the Beat 4 presentation while Beat 4 is not the exposed Beat, including during Beats 1–3, after the Final_Choice and in any Phase other than ACT3, THEN THE Engine SHALL leave Run_State unchanged.
12. WHILE the Consequence is exposed, THE Engine SHALL expose no Beat, so that Beat 4 and the Consequence are never exposed at the same time.
13. IF the player proceeds from the Consequence while no Consequence is exposed, THEN THE Engine SHALL leave Run_State unchanged.
14. WHEN a Consequence is exposed in ACT3, THE Engine SHALL expose only the Consequence of the recorded Final_Choice, whose text Text_Key states the result and the explanation of §9 for that outcome: for bad, the recovery fee added the loss; for neutral, declining Minh's call kept the 20,000,000 VND but left her alone; for best, answering Minh, saving the evidence and reporting together kept the 20,000,000 VND; for every outcome, the 300,000,000 VND was already lost.

### Requirement 12: Assistant hints

**User Story:** As a stuck player, I want the assistant to point me to the next useful step, so that I can continue without being given the answer.

In R12.2, R12.4 and R12.6, "at least seven distinct clues collected" compares the clue counter X (R4.2) with the seven clues in Case_Data. X cannot exceed seven (R5.2, P1), so the condition holds exactly when every clue is collected.

Each H request accepted in ACT1 or ACT2 computes the Hint_Tier from the run facts at that moment (R12.1, R12.2, R12.4–R12.7) and makes the resulting Hint the Current_Hint. The Current_Hint stays exposed until a later H request replaces it or R12.10–R12.12 and R12.15 clear it. Clearing never reveals a replacement Hint (R12.13).

#### Acceptance Criteria

1. WHEN the player presses H in ACT1 or ACT2 while fewer than seven clues are collected, THE Engine SHALL make the Current_Hint an area Hint naming one object among OBJ_01–OBJ_05 that holds at least one uncollected clue (§7; priority: R12.5).
2. WHEN the player presses H in ACT1 or ACT2 while at least seven distinct clues are collected, at least one Conclusion is unsolved, and two or three Wrong_Combinations are counted, THE Engine SHALL make the Current_Hint a Pair_Highlight of two cards that both belong to the requiredClues of one unsolved Conclusion.
3. THE Engine SHALL count each H request made in ACT1 or ACT2 of the Run.
4. WHEN the player presses H in ACT1 or ACT2 while at least seven distinct clues are collected, at least one Conclusion is unsolved, and fewer than two Wrong_Combinations are counted, THE Engine SHALL make the Current_Hint the Conclusion_Question of one unsolved Conclusion.
5. WHEN the player presses H in ACT1 or ACT2 while the phone is locked and PIN_Known is not recorded, THE Engine SHALL make the Current_Hint the passcode area Hint naming OBJ_01.
6. WHEN the player presses H in ACT1 or ACT2 while at least seven distinct clues are collected, at least one Conclusion is unsolved, and four or more Wrong_Combinations are counted, THE Engine SHALL make the Current_Hint a Full_Highlight of the requiredClues of one unsolved Conclusion.
7. WHEN the player presses H in ACT1 or ACT2 while all three Conclusions are solved and no Rewind has happened, THE Engine SHALL make the Current_Hint the Reconstruct_Pointer.
8. THE Engine SHALL count Wrong_Combinations from the start of the Run, including those submitted before all seven clues are collected.
9. WHEN the player requests a Hint, THE Engine SHALL leave every Scored_Fact unchanged.
10. WHEN an Action collects the last uncollected clue held by the object that an area Current_Hint names, THE Engine SHALL clear the Current_Hint.
11. WHEN an Action solves the Conclusion targeted by a Current_Hint that is a Conclusion_Question, a Pair_Highlight or a Full_Highlight, THE Engine SHALL clear the Current_Hint.
12. WHEN the Rewind happens or a Restart completes, THE Engine SHALL clear the Current_Hint, whatever its kind.
13. THE Engine SHALL set or replace the Current_Hint only in response to an H request, so that a cleared Current_Hint stays cleared until the next H request.
14. IF the player presses H in a Phase other than ACT1 or ACT2, THEN THE Engine SHALL leave Run_State unchanged.
15. WHEN CLUE_01 is collected while the Current_Hint is the passcode area Hint, THE Engine SHALL clear the Current_Hint and set no replacement Hint.

### Requirement 13: Scare events

**User Story:** As a World or UI developer, I want the engine to emit scare events at the script's trigger points, so that effects follow the player's actions instead of chance.

#### Acceptance Criteria

1. WHEN the player closes the OBJ_01 close-up for the first time after its first opening in the Run, THE Engine SHALL emit SCARE_01.
2. WHEN CLUE_02 is collected, THE Engine SHALL emit SCARE_02.
3. WHEN the six-finger anomaly is marked for the first time in the Run, THE Engine SHALL emit SCARE_03.
4. THE Engine SHALL emit SCARE_04 under R7.1 and SCARE_05 under R9.4.
5. THE Engine SHALL expose each Engine_Event once, in emission order, with an identity unique within the Run, so that World and UI can play each event once.
6. IF the player closes the OBJ_01 close-up before its first opening in the Run, or after SCARE_01 has been emitted in the Run, THEN THE Engine SHALL leave Run_State unchanged and emit no Engine_Event.

### Requirement 14: Debrief and skill levels

**User Story:** As a player, I want the debrief to score what I actually did in this run, so that the feedback is about my own choices.

Skill_Levels follow the §10.2 table. Its "—" cells cannot occur: "Evaluate" and "Share responsibly" have two levels each, and "Find the source" and "Analyze" cannot be Needs_Attention, because reaching ACT4 requires all three Conclusions and therefore CLUE_04–CLUE_07 and the Scored_Facts behind them (P27). That leaves exactly 11 reachable (skill, Skill_Level) pairs (R19.3).

#### Acceptance Criteria

1. WHEN the Phase becomes ACT4, THE Engine SHALL expose the Final_Choice outcome, a Skill_Result for each of the five skills, the Debrief_Timeline (R14.13), the news links and the Rule Card rules of §10 (further content: Requirement 17).
2. THE Engine SHALL set the "Find the source" Skill_Level to Good when Check Domain was used on the tab 1 address and Leaflet_Read is recorded, and to Pass when Check Domain was used without Leaflet_Read (§10.2).
3. THE Engine SHALL set the "Analyze" Skill_Level to Good when both tab 2 anomalies, the X-Ray on thread 1 and all three Officer_Findings are recorded, and to Pass when both tab 2 anomalies, the X-Ray and one or two Officer_Findings are recorded (§10.2).
4. THE Engine SHALL set the "Evaluate" Skill_Level to Needs_Attention when a Mistaken_Transfer is recorded in the Run, and to Good otherwise (§10.2).
5. THE Engine SHALL set the "Act correctly" Skill_Level by the scoreDelta of the recorded Final_Choice in Case_Data, giving the lowest scoreDelta Needs_Attention, the middle Pass and the highest Good, so that CHOICE_A, CHOICE_B and CHOICE_C give Needs_Attention, Pass and Good (§10.2, §11).
6. THE Engine SHALL set the "Share responsibly" Skill_Level to Good for CHOICE_C and to Needs_Attention for CHOICE_A or CHOICE_B (§10.2).
7. Withdrawn: no total score is shown (§10.2); the scoreDelta ranks the "Act correctly" Skill_Level instead, see R14.5.
8. THE Engine SHALL compute Skill_Results only from Scored_Facts recorded in the current Run.
9. THE Engine SHALL expose with each Skill_Result the "what you did" line Text_Key of its (skill, Skill_Level) pair (§10.2, R19.3).
10. THE Engine SHALL compute Skill_Results from the Scored_Facts alone, independent of the clues' skillTag and of Hint requests.
11. WHEN the Phase becomes ACT4 and a Mistaken_Transfer is recorded in the Run, THE Engine SHALL expose the non-blaming debrief line of §10.2 about clicking under pressure.
12. WHEN the Phase becomes ACT4 and the "Share responsibly" Skill_Level is Needs_Attention, THE Engine SHALL expose the invitation to send the Rule Card to family (§10.2).
13. THE Engine SHALL expose the Debrief_Timeline as one list of exactly four steps in the order bait, shills and crowd effect, lock and isolate, double trap (§10.1), each step one Text_Key stating both the event and the psychological tactic it used, with no separate list of tactics.

### Requirement 15: Restart

**User Story:** As a player, I want a restart to give me a clean run that keeps my settings, so that nothing from my previous attempt changes the new one.

#### Acceptance Criteria

1. WHEN the player restarts (R15.4–R15.6), THE Engine SHALL replace Run_State with a Fresh_Run at the Restart_Target with a new Run_Identity.
2. WHEN a Restart completes, THE Engine SHALL reset collected clues, PIN_Known, the first-opening and first-close facts of the OBJ_01 close-up, phone lock, the Wrong_Passcode_Message, TRAP_01 state, Scored_Facts, solved Conclusions, Wrong_Combinations, Hint requests, the Current_Hint, emitted scares, Rewind, Beat, the test deposit Confirm, Beat4_Presented, Final_Choice, the Coming_Soon_Notice and Restart_Confirmation to their Fresh_Run values.
3. WHEN a Restart completes, THE Engine SHALL from then on expose only Engine_Events carrying the new Run's Run_Identity.
4. WHEN the player presses "Play Case #01 again" in ACT4, THE Engine SHALL restart with CASE_BRIEFING as the Restart_Target.
5. WHEN the player presses "Back to the case board" in ACT4, THE Engine SHALL restart with CASE_SELECT as the Restart_Target.
6. WHEN the player confirms the Restart_Confirmation, THE Engine SHALL restart with CASE_BRIEFING as the Restart_Target.
7. WHEN the player presses "Play this case again" in the Pause_Menu in ACT1, ACT2 or ACT3, THE Engine SHALL expose the Restart_Confirmation and keep the rest of Run_State unchanged.
8. WHEN the player cancels the Restart_Confirmation, THE Engine SHALL return Run_State to its value before the "Play this case again" request.
9. IF a Restart_Action arrives in START_MENU, CASE_SELECT or CASE_BRIEFING, "Play Case #01 again" or "Back to the case board" arrives outside ACT4, "Play this case again" arrives in ACT4, or a confirm-restart or cancel-restart Action arrives while no Restart_Confirmation is exposed, THEN THE Engine SHALL leave Run_State unchanged.
10. THE Engine SHALL tag every Engine_Event with the Run_Identity of the Run that emitted the Engine_Event.
11. WHILE the Restart_Confirmation is exposed, THE Engine SHALL leave Run_State unchanged on every Action other than confirming or cancelling the Restart_Confirmation.
12. THE Engine SHALL evaluate every Restart_Action by R15.4–R15.11 in every Phase, before the rules of any other Requirement for that Phase, so that no Phase-specific rule blocks or alters a Restart_Action.

### Requirement 16: Preferences

**User Story:** As a player, I want my language, my effects setting and my finished-case progress kept for the session, so that changing them or restarting never costs me progress.

Default Language and Reduce_Effects values at game load are fixed in the design.

#### Acceptance Criteria

1. THE Engine SHALL hold the Preferences outside Run_State and expose the Preferences through Selectors.
2. WHEN the player changes Language or Reduce_Effects in START_MENU or in the Pause_Menu, THE Engine SHALL update that Preference and leave Run_State unchanged.
3. WHEN a Restart completes, THE Engine SHALL keep every Preference unchanged.
4. WHEN the Phase becomes ACT4, THE Engine SHALL set Case_01_Finished.
5. WHEN the game loads, THE Engine SHALL start with Case_01_Finished unset, so that a page reload clears Case_01_Finished.
6. WHERE Reduce_Effects is on, THE Engine SHALL emit, for the same Actions, Engine_Events identical in count, type and order to those emitted with Reduce_Effects off, leaving the toning down of effects to World and UI rendering (§8).

### Requirement 17: Debrief additions

**User Story:** As a player at the debrief, I want to see where the other choices would have led and what to do if I am ever scammed, so that the lesson carries beyond the game.

#### Acceptance Criteria

1. WHEN the Phase becomes ACT4, THE Engine SHALL expose the Alternative_Consequences of the two choices other than the recorded Final_Choice, placed right after the Skill_Results (§10.2).
2. WHILE the Phase is ACT4, THE Engine SHALL keep the recorded Final_Choice and every Skill_Result fixed, including while the player reads the Alternative_Consequences.
3. WHEN the Phase becomes ACT4, THE Engine SHALL expose the "If you have been scammed" line of §10.5.
4. WHEN the Phase becomes ACT4, THE Engine SHALL expose the fiction note of §10.6.
5. WHILE the Phase is ACT4, THE Engine SHALL expose the same two news links (R1.9) in both Languages, each with its title and description Text_Keys (§10.3).
6. WHILE the Phase is ACT4, THE Engine SHALL expose exactly the three Rule Card rules of §10.4 for the PNG Rule Card.
7. WHILE the Phase is ACT4 and the Language is EN, THE Engine SHALL expose with each news link the label Text_Key marking the link as an article in Vietnamese (§10.3).
8. WHILE the Phase is ACT4 and the Language is VI, THE Engine SHALL expose the news links without the article-in-Vietnamese label.

### Requirement 18: Engine_Store

**User Story:** As a World or UI developer, I want one small shared store around the engine, so that the 3D room, the 2D screens and audio read the same state, hear each event once, and never act on an event from an earlier run.

The reducer stays pure; the Engine_Store only commits its result and notifies listeners. No Redux, Zustand or other state library is implied.

The Engine_Events of a dispatch are emitted when the reducer runs, before the notifications for that dispatch begin, so R18.5 and R18.6 agree: a listener subscribed during the notifications of a dispatch receives none of that dispatch's events (R18.14).

#### Acceptance Criteria

1. THE Engine_Store SHALL offer getState, dispatch, subscribe for State_Listeners and subscribeEvents for Event_Listeners, and SHALL import no React, Three.js, DOM or state-management library.
2. WHEN dispatch is called with an Action, THE Engine_Store SHALL compute the next Engine state and the emitted Engine_Events with the Engine's pure reducer and SHALL commit the next state before notifying any State_Listener or Event_Listener.
3. WHEN a dispatch changes Run_State or the Preferences, THE Engine_Store SHALL notify each State_Listener that was subscribed when the notifications for that dispatch began and has not unsubscribed before its turn, exactly once for that dispatch.
4. IF a dispatch leaves Run_State and the Preferences unchanged, THEN THE Engine_Store SHALL notify no State_Listener and no Event_Listener.
5. WHEN a dispatch emits Engine_Events, THE Engine_Store SHALL deliver each emitted Engine_Event exactly once to each Event_Listener that was subscribed when the notifications for that dispatch began and has not unsubscribed before its turn, in emission order.
6. WHEN an Event_Listener subscribes, THE Engine_Store SHALL deliver to that Event_Listener only Engine_Events emitted after the subscription.
7. WHEN a State_Listener or Event_Listener unsubscribes, THE Engine_Store SHALL deliver no further notification to that listener.
8. THE Engine_Store SHALL expose the current Run_Identity through getState.
9. WHEN a Restart completes, THE Engine_Store SHALL deliver no Engine_Event carrying the Run_Identity of an earlier Run.
10. WHEN a pending Presentation_Effect started from an Engine_Event becomes due, World and UI SHALL play the Presentation_Effect only if the Engine_Event's Run_Identity equals the current Run_Identity exposed by the Engine_Store, and SHALL discard the Presentation_Effect otherwise.
11. THE Composition_Root SHALL create exactly one Engine_Store and give that same instance to World and UI.
12. IF a State_Listener or Event_Listener calls dispatch while the Engine_Store is notifying listeners, THEN THE Engine_Store SHALL queue that dispatch and process it after every notification of the current dispatch is delivered, in the order the dispatches were called.
13. FOR ALL Action sequences dispatched through one Engine_Store, including dispatches queued under R18.12, with processing order defined as call order with each queued Action processed after the Action being notified, first in first out: inside a listener notified for the k-th processed Action, getState SHALL equal the reducer applied to the first k processed Actions, also right after that listener's own dispatch call returns; when the outermost dispatch call returns and the queue is empty, getState SHALL equal the reducer applied to every processed Action in processing order (model equivalence).
14. WHEN a State_Listener or Event_Listener subscribes while the Engine_Store is notifying for a dispatch, THE Engine_Store SHALL not notify it for that dispatch and SHALL notify it for each dispatch processed afterwards, including queued ones, under R18.3 and R18.5.

### Requirement 19: Text_Key contract

**User Story:** As a case author and a UI developer, I want a complete, explicit list of the text keys the engine can expose, so that every screen has VI and EN text and validation catches any gap before play.

Required_Key_Set, at least (the design enumerates the exact keys):

| Group | Text_Keys | Wording source |
|---|---|---|
| Case_Catalog | one title per catalog case (3); the Case #01 title is also the HUD case title | §2 (R1.18, OQ-29) |
| CASE_SELECT | the Coming_Soon_Notice, exposed as a Text_Key | authored |
| HUD | location; clue counter label taking the found and total numbers; objective and open question of each of the 8 Stages | §3, §6, partly authored |
| Clock labels | `23:40`, `23:15`, and the dates of Beats 1–3 | §3, §9 |
| Clue_Cards | title and summary of each of CLUE_01–CLUE_07 | §6 "Clue obtained" lines (R1.15) |
| Conclusions | heading and text of each of DED_01–DED_03; the Reconstruct_Action lead line | §7 (R1.17) |
| Phone | Find_Passcode_Message, Wrong_Passcode_Message, the Mistaken_Transfer warning (exposed as a Text_Key with the thread 2 view) | §6 |
| Hints | area Hint for each of OBJ_01–OBJ_05; the passcode area Hint for OBJ_01 (R12.5); Conclusion_Question for each of DED_01–DED_03; a Pair_Highlight line; a Full_Highlight line; the Reconstruct_Pointer; each Hint is exposed with its Text_Key | §7, partly authored |
| Flashback | the content each Beat exposes (§9), including the Beat 1 test deposit result, the Beat 4 "Lt. Col. Hung" message and Minh's incoming call; one explanation for each of Beats 1–3 (R10.10, R10.11); the caption of each of the three Phone_Actions | §9 |
| Consequences | for each outcome: ending title, Consequence text stating the result and the explanation of that outcome (§9, R11.14), money result (R11.10) | §9 |
| Debrief | the four Debrief_Timeline steps; the five skill names and the three Skill_Level labels, exposed with each Skill_Result; the 11 "what you did" lines (R19.3); the non-blaming Mistaken_Transfer line; the Rule Card invitation; the "If you have been scammed" line; the fiction note; the three Rule Card rules; title and description of each news link; the article-in-Vietnamese label (EN only, R19.7) | §1, §10, partly authored |

#### Acceptance Criteria

1. THE Required_Key_Set SHALL contain every Text_Key that Case_Data, the Case_Catalog or an Engine Selector can expose, including every Text_Key listed in the Required_Key_Set table.
2. THE Engine SHALL name each content item with one language-neutral Text_Key used for both Languages, with no Language code and no translated wording in the key name.
3. THE Required_Key_Set SHALL contain a "what you did" line Text_Key for exactly these 11 (skill, Skill_Level) pairs: Find the source {Pass, Good}, Analyze {Pass, Good}, Evaluate {Needs_Attention, Good}, Act correctly {Needs_Attention, Pass, Good}, Share responsibly {Needs_Attention, Good}, and THE Case_Schema SHALL check all 11 in both Languages under R1.5 and R1.11.
4. THE Engine SHALL expose the clock and date labels `23:40`, `23:15` and the dates of Beats 1–3 only as Text_Keys.
5. THE Locale_Text SHALL use, for each Required_Key_Set entry whose wording the script gives, that wording as written, with VI from the VI script and EN from the EN script.
6. THE Locale_Text SHALL hold, for each Required_Key_Set entry whose wording the script does not give, complete VI and EN draft text that states no plot fact absent from the script.
7. THE Required_Key_Set SHALL require a VI entry and an EN entry for every Text_Key except the article-in-Vietnamese news-link label, which requires an EN entry only.
8. THE Engine SHALL expose every Text_Key of the Required_Key_Set through at least one Selector in some reachable state, so that World and UI never build a Text_Key themselves.

### Requirement 20: Selector results outside their Phases

**User Story:** As a World or UI developer, I want every Selector to return an explicit empty result outside the Phases where its content applies, so that no screen shows data left over from an earlier Phase or Run.

Selector availability:

| Selector content | Phases where available |
|---|---|
| Case_Catalog entries with Case_Status; the Coming_Soon_Notice | CASE_SELECT |
| HUD case title, location and clue counter | ACT1, ACT2 |
| HUD Stage objective, open question and clock label | ACT1, ACT2, ACT3 |
| Phone lock state, Find_Passcode_Message, Wrong_Passcode_Message, thread 1 and thread 2 views, TRAP_01 view and warning | ACT1 |
| Conclusion_Chain, Reconstruct_Action and its lead line | ACT2 |
| Current_Hint | ACT1, ACT2 |
| Beat, Beat content, Beat explanation, test deposit result, Consequence | ACT3 |
| Phone_Actions | ACT3, only while Beat 4 is exposed (before a Final_Choice) |
| Debrief: Final_Choice outcome, Skill_Results, Debrief_Timeline, Alternative_Consequences, news links, Rule Card rules, extra lines | ACT4 |
| Restart_Confirmation | ACT1, ACT2, ACT3 |

Some contents are narrower inside their Phases: Beat content only for the exposed Beat; the Beat 1 explanation and the test deposit result only after Confirm; the Phone_Actions only while Beat 4 is exposed, disabled until Beat4_Presented; the Consequence only after the Final_Choice. Outside the narrower condition the Selector returns its Unavailable_Result.

Run facts not in the table (collected clues and the Notebook, solved Conclusions and their count, Wrong_Combination and Hint request counts, the Final_Choice, the Preferences, the Run_Identity) are exposed in every Phase.

#### Acceptance Criteria

1. WHILE the Phase is outside the Phases the Selector availability table lists for a Selector content, THE Engine SHALL return the Unavailable_Result of that Selector.
2. THE Engine SHALL compute every Selector result from the current Run_State and Preferences alone, so that no Selector returns a value left from an earlier state or an earlier Run.
3. THE Engine SHALL use one fixed Unavailable_Result form per Selector (null, an "unavailable" flag or an empty list), fixed in the design.
4. WHILE the Phase is listed for a Selector content but its narrower condition in the Requirement 20 note does not hold, THE Engine SHALL return the Unavailable_Result of that Selector.

### Requirement 21: Evidence_Marks_Selector (appendix after the case-engine/21 checkpoint)

**User Story:** As a UI developer, I want one Selector that returns the evidence marks recorded in the current Run, so that the laptop, phone and wastebasket screens show those marks as found after a close and reopen without reading Run_State fields.

This appendix closes dependency CE-M8 of `investigation-room` (section "Dependencies on other specs" of `.kiro/specs/investigation-room/requirements.md`), which was meant for case-engine/18 and was neither specified nor shipped there. The Evidence_Marks_Selector is consumed by investigation-room R3.11, R15.5, R17.8, R17.9 and R19.11. It is needed before investigation-room milestone M2 (IR-M2); milestone M1 (IR-M1) does not need it. It reads run facts the Engine already records for R5.3, R5.6 and R7.7 (`run.tab2.sixFinger`, `run.tab2.certText`, `run.officerFindings` and `run.leafletRead` in `src/engine/state.ts`). Requirement 21 adds no Action, no Run_State field, no Engine_Event and no Text_Key, so the Required_Key_Set is unchanged.

#### Acceptance Criteria

1. THE Engine SHALL export the Evidence_Marks_Selector from `src/engine/index.ts` as the public, read-only Selector `getEvidenceMarks(state)`.
2. WHILE the Phase is ACT1, THE Engine SHALL return from getEvidenceMarks the object `{ tab2Anomalies, officerFindings, leafletRead }`, in which `tab2Anomalies` lists each tab 2 anomaly recorded in the current Run once, `officerFindings` lists each Officer_Finding recorded in the current Run once, and `leafletRead` is true exactly when Leaflet_Read is recorded.
3. WHILE the Phase is ACT1, THE Engine SHALL list the entries of `tab2Anomalies` in the fixed order SIX_FINGER, CERT_TEXT and the entries of `officerFindings` in the fixed order INSIGNIA, NAMEPLATE, ACCOUNT, whatever order the player marked them in.
4. WHEN a sequence of Actions that starts and ends with the Phase at ACT1 contains no Restart and records no tab 2 anomaly, Officer_Finding or Leaflet_Read beyond those already recorded (for example the Actions, if any, dispatched while the player closes and reopens the phone, laptop or wastebasket screen), THE Engine SHALL return from getEvidenceMarks after the sequence a result equal to the result before the sequence.
5. WHILE the Phase is ACT1 in a Run begun by a Restart, THE Engine SHALL return from getEvidenceMarks only the tab 2 anomalies, Officer_Findings and Leaflet_Read recorded in that Run, so that before any is recorded the result is the Fresh_Run result `{ tab2Anomalies: [], officerFindings: [], leafletRead: false }`.
6. WHILE the Phase is other than ACT1, THE Engine SHALL return null from getEvidenceMarks, the same Unavailable_Result in every such Phase (Requirement 20).
7. THE Engine SHALL compute the result of getEvidenceMarks from the current Run_State alone.
8. WHEN World or UI calls getEvidenceMarks, THE Engine SHALL leave Run_State unchanged and emit no Engine_Event.

## Correctness properties (fast-check)

Each property runs on Action sequences generated by fast-check from the full Action alphabet, including Actions invalid for the current Phase, unknown IDs and Preference changes. P32 and P33 also generate subscribe, unsubscribe and re-entrant dispatch steps on one Engine_Store. "Fresh" means the Fresh_Run state; "Fresh at T" means the Fresh_Run at Restart_Target T. Restart(T) stands for the Actions that restart with target T, including the confirmation for a Pause_Menu Restart.

Run_Identity in comparisons: only P6 compares "up to Run_Identity", ignoring the runId of the Run and of its Engine_Events, because P6 compares a restarted Run with a Fresh_Run. Every other property compares actual values; P11, P16, P22, P32 and P33 compare the actual runId and seq of every Engine_Event.

| ID | Property | Requirements |
|---|---|---|
| P1 | For any sequence, the collected set has no duplicates, X equals its size, X ≤ 7, and at most one clue-collected Engine_Event is emitted per clue per Run. Repeating an interaction already completed in the Run (reopening the OBJ_01 close-up, repeating another Collecting_Interaction of a collected clue, re-marking a marked tab 2 anomaly or Officer_Finding, re-reading the Leaflet) leaves Run_State unchanged and emits no Engine_Event. Marking a not-yet-marked Officer_Finding after CLUE_07 is collected still records it, and marking the second tab 2 anomaly records it and collects CLUE_05. | R4.2, R5.1, R5.2, R5.3, R5.7, R5.8, R7.7 |
| P2 | For every one of the six solve orders of DED_01–DED_03, interleaved with arbitrary other Actions including closing and reopening the Deduction_Board, the Reconstruct_Action is available exactly when the Phase is ACT2, all three Conclusions are solved and no Rewind has happened, and the exposed Conclusion_Chain is always DED_01, DED_02, DED_03. | R8.6, R8.7, R9.1, R9.2, R9.3, R9.6, R9.9 |
| P3 | For any sequence, at most one Rewind is recorded and SCARE_05 is emitted at most once. | R9.4, R9.5, R13.4 |
| P4 | For any sequence containing choice Actions (repeated, duplicated or differing, before and after Beat4_Presented), the recorded Final_Choice is the choice mapped from the first choice Action received in Beat 4 after Beat4_Presented, and changes no further. | R11.1, R11.2, R11.3, R11.6, R11.8 |
| P5 | For any sequence without a choice Action in Beat 4 after Beat4_Presented, no Final_Choice is recorded, no Consequence is exposed and the Phase never reaches ACT4. | R10.6, R11.4, R11.8, R11.13 |
| P6 | For any sequence s and Restart_Target T offered at the end of s, s + Restart(T) gives Fresh at T up to Run_Identity, with the Preferences equal to those after s. For any s and t, s + Restart(T) + t gives the same Run_State and Skill_Results as t applied to Fresh at T with the same Preferences, up to Run_Identity. | R12.12, R14.8, R15.1, R15.2, R16.3 |
| P7 | From any state with Phase ACT1, no Restart_Confirmation exposed, the phone unlocked, TRAP_01 active (flood, warning or calm), CLUE_07 uncollected and a Mistaken_Transfer recorded, appending close-warning (a no-op unless the warning is exposed), Close_Verify and marking one Officer_Finding ends TRAP_01 and collects CLUE_07. | R7.4, R7.5, R7.6, R7.7 |
| P8 | For any sequence, the phone is unlocked exactly when the current Run contains a submission of the phonePin dispatched in ACT1 while no Restart_Confirmation was exposed (an evaluated submission), whether or not PIN_Known was recorded. Every other evaluated submission leaves the phone locked, with no limit on attempts. A submission dispatched while a Restart_Confirmation is exposed changes nothing. | R6.4, R6.5, R6.7 |
| P9 | For any Combination of collected clues that does not equal a requiredClues set, submission solves no Conclusion. Every solved Conclusion had its exact requiredClues set submitted, whether or not all seven clues were collected at the time. | R8.1, R8.3, R8.4, R8.5, R8.10 |
| P10 | From the same state, any permutation, or duplication of entries, of a Combination whose entries are all clue IDs of Case_Data gives the same Run_State. Adding an entry that is not a clue ID of Case_Data to any Combination leaves Run_State unchanged, including the Wrong_Combination count, and emits no Engine_Event. Example: with CLUE_03 and CLUE_04 collected, DED_02 unsolved and no Wrong_Combination, [CLUE_03, CLUE_04, CLUE_99] changes nothing, and [CLUE_04, CLUE_03, CLUE_04] solves DED_02 with the count still 0. | R2.6, R8.2, R8.11 |
| P11 | Applying the same sequence to two Engines created by createEngine from the same Validation_Result gives equal Run_State, including Run_Identity, and equal Engine_Event sequences, including runId and seq. | R2.4, R2.5 |
| P12 | Two sequences that record the same Scored_Facts give the same Skill_Results, whatever the order of other Actions and whatever Hint requests they contain. | R12.9, R14.2–R14.6, R14.8, R14.10 |
| P13 | For any state and any Action that the listed requirements make invalid in its Phase or in the current Run_State (for example a thread Action while the phone is locked, closing the OBJ_01 close-up before its first opening, a Beat 4 presentation report while Beat 4 is not the exposed Beat, or a Combination containing an unknown clue ID), or that names an unknown ID, Run_State is unchanged and no Engine_Event is emitted. | R2.6, R3.5, R3.16, R5.4, R6.6, R6.11, R7.11, R7.12, R7.13, R7.14, R8.11, R10.4, R10.9, R11.3, R11.8, R11.11, R11.13, R12.14, R13.6, R15.9, R15.11 |
| P14 | Every Phase change in any sequence is one of the allowed transitions. | R3.10 |
| P15 | In every state of every sequence, a Current_Hint, when one is exposed, is valid for that state: the Phase is ACT1 or ACT2; an area Hint names an object among OBJ_01–OBJ_05 that holds an uncollected clue; a Conclusion_Question, Pair_Highlight or Full_Highlight targets one unsolved Conclusion, a Pair_Highlight naming two cards of its requiredClues and a Full_Highlight all of them; a Reconstruct_Pointer appears only while all three Conclusions are solved and no Rewind has happened; a passcode area Hint appears only while CLUE_01 is uncollected; each exposed Hint carries the Text_Key of its kind and target. The Hint produced by each H request has the Hint_Tier that R12.1, R12.2 and R12.4–R12.7 give for the run facts at that request, and is the passcode area Hint naming OBJ_01 while the phone is locked and PIN_Known is not recorded. | R12.1, R12.2, R12.4, R12.5, R12.6, R12.7, R12.10, R12.11, R12.12, R12.15, R20.1 |
| P16 | SCARE_01, SCARE_02 and SCARE_03 are each emitted at most once per Run; SCARE_01 is emitted only by the first close of the OBJ_01 close-up after its first opening; every Engine_Event identity (actual runId and seq) is unique within the Run. | R13.1, R13.2, R13.3, R13.5, R13.6 |
| P17 | Validating, serializing to JSON and validating again returns an equal value. Generated mutations of the Case #01 data and Locale_Text are rejected with the offending field, key or Language named: duplicate ID, unknown clue reference, sourceObject OBJ_06 or unknown object, duplicate requiredClues set, requiredClues with fewer than two or repeated IDs, missing or extra clue, Conclusion or choice ID, caseId differing from the Case_Catalog, bad PIN, bad skillTag or outcome, non-https or relative news link, equal or misordered scoreDelta, a missing VI or EN entry of a required key (including any of the 11 "what you did" lines, and the EN-only label), and a required entry that is empty, whitespace-only, `TODO` or Lorem Ipsum. | R1.3, R1.4, R1.5, R1.7, R1.8, R1.10, R1.11, R1.12, R1.13, R1.14, R19.3, R19.7 |
| P18 | From any state with Phase ACT1 and no Restart_Confirmation exposed, appending k ≥ 1 pairs of opening and closing the Deduction_Board returns the Phase to ACT1 and leaves the collected clues, solved Conclusions, Wrong_Combinations and Scored_Facts unchanged. | R3.7, R3.13, R8.9 |
| P19 | From any state with Phase ACT2, no Restart_Confirmation exposed, all three Conclusions solved and no Rewind, closing the Deduction_Board gives the Reconstruct Stage with the Reconstruct_Action unavailable, and reopening it exposes the Conclusion_Chain and an available Reconstruct_Action again. | R9.7, R9.8, R9.9 |
| P20 | From any state where TRAP_01 is active, pressing the Transfer_Button k ≥ 1 times, each press followed by closing the warning, gives the same Run_State as one press followed by closing the warning. | R7.3, R7.5, R7.8, R7.13, R7.14 |
| P21 | For any sequence, take in order the H requests of one Run made while all seven clues are collected and at least one Conclusion is unsolved: the Hint_Tier computed at each such request (Conclusion_Question below Pair_Highlight below Full_Highlight) is never lower than the Hint_Tier computed at the previous such request, and the Wrong_Combination count never decreases within a Run. The property is about the computed Hint_Tier, not the Current_Hint, which can be cleared. | R12.2, R12.4, R12.6, R12.8 |
| P22 | For any s, Restart(T) and continuation t, every Engine_Event exposed after the Restart carries the actual Run_Identity of the current Run, and none carries the Run_Identity of an earlier Run. | R15.3, R15.10 |
| P23 | In every state with Phase ACT4, the Alternative_Consequences are exactly the two outcomes other than the Final_Choice's outcome, and no Action other than a Restart changes the Final_Choice or any Skill_Result. | R17.1, R17.2 |
| P24 | A choice Action outside Beat 4, or in Beat 4 before Beat4_Presented, leaves Run_State unchanged. The Phone_Actions are exposed as enabled exactly when Beat 4 is exposed and Beat4_Presented is recorded, and no Phone_Actions are exposed (Unavailable_Result) during Beats 1–3 or while the Consequence is exposed. | R11.3, R11.8, R11.9, R20.4 |
| P25 | Inserting Language or Reduce_Effects changes anywhere in a sequence gives the same Run_State and the same Engine_Event sequence (same count, types and order) as the sequence without them. | R16.2, R16.6 |
| P26 | For any sequence, SCARE_04 is emitted at most once per Run. While TRAP_01 is active, every opening of thread 2 exposes the message flood and the Transfer_Button. Close_Verify in any active TRAP_01 state, including while the Mistaken_Transfer warning is exposed, ends TRAP_01, and no later state in the Run exposes the flood, the Transfer_Button or the warning. | R7.1, R7.2, R7.6, R7.9, R7.10 |
| P27 | In every state with Phase ACT4, "Find the source" and "Analyze" are Pass or Good. | R14.2, R14.3 |
| P28 | From any state in ACT1, ACT2 or ACT3 without a Restart_Confirmation, requesting "Play this case again" and then cancelling returns an equal Run_State (round trip). | R15.7, R15.8 |
| P29 | Within a Session, every CASE_SELECT before the first Run that reaches ACT4 exposes Case #02 as LOCKED, and every CASE_SELECT after it exposes Case #02 as COMING_SOON, across Restarts. Case #01 is always UNLOCKED and Case #03 always LOCKED, and the three Case_Catalog entries appear in catalog order. | R3.3, R3.11, R3.14, R16.3, R16.4 |
| P30 | In every state of every sequence, Beat 4 and the Consequence are never both exposed. Once a Final_Choice is recorded, no Beat is exposed for the rest of the Run, the Consequence is exposed while the Phase is ACT3, and every later choice or advance-beat Action leaves Run_State unchanged. | R10.4, R10.5, R11.1, R11.2, R11.12 |
| P31 | In every sequence, the Current_Hint changes from none, or from one Hint, to a different Hint only on an H request accepted in ACT1 or ACT2; every other change of the Current_Hint is a clearing under R12.10, R12.11, R12.12 or R12.15. | R12.10, R12.11, R12.12, R12.13, R12.15 |
| P32 | For any Action sequence dispatched through one Engine_Store, with State_Listeners and Event_Listeners subscribing, unsubscribing and dispatching re-entrantly at generated points, and processing order as defined in R18.13: inside a listener notified for the k-th processed Action, getState equals the reducer applied to the first k processed Actions, also right after that listener's own dispatch call returns; after the outermost dispatch call returns with the queue drained, getState equals the reducer applied to every processed Action; State_Listeners are notified exactly once for each dispatch that changes Run_State or the Preferences and never for other dispatches; a listener that subscribes during the notifications of a dispatch is not notified for that dispatch and is notified for every later processed dispatch; a listener that unsubscribes during the notifications receives no further notification from that moment, including later in the same round; each Event_Listener receives each Engine_Event of every dispatch whose notifications began while it was subscribed and which it had not left before its turn, each once, in emission order, compared by actual runId and seq. | R18.2, R18.3, R18.4, R18.5, R18.6, R18.7, R18.12, R18.13, R18.14 |
| P33 | For any s, Restart(T) and t dispatched through one Engine_Store, no Event_Listener receives, after the Restart, an Engine_Event whose actual runId belongs to an earlier Run, and the Run_Identity exposed through getState after the Restart differs from the Run_Identity of every earlier Run of the Session. | R15.3, R18.8, R18.9 |
| P34 | For any sequence, counting only openings of OBJ_05 and wrong PIN submissions dispatched in ACT1 while no Restart_Confirmation was exposed (wrong PIN submissions also only while the phone was locked), the Wrong_Passcode_Message is exposed exactly when the Phase is ACT1, the phone is locked, and the latest such wrong PIN submission of the Run came after the latest such opening of OBJ_05; the Find_Passcode_Message is exposed exactly when the Phase is ACT1, the phone is locked and PIN_Known is not recorded; the two are independent, so both can be exposed at once. | R6.2, R6.5, R6.8, R6.9, R6.10 |
| P35 | In every state of every sequence, each Selector content of the Requirement 20 table returns its Unavailable_Result whenever the Phase is outside the Phases listed for it, and also, inside a listed Phase, whenever the narrower condition of the Requirement 20 note does not hold (Beat content for a Beat that is not exposed; the Beat 1 explanation and test deposit result before Confirm; the Phone_Actions outside Beat 4; the Consequence before the Final_Choice). The Evidence_Marks_Selector `getEvidenceMarks` (Requirement 21) returns null in every state whose Phase is other than ACT1. | R3.18, R20.1, R20.2, R20.4, R21.6 |
| P36 | From any CASE_SELECT state where the Coming_Soon_Notice is not exposed, selecting a COMING_SOON case exposes the Coming_Soon_Notice as its Text_Key, and then dismissing the Coming_Soon_Notice returns an equal Run_State (round trip). Dismissing while no Coming_Soon_Notice is exposed leaves Run_State unchanged, and no state outside CASE_SELECT exposes the Coming_Soon_Notice. | R3.12, R3.15, R3.16, R3.17, R3.18 |
| P37 | In every state of every sequence, the solved-Conclusion selector returns exactly the solved Conclusions in the order DED_01, DED_02, DED_03, each with its heading and text Text_Keys, starting with the Action that solves it. | R8.1, R8.8, R8.12 |
| P38 | In every state of every sequence in ACT3, a Beat explanation Text_Key is exposed exactly for Beat 1 after Confirm, Beat 2 and Beat 3; none in Beat 4; and while the Consequence is exposed, only the Consequence of the recorded Final_Choice is exposed. | R10.10, R10.11, R10.12, R11.12, R11.14 |

Checked by examples or static checks instead of properties: R1.1, R1.2, R1.5, R1.9, R1.11, R1.15, R1.17, R1.18, R19.1–R19.4, R19.7 and R19.8 on the production files (Case #01 fixture, Case_Catalog keys, locale completeness and content); R1.6 and R1.16 (createEngine with an accepted and a rejected Validation_Result); R2.7 and R2.8 (import-boundary lint over production source); R3.12 and R3.14 (catalog entries and coming-soon notice); R4.1 and R4.3–R4.8 (HUD values per Phase and per Stage); R5.6; R6.1; R10.1–R10.3, R10.5 and R10.10–R10.12 (one walkthrough of the Beats, with the explanation of each Beat); R11.7, R11.10 and R11.14 (one Beat 4 per outcome, with its Consequence text); R12.3; R14.1, R14.9 and R14.11–R14.13 (one debrief per outcome, with and without a Mistaken_Transfer); R16.5 (game load); R17.3–R17.8 (debrief content in both Languages); R18.1 and R18.11 (store API and the Composition_Root, static check and one example); one store example: L1 and L2 subscribed; dispatch X changes state and emits E1; inside L1's call for X, L1 subscribes L3, unsubscribes L2 and dispatches Y; L2 and L3 are not notified for X; Y runs after X's notifications; L1 and L3 are notified for Y, L2 is not; an Event_Listener subscribed during X's notifications receives E1 never and Y's events once (R18.3, R18.5–R18.7, R18.12–R18.14); one modal no-op example: from the P7 start state with the Restart_Confirmation exposed, the same appended Actions, and opening the Deduction_Board, leave Run_State unchanged and emit no Engine_Event (R15.11); after cancelling, the P7 Actions collect CLUE_07; R18.10 (consumer obligation, verified by the World and UI specs' tests); R19.5 and R19.6 (content review by a human, not automated); R20.3 (one example per Selector); R21.1–R21.5, R21.7 and R21.8 (getEvidenceMarks: the export from `src/engine/index.ts`; tab 2 anomalies and Officer_Findings marked in reverse of the fixed order and listed in the fixed order; an equal result after closing and reopening a screen; the Fresh_Run result in ACT1 after a Restart; a call that changes no Run_State and emits no Engine_Event).

## Proposed design changes

One proposal is pending:

- **PDC-4** Pending owner approval. The Case #02 title in §2 of the EN and VI scripts becomes "Case #02 — The Other End" / "Hồ sơ #02 — Đầu dây bên kia" (edited locally, uncommitted; revert if rejected). The caseId `case_02`, the LOCKED -> COMING_SOON rule, R1.14 and R1.18 stay as they are; the Case #02 title Text_Key takes the new §2 wording through R1.18. Case #02 content lives in its own brief, and a later separate spec decides when it becomes playable; no Case #02 rule enters Case #01.

Earlier proposals keep their IDs and final status:

- **PDC-1** Approved and merged (OQ-4). The Deduction_Board is a 2D screen the player can open and leave at any time in Act 1, and §2 now says ACT1 and ACT2 alternate until the Rewind. See R3.7, R3.13, R8.9, R8.10.
- **PDC-2** Withdrawn (OQ-5). "Share responsibly" stays tied to the Final_Choice as in §10.2; Act 1 evidence marking counts toward "Analyze" instead. See R14.3, R14.6.
- **PDC-3** Withdrawn (OQ-8). Skill_Results come from the §10.2 Scored_Facts and `skillTag` stays an unshown label, so §11 needs no retagging. See R14.10.

## Decision log

Former open questions, decided by the user. The script has been updated to match.

| OQ | Decision | Requirements |
|---|---|---|
| OQ-1 | After Case_01_Finished, Case #02 shows as COMING_SOON and selecting it shows a notice; Case #03 stays LOCKED; Case_01_Finished lasts for the Session. | R3.3, R3.11, R3.12, R16.4, R16.5 |
| OQ-2 | ACT4 offers "Play Case #01 again" (CASE_BRIEFING) and "Back to the case board" (CASE_SELECT). The Pause_Menu in ACT1–ACT3 offers "Play this case again" with confirmation (CASE_BRIEFING). Preferences survive every Restart; game load starts at START_MENU. | R3.1, R15.1, R15.4–R15.9, R16.2, R16.3 |
| OQ-3 | The Mistaken_Transfer effect applies once per Run; further presses only show the warning again. | R7.3, R7.8 |
| OQ-4 | Option (a): the board opens at any time in ACT1 and closes back to ACT1 until the Rewind; a Conclusion forms as soon as its cards are collected and submitted. | R3.7, R3.13, R8.9, R8.10 |
| OQ-5 | Option (a): "Share responsibly" depends on the Final_Choice; when it is Needs_Attention the debrief invites sending the Rule Card. | R14.6, R14.12 |
| OQ-6 | No total score. Each skill gets Good, Pass or Needs_Attention with a "what you did" line per §10.2; scoreDelta ranks "Act correctly"; hints never lower a level. | R14.1–R14.6, R14.9, R14.10 |
| OQ-7 | Area Hint below seven clues, OBJ_01 first while the phone is locked and PIN_Known is not recorded; Conclusion_Question below two Wrong_Combinations; Pair_Highlight from two; Full_Highlight from four; a pointer to the Reconstruct_Action once all three Conclusions are solved. Wrong_Combinations count from the start of the Run. | R12.1, R12.2, R12.4–R12.9 |
| OQ-8 | Option (a): Skill_Results come from the §10.2 Scored_Facts; `skillTag` is an unshown label; Case_Data is unchanged. | R14.10 |
| OQ-9 | TRAP_01 and SCARE_04 trigger once per Run. Reopening thread 2 while TRAP_01 is active shows the flood again without SCARE_04. After Close_Verify the flood and the Transfer_Button are gone for the Run. | R7.1, R7.6, R7.9, R7.10 |
| OQ-10 | Marking at least one of the three Officer_Findings after Close_Verify collects CLUE_07; the rest can be marked later in ACT1; all three give "Analyze" Good. | R7.7, R7.11, R14.3 |
| OQ-11 | Beats advance only on the player's press. | R10.3, R10.8 |
| OQ-12 | The Engine exposes an objective and open-question Text_Key per Stage; the wording is author content. | R4.3, R4.8, R9.8 |
| OQ-13 | A wrong PIN shows a wrong-passcode result; attempts are unlimited with no lockout. The phonePin is accepted at any time in ACT1, so R6.3 is withdrawn. | R6.3, R6.4, R6.5, R6.7 |
| OQ-14 | Case_Data holds the two verified links of §10.3 (checked 02/12/2026); both Languages use them, and EN labels them as articles in Vietnamese. | R1.8, R1.9, R17.5, R17.7, R17.8 |
| OQ-15 | Option (a): the Phone locked Stage applies once the player has opened OBJ_05 at least once in the Run while the phone is locked, and lasts while the phone stays locked; before that first opening the Arrival Stage shows. | R4.8 |
| OQ-16 | Case_Data is structural only: caseId, phonePin, clue id/sourceObject/skillTag, Conclusion id/requiredClues, choice id/outcome/scoreDelta, the shared news URLs and an optional non-player-facing devTitle. The §11 `title`, `summary` and `conclusion` strings are a data sample for agents only and are not a source of Locale_Text; player-facing clue and Conclusion wording comes from §6 and §7 (OQ-28). A note under §11 in both scripts says so. | R1.1, R1.9, R1.15, R1.17, R1.18, R2.8 |
| OQ-17 | Locale_Text uses the script's wording wherever the VI or EN script gives it. Elsewhere (some HUD lines, hints, captions, "what you did" lines, ordinary UI messages) agents author complete VI and EN drafts that add no plot facts. Required entries must not be empty, whitespace-only, `TODO` or Lorem Ipsum. Final narrative polish is a later human review, not a blocker. | R1.11, R19.5, R19.6 |
| OQ-18 | A fixed Case_Catalog of three cases, each with a title Text_Key; SELECT_CASE and Case_Status use the catalog. The Coming_Soon_Notice can be dismissed, hides when Case #01 is selected and exists only in CASE_SELECT. | R2.6, R3.5, R3.14–R3.18 |
| OQ-19 | Close_Verify ends TRAP_01 in every active state, including while the Mistaken_Transfer warning is shown; hiding the button during the warning is presentation. | R7.6, R7.12 |
| OQ-20 | The Hint_Tier is computed at each H request; the Current_Hint is cleared when its target stops being valid, on the Rewind and on Restart, and no replacement appears until the next H request. | R12.1–R12.14, P15, P21, P31 |
| OQ-21 | The Engine is pure TypeScript and holds no Locale_Text. Validation runs outside the Engine; createEngine receives the Validation_Result and returns a typed error on rejection. Test and fixture files may import case data and test libraries; production source keeps the import boundary. | R1.6, R1.16, R2.7, R2.8 |
| OQ-22 | One framework-independent Engine_Store (getState, dispatch, subscribe, subscribeEvents), created by the Composition_Root and shared by World and UI. State is committed before any notification; events reach current subscribers once each in emission order, with no replay; a dispatch that changes nothing notifies nobody; World and UI discard pending effects of an earlier Run. | Requirement 18 |
| OQ-23 | A wrong PIN exposes the Wrong_Passcode_Message, independent of the Find_Passcode_Message; it clears when OBJ_05 is opened, on unlock and on Restart. | R6.5, R6.8–R6.11 |
| OQ-24 | A valid choice records the Final_Choice once, ends Beat 4 and exposes the Consequence, still in ACT3; Beat 4 and the Consequence are never exposed together; later choice and advance-beat Actions change nothing. | R10.4, R10.5, R11.1, R11.9, R11.12 |
| OQ-25 | Each clue and each mark counts once per Run; distinct Officer_Findings and the second tab 2 anomaly still count after their clue is collected. OBJ_01 records CLUE_01 and PIN_Known on its first opening only; SCARE_01 plays on the first close after that opening; a close before any opening is a no-op. | R5.7, R5.8, R6.1, R13.1, R13.6, P1, P16 |
| OQ-26 | The debrief shows one four-step Debrief_Timeline, each step naming its event and its tactic, in place of separate timeline and tactics lists. §2 and §10.1 Step 2 of both scripts were adjusted ("a 48-member chat group in which 46 accounts are fake"). | R14.1, R14.13 |
| OQ-27 | A complete Text_Key contract with language-neutral keys, clock and date labels as keys, exactly 11 "what you did" lines and area Hints for OBJ_01–OBJ_05 only. Selectors return explicit Unavailable_Results outside their Phases. | R1.3, R12.1, Requirement 19, Requirement 20 |
| OQ-28 | Option: §6/§7 wording. Each clue's title Text_Key holds the bracketed clue name of its §6 "Clue obtained" line, without the brackets, and its summary Text_Key holds the text after the dash on that line. Each Conclusion has two Text_Keys, a heading (the bold heading of its §7 "Conclusion unlocked" cell, without the closing colon) and a text (the sentence after the heading), so the Deduction_Board and the Conclusion_Chain can lay them out separately. EN comes from the EN script and VI from the VI script. The §11 `title`, `summary` and `conclusion` strings are a data sample for agents only, so the Case_Catalog titles are worded from §2 instead (HUD form: OQ-29). The note under §11 in both scripts says so. | R1.1, R1.15, R1.17, R1.18, R8.1, R19.1 (Requirement 19 table: Case_Catalog, Clue_Cards and Conclusions rows); glossary: Case_Data, Clue_Card, Conclusion, Conclusion_Chain |
| OQ-29 | One title Text_Key per Case_Catalog entry, worded from its §2 case name, for Case #01 `Case #01 — The Torn Passbook` (VI `Hồ sơ #01 — Đêm Xé Sổ`). The same Text_Key is used in CASE_SELECT and for the HUD case title (R4.1); no separate HUD case-name Text_Key exists. The all-caps look of the §3 HUD case name is rendering, and UI may uppercase the text. The "—" of §2 in place of the ":" of §3 is accepted, so the HUD shows the §2 wording. | R1.18, R4.1, R19.1 (Requirement 19 table: Case_Catalog row); glossary: Case_Catalog |
| OQ-30 | SUBMIT_COMBINATION is validated on the raw list: if any entry as dispatched, before duplicates are removed, is not a clue ID of Case_Data, the Action is a no-op (no Wrong_Combination, no Engine_Event). Order and repetition of valid clue IDs still give the same result. | R2.6, R8.2, R8.11, P10, P13 |
| OQ-31 | Property start states are stated explicitly: P7, P18 and P19 start in their Phase with no Restart_Confirmation exposed; P8 and P34 count only submissions and openings evaluated outside the Restart_Confirmation. One example checks that the same Actions are no-ops while the Restart_Confirmation is exposed and take effect after cancelling. | R6.4, R6.5, R6.7, R6.8, R7.4–R7.7, R9.7–R9.9, R15.11, P7, P8, P18, P19, P34 |
| OQ-32 | Listener eligibility is a snapshot taken when the notifications of a dispatch begin: a listener subscribed mid-round is not notified for that dispatch but is for every later one, including queued ones; an unsubscribe takes effect immediately. Model equivalence holds inside a listener (first k processed Actions, also right after its own dispatch call returns) and after the outermost dispatch drains the queue (all processed Actions). | R18.3, R18.5, R18.6, R18.13, R18.14, P32 |
| OQ-33 | Selectors expose every Required_Key_Set Text_Key, so World and UI never build keys: solved Conclusions with heading and text keys from the moment they are solved, each Hint with its Text_Key, the Mistaken_Transfer warning, the Coming_Soon_Notice and the skill name and Skill_Level labels as keys. The passcode area Hint is cleared when CLUE_01 is collected. The Phone_Actions are exposed only while Beat 4 is exposed. | R8.12, R12.15, R19.8, R20.4, P15, P24, P31, P35, P36, P37 |
| OQ-34 | Beats 1–3 each end with one explanation line (Beat 1 after Confirm), Beat 4 has none before the choice, and the Consequence text states the result and explanation of the chosen action only (§9). Explanations add no Action, no Run_State field and no Scored_Fact; §10 is unchanged. | R10.7, R10.10, R10.11, R10.12, R11.14, P38 |
| OQ-35 | 2026-12-03: the owner approved Requirement 21, the Evidence_Marks_Selector `getEvidenceMarks`, as appendix task case-engine/22 after the case-engine/21 checkpoint. It closes investigation-room dependency CE-M8, which was meant for case-engine/18 but was never specified or shipped. It blocks investigation-room milestone M2 (IR-M2) only; IR-M1 does not need it. P35 covers its Unavailable_Result, and examples cover the fixed order, the reopen and the Restart cases. | Requirement 21, P35 |

## Open questions

No open question remains.
