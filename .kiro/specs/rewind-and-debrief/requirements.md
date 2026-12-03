# Requirements Document

## Introduction

`rewind-and-debrief` covers the part of "Case #01: The Torn Passbook" that follows the Reconstruct press: the SCARE_05 rewind, the same Room in its Flashback state (23:15), the four Beats played as Ms. Lan, the Final_Choice on her phone, the Consequence, the ACT4 debrief with the PNG Rule Card and the news links, and the replay paths out of ACT4. It covers code in `src/world` and `src/ui`, their wiring in `src/app`, and the Playwright journeys in `tests/e2e`. It starts at the `PRESS_RECONSTRUCT` handoff from `investigation-room` (ACT2 → ACT3, SCARE_05 emitted, Beat 1 exposed, CE-R9.4) and ends when a Restart_Action starts a new Run.

Sources: the steering files, `AGENTS.md`, the script [`docs/story/case-01-dem-xe-so.md`](../../../docs/story/case-01-dem-xe-so.md) sections 2, 3, 5, 8, 9 and 10 (VI text from [`case-01-dem-xe-so.vi.md`](../../../docs/story/case-01-dem-xe-so.vi.md)), the `case-engine` requirements and design, the `investigation-room` requirements, and the current public API of `src/engine/index.ts`. "§9" means script section 9. "CE-R11.2" means R11.2 of `.kiro/specs/case-engine/requirements.md`; "IR-R1.2" means R1.2 of `.kiro/specs/investigation-room/requirements.md`. This spec does not restate engine rules. World and UI turn player input into the Actions named here and render what the named Selectors return.

**IDs.** A criterion's ID is `R<requirement>.<item>`. IDs are stable: new criteria are appended; a removed criterion is marked "withdrawn". Decisions are `D-<n>`, conflicts `C-<n>` (all resolved, see "Conflicts and handoffs").

**Transition owner.** This spec is the single owner of ACT3 and ACT4 and of the 23:40 → 23:15 rewind transition: the SCARE_05 Rewind_Effect and the switch of the same Room from the Present state to the Flashback_State. `investigation-room` stops at dispatching `pressReconstruct()`, releasing the room controls, removing its own HUD, Deduction_Board and Click_To_Continue and stopping every effect and sound it started (IR-R1.6, IR-R1.9). The split is:

| Step | Owner |
|---|---|
| Showing the Reconstruct_Action and dispatching `pressReconstruct()` once per press | `investigation-room` (IR-R1.1, IR-R20.7) |
| Hiding the Deduction_Board when `getPhase` leaves ACT2 | `investigation-room` (IR-R1.6, IR-R11.3) |
| In the render in which `getPhase` leaves ACT2: releasing Pointer_Lock, ignoring movement, mouse look and E while `getPhase` returns ACT3 or ACT4, removing the Deduction_Board, the Reconstruct_Action, the HUD and Click_To_Continue, and stopping every Presentation_Effect and sound that `investigation-room` started | `investigation-room` (IR-R1.2, IR-R1.6, IR-R1.9), relied on by R1.3 and R1.4 |
| The Shared_Pause_Component (Pause_Menu and Restart_Confirmation) and its `pauseOpen` field | `investigation-room` (IR-R1.8, IR-R22, IR-R29); this spec opens it from its ACT3 screens and reads `pauseOpen` (R5). ACT4 has no Pause_Menu and offers its own Language and Restart_Action controls (D-5, D-6) |
| Every image and sound from the first ACT3 frame on: every ACT3 and ACT4 screen, their sounds and effects, and their reset on a new Run | this spec (IR-R1.6, IR-R1.7) |
| The ACT3 HUD | this spec (R5.1) |
| The rewind: the SCARE_05 Rewind_Effect and the switch of the same Room from 23:40 to 23:15 | this spec (R3, R4) |
| The Seat_View and its fixed framings | this spec (R4.6, D-1) |
| The Presentation_Contract fields `presentationStep` and `pressure` in ACT3 (`pauseOpen` is written by `investigation-room`, which also resets all three fields on a new Run) | this spec (R2.5, R2.6); `investigation-room` (IR-R29) |
| All gameplay state and rules in ACT3 and ACT4: Beat order, test deposit result, Phone_Action enabled state, Final_Choice, Consequence, Skill_Levels | `case-engine`; World and UI only read Selectors (R2) |
| Resetting the Present-state Room and Camera when `getRunIdentity` changes | `investigation-room` (IR-R3.5); this spec resets ACT3 and ACT4 display state (R17) |

`investigation-room` already carries the wording for this split (IR-R1.6 to IR-R1.9, IR-R27.5, IR-R29); entries C-1 to C-3 under "Conflicts and handoffs" record how each point is covered there. That file is not edited from this spec.

**Delivery intent.** The tasks phase first makes the whole case playable in a text-first form from START_MENU through four short Beats, all three Final_Choices with their Consequence texts, the debrief and back to CASE_BRIEFING, in VI and EN, with basic Reduce effects (milestone M1). It then adds the PNG Rule Card, the dedicated animations and message sequences, visual polish and the extended acceptance journeys (milestone M2). The milestone table at the end lists the requirements and exit checks per milestone.

**Out of scope.** Engine rules and Selectors (owned by `case-engine`); everything before the Reconstruct press, the release of the room controls and the removal of the room HUD, board and effects when the Phase leaves ACT2, the Pause_Menu and Restart_Confirmation components themselves, and the Presentation_Contract (owned by `investigation-room`); recorded voice acting; touch controls; accounts, backend, online AI; deployment (CD); a playable Case #02.

## Glossary

- **Engine**, **Engine_Store**, **Composition_Root**, **Action**, **Selector**, **Engine_Event**, **Run**, **Run_Identity**, **Phase**, **Preferences**, **Language**, **Reduce_Effects**, **Case_01_Finished**, **Text_Key**, **Locale_Text**, **Presentation_Effect**, **Rewind**, **Beat**, **Beat4_Presented**, **Phone_Action**, **Final_Choice**, **Consequence**, **Alternative_Consequences**, **Debrief_Timeline**, **Skill_Level**, **Skill_Result**, **Restart**, **Restart_Action**, **Restart_Confirmation**, **Pause_Menu**, **Coming_Soon_Notice**, **Reconstruct_Action**, **Deduction_Board**, **Transfer_Button**, **TRAP_01**: As defined in the `case-engine` requirements glossary.
- **Game**, **World**, **UI**, **Player**, **Room**, **Desk**, **Camera**, **Pointer_Lock**, **Overlay**, **Phase_Screen**, **HUD**, **Evidence_Text**, **UI_Text_Key**, **Static_Build**, **E2E_Suite**: As defined in the `investigation-room` requirements glossary. "Present state" means the Room as IR-R7.2 describes it (23:40).
- **Interaction_Channel**: The one display-only channel between World and UI that the Composition_Root creates (`investigation-room` glossary). It holds the one Presentation_Contract instance of IR-R29, which the Composition_Root injects into this spec's World, UI and presentation controller (IR-R29.1); of the channel, this spec uses only that Presentation_Contract. This spec writes `presentationStep` and `pressure` in ACT3 only. `pauseOpen` is written by the Shared_Pause_Component through the one open/close API that both specs call, and this spec reads it. `presentationStep` holds the running ACT3_Presentation and its current step, or the last finished ACT3_Presentation of the current Run marked done and tagged with its Run_Identity and sequence. The elapsed ACT3 presentation time stays inside this spec's presentation controller and is not a Presentation_Contract field (IR-R29.8). In ACT4 `pressure` is off (R9.4), `presentationStep` reads as none and `pauseOpen` is false, since ACT4 has no Pause_Menu and no ACT3_Presentation. The Interaction_Channel carries no gameplay state; the Engine owns all gameplay state and rules.
- **Flashback_State**: The same Room with the 23:15 column of the §5 table applied: lighting, chair, passbook, laptop screen, phone and window changed; geometry and furniture positions kept.
- **Rewind_Effect**: The visual and audio Presentation_Effect of SCARE_05 (§8): lights out, VHS noise, the HUD clock spinning back from `23:40`, a cassette rewind sound and heavy breathing.
- **Seat_View**: The fixed Camera framing at Ms. Lan's seat in ACT3: at seated eye height in front of the Desk, facing the laptop, with the phone in view next to Ms. Lan's hand (§5).
- **Beat_Panel**: The 2D panel in the Overlay layer that shows the exposed Beat: its narration text, the laptop or phone screen the Beat uses, and its controls.
- **Beat_Reveal**: The fixed, ordered sequence of display steps in which a Beat_Panel shows its items (§9: "each beat plays its short effect, then waits").
- **Continue_Control**: The button on a Beat_Panel that dispatches `advanceBeat()`, and the button on the Consequence_Screen that dispatches `proceedFromConsequence()`.
- **Beat4_Message_Sequence**: The finite, fixed-order list of items Beat 4 shows before the Phone_Actions accept clicks: the "Lt. Col. Hung - Capital Recovery" message window, the follow-up officer messages and Minh's incoming call. The "officer" sends text messages only; Minh's call is the only call.
- **Phone_Action_Button**: The on-screen button of one Phone_Action: `Transfer 20,000,000 VND` in the "Lt. Col. Hung" chat, `Decline` or `Answer` on Minh's incoming call (§9), shown with its caption.
- **Consequence_Screen**: The ACT3 screen that replaces Beat 4 once a Final_Choice is recorded and shows the Consequence and its scene.
- **Consequence_Scene**: The short presentation on the Consequence_Screen that shows what happens for the recorded outcome (§9).
- **Debrief_Screen**: The ACT4 Phase_Screen: the case file stamped `DECODED` with the content of §10.
- **Rule_Card_PNG**: The portrait PNG image with the three Rule Card rules of §10.4 that the Debrief_Screen generates in the browser and downloads.
- **News_Link**: One of the two debrief links to verified official articles (§10.3), as returned by `getDebrief`.
- **Pressure_Effect**: A Presentation_Effect that raises tension in ACT3: lighting shifts, the red screen border, the heartbeat, phone vibration, message arrivals, the Beat 1 green flash and fireworks, and the Beat 3 screen shake.
- **ACT3_Presentation**: Every timed display step started in ACT3: the Rewind_Effect, each Beat_Reveal, the Beat4_Message_Sequence and the Consequence_Scene.

