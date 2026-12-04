# Implementation Plan: `case-02-ohio-study-room`

## Overview

This plan builds the bespoke 3D Suburban Ohio Study-Den (`src/world/case02/`), dedicated first-person rig and targeting (`Case02PlayerRig`, `Case02Targeting`, `Case02InteractionMarkers`), multi-app 2D forensic interfaces and phase screens (`src/ui/case02/`), dual-case scene mounting (`src/app/App.tsx`, `src/ui/screens/CaseSelect.tsx`), and headless zero-OS-mouse-lock Playwright journeys (`tests/e2e/helpers/virtualPointerLock.ts`, `tests/e2e/case-02-the-other-end.spec.ts`) for **Case #02: The Other End** (*Hồ sơ #02 — Đầu dây bên kia*), following `requirements.md` and `design.md`.

### Conventions for Every Task

- **Base:** `701ab88` (after `.kiro/specs/case-02-the-other-end/` checkpoint `case-02-the-other-end/5`).
- **Branch and worktree:** `task/case-02-the-other-end` in `D:/ntancode/Code/kiroween-case-02` (`git worktree add -b task/case-02-the-other-end ../kiroween-case-02 701ab88`). Never modify `D:/ntancode/Code/kiroween` (`main`) directly.
- **Protected files (DO NOT MODIFY):**
  - `docs/story/CASE_02_THE_OTHER_END.md`
  - `.kiro/specs/{case-engine,investigation-room,rewind-and-debrief,case-01-environment-art}/**`
  - Case #01 world & UI files: `src/world/room/**`, `src/world/art/**`, `src/world/flashback/**`, `src/world/scares/**`, `src/world/FlashlightRig.tsx`, `src/world/PlayerRig.tsx`, `src/world/Targeting.tsx`, `src/ui/hud/Hud.tsx`, `src/ui/screens/StartMenu.tsx`, `src/ui/overlays/**`
- **Static boundary & `selectors-only` rules:**
  - `src/world/case02/**` imports zero modules from `src/ui`, `src/app`, `src/cases`, or `src/locales`; `src/ui/case02/**` imports zero modules from `src/world` or `src/app` (`eslint.config.js`).
  - Zero `.run` or `['run']` property accesses and zero direct `getState().<prop>` reads in `src/world/**` or `src/ui/**` (`src/ui/selectors-only.test.ts`).
  - Zero native `requestPointerLock`/`exitPointerLock` calls outside `src/app/pointerLockPort.ts`, and zero new `channel.pointerLock.request(` sites outside the 6 allowlisted files (`src/interaction/pointerLock.clickSites.test.ts`).
- **Mandatory Playwright Zero-OS-Mouse-Lock rule (`R10.1`–`R10.6`):**
  - NEVER run Playwright with `--headed` or `headless: false`, and NEVER add `.headed.spec.ts` files.
  - Every Case #02 Playwright test or visual capture MUST call `await installVirtualPointerLock(page)` before `page.goto('/')` and register `registerVirtualPointerLockCleanup` so Chromium never invokes native `Element.prototype.requestPointerLock()` / Win32 `ClipCursor`.
- **Handoff note** (`AGENTS.md`), carried by the final commit of each task/milestone:

  ```text
  Task: case-02-ohio-study-room/<id>   Base: <sha>   Head: <sha>
  Files: <changed files, all inside Owns>
  Commands: <command> → <actual result>
  Try it: <steps>
  Open: <one remaining risk or question>
  ```

---

## Tasks

### C2R-M1 — Pure `6.4 m × 7.2 m × 2.85 m` Layout, Procedural `DataTexture` Library, `MargaretStudyRoom` & Dedicated Rig

