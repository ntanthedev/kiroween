# Requirements Document

## Introduction

`case-engine` covers `src/engine` (run state, rules, selectors, events) and `src/cases` (Case #01 data and its schema) for "Case #01: The Torn Passbook". Sources: the approved script [`docs/story/case-01-dem-xe-so.md`](../../../docs/story/case-01-dem-xe-so.md) sections 2–4 and 6–11, and the steering files. Section numbers below ("§6") refer to that script.

Each requirement describes what the player observes or what a Selector exposes to World and UI. World and UI render it; they do not hold rules.

**IDs.** A criterion's ID is `R<requirement>.<item>`, for example R7.5. IDs are stable: new criteria are appended, and a removed criterion is marked "withdrawn" instead of renumbering the rest. Correctness properties use `P<n>`, open questions `OQ-<n>`, proposals `PDC-<n>`.

**Time.** With the Act 1 and Act 3 countdowns removed, no rule in the approved script depends on elapsed time. The timings left in §8 (0.3 s glitch, knock after 3 s), the rewind animation and beat pacing are presentation owned by World and UI. The Engine therefore takes no time input. When the UI finishes presenting Beat 4, it reports that as an Action (R11.7), not as a time. If a later rule needs time, it arrives through an Action (tech.md).

**Content.** The Engine exposes Text_Keys. Final wording of HUD objectives, hints, captions and debrief lines is author content in Locale_Text. The EN text shows approximate USD next to VND amounts (§4); the rate and its date are recorded with the EN text, and no engine rule depends on them.

**Out of scope.** 3D room, camera, movement, object targeting, Pointer Lock and input handling, including keeping the Transfer_Button out of default keyboard focus (§6) (`investigation-room`); rendering of HUD, laptop, phone, Deduction Board, flashback, debrief, Pause_Menu, Restart_Confirmation dialog and the PNG Rule Card; audio and visual effects of scares, and how Reduce_Effects tones them down; pause presentation (pausing changes no engine rule because no rule depends on time).

## Glossary

- **Engine**: The plain TypeScript module in `src/engine`. Single source of Run_State and holder of the Preferences.
- **Case_Schema**: The Zod schema in `src/cases` plus the cross-reference checks run over Case_Data and Locale_Text.
- **Case_Data**: Machine-readable Case #01 content: the §11 fields plus whatever the design adds.
- **Locale_Text**: Player-facing text in `src/locales`, one entry per key for VI and for EN.
- **Text_Key**: A key into Locale_Text. The Engine exposes Text_Keys; UI renders them in the current Language.
- **World**: `src/world`, the 3D room. Owns which object the player is looking at.
- **UI**: `src/ui`, the 2D screens and HUD.
- **Session**: The life of the loaded page, from game load until the page is reloaded or closed.
- **Run**: One play-through. The first Run starts at game load in START_MENU; each Restart ends the current Run and starts a new one at its Restart_Target.
- **Run_Identity**: The identity of a Run, unique within the Session and carried by every Engine_Event the Run emits.
- **Fresh_Run**: The Run_State of a Run before any Action in it: the start Phase (START_MENU at game load, the Restart_Target after a Restart) with every run fact at its initial value.
- **Run_State**: Everything the Engine holds for the current Run. The Preferences are not part of Run_State.
- **Preferences**: Language, Reduce_Effects and Case_01_Finished. The Engine holds them outside Run_State for the Session (Requirement 16).
- **Language**: A Preference: VI or EN, set in START_MENU or in the Pause_Menu.
- **Reduce_Effects**: A Preference, set in START_MENU or in the Pause_Menu, under which World and UI tone down flicker, VHS noise, glitches and screen shake (§8).
- **Case_01_Finished**: A Preference set when a Run reaches ACT4. It lasts for the Session only.
- **Case_Status**: UNLOCKED, LOCKED or COMING_SOON, exposed for each case in CASE_SELECT (§2).
- **Phase**: One of the 7 states of §2: START_MENU, CASE_SELECT, CASE_BRIEFING, ACT1_INVESTIGATION_3D (ACT1), ACT2_DEDUCTION_BOARD (ACT2), ACT3_FLASHBACK_POV (ACT3), ACT4_DEBRIEF (ACT4).
- **Action**: A message World or UI dispatches to the Engine, describing what the player did.
- **Selector**: A read-only function over Run_State and the Preferences that World or UI calls to know what to show.
- **Engine_Event**: A notification the Engine emits for World and UI to play an effect, such as SCARE_01–SCARE_05.
- **Pause_Menu**: The menu opened with the II button in ACT1, ACT2 or ACT3, offering Language, Reduce_Effects and "Play this case again" (§3).
- **Stage**: One of the HUD objective stages of §3, listed in Requirement 4.
- **Clue_Card**: One of CLUE_01–CLUE_07 (§6, §11).
- **Collecting_Interaction**: The player action that collects a clue, listed in Requirement 5.
- **Notebook**: The Tab screen listing collected Clue_Cards (§3).
- **PIN_Known**: Run fact recorded when the player has read the passcode note on OBJ_01. PIN_Known controls the lock-screen message (R6.2) and the Hint priority (R12.5); the unlock does not depend on PIN_Known.
- **Leaflet**: The ward police warning leaflet in OBJ_02 (§6). Optional; reading the Leaflet collects no clue.
- **Leaflet_Read**: Run fact recorded when the player reads the Leaflet.
- **TRAP_01**: The message flood on phone thread 2 (§6, OBJ_05). TRAP_01 is active from the first opening of thread 2 in the Run until Close_Verify.
- **Transfer_Button**: The simulated `[TRANSFER 20,000,000 VND NOW]` button shown while TRAP_01 is active.
- **Mistaken_Transfer**: A press on the Transfer_Button. The effect on Scored_Facts applies once per Run (R7.3, R7.8).
- **Composure_Penalty**: Withdrawn: no total score exists; a Mistaken_Transfer sets the "Evaluate" Skill_Level instead (R14.4).
- **Close_Verify**: The `[Close / Verify]` button in TRAP_01.
- **Officer_Finding**: One of the three findings in the "Lt. Col. Hung" messages of thread 2 that the player marks with the Image Magnifier: the misplaced rank insignia, the distorted name plate, the personal receiving account (§6).
- **Officer_Evidence**: The "Lt. Col. Hung" messages and ID photo in thread 2. Marking the Officer_Evidence means marking at least one Officer_Finding after Close_Verify.
- **Deduction_Board**: The 2D board opened with Q or OBJ_06 and closed with ESC or X (§6, §7).
- **Combination**: A set of Clue_Cards the player submits on the Deduction_Board.
- **Conclusion**: One of DED_01–DED_03 with its requiredClues (§7, §11).
- **Conclusion_Chain**: The three solved Conclusions in the fixed order DED_01 (bait), DED_02 (locking the 300 million), DED_03 (double trap) (§7).
- **Wrong_Combination**: A submitted Combination that matches no Conclusion.
- **Hint**: Assistant output for H: an area Hint, a Conclusion_Question, a Highlight, or a pointer to the Reconstruct_Action (§7).
- **Conclusion_Question**: A Hint asking the question behind one unsolved Conclusion, one Text_Key per Conclusion (§7).
- **Highlight**: A yellow marking of Clue_Cards on the Deduction_Board (§7). A Pair_Highlight marks two cards of one unsolved Conclusion; a Full_Highlight marks all the requiredClues of one unsolved Conclusion.
- **Reconstruct_Action**: The "Reconstruct the case" button, shown with its lead-line Text_Key (§7).
- **Rewind**: The one-time switch from ACT2 to ACT3 started by the Reconstruct_Action, including SCARE_05.
- **Beat**: One of the four flashback steps of §9: Beat 1 (Oct 10), Beat 2 (Oct 12), Beat 3 (Oct 15), Beat 4 (23:15).
- **Beat4_Presented**: Run fact recorded when the UI reports, while Beat 4 is the exposed Beat, that the Beat 4 "Lt. Col. Hung" messages and Minh's incoming call are fully shown (R11.7, R11.11).
- **Phone_Action**: One of the three actions on Ms. Lan's phone in Beat 4, each with a caption Text_Key (§9): "Transfer 20,000,000 VND" in the "Lt. Col. Hung" chat, "Decline" on Minh's incoming call, "Answer" on Minh's incoming call. A Phone_Action is the choice Action for the choice it maps to (R11.6).
- **Final_Choice**: The one recorded choice among CHOICE_A, CHOICE_B, CHOICE_C (§9, §11).
- **Consequence**: The outcome shown for the Final_Choice: bad, neutral or best (§9).
- **Alternative_Consequences**: The Consequences of the two choices not taken, shown read-only on the debrief under "If Ms. Lan had chosen differently" (§10.2).
- **Skill_Level**: Good, Pass or Needs_Attention (§10.2).
- **Skill_Result**: The debrief result for one of the 5 Media Literacy skills: a Skill_Level and a "what you did" line Text_Key (§10.2).
- **Scored_Facts**: The run facts that Skill_Results depend on (§10.2): Check Domain used, Leaflet_Read, tab 2 anomalies marked, X-Ray used on thread 1, Officer_Findings marked, Mistaken_Transfer recorded, and the Final_Choice.
- **Score**: Withdrawn: no total score is shown (§10.2); Skill_Results replace the Score.
- **Restart**: The Action that ends the current Run and begins a new one at a Restart_Target.
- **Restart_Target**: The Phase a Restart starts the new Run in: CASE_BRIEFING or CASE_SELECT (R15.4–R15.6).
- **Restart_Confirmation**: The confirmation step the Engine exposes before a Restart requested from the Pause_Menu.

## Requirements

### Requirement 1: Case #01 data and validation

**User Story:** As a case author, I want Case #01 data checked against a schema, so that a wrong ID or clue combination fails before anyone plays.

#### Acceptance Criteria

1. THE Case_Data SHALL define Case #01 with the caseId, phonePin, clue IDs with sourceObject and skillTag, Conclusion IDs with requiredClues, and choice IDs with outcome and scoreDelta exactly as given in §11.
2. WHEN the Case #01 Case_Data is checked, THE Case_Schema SHALL accept the data.
3. IF Case_Data contains a duplicate ID, a requiredClues entry naming no defined clue, a sourceObject outside OBJ_01–OBJ_06, or two Conclusions with the same requiredClues set, THEN THE Case_Schema SHALL reject the data with an error naming the offending field.
4. IF Case_Data contains a phonePin that is not exactly four digits, a skillTag outside the set fixed in the design, or a choice outcome other than bad, neutral or best, THEN THE Case_Schema SHALL reject the data with an error naming the offending field.
5. IF a text key referenced by Case_Data has no VI entry or no EN entry in Locale_Text, THEN THE Case_Schema SHALL reject the data with an error naming the key and the missing Language.
6. IF the Case_Schema rejects Case_Data, THEN THE Engine SHALL refuse to create a Run from that data and SHALL return the validation error.
7. FOR ALL Case_Data accepted by the Case_Schema, serializing to JSON and checking the result again SHALL produce a value equal to the original (round trip).
8. IF a debrief news link (§10.3) is not an absolute `https` URL, THEN THE Case_Schema SHALL reject the data with an error naming the link.
9. THE Case_Data SHALL hold the two debrief news links of §10.3 as one set used for both Languages.
10. IF Case_Data does not define exactly one choice per outcome (bad, neutral, best) with scoreDelta strictly increasing from bad to neutral to best, THEN THE Case_Schema SHALL reject the data with an error naming the offending field.

### Requirement 2: Run state, actions and determinism

**User Story:** As a World or UI developer, I want one engine that owns run state and answers through selectors, so that each rule exists in one place and every test is repeatable.

#### Acceptance Criteria

1. THE Engine SHALL hold the Phase, collected clues, solved Conclusions, Hint requests, Scored_Facts and Final_Choice of the current Run in Run_State.
2. THE Engine SHALL change Run_State only in response to an Action.
3. THE Engine SHALL expose Run_State to World and UI through Selectors and Engine_Events.
4. WHEN the same Action sequence is applied to two Fresh_Runs with equal Preferences, THE Engine SHALL produce equal Run_State and equal Engine_Event sequences.
5. THE Engine SHALL compute every rule from Case_Data and the Action sequence, without reading the system clock or a random source.
6. IF an Action is not valid in the current Phase or names an ID absent from Case_Data, THEN THE Engine SHALL leave Run_State unchanged and emit no Engine_Event.
7. THE Engine source SHALL import only modules that contain no React, Three.js or DOM code.

### Requirement 3: Game flow

**User Story:** As a player, I want to move from the menu through the investigation, the flashback and the debrief in the order of the script, so that I investigate the aftermath first and then play the insider.

#### Acceptance Criteria

1. WHEN the game loads, THE Engine SHALL create a Fresh_Run in START_MENU.
2. WHEN the player presses Start in START_MENU, THE Engine SHALL move to CASE_SELECT with the Language and Reduce_Effects Preferences as set in START_MENU.
3. WHILE the Phase is CASE_SELECT and Case_01_Finished is not set, THE Engine SHALL expose Case #01 as UNLOCKED and Cases #02 and #03 as LOCKED.
4. WHEN the player selects Case #01 in CASE_SELECT, THE Engine SHALL move to CASE_BRIEFING.
5. IF the player selects a LOCKED case, THEN THE Engine SHALL stay in CASE_SELECT.
6. WHEN the player presses "Accept the case & Go to the scene" in CASE_BRIEFING, THE Engine SHALL move to ACT1.
7. WHEN the player opens the Deduction_Board with Q or OBJ_06 in ACT1, THE Engine SHALL move to ACT2, whatever clues are collected.
8. WHEN the Rewind starts (R9.4), THE Engine SHALL move to ACT3.
9. WHEN the player proceeds from the Consequence (R11.5), THE Engine SHALL move to ACT4.
10. THE Engine SHALL change Phase only through the transitions in R3.1–R3.9, R3.13 and R15.1.
11. WHILE the Phase is CASE_SELECT and Case_01_Finished is set, THE Engine SHALL expose Case #01 as UNLOCKED, Case #02 as COMING_SOON and Case #03 as LOCKED.
12. WHEN the player selects a COMING_SOON case, THE Engine SHALL expose the coming-soon notice and stay in CASE_SELECT.
13. WHEN the player closes the Deduction_Board in ACT2, THE Engine SHALL move to ACT1.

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

Clock label (R4.4–R4.6). `23:40` is the default clock label, the time of the investigation. While Beat 4 or the Consequence is exposed, `23:15` takes precedence over `23:40`. The Engine exposes Beats and the Consequence only in ACT3 (R9.4, R11.1, R11.5), so the clock label in ACT1 and ACT2 is always `23:40`, and exactly one of R4.4–R4.6 applies in any state of ACT1, ACT2 or ACT3.

#### Acceptance Criteria

1. WHILE the Phase is ACT1 or ACT2, THE Engine SHALL expose the case title, the location "Ms. Lan's living room", the clue counter `Clues found: X/7`, the current objective and the open question (§3; Stages: R4.8).
2. THE Engine SHALL set X to the number of distinct collected clues and the total to the number of clues in Case_Data.
3. WHILE the current Stage is Loan note, THE Engine SHALL expose the open question given for OBJ_02 in §6.
4. WHILE the Phase is ACT1 or ACT2, THE Engine SHALL expose the default clock label `23:40`.
5. WHILE the Phase is ACT3 and Beat 1, 2 or 3 is exposed, THE Engine SHALL expose that Beat's date as the clock label.
6. WHILE the Phase is ACT3 and Beat 4 or the Consequence is exposed, THE Engine SHALL expose the clock label `23:15` in place of the default `23:40`.
7. THE Engine SHALL expose the collected Clue_Cards for the Notebook.
8. WHILE the Phase is ACT1, ACT2 or ACT3, THE Engine SHALL expose the objective and open-question Text_Keys of the current Stage from the Stage table.

### Requirement 5: Clue collection

**User Story:** As a player, I want each clue I find to be counted once, so that the counter and the Notebook reflect what I actually found.

Collecting_Interactions (§6):

| Clue | Collecting_Interaction |
|---|---|
| CLUE_01 | Opening the OBJ_01 close-up (passbook and notebook) |
| CLUE_02 | Picking up the loan note in OBJ_02 |
| CLUE_03 | Examining OBJ_03 |
| CLUE_04 | Using Check Domain on the tab 1 address in OBJ_04 |
| CLUE_05 | Marking both tab 2 anomalies in OBJ_04 with the Image Magnifier: the six-finger hand and the distorted certificate text |
| CLUE_06 | Using X-Ray on the members of thread 1 in OBJ_05 |
| CLUE_07 | Marking at least one Officer_Finding in thread 2 of OBJ_05 after Close_Verify (R7.7) |

#### Acceptance Criteria

1. WHEN the player completes the Collecting_Interaction of an uncollected clue in ACT1, THE Engine SHALL add that clue to the collected set and emit a clue-collected Engine_Event.
2. WHEN the player repeats the Collecting_Interaction of a collected clue, THE Engine SHALL leave the collected set unchanged and emit no clue-collected Engine_Event.
3. WHEN the player marks one tab 2 anomaly while the other is unmarked, THE Engine SHALL record the marked anomaly and keep CLUE_05 uncollected.
4. WHILE the Phase is other than ACT1, THE Engine SHALL leave the collected set unchanged on any Collecting_Interaction.
5. THE Engine SHALL accept Collecting_Interactions in any order, limited only by the phone lock of Requirement 6.
6. WHEN the player reads the Leaflet in OBJ_02 in ACT1, THE Engine SHALL record Leaflet_Read and leave the collected set unchanged.

### Requirement 6: Phone PIN gate

**User Story:** As a player, I want the phone to open with the passcode hidden in the room and to be told where to look while I lack it, so that searching the desk matters.

#### Acceptance Criteria

1. WHEN the OBJ_01 close-up is opened, THE Engine SHALL record PIN_Known for the Run.
2. WHILE the phone is locked and PIN_Known is not recorded, THE Engine SHALL expose the OBJ_05 lock-screen message "Find the 4-digit passcode somewhere in the room" (§6).
3. Withdrawn: the phone accepts the phonePin at any time in ACT1 (§6), see R6.4.
4. WHEN the player submits the phonePin on the OBJ_05 lock screen in ACT1, THE Engine SHALL unlock the phone for the rest of the Run and expose threads 1 and 2, whether or not PIN_Known is recorded.
5. IF a PIN other than the phonePin is submitted on the OBJ_05 lock screen, THEN THE Engine SHALL keep the phone locked and expose a wrong-passcode result.
6. WHILE the phone is locked, THE Engine SHALL leave Run_State unchanged on exactly these thread Actions: opening a thread, X-Ray, Transfer_Button, Close_Verify and marking an Officer_Finding; every other Action takes effect under its own requirements, unaffected by this criterion.
7. THE Engine SHALL accept every PIN submission on the locked phone in ACT1, with no attempt limit and no lockout.

### Requirement 7: Phone trap TRAP_01

**User Story:** As a player reading the fake officer's messages, I want to feel the pressure without a timer deciding for me and still collect the evidence after a mistake, so that I learn how the urgency trap works.

#### Acceptance Criteria

1. WHEN the player opens thread 2 of OBJ_05 for the first time in the Run, THE Engine SHALL make TRAP_01 active, expose the message flood and the Transfer_Button, and emit SCARE_04.
2. THE Engine SHALL end TRAP_01 only in response to a Close_Verify Action, with no countdown and no time limit.
3. WHEN the player presses the Transfer_Button while no Mistaken_Transfer is recorded in the Run, THE Engine SHALL record a Mistaken_Transfer, stop the message flood and expose the assistant warning of §6, which names the tactic (a deadline plus a fee) and what to check (who receives the money).
4. WHEN a Mistaken_Transfer is recorded, THE Engine SHALL leave the collected clues, solved Conclusions and Phase unchanged.
5. WHEN the player closes the Mistaken_Transfer warning, THE Engine SHALL expose thread 2 again with its messages readable, the message flood stopped and Close_Verify available.
6. WHEN the player presses Close_Verify while TRAP_01 is active, THE Engine SHALL end TRAP_01, dismiss the message flood, remove the Transfer_Button for the rest of the Run and enable marking Officer_Findings.
7. WHEN the player marks an unmarked Officer_Finding after Close_Verify, THE Engine SHALL record that Officer_Finding and collect CLUE_07 if CLUE_07 is uncollected, whether or not a Mistaken_Transfer was recorded earlier in the Run.
8. WHEN the player presses the Transfer_Button while a Mistaken_Transfer is already recorded in the Run, THE Engine SHALL stop the message flood, expose the assistant warning again and leave every Scored_Fact unchanged.
9. WHEN the player reopens thread 2 while TRAP_01 is active, THE Engine SHALL expose the message flood and the Transfer_Button again and emit no SCARE_04.
10. WHEN the player opens thread 2 after TRAP_01 has ended, THE Engine SHALL expose thread 2 with its messages readable and Officer_Finding marking enabled.
11. IF an Officer_Finding is marked before Close_Verify has been pressed in the Run, THEN THE Engine SHALL leave Run_State unchanged.

### Requirement 8: Deduction board

**User Story:** As a player, I want only the right card groups to form a conclusion, in whatever order I solve them, so that the conclusions reflect my own reasoning.

#### Acceptance Criteria

1. WHEN the player submits a Combination whose clue set equals the requiredClues of an unsolved Conclusion, THE Engine SHALL mark that Conclusion solved and expose its conclusion text (§7).
2. THE Engine SHALL evaluate a Combination as a set of clue IDs, so that card order and repeated cards give the same result.
3. IF a submitted Combination equals no Conclusion's requiredClues, including a strict subset or superset of a required set, THEN THE Engine SHALL count one Wrong_Combination and solve no Conclusion.
4. IF a submitted Combination equals the requiredClues of a solved Conclusion, THEN THE Engine SHALL leave Run_State unchanged.
5. IF a submitted Combination contains an uncollected clue or fewer than two cards, THEN THE Engine SHALL leave Run_State unchanged.
6. THE Engine SHALL accept DED_01, DED_02 and DED_03 in any order.
7. WHEN DED_03 is solved while another Conclusion is unsolved, THE Engine SHALL keep the Phase at ACT2 with the Reconstruct_Action unavailable.
8. THE Engine SHALL expose the solved Conclusions and the number solved out of three.
9. WHEN the player closes the Deduction_Board, THE Engine SHALL keep the collected clues, solved Conclusions and Wrong_Combination count unchanged.
10. WHEN the player submits a Combination of collected clues before all seven clues are collected, THE Engine SHALL evaluate the Combination under R8.1–R8.5 in the same way as with all seven clues collected.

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

#### Acceptance Criteria

1. THE Engine SHALL order the Beats as in §9: Beat 1 (Oct 10, the bait), Beat 2 (Oct 12, trusting the group), Beat 3 (Oct 15, the crash), Beat 4 (23:15, the decision).
2. WHEN the player presses Confirm on the 2,000,000 VND test deposit in Beat 1, THE Engine SHALL expose the `+2,400,000 VND RECEIVED` result.
3. WHEN the player's advance-beat Action arrives in Beat 2, in Beat 3, or in Beat 1 after Confirm, THE Engine SHALL expose the next Beat.
4. IF an advance-beat Action arrives in Beat 1 before Confirm or in Beat 4, THEN THE Engine SHALL leave Run_State unchanged.
5. WHILE Beat 4 is exposed and no Final_Choice is recorded, THE Engine SHALL expose the "Lt. Col. Hung" message, Minh's incoming call and the three Phone_Actions with their caption Text_Keys (§9).
6. THE Engine SHALL end Beat 4 only in response to a choice Action accepted under R11.1, with no countdown and no default choice.
7. THE Engine SHALL leave the Scored_Facts unchanged by Actions in Beats 1–3.
8. THE Engine SHALL move from one Beat to the next only in response to the player's advance-beat Action, with no automatic advance.

### Requirement 11: Final choice

**User Story:** As a player, I want my one decision at 23:15 to be recorded exactly as I made it, so that the ending is the consequence of my choice.

#### Acceptance Criteria

1. WHEN the player performs a choice Action in Beat 4 while Beat4_Presented is recorded and no Final_Choice is recorded, THE Engine SHALL record the Final_Choice that the choice Action maps to (R11.6) and expose the Consequence for its outcome (§9).
2. IF a choice Action arrives after a Final_Choice is recorded, THEN THE Engine SHALL keep the recorded Final_Choice and leave Run_State unchanged, whether the repeated choice is the same or different.
3. IF a choice Action arrives outside Beat 4, THEN THE Engine SHALL leave Run_State unchanged.
4. THE Engine SHALL record a Final_Choice only from a choice Action in Beat 4 after Beat4_Presented is recorded.
5. WHEN the player proceeds from the Consequence, THE Engine SHALL move to ACT4.
6. THE Engine SHALL map the Phone_Actions as in §9: "Transfer 20,000,000 VND" in the "Lt. Col. Hung" chat to CHOICE_A, "Decline" on Minh's call to CHOICE_B, and "Answer" on Minh's call to CHOICE_C.
7. WHILE Beat 4 is the exposed Beat, WHEN the UI reports that the "Lt. Col. Hung" messages and Minh's incoming call are fully shown, THE Engine SHALL record Beat4_Presented.
8. IF a choice Action arrives in Beat 4 before Beat4_Presented is recorded, THEN THE Engine SHALL leave Run_State unchanged.
9. WHILE Beat 4 is exposed, THE Engine SHALL expose the Phone_Actions as enabled exactly when Beat4_Presented is recorded and no Final_Choice is recorded.
10. WHEN a Consequence is exposed, THE Engine SHALL expose the money result of its outcome as stated in §9: for bad, an extra 20,000,000 VND lost (320,000,000 VND in total plus the loan debt); for neutral and best, the 20,000,000 VND kept; for every outcome, the 300,000,000 VND lost before 23:15; for best, a statement that the ending does not promise the 300,000,000 VND will come back.
11. IF the UI reports the Beat 4 presentation while Beat 4 is not the exposed Beat, including during Beats 1–3 and in any Phase other than ACT3, THEN THE Engine SHALL leave Run_State unchanged.

### Requirement 12: Assistant hints

**User Story:** As a stuck player, I want the assistant to point me to the next useful step, so that I can continue without being given the answer.

In R12.2, R12.4 and R12.6, "at least seven distinct clues collected" compares the clue counter X (R4.2) with the seven clues in Case_Data. X cannot exceed seven (R5.2, P1), so the condition holds exactly when every clue is collected.

#### Acceptance Criteria

1. WHEN the player presses H in ACT1 or ACT2 while fewer than seven clues are collected, THE Engine SHALL expose an area Hint naming an object that holds at least one uncollected clue (§7; priority: R12.5).
2. WHEN the player presses H in ACT1 or ACT2 while at least seven distinct clues are collected, at least one Conclusion is unsolved, and two or three Wrong_Combinations are counted, THE Engine SHALL expose a Pair_Highlight of two cards that both belong to the requiredClues of one unsolved Conclusion.
3. THE Engine SHALL count each H request in the Run.
4. WHEN the player presses H in ACT1 or ACT2 while at least seven distinct clues are collected, at least one Conclusion is unsolved, and fewer than two Wrong_Combinations are counted, THE Engine SHALL expose the Conclusion_Question of one unsolved Conclusion.
5. WHEN the player presses H in ACT1 or ACT2 while the phone is locked and PIN_Known is not recorded, THE Engine SHALL expose the area Hint naming OBJ_01.
6. WHEN the player presses H in ACT1 or ACT2 while at least seven distinct clues are collected, at least one Conclusion is unsolved, and four or more Wrong_Combinations are counted, THE Engine SHALL expose a Full_Highlight of the requiredClues of one unsolved Conclusion.
7. WHEN the player presses H in ACT1 or ACT2 while all three Conclusions are solved and no Rewind has happened, THE Engine SHALL expose a Hint pointing to the Reconstruct_Action on the Deduction_Board.
8. THE Engine SHALL count Wrong_Combinations from the start of the Run, including those submitted before all seven clues are collected.
9. WHEN the player requests a Hint, THE Engine SHALL leave every Scored_Fact unchanged.

### Requirement 13: Scare events

**User Story:** As a World or UI developer, I want the engine to emit scare events at the script's trigger points, so that effects follow the player's actions instead of chance.

#### Acceptance Criteria

1. WHEN the player closes the OBJ_01 close-up for the first time in the Run, THE Engine SHALL emit SCARE_01.
2. WHEN CLUE_02 is collected, THE Engine SHALL emit SCARE_02.
3. WHEN the six-finger anomaly is marked for the first time in the Run, THE Engine SHALL emit SCARE_03.
4. THE Engine SHALL emit SCARE_04 under R7.1 and SCARE_05 under R9.4.
5. THE Engine SHALL expose each Engine_Event once, in emission order, with an identity unique within the Run, so that World and UI can play each event once.

### Requirement 14: Debrief and skill levels

**User Story:** As a player, I want the debrief to score what I actually did in this run, so that the feedback is about my own choices.

Skill_Levels follow the §10.2 table. Its "—" cells cannot occur: "Evaluate" and "Share responsibly" have two levels each, and "Find the source" and "Analyze" cannot be Needs_Attention, because reaching ACT4 requires all three Conclusions and therefore CLUE_04–CLUE_07 and the Scored_Facts behind them (P27).

#### Acceptance Criteria

1. WHEN the Phase becomes ACT4, THE Engine SHALL expose the Final_Choice outcome, a Skill_Result for each of the five skills and the debrief content of §10: timeline, tactics, news links and Rule Card text (further content: Requirement 17).
2. THE Engine SHALL set the "Find the source" Skill_Level to Good when Check Domain was used on the tab 1 address and Leaflet_Read is recorded, and to Pass when Check Domain was used without Leaflet_Read (§10.2).
3. THE Engine SHALL set the "Analyze" Skill_Level to Good when both tab 2 anomalies, the X-Ray on thread 1 and all three Officer_Findings are recorded, and to Pass when both tab 2 anomalies, the X-Ray and one or two Officer_Findings are recorded (§10.2).
4. THE Engine SHALL set the "Evaluate" Skill_Level to Needs_Attention when a Mistaken_Transfer is recorded in the Run, and to Good otherwise (§10.2).
5. THE Engine SHALL set the "Act correctly" Skill_Level by the scoreDelta of the recorded Final_Choice in Case_Data, giving the lowest scoreDelta Needs_Attention, the middle Pass and the highest Good, so that CHOICE_A, CHOICE_B and CHOICE_C give Needs_Attention, Pass and Good (§10.2, §11).
6. THE Engine SHALL set the "Share responsibly" Skill_Level to Good for CHOICE_C and to Needs_Attention for CHOICE_A or CHOICE_B (§10.2).
7. Withdrawn: no total score is shown (§10.2); the scoreDelta ranks the "Act correctly" Skill_Level instead, see R14.5.
8. THE Engine SHALL compute Skill_Results only from Scored_Facts recorded in the current Run.
9. THE Engine SHALL expose with each Skill_Result a "what you did" line Text_Key matching the Scored_Facts behind its Skill_Level (§10.2).
10. THE Engine SHALL compute Skill_Results from the Scored_Facts alone, independent of the clues' skillTag and of Hint requests.
11. WHEN the Phase becomes ACT4 and a Mistaken_Transfer is recorded in the Run, THE Engine SHALL expose the non-blaming debrief line of §10.2 about clicking under pressure.
12. WHEN the Phase becomes ACT4 and the "Share responsibly" Skill_Level is Needs_Attention, THE Engine SHALL expose the invitation to send the Rule Card to family (§10.2).

### Requirement 15: Restart

**User Story:** As a player, I want a restart to give me a clean run that keeps my settings, so that nothing from my previous attempt changes the new one.

#### Acceptance Criteria

1. WHEN the player restarts (R15.4–R15.6), THE Engine SHALL replace Run_State with a Fresh_Run at the Restart_Target with a new Run_Identity.
2. WHEN a Restart completes, THE Engine SHALL reset collected clues, PIN_Known, phone lock, TRAP_01 state, Scored_Facts, solved Conclusions, Wrong_Combinations, Hint requests, emitted scares, Rewind, Beat, Beat4_Presented, Final_Choice and Restart_Confirmation to their Fresh_Run values.
3. WHEN a Restart completes, THE Engine SHALL from then on expose only Engine_Events carrying the new Run's Run_Identity.
4. WHEN the player presses "Play Case #01 again" in ACT4, THE Engine SHALL restart with CASE_BRIEFING as the Restart_Target.
5. WHEN the player presses "Back to the case board" in ACT4, THE Engine SHALL restart with CASE_SELECT as the Restart_Target.
6. WHEN the player confirms the Restart_Confirmation, THE Engine SHALL restart with CASE_BRIEFING as the Restart_Target.
7. WHEN the player presses "Play this case again" in the Pause_Menu in ACT1, ACT2 or ACT3, THE Engine SHALL expose the Restart_Confirmation and keep the rest of Run_State unchanged.
8. WHEN the player cancels the Restart_Confirmation, THE Engine SHALL return Run_State to its value before the "Play this case again" request.
9. IF a Restart Action arrives in START_MENU, CASE_SELECT or CASE_BRIEFING, or a confirm-restart Action arrives while no Restart_Confirmation is exposed, THEN THE Engine SHALL leave Run_State unchanged.
10. THE Engine SHALL tag every Engine_Event with the Run_Identity of the Run that emitted the Engine_Event.
11. WHILE the Restart_Confirmation is exposed, THE Engine SHALL leave Run_State unchanged on every Action other than confirming or cancelling the Restart_Confirmation.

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
5. THE Engine SHALL expose the same two news links (R1.9) in both Languages, with an EN label Text_Key marking each link as an article in Vietnamese (§10.3).
6. THE Engine SHALL expose exactly the three Rule Card rules of §10.4 for the PNG Rule Card.

## Correctness properties (fast-check)

Each property runs on Action sequences generated by fast-check from the full Action alphabet, including Actions invalid for the current Phase, unknown IDs and Preference changes. "Fresh" means the Fresh_Run state; "Fresh at T" means the Fresh_Run at Restart_Target T. Restart(T) stands for the Actions that restart with target T, including the confirmation for a Pause_Menu Restart. "Up to Run_Identity" ignores the Run_Identity and the Run part of Engine_Event identities.

| ID | Property | Requirements |
|---|---|---|
| P1 | For any sequence, the collected set has no duplicates, X equals its size, and X ≤ 7. Repeating a Collecting_Interaction for a collected clue leaves Run_State unchanged. | R4.2, R5.1, R5.2 |
| P2 | For every one of the six solve orders of DED_01–DED_03, interleaved with arbitrary other Actions including closing and reopening the Deduction_Board, the Reconstruct_Action is available exactly when the Phase is ACT2, all three Conclusions are solved and no Rewind has happened, and the exposed Conclusion_Chain is always DED_01, DED_02, DED_03. | R8.6, R8.7, R9.1, R9.2, R9.3, R9.6, R9.9 |
| P3 | For any sequence, at most one Rewind is recorded and SCARE_05 is emitted at most once. | R9.4, R9.5, R13.4 |
| P4 | For any sequence containing choice Actions (repeated, duplicated or differing, before and after Beat4_Presented), the recorded Final_Choice is the choice mapped from the first choice Action received in Beat 4 after Beat4_Presented, and changes no further. | R11.1, R11.2, R11.3, R11.6, R11.8 |
| P5 | For any sequence without a choice Action in Beat 4 after Beat4_Presented, no Final_Choice is recorded and the Phase never reaches ACT4. | R10.6, R11.4, R11.8 |
| P6 | For any sequence s and Restart_Target T offered at the end of s, s + Restart(T) gives Fresh at T up to Run_Identity, with the Preferences equal to those after s. For any s and t, s + Restart(T) + t gives the same Run_State and Skill_Results as t applied to Fresh at T with the same Preferences, up to Run_Identity. | R14.8, R15.1, R15.2, R16.3 |
| P7 | For any ACT1 sequence where the phone is unlocked, TRAP_01 is active, CLUE_07 is uncollected and at least one Mistaken_Transfer is recorded, appending close-warning, Close_Verify and marking one Officer_Finding collects CLUE_07. | R7.4, R7.5, R7.6, R7.7 |
| P8 | For any sequence, the phone is unlocked exactly when a PIN submission equal to the phonePin occurred in ACT1 of the current Run, whether or not PIN_Known was recorded. Every other submission leaves the phone locked, with no limit on attempts. | R6.4, R6.5, R6.7 |
| P9 | For any Combination of collected clues that does not equal a requiredClues set, submission solves no Conclusion. Every solved Conclusion had its exact requiredClues set submitted, whether or not all seven clues were collected at the time. | R8.1, R8.3, R8.4, R8.5, R8.10 |
| P10 | Any permutation or duplication of the cards in a Combination gives the same Run_State. | R8.2 |
| P11 | Applying the same sequence to two Fresh_Runs with equal Preferences gives equal Run_State and equal Engine_Event sequences. | R2.4, R2.5 |
| P12 | Two sequences that record the same Scored_Facts give the same Skill_Results, whatever the order of other Actions and whatever Hint requests they contain. | R12.9, R14.2–R14.6, R14.8, R14.10 |
| P13 | For any state and any Action that the listed requirements make invalid in its Phase or in the current Run_State (for example a thread Action while the phone is locked, or a Beat 4 presentation report while Beat 4 is not the exposed Beat), or that names an unknown ID, Run_State is unchanged and no Engine_Event is emitted. | R2.6, R5.4, R6.6, R7.11, R10.4, R11.3, R11.8, R11.11, R15.9, R15.11 |
| P14 | Every Phase change in any sequence is one of the allowed transitions. | R3.10 |
| P15 | Every area Hint names an object holding an uncollected clue, and names OBJ_01 while the phone is locked and PIN_Known is not recorded. Every Conclusion_Question, Pair_Highlight and Full_Highlight refers to one unsolved Conclusion; a Pair_Highlight names two cards of its requiredClues and a Full_Highlight names all of them. | R12.1, R12.2, R12.4, R12.5, R12.6 |
| P16 | SCARE_01, SCARE_02 and SCARE_03 are each emitted at most once per Run, and every Engine_Event identity is unique within the Run. | R13.1, R13.2, R13.3, R13.5 |
| P17 | Validating, serializing to JSON and validating again returns an equal value. Generated mutations of Case #01 data (duplicate ID, unknown clue reference, unknown object, duplicate requiredClues set, bad PIN, equal or misordered scoreDelta) are rejected with the offending field named. | R1.3, R1.4, R1.7, R1.10 |
| P18 | Opening and closing the Deduction_Board any number of times leaves the collected clues, solved Conclusions, Wrong_Combinations and Scored_Facts unchanged and returns the Phase to ACT1. | R3.7, R3.13, R8.9 |
| P19 | From any state with all three Conclusions solved and no Rewind, closing and reopening the Deduction_Board exposes the Conclusion_Chain and an available Reconstruct_Action again. | R9.7, R9.8 |
| P20 | From any state where TRAP_01 is active, pressing the Transfer_Button k ≥ 1 times, each press followed by closing the warning, gives the same Run_State as one press followed by closing the warning. | R7.3, R7.5, R7.8 |
| P21 | With all seven clues collected and at least one Conclusion unsolved, the Hint tier (Conclusion_Question, then Pair_Highlight, then Full_Highlight) never decreases within a Run, and the Wrong_Combination count never decreases within a Run. | R12.2, R12.4, R12.6, R12.8 |
| P22 | For any s, Restart(T) and continuation t, every Engine_Event exposed after the Restart carries the Run_Identity of the current Run, and none carries the Run_Identity of an earlier Run. | R15.3, R15.10 |
| P23 | In every state with Phase ACT4, the Alternative_Consequences are exactly the two outcomes other than the Final_Choice's outcome, and no Action other than a Restart changes the Final_Choice or any Skill_Result. | R17.1, R17.2 |
| P24 | A choice Action outside Beat 4, or in Beat 4 before Beat4_Presented, leaves Run_State unchanged. The Phone_Actions are exposed as enabled exactly when Beat 4 is exposed, Beat4_Presented is recorded and no Final_Choice is recorded. | R11.3, R11.8, R11.9 |
| P25 | Inserting Language or Reduce_Effects changes anywhere in a sequence gives the same Run_State and the same Engine_Event sequence (same count, types and order) as the sequence without them. | R16.2, R16.6 |
| P26 | For any sequence, SCARE_04 is emitted at most once per Run. While TRAP_01 is active, every opening of thread 2 exposes the message flood and the Transfer_Button. After Close_Verify, no later state in the Run exposes either. | R7.1, R7.2, R7.6, R7.9, R7.10 |
| P27 | In every state with Phase ACT4, "Find the source" and "Analyze" are Pass or Good. | R14.2, R14.3 |
| P28 | From any state in ACT1, ACT2 or ACT3 without a Restart_Confirmation, requesting "Play this case again" and then cancelling returns an equal Run_State (round trip). | R15.7, R15.8 |
| P29 | Within a Session, every CASE_SELECT before the first Run that reaches ACT4 exposes Case #02 as LOCKED, and every CASE_SELECT after it exposes Case #02 as COMING_SOON, across Restarts. Case #01 is always UNLOCKED and Case #03 always LOCKED. | R3.3, R3.11, R16.3, R16.4 |

Checked by examples or static checks instead of properties: R1.1, R1.2, R1.5 and R1.9 (Case #01 fixture and locale completeness), R2.7 (import-boundary lint), R3.12 (coming-soon notice), R4.1 and R4.3–R4.8 (HUD values per Phase and per Stage), R5.6 (Leaflet), R10.1–R10.3 and R10.5 (one walkthrough of the Beats), R11.7 and R11.10 (one Beat 4 per outcome), R14.1, R14.9, R14.11 and R14.12 (one debrief per outcome, with and without a Mistaken_Transfer), R16.5 (game load), R17.3–R17.6 (debrief content).

## Proposed design changes

No proposal is pending. Earlier proposals keep their IDs and final status:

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
| OQ-14 | Case_Data holds the two verified links of §10.3 (checked 02/12/2026); both Languages use them, and EN labels them as articles in Vietnamese. | R1.8, R1.9, R17.5 |
| OQ-15 | Option (a): the Phone locked Stage applies once the player has opened OBJ_05 at least once in the Run while the phone is locked, and lasts while the phone stays locked; before that first opening the Arrival Stage shows. | R4.8 |

## Open questions

No open question remains.
