# Requirements Document

## Introduction

`investigation-room` covers `src/world` (the 3D room, camera, movement, collision, object targeting, 3D scare effects), `src/ui` (menu, case select, briefing, HUD, Notebook, object screens, phone, laptop, Deduction_Board, Pause_Menu) and their wiring in `src/app` and `src/main.tsx`, plus the Playwright journeys in `tests/e2e`, for "Case #01: The Torn Passbook". It runs from START_MENU through ACT1 and ACT2 and ends when the player presses Reconstruct the case, which dispatches `PRESS_RECONSTRUCT`.

Sources: the steering files, `AGENTS.md`, the script [`docs/story/case-01-dem-xe-so.md`](../../../docs/story/case-01-dem-xe-so.md) sections 2–8 (VI text from [`case-01-dem-xe-so.vi.md`](../../../docs/story/case-01-dem-xe-so.vi.md)), and the current public API of `case-engine` (`src/engine/index.ts`). "§6" means script section 6. Engine behavior is defined by `.kiro/specs/case-engine/requirements.md` ("CE-R7.6" means its R7.6); this spec does not restate engine rules. World and UI turn player input into the Actions named here and render what the named Selectors return.

**IDs.** A criterion's ID is `R<requirement>.<item>`. IDs are stable: new criteria are appended; a removed criterion is marked "withdrawn".

**Out of scope.** Everything after `PRESS_RECONSTRUCT` belongs to the later `rewind-and-debrief` spec: the SCARE_05 rewind effect, the Flashback room state (23:15), Beats 1–4, the Phone_Actions and the Final_Choice, the Consequence, ACT4 debrief, the PNG Rule Card, news links and the ACT4 Restart_Actions. Also out of scope: engine rules and Selectors (owned by `case-engine`), recorded voice acting, touch controls, accounts, backend, online AI, deployment (CD).

## Glossary

- **Game**: The browser application built from this repository and loaded in a desktop browser.
- **Engine**, **Engine_Store**, **Composition_Root**, **Action**, **Selector**, **Engine_Event**, **Run_Identity**, **Phase**, **Preferences**, **Reduce_Effects**, **Language**, **Text_Key**, **Locale_Text**, **Presentation_Effect**, **TRAP_01**, **Transfer_Button**, **Close_Verify**, **Officer_Finding**, **Deduction_Board**, **Conclusion_Chain**, **Reconstruct_Action**, **Restart_Confirmation**, **Pause_Menu**, **Coming_Soon_Notice**, **Notebook**, **Clue_Card**, **Stage**: As defined in the `case-engine` requirements glossary.
- **World**: `src/world`. Renders the Room with React Three Fiber, owns the Camera, movement, collision and which Interaction_Point is the Target.
- **UI**: `src/ui`. Renders the Phase_Screens, the HUD and the Overlays as DOM elements.
- **Player**: The person playing the Game with keyboard and mouse.
- **Room**: Ms. Lan's living room in the Present state (23:40) of §5, built from simple box and plane shapes, about 5 m × 6 m.
- **Desk**: The single desk in the Room that holds OBJ_01 and OBJ_04, with OBJ_02 underneath (working assumption, see OQ-2).
- **Camera**: The first-person view of the Player in the Room, at a fixed eye height.
- **Spawn_Point**: The Camera position and direction when ACT1 begins: just inside the door, facing the Desk.
- **Pointer_Lock**: The browser Pointer Lock state of the Lock_Target.
- **Lock_Target**: The one DOM element on which the Game requests Pointer_Lock.
- **Click_To_Continue**: The DOM prompt with a "Click to continue" button that the UI shows while the Player is in Room_Mode without Pointer_Lock (§3).
- **Overlay**: A 2D screen opened over the Room in ACT1 or ACT2: an Object_Screen, the Notebook, the Deduction_Board or the Pause_Menu (including the Restart_Confirmation dialog).
- **Phase_Screen**: The full-screen 2D screen of START_MENU, CASE_SELECT or CASE_BRIEFING.
- **Room_Mode**: The state in which the Phase is ACT1 and no Overlay is open.
- **Controls_Active**: The state in which the Game is in Room_Mode and holds Pointer_Lock. Movement and mouse look are accepted only in this state.
- **Interaction_Point**: One of OBJ_01–OBJ_06 placed in the Room (§6).
- **Interaction_Range**: 2.0 m, measured from the Camera to the nearest point of an Interaction_Point's interaction volume.
- **Target**: The Interaction_Point hit first by a ray from the screen center within Interaction_Range, with no Room geometry in front of it.
- **Label_Bar**: The center-screen label `[Object name • E: action]` of §3 for the current Target.
- **Object_Screen**: The 2D interface opened with E on OBJ_01–OBJ_05: the OBJ_01 close-up, the OBJ_02 wastebasket, the OBJ_03 cabinet, the OBJ_04 laptop, the OBJ_05 phone.
- **Collision_Set**: The axis-aligned boxes the Player cannot enter: the Room bounds (walls) and the Desk box (tech.md first milestone).
- **HUD**: The top-left, top-right and bottom bars of §3, plus the center crosshair, the Label_Bar, the Clue_Notice and the hint panel.
- **Clue_Notice**: A short HUD notice showing the title of a clue just collected.
- **Scare_Effect**: The visual and audio Presentation_Effect of SCARE_01, SCARE_02, SCARE_03 or SCARE_04 (§8).
- **Evidence_Text**: Text the Player reads to investigate: Object_Screen contents, chat messages, tool results, Clue_Card and Conclusion text, the HUD objective and open question, and hint text.
- **UI_Text_Key**: A Text_Key for player-facing text that World or UI show without an Engine Selector (labels, buttons, object names, Object_Screen contents, chat messages). The Engine's Required_Key_Set does not contain UI_Text_Keys.
- **Interaction_Channel**: The display-only interface the Composition_Root creates and passes to both World and UI, through which they share the Target, which Overlay is open and the Pointer_Lock status.
- **Static_Build**: The `dist/` folder produced by `npm run build`.
- **E2E_Suite**: The Playwright tests in `tests/e2e`, which open the Static_Build in Chromium as a Player.