## Requirements

### Requirement 1: Handoff at Reconstruct and the single transition owner

**User Story:** As the owner of both room-related specs, I want exactly one spec to own the rewind transition, so that no two layers fight over the screen, the Pointer_Lock or the Room at the Reconstruct press.

#### Acceptance Criteria

1. WHEN `getPhase` changes from ACT2 to ACT3, THE UI SHALL render the screens of this spec from the first ACT3 frame (IR-R1.7), in the same render in which `investigation-room` removes the Deduction_Board, the Reconstruct_Action, the HUD and Click_To_Continue (IR-R1.6) and stops every effect and sound it started (IR-R1.9), so that no image or sound of the room HUD or board remains under this spec's first screen.
2. THE World and THE UI SHALL start the Rewind_Effect only on delivery of the SCARE_05 Engine_Event, and THE UI code of this spec SHALL dispatch no `pressReconstruct()`.
3. WHILE `getPhase` returns ACT3 or ACT4, THE Game SHALL request no Pointer_Lock, including on Resume of the Pause_Menu (IR-R9.10), and SHALL show the mouse cursor, with movement, mouse look and E ignored under IR-R1.2.
4. WHILE `getPhase` returns ACT3 or ACT4, THE UI SHALL show none of the HUD header of IR-R12.1, the bottom bar of IR-R12.4, the crosshair, the Label_Bar, the Clue_Notice, the hint panel and Click_To_Continue, which `investigation-room` removed at the handoff (IR-R1.6), and SHALL treat Tab, Q, H and E as no room control.
5. IF `getPhase` returns ACT3 while no Rewind_Effect of the current Run is playing or has played in the Session (for example after the UI remounts), THEN THE World SHALL show the Flashback_State at the Seat_View and THE UI SHALL show the screen for the exposed Beat or Consequence, with no Rewind_Effect.

### Requirement 2: Composition and the Engine as the single source of run state

**User Story:** As a developer, I want the flashback and the debrief to read the Engine and hold only display state, so that the beat order, the choice and the scores have one owner.

#### Acceptance Criteria

1. THE World and THE UI code of this spec SHALL keep the import boundaries of IR-R2.3 to IR-R2.5 and the state rules of IR-R3.1, IR-R3.4, IR-R3.6 and IR-R3.8.
2. THE UI SHALL show Beat content, the test deposit result, Beat explanations, the Phone_Actions, the Consequence and the debrief only from `getBeat`, `getBeatContentKeys`, `getTestDepositResult`, `getPhoneActions`, `getConsequence`, `getFinalChoice`, `getDebrief` and `getSkillResults`, and the ACT3 HUD only from `getStage` and `getClockLabel`.
3. THE World SHALL choose the Room state, the Beat lighting and the Consequence props only from `getPhase`, `getBeat`, `getConsequence` and its own display-only ACT3_Presentation progress.
4. THE World and THE UI SHALL hold no copy of the Beat order, the Phone_Action to Final_Choice mapping, the Consequence of a choice, the money results or the Skill_Levels; THE UI SHALL dispatch `choose` with the `phoneAction` value that `getPhoneActions` lists for the activated Phone_Action_Button.
5. THE World and THE UI SHALL share the ACT3_Presentation progress and the pause state only through the one Presentation_Contract instance of IR-R29, which the Composition_Root creates in the one Interaction_Channel and injects into this spec's World, UI and presentation controller (IR-R29.1): THE UI SHALL write `presentationStep` (a running step, or the done value of the last finished ACT3_Presentation of the current Run) and `pressure` in ACT3 only and no other field, tag each written value with the Run_Identity current at the write (IR-R29.6), keep the elapsed ACT3 presentation time inside this spec's presentation controller and off the Presentation_Contract (IR-R29.8), and read `pauseOpen`, which the Shared_Pause_Component writes through the one open/close API that both specs call, this spec calling it from its ACT3 screens (R5.2, IR-R29.3). `getRunIdentity` changing resets the three fields under IR-R29.4 (C-3).
6. THE World and THE UI SHALL put no gameplay state on the Interaction_Channel, including the Beat, the test deposit result, the Phone_Action enabled state, the Final_Choice, the Consequence and the Skill_Levels, and SHALL read each of them from the Selectors of R2.2.

### Requirement 3: The Rewind_Effect (SCARE_05)

**User Story:** As a Player who just reconstructed the case, I want time to visibly rewind in the same room, so that I understand I am now going back to see what Ms. Lan saw.

#### Acceptance Criteria

1. WHEN the Engine_Store delivers SCARE_05, THE World SHALL cut all Room lights, THE UI SHALL show VHS noise over the canvas and the HUD clock spinning backwards from `23:40`, and THE Game SHALL play a cassette rewind sound followed by heavy breathing (§8).
2. WHILE the Room is dark during the Rewind_Effect, THE World SHALL switch the Room from the Present state to the Flashback_State and place the Camera at the Seat_View.
3. THE Rewind_Effect SHALL last a fixed duration between 2 s and 6 s set in the design, and SHALL end with the Room lit in the Beat 1 lighting and the HUD clock showing the label of `getClockLabel`.
4. WHILE the Rewind_Effect plays, THE UI SHALL show no Beat_Panel and no control that dispatches an ACT3 Action, and SHALL show the Pause button.
5. WHEN the Rewind_Effect ends, THE UI SHALL show the Beat_Panel of Beat 1.
6. THE World and THE UI SHALL play the Rewind_Effect once per delivered SCARE_05 Engine_Event, identified by its `id` (IR-R3.6).
7. WHILE the HUD clock spins during the Rewind_Effect, THE UI SHALL show decreasing `HH:MM` times starting at `23:40` and SHALL then show the Beat 1 date label of `getClockLabel`.

### Requirement 4: The same Room at 23:15 (Flashback_State)

