# Requirements Document

## Introduction

`investigation-room` covers `src/world` (the 3D room, camera, movement, collision, object targeting, 3D scare effects), `src/ui` (menu, case select, briefing, HUD, Notebook, object screens, phone, laptop, Deduction_Board, Pause_Menu) and their wiring in `src/app` and `src/main.tsx`, plus the Playwright journeys in `tests/e2e`, for "Case #01: The Torn Passbook". It runs from START_MENU through ACT1 and ACT2 and ends at the ACT3_Handoff: the player presses Reconstruct the case, which dispatches `PRESS_RECONSTRUCT`, and this spec releases the controls, removes its own HUD, Deduction_Board and Click_To_Continue, stops every effect and sound it started, and hands the screen to `rewind-and-debrief` (R1.6, R1.9).

Sources: the steering files, `AGENTS.md`, the script [`docs/story/case-01-dem-xe-so.md`](../../../docs/story/case-01-dem-xe-so.md) sections 2–8 (VI text from [`case-01-dem-xe-so.vi.md`](../../../docs/story/case-01-dem-xe-so.vi.md)), the current public API of `case-engine` (`src/engine/index.ts`) and the `rewind-and-debrief` requirements. "§6" means script section 6. Engine behavior is defined by `.kiro/specs/case-engine/requirements.md` ("CE-R7.6" means its R7.6); this spec does not restate engine rules. "RD-R5.3" means R5.3 of `.kiro/specs/rewind-and-debrief/requirements.md`. World and UI turn player input into the Actions named here and render what the named Selectors return.

**IDs.** A criterion's ID is `R<requirement>.<item>`. IDs are stable: new criteria are appended; a removed criterion is marked "withdrawn". Dependencies on other specs are named `CE-M8` and so on (see "Dependencies on other specs").

**Out of scope.** Everything shown or played from the ACT3_Handoff on belongs to the `rewind-and-debrief` spec: the SCARE_05 rewind effect, the Flashback room state (23:15), Beats 1–4, the Phone_Actions and the Final_Choice, the Consequence, ACT4 debrief, the PNG Rule Card, news links and the ACT4 Restart_Actions. This spec keeps the Reconstruct_Action, the release of the controls and the removal of its own HUD, board and effects at the handoff (R1.6, R1.9), the Shared_Pause_Component that `rewind-and-debrief` opens in ACT3, and the shared Presentation_Contract (Requirement 29). Also out of scope: engine rules and Selectors (owned by `case-engine`), recorded voice acting, touch controls, accounts, backend, online AI, deployment (CD).

## Glossary

- **Game**: The browser application built from this repository and loaded in a desktop browser.
- **Engine**, **Engine_Store**, **Composition_Root**, **Action**, **Selector**, **Unavailable_Result**, **Engine_Event**, **Run_Identity**, **Phase**, **Preferences**, **Reduce_Effects**, **Language**, **Text_Key**, **Locale_Text**, **Presentation_Effect**, **TRAP_01**, **Transfer_Button**, **Close_Verify**, **Officer_Finding**, **Leaflet_Read**, **Deduction_Board**, **Conclusion_Chain**, **Wrong_Combination**, **Reconstruct_Action**, **Restart_Confirmation**, **Pause_Menu**, **Coming_Soon_Notice**, **Notebook**, **Clue_Card**, **Stage**: As defined in the `case-engine` requirements glossary.
- **ACT3_Presentation**: As defined in the `rewind-and-debrief` requirements glossary.
- **World**: `src/world`. Renders the Room with React Three Fiber, owns the Camera, movement, collision and which Interaction_Point is the Target.
- **UI**: `src/ui`. Renders the Phase_Screens, the HUD and the Overlays as DOM elements.
- **Player**: The person playing the Game with keyboard and mouse.
- **Room**: Ms. Lan's living room in the Present state (23:40) of §5, built from simple box and plane shapes, about 5 m × 6 m.
- **Desk**: The single desk in the Room, with two zones: the Notebook_Zone and the Laptop_Zone. OBJ_02 sits underneath (D-1).
- **Notebook_Zone**: The part of the Desk that holds OBJ_01, called "Main desk" in the EN script and "Mặt bàn chính" in the VI script (§6).
- **Laptop_Zone**: The part of the Desk that holds OBJ_04, called "Work desk" in the EN script and "Bàn làm việc" in the VI script (§6).
- **Camera**: The first-person view of the Player in the Room, at a fixed eye height.
- **Spawn_Point**: The Camera position and direction set when the Player enters the Room from CASE_BRIEFING: just inside the door, facing the Desk.
- **Scripted_Camera_Move**: A Camera movement the World plays by itself with no Player input, such as the §4 transition into the Room.
- **Pointer_Lock**: The browser Pointer Lock state of the Lock_Target.
- **Lock_Target**: The one DOM element on which the Game requests Pointer_Lock.
- **Click_To_Continue**: The DOM prompt with a "Click to continue" button that the UI shows while the Player is in Room_Mode without Pointer_Lock (§3).
- **Overlay**: A 2D screen opened over the Room in ACT1 or ACT2: an Object_Screen, the Notebook, the Deduction_Board or the Pause_Menu (including the Restart_Confirmation dialog).
- **Phase_Screen**: The full-screen 2D screen of START_MENU, CASE_SELECT or CASE_BRIEFING.
- **Room_Mode**: The state in which `getPhase` returns ACT1, no Overlay is open, the Pause_Menu is not shown (`pauseOpen` is false), and no screen transition (such as the §4 transition of R6.4) or Scripted_Camera_Move is playing.
- **Controls_Active**: The state in which the Game is in Room_Mode and the browser has confirmed Pointer_Lock: the latest pointer lock change event reported the Lock_Target as the locked element. Movement and mouse look are accepted only in this state.
- **Interaction_Point**: One of OBJ_01–OBJ_06 placed in the Room (§6).
- **Interaction_Range**: 2.0 m, measured from the Camera to the nearest point of an Interaction_Point's interaction volume.
- **Target**: The Interaction_Point hit first by a ray from the screen center within Interaction_Range, with no Room geometry in front of it.
- **Label_Bar**: The center-screen label `[Object name • E: action]` of §3 for the current Target.
- **Object_Screen**: The 2D evidence panel opened with E on OBJ_01–OBJ_05: the OBJ_01 close-up, the OBJ_02 wastebasket, the OBJ_03 cabinet, the OBJ_04 laptop, the OBJ_05 phone.
- **Image_Magnifier**: The inspection tool of the laptop tab 2 and the phone thread 2 (§6) that shows an enlarged view of the area under the mouse pointer and lets the Player mark an anomaly by click (Requirement 28).
- **Collision_Set**: The axis-aligned boxes the Player cannot enter: the Room bounds (walls) and the Desk box (tech.md first milestone).
- **HUD**: The top-left, top-right and bottom bars of §3, plus the center crosshair, the Label_Bar, the Clue_Notice and the hint panel.
- **Clue_Notice**: A short HUD notice showing the title of a clue just collected.
- **Scare_Effect**: The visual and audio Presentation_Effect of SCARE_01, SCARE_02, SCARE_03 or SCARE_04 (§8).
- **Pressure_State**: The one display-only value that says whether the red border (vignette) and the heartbeat sound are on and gives their shared pulse rhythm. Both effects render only from the Pressure_State.
- **Effect_Layer**: The DOM layer that draws screen-wide Presentation_Effects: film grain, vignette, the red border and glitch.
- **Top_Layer**: The DOM layer above every other layer, which holds the Pause_Menu and the Restart_Confirmation dialog.
- **Shared_Pause_Component**: The Pause_Menu with its Restart_Confirmation dialog, built once by this spec and opened by the HUD Pause button in ACT1 and ACT2 and by the `rewind-and-debrief` screens in ACT3.
- **Evidence_Text**: Text the Player reads to investigate: Object_Screen contents, chat messages, tool results, Clue_Card and Conclusion text, the HUD objective and open question, and hint text.
- **UI_Text_Key**: A Text_Key for player-facing text that World or UI show without an Engine Selector (labels, buttons, object names, Object_Screen contents, chat messages). The Engine's Required_Key_Set does not contain UI_Text_Keys.
- **Evidence_Marks_Selector**: The read-only Engine Selector `getEvidenceMarks` of dependency CE-M8 (case-engine Requirement 21) that returns the recorded tab 2 anomalies, Officer_Findings and Leaflet_Read of the current Run in ACT1, and one fixed Unavailable_Result (`null`) outside ACT1.
- **Interaction_Channel**: The display-only interface the Composition_Root creates and passes to both World and UI, through which they share the Target, which Overlay is open, the Pointer_Lock status and the Presentation_Contract.
- **Presentation_Contract**: The display-only part of the Interaction_Channel that this spec and `rewind-and-debrief` share: `pauseOpen`, `pressure` and `presentationStep` (Requirement 29). It is not Engine state.
- **ACT3_Handoff**: The first render in which `getPhase` returns ACT3 after the Reconstruct press. From that render on, `rewind-and-debrief` owns everything shown and played (R1.6).
- **Static_Build**: The `dist/` folder produced by `npm run build`.
- **E2E_Suite**: The Playwright tests in `tests/e2e`, which open the Static_Build in Chromium as a Player.