## Requirements

### Requirement 1: Scope boundary at Reconstruct

**User Story:** As the owner of the later `rewind-and-debrief` spec, I want this spec to stop exactly at the Reconstruct press, so that the two specs do not overlap.

#### Acceptance Criteria

1. WHEN the Player presses the Reconstruct_Action on the Deduction_Board, THE UI SHALL dispatch `pressReconstruct()` once per press.
2. WHEN `getPhase` returns ACT3 or ACT4, THE World SHALL ignore movement, mouse look and E, and THE Game SHALL release Pointer_Lock.
3. WHILE `getPhase` returns ACT3 or ACT4, THE UI SHALL show a placeholder screen naming the Phase, until the `rewind-and-debrief` spec replaces the placeholder.
4. THE Game SHALL leave the presentation of SCARE_05 to the `rewind-and-debrief` spec.
5. WHEN `getPhase` changes to ACT3 or ACT4 after the Reconstruct press, THE World and THE UI SHALL stop any SCARE_05 Presentation_Effect that the World or the UI started, before the ACT3 or ACT4 screen is shown.

### Requirement 2: Composition and module boundaries

**User Story:** As a developer, I want World and UI to share one store and stay independent of each other, so that each rule lives in the Engine and each layer can be built separately.

#### Acceptance Criteria

1. THE Composition_Root SHALL create one Engine_Store through `composeApp` and pass that same instance to World and UI.
2. THE Composition_Root SHALL create one Interaction_Channel and pass that same instance to World and UI.
3. THE World production source SHALL import no module from `src/ui`, `src/app`, `src/cases` or `src/locales`, and THE UI production source SHALL import no module from `src/world` or `src/app`.
4. WHEN `npm run lint` runs, THE lint configuration SHALL report an error for each import that breaks R2.3, while test files may import across these folders.
5. THE World SHALL receive player-facing text only as values passed in by the Composition_Root.
6. THE Composition_Root SHALL mount the World canvas layer, the HUD layer and the Overlay layer as separate DOM layers in one fixed stacking order, with the Overlay layer above the HUD layer and the HUD layer above the canvas.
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
3. WHEN ACT1 begins, THE World SHALL place the Camera at the Spawn_Point, from which the torn passbook, the red laptop screen and the phone are in view (§6).
4. THE World SHALL place each Interaction_Point at its §6 location: OBJ_01 on the Desk, OBJ_02 under the Desk, OBJ_03 on the wooden cabinet, OBJ_04 on the Desk, OBJ_05 on the side shelf, OBJ_06 on a wall.
5. WHERE an external asset is added, THE repository SHALL record its source URL and license in an asset credits file, and the license SHALL be CC0 or another license that allows use in a public open-source repository.