**User Story:** As a Player in Ms. Lan's place, I want to recognise the room I just searched, now as it was before the aftermath, so that I connect what I found with what she lived through.

#### Acceptance Criteria

1. WHILE `getPhase` returns ACT3, THE World SHALL show the Room with the same walls, door, window, Desk, cabinet, side shelf and wall board at the same positions as in the Present state.
2. WHILE `getPhase` returns ACT3, THE World SHALL show the 23:15 column of §5: the desk chair neatly in front of the Desk, the savings passbook intact next to the keyboard, the phone on the Desk next to Ms. Lan's hand, heavier rain outside the window and the curtain swaying slightly.
3. WHILE `getPhase` returns ACT3, THE World SHALL show none of the Present-state aftermath props: no pushed-over chair, no torn passbook pieces and no phone face down on the side shelf.
4. WHILE `getBeat` returns 1 or 2, THE World SHALL light the Room dim warm yellow and show the laptop with a smooth green profit interface (§5).
5. WHEN the Beat 3 Beat_Reveal reaches the frozen balance (R8.2), THE World SHALL shift the Room lighting to cold red and show the laptop with red error text, and SHALL keep the cold red lighting and the red laptop screen through Beat 4 and the Consequence_Screen.
6. WHILE `getPhase` returns ACT3, THE World SHALL keep the Camera at the Seat_View, moving the Camera only between fixed framings the design sets per Beat, with no Player control of the Camera (D-1).
7. WHILE `getPhase` returns ACT4, THE UI SHALL show the Debrief_Screen above the canvas layer, and THE World SHALL show no interactive Room content.
8. WHILE `getPhase` returns ACT3, THE World SHALL show the savings passbook intact in every Beat and on the Consequence_Screen, because Ms. Lan tears it after 23:15 (§5, C-8).
9. WHILE `getPhase` returns ACT3, THE World SHALL vibrate the phone prop only on the arrival of a text message (R7.2, R9.3) and SHALL show Minh's call as the only incoming call, because the "officer" sends text messages only (C-9).

### Requirement 5: ACT3 HUD, Pause_Menu and ways out

**User Story:** As a Player in the flashback, I want the HUD to tell me who I am and when it is, and a pause menu I can always reach, so that I keep my bearings and my settings.

#### Acceptance Criteria

1. WHILE `getPhase` returns ACT3, THE UI SHALL show at top left the objective and open question of `getStage`, and at top right the label of `getClockLabel` and the Pause button (`II`).
2. WHEN the Player presses the Pause button, or presses Esc while no Pause_Menu is open, in ACT3, THE UI SHALL open the Shared_Pause_Component (IR-R1.8, IR-R22) with Language, Reduce effects, Play this case again and Resume.
3. WHILE `pauseOpen` is true in ACT3, THE World and THE UI SHALL hold every ACT3_Presentation at its current step, and SHALL resume it from that step when `pauseOpen` becomes false (D-4).
4. WHEN the Pause_Menu closes in ACT3, THE UI SHALL show the same Beat_Panel or Consequence_Screen as before it opened, return keyboard focus to the control that held focus before, and request no Pointer_Lock (IR-R9.10).
5. THE UI SHALL give the Beat_Panels and the Consequence_Screen no back, close or skip control, so that the Pause_Menu is the only way out of ACT3 before ACT4 (D-5).
6. WHILE `getRestartConfirmation` returns true in ACT3, THE UI SHALL show the Restart_Confirmation dialog under IR-R22.4, IR-R22.5 and IR-R11.8, and `pauseOpen` SHALL stay true while it is shown (IR-R29.3).

### Requirement 6: Beat 1 — Oct 10, the bait

**User Story:** As a Player in Ms. Lan's place, I want to make the first small test deposit myself, so that I feel why a real first win lowers her guard.

#### Acceptance Criteria

1. WHILE `getBeat` returns 1, THE UI SHALL show the Beat_Panel with the Beat 1 content of `getBeatContentKeys` and a laptop screen showing the "Master Quang" ad promising "Guaranteed 20% profit per day" and a 2,000,000 VND test deposit order with a `[Confirm]` button (§9).
2. WHEN the Player activates `[Confirm]` by click, or by Enter or Space while it holds focus, THE UI SHALL dispatch `confirmTestDeposit()`.
3. WHEN `getTestDepositResult` returns a Text_Key, THE UI SHALL flash the laptop screen bright green once and show small fireworks, and THE Game SHALL play a cheerful "Ting!" sound (§9).
4. WHEN the deposit result is shown, THE UI SHALL show the Beat 1 explanation of `getBeatContentKeys` under the result, so that the Player learns that the first win was real money paid to win her trust before the big deposit.
5. WHILE `getBeat` returns 1 and `getTestDepositResult` returns null, THE UI SHALL show no explanation and no Continue_Control.
6. WHEN the Beat 1 explanation is shown, THE UI SHALL show the Continue_Control, which dispatches `advanceBeat()` when activated.
7. WHEN `getTestDepositResult` returns a Text_Key, THE UI SHALL show the text of that Text_Key, `+2,400,000 VND RECEIVED`, on the laptop screen.

### Requirement 7: Beat 2 — Oct 12, trusting the group

**User Story:** As a Player in Ms. Lan's place, I want to see her win again while a crowd cheers, so that I feel how a group of fake winners makes doubt look foolish.

#### Acceptance Criteria

1. WHILE `getBeat` returns 2, THE UI SHALL show the Beat_Panel with the Beat 2 content of `getBeatContentKeys` and a laptop screen showing a 10,000,000 VND deposit followed by a 12,500,000 VND withdrawal (§9).
2. WHEN Beat 2 is shown, THE UI SHALL make the group messages of R7.5 appear on the phone one after another, and THE World SHALL vibrate the phone prop on each arrival.
3. WHEN the last Beat 2 group message is shown, THE UI SHALL show the Beat 2 explanation, so that the Player learns that most of the cheering group are fake accounts.
4. WHEN the Beat 2 explanation is shown, THE UI SHALL show the Continue_Control, which dispatches `advanceBeat()` when activated.
5. WHILE `getBeat` returns 2, THE UI SHALL show on the phone the Beat 2 group messages, including "Congrats sister Lan!" and "Get the 300M VIP package before the slots run out!" (§9).

### Requirement 8: Beat 3 — Oct 15, the sudden crash

**User Story:** As a Player in Ms. Lan's place, I want to watch the 300 million disappear, so that I know it was lost before tonight and why she was alone when it happened.

#### Acceptance Criteria

1. WHILE `getBeat` returns 3, THE UI SHALL first show the Beat 3 content of `getBeatContentKeys` with a "Master Quang" message saying tonight is the last VIP slot and she must not tell Minh (§9).
2. WHEN the Beat 3 Beat_Reveal reaches its second step, THE UI SHALL show a quick cut to the laptop where the just-deposited balance of `300,000,000 VND` turns bright red with `ACCOUNT FROZEN — SYNTAX ERROR`, and THE World SHALL shift the lighting under R4.5.
3. WHEN the Beat 3 Beat_Reveal reaches its third step, THE UI SHALL replace the "Master Quang" messages with `User does not exist`.
4. WHEN the `User does not exist` line is shown, THE UI SHALL show the Beat 3 explanation, so that the Player learns that "last slot" and "don't tell Minh" rushed and isolated her, and that the 300,000,000 VND was lost on Oct 15, before 23:15.
5. WHEN the Beat 3 explanation is shown, THE UI SHALL show the Continue_Control, which dispatches `advanceBeat()` when activated.
6. WHEN the Beat 3 Beat_Reveal reaches its second step, THE World SHALL shake the canvas layer slightly (R19.3, D-10).

### Requirement 9: Beat 4 — Tonight, 23:15, the double trap

**User Story:** As a Player at 23:15, I want the fake officer's demand and my son's call to arrive in front of me with real pressure, so that I face the decision Ms. Lan faced.

#### Acceptance Criteria