## Requirements

### Requirement 1: Scope boundary at Reconstruct

**User Story:** As the owner of the later `rewind-and-debrief` spec, I want this spec to stop exactly at the Reconstruct press, so that the two specs do not overlap.

#### Acceptance Criteria

1. WHEN the Player presses the Reconstruct_Action on the Deduction_Board, THE UI SHALL dispatch `pressReconstruct()` once per press.
2. WHEN `getPhase` returns ACT3 or ACT4, THE World SHALL ignore movement, mouse look and E, and THE Game SHALL release Pointer_Lock.
3. *withdrawn:* the ACT3/ACT4 placeholder is replaced by the ACT3_Handoff of R1.6 and R1.7; `rewind-and-debrief` supplies the ACT3 and ACT4 screens.
4. THE Game SHALL leave the presentation of SCARE_05 to the `rewind-and-debrief` spec.
5. *withdrawn:* this spec starts no SCARE_05 effect (R1.4), so it has none to stop; R1.9 and R3.10 stop what this spec did start.
6. WHEN `getPhase` changes from ACT2 to ACT3, THE UI SHALL remove the Deduction_Board, the Reconstruct_Action, the HUD and Click_To_Continue in that same render, and THE Game SHALL release Pointer_Lock and leave the controls inactive under R1.2 (ACT3_Handoff).
7. WHILE `getPhase` returns ACT3 or ACT4, THE Composition_Root SHALL render the screens that `rewind-and-debrief` supplies, and THE UI of this spec SHALL show only the Shared_Pause_Component, and only while a `rewind-and-debrief` screen has it open.
8. THE UI SHALL provide the Shared_Pause_Component with the controls and behavior of Requirement 22, openable in ACT1 and ACT2 by the Pause button of R12.3 and in ACT3 by a `rewind-and-debrief` screen.
9. WHEN `getPhase` changes from ACT2 to ACT3, THE World and THE UI of this spec SHALL stop every Presentation_Effect and sound that this spec started, before the first `rewind-and-debrief` screen is shown.

### Requirement 2: Composition and module boundaries

**User Story:** As a developer, I want World and UI to share one store and stay independent of each other, so that each rule lives in the Engine and each layer can be built separately.

#### Acceptance Criteria

1. THE Composition_Root SHALL create one Engine_Store through `composeApp` and pass that same instance to World and UI.
2. THE Composition_Root SHALL create one Interaction_Channel and pass that same instance to World and UI.
3. THE World production source SHALL import no module from `src/ui`, `src/app`, `src/cases` or `src/locales`, and THE UI production source SHALL import no module from `src/world` or `src/app`.
4. WHEN `npm run lint` runs, THE lint configuration SHALL report an error for each import that breaks R2.3, while test files may import across these folders.
5. THE World SHALL receive player-facing text only as values passed in by the Composition_Root.
6. THE Composition_Root SHALL mount the World canvas layer, the Effect_Layer, the HUD layer, the Overlay layer and the Top_Layer as separate DOM layers in that fixed stacking order from bottom to top.
7. IF `composeApp` returns `ok: false`, THEN THE Game SHALL show the existing validation error screen and render no World and no UI.

### Requirement 3: Engine as the single source of run state

**User Story:** As a developer, I want World and UI to hold only display state, so that clue counts, conclusions and hints have one owner.

#### Acceptance Criteria

1. THE World and THE UI SHALL read run facts only through the Selectors exported by `src/engine/index.ts` and change them only by dispatching Actions through the shared Engine_Store.
2. THE World SHALL own which Interaction_Point is the Target, and THE Engine SHALL own which clues are collected.
3. THE UI SHALL show the clue counter, the Notebook cards, the solved Conclusions, the Reconstruct_Action availability and the current Hint only from `getHudHeader`, `getNotebook`, `getSolvedConclusionCards`, `getConclusionChain`, `getReconstruct` and `getCurrentHint`.
4. THE World and THE UI SHALL keep camera position, hover, open Overlay, animation and audio state as display-only state outside the Engine.
5. WHEN `getRunIdentity` changes, THE World SHALL reset the Room, the Camera and every display-only state to their values for a new Run, and THE UI SHALL close every Overlay.
6. THE World and THE UI SHALL play each Engine_Event at most once, identified by its `id` (`runId`, `seq`).
7. WHEN a delayed Presentation_Effect started from an Engine_Event becomes due and the event's `runId` equals `getRunIdentity` of the current state, THE World and THE UI SHALL play the effect (CE-R18.10).
8. THE World and THE UI SHALL read state through a hook built on `useSyncExternalStore` with the Engine_Store's `subscribe` and `getState`, so that a dispatch that changes nothing causes no re-render.
9. IF a delayed Presentation_Effect started from an Engine_Event becomes due and the event's `runId` differs from `getRunIdentity` of the current state, THEN THE World and THE UI SHALL discard the effect with no visible output, no sound, no log entry and no state change (CE-R18.10).
10. WHEN `getRunIdentity` changes, THE World and THE UI SHALL stop, within 100 ms, every Presentation_Effect and sound started in the previous Run, including the Scare_Effects, the effects driven by the Pressure_State and every pending delayed effect.
11. THE UI SHALL read the recorded tab 2 anomalies, Officer_Findings and Leaflet_Read only through the Evidence_Marks_Selector (dependency CE-M8), and from no field of the Engine run state.

### Requirement 4: Start menu and Preferences

**User Story:** As a Player, I want to choose my language and effect level before I start, so that the whole run suits me.

#### Acceptance Criteria

1. WHILE `getPhase` returns START_MENU, THE UI SHALL show a VI / EN language choice, a Reduce effects switch and a Start button (§2).
2. WHEN the Player picks a Language, THE UI SHALL dispatch `setLanguage` with that Language and render all visible text in that Language.
3. WHEN the Player toggles Reduce effects, THE UI SHALL dispatch `setReduceEffects` with the new value.
4. WHEN the Player presses Start by click or by Enter, THE UI SHALL dispatch `startGame()`.
5. THE UI SHALL show the Language and Reduce effects controls with the values returned by `getPreferences`.
6. THE Game SHALL start audio playback only after the first click or key press of the Player in the Session.

### Requirement 5: Case select

**User Story:** As a Player, I want to see the case board and enter Case #01 without searching, so that I can start right away.

#### Acceptance Criteria

1. WHILE `getPhase` returns CASE_SELECT, THE UI SHALL list the entries of `getCaseCatalog` in their returned order, each with its title Text_Key and a visible marker for its Case_Status.
2. WHEN CASE_SELECT is shown, THE UI SHALL list Case #01 first and give its entry keyboard focus.
3. WHEN the Player selects an entry by click or by Enter, THE UI SHALL dispatch `selectCase` with that entry's `caseId`.
4. WHILE `getComingSoonNotice` returns a Text_Key, THE UI SHALL show the Coming_Soon_Notice with a close button.
5. WHEN the Player presses the Coming_Soon_Notice close button or Esc while the notice is shown, THE UI SHALL dispatch `dismissComingSoonNotice()`.

### Requirement 6: Case briefing

**User Story:** As a Player, I want to hear why Minh is calling before I enter the room, so that I know what I am looking for.

#### Acceptance Criteria

1. WHILE `getPhase` returns CASE_BRIEFING, THE UI SHALL show the §4 intake scene: a dark overlay, a pulsing call waveform, Minh as the caller and Minh's dialogue of §4 as text, with EN showing the approximate USD amount next to 300 million VND.
2. WHILE `getPhase` returns CASE_BRIEFING, THE Game SHALL play a call sound with rain in the background, with no recorded voice (see D-3).
3. WHEN the Player presses "Accept the case & Go to the scene" by click or by Enter, THE UI SHALL dispatch `acceptCase()`.
4. WHEN `getPhase` changes from CASE_BRIEFING to ACT1, THE Game SHALL play the §4 transition (fade to black, door lock click, rain) and then show the Room from the Spawn_Point.
5. WHILE the §4 transition plays, THE World SHALL ignore movement, mouse look and E.