### Requirement 8: Movement, look and collision

**User Story:** As a Player, I want to walk and look around with WASD and the mouse, so that I can reach every object in the room.

#### Acceptance Criteria

1. WHILE Controls_Active, WHEN the Player holds W, A, S or D (matched by physical key position), THE World SHALL move the Camera forward, left, back or right relative to the Camera's horizontal direction at a fixed walking speed between 1.5 m/s and 2.5 m/s set in the design.
2. THE World SHALL move the Camera by the same distance for the same held time at any frame rate, and diagonally at the same speed as straight.
3. WHILE Controls_Active, WHEN the mouse moves, THE World SHALL turn the Camera, with vertical look limited to 85° above or below horizontal.
4. THE World SHALL keep the Player's body circle outside every box of the Collision_Set, sliding along a box face when the Player walks into it at an angle.
5. THE World SHALL use the Room bounds and the Desk box as the only Collision_Set boxes and SHALL use no physics library.
6. WHEN Controls_Active ends for any reason, including the window losing focus, THE World SHALL stop all movement and treat every movement key as released.
7. WHILE Controls_Active is not held, THE World SHALL leave the Camera position and direction unchanged.
8. WHEN the Player walks into a corner where two Collision_Set box faces meet, THE World SHALL slide the Player along the nearer of the two faces instead of stopping the Player.

### Requirement 9: Pointer Lock

**User Story:** As a Player, I want the mouse to control the camera in the room and to be free on 2D screens, so that I can both look around and read and click.

#### Acceptance Criteria

1. WHILE the Game is in Room_Mode and does not hold Pointer_Lock, THE UI SHALL show Click_To_Continue and THE World SHALL accept no movement and no mouse look.
2. WHEN the Player clicks Click_To_Continue, THE Game SHALL request Pointer_Lock on the Lock_Target.
3. THE Game SHALL request Pointer_Lock only from a Player click on Click_To_Continue or on the Lock_Target in Room_Mode, or from a Player click that closes the last open Overlay (R9.5); a click on the HUD, an Overlay or a Phase_Screen SHALL request no Pointer_Lock.
4. WHEN an Overlay opens, THE Game SHALL release Pointer_Lock, show the mouse cursor and stop movement (§3).
5. WHEN the last open Overlay closes, THE Game SHALL request Pointer_Lock, and SHALL return to Controls_Active only once the browser reports that Pointer_Lock is held.
6. IF the browser does not grant Pointer_Lock after a request, including a refusal after the Player closed an Overlay with Esc, THEN THE UI SHALL show Click_To_Continue and THE Game SHALL show no error message.
7. WHEN Pointer_Lock is lost in Room_Mode by Esc, a window switch or any browser action, THE UI SHALL show Click_To_Continue and the Pause button (§3).
8. WHEN the browser reports that Pointer_Lock is held in Room_Mode, THE UI SHALL hide Click_To_Continue and show the crosshair.
9. WHERE Drei `PointerLockControls` is used, THE World SHALL scope its click-to-lock binding with the `selector` prop to the Click_To_Continue button and the Lock_Target, not the whole document (tech.md).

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
4. WHEN the Player closes the OBJ_01 close-up by X or Esc, THE Game SHALL return to Room_Mode and follow R9.5.

### Requirement 15: OBJ_02 wastebasket

**User Story:** As a Player, I want to search the wastebasket, so that I find the loan note and, if I choose, the police leaflet.

#### Acceptance Criteria