1. WHEN `getBeat` becomes 4, THE UI SHALL show the HUD clock label of `getClockLabel` (`23:15`) and the Decision Stage of `getStage`.
2. WHILE `getBeat` returns 4, THE UI SHALL show the Beat4_Message_Sequence in its fixed order: the "Lt. Col. Hung - Capital Recovery" message window with the officer message of `getBeatContentKeys`, then the follow-up officer messages, then Minh's incoming call of `getBeatContentKeys` ringing in a corner of the screen (§9).
3. WHEN an officer message of the Beat4_Message_Sequence appears, THE World SHALL vibrate the phone prop next to Ms. Lan's hand and THE Game SHALL play a vibration sound; WHEN Minh's incoming call appears, THE Game SHALL play a ringtone until a Final_Choice is recorded.
4. WHILE `getBeat` returns 4 and `getConsequence` returns null, THE UI SHALL hold `pressure` on, tagged with the current Run_Identity (IR-R29.6), and SHALL set it off no later than the render that shows the Consequence_Screen; THE UI SHALL show a deep red screen border pulsing and THE Game SHALL play a fast heartbeat sound (§9), both rendered only from `pressure`, so that they start, pulse and stop together (IR-R23.11, IR-R29).
5. WHEN the final officer message and Minh's incoming call of the Beat4_Message_Sequence have both fully appeared (their arrival steps have ended and their whole text is on screen), THE UI SHALL dispatch `reportBeat4Presented()` (Action `REPORT_BEAT4_PRESENTED`) once for that Beat 4 of that Run, and SHALL dispatch it at no earlier moment.
6. WHILE the Run_Identity recorded at the start of the Beat4_Message_Sequence equals `getRunIdentity`, `getBeat` returns 4, every item of the Beat4_Message_Sequence has fully appeared and `getPhoneActions` returns `enabled: false`, WHEN the Pause_Menu closes and the ACT3_Presentation resumes, or the Restart_Confirmation closes without a Restart, THE UI SHALL dispatch `reportBeat4Presented()` again, once per such event.
7. WHILE `getBeat` returns 4, THE UI SHALL show no explanation line, so that the Player learns from the Beat4_Message_Sequence alone that the "officer" demands a 20,000,000 VND fee and forbids telling her son or the ward police, and that Minh is calling her at this moment.
8. THE UI SHALL take the wording of the follow-up officer messages from UI_Text_Keys that add no plot fact absent from §6 and §9.
9. WHILE `getBeat` returns 4, THE UI SHALL show the "Lt. Col. Hung - Capital Recovery" contact only as text messages in its chat window and Minh's call as the only incoming call, with no call from the "officer" (C-9).
10. IF the Beat 4 view mounts within the same Run while `getBeat` returns 4 and `getPhoneActions` returns `enabled: true`, THEN THE UI SHALL show every item of the Beat4_Message_Sequence at once, replaying no arrival step and no arrival sound, and dispatching no `reportBeat4Presented()`.
11. WHEN the Pause_Menu closes during the Beat4_Message_Sequence, THE World and THE UI SHALL continue the Beat4_Message_Sequence from the step held at the pause (R5.3), showing again no item already shown.
12. WHEN the Pause_Menu opens during Beat 4, THE Game SHALL pause each Beat 4 sound at its current playback position.
13. WHEN the Pause_Menu closes during Beat 4, THE Game SHALL continue each Beat 4 sound from the playback position held at the pause, replaying no sound already played.
14. THE UI SHALL play the Beat4_Message_Sequence at most once per Run, including across a Pause_Menu, a Restart_Confirmation closed without a Restart, a Language change and a remount (R9.10).
15. WHEN `getRunIdentity` changes, THE World and THE UI SHALL cancel every pending timer and audio callback of the Beat4_Message_Sequence of the previous Run, so that no such callback dispatches `reportBeat4Presented()`, reveals an item or plays a sound in the new Run (R17.1 to R17.3).

### Requirement 10: Phone_Actions and a single Final_Choice

**User Story:** As a Player making the 23:15 decision, I want my one action on the phone to count exactly once, so that an accidental double click or a held key cannot change or repeat my ending.

#### Acceptance Criteria

1. WHILE `getPhoneActions` returns a value, THE UI SHALL show the three Phone_Action_Buttons, `Transfer 20,000,000 VND` in the "Lt. Col. Hung" chat and `Decline` and `Answer` on Minh's incoming call, each with the caption of its `captionKey` (§9; see C-6).
2. WHILE `getPhoneActions` returns `enabled: false`, THE UI SHALL show the Phone_Action_Buttons as disabled and dispatch no Action when one is clicked.
3. WHILE every precondition of R10.4 holds, WHEN the Player activates an enabled Phone_Action_Button by click, or by Enter or Space while it holds focus, THE UI SHALL dispatch `choose` with its `phoneAction` and disable all three Phone_Action_Buttons in the same input event.
4. THE UI SHALL dispatch `choose` only while `getPhoneActions` returns `enabled: true`, `getFinalChoice` returns null, `pauseOpen` is false, `getRestartConfirmation` returns false and `getRunIdentity` equals the Run_Identity in which Beat 4 started, and only with a `phoneAction` that `getPhoneActions` lists; THE UI SHALL dispatch at most one `choose` per Player activation, ignoring the second click of a double click and key events with `repeat` set. Under these preconditions the Engine records the first `choose` dispatched, so at most one Final_Choice is recorded per Run and, in every reachable state, at most one `choose` is dispatched per Run (D-11).
5. WHEN `getFinalChoice` returns a value, THE UI SHALL remove the Phone_Action_Buttons and show no control that returns to Beat 4 for the rest of the Run, including after the Pause_Menu closes and after a Language change.
6. WHEN Beat 4 is shown, THE UI SHALL move keyboard focus onto the message thread region, which records no choice, so that no Phone_Action_Button holds default focus and Enter or Space with the default focus dispatches no Action.
7. THE Game SHALL dispatch `choose` only from a Player activation of a Phone_Action_Button, and on no elapsed time, window blur, focus change or Pause_Menu action.
8. THE UI SHALL take each Phone_Action_Button label from a UI_Text_Key whose VI text and EN text each have at most 24 characters (R20.4, C-6).
9. WHILE the Phone_Action_Buttons are shown, THE UI SHALL show each caption in full, with no clipping or truncation at 1280 × 720, at the Evidence_Text size and contrast of IR-R24.1, for as long as the Phone_Action_Buttons are shown and with no automatic advance (R10.7, R12.1).
10. THE Locale_Text SHALL give each Phone_Action caption, in VI and in EN, no sentence that the Beat 4 Beat_Panel already shows in its narration or its Beat4_Message_Sequence (C-6).
11. IF a dispatched `choose` leaves `getFinalChoice` null when the dispatch returns, THEN THE UI SHALL return the Phone_Action_Buttons to the state R10.2 gives them (enabled while `getPhoneActions` returns `enabled: true`, disabled while it returns `enabled: false`), so that the Player is never left without an enabled Phone_Action_Button while `getPhoneActions` returns `enabled: true` (D-11).

### Requirement 11: The Consequence of the chosen action

**User Story:** As a Player who just chose, I want to see what my choice led to and why, so that I learn the consequence of that action and only that action.

#### Acceptance Criteria

1. WHEN `getConsequence` returns a value, THE UI SHALL replace Beat 4 with the Consequence_Screen showing the texts of its `titleKey`, `textKey` and `moneyKey`, and the Consequence_Scene for its `outcome`.
2. WHILE `getConsequence` returns the bad outcome, THE Consequence_Scene SHALL show the 20,000,000 VND deducted at once and the "Lt. Col. Hung" account blocking Ms. Lan (§9, Choice A).
3. WHILE `getConsequence` returns the neutral outcome, THE Consequence_Scene SHALL show Minh's call declined and the phone turning off, with Ms. Lan left alone in the room (§9, Choice B), and THE World SHALL show the phone prop with its screen off.
4. WHILE `getConsequence` returns the best outcome, THE Consequence_Scene SHALL show Ms. Lan telling Minh the truth, saving screenshots of the domain, the account number and the chat, and going to the ward police with Minh (§9, Choice C).
5. WHILE the Consequence_Screen is shown, THE UI SHALL show the text of `moneyKey`, which states for every outcome that the 300,000,000 VND was lost before 23:15, and THE UI SHALL show no element that states or implies a return of the 300,000,000 VND.
6. WHEN the Consequence_Scene and the three texts are shown, THE UI SHALL show the Continue_Control, which dispatches `proceedFromConsequence()` once per activation.
7. WHILE the Consequence_Screen is shown, THE UI SHALL show the explanation of the chosen outcome only, as carried by `textKey`, and no text of the two other outcomes.
8. WHILE the Consequence_Screen is shown, THE UI SHALL show the text of `moneyKey`, which states that the 20,000,000 VND is lost for the bad outcome and kept for the neutral and best outcomes.

