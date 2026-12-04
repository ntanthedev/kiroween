# Requirements Document

## Introduction

`case-01-environment-art` covers the environment art pass of "Case #01: The Torn Passbook": how Ms. Lan's room looks at 23:40 (ACT1 and ACT2, the Present state) and at 23:15 (ACT3, the Flashback_State), the screens of the two devices in the room, and, at lower priority, the three photos the Player inspects in 2D screens. It covers decorative meshes, materials, procedural textures and 2D images in `src/world/art`, `src/ui/overlays/photos`, the join points where those are connected, and the capture and measurement journeys under `tests/e2e/environment-art`.

Sources: the steering files (`visual-direction.md` above all), `AGENTS.md`, the script [`docs/story/case-01-dem-xe-so.md`](../../../docs/story/case-01-dem-xe-so.md) sections 3, 5, 6, 8, 9 and 10 (VI from [`case-01-dem-xe-so.vi.md`](../../../docs/story/case-01-dem-xe-so.vi.md)), the `investigation-room` and `rewind-and-debrief` requirements, designs and task lists, and the code on the Art_Baseline. "§5" means script section 5. "IR-R7.3" means R7.3 of `.kiro/specs/investigation-room/requirements.md`; "RD-R4.4" means R4.4 of `.kiro/specs/rewind-and-debrief/requirements.md`. Where those specs already set a behavior, this document cites the ID and does not restate it.

**IDs.** A criterion's ID is `R<requirement>.<item>`. IDs are stable: new criteria are appended; a removed criterion is marked "withdrawn". Decisions are `D-<n>`, open questions `OQ-<n>`.

**Baseline.** The Art_Baseline is `main` at `d51dc7e1bf76157d6ded88b7bba23e159553588e`, the merge of PR #46 (which superseded PR #36 and added the 720p polish). The procedural textures, contact shadows and decals, the Present and Flashback art props, the HUD and menu theme and the Image_Magnifier already exist there; `design.md` "What already exists" lists them as verified in code. This spec covers only the gap between that baseline and the criteria below.

**Priorities.** P0 is the two room corners, the devices and readability (R1 to R5, R7 to R11). P1 is the photo of Ms. Lan with Minh and the two evidence photos (R6), shipped only where the replacement makes magnifier inspection or recognition better. A P0 capture round is delivered even if P1 is deferred.

**Out of scope.** Engine rules and Selectors (`case-engine`); every timing, step, effect, sound, Pressure_Effect, Consequence_Scene and the PNG Rule Card (`rewind-and-debrief`); scares, the Pause_Menu, input, Pointer Lock, collision and the Image_Magnifier behavior (`investigation-room`); a HUD or menu redesign; new text keys; sound of any kind; Case #02; touch controls.

## Glossary

