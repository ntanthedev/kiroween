# Requirements Document

## Introduction

`case-02-ohio-study-room` specifies the bespoke 3D environment (`src/world/case02/`), dedicated first-person rig and targeting (`Case02PlayerRig`, `Case02Targeting`, `Case02InteractionMarkers`), multi-app 2D forensic interfaces and phase screens (`src/ui/case02/`), `src/app/App.tsx` dual-case scene mounting, and headless zero-OS-mouse-lock Playwright journeys (`tests/e2e/helpers/virtualPointerLock.ts`, `tests/e2e/case-02-the-other-end.spec.ts`) for **"Case #02: The Other End"** (*Hồ sơ #02 — Đầu dây bên kia*).

**Sources.**
1. Canonical case brief: [`docs/story/CASE_02_THE_OTHER_END.md`](../../../docs/story/CASE_02_THE_OTHER_END.md).
2. Expanded authoritative scripts: [`docs/story/case-02-the-other-end.md`](../../../docs/story/case-02-the-other-end.md) (EN) and [`docs/story/case-02-the-other-end.vi.md`](../../../docs/story/case-02-the-other-end.vi.md) (VI).
3. Companion engine & schema spec: [`.kiro/specs/case-02-the-other-end/requirements.md`](../case-02-the-other-end/requirements.md) (`C2E-R*`).
4. Workspace steering & baseline specs: `.kiro/steering/{product,tech,structure,visual-direction}.md`, `AGENTS.md`, and Case #01 format baselines (`.kiro/specs/{investigation-room,case-01-environment-art,rewind-and-debrief}/*`).

**IDs.** Acceptance criteria use stable `R<requirement>.<item>` IDs (for example `R4.5`). Correctness properties use `P1`–`P10`.

**Boundaries & Zero Case #01 World/UI Regression.**
- Case #02 renders a **completely bespoke `6.4 m × 7.2 m × 2.85 m` Suburban Ohio Retired Teacher's Study-Den (`MargaretStudyRoom`)** and MUST NEVER mount Case #01's `<Room />`, `FlashlightRig`, `SceneScares`, or cold horror lighting (`R1.1`, `R1.2`).
- Case #01 files (`src/world/room/**`, `src/world/art/**`, `src/world/flashback/**`, `src/world/scares/**`, `src/world/FlashlightRig.tsx`, `src/world/PlayerRig.tsx`, `src/world/Targeting.tsx`, `src/ui/hud/Hud.tsx`, `src/ui/screens/StartMenu.tsx`, `src/ui/overlays/**`) MUST NOT be modified (`R1.3`).
- All production files under `src/world/case02/**` and `src/ui/case02/**` MUST pass `eslint.config.js` (`worldBoundary`, `uiBoundary`, `noRemoteBoundary`), `src/ui/selectors-only.test.ts` (zero `.run` property access!), and `src/interaction/pointerLock.clickSites.test.ts` (`R1.4`–`R1.7`).

**Out of Scope.** Pure Case #02 reducer rules, `Case02Data` Zod validation, and `case02.{en,vi}.ts` required-key schema checks belong to `.kiro/specs/case-02-the-other-end/`. Recorded voice acting, external 3D `.glb` assets, online APIs, touch controls, and Case #03 gameplay are out of scope.

---

## Glossary

- **MargaretStudyRoom**: The standalone React Three Fiber 3D architectural shell (`src/world/case02/MargaretStudyRoom.tsx`) representing Margaret Wilson's `6.4 m × 7.2 m × 2.85 m` suburban Ohio study-den across `ACT1`–`ACT4`.
- **CASE02_LAYOUT**: Pure numeric layout module (`src/world/case02/case02Layout.ts`) defining `CASE02_ROOM_BOUNDS` (`[-3.2, 3.2] × [-3.6, 3.6]`), `CASE02_ROOM_HEIGHT` (`2.85`), `CASE02_ENTRY_START`, `CASE02_SPAWN_POINT`, `CASE02_COLLISION_SET`, `CASE02_OBJ_ANCHORS` (`OBJ_01`–`OBJ_06`), `CASE02_OCCLUDERS`, and `CASE02_SEAT_FRAMINGS`.
- **Case02PresentScene**: `ACT1`/`ACT2` (`20:15`) 3D scene slot (`src/world/case02/Case02PresentScene.tsx`) rendering warm late-evening study lighting, `$48,500` credenza/desk dossier props, rain behind the North bay window glass, `Case02PlayerRig`, `Case02Targeting`, and `Case02InteractionMarkers`.
- **Case02FlashbackScene**: `ACT3`/`ACT4` (`19:12`–`19:14`) 3D scene slot (`src/world/case02/Case02FlashbackScene.tsx`) seating the camera at Margaret's Windsor desk chair, hiding foreground `$48,500` receipts, and smoothly easing the screen-attention glow when `attentionActive` turns `false`.
- **Case02Textures**: Deterministic Mulberry32 `Uint8Array -> THREE.DataTexture` procedural PBR texture module (`src/world/case02/case02Textures.ts`) with zero `CanvasTexture` and zero 3D glyphs/letters/digits.
- **Contact_Shadow**: Grounded dark alpha decal plane placed beneath furniture legs, armchair, end-table, planner, and desktop stand so no prop appears to float.
- **Desktop_OS_Overlay (`OBJ_04`)**: Windows 11-inspired Multi-App Desktop workspace (`src/ui/case02/overlays/MargaretComputer.tsx`) with suburban wallpaper, centered taskbar (`20:15`), read-only context apps, and all 4 badged `"Simulated dossier material"` / `"Tư liệu mô phỏng"` forensic apps (`E1`, `E2`, `E4`, `E6`).
- **Portrait_Phone_Overlay (`OBJ_05`)**: Unlocked portrait smartphone (`src/ui/case02/overlays/MargaretPhone.tsx`) with top notch/status bar (`20:15`) and 5 apps (**Recents/Call Log** -> `19:14` `26m 18s` outgoing call `E3`, **Contacts**, **Messages**, **Photos**, **Notes**).
- **Virtual_Pointer_Lock_Harness**: Test-only Playwright init-script helper (`tests/e2e/helpers/virtualPointerLock.ts`) virtualizing `Element.prototype.requestPointerLock`, `Document.prototype.exitPointerLock`, and `document.pointerLockElement` in headless Chromium so production `AppPointerLockPort` runs end-to-end with zero Win32/OS mouse cursor capture.

---

## Requirements

### Requirement 1: Architectural boundaries and zero Case #01 regression

**User Story:** As an integrator, I want Case #02's 3D study and multi-app UI mounted in clean parallel modules without touching Case #01's room, rig, or HUD, so that Case #01 remains 100% untouched.

#### Acceptance Criteria

1. `R1.1` WHEN `getCase02LifecyclePhase(case02Store.getState())` is `'ACT1'`, `'ACT2'`, `'ACT3'`, or `'ACT4'`, `src/app/App.tsx` (`Case02GameLayers`) SHALL mount `<Scene room={<MargaretStudyRoom />} ... />` with `CASE02_SPAWN_POINT` as initial pose report, and SHALL NEVER mount Case #01's `<Room />`, `<PresentProps />`, `<FlashbackDirector />`, `<FlashlightRig />`, or `<SceneScares />`.
2. `R1.2` WHILE `case02Phase` is `'ACT1'` or `'ACT2'`, the `<Scene>` slot SHALL mount `<Case02PresentScene />`, `<Case02PlayerRig />`, `<Case02Targeting />`, and `<Case02InteractionMarkers />`; WHILE `case02Phase` is `'ACT3'` or `'ACT4'`, the `<Scene>` slot SHALL mount `<Case02FlashbackScene />` inside the same persistent `<Canvas>` without remounting `<MargaretStudyRoom />`.
3. `R1.3` NO task of this spec SHALL edit `src/world/room/**`, `src/world/art/**`, `src/world/flashback/**`, `src/world/scares/**`, `src/world/FlashlightRig.tsx`, `src/world/PlayerRig.tsx`, `src/world/Targeting.tsx`, `src/ui/hud/Hud.tsx`, `src/ui/screens/StartMenu.tsx`, or Case #01 overlays under `src/ui/overlays/**`.
4. `R1.4` PRODUCTION files under `src/world/case02/**` SHALL import zero modules from `src/ui`, `src/app`, `src/cases`, or `src/locales`, and production files under `src/ui/case02/**` SHALL import zero modules from `src/world` or `src/app` (`eslint.config.js`).
5. `R1.5` PRODUCTION files under `src/world/case02/**` and `src/ui/case02/**` SHALL contain zero network API identifiers (`fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `eslint.config.js` `noRemoteBoundary`).
6. `R1.6` PRODUCTION files under `src/world/case02/**` and `src/ui/case02/**` SHALL pass `src/ui/selectors-only.test.ts` with zero `.run` or `['run']` accesses and zero direct property reads on `getState()`.
7. `R1.7` PRODUCTION files SHALL pass `src/interaction/pointerLock.clickSites.test.ts`: native `requestPointerLock`/`exitPointerLock` stay solely in `src/app/pointerLockPort.ts`, and `channel.pointerLock.request(` is called only from the allow-listed sites (`ClickToContinue.tsx`, `PointerLockGate.tsx`, `closeOverlay.ts`, `DeductionBoard.tsx`, `Case02Board.tsx`, `PauseMenu.tsx`).

---

### Requirement 2: Bespoke `6.4 m × 7.2 m × 2.85 m` Suburban Ohio Study-Den (`MargaretStudyRoom`)

**User Story:** As a player stepping into Margaret Wilson's home in Ohio, I want to explore a warm, lived-in retired teacher's study-den that feels completely distinct from Ms. Lan's Vietnamese house, so that the setting immediately grounds Margaret's life and dignity.

#### Acceptance Criteria

1. `R2.1` `MargaretStudyRoom` SHALL build a `6.4 m × 7.2 m × 2.85 m` interior (`x ∈ [-3.2, 3.2]`, `z ∈ [-3.6, 3.6]`, `y ∈ [0, 2.85]`) with honey-oak hardwood plank flooring, a centered oval braided autumn rug, sage-oatmeal Craftsman upper wallpaper, white Shaker wainscoting (`y ∈ [0, 0.95]`) with chair rail and recessed panels, white crown molding (`y ∈ [2.73, 2.85]`), and a 6-panel white Colonial entry door on the South wall (`z = 3.6`, `x = -0.95`).
2. `R2.2` THE North wall (`z = -3.6`, `x = 0.15`) SHALL feature a 6-pane Colonial sash bay window with cream sheer curtains, an exterior wet porch overhang, autumn Ohio maple silhouettes, a warm amber suburban streetlamp glow, animated rain streaks in the exterior rain slot, and a transparent glass streak plane (`renderOrder={2}`) drawn in front of the rain and behind the mullions and curtains.
3. `R2.3` THE East wall (`x = 3.2`) SHALL feature a red-brick fireplace hearth (`x ∈ [2.65, 3.20]`, `z ∈ [-1.10, 0.70]`) with subtle dying amber embers behind a brass fire screen, an oak/white mantel shelf (`y = 1.38`), and `OBJ_03`: a framed autumn portrait of Margaret & Emily, a brass-on-walnut `"34 Years — Maple Grove Elementary"` plaque silhouette, and a wooden mantel clock.
4. `R2.4` THE West wall (`x = -3.2`) SHALL feature twin built-in oak bookcases (`BOOKCASE_NORTH_BOX` and `BOOKCASE_SOUTH_BOX`) filled with color-grouped books and teacher binders flanking the wide linen-oak Evidence & Hypotheses Corkboard (`OBJ_06`, `z ∈ [-0.85, 0.35]`, `y ∈ [1.05, 1.95]`).
5. `R2.5` THE North study zone SHALL feature a solid-oak teacher's study desk (`x ∈ [-1.55, 0.35]`, `z ∈ [-2.25, -1.45]`, `y = 0.76`) with four legs, modesty apron, a green-glass brass banker's lamp, Margaret's open spiral teacher's planner (`OBJ_01` at `x = -0.95, y = 0.80, z = -1.95`), a 24-inch silver All-in-One Desktop PC (`OBJ_04` at `x = -0.10, y = 1.04, z = -1.95`), and a Windsor captain's desk chair.
6. `R2.6` THE Northwest corner SHALL feature a mahogany filing credenza (`x ∈ [-3.05, -1.95]`, `z ∈ [-3.55, -2.95]`, `y = 0.82`) holding the accordion invoice folder and redacted bank statements (`OBJ_02` at `x = -2.45, y = 0.88, z = -3.20`).
7. `R2.7` THE Southeast reading nook SHALL feature a forest-green tufted armchair (`x ∈ [1.85, 2.75]`, `z ∈ [1.75, 2.65]`), a warm brass floor lamp (`x = 2.90, z = 2.90`), and a round walnut end-table (`x ∈ [1.25, 1.75]`, `z ∈ [1.35, 1.85]`, `y = 0.64`) holding a ceramic chamomile tea mug with saucer and Margaret's unlocked smartphone on an angled charging dock (`OBJ_05` at `x = 1.50, y = 0.74, z = 1.60`).
8. `R2.8` WHEN the Camera stands at `CASE02_SPAWN_POINT` (`x = -0.95, y = 1.60, z = 2.40, yawDeg = 180, pitchDeg = -27`), `OBJ_01` (planner), `OBJ_04` (24" desktop), `OBJ_06` (West corkboard), and the North Colonial bay window SHALL all lie within the `60° × 16:9` camera frustum.

---

### Requirement 3: Procedural PBR `THREE.DataTexture` materials, lighting budget, and two-state scene visuals

**User Story:** As a player and maintainer, I want rich wood, brick, wallpaper, rug, and screen textures built deterministically with zero external assets, zero 3D text, and calm non-horror lighting that responds to `Reduce effects`.

#### Acceptance Criteria

1. `R3.1` ALL 3D textures in `src/world/case02/case02Textures.ts` SHALL be deterministic cached `THREE.DataTexture` singletons generated via seeded Mulberry32 math (`Uint8Array` RGBA), with **zero `THREE.CanvasTexture`, zero external image/model URLs, and zero letters, digits, or words drawn into any 3D texture**.
2. `R3.2` EVERY architectural, prop, shadow, and rain mesh in `src/world/case02/**` SHALL set `raycast={noRaycast}` so decorative geometry never intercepts or slows down `Case02Targeting`.
3. `R3.3` EVERY floor-standing furniture group (desk legs, credenza, bookcases, armchair, end-table, floor lamp) and desk-top focal prop (planner, 24" desktop stand, tea mug) SHALL include a soft `Contact_Shadow` decal plane (`depthWrite={false}`) and rest flush on its supporting surface (`minY = 0` or exact tabletop `maxY`) so zero objects float or clip awkwardly into walls.
4. `R3.4` BOTH `Case02PresentScene` (`ACT1`/`ACT2`) and `Case02FlashbackScene` (`ACT3`/`ACT4`) SHALL keep active Three.js light sources within `<= 4` `PointLight`s + `1` `AmbientLight` and `0` `SpotLight`s to prevent WebGL shader-variant stalls on software renderers.
5. `R3.5` WHILE `case02Phase` is `'ACT1'` or `'ACT2'`, `Case02PresentScene` SHALL light the room in warm late-evening study tones (`20:15`: brass banker's lamp pool, SE floor lamp & hearth amber warmth, cool rainy North window rim, multi-window desktop glow) and display the `$48,500` invoice dossier props (`visible={true}`).
6. `R3.6` WHILE `case02Phase` is `'ACT3'` or `'ACT4'`, `Case02FlashbackScene` SHALL hide foreground `$48,500` receipt meshes (`visible={false}`), seat the Camera smoothly across `CASE02_SEAT_FRAMINGS` (`BEAT_1`, `BEAT_2`/`DECISION`, `OUTCOME` per choice), show a glyph-free web-alert screen graphic while `attentionActive` is `true`, and smoothly ease the screen-attention glow and monitor graphic to calm study warmth as soon as `attentionActive` becomes `false` (`BOOKMARKED_SUPPORT`, `CALL_EMILY`, or `ACT4`).
7. `R3.7` WHERE `reduceEffects` is `true`, `Case02PresentScene` and `Case02FlashbackScene` SHALL eliminate subtle light/emissive oscillation, freeze or steady-fade transitions without flicker (`<= 3` flashes/s, specifically `0` flashes), and hold all motion while `pauseOpen` is `true`.

---

### Requirement 4: Dedicated `Case02PlayerRig`, `Case02Targeting`, and walked-pose reachability

**User Story:** As a player walking around Margaret's study, I want smooth collision against every piece of study furniture and accurate `2.0 m` targeting on all six objects, without altering Case #01's `PlayerRig` or `Targeting`.

#### Acceptance Criteria

1. `R4.1` `Case02PlayerRig` (`src/world/case02/Case02PlayerRig.tsx`) SHALL run the `1500 ms` entry move from `CASE02_ENTRY_START` (`x = -0.95, y = 1.60, z = 3.25, yawDeg = 180, pitchDeg = -8`) to `CASE02_SPAWN_POINT` (`x = -0.95, y = 1.60, z = 2.40, yawDeg = 180, pitchDeg = -27`) on `ACT1` mount and on `channel.onRunReset`, holding `channel.transitionPlaying` `true` until the first frame at `CASE02_SPAWN_POINT` renders.
2. `R4.2` WHILE `cameraOwner(phase) === 'player'`, `pointerLock === 'locked'`, and `inputGate === 'room'`, `Case02PlayerRig` SHALL integrate `WASD` (`walkDisplacement`, `2.0 m/s`, normalized diagonals) through `resolveMove(..., CASE02_COLLISION_SET, 0.30)` and mouse look (`applyLook`, ±85° pitch clamp), keeping the player's `0.30 m` body circle inside `CASE02_ROOM_BOUNDS` and outside all 8 furniture boxes of `CASE02_COLLISION_SET`.
3. `R4.3` ACROSS `ACT1 -> ACT2 -> ACT1` (`OPEN_CASE02_BOARD` / `CLOSE_CASE02_BOARD`), `Case02PlayerRig` SHALL stay mounted and preserve the exact Camera position and rotation held before opening the board.
4. `R4.4` `Case02Targeting` (`src/world/case02/Case02Targeting.tsx`) SHALL evaluate `pickTarget` each frame while `pointerLock === 'locked'` against `CASE02_OBJ_ANCHORS` (`OBJ_01`–`OBJ_06`) and `CASE02_OCCLUDERS` (`INTERACTION_RANGE = 2.0 m`, `INTERACTION_RADIUS = 0.40 m`), writing `channel.target` only on change and clearing `channel.target` to `null` whenever `pointerLock !== 'locked'`.
5. `R4.5` `Case02InteractionMarkers` (`src/world/case02/Case02InteractionMarkers.tsx`) SHALL render a subtle warm-brass selection ring/highlight around `CASE02_OBJ_ANCHORS[target]` while `channel.target` is non-null.
6. `R4.6` WHEN the player holds `KeyW` from `CASE02_SPAWN_POINT` with zero mouse movement until `DESK_BOX` stops movement (`x = -0.95, z = -1.15`), `Case02Targeting` SHALL make `'OBJ_01'` the active Target at both `60 Hz` and `30 Hz`.
7. `R4.7` EVERY Interaction_Point `OBJ_01`–`OBJ_06` SHALL lie strictly outside every box in `CASE02_OCCLUDERS` and have a verified walked pose in `CASE02_LAYOUT` reachable from `CASE02_SPAWN_POINT` via `walkDisplacement` + `resolveMove` from which `pickTarget` returns that exact `PointId`.

---

### Requirement 5: Case Select unlock, Pre-Briefing Guidance, and Enlarged Compact Mission HUD

**User Story:** As a player entering Case #02, I want consistent `701ab88` guidance on the briefing screen and an enlarged, clear Mission HUD in the study that automatically compacts when I inspect documents or open the board.

#### Acceptance Criteria

1. `R5.1` WHEN `<CaseSelect store={store} case02Store={result.case02.store} />` renders in `App.tsx`, `case_01_dem_xe_so` and `case_02` SHALL both render with `data-status="UNLOCKED"`, selecting `case_02` SHALL dismiss any open notice on `store` and dispatch `selectCase02()` on `case02Store`, and `case_03` SHALL render `data-status="COMING_SOON"` iff `case01Finished || case02Finished` (displaying `caseSelect.case03ComingSoonNotice`, dismissible via button or `Escape`).
2. `R5.2` WHILE `case02Phase === 'CASE_BRIEFING'`, `Case02Briefing` (`data-testid="case02-briefing"`) SHALL render `<BriefingGuidance language={language} />`, Margaret Wilson's caller card & pulsing warm waveform, the intake quote & consent transcript (`data-evidence`), gentle evening rain call audio (`sound.play('callRingWithRain')` cleaned up on unmount), `Open Dossier & Examine Room` (`data-testid="case02-briefing-accept"` -> `acceptCase02()`), and a `Back to Case Board` control (`data-testid="case02-briefing-back"` -> `exitCase02ToBoard()`).
3. `R5.3` WHILE `case02Phase` is `'ACT1'` or `'ACT2'`, `Case02Hud` SHALL render the enlarged Top-Left Mission & Objectives card (`data-testid="hud-top-left"`) with `data-compact="false"` in Room Mode (`channel.overlay === null && enginePhase === 'ACT1'`) and `data-compact="true"` whenever `channel.overlay !== null` or `enginePhase === 'ACT2'`.
4. `R5.4` `Case02Hud` SHALL display `case02.case.title`, `case02.hud.location`, `data-testid="clue-counter"` (`X/6`), `data-testid="hud-mission-badge"`, `data-testid="hud-objective"`, `data-testid="hud-question"`, `data-testid="hud-stage-tip"`, top-right `data-testid="hud-clock"` (`20:15`) and `data-testid="hud-pause"` (`II`), bottom-left `<HudControlsHint />` (`WASD · Mouse · E`, **without** `hud-flashlight`), bottom shortcut bar (`Tab: Journal | Q: Evidence Board | H: Assistant`), `crosshair` (when locked in Room Mode), `Case02LabelBar`, `Case02ClueNotice`, `Case02HintPanel`, and `ClickToContinue`.

---

### Requirement 6: Windows 11-inspired Multi-App Desktop OS (`OBJ_04`)

**User Story:** As an investigator examining Margaret's 24-inch desktop computer, I want an authentic consumer Windows 11 workspace where I can open her browser, HTML source inspector, OS event viewer, remote session audit log, and public search tools—all clearly badged as simulated dossier material.

#### Acceptance Criteria

1. `R6.1` WHEN the player presses `E` on `OBJ_04`, `MargaretComputer` (`data-testid="case02-obj04-screen"`) SHALL open a Windows 11-inspired widescreen All-in-One Desktop OS featuring an autumn Ohio desktop wallpaper, desktop app shortcuts, a centered bottom taskbar (`data-testid="case02-desktop-taskbar"`) with system tray clock `20:15`, and window/tab switching accessible from both the desktop/taskbar and the forensic window tab bar.
2. `R6.2` `MargaretComputer` SHALL include **2 read-only everyday context apps** (*Maple Grove Lesson Notes* and *Email Draft to Emily*) that enrich Margaret's character, carry **zero `data-evidence` attributes**, and dispatch **zero engine actions**.
3. `R6.3` EVERY forensic app/tab inside `MargaretComputer` SHALL display a visible **`Simulated dossier material`** / **`Tư liệu mô phỏng`** badge (`data-testid="case02-simulated-badge"`).
4. `R6.4` **Forensic App 1 — Browser (*Ohio Daily Digest* + Pop-up + HTML Source Inspector, `E1`):** SHALL show the simulated URL `https://ohio-daily-digest.example/local-news`, the local news article overlaid by the fake tech-support pop-up (`+1 (800) 555-0194`), an **HTML Source Inspector** pane revealing the embedded `<div class="ad-slot-popup-frame">` DOM node inside the article page, and the action button (`data-testid="case02-obj04-tab1-action"`) dispatching `inspectSavedAlertTab()` (reflecting `marks.e1Inspected` on reopen).
5. `R6.5` **Forensic App 2 — OS Event Viewer + Official Support Guide (`E2`):** SHALL show a side-by-side comparison of the Windows-style Security Event Viewer (`19:00`–`19:30`: 0 system security alerts, plus the single-log epistemic caveat) and Margaret's bookmarked Simulated Official Support Guide (`https://support-docs.system-help.example/alerts`), with `data-testid="case02-obj04-tab2-action"` dispatching `compareSecurityAndGuide()` (reflecting `marks.e2Inspected` on reopen).
6. `R6.6` **Forensic App 3 — Remote Support Audit Log (`E4`):** SHALL show the saved remote-support audit log table with session start timestamp **`19:22:08`** (`19:22`), with `data-testid="case02-obj04-session-action"` dispatching `inspectSessionLog()` (reflecting `marks.e4Inspected` on reopen).
7. `R6.7` **Forensic App 4 — Simulated Public Lookup: Shared-Source Diff + Business Registry (`E6`):** SHALL present both (a) the side-by-side **Shared-Source Article Diff** highlighting `"According to the announcement…"` / `"Theo thông báo…"` across both articles (`data-testid="case02-obj04-trace-action"` -> `tracePublicArticles()`) and (b) the **Business Registry** lookup for `"Westbridge Support"` showing no verified link to Margaret's invoice (`data-testid="case02-obj04-business-action"` -> `checkSameNameBusiness()`), completable in either order and reflecting `marks.articleSourceTraced` and `marks.sameNameChecked` on reopen.

---

### Requirement 7: Portrait 5-App Smartphone (`OBJ_05`) and Skeuomorphic Room Overlays (`OBJ_01`, `OBJ_02`, `OBJ_03`)

**User Story:** As a player inspecting Margaret's phone, planner, invoices, and fireplace mantel, I want tactile, readable interfaces matching `701ab88`'s portrait smartphone and paper dossier craftsmanship.

#### Acceptance Criteria

1. `R7.1` WHEN the player presses `E` on `OBJ_05`, `MargaretPhone` (`data-testid="case02-obj05-screen"`) SHALL open an **unlocked** Portrait Smartphone (zero PIN lock screen) with top notch/status bar (`20:15`, signal, battery), bottom home indicator pill, and navigation across **5 apps**:
   - **Recents / Call Log** (`calls`, forensic): displays the **`19:14` Outgoing Call** to `+1 (800) 555-0194`, duration **`26m 18s`**, plus subsequent calls to `Emily` (`19:48`) and `County Bank` (`19:56`), with `data-testid="case02-obj05-check"` dispatching `checkOutgoingCall()` and reflecting `marks.callLogChecked`.
   - **Contacts** (`contacts`, read-only): `Emily (Daughter — Favorites)`, `County Bank Fraud Desk`, `Maple Grove Elementary`.
   - **Messages** (`messages`, read-only): supportive SMS thread with Emily (zero `data-evidence`, zero trap/flood).
   - **Photos** (`photos`, read-only): bespoke inline vector SVG autumn portrait of Margaret & Emily under Ohio maples (`MargaretEmilyPhotoArt`).
   - **Notes** (`notes`, read-only): everyday book-club & volunteer reading reminders (zero `data-evidence`).
2. `R7.2` WHEN the player presses `E` on `OBJ_01`, `NotebookCloseup` (`data-testid="case02-obj01-screen"`) SHALL render a skeuomorphic wire-bound spiral Teacher's Planner spread showing Margaret's handwritten last-page entry **`"Daniel — Westbridge Support"`** (`+1 (800) 555-0194`), with `data-testid="case02-obj01-check"` dispatching `checkNotebookEntry()` and reflecting `marks.notebookChecked`.
3. `R7.3` WHEN the player presses `E` on `OBJ_02`, `InvoicesOverlay` (`data-testid="case02-obj02-screen"`) SHALL render an accordion dossier spread containing the printed `"Westbridge Support"` invoice and redacted County Bank wire statement (`****-4819`) totaling **`$48,500 USD`**, with `data-testid="case02-obj02-inspect"` dispatching `inspectInvoices()` and reflecting `marks.e5Inspected`.
4. `R7.4` WHEN the player presses `E` on `OBJ_03`, the mantel overlay (`data-testid="case02-obj03-screen"`) SHALL render `MargaretEmilyPhotoArt`, the `"34 Years — Maple Grove Elementary"` retirement plaque badge, and the non-gating caption, dispatching zero engine actions.
5. `R7.5` WHEN the player presses `Tab` in Room Mode, `Case02Journal` (`data-testid="case02-journal"`) SHALL display all collected `E1`–`E6` cards from `getCase02Journal` (or an empty state) and close cleanly on `Tab`, `Escape`, or `X`.

---

### Requirement 8: SVG-Yarn 3-Verdict Corkboard (`ACT2`), Seated `19:12`–`19:14` POV (`ACT3`), and *The Notebook* Debrief (`ACT4`)

**User Story:** As a player moving from deduction to reconstruction and debrief, I want a tactile yarn-pinned corkboard, a calm seated POV at Margaret's desk, and a warm *Notebook* debrief with PNG Rule Card export and the verified FTC link.

#### Acceptance Criteria

1. `R8.1` WHILE `case02Phase === 'ACT2'`, `Case02Board` (`data-testid="case02-board"`) SHALL render an oak-framed linen corkboard displaying `H1`–`H3`, collected `E1`–`E6` pinned index cards, **SVG yarn connector paths** (`<svg aria-hidden="true">`) linking selected/solved evidence cards to the active/solved hypothesis card, the 3 Verdict buttons (`REFUTED`, `SUPPORTED`, `INSUFFICIENT`), and—when `H2` is selected—the 2 chronology slots (`Earlier (19:14)` -> `Later (19:22)`).
2. `R8.2` WHEN `board.h3SingleSourceCalloutVisible` is `true`, `Case02Board` SHALL display `data-testid="case02-h3-callout"` highlighting `"According to the announcement…"` / `"Theo thông báo…"` with both `Return to dossier` (`data-testid="case02-h3-return-dossier"`) and `Dismiss` (`data-testid="case02-h3-dismiss"`), preserving all collected evidence and solved hypotheses.
3. `R8.3` WHEN `board.timelineVisible` is `true`, `Case02Board` SHALL render the 5-step causal timeline (`data-testid="case02-board-timeline"`) and, while `board.reconstructAvailable` is `true`, enable `data-testid="case02-reconstruct"` (dispatching `pressCase02Reconstruct()` at most once per click/activation).
4. `R8.4` WHILE `case02Phase === 'ACT3'`, `Case02Act3` (`data-testid="case02-act3"`) SHALL render over `Case02FlashbackScene` with top-left stage objective/question, top-right clock (`19:12` -> `19:13` -> `19:14`) and Pause (`II` / `Escape`), the persistent `$48,500` historical-record disclaimer (`data-testid="case02-act3-disclaimer"`), player-paced `Continue` in `BEAT_1`/`BEAT_2`, the 3 `POV_Choice` buttons (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`) in `DECISION` with **zero countdown timer**, and the chosen reaction + 1-sentence explanation + `Open The Notebook` CTA in `OUTCOME`, easing its visual attention frame (`data-attention="eased"`) immediately when `attentionActive === false` and honoring `reduceEffects`.
5. `R8.5` WHILE `case02Phase === 'ACT4'`, `Case02Debrief` (`data-testid="case02-debrief"`) SHALL render *The Notebook* spiral page showing `"Daniel — Westbridge Support"` and the handwritten-style investigator inscription (`data-testid="case02-debrief-notebook-note"`), Margaret & Emily's lines, the 3 structured summary rows, the primary `19:14` choice recap, the inline *"Try another choice from the same moment"* (`19:14`) simulator (`data-testid="case02-debrief-alternatives"`, visually separated under `data-testid="case02-debrief-historical-disclaimer"`), the `1080×1920` PNG Rule Card download button (`data-testid="case02-download-rule-card"` calling `exportRuleCard`), the verified external FTC link (`https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams`, `target="_blank" rel="noopener noreferrer"`), live `VI`/`EN` buttons, `Play Case #02 Again`, and `Back to the case board`.

---

### Requirement 9: Readability, Bilingual Fit, Focus Safety, and Offline Static Build

**User Story:** As a player in either English or Vietnamese on `1280×720` or `1920×1080`, I want every piece of forensic text sharp, unclipped, and accessible by keyboard without accidental triggers.

#### Acceptance Criteria

1. `R9.1` EVERY forensic text element carrying `data-evidence` across `Case02Briefing`, `OBJ_01`–`OBJ_05`, `Case02Journal`, `Case02Board`, `Case02Act3`, and `Case02Debrief` SHALL render as DOM text with computed `font-size >= 16px` and luminance contrast `>= 4.5:1` at both `1280×720` and `1920×1080` in both `'EN'` and `'VI'`, with zero horizontal overflow or clipping.
2. `R9.2` WHEN any `ACT1` overlay or `Case02Board` opens, keyboard focus SHALL move onto its safe `X` close button (`IR-R11.6` pattern), `KeyE` SHALL activate zero overlay buttons, and closing via `X` vs `Escape` SHALL obey the Pointer Lock contract (`X` on the last open overlay requests lock; `Escape` returns to Room Mode showing `ClickToContinue`).

---

### Requirement 10: Mandatory Playwright Zero-OS-Mouse-Lock Automation

**User Story:** As a developer on Windows running automated tests or visual captures, I want Playwright to run strictly headless and virtualize Pointer Lock inside the browser page so automated tests NEVER hijack or lock my physical Windows mouse cursor.

#### Acceptance Criteria

1. `R10.1` NO Case #02 Playwright test, helper, or screenshot/audit command SHALL run with `--headed` or `headless: false`, and NO `.headed.spec.ts` file SHALL be added for Case #02.
2. `R10.2` NO automated Playwright test or script SHALL allow Chromium to invoke native `Element.prototype.requestPointerLock()` (which triggers Win32 `ClipCursor` / OS cursor capture on Windows).
3. `R10.3` `tests/e2e/helpers/virtualPointerLock.ts` SHALL provide `installVirtualPointerLock(page)` using `page.addInitScript` (before `page.goto('/')`) that shims `Element.prototype.requestPointerLock`, `Document.prototype.exitPointerLock`, and `Document.prototype.pointerLockElement` purely inside the test page so that:
   - Calling `target.requestPointerLock()` sets the virtual locked element to `target` and dispatches a real `new Event('pointerlockchange')` on `document` (driving production `DomPorts` -> `AppPointerLockPort.isLockTarget(document.pointerLockElement)` -> `channel.pointerLock` `'locked'` without calling native `requestPointerLock`).
   - Calling `document.exitPointerLock()` (or pressing `Escape` when locked in Room Mode via helper/shim) clears the virtual locked element to `null` and dispatches `new Event('pointerlockchange')` on `document`.
4. `R10.4` `tests/e2e/helpers/virtualPointerLock.ts` SHALL register `afterEach` / `try..finally` cleanup calling `document.exitPointerLock()` inside `page.evaluate` (ignoring closed-page errors) so no virtual or native lock ever survives a test failure.
5. `R10.5` ZERO test-only flags, query parameters, `window.__*` hooks, or lock shortcuts SHALL be added to production `src/**` files (`AGENTS.md`: normal production code path only).
6. `R10.6` `tests/e2e/case-02-the-other-end.spec.ts` SHALL run in `chromium-headless` with `installVirtualPointerLock(page)` and verify the complete player journey from `START_MENU` (`EN` default + live `VI`/`EN` switch) -> `CASE_SELECT` (`case_02` `UNLOCKED`, `case_03` `LOCKED`) -> `Case02Briefing` -> `MargaretStudyRoom` walk & `E` inspection of `OBJ_01`–`OBJ_06` (`E1`–`E6`, `"Simulated dossier material"` badges, compact HUD toggle) -> `ACT2` (`H3` `SUPPORTED` single-source callout + `H2` `19:14 -> 19:22` chronology + all 3 solved + 5-step timeline + `Reconstruct`) -> `ACT3` (`19:12`–`19:14` POV choice + `$48,500` disclaimer + `Reduce effects`) -> `ACT4` (*The Notebook* inscription, inline `19:14` preview, `1080×1920` PNG Rule Card download, FTC link attributes, and `Back to the case board` unlocking `case_03` as `COMING_SOON`), with zero unexpected external network requests.