### Requirement 12: No timer, pressure in rhythm

**User Story:** As a Player under pressure, I want the pressure to follow the messages and my actions and never decide for me, so that the choice stays mine.

#### Acceptance Criteria

1. WHILE `getPhase` returns ACT3 or ACT4, THE UI SHALL show no countdown, timer or time-limit indicator; the `00:00` deadline inside the officer message is message text only.
2. THE Game SHALL dispatch `confirmTestDeposit`, `advanceBeat`, `choose` and `proceedFromConsequence` only on a Player activation of the matching control.
3. THE World and THE UI SHALL start each Pressure_Effect only at a Beat_Reveal step, a message arrival or a Player action, in a fixed order, with no random trigger.
4. WHILE Beat 4 waits for a choice after every item of the Beat4_Message_Sequence is shown, THE World and THE UI SHALL keep the heartbeat, the red border and the ringtone at a fixed rhythm and add no new Pressure_Effect.
5. WHILE a Beat_Panel waits for the Continue_Control, THE World and THE UI SHALL add no new Pressure_Effect.

### Requirement 13: Debrief (ACT4)

**User Story:** As a Player who finished the case, I want a debrief built from what I did in this run, so that the feedback is about my own choices and gives me something to share.

#### Acceptance Criteria

1. Withdrawn: it required the debrief to repeat the chosen ending's title, which `getDebrief` does not carry; the title is shown on the Consequence_Screen only (R11.1), and R13.8 keeps the rest of this criterion (C-5).
2. WHILE `getDebrief` returns a value, THE UI SHALL show the five Skill_Results of `skillResults` in their returned order, each with its skill name, its Skill_Level label and its "what you did" line, and SHALL show no total score (§10.2).
3. WHILE `mistakenTransferLineKey` of `getDebrief` is not null, THE UI SHALL show that line next to the "Evaluate" Skill_Result; WHILE `shareInviteKey` is not null, THE UI SHALL show the invitation next to the "Share responsibly" Skill_Result.
4. WHILE `getDebrief` returns a value, THE UI SHALL show, right after the Skill_Results and under the heading "If Ms. Lan had chosen differently", the title, text and money result of each of the two `alternativeConsequences`, as read-only content that dispatches no Action.
5. WHILE `getDebrief` returns a value, THE UI SHALL show the News_Links, the line of `scammedLineKey`, the fiction note of `fictionNoteKey`, and the buttons "Play Case #01 again" and "Back to the case board".
6. WHILE `getDebrief` returns a value, THE UI SHALL show a VI / EN Language control that dispatches `setLanguage` (D-6, C-4).
7. WHEN the Debrief_Screen is shown, THE UI SHALL move keyboard focus onto its heading, so that no Restart_Action button and no download or link control holds default focus.
8. WHILE `getDebrief` returns a value, THE UI SHALL show the Debrief_Screen stamped `DECODED` with the four steps of `timelineKeys` in their returned order (§10.1), and no title of the chosen ending, which the Consequence_Screen alone shows (R11.1).
9. WHILE `getDebrief` returns a value, THE UI SHALL show the `[Download Family Rule Card]` button (R14).

### Requirement 14: The PNG Rule Card

**User Story:** As a Player, I want to download the three rules as an image I can send to my family by phone, so that the lesson leaves the game.

#### Acceptance Criteria

1. WHEN the Player activates `[Download Family Rule Card]`, THE UI SHALL generate in the browser a Rule_Card_PNG of 1080 × 1920 px containing the card title and the three rules of `ruleCardKeys` in the current Language, and start the download of that file (§10.4).
2. THE UI SHALL name the downloaded file with the Language code, so that the VI and EN cards have different file names.
3. THE UI SHALL draw the Rule_Card_PNG only after the font shipped in the Static_Build for Vietnamese diacritics has loaded, so that every diacritic renders.
4. THE Rule_Card_PNG SHALL draw its rule text at no less than 40 px on the 1080 px width with a contrast ratio of at least 4.5:1 against its background.
5. WHEN the Rule_Card_PNG is generated, THE Game SHALL send no network request and dispatch no Action.
6. IF the Rule_Card_PNG cannot be generated, THEN THE UI SHALL show an error message on the Debrief_Screen and keep every other Debrief_Screen control usable.

### Requirement 15: News links

**User Story:** As a Player, I want to read the real cases behind the story, so that I can tell the fiction from verified reports.

#### Acceptance Criteria

1. WHILE `getDebrief` returns a value, THE UI SHALL show each News_Link with its title and description, and with the text of `languageNoteKey` while that key is not null (§10.3).
2. THE UI SHALL render each News_Link as a link whose target is exactly its `url`, opening in a new tab with `noopener` and `noreferrer`.
3. THE Game SHALL offer the News_Links as the only controls that lead to an origin other than the origin serving the Static_Build.

### Requirement 16: Replay and Restart_Actions

**User Story:** As a Player at the end of the case, I want to play again or go back to the case board in one press, so that I can try another choice or see what is coming next.

#### Acceptance Criteria

1. WHEN the Player activates "Play Case #01 again" by click, or by Enter or Space while it holds focus, THE UI SHALL dispatch `restartPlayAgain()` once per activation.
2. WHEN the Player activates "Back to the case board" by click, or by Enter or Space while it holds focus, THE UI SHALL dispatch `restartToBoard()` once per activation.
3. THE UI SHALL ignore key events with `repeat` set on the Restart_Action buttons and the Continue_Controls.
4. WHEN the Player presses Play this case again in the Pause_Menu in ACT3, THE UI SHALL dispatch `requestRestart()`, and the Restart_Confirmation SHALL follow IR-R22.4 and IR-R22.5.
5. WHEN a Restart reaches CASE_BRIEFING or CASE_SELECT, THE UI SHALL show the `investigation-room` Phase_Screen for that Phase with the Preferences unchanged.

### Requirement 17: Effects of a previous Run are discarded

**User Story:** As a Player who restarts mid-flashback or from the debrief, I want nothing from the old run to play in the new one, so that the new run starts clean.

#### Acceptance Criteria

1. WHEN `getRunIdentity` changes, THE World and THE UI SHALL stop every ACT3_Presentation, every ACT3 and ACT4 sound and every pending Rule_Card_PNG download of the previous Run within 100 ms, and reset every ACT3 and ACT4 display-only state to its value for a new Run.
2. WHEN a delayed step of an ACT3_Presentation becomes due, THE World and THE UI SHALL play the step only if the Run_Identity recorded when the ACT3_Presentation started equals `getRunIdentity` of the current state, and discard the step otherwise (CE-R18.10).
3. THE UI SHALL dispatch `reportBeat4Presented()` only while the Run_Identity recorded at the start of that Beat4_Message_Sequence equals `getRunIdentity` and `getBeat` returns 4.
4. WHEN a Restart is confirmed while the Pause_Menu holds an ACT3_Presentation, THE World and THE UI SHALL discard the held ACT3_Presentation instead of resuming it.
5. WHEN the new Run reaches ACT1, THE World SHALL show the Present state with no Flashback_State prop and no Rewind_Effect, and THE UI SHALL show the `23:40` clock label.
6. THE automated tests of World and UI SHALL verify R17.1 and R17.2 for sounds with a fake audio output, because the E2E_Suite reads only the DOM and the canvas.

### Requirement 18: Reduce effects

**User Story:** As a Player sensitive to flashing light, I want the rewind and the flashback toned down without changing what happens or when, so that I can play the whole case comfortably.