- **Engine_Store**, **Action**, **Selector**, **Engine_Event**, **Phase**, **Reduce_Effects**, **Text_Key**: As defined in the `case-engine` requirements glossary.
- **World**, **UI**, **Player**, **Room**, **Desk**, **Camera**, **Overlay**, **HUD**, **Evidence_Text**, **Static_Build**, **E2E_Suite**, **Spawn_Point**, **Target**, **Image_Magnifier**, **Object_Screen**: As defined in the `investigation-room` requirements glossary. "Present state" means the Room as IR-R7.2 describes it (23:40).
- **Flashback_State**, **Seat_View**, **Beat**, **Beat_Panel**, **Consequence_Screen**, **Pressure_Effect**: As defined in the `rewind-and-debrief` requirements glossary.
- **RoomLook**: The display value that `roomLookFor` in `src/world/flashback/roomLook.ts` returns (`lights`, `laptop`, `phone` and the other fields), owned by `rewind-and-debrief/2.1`.
- **Art_Pass**: The work this spec describes.
- **Art_Baseline**: `main` at `d51dc7e`, see Introduction.
- **Work_Corner**: The north part of the Room from the −X wall to the window's east edge (x ≤ 0.8): the Desk, the side shelf at its +X end, the north window with its bars and curtains, and the OBJ_06 wall board on the −X wall.
- **Family_Corner**: The north-east corner of the Room: the wooden cabinet with the OBJ_03 photo frame and the walls behind it.
- **Shot**: A named, fixed Camera pose, Room state, Language and Reduce effects value from the shot list in `design.md`, captured at 1280 × 720 and 1920 × 1080.
- **Same_Angle_Pair**: Two captures of one Shot, before and after a change, taken on the same Capture_Machine with the same build command, browser version, renderer string and viewport.
- **Capture_Machine**: The one desktop machine on which a task's baseline and after measurements are taken, named in the capture log by OS, browser version and WebGL renderer string.
- **Screen_Graphic**: The image on a 3D laptop screen: shapes and colours, with no letters or digits.
- **Light_Pool**: A texture that shapes where a light appears to fall on a surface, by shading the surface around the lit area, with no added light source and no self-lit material, so that it goes dark when the Room lights go out.
- **Contact_Shadow**: A soft darker area where an object meets the floor or the Desk top.
- **Magnifier_Photo**: The "Master Quang" photo on laptop tab 2 and the "Lt. Col. Hung" ID photo in phone thread 2, each laid out at 480 × 360 CSS px (`PHOTO_WIDTH` × `PHOTO_HEIGHT` in `src/ui/magnifier/hitAreas.ts`).
- **Sign**: One of the five areas the Player marks with the Image_Magnifier: `SIX_FINGER` and `CERT_TEXT` (`EXPERT_AREAS`), `INSIGNIA`, `NAMEPLATE` and `ACCOUNT` (`OFFICER_AREAS`), each with its rectangle in `hitAreas.ts`.
- **Family_Photo**: The photo of Ms. Lan with her son Minh on the cabinet screen (IR-R16.1). The small 3D frame on the cabinet keeps `familyPortraitTexture` and is not part of R6.
- **Phone_Cluster**: Every mesh of the 23:15 phone on the Desk (body, case, screen and notification bars), without its Contact_Shadow.
- **Join_Point**: A file owned by another spec's task where art from this spec is connected.
- **Reviewer**: A person other than the implementer who looks at the Same_Angle_Pairs and plays the build.

## Requirements

### Requirement 1: Scope of the art pass

**User Story:** As the owner of the room specs, I want the art pass to change only what the Player sees, so that no approved behavior moves while the room gets better.

#### Acceptance Criteria

1. THE Art_Pass SHALL change only materials, textures, decorative meshes and 2D images, and SHALL add no Action, Selector, Text_Key, UI_Text_Key, timer, presentation step, effect trigger or sound.
2. WHEN a visual change differs between the two times or between Beats, THE World SHALL switch it only on a value that already exists: `getPhase`, the RoomLook fields `lights`, `laptop` and `phone`, and the scare Engine_Events (RD-R2.3, IR-R23.7).
3. THE Art_Pass SHALL add no blood or gore, no corpse or body shape, no ghost, apparition or hidden face, no abandoned-house look (collapsed ceiling, rubble, broken or boarded windows, new cobwebs, dust over every surface) and no new jumpscare or scare effect; the five scares stay as IR-R23.1 to IR-R23.4 and RD-R3.1 set them.
4. THE Art_Pass SHALL build on the Art_Baseline theme tokens and procedural textures and SHALL start no second theme (visual-direction "Baseline").
5. WHILE `getPhase` returns ACT3, THE World SHALL keep the walls, door, window, Desk, cabinet, side shelf and wall board where they are at 23:40 (RD-R4.1); the Art_Pass changes dressing, materials and light texture only.
6. THE Art_Pass SHALL add no mesh, texture or material that moves or changes over time on its own (no rain, scrolling texture or animated decal); the 23:40 rain stays `window-rain` of `src/world/room/Room.tsx` and the 23:15 rain stays `fb-rain` of `src/world/flashback/flashbackBlocks.ts` (RD-R4.2), moved only through join point J-5 of `design.md`.

### Requirement 2: A lived-in Vietnamese room

**User Story:** As a Player entering Ms. Lan's house, I want the room to look like a family home where someone lives, so that the loss feels like it happened to a real person.

#### Acceptance Criteria

1. WHILE the Room is in the Present state, THE World SHALL show the Work_Corner Shot with the window, the Desk, the side shelf and the wall board each distinguishable from the wall behind them at both viewport sizes.
2. WHILE the Room is in the Present state, THE World SHALL show the Family_Corner Shot with the cabinet outline, its doors and the OBJ_03 photo frame distinguishable from the wall behind them, measured as a relative-luminance contrast of at least 1.5:1 between the cabinet front crop and the adjacent wall crop recorded in the capture log, while the corners stay dark (IR-R7.2).
3. THE Art_Pass SHALL keep the everyday objects of a lived-in Vietnamese family room that the Art_Baseline shows (gạch bông floor, iron window bars, curtains, tea cup and cup ring, books, folded cloth, tied papers) and SHALL add only objects that a family living in the room would keep.
4. WHEN a Reviewer who has not played the build sees the Work_Corner and Family_Corner Same_Angle_Pairs, THE Reviewer SHALL describe the "after" room as a lived-in home and not as an abandoned house (human look, recorded in the task PR).