1. WHILE the wastebasket screen is open, THE UI SHALL show the crumpled ward police leaflet and the handwritten loan note of §6.
2. WHEN the Player picks up the loan note, THE UI SHALL show the loan note text of §6 and dispatch `pickUpLoanNote()`.
3. WHEN the Player unfolds the leaflet, THE UI SHALL show the leaflet text and dispatch `readLeaflet()`.
4. THE UI SHALL let the Player close the wastebasket screen without unfolding the leaflet.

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
8. WHILE the laptop screen is open, THE UI SHALL show each tab 2 anomaly and the Check Domain result as found, from Engine state, once recorded in the Run (depends on OQ-1).
9. WHEN the Player closes and reopens the laptop screen in the same Run, THE UI SHALL show each tab 2 anomaly and the Check Domain result recorded before the close as found, read from Engine state (depends on OQ-1).

### Requirement 18: OBJ_05 phone lock screen

**User Story:** As a Player, I want to unlock the phone with the passcode I found, so that I can read Ms. Lan's messages.

#### Acceptance Criteria

1. WHILE the phone screen is open and `isPhoneLocked` returns true, THE UI SHALL show the lock screen with "12 missed calls from Minh (Son)" (§6), a four-digit PIN entry usable by digit keys and by clicks, and the message of `getFindPasscodeMessage` while it returns a Text_Key.
2. WHEN the Player completes a four-digit PIN, THE UI SHALL dispatch `submitPin` with the entered digits and clear the entry.
3. WHEN a submitted PIN leaves `isPhoneLocked` true, THE UI SHALL shake the lock screen and show the message of `getWrongPasscodeMessage`, on every wrong submission.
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
10. THE UI SHALL keep the Transfer_Button out of default keyboard focus and out of the focus order position before `[Close / Verify]` (§6).
11. WHILE the phone screen is open, THE UI SHALL show each Officer_Finding as marked, from Engine state, once recorded in the Run (depends on OQ-1).
12. WHILE `getThread2View` returns `officerMarkingEnabled: false`, WHEN the Player clicks the rank insignia, the name plate or the receiving account with the Image Magnifier, THE UI SHALL dispatch no `markOfficerFinding`.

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
9. IF one dispatched Combination raises both `getSolvedCount` and `getWrongCombinationCount`, THEN THE UI SHALL show the new Conclusion and show no wrong-combination message.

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
2. WHEN the Player changes Language or Reduce effects in the Pause_Menu, THE UI SHALL dispatch `setLanguage` or `setReduceEffects` and keep the Overlay below the Pause_Menu as it was.
3. WHEN the Player presses Play this case again, THE UI SHALL dispatch `requestRestart()`.
4. WHILE `getRestartConfirmation` returns true, THE UI SHALL show the Restart_Confirmation dialog, stating that the run's progress will be erased, with Confirm and Cancel.
5. WHEN the Player presses Confirm, THE UI SHALL dispatch `confirmRestart()`; WHEN the Player presses Cancel or Esc, THE UI SHALL dispatch `cancelRestart()`.
6. WHEN the Player presses Resume, X or Esc while the Pause_Menu is open and the Restart_Confirmation dialog is not shown, THE UI SHALL close the Pause_Menu.
7. WHILE the Pause_Menu is open, WHEN the Player changes Language or Reduce effects, THE UI SHALL leave the Overlay below the Pause_Menu unchanged (see OQ-7).
8. WHEN the Pause_Menu closes after a Language or Reduce effects change, THE UI SHALL show the Overlay below the Pause_Menu with the new Language and Reduce effects setting.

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
8. IF R3.9 discards the SCARE_04 door knock, THEN THE Game SHALL suppress only the knock sound of SCARE_04.
9. IF R3.9 discards the SCARE_04 door knock, THEN THE World and THE UI SHALL play the SCARE_04 room darkening and red border pulse as started at delivery (see OQ-8).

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
2. WHEN the Language Preference changes, THE UI and THE World SHALL show all visible text in the new Language on the next render, with no change to Engine run state, the open Overlay or the Camera.
3. THE Locale_Text SHALL hold a non-empty VI entry and a non-empty EN entry for every UI_Text_Key, with no `TODO` marker and no `lorem ipsum` text, checked by an automated test.
4. THE Locale_Text SHALL use the script's wording for every UI_Text_Key whose wording the script gives, VI from the VI script and EN from the EN script.
5. WHEN the Language Preference changes, THE Game SHALL set the `lang` attribute of the HTML document to `vi` or `en`.
6. THE Game SHALL render Vietnamese diacritics with a font that ships in the Static_Build or comes from the operating system.
7. WHERE the script of a Language gives no wording for a UI_Text_Key, THE Locale_Text SHALL hold, for that Language, wording written by the author of that key, checked by R25.3 and not compared with either script.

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
2. THE E2E_Suite SHALL play the first-milestone journey: START_MENU → Start → Case #01 → Accept → Click_To_Continue → hold W until the Label_Bar names OBJ_01 → E → the OBJ_01 close-up shows the PIN note, the counter reads `1/7` and one Clue_Notice appears → close with Esc → Click_To_Continue if shown → hold S until the Label_Bar hides → hold W until the Label_Bar names OBJ_01 again → reopen OBJ_01 → the counter still reads `1/7` and no new Clue_Notice appears → close with X.
3. THE E2E_Suite SHALL cover the path where Pointer_Lock is not granted after an Overlay closes: Click_To_Continue is shown, W moves nothing, the Player clicks Click_To_Continue, and W then moves the Camera.
4. WHEN the E2E_Suite covers an open Overlay, THE E2E_Suite SHALL fail the journey if a click inside that Overlay requests Pointer_Lock.
5. THE E2E_Suite SHALL play the full investigation: all seven clues through their Object_Screens, the phone PIN including one wrong PIN, TRAP_01 once with a Transfer_Button click and once without, all three Conclusions on the Deduction_Board including one Wrong_Combination, and the Reconstruct press, ending with the ACT3 placeholder.
6. THE E2E_Suite SHALL play the first-milestone journey once in VI and once in EN, checking the visible text against the Locale_Text of that Language.
7. THE E2E_Suite SHALL check that, with Reduce effects on, SCARE_01 still occurs at the first OBJ_01 close, observed through the DOM or a canvas screenshot.
8. THE E2E_Suite SHALL record every network request of a journey and fail if any request goes to an origin other than the Static_Build's origin.
9. WHEN the E2E_Suite checks keyboard focus after the TRAP_01 flood appears, THE E2E_Suite SHALL fail the journey if the Transfer_Button holds keyboard focus or if pressing E or Enter with the default focus dispatches a transfer.
10. WHEN the E2E_Suite covers an open Overlay, THE E2E_Suite SHALL fail the journey if Esc or X leaves that Overlay open.

