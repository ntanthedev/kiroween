# Requirements Document — `case-02-investigation-study`

## Introduction

`case-02-investigation-study` specifies the complete 3D room exploration architecture (`src/world/case02/`), investigator penlight channel (`src/interaction/case02PenlightState.ts`), psychological cyber-intrusion room scares (`C2_SCARE_01`–`C2_SCARE_05`), 2D HUD and five interactive forensic overlays (`src/ui/case02/`), 3-verdict Hypothesis Corkboard (`ACT2`), `Composition_Root` mounting (`src/app/App.tsx`), and zero-OS-mouse-lock headless Playwright acceptance suite (`tests/e2e/helpers/virtualPointerLock.ts`, `tests/e2e/case-02-study-investigation.spec.ts`) for **"Case #02: The Other End"** (*Hồ sơ #02 — Đầu dây bên kia*).

It governs the player experience from `CASE_SELECT` (`case_02` entry) through `CASE_BRIEFING` (`20:45` intake call), `ACT1` (first-person forensic investigation inside Margaret Wilson's `7.6 m × 8.4 m × 3.05 m` 1920s Craftsman 3-Zone Study-Parlor in suburban Ohio), and `ACT2` (the 3-verdict West Wall Corkboard), terminating cleanly at the **`ACT3_Handoff`** when `pressCase02Reconstruct()` transitions `getCase02LifecyclePhase(state)` from `'ACT2'` to `'ACT3'`.

**Sources of Truth.**
1. Canonical case brief: [`docs/story/CASE_02_THE_OTHER_END.md`](../../../docs/story/CASE_02_THE_OTHER_END.md).
2. Expanded bilingual story & master design scripts: [`docs/story/case-02-the-other-end.md`](../../../docs/story/case-02-the-other-end.md) (EN) and [`docs/story/case-02-the-other-end.vi.md`](../../../docs/story/case-02-the-other-end.vi.md) (VI), sections 2–8.
3. Workspace steering & rules: `.kiro/steering/{product,tech,structure,visual-direction}.md`, `AGENTS.md`, and the Case #01 room baseline [`.kiro/specs/investigation-room/requirements.md`](../investigation-room/requirements.md).
4. Companion Case #02 engine contract: [`.kiro/specs/case-02-the-other-end/requirements.md`](../case-02-the-other-end/requirements.md) (`C2E-R*` denotes its acceptance criteria).

**IDs.** Every acceptance criterion carries a stable `R<requirement>.<item>` identifier (`R1.1` through `R17.10`). Correctness properties in `design.md` carry `Property 1`–`Property 16`. Architectural decisions recorded at the end of this document carry `D-1`–`D-14`.

**Out of Scope & 4-Spec Companion Boundaries.**
- **Engine state, schema, locales, and `composeApp` bridge (`case-02-the-other-end`):** Pure `Case02_Engine` reducer/selectors (`src/engine/case02/**`), `src/cases/{case02Schema,validateCase02,case-02}.ts`, `src/locales/case02.{en,vi}.ts`, and `src/app/{case02Bridge,compose}.ts` belong to `.kiro/specs/case-02-the-other-end/`. This spec reads `Case02_State` solely via exported Selectors and mutates it solely by dispatching `Case02Action`s.
- **Procedural PBR textures, parametric 3D prop meshes, SVG illustrations, and 20-shot `perfProbe` (`case-02-environment-art`):** The 18-material Mulberry32 `THREE.DataTexture` suite (`src/world/case02/case02Textures.ts`), curved/articulated 3D prop components (`src/world/case02/art/*`), 5 narrative/forensic vector illustrations (`src/ui/case02/art/*`), and 20-shot visual/perf verification belong to `.kiro/specs/case-02-environment-art/`. This spec defines the frozen numeric blockout (`case02Layout.ts`), collision set, occluders, anchors, lighting budget, and prop/scare mounting contracts that `case-02-environment-art` renders inside.
- **Rewind sequence (`C2_SCARE_06`), `ACT3` Margaret POV (`19:12`–`19:14`), WebAudio synthesis (`case02Sound.ts`), and `ACT4` *The Notebook* Debrief (`case-02-rewind-and-notebook`):** Everything presented from the `ACT3_Handoff` onward (`src/presentation/case02/**`, `C2_SCARE_06` tape-seek blackout rewind, 4-beat `ACT3` POV screens, `src/app/case02Sound.ts` synthesis recipes, `ACT4` *The Notebook* debrief, and `1080×1920` PNG Rule Card) belongs to `.kiro/specs/case-02-rewind-and-notebook/`. This spec exports `CASE02_DESK_ANCHOR` and `CASE02_SEAT_FRAMINGS` from `case02Layout.ts`, keeps `<MargaretStudyRoom />` mounted across `ACT1`–`ACT4` inside the single `<Canvas>`, and keeps `<TopLayer />` (`Shared_Pause_Component`) mounted in `ACT3`.
- **Non-goals:** Touch controls, mobile layouts below `1280 × 720`, user accounts, backend servers, live network calls during gameplay, online AI, voiceover audio files, or any modification to Case #01 files.

---

## Glossary

- **Case02_World (`src/world/case02/`)**: React Three Fiber scene components and pure spatial modules rendering Margaret Wilson's 3D Study-Parlor (`MargaretStudyRoom`, `Case02PresentScene`, `Case02PlayerRig`, `Case02Targeting`, `Case02InteractionMarkers`, `Case02Scares`, `InvestigatorPenlightRig`, `case02Layout.ts`, `case02PenlightMath.ts`, `case02ScarePlayback.ts`).
- **Case02_UI (`src/ui/case02/`)**: DOM screens, HUD, and interactive 2D forensic overlays for Case #02 (`Case02Briefing`, `Case02Hud`, `Case02OverlayLayer`, `NotebookCloseup`, `InvoicesOverlay`, `MantelKeepsakeOverlay`, `MargaretComputer`, `MargaretPhone`, `Case02Journal`, `Case02Board`, `useCase02RoomKeys`).
- **Margaret_Study_Room (`<MargaretStudyRoom />`)**: The `7.6 m × 8.4 m × 3.05 m` (`x ∈ [-3.80, 3.80]`, `z ∈ [-4.20, 4.20]`, `y ∈ [0, 3.05]`) 1920s Craftsman 3-Zone Study-Parlor geometry (SW Foyer Threshold, North Study & 3-Panel Storm Bay Alcove, East Masonry Hearth & SE Reading Parlor), mounted outside the phase scene slot so a single WebGL `<Canvas>` persists from `ACT1` through `ACT4` without remounting.
- **Case02_Present_Scene (`<Case02PresentScene />`)**: The `20:45` storm-brownout dressing and constant-count light rig (`1` `AmbientLight` + `4` `PointLight`s) mounted inside the `<Scene>` slot during `ACT1` and `ACT2` (and held/darkened during `ACT3`'s `C2_SCARE_06` `cut` step per `case-02-rewind-and-notebook`).
- **Case02_Collision_Set (`CASE02_COLLISION_SET`)**: The `CollisionSet` (`{ bounds: CASE02_ROOM_BOUNDS, boxes }`) containing the outer room bounds and 10 pairwise-disjoint 2D furniture AABBs (`FOYER_HALL_TREE_BOX`, `GRANDFATHER_CLOCK_BOX`, `WEST_BOOKCASE_SOUTH_BOX`, `WEST_BOOKCASE_NORTH_BOX`, `NW_CREDENZA_BOX`, `STUDY_DESK_BOX`, `DESK_CHAIR_BOX`, `FIREPLACE_HEARTH_BOX`, `SE_END_TABLE_BOX`, `SE_WINGBACK_CHAIR_BOX`) enforced with `PLAYER_RADIUS = 0.30 m` and inter-zone walkways `>= 1.25 m`.
- **Case02_Occluders (`CASE02_OCCLUDERS`)**: The 3D `Box3[]` list of architectural and furniture slabs/legs/backs tested by `hasLineOfSight` in `Case02Targeting`, distinct from `CASE02_COLLISION_SET` so props resting on tabletops, mantels, and walls have unobstructed sightlines.
- **Entry_Start (`CASE02_ENTRY_START`)**: Initial threshold camera pose `{ x: -1.10, y: 1.60, z: 3.75, yawDeg: 180, pitchDeg: -18 }` inside the South Foyer doorway (`CASE02_DOOR` at `x = -1.10, z = 4.20`).
- **Spawn_Point (`CASE02_SPAWN_POINT`)**: Arrival camera pose `{ x: -1.10, y: 1.60, z: 2.75, yawDeg: 180, pitchDeg: -22 }` after the `1500 ms` scripted entry glide, framing `OBJ_01`, `OBJ_04`, `OBJ_06`, and the North Storm Bay Window simultaneously within the `60° × 16:9` frustum.
- **Interaction_Point (`PointId`)**: One of the six canonical anchors in `CASE02_OBJ_ANCHORS`: `OBJ_01` (Spiral Teacher's Planner on West Study Desk), `OBJ_02` (Mahogany Credenza Dossier in NW Alcove), `OBJ_03` (East Fireplace Mantel Keepsakes), `OBJ_04` (24" All-in-One Desktop PC on East Study Desk), `OBJ_05` (Unlocked Portrait Smartphone on SE End-Table Dock), and `OBJ_06` (West Wall Corkboard).
- **Controls_Active**: The conjunction `getCase02LifecyclePhase(state) === 'ACT1'`, `channel.pointerLock.get() === 'locked'`, and `inputGate(...) === 'room'` (`overlay === null`, `!pauseOpen`, `!restartConfirmation`, `!transitionPlaying`).
- **Investigator_Penlight (`case02PenlightState.ts` + `<InvestigatorPenlightRig />`)**: Case #02's dedicated handheld brass penlight toggled by physical `KeyF` in `Controls_Active`, backed by an isolated plain-TypeScript store (`src/interaction/case02PenlightState.ts`) that never reads or mutates Case #01's `flashlightState.ts`, driving `1` shadowless warm-tungsten `SpotLight` (`#ffebd0`, `intensity = 0` when OFF so the WebGL light count never changes).
- **Case02_Scare_Controller (`<Case02Scares />` + `case02ScarePlayback.ts`)**: Event-driven presentation controller subscribing to `case02Store.subscribeEvents` and enacting `C2_SCARE_01`–`C2_SCARE_05` at most once per `Case02EventId` (`{ runId, seq }`), respecting `reduceEffects` and `pauseOpen`.
- **BrowserDevToolsInspector**: Interactive HTML/DOM source inspector (`F12` button or toolbar toggle) inside `MargaretComputer` (`OBJ_04`) letting the player inspect the hijacked *Ohio Daily Digest* tab and flag both live DOM anomalies (`'NEWS_ARTICLE_ORIGIN'`, `'MODAL_ONMOUSELEAVE_TRAP'`) to collect `E1`.
- **TimelineSyncComparator**: Split-pane timestamp audit tool inside `MargaretComputer` (`OBJ_04`) comparing (a) the OS Event Viewer (`19:00`–`19:30`: `0` threats) alongside the Bookmarked Official Support Guide (`E2`), and (b) the `19:22:08` Remote Support Session Audit + **Privacy Curtain Packet Replay** accessing `Retirement_403b.pdf` and `CountyBank_Wire.pdf` (`E4`).
- **SourceDiffTracer**: Side-by-side article & public-record comparison tool inside `MargaretComputer` (`OBJ_04`) highlighting the verbatim press-release clause (*"According to the announcement…"* / *"Theo thông báo…"*) shared across two articles and cross-checking the unlinked dissolved `"Westbridge Support LLC"` business registry record (`E6`).
- **CrossMatchWidget**: Evidence-pairing widget inside `MargaretPhone` (`OBJ_05`, `Recents` app) and `NotebookCloseup` (`OBJ_01`) linking the `19:14` (`26m 18s`) outgoing call to `+1 (800) 555-0194` with Margaret's handwritten `"Daniel — Westbridge Support"` planner note in either inspection order (`E3`).
- **DocumentForensicsLighttable**: Backlit document comparison surface inside `InvoicesOverlay` (`OBJ_02`) aligning the generic unauthenticated `"Westbridge Support"` invoice against County Bank wire confirmations (`19:31` `$24,000` + `19:39` `$24,500` = **`$48,500 USD`**) sent during the Privacy Curtain window (`E5`).
- **Simulated_Dossier_Badge**: Mandatory visible pill (`"Simulated dossier material"` / `"Tư liệu mô phỏng"`) rendered on every internal browser page, DOM tree, system/session log, registry search, and bank/invoice document.
- **Virtual_Pointer_Lock (`tests/e2e/helpers/virtualPointerLock.ts`)**: Pure test-side `page.addInitScript` shim installed on `HTMLElement.prototype.requestPointerLock` and `Document.prototype.exitPointerLock` in headless Chromium so Playwright tests exercise the real production `AppPointerLockPort` and `pointerlockchange` state machine with **zero OS/Win32 cursor capture** and **zero `src/` test hooks**.

---

## Requirements

### Requirement 1: Scope boundary at `ACT3_Handoff` and strict isolation from Case #01

**User Story:** As the integrator of both cases and all four Case #02 specs, I want `case-02-investigation-study` to hand off cleanly at `ACT2 -> ACT3` and touch zero Case #01 world/UI files, so Case #01's 3D room, flashlight, HUD, and tests never regress.

#### Acceptance Criteria

1. `R1.1` WHEN the Player activates the `Reconstruct` button on `Case02Board` (`ACT2`) while `reconstructAvailable === true`, THE `Case02_UI` SHALL dispatch `pressCase02Reconstruct()` at most once per Run (ignoring `event.detail > 1` double-clicks and `event.repeat` keydowns).
2. `R1.2` WHEN `getCase02LifecyclePhase(state)` transitions from `'ACT1'` or `'ACT2'` to `'ACT3'` (`ACT3_Handoff`), `Case02RoomSession` in `src/app/App.tsx` SHALL synchronously—before React paints the first `ACT3` frame—release `Pointer_Lock` (calling `case02Channel.pointerLock.release()`, or `port.exit()` if `document.pointerLockElement !== null`), reset `case02Channel.target` to `null`, reset `case02Channel.overlay` to `null`, set `case02Channel.transitionPlaying` to `false`, write `PRESSURE_OFF` to `case02.pressureWriter`, and stop all active `ACT1`/`ACT2` room/UI audio cues.
3. `R1.3` IN the same render in which `getCase02LifecyclePhase(state)` becomes `'ACT3'`, THE `Composition_Root` (`Case02GameLayers`) SHALL unmount `<Case02Hud />`, `<Case02Board />`, `<Case02OverlayLayer />`, `useCase02RoomKeys`, `<Case02PlayerRig />`, `<Case02Targeting />`, `<Case02InteractionMarkers />`, `<InvestigatorPenlightRig />`, and `<Case02Scares />`, while keeping the single `<Scene>` (`<Canvas>` + `<MargaretStudyRoom />`) and `<TopLayer />` (`Shared_Pause_Component`) mounted without remounting the WebGL context.
4. `R1.4` THE `Case02_World` and `Case02_UI` of this spec SHALL ignore `C2_SCARE_06`, leaving the `20:45 -> 19:12` tape-seek blackout rewind, `ACT3` screens, and `ACT4` *The Notebook* debrief exclusively to `case-02-rewind-and-notebook`.
5. `R1.5` WHILE `getCase02LifecyclePhase(state)` is `'ACT3'` or `'ACT4'`, `Case02PlayerRig` and `useCase02RoomKeys` SHALL accept zero movement, mouse-look, penlight, or room shortcut input.
6. `R1.6` THIS spec SHALL mount dedicated Case #02 components—`<MargaretStudyRoom />`, `<Case02PresentScene />`, `<Case02PlayerRig />`, `<Case02Targeting />`, `<Case02InteractionMarkers />`, `<Case02Scares />`, and `<InvestigatorPenlightRig />`—inside `Case02GameLayers` (`src/app/App.tsx`), and SHALL make **zero edits** to Case #01 files: `src/world/room/**`, `src/world/art/**`, `src/world/scares/**`, `src/world/flashback/**`, `src/world/FlashlightRig.tsx`, `src/world/flashlightMath.ts`, `src/world/PlayerRig.tsx`, `src/world/Targeting.tsx`, `src/interaction/flashlightState.ts`, `src/ui/hud/Hud.tsx`, `src/ui/screens/StartMenu.tsx`, `src/ui/overlays/{Obj01Closeup,Wastebasket,Cabinet,Laptop,Phone,DeductionBoard}.tsx`, or any Case #01 spec.

---

### Requirement 2: Five-layer DOM composition, ESLint module boundaries, and zero-`.run` AST compliance

**User Story:** As a maintainer, I want Case #02's World, Penlight channel, and UI to obey the exact same 5-layer DOM order, ESLint import walls, and AST selector gates as Case #01.

#### Acceptance Criteria

1. `R2.1` WHILE `getCase02LifecyclePhase(state)` is `'ACT1'`, `'ACT2'`, `'ACT3'`, or `'ACT4'`, `Case02GameLayers` (`src/app/App.tsx`) SHALL render five sibling DOM layers in fixed bottom-to-top `z-index` order: `layer-canvas` (`z-index: 0`), `layer-effects` (`z-index: 10`), `layer-hud` (`z-index: 20`), `layer-overlay` (`z-index: 30`), and `layer-top` (`z-index: 40`).
2. `R2.2` `Case02GameLayers` SHALL pass the single `case02.store` (`Case02Store`), `case02.bridgeStore` (`EngineStore`), and `case02.channel` (`InteractionChannel`) created once by `composeApp()` to both `Case02_World` and `Case02_UI`; no component SHALL construct a second store or `InteractionChannel`.
3. `R2.3` PRODUCTION files under `src/world/case02/**` SHALL import zero modules from `src/ui`, `src/app`, `src/cases`, or `src/locales`, and SHALL contain zero player-facing text or 3D glyph textures (`eslint.config.js` `worldBoundary`).
4. `R2.4` PRODUCTION files under `src/ui/case02/**` SHALL import zero modules from `src/world` or `src/app` (`eslint.config.js` `uiBoundary`).
5. `R2.5` PRODUCTION files under `src/interaction/case02PenlightState.ts` SHALL import zero modules from `react`, `react-dom`, `three`, `@react-three/*`, `src/world`, `src/ui`, `src/cases`, `src/locales`, or `src/app`, and SHALL reference zero DOM globals (`eslint.config.js` `interactionBoundary`).
6. `R2.6` PRODUCTION files under `src/world/case02/**` and `src/ui/case02/**` SHALL reference zero network globals or member names (`fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, per `eslint.config.js` `noRemoteBoundary`).
7. `R2.7` EVERY production file under `src/world/case02/**` and `src/ui/case02/**` SHALL pass `src/ui/selectors-only.test.ts` with zero violations: zero `.run` or `['run']` property reads on any expression, and zero direct property accesses or destructurings on `getState()`, `useEngineState()`, or `EngineState` bindings.
8. `R2.8` EVERY production file in the repository SHALL pass `src/interaction/pointerLock.clickSites.test.ts`: native `requestPointerLock`/`exitPointerLock` calls exist exclusively in `src/app/pointerLockPort.ts`, and `pointerLock.request(` appears exclusively in the enumerated R9.3/R7.3 allowlist (`ClickToContinue.tsx`, `PointerLockGate.tsx`, `closeOverlay.ts`, `DeductionBoard.tsx`, `Case02Board.tsx`, `PauseMenu.tsx`).

---

### Requirement 3: `Case02_Engine` as single source of run state and stale-run event discipline

**User Story:** As a developer, I want `Case02_World` and `Case02_UI` to keep only transient display state locally while reading all investigation facts from `Case02_Engine` Selectors and discarding stale-run effects immediately on Restart.

#### Acceptance Criteria

1. `R3.1` `Case02_World` and `Case02_UI` SHALL read Case #02 run facts exclusively through Selectors exported from `src/engine/case02/index.ts` (`getCase02LifecyclePhase`, `getCase02EnginePhase`, `getCase02RunId`, `getCase02Preferences`, `getCase02RestartConfirmation`, `getCase02HudHeader`, `getCase02Stage`, `getCase02ClockKey`, `getCase02Journal`, `getCase02CollectedEvidence`, `getCase02SolvedHypotheses`, `getCase02InspectionMarks`, `getCase02CurrentHint`, `getCase02BoardView`) and mutate run facts exclusively via `case02Store.dispatch(action)`.
2. `R3.2` ALL React subscriptions to `case02Store`, `bridgeStore`, `case02Channel`, and `case02PenlightState` SHALL use `useSyncExternalStore` with snapshot-memoized selector hooks (`useCase02Selector`) so no-op dispatches trigger zero component re-renders.
3. `R3.3` `Case02_World` and `Case02_UI` SHALL hold camera pose, held movement keys, penlight power toggle, active desktop window/tab, active phone sub-app, lighttable alignment slider/selection, and scare keyframe progress strictly as display-only state outside `Case02_Engine`.
4. `R3.4` EVERY `Case02Event` (`EVIDENCE_COLLECTED`, `C2_SCARE`) SHALL be enacted at most once per unique `` `${event.id.runId}:${event.id.seq}` `` key.
5. `R3.5` WHENEVER a delayed callback or scheduled sound cue from a `Case02Event` becomes due, THE handler SHALL verify `event.id.runId === getCase02RunId(case02Store.getState())`; if the `runId` differs, THE handler SHALL silently discard the callback with zero visual output, zero audio playback, and zero state mutation.
6. `R3.6` WHEN `getCase02RunId(state)` changes (via `CONFIRM_CASE02_RESTART`, `RESTART_CASE02_PLAY_AGAIN`, or `EXIT_CASE_02_TO_BOARD`), `case02Channel.onRunReset` SHALL synchronously—within `< 100 ms`—reset `Case02PlayerRig` to `CASE02_ENTRY_START`, reset `case02PenlightState` to `true` (`ON`), clear every pending scare timer/track in `Case02Scares` and `MargaretComputer`, clear `Case02ClueNotice`, close any open `Overlay`, release `Pointer_Lock`, and stop all active sounds.

---

### Requirement 4: Dual-case `CaseSelect` board and `Case02Briefing` (`20:45` intake call)

**User Story:** As a player choosing a dossier on the Case Board, I want to launch Case #02 right alongside Case #01, hear the rain-soaked `20:45` intake briefing from Margaret and Emily with full investigative consent, or return cleanly to the Case Board.

#### Acceptance Criteria

1. `R4.1` WHILE shared `getPhase(store.getState()) === 'CASE_SELECT'` and `case02Store` is passed to `<CaseSelect />`, THE `UI` SHALL render `case_01_dem_xe_so` and `case_02` both as `'UNLOCKED'` and selectable by click or `Enter`, while rendering `case_03` as `'LOCKED'` until `case01Finished || case02Finished` and `'COMING_SOON'` thereafter (`C2E-R4.1`–`R4.3`).
2. `R4.2` WHEN the Player activates the `case_02` card on `<CaseSelect />` by click or `Enter`, THE `UI` SHALL dispatch `selectCase02()` on `case02Store`, transitioning `getCase02LifecyclePhase` from `'IDLE'` to `'CASE_BRIEFING'`.
3. `R4.3` WHILE `getCase02LifecyclePhase(state) === 'CASE_BRIEFING'`, `OkScreen` (`src/app/App.tsx`) SHALL render `<Case02Briefing />` (`data-testid="case02-briefing"`) with no `<Canvas>` mounted, displaying:
   - the Ohio house archival floorplan vignette (`OhioHouseMapArt` once integrated from `case-02-environment-art`),
   - a pulsing call waveform (static under `reduceEffects`),
   - caller identity (*Margaret Wilson & Emily Wilson — Maple Grove, Ohio, `20:45`*),
   - Margaret's intake dialogue and explicit saved-dossier consent note (`data-evidence="briefing-dialogue"`, `data-evidence="briefing-consent"`) naming the `"Daniel — Westbridge Support"` planner line and **`$48,500 USD`** loss,
   - primary button `[Accept Case & Enter Study]` (`data-testid="case02-briefing-accept"`, focused on mount), and
   - secondary button `[Back to Case Board]` (`data-testid="case02-briefing-back"`).
4. `R4.4` WHILE `<Case02Briefing />` is mounted after the Session's first user gesture, THE `Case02_UI` SHALL play the synthesized intake call ring with storm rain (`sound.play('callRingWithRain')`) with zero recorded voiceover, and SHALL call `sound.stopAll()` on unmount.
5. `R4.5` WHEN the Player activates `case02-briefing-accept` by click, `Enter`, or `Space`, THE `Case02_UI` SHALL dispatch `acceptCase02()`, transitioning `getCase02LifecyclePhase` to `'ACT1'`.
6. `R4.6` WHEN the Player activates `case02-briefing-back` by click, `Enter`, `Space`, or presses `Escape` while `<Case02Briefing />` is mounted, THE `Case02_UI` SHALL dispatch `exitCase02ToBoard()`, returning `getCase02LifecyclePhase` to `'IDLE'` (`CASE_SELECT`).

---

### Requirement 5: Canonical `7.6 m × 8.4 m × 3.05 m` 3-Zone Craftsman Study-Parlor layout (`case02Layout.ts`)

**User Story:** As a player stepping over Margaret's threshold at `20:45`, I want an authentic, spacious 1920s Ohio Craftsman 3-Zone Study-Parlor whose desk, bay storm window, computer, and corkboard frame the mystery immediately from the doorway without cramped corridors or blocked sightlines.

#### Acceptance Criteria

1. `R5.1` `src/world/case02/case02Layout.ts` SHALL be pure TypeScript data (zero `react` or `three` imports) defining `CASE02_ROOM_BOUNDS = { minX: -3.80, maxX: 3.80, minZ: -4.20, maxZ: 4.20 }` (`7.60 m × 8.40 m`), `CASE02_ROOM_HEIGHT = 3.05`, `EYE_HEIGHT = 1.60`, `SEATED_EYE_HEIGHT = 1.18`, `PLAYER_RADIUS = 0.30`, `WALK_SPEED = 2.0`, `INTERACTION_RANGE = 2.0`, `INTERACTION_RADIUS = 0.40`, `FOV_VERTICAL_DEG = 60`, and `ASPECT_16_9 = 16 / 9`, using the repository convention `yawDeg = 180` facing `-Z` (North).
2. `R5.2` `case02Layout.ts` SHALL define `CASE02_DOOR = { x: -1.10, z: 4.20, width: 1.04, height: 2.18 }` on the South (`+Z`) wall, `CASE02_ENTRY_START = { x: -1.10, y: 1.60, z: 3.75, yawDeg: 180, pitchDeg: -18 }`, and `CASE02_SPAWN_POINT = { x: -1.10, y: 1.60, z: 2.75, yawDeg: 180, pitchDeg: -22 }`.
3. `R5.3` `CASE02_COLLISION_SET: CollisionSet` (`{ bounds: CASE02_ROOM_BOUNDS, boxes }`) SHALL contain exactly 10 pairwise-disjoint furniture AABBs strictly inside `CASE02_ROOM_BOUNDS`, leaving inter-zone walkways of at least `1.25 m` (`>= 2 * PLAYER_RADIUS + 0.65 m`):
   1. `FOYER_HALL_TREE_BOX` (`SW Foyer Hall Tree`: `x ∈ [-3.80, -3.15], z ∈ [3.15, 4.05]`),
   2. `GRANDFATHER_CLOCK_BOX` (`SW Grandfather Clock` centered at `(-3.48, 1.90)`: `x ∈ [-3.80, -3.16], z ∈ [1.55, 2.25]`),
   3. `WEST_BOOKCASE_SOUTH_BOX` (`West South Oak Bookcase`: `x ∈ [-3.80, -3.42], z ∈ [0.25, 1.35]`),
   4. `WEST_BOOKCASE_NORTH_BOX` (`West North Oak Bookcase`: `x ∈ [-3.80, -3.42], z ∈ [-2.35, -1.25]`),
   5. `NW_CREDENZA_BOX` (`NW Mahogany Credenza`: `x ∈ [-3.75, -2.55], z ∈ [-4.12, -3.15]`),
   6. `STUDY_DESK_BOX` (`North Craftsman Study Desk`: `x ∈ [-1.50, 0.35], z ∈ [-2.45, -1.65]`, split into `plannerZone` `x ∈ [-1.50, -0.62]` and `computerZone` `x ∈ [-0.62, 0.35]`),
   7. `DESK_CHAIR_BOX` (`Pushed-Aside Swivel Desk Chair`: `x ∈ [0.55, 1.15], z ∈ [-1.55, -0.95]`),
   8. `FIREPLACE_HEARTH_BOX` (`East Masonry Fireplace Hearth`: `x ∈ [2.70, 3.80], z ∈ [-1.10, 0.50]`),
   9. `SE_END_TABLE_BOX` (`SE Walnut Pedestal End-Table`: `x ∈ [1.40, 2.00], z ∈ [1.54, 2.10]`),
   10. `SE_WINGBACK_CHAIR_BOX` (`SE Forest-Green Wingback Armchair`: `x ∈ [2.20, 3.15], z ∈ [1.95, 2.90]`).
4. `R5.4` `CASE02_OBJ_ANCHORS: Readonly<Record<PointId, Point3>>` SHALL place the six `Interaction_Point`s at their canonical 3D coordinates:
   - `OBJ_01`: `{ x: -1.10, y: 0.80, z: -2.05 }` (Spiral Teacher's Planner + Bifocals on `STUDY_DESK_BOX.plannerZone`),
   - `OBJ_02`: `{ x: -3.05, y: 0.88, z: -3.60 }` (Redacted Bank Wires & Invoice Folder on `NW_CREDENZA_BOX`),
   - `OBJ_03`: `{ x: 3.18, y: 1.56, z: -0.30 }` (Margaret & Emily Portrait + 34-Year Plaque on `FIREPLACE_HEARTH_BOX` mantel),
   - `OBJ_04`: `{ x: -0.15, y: 1.05, z: -2.10 }` (24" All-in-One Desktop PC on `STUDY_DESK_BOX.computerZone`),
   - `OBJ_05`: `{ x: 1.78, y: 0.74, z: 1.82 }` (Unlocked Portrait Smartphone on `SE_END_TABLE_BOX` charging dock),
   - `OBJ_06`: `{ x: -3.72, y: 1.52, z: -0.50 }` (3D Catenary-Yarn Corkboard on the `-X` West wall between North & South bookcases).
5. `R5.5` AT `CASE02_SPAWN_POINT` (`-1.10, 1.60, 2.75, yaw 180°, pitch -22°`), `OBJ_01`, `OBJ_04`, `OBJ_06`, and the North Storm Bay Window (`0.00, 1.55, -4.20`) SHALL all project strictly inside normalized device coordinates `[-1, 1]²` at `60°` vertical FOV and `16:9` aspect.
6. `R5.6` NONE of the six `CASE02_OBJ_ANCHORS` SHALL lie inside or on the boundary of any 3D box in `CASE02_OCCLUDERS`, and every walked pose in `CASE02_WALKED_POSES` (`OBJ_01` from `(-1.10, -1.35)`, `OBJ_02` from `(-3.05, -2.85)`, `OBJ_03` from `(2.40, -0.30)`, `OBJ_04` from `(-0.15, -1.35)`, `OBJ_05` from `(1.10, 1.82)`, `OBJ_06` from `(-2.85, -0.50)`) SHALL reach its exact `(x, z)` via `walkDisplacement` + `resolveMove` from `CASE02_SPAWN_POINT` at both `60 Hz` and `30 Hz` with `distanceTo(pose, anchor, 0.40) <= 2.0`, perpendicular ray offset `<= 0.40 m`, `hasLineOfSight === true`, and `pickTarget === id`.
7. `R5.7` `case02Layout.ts` SHALL export `CASE02_DESK_ANCHOR = { x: -0.58, y: 0.76, z: -2.05 }` and `CASE02_SEAT_FRAMINGS` (`beat1`, `beat2`, `decision`, `outcomePopup`, `outcomeBookmark`, `outcomeEmily`, `notebookDebrief` at `SEATED_EYE_HEIGHT = 1.18`, framing `OBJ_04` and `OBJ_01` inside `[-1, 1]²`) for `case-02-rewind-and-notebook`.
8. `R5.8` EVERY decorative architectural and prop mesh in `<MargaretStudyRoom />`, `<Case02PresentScene />`, `<InvestigatorPenlightRig />`, and `<Case02Scares />` SHALL set `raycast={noRaycast}` so Three.js pointer raycasts never intercept decorative geometry.

---

### Requirement 6: Entry glide, frame-rate-independent movement, collision slide, and `ACT1 <-> ACT2` pose preservation

**User Story:** As a player exploring Margaret's study with WASD and mouse look, I want smooth collision sliding around all 10 Craftsman furnishings, frame-rate-independent speed, and exact camera pose retention when opening and closing the Corkboard.

#### Acceptance Criteria

1. `R6.1` WHEN `Case02PlayerRig` mounts on `CASE_BRIEFING -> ACT1` (or resets via `case02Channel.onRunReset`), IT SHALL place the camera at `CASE02_ENTRY_START`, hold `case02Channel.transitionPlaying.set(true)`, play the `1500 ms` `scriptedMove` to `CASE02_SPAWN_POINT` accompanied by `<EntryFade />` (`doorLockClick` + `rain`), and clear `transitionPlaying` to `false` on the frame after `CASE02_SPAWN_POINT` is drawn.
2. `R6.2` WHILE `transitionPlaying` is `true`, `Case02PlayerRig` and `useCase02RoomKeys` SHALL ignore all WASD, mouse-look, `KeyF`, `KeyE`, `Tab`, `KeyQ`, and `KeyH` inputs, and any `Pointer_Lock` grant arriving during that window SHALL be rejected under `R7.5`.
3. `R6.3` WHILE `Controls_Active`, holding physical `KeyW`, `KeyA`, `KeyS`, or `KeyD` (`KeyboardEvent.code`) SHALL move the camera horizontally at `WALK_SPEED = 2.0 m/s` (diagonal vectors normalized to `2.0 m/s`, opposite keys cancelling, `deltaSec` clamped to `<= 0.1 s`) through `resolveMove(pos, step, CASE02_COLLISION_SET, PLAYER_RADIUS)`.
4. `R6.4` `resolveMove` against `CASE02_COLLISION_SET` SHALL keep the player's `0.30 m` body square strictly outside the exterior of `CASE02_ROOM_BOUNDS` and outside all 10 boxes of `CASE02_COLLISION_SET`, sliding smoothly along a single face on angled contact and clamping to exact face contact independent of frame rate (`60 Hz` vs `30 Hz`).
5. `R6.5` WHILE `Controls_Active`, `mousemove` deltas (`movementX`, `movementY`) SHALL rotate camera yaw freely in `[0, 360)` and clamp pitch to `[-85°, +85°]` using Three.js `'YXZ'` Euler order (`rotation.y = (yawDeg - 180) * DEG`).
6. `R6.6` WHENEVER `Controls_Active` ends (overlay opened, `ACT2` board opened, `pauseOpen` set `true`, window blur, `Escape` releasing Pointer Lock, or `ACT3_Handoff`), `Case02PlayerRig` SHALL immediately clear all held movement keys and buffered mouse deltas so no key remains stuck.
7. `R6.7` WHEN `getCase02LifecyclePhase(state)` transitions `ACT1 -> ACT2` (`OPEN_CASE02_BOARD`) and back `ACT2 -> ACT1` (`CLOSE_CASE02_BOARD`), `<Case02PlayerRig />` SHALL remain mounted and preserve the exact `(x, z, yawDeg, pitchDeg)` camera pose held before the Corkboard opened.
8. `R6.8` `Case02PlayerRig` SHALL report `{ x, z, yawDeg }` (rounded to `0.01 m` and `0.1°`) via `onPose` at most once every `100 ms` onto the observation-only `data-camera` attribute of `layer-canvas`.

---

### Requirement 7: Pointer Lock lifecycle, click-site allowlist, and `Case02Targeting` + `Case02LabelBar`

**User Story:** As a player switching seamlessly between 3D room look and 2D multi-app forensic tools, I want the mouse captured in 3D Room Mode and freed instantly whenever any 2D screen opens, with clear center-screen targeting prompts.

#### Acceptance Criteria

1. `R7.1` WHILE in Case #02 `Room_Mode` (`ACT1`, `overlay === null`, `!pauseOpen`, `!restartConfirmation`, `!transitionPlaying`) without `Pointer_Lock` (`lock !== 'locked'`), `<Case02Hud />` SHALL render `<ClickToContinue store={bridgeStore} channel={channel} />` and hide the center crosshair (`data-testid="crosshair"`).
2. `R7.2` WHEN `Pointer_Lock` becomes `'locked'` in `Room_Mode`, `<Case02Hud />` SHALL hide `<ClickToContinue />` and render the center crosshair (`data-testid="crosshair"`).
3. `R7.3` `case02Channel.pointerLock.request()` SHALL execute ONLY on a synchronous user click on: (a) `<ClickToContinue />` in `Room_Mode`, (b) `<PointerLockGate />` (the Canvas) in `Room_Mode` while unlocked, (c) the `X` close button of the active `ACT1` overlay via `closeOverlay(..., { byClick: true })`, (d) the `X` or `[Return to Dossier]` close button of `<Case02Board />` returning `ACT2 -> ACT1` `Room_Mode`, or (e) `Resume` / `X` of `<PauseMenu />` when closing back to `ACT1` `Room_Mode` with no overlay underneath. Closing any overlay or board via keyboard (`Escape` or `Tab`) SHALL NEVER request `Pointer_Lock`.
4. `R7.4` OPENING any `ACT1` overlay, opening `Case02Board` (`ACT2`), opening `PauseMenu` (`pauseOpen = true`), starting an entry transition, or leaving `ACT1` SHALL immediately release `Pointer_Lock` and restore the mouse cursor.
5. `R7.5` IF `pointerlockchange` reports a lock grant whose stamped `{ runId, phase }` token does not match current `bridgeStore` state or arrives when `inputGate(...) !== 'room'`, `case02Channel` SHALL immediately transition to `'unlocked'` and invoke `port.exit()`.
6. `R7.6` WHILE `Controls_Active` (`lock === 'locked'` and `inputMode === 'room'`), `<Case02Targeting />` SHALL run `pickTarget` each frame against `CASE02_OBJ_ANCHORS`, `CASE02_PLACED_POINTS` (`OBJ_01`–`OBJ_06`), `CASE02_OCCLUDERS`, `INTERACTION_RANGE` (`2.0 m`), and `INTERACTION_RADIUS` (`0.40 m`), writing `case02Channel.target` only on change; whenever `lock !== 'locked'` or `inputMode !== 'room'`, it SHALL clear `case02Channel.target` to `null`.
7. `R7.7` WHILE `case02Channel.target` is non-`null`, `<Case02InteractionMarkers />` SHALL render a subtle amber-brass focus ring around that anchor in 3D (`raycast={noRaycast}`) and `<Case02LabelBar />` (`data-testid="label-bar"`) SHALL display `[<Localized Object Name> • E: <Localized Action>]`; while `target === null`, both SHALL hide.
8. `R7.8` STARTING from `CASE02_SPAWN_POINT` and holding `KeyW` with zero mouse movement until `STUDY_DESK_BOX` stops the camera at `(-1.10, 1.60, -1.35)`, `pickTarget` SHALL target `'OBJ_01'` across the `z ∈ [0.18, -1.12]` approach window (`40` frames at `60 Hz`), and tilting pitch down to `-48°` (anywhere in `[-70.8°, -26.8°]`) at the `(-1.10, 1.60, -1.35)` desk stop SHALL target `'OBJ_01'` (`perp = 0.015 m`, `sphereDist = 0.663 m`).
9. `R7.9` PRESSING physical `KeyE` (non-repeat) while `Controls_Active` and `case02Channel.target !== null` SHALL route according to the table below; pressing `KeyE` with `target === null` SHALL be a strict no-op:

| `target` | `KeyE` Effect | `channel.overlay` Value | Engine Action Dispatched on Open |
|---|---|---|---|
| `'OBJ_01'` | Opens `NotebookCloseup` | `'OBJ_01'` | none (`checkNotebookEntry()` fires on explicit planner inspection button) |
| `'OBJ_02'` | Opens `InvoicesOverlay` (`DocumentForensicsLighttable`) | `'WASTEBASKET'` | none (`inspectInvoices()` fires on explicit wire-sum match) |
| `'OBJ_03'` | Opens `MantelKeepsakeOverlay` | `'CABINET'` | none (pure life/dignity anchor, `C2E-R6.12`) |
| `'OBJ_04'` | Opens `MargaretComputer` (Windows 11 Desktop) | `'LAPTOP'` | none (sub-checks fire inside Browser / Comparator / Diff apps) |
| `'OBJ_05'` | Opens `MargaretPhone` (Portrait 5-App Phone) | `'PHONE'` | none (`checkOutgoingCall()` fires inside `Recents` / `CrossMatchWidget`) |
| `'OBJ_06'` | Opens `Case02Board` (`ACT2` Corkboard) | `null` (`phase` becomes `'ACT2'`) | `openCase02Board()` |

---

### Requirement 8: Investigator Brass Penlight (`KeyF`, `case02PenlightState.ts` + `<InvestigatorPenlightRig />`) and WebGL light budget

**User Story:** As an investigator examining a brownout-dimmed 1920s study during an Ohio storm, I want to toggle a warm handheld brass penlight with `F` that illuminates floating dust motes and dark corners without colliding with Case #01's flashlight state or blowing the WebGL shader budget.

#### Acceptance Criteria

1. `R8.1` `src/interaction/case02PenlightState.ts` SHALL provide a dedicated display-only external store (`getCase02PenlightOn`, `setCase02PenlightOn`, `toggleCase02Penlight`, `resetCase02Penlight`, `subscribeCase02Penlight`) defaulting to `true` (`ON` at Run start) and completely isolated from `src/interaction/flashlightState.ts` so toggling `KeyF` in Case #02 never mutates Case #01's flashlight state (and vice versa).
2. `R8.2` WHEN the Player presses physical `KeyF` (`!event.repeat`) while `Controls_Active`, `<InvestigatorPenlightRig />` SHALL call `toggleCase02Penlight()` and play a subtle brass switch click (`sound.play('penlightClick')` when `case02Sound` is wired); outside `Controls_Active` (`overlay !== null`, `ACT2`, `pauseOpen`, `transitionPlaying`, or unlocked), `KeyF` SHALL be ignored.
3. `R8.3` `<InvestigatorPenlightRig />` SHALL render a foreground bottom-right brushed-brass penlight + trench-coat cuff viewmodel (`raycast={noRaycast}` on every mesh) and `1` shadowless warm-tungsten `SpotLight` (`#ffebd0`, `PENLIGHT_SPOT_INTENSITY = 22`, `distance = 9.5`, `angle = 0.48`, `penumbra = 0.68`, `decay = 1.55`, `castShadow = false`) whose emitter and target world positions derive from pure `computePenlightWorldPose(cameraPos, cameraQuat)` in `src/world/case02/case02PenlightMath.ts`.
4. `R8.4` WHEN `getCase02PenlightOn()` is `false` (or `lit === false`), `<InvestigatorPenlightRig />` SHALL set `spotLight.intensity = 0` and darken the penlight lens mesh while **keeping the `<spotLight>` mounted in the scene graph**, guaranteeing `0` WebGL shader program recompilations when toggling `KeyF`.
5. `R8.5` `<Case02PresentScene />` + `<InvestigatorPenlightRig />` + `<Case02Scares />` combined SHALL mount **at most `1` `AmbientLight`, `4` `PointLight`s, and `1` `SpotLight` (`castShadow={false}` on all 6 lights)** across the entire `ACT1`/`ACT2` scene (`ambient-study`, `point-bankers-desk`, `point-hearth-embers`, `point-parlor-lamp`, `point-bay-storm`, and `penlight-spot`), modulating existing light intensities during scares rather than mounting extra lights.
6. `R8.6` WHERE `reduceEffects === true` or `pauseOpen === true`, `computePenlightSway` SHALL clamp all viewmodel walk-bob and look-lag offsets/rotations to exact `0` (`ZERO_SWAY`).
7. `R8.7` `<Case02Hud />` SHALL render a status pill `data-testid="case02-hud-penlight"` (`data-on="true" | "false"`) displaying localized `F: Penlight ON` / `F: Penlight OFF` (`F: Đèn bút BẬT` / `F: Đèn bút TẮT`).

---

### Requirement 9: Five psychological cyber-intrusion room scares (`C2_SCARE_01`–`C2_SCARE_05`), `Reduce_Effects`, and `pauseOpen`

**User Story:** As a player uncovering how a remote stranger controlled Margaret's computer inside her quiet home, I want chilling, non-jumpscare intrusion moments triggered strictly by forensic discoveries, smoothly attenuated when `Reduce effects` is enabled and frozen while paused.

#### Acceptance Criteria

1. `R9.1` `<Case02Scares />` (`src/world/case02/Case02Scares.tsx`) and `createCase02ScarePlayback` (`src/world/case02/case02ScarePlayback.ts`) SHALL start scares **exclusively** on receipt of `Case02Event`s of `kind: 'C2_SCARE'` (`C2_SCARE_01`–`C2_SCARE_05`) from `case02Store.subscribeEvents`, never from random or elapsed-time triggers, and at most once per `Case02EventId`.
2. `R9.2` **`C2_SCARE_01` (*Phantom Cursor & Webcam LED Blink*, on first DOM anomaly flagged in `OBJ_04`):**
   - **3D Room:** `Case02Scares` pulses the webcam LED signal consumed by `OBJ_04` (`AllInOneMonitor3D` green indicator mesh double-blinking `#39ff7a` twice then holding an eerie `0.45` vigil glow) and triggers `webcamRelayClick` audio.
   - **2D Desktop (`MargaretComputer`):** The simulated OS cursor ghost-twitches `28 px` toward the `[Documents\Retirement_403b.pdf]` folder icon for `380 ms` (`pointer-events: none`, never moving real DOM focus or clicking anything).
3. `R9.3` **`C2_SCARE_02` (*Privacy Curtain Blackout & Lamp Brownout*, on `INSPECT_SESSION_LOG` -> `E4`):**
   - **2D Desktop (`MargaretComputer`):** Plays a `650 ms` replay banner `[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]` (`pointer-events: none`, dismissible/completing cleanly to full contrast) accompanied by rapid remote HDD-seek & phantom keystroke audio while showing `Retirement_403b.pdf` and `CountyBank_Wire.pdf` accessed beneath the curtain.
   - **3D Room:** `Case02Scares` dips `point-bankers-desk` (`BankersLamp3D`) down to `25%` intensity and smoothly recovers to `85%`.
4. `R9.4` **`C2_SCARE_03` (*`26m 18s` Dead Air Echo*, on `E3` collected via `OBJ_01` + `OBJ_05`):**
   - **Audio & 3D Room:** Plays faint telephone hold-line static followed by `3` cold disconnect tones (`480 Hz + 620 Hz`, **zero human voice or accent**) and a subtle North Bay Window sash rattle + curtain gust.
5. `R9.5` **`C2_SCARE_04` (*Transformer Arc & Chair Reflection Silhouette*, on `INSPECT_INVOICES` -> `E5`):**
   - **3D Room:** Surges `point-bay-storm` with a cyan-white utility transformer arc (`#c9f2ff`), briefly reveals an empty-chair silhouette reflection plane on the wet bay glass (`meshBasicMaterial`, `0` extra lights) that vanishes in `950 ms`, and sounds a distant transformer buzz + a single deep Grandfather Clock chime (`F2`/`C2`).
6. `R9.6` **`C2_SCARE_05` (*Echo Chamber Yarn Snap*, on `SUBMIT_HYPOTHESIS` `'H3' + 'SUPPORTED'` in `ACT2`):**
   - **2D Corkboard & 3D Corkboard:** Animates the over-taut `H3` yarn line snapping slack (`CorkPinboard3D` catenary yarn segment + `Case02Board` SVG thread) with a taut string-snap cue as the non-punitive `"According to the announcement…"` callout appears.
7. `R9.7` WHERE `getCase02Preferences(state).reduceEffects === true`, `case02ScarePlayback` and `MargaretComputer` / `Case02Board` SHALL trigger at the **exact same event instant** with the **same non-startling audio cues**, replacing rapid blinks, transformer flashes, phantom cursor jitter, and blackout flickers with a single smooth brightness/opacity ramp of `>= 500 ms` (`0` flashes, `0` shake).
8. `R9.8` NO effect in `Case02_World` or `Case02_UI` SHALL exceed `3` flashes in any `1000 ms` rolling window (`MAX_FLASHES_PER_SECOND = 3`), whether `reduceEffects` is `false` or `true`.
9. `R9.9` WHILE `case02Channel.presentationContract.getPauseOpen() === true`, `<Case02Scares />` SHALL freeze track elapsed-time progression (`advanceScareClock` adds `0 ms`) and resume seamlessly from the held keyframe offset when `pauseOpen` returns to `false`.
10. `R9.10` TOGGLING `reduceEffects` live in `<PauseMenu />` SHALL switch every active scare and ambient animation on the very next render without resetting `Case02_State`, closing the open overlay, or moving camera/focus.
11. `R9.11` `<Case02Scares />` SHALL report each enacted world scare ID via `onScarePlayed` to the observation-only `data-last-scare` attribute on `layer-canvas` (reset to `undefined` on `onRunReset`).

---

### Requirement 10: `Case02Hud` (`data-compact`), `Case02Journal` (`Tab`), and 4-Tier Assistant Hints (`H`)

**User Story:** As an investigator, I want an uncluttered, readable Mission HUD that compacts automatically when overlays open, a `Tab` Evidence Journal listing `E1`–`E6`, and a 4-tier `H` Assistant that nudges without spoiling.

#### Acceptance Criteria

1. `R10.1` WHILE `getCase02HudHeader(state)` is non-`null` (`ACT1` and `ACT2`), `<Case02Hud />` (`data-testid="hud"`) SHALL render at top-left (`data-testid="hud-top-left"`) the localized case title, location (*Margaret's Study — Ohio* / *Phòng làm việc của Margaret (Ohio)*), evidence counter (`X/6`, `data-testid="clue-counter"`), and—while `getCase02Stage(state)` is non-`null`—the mission badge, stage objective (`data-testid="hud-objective"`), and open question (`data-testid="hud-question"`).
2. `R10.2` `<Case02Hud />` SHALL set `data-compact="true"` on `hud-top-left` whenever `channel.overlay !== null || getCase02EnginePhase(state) === 'ACT2'` (collapsing verbose stage sub-tips so `ACT1` overlays and `Case02Board` never collide with the top-left HUD band) and `data-compact="false"` in `ACT1` `Room_Mode`.
3. `R10.3` `<Case02Hud />` SHALL render at top-right (`data-testid="hud-top-right"`) the localized `20:45` clock (`data-testid="hud-clock"`) and the Pause button (`II`, `data-testid="hud-pause"`), keeping `clue-counter`, `Case02ClueNotice`, and `hud-pause` uncovered and clickable even while an `ACT1` overlay is open.
4. `R10.4` `<Case02Hud />` SHALL render the bottom shortcut bar (`Tab: Journal | Q: Evidence Board | H: Assistant`, localized), bottom-left `WASD / Mouse / E` controls hint, and the `F: Penlight ON/OFF` status pill (`R8.7`).
5. `R10.5` WHEN `case02Store.subscribeEvents` delivers `EVIDENCE_COLLECTED(evidenceId)` for the current `runId`, `<Case02ClueNotice />` (`data-testid="clue-notice"`) SHALL display that evidence card's localized title for `3000 ms` (at most once per `EventId`, cleared on `onRunReset`).
6. `R10.6` PRESSING `Tab` in `ACT1` `Room_Mode` (`!event.repeat`) SHALL call `event.preventDefault()` and set `channel.overlay.set('NOTEBOOK')` to open `<Case02Journal />` (`data-testid="case02-journal"`), listing `getCase02Journal(state)` cards in canonical `E1`–`E6` order (or an empty-journal message when `0/6`); pressing a subsequent `Tab` (`!event.repeat`), `Escape`, or clicking `X` SHALL close `<Case02Journal />`.
7. `R10.7` PRESSING physical `KeyH` (`!event.repeat`) in `ACT1` `Room_Mode` or on `Case02Board` (`ACT2`)—or clicking the `[Assistant (H)]` button on `Case02Board`—SHALL dispatch `requestCase02Hint()`; while an `ACT1` `Object_Screen` (`OBJ_01`–`OBJ_05`) is open, `KeyH` SHALL be ignored so hint banners never obscure forensic evidence.
8. `R10.8` WHILE `getCase02CurrentHint(state)` returns a non-`null` `Case02HintView`, `<Case02HintPanel />` (`data-testid="hint-panel"`) in `ACT1` and the hint banner on `Case02Board` (`data-testid="case02-board-hint"`) in `ACT2` SHALL render `t(language, hint.textKey)`, and `Case02Board` SHALL highlight `hint.evidenceIds` on `'HYPOTHESIS_PAIR_HIGHLIGHT'` / `'HYPOTHESIS_FULL_GUIDE'` or mark `case02-reconstruct` on `'RECONSTRUCT_POINTER'`.

---

### Requirement 11: `OBJ_01` Spiral Planner, `OBJ_02` `DocumentForensicsLighttable` (`E5`), and Non-Gating `OBJ_03` Mantel

**User Story:** As a forensic investigator, I want to inspect Margaret's handwritten spiral planner (`OBJ_01`), match the `$48,500` split bank wires against the unauthenticated invoice on the credenza lighttable (`OBJ_02` -> `E5`), and view Margaret & Emily's family keepsakes (`OBJ_03`) without pixel-hunting decorative props.

#### Acceptance Criteria

1. `R11.1` **`OBJ_01` (`NotebookCloseup.tsx`, `data-testid="case02-obj01-closeup"`):** SHALL render Margaret's open spiral teacher's planner (`data-evidence`) showing her autumn Maple Grove tutoring notes, reading bifocals detail, and the last-page handwritten entry **`"Daniel — Westbridge Support — +1 (800) 555-0194 — 19:14"`**, alongside an interactive `[Record Planner Entry]` / `[Cross-Match with Phone]` control (`data-testid="case02-obj01-check"`).
2. `R11.2` ACTIVATING `case02-obj01-check` SHALL dispatch `checkNotebookEntry()` (`notebookChecked = true`); if `callLogChecked` is already `true` (`getCase02InspectionMarks`), `E3` collects immediately (`1` `Clue_Notice` + `C2_SCARE_03`), otherwise `<NotebookCloseup />` SHALL display a clear partial-match badge indicating the `19:14` outgoing phone log on `OBJ_05` is needed to complete `E3`. Reopening `OBJ_01` while `notebookChecked === true` SHALL show the recorded checkmark state from `getCase02InspectionMarks`.
3. `R11.3` **`OBJ_02` (`InvoicesOverlay.tsx` + `DocumentForensicsLighttable`, `data-testid="case02-obj02-lighttable"`):** SHALL render a backlit forensic document surface carrying the `Simulated_Dossier_Badge` and three inspectable documents (`data-evidence`):
   - **Document A:** Printed `"Westbridge Support — Remote Security Remediation Invoice"` (`$48,500.00 USD`, generic template header, zero verifiable corporate registration, tax ID, or cryptographic signature),
   - **Document B:** Redacted County Bank Outgoing Wire Confirmation #1 — **`19:31` · `$24,000.00 USD`** (initiated while `OBJ_04` Privacy Curtain was active),
   - **Document C:** Redacted County Bank Outgoing Wire Confirmation #2 — **`19:39` · `$24,500.00 USD`** (initiated while `OBJ_04` Privacy Curtain was active).
4. `R11.4` WHEN the Player aligns/verifies the wire pair (`$24,000 + $24,500 = $48,500 USD` across `19:31` & `19:39`) against the unauthenticated `"Westbridge Support"` invoice via `[Verify Wire Total & Unauthenticated Invoice]` (`data-testid="case02-obj02-verify"`), `<InvoicesOverlay />` SHALL dispatch `inspectInvoices()`, collecting **`E5`** (`EVIDENCE_COLLECTED('E5')` + `C2_SCARE_04`) and persisting its verified state across close/reopen via `getCase02InspectionMarks(state)?.e5InvoicesMatched`.
5. `R11.5` **`OBJ_03` (`MantelKeepsakeOverlay.tsx`, `data-testid="case02-obj03-mantel"`):** SHALL render the framed autumn porch portrait of Margaret and Emily (`MargaretEmilyPortraitArt`), the walnut-and-brass retirement plaque (*`"34 Years — Maple Grove Elementary — Margaret Wilson"`*, `RetirementPlaqueArt`), and the warm hearth note (`data-evidence`), dispatching **zero** engine actions (`C2E-R6.12`) and displaying a gentle caption confirming it is a personal life detail rather than required puzzle evidence.

---

### Requirement 12: `OBJ_04` Windows 11 Workspace (`MargaretComputer.tsx`) and 3 Interactive Digital Forensic Apps (`E1`, `E2`, `E4`, `E6`)

**User Story:** As a digital forensics investigator seated before Margaret's 24" All-in-One PC, I want a realistic Windows 11 multi-app desktop with a Browser + DevTools DOM Inspector (`E1`), a Timeline Sync Comparator + Privacy Curtain Replay (`E2`, `E4`), and a Source Diff Tracer + Business Registry lookup (`E6`), plus warm everyday context apps, all clearly badged as simulated dossier material.

#### Acceptance Criteria

1. `R12.1` `<MargaretComputer />` (`data-testid="case02-computer"`) SHALL render a Windows 11-inspired desktop workspace (`20:45` system tray clock, bottom taskbar, desktop shortcuts, and window switcher) hosting **5 applications**:
   1. **`browser`** (*Web Browser + `BrowserDevToolsInspector`* — `E1` & `Official Support Guide` bookmark for `E2`),
   2. **`comparator`** (*`TimelineSyncComparator`: OS Event Viewer + `19:22:08` Remote Session Audit* — `E2` & `E4`),
   3. **`tracer`** (*`SourceDiffTracer` & Public Business Registry* — `E6`),
   4. **`planner`** (*Maple Grove Autumn Reading List* — read-only character context, zero engine dispatch),
   5. **`mail`** (*Unsent Draft Email to Emily* — read-only character context, zero engine dispatch).
2. `R12.2` EVERY forensic view inside `browser`, `comparator`, and `tracer` SHALL display a prominent `Simulated_Dossier_Badge` (`data-testid="simulated-dossier-badge"`: `"Simulated dossier material"` in `'EN'`, `"Tư liệu mô phỏng"` in `'VI'`).
3. `R12.3` **`BrowserDevToolsInspector` (`E1`):**
   - Opening the saved *Ohio Daily Digest* tab (`https://ohiodailydigest.example/local/autumn-council-budget`) with its full-bleed crimson `"CRITICAL SECURITY ALERT — CALL +1 (800) 555-0194"` modal and clicking `[Inspect Saved Alert Tab]` (`data-testid="case02-e1-inspect-tab"`) SHALL dispatch `inspectSavedAlertTab()` (`e1AlertTabOpened = true`).
   - Toggling `[Inspect Source / DevTools (F12)]` (`data-testid="case02-devtools-toggle"`, or pressing `F12` while `browser` is active) SHALL open the split-pane DOM tree inspector exposing two interactive suspicious DOM nodes:
     1. `data-testid="case02-dom-flag-origin"` (`<iframe src="ad-syndicate...">` hosted inside `ohiodailydigest.example`, proving webpage origin rather than OS kernel), dispatching `flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN')`, and
     2. `data-testid="case02-dom-flag-trap"` (`<div class="fake-os-modal" onmouseleave="lockFullscreen()">+1 (800) 555-0194</div>`, proving inline HTML/JS fullscreen trap), dispatching `flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP')`.
   - Flagging the first anomaly emits `C2_SCARE_01` (`R9.2` Phantom Cursor twitch + 3D webcam LED double-blink); completing `e1AlertTabOpened` + both DOM flags in any order collects **`E1`**. Clicking non-anomalous DOM lines SHALL dispatch nothing.
4. `R12.4` **`TimelineSyncComparator` — `E2` (OS Security Log + Bookmarked Official Support Guide):**
   - Checking the `19:00`–`19:30` OS Event Viewer pane (`0` kernel/defender threats recorded at `19:12`–`19:14`, `data-testid="case02-e2-check-security"`) SHALL dispatch `checkOsSecurityLog()` (`e2SecurityCompared = true`).
   - Opening the independent Bookmarked Official OS Support Guide tab/pane (`data-testid="case02-e2-check-guide"`, stating genuine OS security warnings never lock the browser or demand calling a pop-up toll-free number, while noting a single empty local log alone does not prove everything) SHALL dispatch `checkOfficialSupportGuide()` (`e2GuideChecked = true`).
   - Completing both in either order (or clicking `[Sync & Verify Official Channel]` `data-testid="case02-e2-sync-both"` dispatching `compareSecurityAndGuide()`) collects **`E2`**.
5. `R12.5` **`TimelineSyncComparator` — `E4` (`19:22:08` Remote Session Audit & Privacy Curtain Replay):**
   - Selecting the `19:22:08` Remote Support Tool Audit Log (`Session #WB-8841`, inbound remote desktop handshake `8 minutes` after Margaret's `19:14` call, `Privacy Curtain Mode: ENABLED 19:24–19:40`, background reads of `Documents\Retirement_403b.pdf` and `Documents\CountyBank_Wire.pdf`, accompanied by `RemotePrivacyDiagramArt`) and activating `[Log 19:22 Session & Privacy Curtain]` (`data-testid="case02-e4-inspect-session"`) SHALL dispatch `inspectSessionLog()`, collecting **`E4`** and triggering `C2_SCARE_02` (`R9.3`).
6. `R12.6` **`SourceDiffTracer` + Business Registry (`E6`):**
   - Activating `[Highlight Shared Source Clause]` (`data-testid="case02-e6-trace-articles"`) in `SourceDiffTracer` SHALL highlight the identical syndicated clause (*"According to the announcement, authorities dismantled an overseas tech-support call center in India…"* / *"Theo thông báo…"*), demonstrating both articles derive from **one** press release with zero link to Margaret's `19:22:08` session, and dispatch `tracePublicArticles()` (`articleSourceTraced = true`).
   - Activating `[Verify Same-Name Business Record]` (`data-testid="case02-e6-check-business"`) on the dissolved domestic `"Westbridge Support LLC"` corporate filing (no link to `+1 (800) 555-0194` or Margaret's invoice) SHALL dispatch `checkSameNameBusiness()` (`sameNameChecked = true`).
   - Completing both in either order collects **`E6`**.
7. `R12.7` REOPENING `<MargaretComputer />` in the same Run SHALL restore every recorded checkmark/badge (`e1AlertTabOpened`, `e1DomFlags`, `e2SecurityCompared`, `e2GuideChecked`, `e4SessionInspected`, `articleSourceTraced`, `sameNameChecked`) strictly from `getCase02InspectionMarks(state)`.

---

### Requirement 13: `OBJ_05` Unlocked Portrait 5-App Smartphone (`MargaretPhone.tsx`) and `CrossMatchWidget` (`E3`)

**User Story:** As an investigator picking up Margaret's unlocked smartphone from its charging dock, I want a realistic portrait 5-app phone (with zero Case #01 PIN lock or transfer flood) where I can cross-match her `19:14` (`26m 18s`) outgoing call with her planner note (`E3`) and read Emily's and County Bank's messages.

#### Acceptance Criteria

1. `R13.1` `<MargaretPhone />` (`data-testid="case02-phone"`) SHALL open directly into an **unlocked** portrait smartphone shell (`20:45` status bar, home indicator, zero PIN pad, zero `TRAP_01` flood) with **5 apps** navigable from the Home Grid and back button (`focusApp` restored on back):
   1. **`recents`** (*Recent Calls + `CrossMatchWidget`* — primary forensic app for `E3`),
   2. **`messages`** (*SMS Threads*: Emily Wilson check-in thread + `19:52` County Bank fraud-alert SMS confirming two wires totaling `$48,500`),
   3. **`voicemail`** (*Saved Voicemails*: Emily `19:58` callback message; zero scammer voice recording so voice/accent is never used as evidence),
   4. **`contacts`** (*Contacts*: Emily Wilson — Daughter, Maple Grove Library, County Bank Official Number),
   5. **`photos`** (*Photos*: autumn porch photo with Emily via `MargaretEmilyPortraitArt`).
2. `R13.2` INSIDE **`recents`** (`data-testid="case02-phone-app-view-recents"`), THE UI SHALL display the call log (`data-evidence`) highlighting **`19:14` — Outgoing Call to `+1 (800) 555-0194` — Duration `26m 18s`** (proving Margaret placed the call herself before the `19:22` remote session) alongside Emily's `19:58` incoming call.
3. `R13.3` ACTIVATING `[Log 19:14 Outgoing Call / Cross-Match]` (`data-testid="case02-obj05-check-call"`) inside `CrossMatchWidget` SHALL dispatch `checkOutgoingCall()` (`callLogChecked = true`):
   - IF `notebookChecked === true` (`OBJ_01` already checked), `CrossMatchWidget` SHALL display the completed `OBJ_01 <-> OBJ_05` link (`"Daniel — Westbridge Support"` <-> `19:14 Outgoing Call, 26m 18s`) as `E3` collects (`EVIDENCE_COLLECTED('E3')` + `C2_SCARE_03`).
   - IF `notebookChecked === false`, `CrossMatchWidget` SHALL display a pending link prompt directing the investigator to match this `19:14` outgoing call with the handwritten note on `OBJ_01` (`Main Study Desk`).
4. `R13.4` REOPENING `<MargaretPhone />` in the same Run SHALL read `getCase02InspectionMarks(state)` (`callLogChecked`, `notebookChecked`) and `getCase02CollectedEvidence(state)` (`'E3'`) so logged/matched states persist cleanly.

---

### Requirement 14: `OBJ_06` & `ACT2` 3-Verdict Corkboard (`Case02Board.tsx`), `H3` Single-Source Highlight, and `Reconstruct`

**User Story:** As an investigator standing before the West Wall Corkboard, I want to connect `E1`–`E6` with visual yarn threads, assign one of three epistemic verdicts (`REFUTED`, `SUPPORTED`, `INSUFFICIENT`), order `19:14 -> 19:22` for `H2`, see why two articles quoting one press release cannot prove `H3`, and trigger the `19:12` reconstruction once all three hypotheses are resolved.

#### Acceptance Criteria

1. `R14.1` PRESSING physical `KeyQ` in `ACT1` `Room_Mode` or pressing `KeyE` while targeting `'OBJ_06'` SHALL dispatch `openCase02Board()`, transitioning `getCase02LifecyclePhase(state)` to `'ACT2'`; `<Case02Board />` (`data-testid="case02-board"`) SHALL mount in `layer-overlay` exactly while `getCase02LifecyclePhase(state) === 'ACT2'` with `Pointer_Lock` released.
2. `R14.2` `<Case02Board />` SHALL render only from `getCase02BoardView(state)`, `getCase02Journal(state)`, `getCase02CurrentHint(state)`, and `getCase02Preferences(state)` (zero copied deduction rules), displaying:
   - the 3 `Hypothesis_Card`s (`case02-hypothesis-H1`, `H2`, `H3`) with solved badges and summaries when solved,
   - collected `Evidence_Card` pills (`case02-evidence-E1`..`E6`) joined by dynamic SVG catenary yarn lines to the active hypothesis card when toggled,
   - the 3 `Verdict` buttons (`case02-verdict-REFUTED`, `case02-verdict-SUPPORTED`, `case02-verdict-INSUFFICIENT`),
   - when `H2` (`requiresChronology === true`) is selected, the two `Chronology_Order` selectors (`case02-chronology-earlier` for `19:14` and `case02-chronology-later` for `19:22`), and
   - `[Submit Verdict]` (`case02-board-submit`) and `[Assistant (H)]` (`case02-board-assistant`).
3. `R14.3` ACTIVATING `case02-board-submit` SHALL dispatch `submitHypothesis({ hypothesisId, verdict, evidenceIds, ...(requiresChronology ? { chronology: [first || null, second || null] } : {}) })`, clearing the local workbench selection only when `solvedHypotheses.length` increases.
4. `R14.4` WHEN `board.lastFeedback` is `'WRONG_EVIDENCE'`, `'WRONG_VERDICT'`, or `'WRONG_ORDER'`, `<Case02Board />` SHALL display `t(language, board.feedbackKey)` (`data-testid="case02-board-feedback"`, `data-feedback={board.lastFeedback}`) while keeping all collected evidence and solved hypotheses intact.
5. `R14.5` WHEN the Player submits `'H3'` with `'SUPPORTED'` (`board.h3SingleSourceCalloutVisible === true`), `<Case02Board />` SHALL render the non-punitive single-source callout (`data-testid="case02-h3-callout"`) spotlighting **`"According to the announcement…"`** / **`"Theo thông báo…"`**, animate the `C2_SCARE_05` taut SVG yarn snap (smooth opacity transition under `reduceEffects`), and offer `[Return to Dossier]` (`case02-h3-return-dossier`, closing to `ACT1` with `pointerLock.request()`) and `[Select Another Verdict]` (`case02-h3-dismiss`, dispatching `dismissH3Callout()`) with zero clue loss.
6. `R14.6` WHILE `board.timelineVisible === true` (all 3 hypotheses solved), `<Case02Board />` SHALL display the 5-step `Causal_Timeline` (`data-testid="case02-board-timeline"`, `case02-timeline-step-1`..`5`: web pop-up -> Margaret's `19:14` call -> `19:22` remote session & Privacy Curtain -> `19:31` & `19:39` `$48,500` wires -> discovery & bank report).
7. `R14.7` WHILE `board.reconstructAvailable === true`, `<Case02Board />` SHALL display the lead line (`case02-reconstruct-lead`) and `[Reconstruct 19:12]` button (`data-testid="case02-reconstruct"`).
8. `R14.8` CLOSING `<Case02Board />` via `Escape` SHALL dispatch `closeCase02Board()` without requesting `Pointer_Lock` (showing `<ClickToContinue />` in `ACT1`); closing via `X` (`case02-board-close`) or `case02-h3-return-dossier` click SHALL dispatch `closeCase02Board()` and invoke `channel.pointerLock.request()` in the same click task when returning to `ACT1` `Room_Mode`.

---

### Requirement 15: Overlay keyboard safety, focus management, Shared Pause/Restart stack, and WCAG readable evidence

**User Story:** As a player navigating with keyboard or mouse at `1280 × 720` or `1920 × 1080`, I want every 2D overlay to focus a safe control on open, close cleanly via `Escape` and `X`, stack properly beneath the Shared Pause Menu, and keep all evidence text sharp and high-contrast.

#### Acceptance Criteria

1. `R15.1` EVERY `ACT1` overlay (`NotebookCloseup`, `InvoicesOverlay`, `MantelKeepsakeOverlay`, `MargaretComputer`, `MargaretPhone`, `Case02Journal`) and `Case02Board` (`ACT2`) SHALL provide a visible `X` close button and close on `Escape` (`!event.repeat`).
2. `R15.2` AT most one `ACT1` overlay (`channel.overlay`) SHALL be open at a time; `<PauseMenu />` and `<RestartConfirmation />` (`<TopLayer store={bridgeStore} channel={channel} />` at `z-index: 40`) SHALL stack above any open Case #02 overlay or `Case02Board` without clearing `channel.overlay`, restoring prior focus on close (`R9.10` — requesting zero `Pointer_Lock` while an overlay or `ACT2` board remains underneath).
3. `R15.3` WHEN any Case #02 overlay or `Case02Board` opens, keyboard focus SHALL move onto its safe `X` close button (never onto a button that dispatches an evidence mark or hypothesis submission).
4. `R15.4` INSIDE Case #02 overlays and `Case02Board`, interactive buttons SHALL activate only via pointer click or `Enter` / `Space` (`activateProps`), so pressing `KeyE`, `KeyW`, `KeyA`, `KeyS`, `KeyD`, `KeyQ`, or `KeyF` triggers zero room actions and activates zero buttons; `Tab` and `Shift+Tab` inside `OBJ_01`–`OBJ_05` and `Case02Board` SHALL perform normal browser focus traversal.
5. `R15.5` EVERY `Evidence_Text` element across `<Case02Briefing />`, `<Case02Hud />`, all 5 `ACT1` object screens, `<Case02Journal />`, and `<Case02Board />` SHALL carry `data-evidence`, render as crisp DOM text (zero text baked into 3D canvas textures), compute to **`font-size >= 16px`**, and maintain a **WCAG contrast ratio `>= 4.5:1`** against its effective background at both `1280 × 720` and `1920 × 1080` viewports.
6. `R15.6` `layer-effects` (`z-index: 10`) SHALL sit strictly below `layer-hud` (`20`) and `layer-overlay` (`30`) with `pointer-events: none`, and `MargaretComputer`'s `650 ms` `C2_SCARE_02` Privacy Curtain replay banner SHALL restore 100% full-contrast `Evidence_Text` immediately upon completion.

---

### Requirement 16: Bilingual `EN`/`VI` parity, Simulated Dossier badging, non-stereotyping framing, and offline static build

**User Story:** As an English- or Vietnamese-speaking player running the static build offline, I want instant live language switching, explicit simulated-dossier labels, respectful non-stereotyping storytelling, and zero external network calls during play.

#### Acceptance Criteria

1. `R16.1` ALL player-facing strings in `Case02_UI` SHALL resolve through `t(language, key, vars)` (`src/locales/ui.ts`) from `src/locales/case02.{en,vi}.ts` or `src/locales/ui.{en,vi}.ts`, defaulting to `'EN'` on a fresh session (`C2E-R3.1`) and updating `document.documentElement.lang` (`'en'` / `'vi'`) live via `syncDocumentLanguage`.
2. `R16.2` SWITCHING `Language` (`'EN' <-> 'VI'`) in `<StartMenu />` or `<PauseMenu />` SHALL update every visible Case #02 screen, HUD label, `Case02LabelBar`, open forensic app, and `Case02Board` on the very next render without losing local tab/sub-app state, camera pose, or run progress.
3. `R16.3` EVERY internal simulated webpage, DOM source view, OS Event Viewer, remote session audit, public article diff, corporate registry card, and redacted bank/invoice document in `Case02_UI` SHALL display the localized `Simulated_Dossier_Badge` (`"Simulated dossier material"` / `"Tư liệu mô phỏng"`).
4. `R16.4` ZERO UI copy, visual prop, audio cue, or forensic tool in `Case02_World` or `Case02_UI` SHALL depict or use a voice, accent, nationality, or person's photograph as proof of scammer identity (`C2E-R18.7`).
5. `R16.5` `npm.cmd run build` SHALL emit a self-contained `Static_Build` in `dist/` containing all code, procedural textures, SVG illustrations, fonts, and synthesized audio, making **zero** network requests to any origin other than the `Static_Build` server from `START_MENU` through `ACT3_Handoff`.

---

### Requirement 17: Mandatory Headless Playwright Zero-OS-Mouse-Lock Harness (`virtualPointerLock.ts`) and E2E Journeys

**User Story:** As a developer on Windows or Linux CI running Playwright checks, I want 100% of Case #02 E2E journeys to execute in `chromium-headless` through a virtual Pointer Lock init-script—**never** opening a headed browser and **never** locking or hijacking the host OS mouse cursor—while still exercising the real production `AppPointerLockPort` and `pointerLockReducer`.

#### Acceptance Criteria

1. `R17.1` ALL Playwright E2E journeys for Case #02 SHALL run strictly in the `chromium-headless` project (`headless: true` at `1280 × 720` and `1920 × 1080` against `npm run preview` on `http://localhost:4173`); passing `--headed`, configuring `headless: false`, creating `*.headed.spec.ts` files for Case #02, or invoking native Win32/OS cursor capture IS STRICTLY FORBIDDEN.
2. `R17.2` `tests/e2e/helpers/virtualPointerLock.ts` SHALL install a `page.addInitScript` shim **before** page navigation that overrides `HTMLElement.prototype.requestPointerLock`, `Document.prototype.exitPointerLock`, and the `Document.prototype.pointerLockElement` getter on the test page so that:
   - calling `element.requestPointerLock()` sets the virtual `pointerLockElement` to `element` and dispatches a real bubbling `Event('pointerlockchange')` on `document` without calling native Chromium/OS cursor lock,
   - calling `document.exitPointerLock()` (or pressing `Escape` when virtually locked) clears `pointerLockElement` to `null` and dispatches `Event('pointerlockchange')` on `document`, and
   - synthetic `MouseEvent('mousemove', { movementX, movementY })` events rotate `Case02PlayerRig` identically to locked hardware mouse movement.
3. `R17.3` ZERO test-only flags, `window.__TEST__*` globals, query parameters, or Pointer Lock bypasses SHALL be added anywhere under `src/**` (`AGENTS.md`: normal play path only; `AppPointerLockPort` and `DomPorts` run unmodified).
4. `R17.4` `tests/e2e/case-02-study-investigation.spec.ts` SHALL verify the **Entry, Penlight, & `OBJ_01` Spawn-Walk Journey**: `START_MENU` (`EN` default) -> `Start` -> `CASE_SELECT` (`case_02` unlocked alongside `case_01_dem_xe_so`, `case_03` locked) -> `Case02Briefing` -> `Accept` -> entry glide finishes -> `<ClickToContinue />` click acquires virtual Pointer Lock -> toggle `KeyF` (`Penlight OFF` -> `Penlight ON`) -> walk to `OBJ_01` -> press `KeyE` -> inspect planner (`notebookChecked`), close via `Escape` (`ClickToContinue` shown, `KeyW` blocked) -> click `<ClickToContinue />` -> close via `X` (virtual lock re-acquired in same click).
5. `R17.5` `tests/e2e/case-02-study-investigation.spec.ts` SHALL verify the **Full 6-Evidence & 3-Verdict Corkboard Journey to `ACT3_Handoff`**: walk to and complete all 5 forensic tools (`OBJ_01` + `OBJ_05` `CrossMatchWidget` -> `E3` & `C2_SCARE_03`; `OBJ_02` `DocumentForensicsLighttable` -> `E5` & `C2_SCARE_04`; `OBJ_03` non-gating mantel check; `OBJ_04` `BrowserDevToolsInspector` -> `C2_SCARE_01` & `E1`, `TimelineSyncComparator` -> `E2` & `E4` + `C2_SCARE_02`, `SourceDiffTracer` -> `E6`), verify HUD `6/6` and `Tab` Journal, open `OBJ_06` Corkboard (`ACT2`), trigger `H3 + SUPPORTED` (`C2_SCARE_05` + `"According to the announcement…"` callout, verifying `6/6` clues remain intact), solve `H1` (`REFUTED`), `H2` (`SUPPORTED` + `19:14 -> 19:22` after testing reversed order feedback), and `H3` (`INSUFFICIENT`), verify the 5-step `Causal_Timeline`, press `Reconstruct`, and assert the `ACT3_Handoff` (`case02-board`, `case02-reconstruct`, and `hud-bottom-bar` absent from DOM and `document.pointerLockElement === null`).
6. `R17.6` `tests/e2e/case-02-study-investigation.spec.ts` SHALL verify **Live `EN <-> VI` Switching, `Reduce_Effects` Scare Parity, `data-compact` HUD, WCAG Readability (`>= 16 px`, `>= 4.5:1` on all `[data-evidence]` at `1280 × 720` and `1920 × 1080`), and Same-Origin Network Isolation** (`recordNetwork` + `expectSameOrigin`).

---

## Delivery Milestones

| Milestone | Scope | Requirements Covered |
|---|---|---|
| **`C2I-M1` — 3D Study Blockout, Penlight, & Core Rig** | Pure `case02Layout.ts` (10 colliders, 23 occluders, 6 walked poses, spawn/seat NDC tests), `case02PenlightState.ts` + `case02PenlightMath.ts`, `case02ScarePlayback.ts`, `<MargaretStudyRoom />` structural blockout, `<Case02PresentScene />` 6-light budget, `<Case02PlayerRig />`, `<Case02Targeting />`, `<Case02InteractionMarkers />`, `<InvestigatorPenlightRig />`, `<Case02Scares />`, Properties 1–8 | `R1.4`–`R1.6`, `R2.3`, `R2.5`–`R2.7`, `R3.2`–`R3.6`, `R5.1`–`R5.8`, `R6.1`–`R6.8`, `R7.6`–`R7.8`, `R8.1`–`R8.6`, `R9.1`–`R9.11` |
| **`C2I-M2` — Briefing, Compact Mission HUD, & Physical Props (`OBJ_01`–`OBJ_03`)** | Dual-case `<CaseSelect />` wiring check, upgraded `<Case02Briefing />`, `<Case02Hud />` (`data-compact`, `F: Penlight` pill, `Case02LabelBar`, `Case02ClueNotice`, `Case02HintPanel`), `useCase02RoomKeys.ts`, `<Case02Journal />`, `<NotebookCloseup />` (`OBJ_01`), `<InvoicesOverlay />` (`DocumentForensicsLighttable`, `OBJ_02` -> `E5`), `<MantelKeepsakeOverlay />` (`OBJ_03`) | `R3.1`, `R4.1`–`R4.6`, `R7.1`–`R7.5`, `R7.9`, `R8.7`, `R10.1`–`R10.8`, `R11.1`–`R11.5`, `R15.1`–`R15.4`, `R16.1`–`R16.4` |
| **`C2I-M3` — Digital Forensics Suite (`OBJ_04` Windows 11 PC & `OBJ_05` Portrait Phone)** | `<MargaretComputer />` (`BrowserDevToolsInspector` `E1` + `C2_SCARE_01`, `TimelineSyncComparator` `E2` & `E4` + `C2_SCARE_02` Privacy Curtain Replay, `SourceDiffTracer` `E6`, Planner & Emily Draft apps) and `<MargaretPhone />` (`Recents` + `CrossMatchWidget` `E3`, `Messages`, `Voicemail`, `Contacts`, `Photos`) | `R9.2`, `R9.3`, `R12.1`–`R12.7`, `R13.1`–`R13.4`, `R15.5`, `R15.6`, `R16.3`, `R16.4` |
| **`C2I-M4` — `ACT2` 3-Verdict Corkboard, `App.tsx` Isolation Wiring, & Properties 9–16** | Upgraded `<Case02Board />` (SVG catenary yarn, `H2` chronology, `H3` single-source highlight + `C2_SCARE_05` yarn snap, 5-step timeline, `Reconstruct`), `Case02GameLayers` + `Case02RoomSession` (`ACT3_Handoff`) in `src/app/App.tsx`, legacy v1 cleanup, Properties 9–16, boundary/AST/click-site verification | `R1.1`–`R1.6`, `R2.1`–`R2.8`, `R14.1`–`R14.8` |
| **`C2I-M5` — Headless `virtualPointerLock.ts` & Full Playwright Acceptance Suite** | `tests/e2e/helpers/virtualPointerLock.ts` (`page.addInitScript` zero-OS-mouse-lock harness) and `tests/e2e/case-02-study-investigation.spec.ts` (spawn-walk, penlight, 5 forensic tools, `H3` callout, `ACT3_Handoff`, `EN`/`VI`, `Reduce_Effects`, WCAG readability, zero-network gate) | `R16.5`, `R17.1`–`R17.6` |

---

## Decisions Made in This Document

- **D-1 (Complete Isolation from Case #01 World & UI):** Case #02 mounts its own `<MargaretStudyRoom />` and rig components inside `Case02GameLayers` (`src/app/App.tsx`), replacing the temporary v1 `<Room />` share so Ms. Lan's `5 m × 6 m` apartment and Margaret's `7.6 m × 8.4 m` Ohio Craftsman study never share layout constants, lights, or meshes (`R1.6`).
- **D-2 (Separate `case02PenlightState.ts` Channel):** Case #02's brass penlight (`KeyF`) uses its own plain-TS external store in `src/interaction/case02PenlightState.ts` so toggling `F` in Case #02 cannot mutate Case #01's `flashlightState.ts` (`R8.1`).
- **D-3 (Constant 6-Light WebGL Graph):** `<Case02PresentScene />` + `<InvestigatorPenlightRig />` + `<Case02Scares />` keep `1` `AmbientLight` + `4` `PointLight`s + `1` `SpotLight` (`castShadow={false}`) permanently mounted across `ACT1`/`ACT2`, setting `intensity = 0` when unlit instead of mounting/unmounting lights, eliminating WebGL shader recompilation stalls (`R8.4`, `R8.5`).
- **D-4 (Spawn Vista Pitch `-22°` vs Desk-Stop Inspection Pitch `-48°`):** `CASE02_SPAWN_POINT` uses `pitchDeg = -22°` so the doorway vista frames the `3.05 m` Craftsman bay window, study desk, monitor, and corkboard simultaneously (`R5.5`); during a straight `KeyW` walk `OBJ_01` enters `pickTarget` across `z ∈ [0.18, -1.12]`, and tilting down to `-48°` at the `(-1.10, -1.35)` desk stop aims directly into `OBJ_01`'s `0.40 m` sphere (`R7.8`).
- **D-5 (10 Disjoint Furniture AABBs vs 23 3D Occluders):** Walk collision uses 10 floor-plane `Rect2` boxes with `>= 1.25 m` inter-zone walkways (`R5.3`), while `Case02Targeting` uses 3D slab/pedestal/mantel `Box3` occluders strictly below/behind tabletop and wall anchors (`R5.6`).
- **D-6 (Non-Gating `OBJ_03` Hearth Mantel):** Examining Margaret & Emily's portrait and 34-year teaching plaque (`OBJ_03`) opens a warm keepsake overlay with zero engine actions (`R11.5`), honoring `CASE_02_THE_OTHER_END.md`'s rule that everyday life details never block progression.
- **D-7 (Granular Multi-App Forensics Backed by `getCase02InspectionMarks`):** Every sub-step in `BrowserDevToolsInspector` (`E1`), `TimelineSyncComparator` (`E2`, `E4`), `SourceDiffTracer` (`E6`), `CrossMatchWidget` (`E3`), and `DocumentForensicsLighttable` (`E5`) dispatches an idempotent `Case02Action` and restores its UI state on reopen via `getCase02InspectionMarks(state)` (`R3.1`, `R12.7`, `R13.4`).
- **D-8 (Unlocked Portrait Phone on `OBJ_05`):** Unlike Case #01's PIN-locked phone and `TRAP_01` flood, Margaret's phone (`OBJ_05`) is already unlocked with Margaret and Emily's consent (`R13.1`), focusing investigation on `19:14` (`26m 18s`) call provenance (`E3`) and post-wire bank alerts.
- **D-9 (Psychological Intrusion Without Stereotyping or Voice Clips):** `C2_SCARE_03` uses hold static and `3` cold disconnect tones—never a voice actor or accent—and every internal page carries `"Simulated dossier material"` / `"Tư liệu mô phỏng"` (`R9.4`, `R16.3`, `R16.4`).
- **D-10 (`PointerLock.clickSites` Preservation):** Case #02 reuses `<PointerLockGate />`, `<ClickToContinue />`, `closeOverlay.ts`, `<PauseMenu />`, and `<Case02Board />`—the exact production call sites already authorized in `src/interaction/pointerLock.clickSites.test.ts` (`R2.8`, `R7.3`).
- **D-11 (`data-compact` Top-Left HUD):** `<Case02Hud />` sets `data-compact="true"` whenever `overlay !== null || enginePhase === 'ACT2'` (`R10.2`), matching PR #53 (`701ab88`) compact HUD ergonomics while keeping `clue-counter`, `Clue_Notice`, and `Pause` uncovered (`R10.3`).
- **D-12 (`pauseOpen` Freezes Scares & Penlight Sway):** Opening `<PauseMenu />` freezes `Case02Scares` keyframe clocks (`R9.9`) and `InvestigatorPenlightRig` sway (`R8.6`) without clearing active tracks, resuming cleanly on close.
- **D-13 (Synchronous `ACT3_Handoff` Cleanup):** `Case02RoomSession` cleans up `Pointer_Lock`, `target`, `overlay`, `transitionPlaying`, `pressure`, and room audio synchronously inside the `case02Store.subscribe` callback when `ACT1 | ACT2 -> ACT3` occurs (`R1.2`), matching Case #01's `RoomSession` guarantee.
- **D-14 (Mandatory `virtualPointerLock.ts` Zero-OS-Mouse-Lock Protocol):** All Case #02 Playwright specs run exclusively in `chromium-headless` using a test-side `page.addInitScript` Pointer Lock shim (`R17.1`–`R17.3`), guaranteeing zero host Win32 cursor hijacking while testing production `AppPointerLockPort` + `DomPorts` unmodified.

---

## Cross-Spec Dependencies

1. **`.kiro/specs/case-02-the-other-end/` (`C2E-M1`–`C2E-M5`):** Supplies `Case02Store`, `Case02Action` constructors (`flagE1DomAnomaly`, `checkOsSecurityLog`, `checkOfficialSupportGuide`, `inspectSessionLog`, `inspectInvoices`, `checkNotebookEntry`, `checkOutgoingCall`, `tracePublicArticles`, `checkSameNameBusiness`, `submitHypothesis`, `dismissH3Callout`, `pressCase02Reconstruct`), `C2_SCARE_01`–`C2_SCARE_06` events, `getCase02InspectionMarks`, `src/locales/case02.{en,vi}.ts`, and `createCase02BridgeStore`.
2. **`.kiro/specs/case-02-environment-art/` (`C2A-M1`–`C2A-M4`):** Supplies `case02Textures.ts` (18 Mulberry32 `DataTexture` maps), parametric 3D props (`GrandfatherClock3D`, `BankersLamp3D`, `WingbackChair3D`, `EndTableCluster`, `BayWindowAlcove`, `SpiralPlanner3D`, `CredenzaDossierArt`, `HearthMantelArt`, `AllInOneMonitor3D`, `CorkPinboard3D`, `DustMotesInstanced`), and 5 vector SVG illustrations (`OhioDigestPhotoArt`, `MargaretEmilyPortraitArt`, `RetirementPlaqueArt`, `RemotePrivacyDiagramArt`, `OhioHouseMapArt`). Before `C2A` integrates, `<MargaretStudyRoom />` and `<Case02PresentScene />` render clean primitive blockout placeholders at the exact `case02Layout.ts` coordinates.
3. **`.kiro/specs/case-02-rewind-and-notebook/` (`C2N-M1`–`C2N-M4`):** Consumes `CASE02_DESK_ANCHOR`, `CASE02_SEAT_FRAMINGS`, the mounted `<MargaretStudyRoom />` `<Canvas>`, `<TopLayer />`, and `tests/e2e/helpers/virtualPointerLock.ts` from `ACT3_Handoff` through `ACT4`, and supplies `src/app/case02Sound.ts` (`Case02WorldSound` / `Case02UiSound`).