### Requirement 7: The block-built room (Present state)

**User Story:** As a Player, I want to step into a room that shows the aftermath at once, so that the scene sets the question before I touch anything.

#### Acceptance Criteria

1. THE World SHALL build the Room, its door, furniture and Interaction_Points from box, plane and other primitive shapes, with no external model asset in the first milestone.
2. WHILE `getPhase` returns ACT1 or ACT2, THE World SHALL show the Present state of §5: cold blue-grey lighting with dark corners, the chair pushed over to one side, the passbook torn and scattered on the Desk, the laptop screen showing red text, the phone lying face down with a lit screen, and rain with lightning outside the window.
3. WHEN `getPhase` changes from CASE_BRIEFING to ACT1, THE World SHALL place the Camera at the Spawn_Point, from which the torn passbook, the red laptop screen and the phone are in view (§6).
4. THE World SHALL place each Interaction_Point at its §6 location: OBJ_01 in the Notebook_Zone of the Desk, OBJ_02 under the Desk, OBJ_03 on the wooden cabinet, OBJ_04 in the Laptop_Zone of the Desk, OBJ_05 on the side shelf, OBJ_06 on a wall.
5. WHERE an external asset is added, THE repository SHALL record its source URL and license in an asset credits file, and the license SHALL be CC0 or another license that allows use in a public open-source repository.
6. WHEN `getPhase` changes from ACT2 to ACT1, THE World SHALL keep the Camera at the position and direction it had when the Deduction_Board opened.

### Requirement 8: Movement, look and collision

**User Story:** As a Player, I want to walk and look around with WASD and the mouse, so that I can reach every object in the room.

#### Acceptance Criteria

1. WHILE Controls_Active, WHEN the Player holds W, A, S or D (matched by physical key position), THE World SHALL move the Camera forward, left, back or right relative to the Camera's horizontal direction at a fixed walking speed between 1.5 m/s and 2.5 m/s set in the design.
2. THE World SHALL move the Camera by the same distance for the same held time at any frame rate, and diagonally at the same speed as straight.
3. WHILE Controls_Active, WHEN the mouse moves, THE World SHALL turn the Camera, with vertical look limited to 85° above or below horizontal.
4. THE World SHALL keep the Player's body circle outside every box of the Collision_Set, and SHALL slide the Player along a box face when the Player walks at an angle into that one face.
5. THE World SHALL use the Room bounds and the Desk box as the only Collision_Set boxes and SHALL use no physics library.
6. WHEN Controls_Active ends for any reason, including the window losing focus, THE World SHALL stop all movement and mouse look and treat every movement key as released.
7. WHILE Controls_Active is not held, THE World SHALL change the Camera position and direction only through a Scripted_Camera_Move, and SHALL apply no movement key and no mouse movement to the Camera.
8. *withdrawn:* a corner where two Collision_Set box faces meet may stop the Player (D-9); R8.4 still keeps the body circle outside every box.

### Requirement 9: Pointer Lock

**User Story:** As a Player, I want the mouse to control the camera in the room and to be free on 2D screens, so that I can both look around and read and click.

#### Acceptance Criteria

1. WHILE the Game is in Room_Mode and does not hold Pointer_Lock, THE UI SHALL show Click_To_Continue and THE World SHALL accept no movement and no mouse look.
2. WHEN the Player clicks Click_To_Continue, THE Game SHALL request Pointer_Lock on the Lock_Target.
3. THE Game SHALL request Pointer_Lock only from a Player click on Click_To_Continue or on the Lock_Target in Room_Mode, or from a Player click on the X button of the last open Overlay or on Resume of the Pause_Menu when that click closes the last open Overlay and returns the Game to Room_Mode (R9.5); any other click SHALL request no Pointer_Lock, including a click on Overlay content, on the HUD or on a Phase_Screen, a close by key (R9.10), the closing of the Pause_Menu above another Overlay, and Resume in ACT3.
4. WHEN an Overlay opens, THE Game SHALL release Pointer_Lock, show the mouse cursor and stop movement (§3).
5. WHEN the Player clicks the X button of the last open Overlay, or clicks Resume or X on the Pause_Menu, and that click closes the last open Overlay and returns the Game to Room_Mode, THE Game SHALL request Pointer_Lock from that click, and SHALL return to Controls_Active only under R9.11.
6. IF the browser does not grant Pointer_Lock after a request, THEN THE UI SHALL show Click_To_Continue and THE Game SHALL show no error message.
7. WHEN Pointer_Lock is lost in Room_Mode by Esc, a window switch or any browser action, THE UI SHALL show Click_To_Continue and the Pause button (§3).
8. WHEN the browser reports that Pointer_Lock is held in Room_Mode, THE UI SHALL hide Click_To_Continue and show the crosshair.
9. WHERE Drei `PointerLockControls` is used, THE World SHALL scope its click-to-lock binding with the `selector` prop to the Click_To_Continue button and the Lock_Target, not the whole document (tech.md).
10. WHEN the Player closes the last open Overlay with Esc, or closes the Notebook with Tab, THE Game SHALL request no Pointer_Lock and return to Room_Mode without Pointer_Lock, and THE UI SHALL show Click_To_Continue (D-8). WHEN a click on X or Resume closes the Pause_Menu while another Overlay stays open, THE Game SHALL request no Pointer_Lock and keep that Overlay open. WHEN the Pause_Menu closes in ACT3, THE Game SHALL request no Pointer_Lock (R1.2).
11. WHILE the Game is in Room_Mode, THE World SHALL accept movement and mouse look only after a pointer lock change event has reported the Lock_Target as the locked element, and only until a later pointer lock change event reports another element or none.
12. IF the browser reports Pointer_Lock granted when the Player is not in the Room_Mode of the current Run and Phase (an Overlay, the Pause_Menu, a Phase_Screen or a transition is shown, or the Run or the Phase changed since the request), THEN THE World SHALL release Pointer_Lock at once and enable no movement and no mouse look.

### Requirement 10: Targeting and the Label_Bar

**User Story:** As a Player, I want to see which object I am pointing at and what E will do, so that I know what I can interact with.

#### Acceptance Criteria

1. WHILE Controls_Active, THE World SHALL compute the Target each frame and publish it on the Interaction_Channel, and SHALL publish no Target outside Controls_Active.
2. WHILE a Target exists, THE UI SHALL show the Label_Bar with the Target's name and E action in the current Language, and THE World SHALL mark the Target visibly in the Room.
3. WHILE no Target exists, THE UI SHALL hide the Label_Bar.
4. WHEN the Player presses E while Controls_Active and a Target exists, THE UI SHALL open the Target's Object_Screen, or the Deduction_Board for OBJ_06, and dispatch the opening Action of the Target in the table below.
5. WHEN the Player presses E while Controls_Active and no Target exists, THE Game SHALL leave the Engine state and the open Overlays unchanged.
6. WHEN the Player, starting at the Spawn_Point, holds W with no mouse movement until the Desk stops the Player, THE World SHALL make OBJ_01 the Target.

| Target | E opens | Opening Action |
|---|---|---|
| OBJ_01 | OBJ_01 close-up | `openObj01Closeup()` |
| OBJ_02 | Wastebasket screen | none |
| OBJ_03 | Cabinet screen | `examineObj03()` |
| OBJ_04 | Laptop screen | none |
| OBJ_05 | Phone screen | `openPhone()` |
| OBJ_06 | Deduction_Board | `openDeductionBoard()` |

### Requirement 11: Overlays and keyboard safety

**User Story:** As a Player, I want every 2D screen to close by key and by button and keys never to trigger the wrong thing, so that I stay in control.

#### Acceptance Criteria

1. THE UI SHALL give every Overlay a visible X close button and close the Overlay on Esc (§3).
2. WHEN the Player closes the OBJ_01 close-up, THE UI SHALL dispatch `closeObj01Closeup()`.
3. WHEN the Player closes the Deduction_Board by X or Esc, THE UI SHALL dispatch `closeDeductionBoard()`, and THE UI SHALL show the Deduction_Board exactly while `getPhase` returns ACT2.
4. THE UI SHALL keep at most one Overlay open at a time, except that the Pause_Menu opens above an open Overlay and closing the Pause_Menu returns to that Overlay.
5. WHILE an Overlay is open, THE Game SHALL ignore W, A, S, D, E, Tab, Q and H as room controls, except Tab closing the Notebook and H on the Deduction_Board (R21.1).
6. WHEN an Overlay opens, THE UI SHALL move keyboard focus into the Overlay onto a control that ends no trap, transfers no money and records no choice.
7. WHILE an Object_Screen is open, THE UI SHALL activate a button only by click or by Enter or Space on the focused button, so that E activates no button.
8. WHILE the Restart_Confirmation dialog is shown, THE UI SHALL treat Esc as Cancel.
9. WHILE an Object_Screen is open, THE UI SHALL keep the clue counter, the Clue_Notice and the Pause button visible and uncovered by the Object_Screen, and SHALL open the Pause_Menu when the Player clicks the Pause button.
10. THE UI SHALL show the Pause_Menu and the Restart_Confirmation dialog in the Top_Layer, above every Object_Screen, every other Overlay and the Effect_Layer.