### Requirement 3: 23:40, the aftermath seen from the door

**User Story:** As the detective stepping in at 23:40, I want my eye to land on the torn passbook and find a clear path to it, so that the question of the case is set before I touch anything.

#### Acceptance Criteria

1. WHEN the Camera is at the Spawn_Point (IR-R7.3), THE World SHALL show the torn passbook as the first focal point on the Desk: lit by a focused cold Light_Pool, with its two halves and the torn white core distinguishable at 1280 × 720 and 1920 × 1080, while the red laptop screen and the phone stay in view (IR-R7.3); in the S-01 capture at each size, the 95th-percentile relative luminance of the `laptopScreen` crop SHALL be at most that of the `passbookPool` crop (crop boxes in `tests/e2e/environment-art/shots.ts`), with both values recorded in the capture log.
2. WHEN the Player holds W from the Spawn_Point with no mouse movement until the Desk stops the Player and then presses E, THE Game SHALL behave as IR-R10.6 and IR-R14.1 set (OBJ_01 is the Target and its close-up opens); no art mesh catches the targeting ray, and no mesh the Art_Pass adds that rises more than 0.005 m above the floor lies in the strip 0.3 m either side of x = −1.1 between z = 2.5 and `DESK.box.maxZ`. Flat floor decals (y ≤ 0.005) are allowed. The Art_Baseline toppled chair (`CHAIR`, `chair-seat`, `chair-back` and its art frame), its scuff and its contact shadow stay where they are.
3. WHILE the Room is in the Present state, THE World SHALL show a Contact_Shadow under the toppled chair, under each Desk leg and under the wastebasket that is visible in the spawn Shot and the OBJ_02 Shot, so that none of them appears to float.
4. WHILE the Room is in the Present state, THE World SHALL show the rain behind the window glass: from the window Shot, the rain streaks are seen through a glass layer, with the mullions, iron bars and curtains in front of the glass.
5. WHILE the Room is in the Present state, THE World SHALL keep the cold light focused on the Desk top and the floor under the ceiling tube, with the corners dark, and SHALL add no light source to the Present lights in `src/world/room/Room.tsx`.

### Requirement 4: 23:15, the same room from Ms. Lan's chair

**User Story:** As a Player who has just become Ms. Lan, I want to recognise the room I searched, so that I connect the evidence with what she lived through.

#### Acceptance Criteria

1. WHEN the Seat_View shows the Beat 1 framing, THE World SHALL show at least three surfaces the Player saw at 23:40 in the same place and finish (the Desk veneer, the cup ring, the window bars and curtains, the wall plaster), so that the Player recognises the same room (RD-R4.1, RD-R4.6).
2. WHILE `getPhase` returns ACT3, THE World SHALL show the same burgundy passbook as at 23:40, whole, with no tear and no paper core showing (RD-R4.8).
3. WHILE RoomLook `lights` is `warmDim`, THE World SHALL show the Room's materials reading as warm and dim, and WHILE it is `coldRed`, as cold red; the moment of the change and any fade stay with `rewind-and-debrief/2.2` and `rewind-and-debrief/11.1` (RD-R4.4, RD-R4.5, RD-R18.2).
4. WHILE `getPhase` returns ACT3, THE World SHALL keep the window layers of R3.4, so that the heavier rain of RD-R4.2 reads behind the glass in the window Shot once it falls in the rain slot that `design.md` join point J-5 gives (OQ-4).
5. WHEN the Consequence is the neutral outcome, THE World SHALL show the Phone_Cluster screen off, as RoomLook `phone: 'screenOff'` already selects.

### Requirement 5: The laptop and the phone

**User Story:** As a Player, I want both devices to tell me their state at a glance in each time, so that the frozen account at 23:40 and the false profit at 23:15 read as one story.

#### Acceptance Criteria