- [ ] 1. Build `CASE02_LAYOUT`, `case02Textures`, `MargaretStudyRoom`, two-state scenes, and dedicated Case #02 rig/targeting
  - [ ] 1.1 Implement pure `case02Layout.ts`, lighting/attention math `case02Lighting.ts`, and procedural `case02Textures.ts`
    - ID: `case-02-ohio-study-room/1.1`
    - Covers: `R2.8`, `R3.1`, `R3.4`–`R3.7`, `R4.6`, `R4.7`
    - Depends on: `case-02-the-other-end/5`
    - Owns: `src/world/case02/case02Layout.ts`, `src/world/case02/case02Lighting.ts`, `src/world/case02/case02Textures.ts`
    - Work:
      - `case02Layout.ts`: Author exact `6.4 m × 7.2 m × 2.85 m` constants (`CASE02_ROOM_BOUNDS`, `CASE02_ROOM_HEIGHT`, `CASE02_EYE_HEIGHT`, `CASE02_SEATED_EYE_HEIGHT`, `CASE02_WALK_SPEED`, `CASE02_INTERACTION_RANGE`, `CASE02_INTERACTION_RADIUS`, `CASE02_PLAYER_RADIUS`, `CASE02_DOOR`, `CASE02_WINDOW`, `CASE02_ENTRY_START`, `CASE02_SPAWN_POINT`, 8-box `CASE02_COLLISION_SET`, 19-box `CASE02_OCCLUDERS`, `CASE02_OBJ_ANCHORS` `OBJ_01`–`OBJ_06`, `CASE02_WALKED_POSES`, and `CASE02_SEAT_FRAMINGS`). Pure data, zero React/Three/DOM imports.
      - `case02Lighting.ts`: Pure frame-stepped helper computing `attentionLevel ∈ [0, 1]`, monitor light color/intensity interpolation, and subtle fireplace/rain animation phase with `pauseOpen` freeze and `reduceEffects` zero-oscillation discipline (`<= 4` `PointLight`s + `1` `AmbientLight`, `0` `SpotLight`s).
      - `case02Textures.ts`: Deterministic cached Mulberry32 `Uint8Array -> THREE.DataTexture` singletons (`honeyOakPlankTexture`, `honeyOakRoughnessTexture`, `braidedAutumnRugTexture`, `craftsmanWallpaperTexture`, `shakerWainscotTexture`, `hearthBrickTexture`, `emberBedTexture`, `quarterSawnOakTexture`, `mahoganyWoodTexture`, `tuftedForestFabricTexture`, `corkboardLinenTexture`, `colonialWindowGlassTexture`, `studyContactShadowTexture`, `warmLampPoolTexture`, and glyph-free `monitorScreenTexture`). Zero `CanvasTexture`, zero external URLs, zero 3D letters or digits.
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-ohio-study-room/1.1: pure 6.4x7.2m Ohio study layout, lighting math and DataTextures`.
    - _Requirements: R2.8, R3.1, R3.4, R3.5, R3.6, R3.7, R4.6, R4.7_

  - [ ] 1.2 Implement `MargaretStudyRoom`, `Case02PresentScene`, `Case02FlashbackScene`, `Case02PlayerRig`, `Case02Targeting`, and `Case02InteractionMarkers`
    - ID: `case-02-ohio-study-room/1.2`
    - Covers: `R1.2`, `R1.4`–`R1.6`, `R2.1`–`R2.8`, `R3.2`–`R3.7`, `R4.1`–`R4.5`
    - Depends on: `1.1`
    - Owns: `src/world/case02/MargaretStudyRoom.tsx`, `src/world/case02/Case02PresentScene.tsx`, `src/world/case02/Case02FlashbackScene.tsx`, `src/world/case02/Case02PlayerRig.tsx`, `src/world/case02/Case02Targeting.tsx`, `src/world/case02/Case02InteractionMarkers.tsx`, `src/world/case02/index.ts`
    - Work:
      - `MargaretStudyRoom.tsx`: Build the full `6.4 m × 7.2 m × 2.85 m` Suburban Ohio Retired Teacher's Study-Den shell (honey-oak planks, braided autumn rug, Craftsman wallpaper + white Shaker wainscoting + crown molding, South 6-panel Colonial door, North 6-pane Colonial sash bay window with sheer curtains + wet porch + autumn maples + warm streetlamp + `renderOrder={2}` rain-streak glass, East red-brick fireplace hearth + brass screen + oak mantel + `OBJ_03` portrait/plaque/clock, West twin built-in oak bookcases + wide `OBJ_06` corkboard, North solid-oak study desk + green brass banker's lamp + `OBJ_01` spiral planner + `OBJ_04` 24" All-in-One PC + Windsor desk chair, NW mahogany credenza, SE forest-green tufted armchair + brass floor lamp + walnut end-table with `OBJ_05` smartphone dock & chamomile tea mug, and soft `Contact_Shadow` decals under every furniture group and tabletop prop). Set `raycast={noRaycast}` on every mesh.
      - `Case02PresentScene.tsx`: `20:15` warm study lighting (`<= 4` `PointLight`s + `1` `AmbientLight`), exterior rain streaks in the North window slot, `'desktop2015'` glyph-free monitor face, and `$48,500` accordion invoice dossier props (`visible={true}`).
      - `Case02FlashbackScene.tsx`: `19:12`–`19:14` seated camera transitions across `CASE02_SEAT_FRAMINGS`, `$48,500` foreground receipts hidden (`visible={false}`), and smooth `attentionLevel` easing on the 24" monitor (`'popupAlert1912'` -> `'calmGuide1914'`) honoring `reduceEffects` and `pauseOpen`.
      - `Case02PlayerRig.tsx`, `Case02Targeting.tsx`, `Case02InteractionMarkers.tsx`: `1500 ms` `CASE02_ENTRY_START -> CASE02_SPAWN_POINT` transition, `WASD` + `resolveMove(..., CASE02_COLLISION_SET, 0.30)` + `applyLook`, pose preservation across `ACT1 <-> ACT2`, `onRunReset` reset, per-frame `pickTarget` over `CASE02_OBJ_ANCHORS` & `CASE02_OCCLUDERS`, and warm-brass target highlight ring.
      - `src/world/case02/index.ts`: Export all new study modules while keeping `Case02PresentProps` re-exported temporarily until `4.1` updates `src/app/App.tsx` and deletes legacy v1 world files.
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors; `npx vitest --run src/ui/selectors-only.test.ts` → pass.
    - Handoff evidence: commit `case-02-ohio-study-room/1.2: MargaretStudyRoom 3D world, two-state scenes and dedicated rig`.
    - _Requirements: R1.2, R1.4, R1.5, R1.6, R2.1, R2.2, R2.3, R2.4, R2.5, R2.6, R2.7, R2.8, R3.2, R3.3, R3.4, R3.5, R3.6, R3.7, R4.1, R4.2, R4.3, R4.4, R4.5_

  - [ ] 1.3 Write unit and `@fast-check/vitest` property tests for Case #02 world (`Property 1`–`Property 6`)
    - ID: `case-02-ohio-study-room/1.3`
    - **Properties 1–6:** Study walk bounds & 8-box furniture non-overlap (`P1`), frame-rate-independent diagonal speed (`P2`), anchor isolation, spawn frustum & walked-pose reachability (`P3`), procedural `case02Textures` determinism & zero `CanvasTexture` (`P4`), two-state lighting budget, monotonic attention ease & `reduceEffects`/pause discipline (`P5`), camera pose preservation across `ACT1 <-> ACT2` & reset on `runId` change (`P6`).
    - Depends on: `1.2`
    - Owns: `src/world/case02/case02Layout.test.ts`, `src/world/case02/case02Textures.test.ts`, `src/world/case02/props/worldProps.test.ts`
    - Work: Implement deterministic unit assertions and `Property 1`–`Property 6` (`numRuns >= 100`), plus source-ast/grep check that every `<mesh` / `<instancedMesh` in `src/world/case02/**` carries `raycast={noRaycast}`.
    - Exit check: `npx vitest --run src/world/case02` → pass.
    - Handoff evidence: commit `case-02-ohio-study-room/1.3: Case #02 layout, texture and world property tests P1-P6`.
    - _Requirements: R2.1, R2.3, R2.4, R2.5, R2.6, R2.7, R2.8, R3.1, R3.2, R3.3, R3.4, R3.5, R3.6, R3.7, R4.1, R4.2, R4.3, R4.4, R4.6, R4.7_

---

### C2R-M2 — Case Select, Briefing, Compact Mission HUD, Multi-App Desktop (`OBJ_04`), Portrait 5-App Phone (`OBJ_05`) & Room Overlays

- [ ] 2. Implement Case #02 briefing, enlarged/compact HUD, Windows 11 Multi-App Desktop OS, Portrait 5-App Smartphone, and skeuomorphic room overlays
  - [ ] 2.1 Implement `CaseSelect` unlock, `Case02Briefing`, `Case02Hud` (`data-compact`), `useCase02RoomKeys`, `Case02OverlayLayer`, `NotebookCloseup`, `InvoicesOverlay`, `MantelKeepsakeOverlay`, `MargaretEmilyPhotoArt`, and `Case02Journal`
    - ID: `case-02-ohio-study-room/2.1`
    - Covers: `R5.1`–`R5.4`, `R7.2`–`R7.5`, `R9.1`, `R9.2`
    - Depends on: `case-02-the-other-end/5`
    - Owns: `src/ui/screens/CaseSelect.tsx`, `src/ui/case02/hooks.ts`, `src/ui/case02/Case02Briefing.tsx`, `src/ui/case02/Case02Hud.tsx`, `src/ui/case02/Case02LabelBar.tsx`, `src/ui/case02/Case02ClueNotice.tsx`, `src/ui/case02/Case02HintPanel.tsx`, `src/ui/case02/useCase02RoomKeys.ts`, `src/ui/case02/Case02OverlayLayer.tsx`, `src/ui/case02/overlays/NotebookCloseup.tsx`, `src/ui/case02/overlays/InvoicesOverlay.tsx`, `src/ui/case02/overlays/MantelKeepsakeOverlay.tsx`, `src/ui/case02/overlays/SessionLogShelf.tsx` *(delete legacy v1 overlay replaced by `MantelKeepsakeOverlay.tsx`)*, `src/ui/case02/overlays/Case02Journal.tsx`, `src/ui/case02/overlays/photos/MargaretEmilyPhotoArt.tsx`, `src/ui/case02/case02-hud.css`, `src/ui/case02/case02-skeuomorphic.css`
    - Work:
      - `CaseSelect.tsx`: Render both `case_01_dem_xe_so` and `case_02` as `UNLOCKED`, dispatch `selectCase02()` when `case_02` is chosen, and surface `case_03` as `COMING_SOON` iff `case01Finished || case02Finished`.
      - `Case02Briefing.tsx` + `Case02Hud.tsx` + `Case02LabelBar.tsx` + `Case02ClueNotice.tsx` + `Case02HintPanel.tsx`: Render `<BriefingGuidance />`, warm intake waveform & rain call audio, `data-testid="case02-briefing-accept"` & `data-testid="case02-briefing-back"`, enlarged Mission & Objectives HUD (`data-compact="false"` in Room Mode, `"true"` when overlay/board open), `<HudControlsHint />` without `hud-flashlight`, `Case02LabelBar`, `Case02ClueNotice`, `Case02HintPanel`, and `<ClickToContinue store={bridgeStore} channel={channel} />`.
      - `useCase02RoomKeys.ts` + `Case02OverlayLayer.tsx` + skeuomorphic `OBJ_01` spiral planner (`"Daniel — Westbridge Support"`), `OBJ_02` accordion `$48,500` `"Westbridge Support"` invoice & redacted statement (`****-4819`), `OBJ_03` mantel portrait (`MargaretEmilyPhotoArt` SVG) & `"34 Years — Maple Grove Elementary"` plaque (deleting legacy `SessionLogShelf.tsx`), and `Tab` `Case02Journal`. Move initial focus to safe `X` close button and close via shared `closeOverlay`. (Keep `case02-room.css` on disk until `2.2` migrates `MargaretComputer` and `MargaretPhone`.)
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-ohio-study-room/2.1: CaseSelect unlock, briefing, compact HUD and skeuomorphic overlays`.
    - _Requirements: R5.1, R5.2, R5.3, R5.4, R7.2, R7.3, R7.4, R7.5, R9.1, R9.2_

  - [ ] 2.2 Implement Windows 11 Multi-App Desktop OS (`MargaretComputer`, `OBJ_04`) and Unlocked Portrait 5-App Smartphone (`MargaretPhone`, `OBJ_05`)
    - ID: `case-02-ohio-study-room/2.2`
    - Covers: `R6.1`–`R6.7`, `R7.1`, `R9.1`, `R9.2`
    - Depends on: `2.1`
    - Owns: `src/ui/case02/overlays/MargaretComputer.tsx`, `src/ui/case02/overlays/MargaretPhone.tsx`, `src/ui/case02/case02-desktop.css`, `src/ui/case02/case02-phone.css`, `src/ui/case02/case02-room.css` *(delete legacy v1 stylesheet once migrated)*
    - Work:
      - `MargaretComputer.tsx`: Build the Windows 11-inspired All-in-One Desktop OS with autumn Ohio wallpaper, desktop shortcuts, centered taskbar (`20:15`), **2 read-only context apps** (*Maple Grove Lesson Notes*, *Email Draft to Emily* — zero `data-evidence`, zero dispatches), and **4 `"Simulated dossier material"` / `"Tư liệu mô phỏng"` forensic apps**: (1) Browser (*Ohio Daily Digest* + Pop-up + HTML Source Inspector `<div class="ad-slot-popup-frame">` -> `E1`), (2) OS Event Viewer + Official Support Guide (`E2`), (3) Remote Support Audit Log `19:22:08` (`E4`), and (4) Shared-Source Diff (`"According to the announcement…"` / `"Theo thông báo…"`) + Business Registry (`E6`), preserving inspected checkmarks on reopen.
      - `MargaretPhone.tsx`: Build the unlocked Portrait Smartphone (`20:15` status bar, notch, bottom home pill) with **5 apps**: **Recents/Call Log** (`19:14` Outgoing `+1 (800) 555-0194`, `26m 18s` -> `E3`), **Contacts** (`Emily`), **Messages** (supportive SMS thread, zero `data-evidence`), **Photos** (`MargaretEmilyPhotoArt` SVG), and **Notes** (everyday reminders, zero `data-evidence`). Delete legacy `src/ui/case02/case02-room.css`.
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-ohio-study-room/2.2: Windows 11 Multi-App Desktop OS and Portrait 5-App Smartphone`.
    - _Requirements: R6.1, R6.2, R6.3, R6.4, R6.5, R6.6, R6.7, R7.1, R9.1, R9.2_

  - [ ] 2.3 Write jsdom component & property tests for HUD, Multi-App Desktop, Portrait Phone, and Room Overlays (`Property 7` & `Property 8`)
    - ID: `case-02-ohio-study-room/2.3`
    - **Properties 7–8:** Enlarged vs compact HUD & input-gate invariant (`P7`), Multi-App Desktop & Portrait Phone read-only context isolation + simulated badge presence (`P8`).
    - Depends on: `2.2`
    - Owns: `src/ui/screens/CaseSelect.test.tsx`, `src/ui/case02/Case02BriefingHud.test.tsx`, `src/ui/case02/MargaretComputer.test.tsx`, `src/ui/case02/MargaretPhone.test.tsx`, `src/ui/case02/Case02RoomOverlays.test.tsx`, `src/ui/case02/props/uiProps.test.tsx`, `src/ui/case02/Case02Room.test.tsx` *(delete legacy v1 combined room test superseded by the split suites)*
    - Work: Test `CaseSelect` (`case_01` + `case_02` `UNLOCKED`, `case_03` `LOCKED` -> `COMING_SOON`), `Case02Briefing`, `Case02Hud` (`data-compact`), all 6 `MargaretComputer` apps, all 5 `MargaretPhone` apps, `OBJ_01`–`OBJ_03` + `Case02Journal`, safe `X` focus & `Escape` vs `X` Pointer Lock contract, and `Property 7`–`Property 8`.
    - Exit check: `npx vitest --run src/ui/screens/CaseSelect.test.tsx src/ui/case02` → pass.
    - Handoff evidence: commit `case-02-ohio-study-room/2.3: HUD, Multi-App Desktop, Portrait Phone and overlay tests P7-P8`.
    - _Requirements: R5.1, R5.2, R5.3, R5.4, R6.1, R6.2, R6.3, R6.4, R6.5, R6.6, R6.7, R7.1, R7.2, R7.3, R7.4, R7.5, R9.2_

---

### C2R-M3 — SVG-Yarn Corkboard (`ACT2`), Seated `19:12`–`19:14` POV (`ACT3`) & *The Notebook* Debrief (`ACT4`)

- [ ] 3. Implement `Case02Board`, `Case02Act3`, and `Case02Debrief`
  - [ ] 3.1 Implement `Case02Board`, `Case02Act3`, and `Case02Debrief` (`1080×1920` Rule Card PNG + verified FTC link)
    - ID: `case-02-ohio-study-room/3.1`
    - Covers: `R8.1`–`R8.5`, `R9.1`, `R9.2`
    - Depends on: `2.2`
    - Owns: `src/ui/case02/Case02Board.tsx`, `src/ui/case02/Case02Act3.tsx`, `src/ui/case02/Case02Debrief.tsx`, `src/ui/case02/case02-board-debrief.css`, `src/ui/case02/index.ts`
    - Work:
      - `Case02Board.tsx`: Oak-framed linen corkboard with `H1`–`H3`, `E1`–`E6` pinned index cards, `<svg aria-hidden="true">` yarn connector paths, 3 Verdict buttons (`REFUTED`, `SUPPORTED`, `INSUFFICIENT`), `H2` `Earlier (19:14)` / `Later (19:22)` chronology slots, `H3` single-source callout (`"According to the announcement…"` / `"Theo thông báo…"`, `Return to dossier` + `Dismiss`), 5-step causal timeline, single-fire `Reconstruct`, and `X` close (`channel.pointerLock.request()`).
      - `Case02Act3.tsx`: Seated `19:12`–`19:14` POV screen with persistent `$48,500` historical-record disclaimer, player-paced `BEAT_1`/`BEAT_2`, zero-timer `DECISION` (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`), `OUTCOME` reaction + 1-sentence explanation + `Open The Notebook`, `data-attention="active" | "eased"`, and `Reduce effects` parity.
      - `Case02Debrief.tsx`: *The Notebook* spiral spread with `"Daniel — Westbridge Support"` and investigator inscription, Margaret & Emily lines, 3 structured summary rows, primary `19:14` choice recap, inline `19:14` alternative simulator separated under `data-testid="case02-debrief-historical-disclaimer"`, `1080×1920` PNG Rule Card download (`exportRuleCard`), verified FTC link (`https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams`, `target="_blank" rel="noopener noreferrer"`), live `VI`/`EN` switch, `Play Case #02 Again`, and `Back to the case board`.
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors.
    - Handoff evidence: commit `case-02-ohio-study-room/3.1: SVG-yarn corkboard, 19:12-19:14 POV and The Notebook debrief`.
    - _Requirements: R8.1, R8.2, R8.3, R8.4, R8.5, R9.1, R9.2_

  - [ ] 3.2 Write jsdom tests for `Case02Board`, `Case02Act3`, and `Case02Debrief`
    - ID: `case-02-ohio-study-room/3.2`
    - Covers: `R8.1`–`R8.5`, `R9.2`
    - Depends on: `3.1`
    - Owns: `src/ui/case02/Case02Board.test.tsx`, `src/ui/case02/Case02Act3Debrief.test.tsx`, `src/ui/case02/Case02BoardDebrief.test.tsx` *(delete legacy v1 combined board/debrief test superseded by the split suites)*
    - Work: Verify SVG yarn rendering, `H1` `REFUTED`, `H2` `SUPPORTED` + `19:14 -> 19:22` chronology rejection/acceptance, `H3` `SUPPORTED` single-source callout (`Return to dossier` + `Dismiss`, zero clue loss) and `INSUFFICIENT` solve, 5-step timeline & single-fire `Reconstruct`, `ACT3` zero-timer POV + `$48,500` disclaimer + `data-attention` easing, and `ACT4` *Notebook* note + inline preview isolation + `exportRuleCard` invocation + exact FTC URL/rel/target attributes + live `VI`/`EN`.
    - Exit check: `npx vitest --run src/ui/case02/Case02Board.test.tsx src/ui/case02/Case02Act3Debrief.test.tsx` → pass.
    - Handoff evidence: commit `case-02-ohio-study-room/3.2: corkboard, ACT3 POV and Notebook debrief component tests`.
    - _Requirements: R8.1, R8.2, R8.3, R8.4, R8.5, R9.2_

---

### C2R-M4 — `App.tsx` Bespoke Study Mounting, Asset Credits & Static Boundary Verification (`Property 9`)

- [ ] 4. Mount `MargaretStudyRoom` & dedicated Case #02 rig in `src/app/App.tsx` and verify source-tree boundaries
  - [ ] 4.1 Wire `Case02GameLayers` in `src/app/App.tsx`, update `CREDITS.md`, and add integration & boundary checks (`Property 9`)
    - ID: `case-02-ohio-study-room/4.1`
    - **Property 9: Source-Tree Static Boundary Invariants**
    - Covers: `R1.1`–`R1.7`, `R3.2`
    - Depends on: `1.3`, `2.3`, `3.2`
    - Owns: `src/app/App.tsx`, `src/app/case02.integration.test.tsx`, `src/world/assets/CREDITS.md`, `src/world/case02/index.ts`, `src/world/case02/Case02PresentProps.tsx` *(delete legacy v1 file)*, `src/world/case02/case02Blocks.ts` *(delete legacy v1 file)*, `src/world/case02/case02Blocks.test.ts` *(delete legacy v1 file)*
    - Work:
      - `src/app/App.tsx` + `src/world/case02/index.ts`: Update `Case02GameLayers` to report `CASE02_SPAWN_POINT` initially and mount `<Scene room={<MargaretStudyRoom />} slot={sceneSlot} ... />`, where `ACT1`/`ACT2` mounts `<Case02PresentScene />`, `<Case02PlayerRig />`, `<Case02Targeting />`, and `<Case02InteractionMarkers />`, and `ACT3`/`ACT4` mounts `<Case02FlashbackScene />` inside the same persistent `<Canvas>`, then remove legacy `Case02PresentProps.tsx`, `case02Blocks.ts`, and `case02Blocks.test.ts` and drop `Case02PresentProps` from `src/world/case02/index.ts`. Ensure Case #01's `GameLayers` remains 100% untouched.
      - `src/world/assets/CREDITS.md`: Append original-work credit bullets for `src/world/case02/{case02Layout,case02Textures,MargaretStudyRoom}.ts(x)` and `src/ui/case02/overlays/photos/MargaretEmilyPhotoArt.tsx` (zero external assets).
      - `src/app/case02.integration.test.tsx`: Verify full `START_MENU` (`EN` default) -> `CASE_SELECT` (`case_01` + `case_02` `UNLOCKED`) -> `Case02Briefing` -> `MargaretStudyRoom` (`<Room />` never mounted for Case #02) -> `ACT1`–`ACT4` -> `CASE_SELECT` (`case_03` `COMING_SOON`), Case #01 non-regression, and `Property 9` static source checks (`selectors-only`, `pointerLock.clickSites`, `noRaycast` on all Case #02 meshes, zero edits to protected Case #01 files).
    - Exit check: `npx vitest --run src/app/case02.integration.test.tsx src/ui/selectors-only.test.ts src/interaction/pointerLock.clickSites.test.ts src/app/boundaries.test.ts` → pass; `npm.cmd run typecheck`, `npm.cmd run test -- --maxWorkers=2`, `npm.cmd run lint`, `npm.cmd run build` → all exit 0.
    - Handoff evidence: commit `case-02-ohio-study-room/4.1: mount MargaretStudyRoom in App.tsx and verify Property 9 boundaries`.
    - _Requirements: R1.1, R1.2, R1.3, R1.4, R1.5, R1.6, R1.7, R3.2_

---

### C2R-M5 — Headless Zero-OS-Mouse-Lock Playwright Harness & End-to-End Journeys (`Property 10`)

- [ ] 5. Implement `virtualPointerLock.ts` and headless Case #02 E2E & readability journeys
  - [ ] 5.1 Implement `tests/e2e/helpers/virtualPointerLock.ts` and unit/property test (`Property 10`)
    - ID: `case-02-ohio-study-room/5.1`
    - **Property 10: Virtual Pointer Lock Harness Fidelity**
    - Covers: `R10.1`–`R10.5`
    - Depends on: `4.1`
    - Owns: `tests/e2e/helpers/virtualPointerLock.ts`, `src/interaction/virtualPointerLock.test.ts`
    - Work: Implement `installVirtualPointerLock(page)`, `dispatchVirtualLook(page, dx, dy)`, and `registerVirtualPointerLockCleanup(getPage)` using `page.addInitScript` with zero native `requestPointerLock` calls and zero production `src/**` test hooks. Verify `Property 10` in jsdom (`virtualPointerLock.test.ts`: connected target grant -> `pointerlockchange`, disconnected target -> `pointerlockerror`, `exitPointerLock` & `Escape` release, native `requestPointerLock` spy call count === `0`).
    - Exit check: `npx vitest --run src/interaction/virtualPointerLock.test.ts` → pass.
    - Handoff evidence: commit `case-02-ohio-study-room/5.1: add virtualPointerLock helper and Property 10 verification`.
    - _Requirements: R10.1, R10.2, R10.3, R10.4, R10.5_

  - [ ] 5.2 Author headless `tests/e2e/case-02-the-other-end.spec.ts` and run full repository gate checkpoint
    - ID: `case-02-ohio-study-room/5.2`
    - Covers: `R9.1`, `R9.2`, `R10.1`–`R10.6`
    - Depends on: `5.1`
    - Owns: `tests/e2e/case-02-the-other-end.spec.ts`
    - Work:
      - Author headless Playwright journeys using `installVirtualPointerLock(page)` and `registerVirtualPointerLockCleanup`:
        1. Full English (`EN` default) walked investigation & completion journey (`START_MENU` -> `CASE_SELECT` -> `Case02Briefing` -> walked `OBJ_01`–`OBJ_06` in `MargaretStudyRoom`, compact HUD toggle, Multi-App Desktop `E1`/`E2`/`E4`/`E6` + simulated badges + read-only context check, Portrait 5-App Phone `E3` `19:14` `26m 18s` -> `ACT2` `H3` single-source callout + `H1`/`H2`/`H3` solve + 5-step timeline + `Reconstruct` -> `ACT3` `19:12`–`19:14` POV + `$48,500` disclaimer + `Reduce effects` -> `ACT4` *The Notebook* + inline `19:14` preview + `1080×1920` PNG Rule Card download + FTC link check + `Back to the case board` unlocking `case_03` `COMING_SOON`).
        2. Vietnamese (`VI`) live-toggle & readability audit at both `1280×720` and `1920×1080` (`data-evidence` `font-size >= 16px`, luminance contrast `>= 4.5:1`, zero horizontal overflow, zero unexpected network requests).
    - Exit check: `npm.cmd run typecheck` → exit 0; `npm.cmd run lint` → 0 errors; `npm.cmd run test -- --maxWorkers=2` → 100% pass; `npm.cmd run build` → exit 0; `npm.cmd run test:e2e -- tests/e2e/case-02-the-other-end.spec.ts --project=chromium-headless` → pass (zero `--headed`, zero native OS pointer lock).
    - Handoff evidence: commit `case-02-ohio-study-room/5.2: headless zero-OS-mouse-lock Case #02 E2E and readability journeys` with full handoff note.
    - _Requirements: R9.1, R9.2, R10.1, R10.2, R10.3, R10.4, R10.5, R10.6_