#### Acceptance Criteria

1. WHERE Reduce_Effects is on, THE World and THE UI SHALL start every Rewind_Effect step and Pressure_Effect at the same moment as with Reduce_Effects off, and SHALL keep the order and the moment of every Beat_Reveal step, every message arrival, every control becoming available and the dispatch of `reportBeat4Presented()`.
2. WHERE Reduce_Effects is on, THE World SHALL replace the Rewind_Effect light cut with a gradual fade of at least 0.5 s, and THE UI SHALL replace the VHS noise with a still dim overlay and change the spinning clock at most three times per second.
3. WHERE Reduce_Effects is on, THE UI SHALL replace the Beat 1 green flash with one gradual green tint of at least 0.5 s and the fireworks with a still highlight.
4. WHERE Reduce_Effects is on, THE World and THE UI SHALL replace the Beat 3 canvas shake and every phone vibration shake with a motionless highlight, and the pulsing red border with a steady red border, still rendered from the same `pressure` value as the heartbeat (R9.4, IR-R23.11) and with the heartbeat sound unchanged (R18.5).
5. WHERE Reduce_Effects is on, THE Game SHALL play the same sounds as with Reduce_Effects off.
6. WHEN the Player changes Reduce effects in the Pause_Menu in ACT3, THE World and THE UI SHALL apply the new value to running Pressure_Effects on the next render and to every later effect, with no change to the exposed Beat or the ACT3_Presentation step.
7. THE World and THE UI SHALL keep every Presentation_Effect of this spec at no more than three flashes in any one-second period (IR-R23.6).

### Requirement 19: Readable evidence

**User Story:** As a Player, I want every line of the flashback and the debrief to stay sharp whatever the effects do, so that I never miss what Ms. Lan saw or what I scored.

#### Acceptance Criteria

1. THE UI SHALL render as Evidence_Text under IR-R24.1 the Beat narration, the laptop and phone texts of each Beat, the deposit result, the Beat explanations, the Beat4_Message_Sequence, the Phone_Action_Button labels and captions, the Consequence texts and every Debrief_Screen text.
2. THE UI SHALL draw VHS noise, tints, the red border, fireworks and every other effect layer below the Evidence_Text of an open Beat_Panel, Consequence_Screen or Debrief_Screen.
3. THE World SHALL apply the Beat 3 shake to the canvas layer only, so that DOM Evidence_Text stays still.
4. WHILE the Beat4_Message_Sequence plays, THE UI SHALL keep the officer message, Minh's incoming call, the Phone_Action_Buttons and their captions uncovered by later messages.
5. WHEN a Presentation_Effect of this spec ends, THE UI SHALL show the Evidence_Text it covered with its full contrast (IR-R24.3).
6. WHILE a Beat_Panel is shown, THE UI SHALL show each narration sentence and each on-screen laptop or phone item at most once on screen, so that the Beat content of `getBeatContentKeys` and the on-screen items of R6 to R9 repeat no text (C-7).

### Requirement 20: VI and EN text

**User Story:** As a Player, I want the flashback, the ending, the debrief and the Rule Card in my language, and to switch language at any point without losing my place, so that I can follow every line.

#### Acceptance Criteria

1. THE World and THE UI SHALL take every player-facing string of this spec from Locale_Text through a Text_Key returned by a Selector or a UI_Text_Key, in the Language of `getPreferences`, except the `HH:MM` times of the spinning clock (R3.7).
2. WHEN the Language Preference changes in ACT3 or ACT4, THE UI and THE World SHALL show all visible text in the new Language on the next render, with no change to the exposed Beat, the ACT3_Presentation step, the enabled state of the Phone_Action_Buttons, the Final_Choice, the open screen or the keyboard focus.
3. WHEN the Player downloads the Rule_Card_PNG, THE UI SHALL draw the card in the Language of `getPreferences` at the moment of the download.
4. THE Locale_Text SHALL hold a non-empty VI entry and a non-empty EN entry for every UI_Text_Key of this spec under IR-R25.3, using the script's wording where the script gives it (IR-R25.4): `Transfer 20,000,000 VND` / `Chuyển 20.000.000đ`, `Decline` / `Từ chối`, `Answer` / `Nghe`, `DECODED` / `ĐÃ GIẢI MÃ`, `[Download Family Rule Card]` / `[Tải Thẻ Quy Tắc Gửi Gia Đình]`.
5. WHEN the Language Preference changes, THE Game SHALL set the `lang` attribute of the HTML document under IR-R25.5.

### Requirement 21: Static build and no network

**User Story:** As a Player, I want the whole case, ending and Rule Card to work offline once loaded, so that it needs no server.

#### Acceptance Criteria

1. WHILE the Game is played from START_MENU through ACT4 and any Restart, THE Game SHALL send no network request to an origin other than the origin serving the Static_Build, except the navigation of a new tab opened by a News_Link.
2. THE Static_Build SHALL contain every font, sound and texture this spec uses, including the font of the Rule_Card_PNG.
3. THE World and THE UI SHALL call no online AI service and no remote API.

### Requirement 22: Playwright acceptance journeys

**User Story:** As the integrator, I want browser tests that play the flashback and every ending as a Player, so that each milestone is proven playable from the menu.

#### Acceptance Criteria

1. THE E2E_Suite SHALL drive the Game under IR-R27.1 (Chromium, 1280 × 720, keyboard and mouse only, reading only the DOM, the document title, downloads and canvas screenshots, with no access to the Engine_Store), and SHALL reach the Reconstruct press through the real investigation path of IR-R27.5, continuing from the handoff marker where that journey ends (the Deduction_Board, the Reconstruct_Action and the HUD bottom bar gone from the DOM, no Pointer_Lock held).
2. THE E2E_Suite SHALL play one full path: Reconstruct → the Rewind_Effect appears → Beat 1 `[Confirm]` → the deposit result and explanation appear → Continue → Beat 2 → Beat 3 → Beat 4 → wait until the Phone_Action_Buttons are enabled → `Answer` → the best Consequence with the 300,000,000 VND lost-before-23:15 line and the 20,000,000 VND kept line → Continue → the Debrief_Screen with `DECODED`, five Skill_Results, two Alternative_Consequences and two News_Links → "Play Case #01 again" → CASE_BRIEFING.
3. THE E2E_Suite SHALL play one journey per Phone_Action and check: the Consequence title; the 300,000,000 VND lost-before-23:15 line on all three; 20,000,000 VND lost for `Transfer` and kept for `Decline` and `Answer`; "Act correctly" Needs attention, Pass and Good; "Share responsibly" Needs attention, Needs attention and Good, with the share invitation on the first two; the two Alternative_Consequences being the other two outcomes.
4. THE E2E_Suite SHALL, in the `Transfer` ending journey, press the Transfer_Button once during TRAP_01 and check the "Evaluate" Needs attention level and the mistaken-transfer line, and SHALL, after "Back to the case board", select Case #02 and check the Coming_Soon_Notice.
5. THE E2E_Suite SHALL play a journey with Reduce effects on from START_MENU and check through the DOM or canvas screenshots that the Rewind_Effect starts at the Reconstruct press, the deposit result appears after `[Confirm]`, the Beat 3 Evidence_Text and canvas do not shake, the red border in Beat 4 is steady, and the Phone_Action_Buttons become enabled.
6. THE E2E_Suite SHALL play a journey that starts in VI, switches to EN in the Pause_Menu during Beat 2 and checks the Beat 2 text and the `Oct 12` label in EN with Beat 2 still shown, switches Language during Beat 4 after the Phone_Action_Buttons are enabled and checks they stay enabled, and switches to VI on the Debrief_Screen and checks the debrief text and `lang="vi"`.
7. THE E2E_Suite SHALL play a choice-once journey through the real UI, using only Player clicks and key presses on the phone and no test-only hook, URL flag or Engine_Store access, and SHALL check only the visible outcome that the Engine state drives: clicking `Transfer 20,000,000 VND` while the Phone_Action_Buttons are disabled shows no Consequence; pressing Enter with the default focus after they are enabled shows no Consequence; double-clicking `Answer` and then trying to click `Decline` shows the best Consequence; opening and closing the Pause_Menu and switching Language keep the same Consequence; the debrief shows "Act correctly" Good; and, in a second Run started with "Play Case #01 again", focusing `Decline` by keyboard and pressing Enter several times in fast succession, including a held key, shows the neutral Consequence, which stays the same after reopening the Pause_Menu.
8. THE E2E_Suite SHALL play a journey that opens the Pause_Menu during the Rewind_Effect and confirms Play this case again, then advances the page's fake clock past the Rewind_Effect duration and checks that no Rewind_Effect, Beat_Panel or Flashback_State appears in CASE_BRIEFING or in the new ACT1, where the clock reads `23:40` and the counter `0/7`; and that, in a later Run, restarts during the Beat4_Message_Sequence, advances the fake clock past the sequence and checks that no Beat 4 message appears afterwards.
9. THE E2E_Suite SHALL check that each News_Link has its `url` as target, opens in a new tab with `noopener` and `noreferrer`, and opens a new page at that URL, with requests to other origins blocked by the test.
10. THE E2E_Suite SHALL check that each downloaded Rule_Card_PNG is a PNG file of 1080 × 1920 px.
11. THE E2E_Suite SHALL record every network request of each journey and fail if any request from the Game's page goes to an origin other than the Static_Build's origin.
12. THE automated World and UI unit and component tests SHALL verify with a fake clock the timing-dependent criteria: the Rewind_Effect duration and end (R3.3, R3.5), the Beat4_Message_Sequence order, report, retry, remount and single play (R9.2, R9.5, R9.6, R9.10, R9.11, R9.14), the pause hold and resume (R5.3), and the discard of stale delayed steps and callbacks after a Restart (R9.15, R17.1 to R17.4).
13. THE E2E_Suite SHALL wait only on visible state (an element, a text, a control becoming enabled or disabled, a download or a page URL) or advance the page's fake clock, and SHALL contain no fixed wait sized to an animation or effect duration.
14. THE automated World and UI unit and component tests SHALL verify with a fake audio output that pausing holds and resuming continues each Beat 4 sound at its playback position (R9.12, R9.13) and that no sound of a previous Run plays after a Restart (R9.15, R17.1).
15. THE E2E_Suite SHALL play a Rule Card journey that, on the Debrief_Screen, downloads the Rule_Card_PNG in VI and in EN, checks each file under R22.10, and checks that the two files have different names and different contents.