1. WHILE the Room is in the Present state, THE World SHALL show on the 3D laptop a red Screen_Graphic of a frozen, locked account that a Reviewer reads as "account frozen" from the spawn Shot and the OBJ_04 Shot at both viewport sizes.
2. WHILE RoomLook `laptop` is `greenProfit`, THE World SHALL show a green Screen_Graphic of a rising profit chart, and WHILE it is `redFrozen`, the frozen Screen_Graphic of R5.1, so that the 23:15 screen turns into the 23:40 screen at the Beat 3 `frozen` step (RD-R4.4, RD-R4.5).
3. THE World SHALL draw no letters, digits or words in any Screen_Graphic or other 3D texture; the words of each screen stay in the DOM Object_Screens and Beat_Panels (IR-R17.2, IR-R25.1, RD-R20.1).
4. WHILE the Room is in the Present state, THE World SHALL show the phone face down on the side shelf with its lit edge visible from the spawn Shot and its phone shape recognisable from the OBJ_05 Shot (IR-R7.2, IR-R7.3).
5. WHERE `rewind-and-debrief/11.3` and the J-3 change of `design.md` have merged, WHEN the phone vibrates on a text-message arrival in ACT3 (RD-R4.9), THE World SHALL move the whole Phone_Cluster as one, and SHALL keep the Desk, the other props and the phone's Contact_Shadow still.
6. WHERE Reduce_Effects is on, THE World SHALL show no motion of the Phone_Cluster and no camera shake, with the replacement highlight shown by the Beat_Panels (RD-R18.4, `rewind-and-debrief/12.3`).
7. WHILE a screen block that a Screen_Graphic covers is dimmed or dark (the SCARE_05 light cut of RD-R3.1 and its Reduce-effects fade), THE World SHALL show the Screen_Graphic no brighter than that block.

### Requirement 6: The three photos (P1)

**User Story:** As a Player holding the Image_Magnifier, I want each suspicious sign to be clear under the lens and easy to click, so that I find the fakes by looking, not by guessing.

#### Acceptance Criteria

1. THE Art_Pass SHALL replace a Magnifier_Photo or the Family_Photo only WHEN its Same_Angle_Pair at the lens positions shows each of its Signs (or, for the Family_Photo, the mother and son) easier to recognise than the Art_Baseline drawing, judged by a Reviewer; otherwise THE UI SHALL keep the Art_Baseline drawing.
2. THE Art_Pass SHALL use only original images of fictional characters, made for this project, that copy no image, character or layout from the two reference games (OQ-1), show no real person's likeness and reproduce no real official emblem.
3. THE UI SHALL lay out each Magnifier_Photo at 480 × 360 in the coordinate system of `src/ui/magnifier/hitAreas.ts`, SHALL leave `EXPERT_AREAS` and `OFFICER_AREAS` unchanged, and SHALL draw each Sign so that its visible centre lies within 12 photo px of its rectangle's centre and at least 8 photo px from every edge of the rectangle; the same lens position (the rectangle centre) then shows the Sign in the Art_Baseline drawing and in a redraw.
4. WHILE the Image_Magnifier is on, WHEN the Player clicks the rectangle centre of `SIX_FINGER`, `CERT_TEXT`, `INSIGNIA`, `NAMEPLATE` or `ACCOUNT` (where R6.3 puts the drawn Sign) with the mouse at 1280 × 720 or 1920 × 1080, THE Game SHALL respond as IR-R17.6 and IR-R19.9 set, and WHEN the Player clicks the point (20, 20) of either photo, outside every rectangle, THE Game SHALL respond as IR-R17.7 sets (no Action).
5. THE UI SHALL put no DOM `id`, `data-testid` or `data-evidence` inside a Magnifier_Photo, because the Image_Magnifier renders the photo a second time inside its lens (`src/ui/magnifier/ImageMagnifier.tsx`; `investigation-room/HANDOFF.md` line 51).
6. WHILE the cabinet screen is open, THE UI SHALL show a Family_Photo in which a Reviewer recognises a mother and her adult son at both viewport sizes, with its caption kept as DOM Evidence_Text (IR-R16.1).
7. THE Static_Build SHALL contain every photo the UI shows, and THE UI SHALL load none of them from the network (IR-R26.2, IR-R26.3).

### Requirement 7: Readable evidence and visible focus

**User Story:** As a Player, I want every piece of evidence text to stay sharp and every focused control to stay visible, whatever the art does around them.

#### Acceptance Criteria