### Requirement 12: HUD

**User Story:** As a Player, I want the HUD to show the case, place, progress, objective and time, so that I know where I stand.

#### Acceptance Criteria

1. WHILE `getHudHeader` returns a value, THE UI SHALL show at top left the case title, the location and the clue counter filled with `cluesFound` and `cluesTotal`.
2. WHILE `getStage` returns a value in ACT1 or ACT2, THE UI SHALL show at top left the objective and open question of the current Stage.
3. WHILE `getClockLabel` returns a value in ACT1 or ACT2, THE UI SHALL show the clock label and the Pause button (`II`) at top right.
4. WHILE `getPhase` returns ACT1 or ACT2, THE UI SHALL show the bottom bar `Tab: Notebook | Q: Deduction board | H: Assistant (Hints)` in the current Language.
5. WHILE Controls_Active, THE UI SHALL show a crosshair at the screen center.
6. WHEN the Engine_Store delivers a `CLUE_COLLECTED` event, THE UI SHALL show a Clue_Notice with that clue's title for 3 s.

### Requirement 13: Notebook

**User Story:** As a Player, I want to review the clue cards I have collected, so that I can plan which ones to connect.

#### Acceptance Criteria

1. WHEN the Player presses Tab in Room_Mode, THE UI SHALL open the Notebook and keep browser focus navigation from acting on that key press.
2. WHILE the Notebook is open, THE UI SHALL list the cards of `getNotebook` in their returned order, each with its title and summary.
3. WHILE `getNotebook` returns no card, THE UI SHALL show an empty-notebook message in the Notebook.
4. WHEN the Player presses Tab, Esc or X while the Notebook is open, THE UI SHALL close the Notebook.
5. WHEN a Tab press opens the Notebook, THE UI SHALL keep the Notebook open until a later, separate Tab press, Esc or X, treating auto-repeat key events of the opening press as part of that press.

### Requirement 14: OBJ_01 close-up (passbook and notebook)

**User Story:** As a Player, I want to read Ms. Lan's passbook and notebook up close, so that I collect the first clue and learn the phone passcode.

#### Acceptance Criteria

1. WHILE the OBJ_01 close-up is open, THE UI SHALL show the torn passbook with the 300,000,000 VND early-withdrawal settlement, the three dated notebook entries and the sticky note with the PIN and its line about Minh's birthday, worded from §6.
2. WHEN the OBJ_01 close-up is opened for the first time in a Run, THE Game SHALL show exactly one Clue_Notice for CLUE_01 and the clue counter SHALL read 1 more than before.
3. WHEN the OBJ_01 close-up is opened again in the same Run, THE Game SHALL show no Clue_Notice and leave the clue counter unchanged.
4. WHEN the Player closes the OBJ_01 close-up by X or Esc, THE Game SHALL return to Room_Mode, requesting Pointer_Lock under R9.5 for X and showing Click_To_Continue under R9.10 for Esc.

### Requirement 15: OBJ_02 wastebasket

**User Story:** As a Player, I want to search the wastebasket, so that I find the loan note and, if I choose, the police leaflet.

#### Acceptance Criteria

1. WHILE the wastebasket screen is open, THE UI SHALL show the crumpled ward police leaflet and the handwritten loan note of §6.
2. WHEN the Player picks up the loan note, THE UI SHALL show the loan note text of §6 and dispatch `pickUpLoanNote()`.
3. WHEN the Player unfolds the leaflet, THE UI SHALL show the leaflet text and dispatch `readLeaflet()`.
4. THE UI SHALL let the Player close the wastebasket screen without unfolding the leaflet.
5. WHEN the Player opens the wastebasket screen while the Evidence_Marks_Selector reports Leaflet_Read, THE UI SHALL show the leaflet unfolded with its text.

### Requirement 16: OBJ_03 cabinet

**User Story:** As a Player, I want to examine the photo frame and bills, so that I see the family pressure and the secrecy note.

#### Acceptance Criteria

1. WHILE the cabinet screen is open, THE UI SHALL show the photo of Ms. Lan with Minh, the roof repair notice, the household bills and the copied note "Keep this absolutely confidential from your family", worded from §6.

### Requirement 17: OBJ_04 laptop

**User Story:** As a Player, I want to check the exchange's domain and inspect the expert's photo, so that I find signs the site and the expert are fake.

#### Acceptance Criteria

1. WHILE the laptop screen is open, THE UI SHALL show two browser tabs and a toolbar with `[Check Domain]` and `[Image Magnifier]` (§6).
2. WHILE tab 1 is shown, THE UI SHALL show the fake candlestick chart, the red "SYSTEM ERROR" dialog and the address `https://vn-protrade-vip99.example/withdraw` of §6.
3. WHEN the Player uses `[Check Domain]` on the tab 1 address, THE UI SHALL dispatch `checkDomain()` and show the §6 result: registered 11 days ago, anonymous foreign server, not on the list of licensed financial services, with the note that these are warning signs to verify.
4. WHILE tab 2 is shown, THE UI SHALL show the "Master Quang" photo with the certificate and the "Guaranteed 20% profit per day" ad.
5. WHILE the Image Magnifier is active on tab 2, THE UI SHALL show an enlarged view of the area under the mouse pointer.
6. WHEN the Player clicks the six-finger hand or the distorted certificate text with the Image Magnifier, THE UI SHALL dispatch `markTab2Anomaly` with `SIX_FINGER` or `CERT_TEXT`.
7. WHEN the Player clicks an area of the photo outside both anomalies, THE UI SHALL dispatch no Action.
8. WHILE the laptop screen is open, THE UI SHALL show each tab 2 anomaly as found once the Evidence_Marks_Selector lists it, and the Check Domain result as found once `getCollectedClues` contains CLUE_04 (D-13).
9. WHEN the Player closes and reopens the laptop screen in the same Run, THE UI SHALL show each tab 2 anomaly and the Check Domain result recorded before the close as found, read from the Evidence_Marks_Selector and `getCollectedClues` (D-13).

### Requirement 18: OBJ_05 phone lock screen

**User Story:** As a Player, I want to unlock the phone with the passcode I found, so that I can read Ms. Lan's messages.

#### Acceptance Criteria

1. WHILE the phone screen is open and `isPhoneLocked` returns true, THE UI SHALL show the lock screen with "12 missed calls from Minh (Son)" (§6), a four-digit PIN entry usable by digit keys and by clicks, and the message of `getFindPasscodeMessage` while it returns a Text_Key.
2. WHEN the Player completes a four-digit PIN, THE UI SHALL dispatch `submitPin` with the entered digits and clear the entry.
3. WHEN a submitted PIN leaves `isPhoneLocked` true, THE UI SHALL shake the lock screen, or show the R23.14 highlight with Reduce effects on, and show the message of `getWrongPasscodeMessage`, on every wrong submission.
4. WHEN `isPhoneLocked` becomes false, THE UI SHALL show the Messages app with thread 1 ("REAL-WORLD INVESTMENT VIP CLUB (48 members)") and thread 2 ("Lt. Col. Hung — Department for Recovery of Frozen Capital").
5. THE UI SHALL accept PIN entries with no attempt limit and no waiting time between attempts.

### Requirement 19: OBJ_05 threads and TRAP_01

**User Story:** As a Player reading the fake officer's messages, I want to feel the pressure without anything deciding for me, so that I learn how the urgency trap works.

#### Acceptance Criteria