## Delivery milestones

For `tasks.md`. Each milestone ends playable from START_MENU in the Static_Build.

| Milestone | Scope | Requirements |
|---|---|---|
| M1 — First playable slice | Composition and boundaries; start menu with Language and Reduce effects; case select; briefing and transition; Room blockout with door, Desk, chair and the OBJ_01 notebook; movement and collision with Room bounds and Desk box; Pointer_Lock; targeting of OBJ_01; OBJ_01 close-up; HUD header, counter, Stage, clock; Clue_Notice; Notebook; Pause_Menu and Restart_Confirmation; static build; E2E R27.1–R27.4 and R27.10 (for the Overlays M1 has), R27.6, R27.8 | R1.2, R1.3, R2, R3, R4, R5, R6, R7.1, R7.3 (Desk and OBJ_01 in view), R8, R9, R10 (OBJ_01), R11.1, R11.2, R11.4–R11.8, R12, R13, R14, R22, R24, R25, R26 |
| M2 — Full scene and evidence | Present state complete; OBJ_02–OBJ_05 with PIN and TRAP_01; Scare_Effects SCARE_01–04 with Reduce effects | R7.2, R7.3, R7.4, R7.5, R10 (all), R15–R19, R23, R27.7, R27.9 |
| M3 — Deduction and Reconstruct | Deduction_Board via Q and OBJ_06; hints; Conclusion_Chain; Reconstruct press; ACT3 placeholder; full journey | R1, R11.3, R20, R21, R27.5 |

## Decisions made in this document

The owner can overturn any of these.