1. THE UI SHALL keep every Evidence_Text as DOM text of at least 16 CSS px with a contrast of at least 4.5:1, uncovered by any image or effect layer, at 1280 × 720 and 1920 × 1080 (IR-R24.1 to IR-R24.6, RD-R19.1 to RD-R19.6).
2. THE UI SHALL render Vietnamese diacritics intact in every Evidence_Text on a screen the Art_Pass touches (IR-R25.6), checked in VI and EN.
3. WHILE a control on a screen the Art_Pass touches has keyboard focus, THE UI SHALL show its focus indicator uncovered by any photo, image or effect layer; the focus order stays as IR-R11 sets.
4. THE readable-evidence journey `tests/e2e/readability.spec.ts` (`investigation-room/12.7`) SHALL pass unchanged on every Art_Pass head.

### Requirement 8: Behavior that stays as specified

**User Story:** As the owner of the room specs, I want the art pass to leave every approved behavior where the specs put it, so that a prettier room does not break play.

#### Acceptance Criteria

1. THE Art_Pass SHALL keep Reduce effects as IR-R23.5, IR-R23.10 to IR-R23.14 and RD-R18.1 to RD-R18.7 set.
2. THE Art_Pass SHALL keep every timing as IR-R23.7 and the step schedule behind RD-R3.3 set.
3. THE Art_Pass SHALL keep the Camera poses as IR-R7.3, IR-R7.6 and RD-R4.6 set.
4. THE Art_Pass SHALL keep collision as IR-R8.4 and IR-R8.5 set.
5. THE Art_Pass SHALL keep the Interaction_Point anchors and targeting as IR-R7.4 and IR-R10.1 to IR-R10.6 set, with `raycast` disabled on every decorative mesh.
6. THE Art_Pass SHALL keep one Canvas and one Room geometry from ACT1 to ACT4 (IR design DD-13, RD-R4.1) and the layer order of IR-R2.6.
7. WHILE the Beat 3 shake runs (RD-R8.6, `rewind-and-debrief/11.2`), THE Art_Pass SHALL leave every DOM Evidence_Text still (RD-R19.3).

### Requirement 9: HUD and menu

**User Story:** As the user who approved the HUD and menu, I want the art pass to leave them alone and only report what is visibly broken.

#### Acceptance Criteria

1. THE Art_Pass SHALL make no style change to the HUD, the Start, Case select and Briefing screens or the Pause_Menu.
2. WHEN a capture at 1280 × 720 or 1920 × 1080 shows a visible HUD or menu bug (overlap, clipping, cut text, a control off screen), THE Art_Pass SHALL record it in the capture log rows of the task that saw it (`design.md` "Capture log") with the Shot, viewport, Language and steps to reproduce, and SHALL hand it to the owner of the file.

### Requirement 10: Assets, credits and the static build

**User Story:** As a maintainer of a public repository, I want every new asset to be local, licensed and credited, so that the build stays static and the repo stays open source.

#### Acceptance Criteria

1. THE Art_Pass SHALL make new 3D surfaces from React Three Fiber meshes and `THREE.DataTexture` textures, and SHALL add a model file only under the GLB gate of `design.md`, for at most one object.
2. WHERE an external asset is added, THE repository SHALL record its source URL and license in `src/world/assets/CREDITS.md`, with a license as IR-R7.5 allows.
3. THE Static_Build SHALL contain every texture, image and model the Art_Pass uses, and THE Game SHALL fetch none of them from another origin (IR-R26.2, IR-R26.3, RD-R21.2).
4. THE repository SHALL list every art file the Art_Pass adds in `src/world/assets/CREDITS.md` as original work, in the J-8 turn of `design.md` "Ownership and turns": task 5 supplies the lines for the World files of tasks 2, 3 and 5 and task 6 for the photo files, and each either appends its lines itself or hands them to the `rewind-and-debrief` implementer that J-8 names; task 7 checks on the QA head that every supplied file name is in `CREDITS.md`; a raster photo (`design.md` DD-4) is listed as "original work made for this project by `<contributor handle>`", and the PR that adds it states who made it and how and attaches its source or layered working file.

### Requirement 11: Same-angle measurement and keep or drop

**User Story:** As a Reviewer, I want before and after evidence from the same position on the same machine, so that I keep only art that pays for its cost.

#### Acceptance Criteria