1. WHEN the Player opens thread 1 or thread 2, THE UI SHALL dispatch `openThread` with that thread number.
2. WHILE thread 1 is shown, THE UI SHALL show the group messages of §6 and an `[Account Check / X-Ray]` tool enabled exactly while `getThread1View` returns `xRayEnabled: true`.
3. WHEN the Player uses X-Ray on the thread 1 members, THE UI SHALL dispatch `xrayThread1()` and show the §6 result (46/48 accounts created within one week, avatars with AI traits, messages exactly 3 seconds apart).
4. WHILE thread 2 is shown and `getThread2View` returns `floodVisible: true`, THE UI SHALL show the §6 pop-up message flood over the thread, a red screen border, a fast heartbeat sound and the flashing `[TRANSFER 20,000,000 VND NOW]` Transfer_Button, with no countdown.
5. WHEN the Player clicks the Transfer_Button, THE UI SHALL dispatch `pressTransfer()`.
6. WHILE `getThread2View` returns `warningVisible: true`, THE UI SHALL show the warning text of `warningKey` with a close button that dispatches `closeWarning()`.
7. WHILE `getThread2View` returns `closeVerifyAvailable: true`, THE UI SHALL show the `[Close / Verify]` button, which dispatches `closeVerify()`.
8. WHILE `getThread2View` returns `messagesReadable: true`, THE UI SHALL show the "Lt. Col. Hung" messages and ID photo of §6 unobstructed.
9. WHILE `getThread2View` returns `officerMarkingEnabled: true`, WHEN the Player clicks the rank insignia, the name plate or the receiving account with the Image Magnifier, THE UI SHALL dispatch `markOfficerFinding` with `INSIGNIA`, `NAMEPLATE` or `ACCOUNT`.
10. WHEN the TRAP_01 message flood appears or a flood message arrives, THE UI SHALL keep keyboard focus off the Transfer_Button, leaving focus on the control that held it or on a control that ends no trap and transfers no money (§6).
11. WHILE the phone screen is open, THE UI SHALL show each Officer_Finding as marked once the Evidence_Marks_Selector lists it.
12. WHILE `getThread2View` returns `officerMarkingEnabled: false`, WHEN the Player clicks the rank insignia, the name plate or the receiving account with the Image Magnifier, THE UI SHALL dispatch no `markOfficerFinding`.
13. WHILE the Transfer_Button is shown, THE UI SHALL keep the Transfer_Button and every other phone screen control reachable by Tab and Shift+Tab, with the Transfer_Button after `[Close / Verify]` in the focus order.
14. WHEN the Player opens thread 1 while `getCollectedClues` contains CLUE_06, THE UI SHALL show the X-Ray result of R19.3 (D-13).

### Requirement 20: Deduction_Board and Reconstruct

**User Story:** As a Player, I want to connect clue cards into conclusions and then reconstruct the case, so that I see the whole scheme before I relive it.

#### Acceptance Criteria

1. WHEN the Player presses Q in Room_Mode, THE UI SHALL dispatch `openDeductionBoard()`.
2. WHILE the Deduction_Board is shown, THE UI SHALL show the cards of `getNotebook` and the cards of `getSolvedConclusionCards`, each Conclusion with its heading and text.
3. WHEN the Player clicks a collected card, THE UI SHALL toggle that card's selection and draw a red string between the selected cards.
4. WHEN the Player presses Combine, THE UI SHALL dispatch `submitCombination` with the selected clue IDs and clear the selection.
5. WHEN a dispatched Combination raises `getSolvedCount`, THE UI SHALL show the new Conclusion; WHEN it raises `getWrongCombinationCount` without raising `getSolvedCount`, THE UI SHALL show a neutral message that the cards form no conclusion; WHEN it changes neither, THE UI SHALL show a neutral message that nothing was formed.
6. WHILE `getConclusionChain` returns a value, THE UI SHALL show the three Conclusions as one chain in the returned order (§7).
7. WHILE `getReconstruct` returns `available: true`, THE UI SHALL show the Reconstruct_Action with the line of `leadLineKey`, and THE UI SHALL show no Reconstruct_Action otherwise.
8. WHILE the Deduction_Board is shown, THE Game SHALL hold no Pointer_Lock.
9. *withdrawn:* scope cut; R20.5 already shows the new Conclusion whenever `getSolvedCount` rises.

### Requirement 21: Assistant hints

**User Story:** As a stuck Player, I want to ask for a hint with H, so that I can continue without being given the answer.

#### Acceptance Criteria

1. WHEN the Player presses H in Room_Mode or while the Deduction_Board is shown, or presses the Assistant button on the Deduction_Board, THE UI SHALL dispatch `requestHint()`.
2. WHILE `getCurrentHint` returns a value, THE UI SHALL show the hint text of its `textKey` in the HUD hint panel.
3. WHILE the Deduction_Board is shown and `getCurrentHint` returns a `PAIR_HIGHLIGHT` or `FULL_HIGHLIGHT` hint, THE UI SHALL mark the hint's `cards` in yellow.
4. WHILE the Deduction_Board is shown and `getCurrentHint` returns a `RECONSTRUCT_POINTER` hint, THE UI SHALL mark the Reconstruct_Action.
5. WHILE `getCurrentHint` returns null, THE UI SHALL show no hint text and no hint marking.

### Requirement 22: Pause_Menu and Restart_Confirmation

**User Story:** As a Player, I want to pause, change my settings and restart the case, so that I never lose my settings or restart by accident.

#### Acceptance Criteria

1. WHEN the Player presses the Pause button in ACT1 or ACT2, THE UI SHALL open the Pause_Menu with Language, Reduce effects, Play this case again, and Resume (§3).
2. WHEN the Player changes Language or Reduce effects in the Pause_Menu, THE UI SHALL dispatch `setLanguage` or `setReduceEffects` and keep the Overlay below the Pause_Menu open.
3. WHEN the Player presses Play this case again, THE UI SHALL dispatch `requestRestart()`.
4. WHILE `getRestartConfirmation` returns true, THE UI SHALL show the Restart_Confirmation dialog, stating that the run's progress will be erased, with Confirm and Cancel.
5. WHEN the Player presses Confirm, THE UI SHALL dispatch `confirmRestart()`; WHEN the Player presses Cancel or Esc, THE UI SHALL dispatch `cancelRestart()`.
6. WHEN the Player presses Resume, X or Esc while the Pause_Menu is open and the Restart_Confirmation dialog is not shown, THE UI SHALL close the Pause_Menu.
7. WHILE the Pause_Menu is open, WHEN the Player changes Language or Reduce effects, THE UI SHALL show the Overlay below the Pause_Menu in the new Language and with the new Reduce effects value on the next render, keeping that Overlay open at the same screen and step and keeping keyboard focus on the changed control (D-15).
8. *withdrawn:* the change now applies at once under R22.7 and R25.2, so nothing waits for the Pause_Menu to close (OQ-7 resolved).

### Requirement 23: Light scares and Reduce effects

**User Story:** As a Player, I want light scares that follow what I do, toned down if I ask, so that the room feels tense without hurting or hiding anything.

#### Acceptance Criteria

1. WHEN the Engine_Store delivers SCARE_01, THE World SHALL flicker the ceiling tube light twice and then keep it dim for the rest of the Run, and THE Game SHALL play a fluorescent buzz and a clock ticking louder (§8).
2. WHEN the Engine_Store delivers SCARE_02, THE World SHALL flash lightning through the window and show a dark shadow behind the curtain that vanishes, and THE Game SHALL play low thunder and a window rattle (§8).
3. WHEN the Engine_Store delivers SCARE_03, THE UI SHALL glitch the laptop screen for 0.3 s with the AI face distorted in red and black, and THE Game SHALL play a short static burst (§8).
4. WHEN the Engine_Store delivers SCARE_04, THE World SHALL darken the Room behind the phone screen, THE UI SHALL pulse the red border with the heartbeat, and 3 s later THE Game SHALL play three knocks on the door, subject to R3.7 and R3.9 (§8).
5. WHERE Reduce_Effects is on, THE World and THE UI SHALL start each Scare_Effect at the same moment as with Reduce_Effects off, replace flicker, lightning flashes and glitches with one gradual brightness or tint change of at least 0.5 s, replace screen and lock-screen shake with a motionless highlight, and play the same sounds.
6. THE World and THE UI SHALL keep every Presentation_Effect at no more than three flashes in any one-second period.
7. THE World and THE UI SHALL start a Scare_Effect in ACT1 and ACT2 only on delivery of its SCARE_01–SCARE_04 Engine_Event, and on no random or elapsed-time trigger.
8. *withdrawn:* a Run change stops every effect of the previous Run under R3.10, so no partial SCARE_04 remains to keep (OQ-8 resolved).
9. *withdrawn:* same reason as R23.8; R3.10 stops the SCARE_04 room darkening and red border pulse on a Run change (OQ-8 resolved).
10. WHEN the Player changes Reduce effects, THE World and THE UI SHALL apply the new value on the next render to every visible and running Presentation_Effect, with no change to Engine run state, the open Overlay, the Camera or keyboard focus.
11. THE World and THE UI SHALL start, pulse and stop the red border (vignette) and the heartbeat sound only from the Pressure_State, so that both are on together, off together and pulse on the same beat.
12. WHERE Reduce_Effects is on, WHILE the TRAP_01 message flood is shown, THE UI SHALL show the red border steady and the Transfer_Button without flashing, and SHALL show each flood message at the same moment as with Reduce_Effects off.
13. WHERE Reduce_Effects is on, THE World SHALL replace the ambient lightning outside the window and every ambient light flicker of the Room with a gradual brightness change of at least 0.5 s, at the same moments as with Reduce_Effects off.
14. WHERE Reduce_Effects is on, WHEN a submitted PIN leaves `isPhoneLocked` true, THE UI SHALL replace the lock-screen shake with a motionless highlight and show the message of `getWrongPasscodeMessage` as with Reduce_Effects off.