- **D-1** One Desk carries OBJ_01 and OBJ_04, with OBJ_02 underneath, so the Collision_Set is the Room bounds plus one Desk box (tech.md). See OQ-2.
- **D-2** Phase_Screens (START_MENU, CASE_SELECT, CASE_BRIEFING) move forward by button and by Enter. The product rule "every 2D screen has a way out by key and by button" is applied to Overlays and the Coming_Soon_Notice. See OQ-3.
- **D-3** The briefing shows Minh's §4 dialogue as text with a call sound and rain; no recorded voice is produced.
- **D-4** H works in Room_Mode and on the Deduction_Board, not on Object_Screens, so hint text never covers evidence.
- **D-5** The Deduction_Board selects cards by click and shows a red string between them; the UI dispatches every Combine press and derives feedback from `getSolvedCount` and `getWrongCombinationCount`, so it holds no copy of the combination rules.
- **D-6** The knock of SCARE_04 plays 3 s after the event even if the Player closed the phone, unless the Run changed (R3.7, R3.9).
- **D-7** Keys are matched by physical position (`KeyboardEvent.code`), so WASD works on any keyboard layout.

## Open questions / conflicts

- **OQ-1 (engine API gap, blocks R17.8 and R19.11 in M2).** The Engine records which tab 2 anomalies, which Officer_Findings and whether the Leaflet was read (`run.tab2`, `run.officerFindings`, `run.leafletRead` in `src/engine/state.ts`), but no Selector exposes them. The UI cannot show marks that persist when the laptop or phone is reopened without either reading `run` directly (forbidden by the case-engine design "Selectors") or keeping its own copy of run state (against tech.md). Proposal for the `case-engine` owner: add one read-only Selector for the Act 1 evidence marks (tab 2 anomalies, Officer_Findings, Leaflet_Read), for example as part of open task case-engine/18. Showing the Check Domain and X-Ray results on reopen can use `getCollectedClues` (CLUE_04, CLUE_06) only if the owner confirms that this does not count as copying a rule.
- **OQ-2 (script vs steering).** §6 names a "Main desk" for OBJ_01 and a "Work desk" for OBJ_04, while tech.md speaks of "the desk" and its one bounding box. This spec assumes one Desk (D-1). If there are two desks, the Collision_Set gains a second box and tech.md needs an update.
- **OQ-3 (product principle vs engine flow).** product.md says every 2D screen has a way out by key and by button. The Engine allows no transition from CASE_BRIEFING back to CASE_SELECT (`ALLOWED_TRANSITIONS` in `src/engine/phase.ts`), so the briefing can only be left forward. This spec applies the rule as in D-2.
- **OQ-4 (script wording).** §5 describes the phone as "face down ... screen lit showing 12 missed calls from Son", and §6 says "12 missed calls from Minh (Son)". This spec shows the phone face down with light around its edges in the Room, and the §6 wording on the lock screen.
- **OQ-5 (shared files, process).** This spec needs new dependencies (`three`, `@react-three/fiber`, possibly `@react-three/drei`, `@playwright/test`), a `build` script and an e2e script in `package.json`, UI_Text_Keys in `src/locales`, and changes to `src/app` and `eslint.config.js`. AGENTS.md requires the `case-engine` owner's sign-off for shared files. The tasks will give these files to one integration task, and the versions are checked with Context7 at install time (tech.md: R3F 9 needs React 19 below 19.4 and three 0.156 or later).
- **OQ-6 (design risk, not a conflict).** Pointer Lock and mouse look may behave differently in headless Chromium. The design must choose how the E2E_Suite runs (for example headed Chromium in CI) so that R27.2 and R27.3 test the real Pointer_Lock path without test-only shortcuts.
- **OQ-7 (R22.7/R22.8 vs R25.2).** R22.7 and R22.8 defer a Language or Reduce effects change for the Overlay below the Pause_Menu until the Pause_Menu closes. R25.2 requires all visible text to switch Language on the next render. The two agree only if the Pause_Menu hides the Overlay below it completely. The owner decides whether the Pause_Menu covers the Overlay fully or R25.2 gets an exception for the Overlay below the Pause_Menu.
- **OQ-8 (R23.9 vs R3.5).** R3.9 discards the SCARE_04 knock only when the Run changed, and a Run change makes R3.5 reset the Room and every display-only state, which ends the room darkening and red border pulse. R23.9 says those keep playing. The owner decides whether R3.5 or R23.9 wins in that case.