1. THE capture journey SHALL record each Shot of `design.md` at 1280 × 720 and 1920 × 1080 on the base commit before a change and on the task head after it, as Same_Angle_Pairs.
2. THE performance probe SHALL record, per Shot and on the Capture_Machine, the p50 and p95 frame time, the draw calls and triangles per frame and the shader programs linked, and the build SHALL record the initial-load size of `dist/assets` (raw and gzip).
3. THE capture log SHALL record a real baseline from the Art_Baseline before any Art_Pass change merges, and SHALL compare each later measurement only with a measurement of the same Shot on the same Capture_Machine, build command, browser version, renderer string and viewport.
4. IF a change exceeds a regression threshold of `design.md` and its Same_Angle_Pair does not meet that row's keep criterion, THEN THE task SHALL drop the change and record the drop with its numbers in its capture log rows (`design.md` "Capture log").
5. THE Art_Pass SHALL use no audit score and no frame rate measured on another machine as an acceptance condition.

## Delivery priorities

| Priority | Requirements | Exit evidence |
|---|---|---|
| P0 | R1, R2, R3, R4, R5, R7, R8, R9, R10, R11 | Same_Angle_Pairs of every P0 Shot at both sizes, the performance table against the baseline, the journeys green |
| P1 | R6 | Lens Same_Angle_Pairs for the five Signs and the Family_Photo, the magnifier hit journey green, a keep or drop entry per photo |

P1 may be deferred. The P0 capture round is delivered in either case.

## Criteria awaiting a human look on a real device

These need a person at a desktop screen; a journey only gathers the captures. No criterion of this spec needs listening, because the Art_Pass adds no sound.

- R2.1: the window, Desk, side shelf and wall board stand out from the wall behind them.
- R2.4: lived-in, not abandoned.
- R3.1: the passbook is the first focal point from the door (the luminance rule of R3.1 is measured; the focal point is judged).
- R3.3: the chair, Desk legs and wastebasket do not appear to float.
- R3.4: the rain reads as seen through glass, behind the bars and curtains.
- R4.1: the same room is recognised from the Seat_View.
- R4.3: the materials read as warm and dim, then as cold red.
- R5.1 and R5.2: "account frozen" and "rising profit" read from the Screen_Graphics.
- R5.4: the phone shape is recognisable from the OBJ_05 Shot.
- R5.5 and R5.6: the Phone_Cluster vibrates as one and stays still under Reduce effects (once `rewind-and-debrief/11.3` and J-3 have merged; until then R5.5 is "blocked on J-3").
- R6.1 and R6.6: each Sign and the mother and son are easier to recognise.

## Decisions made in this document

- **D-1** Screen_Graphics carry no letters or digits. Text in a 3D texture would need a VI and an EN variant and would break IR-R25.1; the words stay in the DOM screens.
- **D-2** Focused light is shown with Light_Pool textures and Contact_Shadows, not new light sources. Each added point light costs a shader recompile, and the Art_Baseline keeps the Present lights at four point lights for first-frame compile time. A Light_Pool shades instead of glowing, so the rewind light cut (RD-R3.1) and its Reduce-effects fade still darken the whole Room.
- **D-3** "The W→E path" means IR-R10.6: hold W from the Spawn_Point, then press E on OBJ_01 (R3.2).
- **D-4** The "two room corners" of P0 are the Work_Corner and the Family_Corner.
- **D-5** The Art_Pass is measured on one Capture_Machine per task. CI runs headless software WebGL, which is valid for pose and pixel checks but not for frame time.

## Open questions

- **OQ-1** Which are the "two reference games" that R6.2 forbids copying? They are not named in the repository. R6 photos cannot be signed off until the spec owner names them.
- **OQ-2** The UI/UX audit and the master handoff named as editorial inputs were not found in the repository or on the authoring machine. Shots they describe are "awaiting capture" in `design.md`.
- **OQ-3** `.kiro/steering/visual-direction.md` and `.kiro/specs/rewind-and-debrief/run-state.md` still name PR #36 at `16ac576` as the baseline. The steering owner decides whether to update them; this spec does not edit them.
- **OQ-4** On the Art_Baseline the window is a pane on the wall face, with no opening: the art north wall plane sits at `minZ + 0.0015`, the `window-pane` block from `minZ` to `minZ + 0.02` and the opaque backdrop at `minZ + 0.0215`. The 23:15 rain falls at `minZ − 0.5` (`FLASHBACK_WINDOW.rainZ` in `flashbackBlocks.ts`), behind all three, so by code reading it cannot be seen (RD-R4.2). Task 1.1 captures it on screen. Moving the rain is a change to a `rewind-and-debrief` file; `design.md` join point J-5 gives the z slot it needs, and the decision stays with the `rewind-and-debrief` spec owner.