### Requirement 24: Readable evidence

**User Story:** As a Player, I want evidence text to stay sharp and readable whatever the effects do, so that I can always investigate.

#### Acceptance Criteria

1. THE UI SHALL render Evidence_Text as DOM text at every viewport size of 1280 × 720 and larger.
2. THE UI SHALL draw film grain, glitch, vignette and red border layers below the Evidence_Text of an open Overlay, except the SCARE_03 laptop glitch of at most 0.3 s.
3. WHEN a Presentation_Effect ends, THE UI SHALL show the Evidence_Text it covered with its full contrast.
4. THE UI SHALL treat the TRAP_01 message flood as Engine state shown per R19.4 and R19.8, not as a Presentation_Effect.
5. THE UI SHALL render Evidence_Text at a font size of at least 16 CSS px at every viewport size of 1280 × 720 and larger.
6. THE UI SHALL render Evidence_Text with a contrast ratio of at least 4.5:1 against its background at every viewport size of 1280 × 720 and larger.

R24.1, R24.5 and R24.6 are independent: Evidence_Text that fails any one of them violates Requirement 24, whether or not the other two hold.

### Requirement 25: VI and EN text

**User Story:** As a Player, I want the whole flow in Vietnamese or English, so that I can play in my language.

#### Acceptance Criteria

1. THE World and THE UI SHALL take every player-facing string from Locale_Text through a Text_Key returned by a Selector or a UI_Text_Key, in the Language of `getPreferences`, except the validation error screen of R2.7.
2. WHEN the Language Preference changes, THE UI and THE World SHALL show all visible text in the new Language on the next render, including the Overlay below an open Pause_Menu, with no change to Engine run state, the open Overlay, the Camera or keyboard focus.
3. THE Locale_Text SHALL hold a non-empty VI entry and a non-empty EN entry for every UI_Text_Key, with no `TODO` marker and no `lorem ipsum` text, checked by an automated test.
4. THE Locale_Text SHALL use the script's wording for every UI_Text_Key whose wording the script gives, VI from the VI script and EN from the EN script.
5. WHEN the Language Preference changes, THE Game SHALL set the `lang` attribute of the HTML document to `vi` or `en`.
6. THE Game SHALL render Vietnamese diacritics with a font that ships in the Static_Build or comes from the operating system.
7. WHERE the script of a Language gives no wording for a UI_Text_Key, THE Locale_Text SHALL hold, for that Language, wording written by the author of that key, checked by R25.3 and not compared with either script.
8. THE Locale_Text SHALL name the Desk zones with one fixed term per zone and Language in every text that names a zone, hint texts included: "Main desk" / "Mặt bàn chính" for the Notebook_Zone and "Work desk" / "Bàn làm việc" for the Laptop_Zone, as in §6, checked by an automated test (D-1, OQ-9).

### Requirement 26: Static build, no network, assets

**User Story:** As a Player, I want the game to load as static files and play offline once loaded, so that it works without accounts or servers.

#### Acceptance Criteria

1. WHEN `npm run build` runs, THE build SHALL produce the Static_Build in `dist/`, playable from a static file server with no backend.
2. WHILE the Game is played from START_MENU to the Reconstruct press, THE Game SHALL send no network request to any origin other than the origin serving the Static_Build.
3. THE Static_Build SHALL contain every font, sound and texture the Game uses.
4. THE World and THE UI SHALL call no online AI service and no remote API.

### Requirement 27: Playwright acceptance journeys

**User Story:** As the integrator, I want browser tests that play the real game, so that each milestone is proven playable from the menu.

#### Acceptance Criteria

1. THE E2E_Suite SHALL open the Static_Build in Chromium at a 1280 × 720 viewport and drive the Game only with keyboard and mouse input, reading only the DOM, the document title and canvas screenshots, with no access to the Engine_Store.
2. THE E2E_Suite SHALL play the first-milestone journey: START_MENU → Start → Case #01 → Accept → Click_To_Continue → hold W until the Label_Bar names OBJ_01 → E → the OBJ_01 close-up shows the PIN note, the counter reads `1/7` and one Clue_Notice appears → close with Esc → Click_To_Continue is shown → click Click_To_Continue → hold S until the Label_Bar hides → hold W until the Label_Bar names OBJ_01 again → reopen OBJ_01 → the counter still reads `1/7` and no new Clue_Notice appears → close with X → Click_To_Continue if shown → hold S and check that the Label_Bar hides.
3. THE E2E_Suite SHALL cover the Esc close path: after an Overlay is closed with Esc, Click_To_Continue is shown, W moves nothing, the Player clicks Click_To_Continue, and W then moves the Camera.
4. WHEN the E2E_Suite covers an open Overlay, THE E2E_Suite SHALL fail the journey if a click on that Overlay's content requests Pointer_Lock, if a close by key requests it, or if a click on X or Resume that leaves another Overlay open requests it; a click on X or Resume that closes the last open Overlay and returns to Room_Mode is the one click that requests it (R9.5).
5. THE E2E_Suite SHALL play the full investigation in one journey: all seven clues through their Object_Screens, the phone PIN including one wrong PIN, TRAP_01 handled with `[Close / Verify]` and no Transfer_Button click, all three Conclusions on the Deduction_Board including one Wrong_Combination, and the Reconstruct press, ending at the ACT3_Handoff, observed as the Deduction_Board, the Reconstruct_Action and the HUD bottom bar gone from the DOM and no Pointer_Lock held. The journey stops at that marker and checks nothing shown or played by `rewind-and-debrief`; its journeys continue from the same marker (RD-R22.1).
6. THE E2E_Suite SHALL play the first-milestone journey once in VI and once in EN, checking the visible text against the Locale_Text of that Language.
7. THE E2E_Suite SHALL check that, with Reduce effects on, SCARE_01 still occurs at the first OBJ_01 close, observed through the DOM or a canvas screenshot.
8. THE E2E_Suite SHALL record every network request of a journey and fail if any request goes to an origin other than the Static_Build's origin.
9. WHEN the E2E_Suite checks keyboard focus after the TRAP_01 flood appears, THE E2E_Suite SHALL fail the journey if the Transfer_Button holds keyboard focus, if pressing E or Enter with the default focus dispatches a transfer, or if Tab from the default focus does not reach the Transfer_Button after `[Close / Verify]`.
10. WHEN the E2E_Suite covers an open Overlay, THE E2E_Suite SHALL fail the journey if Esc or X leaves that Overlay open.
11. THE E2E_Suite SHALL play, as a journey separate from R27.5 and starting at START_MENU, TRAP_01 with one Transfer_Button click: unlock the phone with the PIN from OBJ_01, open thread 2, click the Transfer_Button once, check that the warning text is shown, close the warning, press `[Close / Verify]`, mark one Officer_Finding with the Image_Magnifier and check that a Clue_Notice for CLUE_07 appears.

### Requirement 28: Image_Magnifier interaction

**User Story:** As a Player, I want to see how to turn the magnifier on and off and when it is on, so that I can inspect the photos on the laptop and the phone without guessing.

#### Acceptance Criteria

1. WHILE the laptop screen shows tab 2, or the phone screen shows thread 2 and `getThread2View` returns `messagesReadable: true`, THE UI SHALL show the `[Image Magnifier]` toolbar button labeled with its key M.
2. WHEN the Player clicks the `[Image Magnifier]` button, or presses M (matched by physical key position) while the button is shown, THE UI SHALL turn the Image_Magnifier on.
3. WHILE the Image_Magnifier is on, THE UI SHALL show the `[Image Magnifier]` button in a pressed state, show a round lens with the enlarged view of the area under the mouse pointer in place of the cursor over the photo, and show a line telling the Player to click a suspicious spot.
4. WHEN the Player clicks the pressed `[Image Magnifier]` button, presses M again, switches the laptop tab or the phone thread, or closes the Object_Screen, THE UI SHALL turn the Image_Magnifier off.
5. WHEN the Image_Magnifier turns off, THE UI SHALL hide the lens, restore the mouse cursor and show the `[Image Magnifier]` button unpressed.
6. WHILE the `[Image Magnifier]` button is shown and the Image_Magnifier is off, THE UI SHALL show a line telling the Player to turn the Image_Magnifier on (button or M) to inspect the photo.
7. WHILE the Image_Magnifier is off, WHEN the Player clicks a tab 2 anomaly or an Officer_Finding area, THE UI SHALL dispatch no `markTab2Anomaly` and no `markOfficerFinding`.
8. WHEN the laptop screen or the phone screen opens, THE UI SHALL show the Image_Magnifier off.