## Delivery milestones

For `tasks.md`. Each milestone ends playable from START_MENU in the Static_Build, with the commands of the `structure.md` Commands table passing.

| Milestone | Scope | Requirements | Exit checks |
|---|---|---|---|
| M1 — The whole case, text first | Handoff; a basic rewind (the Room goes dark, switches to the Flashback_State at the Seat_View and lights up in Beat 1); ACT3 HUD and Pause_Menu; four short Beats with their texts and controls; Phone_Action_Buttons and the single Final_Choice; all three Final_Choices with their Consequence texts and accurate money (300,000,000 VND lost before 23:15 in every branch; 20,000,000 VND lost for Choice A, kept for Choices B and C); the debrief without the Rule Card; News_Links; Restart_Actions; discard on Restart; readable text; VI and EN switching; basic Reduce effects; no network | R1, R2, R3.2–R3.6, R4, R5, R6.1, R6.2, R6.4–R6.7, R7.1, R7.3–R7.5, R8.1–R8.5, R9.1, R9.2, R9.5–R9.11, R9.14, R9.15, R10, R11.1, R11.5–R11.8, R12, R13.2–R13.8, R15, R16, R17.1–R17.5, R18.1, R18.5–R18.7, R19, R20.1, R20.2, R20.4, R20.5, R21, R22.1, R22.2, R22.6–R22.9, R22.11–R22.13 | E2E R22.2 (the first journey, Choice C), R22.6, R22.7, R22.8, R22.9 and R22.11 pass under R22.1 and R22.13; the fake-clock tests of R22.12 pass |
| M2 — Rule Card, animations and extended journeys | The Rule_Card_PNG assets and export; the dedicated animations and message sequences (full Rewind_Effect with VHS noise, spinning clock and sounds; Beat 1 flash, fireworks and "Ting!"; Beat 2 message arrivals and vibration; Beat 3 shake; Beat 4 vibration, ringtone, heartbeat and red border, with sound pause and resume); the Consequence_Scenes; the Reduce effects replacements for those effects; visual polish; the extended journeys | R3.1, R3.7, R6.3, R7.2, R8.6, R9.3, R9.4, R9.12, R9.13, R11.2–R11.4, R13.9, R14, R17.6, R18.2–R18.4, R20.3, R22.3–R22.5, R22.10, R22.14, R22.15 | E2E R22.3, R22.4, R22.5, R22.10 and R22.15 pass, with every M1 check still passing; the fake-audio tests of R17.6 and R22.14 pass |

- The PNG Rule Card is part of neither M1 nor any M1 exit check. R22.2 has no download step; the PNG checks are R22.10 and R22.15 in M2.
- In M1 the Beat_Reveal steps, the Beat 2 group messages and the Beat4_Message_Sequence show their items in their fixed order with no dedicated arrival animation, and no ACT3 or ACT4 sound plays. The Consequence_Scene of each outcome is the still Seat_View framing of the Flashback_State until R11.2–R11.4 add the scenes in M2.
- "Basic Reduce effects" in M1 means R18.1 and R18.5–R18.7 hold for the effects M1 has; the replacements of R18.2–R18.4 arrive in M2 with the effects they replace.
- R13.1 is withdrawn and appears in no milestone; R13.8 carries its remaining content.
- R19.6 depends on the locale handoff of C-7 for Beats 1 to 3.

## Decisions made in this document

The owner can overturn any of these.

- **D-1** ACT3 has no free movement and no mouse look. The Camera stays at the Seat_View with fixed framings per Beat, and every ACT3 interaction is a click or key on a 2D control. This matches IR-R1.2, which keeps room controls off in ACT3, and the §5 note that Ms. Lan sits at the desk.
- **D-2** The Room state follows `getPhase` and `getBeat`; the Rewind_Effect only hides the switch. A remount in ACT3 therefore shows the right state without replaying SCARE_05 (R1.5).
- **D-3** The Beat4_Message_Sequence is finite and fixed, so "fully shown" (CE-R11.7) has one meaning: its last item and Minh's call are on screen. Its follow-up messages are authored UI_Text_Keys.
- **D-4** The Pause_Menu holds every ACT3_Presentation, so `reportBeat4Presented()` is never dispatched while the Restart_Confirmation would make the Engine ignore it (CE-R15.11). R9.6 retries the report when the Pause_Menu closes or the Restart_Confirmation closes without a Restart, while the Phone_Actions are still disabled.
- **D-5** Beat_Panels and the Consequence_Screen have no back or close control, because §9 has no way back from the flashback and the Engine has no Action for it. The Pause_Menu, reachable by `II` and by Esc, is the way out on every ACT3 screen. The Debrief_Screen is a Phase_Screen whose ways out are its two Restart_Action buttons, as D-2 of `investigation-room` applies to Phase_Screens.
- **D-6** The Debrief_Screen has its own Language control, because ACT4 has no Pause_Menu (CE glossary) and the debrief and Rule Card must be switchable. The Engine accepts `setLanguage` in every Phase. See C-4.
- **D-7** The Rule_Card_PNG is 1080 × 1920 px, drawn in the browser from Locale_Text with the shipped font.
- **D-8** The first full-path journey (R22.2) takes Choice C. Its Consequence has the most content (telling Minh, saving evidence, going to the police), and it is the ending the debrief and the second News_Link point to. All three choices are playable with their Consequence texts in M1; their Consequence_Scenes arrive in M2.
- **D-9** In ACT3 the Notebook, the hints and the Deduction_Board are not offered. The Engine ignores `requestHint` outside ACT1 and ACT2 (CE-R12.14).
- **D-10** The Beat 3 shake moves only the canvas, never DOM text (R19.3).
- **D-11** (approved 2026-12-03, after the design review) The single Final_Choice guard, the Presentation_Contract wording and three handoffs are updated.
  - **R10.4 wording changed.** R10.4 used to make the UI dispatch at most one `choose` per Run and ignore every activation after the first. That permanent latch would leave the Player with no working Phone_Action_Button until a Restart if the Engine did not record the one `choose` sent. R10.4 now gates each dispatch on state: `getPhoneActions` returns `enabled: true`, `getFinalChoice` returns null, `pauseOpen` is false, `getRestartConfirmation` returns false, `getRunIdentity` equals the Run_Identity in which Beat 4 started, and the `phoneAction` is one that `getPhoneActions` lists. It also allows at most one `choose` per Player activation, ignoring the second click of a double click and key events with `repeat` set. The Engine records `choose` only in Beat 4 with Beat4_Presented true and no Final_Choice, and accepts only confirm or cancel while the Restart_Confirmation is visible, so under these preconditions it records the first dispatch and one Final_Choice per Run still holds. R10.3 now applies only while the R10.4 preconditions hold, and the new R10.11 returns the Phone_Action_Buttons to their R10.2 state if a dispatched `choose` is not recorded.
  - **Phone_Action labels (C-6).** The three label UI_Text_Keys go in the UI locale files `src/locales/ui.vi.ts` and `src/locales/ui.en.ts`, owned by one integration task, not in the engine locale files `src/locales/vi.ts` and `src/locales/en.ts`, whose exact key sets an existing test locks. The caption rule of R10.10 is unchanged.
  - **Script wording (C-8, C-9).** The owner approved the proposed §4 and §5 wording on 2026-12-03. The edit is assigned to the script/locale content task of `investigation-room` `tasks.md`, which also applies investigation-room OQ-9.
  - **Presentation_Contract (glossary Interaction_Channel, R2.5).** Aligned with IR-R29: one Presentation_Contract instance in the one Interaction_Channel; this spec writes `presentationStep` and `pressure` in ACT3 only and opens the Shared_Pause_Component through the shared open/close API that writes `pauseOpen`; `presentationStep` may hold the done value of the last finished ACT3_Presentation of the current Run and reads as none in ACT4 and for a new Run; the elapsed ACT3 presentation time stays inside this spec's presentation controller and is not on the contract.