### Requirement 29: Shared Presentation_Contract with `rewind-and-debrief`

**User Story:** As the owner of both room specs, I want one written display-only contract for pause and presentation progress, so that both specs share the same signals without putting display state in the Engine.

#### Acceptance Criteria

1. THE Composition_Root SHALL create exactly one Presentation_Contract instance, as part of the one Interaction_Channel of R2.2 and outside the Engine, and inject that same instance into the World and the UI of this spec and into the World, the UI and the presentation controller of `rewind-and-debrief`, so that no second contract store exists.
2. THE Presentation_Contract SHALL hold the fields of the table below, each with the observable meaning listed and written only by the writer listed for the current Phase.
3. WHILE the Shared_Pause_Component is shown in any Phase, THE UI SHALL hold `pauseOpen` at true, and THE UI SHALL set `pauseOpen` to false when the Shared_Pause_Component closes.
4. WHEN `getRunIdentity` changes, THE Interaction_Channel created by the Composition_Root SHALL reset every Presentation_Contract field to its new-Run value listed in the table; `rewind-and-debrief` cancels its own timers, audio and callbacks and resets its own internal state (RD-R17).
5. WHEN `getPhase` changes from ACT2 to ACT3, THE World and THE UI of this spec SHALL set `pressure` to off and then write no Presentation_Contract field other than `pauseOpen`.
6. THE World and THE UI SHALL tag every written `pressure` and `presentationStep` value with the Run_Identity current at the write, and SHALL treat a value whose Run_Identity differs from `getRunIdentity` as the field's new-Run value.
7. THE Presentation_Contract SHALL expose `subscribe` and `getSnapshot`, SHALL return from `getSnapshot` the same value (equal under `Object.is`) between two field changes, for use with `useSyncExternalStore`, and SHALL give each writer listed in the table only the write operations for the fields that writer writes.
8. THE Presentation_Contract SHALL hold only the fields of the table; the elapsed presentation time of ACT3 is not a Presentation_Contract field, and `rewind-and-debrief` keeps that time inside its own presentation controller.

| Field | Observable meaning | Writer | Readers | New-Run value |
|---|---|---|---|---|
| `pauseOpen` | The Shared_Pause_Component is shown, with or without the Restart_Confirmation dialog | The Shared_Pause_Component, in every Phase where it opens, through one open/close API that both specs call; `rewind-and-debrief` opens it from its ACT3 screens through the same API | This spec's World and UI (input stays off); `rewind-and-debrief` World and UI (hold the ACT3_Presentation, RD-R5.3) | false |
| `pressure` | The Pressure_State: off, or on with its pulse rhythm; drives the red border and the heartbeat. In ACT1: on exactly while the phone Object_Screen shows thread 2 and `getThread2View(...).floodVisible` is true, and off in the render in which the phone screen closes or Close_Verify ends the flood. In ACT2: off. In ACT3: the value `rewind-and-debrief` writes. The red border and heartbeat renderers read the same value in every Phase | This spec in ACT1 and ACT2; `rewind-and-debrief` in ACT3 | The red border and heartbeat renderers of both specs | off |
| `presentationStep` | The ACT3_Presentation that is running and its current step, or the last ACT3_Presentation of the current Run that has finished, marked done and tagged with its Run_Identity and sequence, so that a remount resumes the right screen; reads as none in ACT4 and for a new Run | `rewind-and-debrief`, in ACT3 | `rewind-and-debrief` World and UI | none |

The Target, the open Overlay and the Pointer_Lock status stay on the Interaction_Channel as this spec's fields, outside the Presentation_Contract. The open Overlay field holds one of the five Object_Screens or the Notebook only: the UI shows the Deduction_Board from `getPhase` = ACT2 (R11.3), the Restart_Confirmation dialog from `getRestartConfirmation` (R22.4) and the Pause_Menu from `pauseOpen`. The Pause_Menu stacks above an open Overlay; closing the Pause_Menu returns to that Overlay and to the keyboard focus held before the Pause_Menu opened (R11.4).

## Delivery milestones

For `tasks.md`. Each milestone ends playable from START_MENU in the Static_Build.

| Milestone | Scope | Requirements |
|---|---|---|
| M1 — First playable path | Only the path START_MENU → Start → CASE_SELECT → Case #01 → CASE_BRIEFING → Accept → Room at the Spawn_Point → walk to the Desk → E on OBJ_01 → counter `1/7` with CLUE_01 collected once → close by X or Esc → regain control and keep walking. Composition and boundaries; Room blockout with door, Desk, chair and OBJ_01; movement and collision; Pointer_Lock; targeting of OBJ_01; OBJ_01 close-up; HUD counter, crosshair and Clue_Notice; static build; E2E for this path. M1 ships minimal StartMenu (Start), CaseSelect (Case #01 entry) and CaseBriefing (text and Accept) screens, blocks movement, look and E while any screen transition plays, and does not depend on case-engine/22 | R2, R3.1–R3.4, R3.6, R3.8, R4.4, R5.1–R5.3, R6.1, R6.3, R7.1, R7.3 (Desk and OBJ_01 in view), R8, R9 (R9.1–R9.12), R10.1–R10.3, R10.4–R10.6 (OBJ_01), R11.1, R11.2, R11.5, R11.9 (counter and Clue_Notice), R12.1, R12.5, R12.6, R14, R24.1, R25.1, R26.1, R27.1–R27.4, R27.10 (OBJ_01 close-up) |
| M2 — Full scene, evidence and settings | Present state complete; OBJ_02–OBJ_05 with PIN, TRAP_01 and the Image_Magnifier; Scare_Effects SCARE_01–04, Pressure_State and Reduce effects; Run change and delayed effects; menu Language and Reduce effects; Coming_Soon_Notice; briefing sound and transition; Notebook; HUD Stage, clock and bottom bar; Pause_Menu, Restart_Confirmation and Top_Layer; readable-evidence checks; full VI and EN; no network; Presentation_Contract `pauseOpen` and `pressure`; the Evidence_Marks_Selector (case-engine/22–23) | R3.5, R3.7, R3.9–R3.11, R4.1–R4.3, R4.5, R4.6, R5.4, R5.5, R6.2, R6.4, R6.5, R7.2, R7.4, R7.5, R10.4 (OBJ_02–OBJ_05), R11.4, R11.6–R11.8, R11.9 (Pause button), R11.10, R12.2–R12.4, R13, R15–R19, R22, R23, R24.2–R24.6, R25.2–R25.8, R26.2–R26.4, R27.6–R27.9, R27.10 (Overlays of M2), R27.11, R28, R29.1–R29.4, R29.6–R29.8 |
| M3 — Deduction and ACT3_Handoff | Deduction_Board via Q and OBJ_06; hints; Conclusion_Chain; return to the Room with position and direction kept; Reconstruct press; ACT3_Handoff, control release and Shared_Pause_Component for ACT3; full investigation journey ending at the handoff | R1, R7.6, R10.4 (OBJ_06), R11.3, R20, R21, R27.5, R27.10 (Deduction_Board), R29.5 |

## Decisions made in this document

The owner can overturn any of these.

- **D-1** (approved) One Desk with two zones: the Notebook_Zone holds OBJ_01 (§6 "Main desk", VI "Mặt bàn chính") and the Laptop_Zone holds OBJ_04 (§6 "Work desk", VI "Bàn làm việc"), with OBJ_02 underneath. The Collision_Set is the Room bounds plus one Desk box (tech.md). Every VI and EN text that names a zone, hint texts included, uses the same pair of terms as the script (R25.8). Closes OQ-2.
- **D-2** Phase_Screens (START_MENU, CASE_SELECT, CASE_BRIEFING) move forward by button and by Enter. The product rule "every 2D screen has a way out by key and by button" is applied to Overlays and the Coming_Soon_Notice. See OQ-3.
- **D-3** The briefing shows Minh's §4 dialogue as text with a call sound and rain; no recorded voice is produced.
- **D-4** H works in Room_Mode and on the Deduction_Board, not on Object_Screens, so hint text never covers evidence.
- **D-5** The Deduction_Board selects cards by click and shows a red string between them; the UI dispatches every Combine press and derives feedback from `getSolvedCount` and `getWrongCombinationCount`, so it holds no copy of the combination rules.
- **D-6** The knock of SCARE_04 plays 3 s after the event even if the Player closed the phone, unless the Run changed (R3.7, R3.9, R3.10).
- **D-7** Keys are matched by physical position (`KeyboardEvent.code`), so WASD works on any keyboard layout.
- **D-8** A click on X (or Resume) requests Pointer_Lock from that click only when it closes the last open Overlay and returns the Game to Room_Mode (R9.5). Closing the last Overlay with a key (Esc, or Tab on the Notebook) requests nothing and shows Click_To_Continue (R9.10). Clicks on Overlay content, closing the Pause_Menu above another Overlay, and Resume in ACT3 request nothing (R9.3, R9.10). Tab is treated like Esc because both are key closes. The M1 flow is unchanged for X and for Esc.
- **D-9** A corner where two Collision_Set faces meet may stop the Player. Only the slide along a single face is required (R8.4; R8.8 withdrawn).
- **D-10** Player input stops whenever Controls_Active ends, and movement starts only after the browser confirms Pointer_Lock on the Lock_Target. Scripted_Camera_Moves still run while input is stopped (R8.6, R8.7, R9.11). The Camera is placed at the Spawn_Point only when the Player enters from CASE_BRIEFING; coming back from the Deduction_Board keeps position and direction (R7.3, R7.6).
- **D-11** Layer order from bottom to top: canvas, Effect_Layer, HUD, Overlay, Top_Layer. Object_Screens leave the clue counter, the Clue_Notice and the Pause button uncovered; the Pause_Menu and the Restart_Confirmation sit in the Top_Layer (R2.6, R11.9, R11.10).
- **D-12** The Image_Magnifier turns on by its button or M and ends on a second press, a tab or thread switch, or closing the screen. Esc keeps its R11.1 meaning and closes the screen, which also ends the Image_Magnifier (Requirement 28).
- **D-13** The Check Domain result and the X-Ray result shown on reopen come from `getCollectedClues` (CLUE_04, CLUE_06): collecting those clues is the Engine's only record of those tool uses, so the UI reads an Engine fact and copies no rule. The Evidence_Marks_Selector covers the marks that collect no clue of their own.
- **D-14** The red border and the heartbeat have one display-only source, the Pressure_State, in every Phase. This spec writes it in ACT1 and ACT2 and `rewind-and-debrief` writes it in ACT3 (R23.11, Requirement 29).
- **D-15** Language and Reduce effects changes apply at once to everything visible, including the Overlay below the Pause_Menu, and keep run progress and keyboard focus (R22.7, R23.10, R25.2). Closes OQ-7.
- **D-16** A Run change stops every effect of the previous Run, the SCARE_04 room darkening and red border included (R3.10); R23.8 and R23.9 are withdrawn. Closes OQ-8.
- **D-17** (approved 2026-12-03, after the design review) The Presentation_Contract is one instance that the Composition_Root creates inside the one Interaction_Channel and injects into the World and UI of both specs and into the `rewind-and-debrief` presentation controller. It exposes `subscribe` and a `getSnapshot` that keeps the same value between field changes, gives each writer only its own write operations, and the Interaction_Channel resets it on a Run change (R29.1, R29.4, R29.7). `pauseOpen` is written by the Shared_Pause_Component through one open/close API that both specs call. In ACT1 `pressure` is on exactly while the phone shows thread 2 with the TRAP_01 flood visible, and it is off in ACT2. `presentationStep` keeps the last finished ACT3_Presentation of the Run so that a remount resumes the right screen. The elapsed ACT3 presentation time stays inside the `rewind-and-debrief` controller (R29.2, R29.8). The open Overlay field holds only an Object_Screen or the Notebook; the Deduction_Board, the Restart_Confirmation dialog and the Pause_Menu are shown from `getPhase`, `getRestartConfirmation` and `pauseOpen`. A Pointer_Lock grant that arrives outside the Room_Mode of the current Run and Phase is released at once (R9.12). The PIN area hint names the Notebook_Zone (closes OQ-9). CE-M8 is case-engine Requirement 21, delivered by case-engine/22 and checkpoint case-engine/23, and blocks M2 only. M1 ships minimal StartMenu, CaseSelect and CaseBriefing screens and blocks movement, look and E during screen transitions.

## Dependencies on other specs

- **CE-M8 (approved, `case-engine`).** Specified as case-engine Requirement 21 (Evidence_Marks_Selector), implemented by task case-engine/22 with checkpoint case-engine/23. The read-only Selector `getEvidenceMarks(state)` is computed from the current Engine state alone. In ACT1 it returns `{ tab2Anomalies, officerFindings, leafletRead }`: the recorded tab 2 anomalies (`SIX_FINGER`, `CERT_TEXT`) and Officer_Findings (`INSIGNIA`, `NAMEPLATE`, `ACCOUNT`), each list in that fixed order whatever order the Player marked them in, and whether Leaflet_Read is recorded. Outside ACT1 it returns `null`, the same Unavailable_Result in every such state. The UI reads these marks only through it (R3.11). Used by R3.11, R15.5, R17.8, R17.9 and R19.11. It blocks milestone M2 of this spec and does not block M1. Replaces OQ-1.
- **`rewind-and-debrief`.** This spec provides the Reconstruct dispatch (R1.1), the ACT3_Handoff with the controls released (R1.2, R1.6), the Shared_Pause_Component (R1.8) and the Presentation_Contract (Requirement 29). `rewind-and-debrief` provides every ACT3 and ACT4 screen (R1.7), writes `pressure` and `presentationStep` in ACT3, and reads `pauseOpen` to hold its ACT3_Presentation.

## Open questions / conflicts

- **OQ-1** *resolved:* replaced by the approved dependency CE-M8 ("Dependencies on other specs"); R17.8, R17.9 and R19.11 read the Evidence_Marks_Selector, and D-13 covers the Check Domain and X-Ray results.
- **OQ-2** *resolved:* one Desk with two zones (D-1). The Collision_Set keeps one Desk box and tech.md needs no update.
- **OQ-3 (product principle vs engine flow).** product.md says every 2D screen has a way out by key and by button. The Engine allows no transition from CASE_BRIEFING back to CASE_SELECT (`ALLOWED_TRANSITIONS` in `src/engine/phase.ts`), so the briefing can only be left forward. This spec applies the rule as in D-2.
- **OQ-4 (script wording).** §5 describes the phone as "face down ... screen lit showing 12 missed calls from Son", and §6 says "12 missed calls from Minh (Son)". This spec shows the phone face down with light around its edges in the Room, and the §6 wording on the lock screen.
- **OQ-5** *moved:* the dependency, script and shared-file questions are implementation choices and are listed under "For the design".
- **OQ-6** *moved:* how the E2E_Suite gets a real Pointer_Lock in Chromium is listed under "For the design".
- **OQ-7** *resolved:* changes apply at once to the Overlay below the Pause_Menu (D-15); R22.7 rewritten, R22.8 withdrawn.
- **OQ-8** *resolved:* a Run change stops every effect of the previous Run (D-16, R3.10); R23.8 and R23.9 withdrawn.
- **OQ-9** *resolved by the owner (2026-12-03):* the §7 area hint for the PIN read "around the desk" in EN and "quanh bàn làm việc" ("around the Work desk") in VI, while the PIN note is on OBJ_01 in the Notebook_Zone. The hint now names the Notebook_Zone, EN "around the main desk" and VI "quanh mặt bàn chính", in §7 of both script files, in `src/locales` and in the R25.8 test. The wording change is handed to the script/locale content task of this spec's `tasks.md`. R25.8 stays as written (D-17).

## For the design

Implementation choices kept out of the requirements:

- How the E2E_Suite gets a real Pointer_Lock in Chromium (for example headed Chromium in CI), so that R27.2, R27.3 and R27.11 test the real Pointer_Lock path without test-only shortcuts (was OQ-6).
- New packages (`three`, `@react-three/fiber`, possibly `@react-three/drei`, `@playwright/test`) and their versions, checked with Context7 at install time (tech.md: R3F 9 needs React 19 below 19.4 and three 0.156 or later); the `build` and e2e scripts in `package.json`; the UI_Text_Keys in `src/locales`; the changes to `src/app` and `eslint.config.js`. These shared files go to one integration task with the `case-engine` owner's sign-off (AGENTS.md) (was OQ-5).
- Where the Interaction_Channel and the Presentation_Contract live in code and how World and UI subscribe to them.