## Conflicts and handoffs

All conflicts are resolved. Where a fix belongs to a file outside this spec, the entry is a handoff to that file's owner with the exact line and the proposed wording. Nothing outside this spec has been edited.

- **C-1 — Resolved — covered in investigation-room (journey end).** IR-R27.5 ends at the ACT3_Handoff, observed as the Deduction_Board, the Reconstruct_Action and the HUD bottom bar gone from the DOM and no Pointer_Lock held, and checks nothing that this spec shows. R22.1 starts from that marker, so the check no longer fails once this spec's screens exist (IR-R1.6, IR-R1.7).
- **C-2 — Resolved — covered in investigation-room (Pause in ACT3).** IR-R1.8 makes the Shared_Pause_Component openable in ACT3 by a screen of this spec, with the controls and behavior of IR-R22; IR-R22.1 and IR-R12.3 keep their ACT1/ACT2 wording for the HUD Pause button, and R5.1 and R5.2 own the ACT3 HUD and the opening of the component.
- **C-3 — Resolved — covered in investigation-room (Interaction_Channel contents).** The IR glossary defines the Interaction_Channel as sharing the Target, the open Overlay, the Pointer_Lock status and the Presentation_Contract, and IR-R29 fixes the three fields: `pauseOpen` (written by the Shared_Pause_Component, read by this spec), `pressure` (written by this spec in ACT3) and `presentationStep` (written by this spec in ACT3). R2.5 and R2.6 apply it; the channel carries no gameplay state.
- **C-4 — Resolved — handoff to case-engine owner (Language on the debrief).** The Language control stays on the Debrief_Screen (R13.6, D-6). The CE glossary says Language is "set in START_MENU or in the Pause_Menu", and §2 says the Preferences "can also be changed from the pause menu". Proposed CE glossary wording: "set in START_MENU, in the Pause_Menu or on the debrief." No engine code changes: `setLanguage` is already accepted in every Phase (`src/engine/handlers/preferences.ts`).
- **C-5 — Resolved, no handoff (ending title).** The chosen ending's title is shown on the Consequence_Screen only (R11.1). R13.1 is withdrawn and R13.8 keeps the `DECODED` stamp and the timeline without the title. `getDebrief` is used as it is; no `chosenConsequence` field is requested.
- **C-6 — Resolved — handoff to case data/locales owner (Phone_Action labels and captions).** The VI and EN button labels are short UI_Text_Keys of this spec (R10.8, R20.4). The captions stay `choice.CHOICE_<X>.caption`; they must be readable in full with no automatic advance (R10.9) and must not repeat narration already shown in Beat 4 (R10.10). Handoff: add the three label keys, as UI_Text_Keys with the R20.4 wording, to the UI locale files `src/locales/ui.vi.ts` and `src/locales/ui.en.ts`, which one integration task owns, and not to the engine locale files `src/locales/vi.ts` and `src/locales/en.ts`, whose exact key sets an existing test locks (D-11). Keep each `choice.CHOICE_<X>.caption` free of any sentence that Beat 4 shows (`beat.4.officerMessage`, `beat.4.incomingCall`, the follow-up officer messages). The current captions meet this; R10.10 guards later edits.
- **C-7 — Resolved — handoff to case data/locales owner (Beat narration vs on-screen items).** No item of narration appears twice on screen within a Beat (R19.6). The laptop and phone items of R6 to R9 are UI_Text_Keys worded from §9, and `beat.<n>.content` is the Beat narration. Handoff: in `src/locales/vi.ts` and `src/locales/en.ts`, trim `beat.1.content`, `beat.2.content` and `beat.3.content` to narration that no on-screen item shows. Today they repeat the ad text and the 2 million order (Beat 1), the deposit and withdrawal amounts and both group messages (Beat 2), and the last-slot message, `ACCOUNT FROZEN — SYNTAX ERROR` and `User does not exist` (Beat 3). No engine change is needed.
- **C-8 — Resolved — wording approved by the owner (2026-12-03), assigned to the `investigation-room` script/locale content task (passbook timing).** At 23:15 the passbook is intact and Ms. Lan tears it later (R4.2, R4.8). §4 of `docs/story/case-01-dem-xe-so.md` has Minh say "Half an hour ago I video-called home and saw her panicking, crying while she tore up her 300-million savings passbook", which puts the tearing at about 23:10 if he calls at 23:40. The VI line in `case-01-dem-xe-so.vi.md` §4 is "Nửa tiếng trước em gọi video về thì thấy mẹ hoảng loạn, vừa khóc vừa xé cuốn sổ tiết kiệm 300 triệu". Proposed wording: EN "About twenty minutes ago I video-called home…"; VI "Khoảng hai mươi phút trước em gọi video về…". The owner approved this wording on 2026-12-03, which moves the tearing after 23:15. The edit is assigned to the script/locale content task of `investigation-room` `tasks.md`, which also applies investigation-room OQ-9 (D-11).
- **C-9 — Resolved — wording approved by the owner (2026-12-03), assigned to the `investigation-room` script/locale content task (who calls).** The "officer" only sends text messages and Minh is the one who calls (R4.9, R9.3, R9.9). The §5 Phone row, 23:15 column, says "Right next to her hand, vibrating nonstop when the "Officer" calls" (VI: "Nằm ngay cạnh tay, rung bần bật liên tục khi "Cán bộ" gọi tới"). Proposed wording: EN "Right next to her hand, vibrating nonstop as the "Officer" messages arrive, then ringing when Minh calls"; VI "Nằm ngay cạnh tay, rung bần bật liên tục mỗi khi "Cán bộ" nhắn tin tới, rồi đổ chuông khi Minh gọi". The owner approved this wording on 2026-12-03: the phone vibrates for the "Officer" messages and rings only when Minh calls. The edit is assigned to the script/locale content task of `investigation-room` `tasks.md`, which also applies investigation-room OQ-9 (D-11).
