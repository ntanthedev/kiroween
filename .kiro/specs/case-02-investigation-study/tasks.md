# Implementation Plan: `case-02-investigation-study`

## Overview

This plan implements the 3D Craftsman Study-Parlor (`src/world/case02/`), the isolated Investigator Brass Penlight channel (`src/interaction/case02PenlightState.ts`), the five psychological cyber-intrusion scares (`C2_SCARE_01`–`C2_SCARE_05`), the Compact Mission HUD and five interactive forensic overlays (`src/ui/case02/`), the 3-verdict SVG-yarn Hypothesis Corkboard (`ACT2`), `Case02GameLayers` isolation in `src/app/App.tsx`, and the headless zero-OS-mouse-lock Playwright suite (`tests/e2e/helpers/virtualPointerLock.ts`, `tests/e2e/case-02-study-*.spec.ts`), following the approved `design.md`.

Work is organized into **five playable milestones** (`C2I-M1` through `C2I-M5`), each ending at a verified checkpoint:

- **`C2I-M1` — 3D Study Blockout, Brass Penlight, & Scare Core** (Checkpoint 4): Node-verified `7.6 m × 8.4 m × 3.05 m` layout, 10 disjoint colliders, 23 occluders, 6 walked poses, `case02PenlightState.ts`, `case02PenlightMath.ts`, `case02ScarePlayback.ts`, `<MargaretStudyRoom />`, `<Case02PresentScene />` (constant 6-light budget), `<Case02PlayerRig />`, `<Case02Targeting />`, `<Case02InteractionMarkers />`, `<InvestigatorPenlightRig />`, `<Case02Scares />`, and Properties `P1`–`P8`.
- **`C2I-M2` — Briefing, Compact Mission HUD, & Physical Props (`OBJ_01`–`OBJ_03`)** (Checkpoint 6): Dual-case `<CaseSelect />`, `<Case02Briefing />`, `<Case02Hud />` (`data-compact`, `F: Penlight` pill, `Case02LabelBar`, `Case02ClueNotice`, `Case02HintPanel`), `useCase02RoomKeys.ts`, `<Case02Journal />`, `<NotebookCloseup />` (`OBJ_01`), `<DocumentForensicsLighttable />` + `<InvoicesOverlay />` (`OBJ_02` -> `E5`), and non-gating `<MantelKeepsakeOverlay />` (`OBJ_03`).
- **`C2I-M3` — Digital Forensics Suite (`OBJ_04` Windows 11 PC & `OBJ_05` Portrait Phone)** (Checkpoint 8): Modular `BrowserDevToolsInspector` (`E1` + `C2_SCARE_01`), `TimelineSyncComparator` (`E2` & `E4` + `C2_SCARE_02` Privacy Curtain Replay), `SourceDiffTracer` (`E6`), `<MargaretComputer />` Windows 11 shell + context apps, and `<MargaretPhone />` (unlocked 5-app phone + `CrossMatchWidget` `E3`).
- **`C2I-M4` — `ACT2` 3-Verdict Corkboard, `App.tsx` Isolation Wiring, & Properties `P9`–`P16`** (Checkpoint 11): `<Case02Board />` (SVG catenary yarn, `H2` chronology, `H3` single-source highlight + `C2_SCARE_05` yarn snap, 5-step timeline, `Reconstruct`), `src/app/App.tsx` `Case02GameLayers` + `Case02RoomSession` (`ACT3_Handoff`), legacy v1 cleanup, and Properties `P9`–`P16`.
- **`C2I-M5` — Headless `virtualPointerLock.ts` & Full Playwright Acceptance Suite** (Checkpoint 13): `tests/e2e/helpers/virtualPointerLock.ts` (`page.addInitScript` zero-OS-mouse-lock harness) and the three headless E2E spec suites (`1280 × 720` & `1920 × 1080`).

### Conventions for Every Task (`AGENTS.md`)

- **Base:** `Base: 701ab88` plus the merged Case #02 4-spec docs commit and every task listed in **Depends on** (cross-spec prerequisites use `case-02-the-other-end/<id>`, `case-02-environment-art/<id>`, or `case-02-rewind-and-notebook/<id>`).
- **Branch and worktree (`AGENTS.md`):**
  ```sh
  git worktree add -b task/case-02-investigation-study-<id> ../kiroween-c2i-<id> <BASE>
  ```
  (Or execute sequentially on the unified `task/case-02-the-other-end` branch when coordinated by the integrator.) One writer per branch; edit **only** paths listed in **Owns**.
- **Windows PowerShell note:** `.ps1` shims may be blocked by execution policy; always run `npm.cmd` and `npx.cmd` (`npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test -- --maxWorkers=2`, `npm.cmd run build`).
- **Strict Zero-Touch Case #01 Guarantee (`R1.6`):** No task in this spec edits `src/engine/*.ts` (Case #01), `src/cases/{case-01,schema,validate,crossref}.ts`, `src/locales/{vi,en}.ts`, `src/world/room/**`, `src/world/art/**`, `src/world/scares/**`, `src/world/flashback/**`, `src/world/FlashlightRig.tsx`, `src/world/flashlightMath.ts`, `src/world/PlayerRig.tsx`, `src/world/Targeting.tsx`, `src/interaction/flashlightState.ts`, `src/ui/hud/Hud.tsx`, `src/ui/screens/StartMenu.tsx`, Case #01 overlays, or Case #01 specs.
- **Boundaries & Static Gates (`R2.3`–`R2.8`):**
  - `src/world/case02/**` imports zero `src/ui`, `src/app`, `src/cases`, or `src/locales` modules (`worldBoundary`) and bakes zero text/glyphs into 3D geometry.
  - `src/ui/case02/**` imports zero `src/world` or `src/app` modules (`uiBoundary`).
  - Zero `.run` or `['run']` property accesses anywhere (`src/ui/selectors-only.test.ts`).
  - Zero unauthorized `pointerLock.request(` or `requestPointerLock` calls (`src/interaction/pointerLock.clickSites.test.ts`).
- **Mandatory Zero-OS-Mouse-Lock Rule (`R17.1`–`R17.3`):** NEVER pass `--headed`, NEVER set `headless: false`, and NEVER invoke native Win32 cursor lock. Every Playwright run uses `--project=chromium-headless` with `installVirtualPointerLock(page)` from `tests/e2e/helpers/virtualPointerLock.ts`, and adds **zero** test hooks to `src/**`.
- **Property tests:** One file per property under `src/world/case02/props/` or `src/ui/case02/props/`, using `test.prop` from `@fast-check/vitest` with `numRuns >= 100`, tagged `// Feature: case-02-investigation-study, Property N: <title>`.
- **Handoff note (`AGENTS.md`):**
  ```text
  Task: case-02-investigation-study/<id>   Base: <sha>   Head: <sha>
  Files: <changed files, all inside Owns>
  Commands: <command> -> <actual result>
  Try it: <steps to play or verify>
  Open: <one remaining risk or question>
  ```

---

## Tasks

### `C2I-M1` — 3D Study Blockout, Brass Penlight, & Scare Core

- [x] 1. Build pure 3-Zone Study layout, penlight channel/math, and scare keyframe engine
  - Parallel: `1.1`, `1.2`, and `1.3` own completely disjoint files and run in parallel in Wave 0.
  - [x] 1.1 Implement `case02Layout.ts`, `case02StudyBlocks.ts`, and Node geometry/walk/frustum tests
    - ID: `case-02-investigation-study/1.1`
    - Covers: `R5.1`–`R5.7`, `R6.3`, `R6.4`, `R7.6`, `R7.8`; design §1 "Canonical 3-Zone Room Layout", `DD-2`, `DD-3`
    - Depends on: `case-02-the-other-end/1.1`
    - Owns: `src/world/case02/case02Layout.ts`, `src/world/case02/case02StudyBlocks.ts`, `src/world/case02/case02Layout.test.ts`, `src/world/case02/case02SpawnWalk.test.ts`, `src/world/case02/case02StudyBlocks.test.ts`
    - Work:
      - Author `case02Layout.ts` (pure TS, zero React/Three imports) with `CASE02_ROOM_BOUNDS` (`[-3.80, 3.80] × [-4.20, 4.20]`), `CASE02_ROOM_HEIGHT = 3.05`, `CASE02_ENTRY_START`, `CASE02_SPAWN_POINT`, `CASE02_DOOR`, `CASE02_BAY_WINDOW`, the 10 named `Rect2` furniture colliders (`FOYER_HALL_TREE_BOX` through `SE_WINGBACK_CHAIR_BOX`), `CASE02_COLLISION_SET` (`{ bounds: CASE02_ROOM_BOUNDS, boxes }`), `CASE02_OBJ_ANCHORS` (`OBJ_01`–`OBJ_06`), all 23 `CASE02_OCCLUDERS`, `CASE02_WALKED_POSES`, `CASE02_DESK_ANCHOR`, and `CASE02_SEAT_FRAMINGS`.
      - Author `case02StudyBlocks.ts` deriving pure architectural wall, shaker wainscot, coffered ceiling beam, 3-panel North Bay Alcove, doorway, and furniture placeholder descriptors from `case02Layout.ts`.
      - Author `case02Layout.test.ts` & `case02SpawnWalk.test.ts` verifying: 0 collider overlaps, `>= 1.25 m` inter-zone walkways, `ENTRY_START` & `SPAWN_POINT` clear of colliders, Spawn & Seat frustum NDC inside `[-1, 1]²`, 0 anchor-occluder intersections, all 6 multi-leg walked poses at `60 Hz` and `30 Hz` (`posDiff <= 1e-6 m`, `sphereDist <= 2.0 m`, `perp <= 0.40 m`, `hasLineOfSight === true`, `pickTarget === id`), and the straight `KeyW` en-route `OBJ_01` window (`z ∈ [0.18, -1.12]`).
    - Exit check: `npx.cmd vitest --run src/world/case02/case02Layout.test.ts src/world/case02/case02SpawnWalk.test.ts src/world/case02/case02StudyBlocks.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/1.1: canonical 7.6x8.4m study layout and walked pose tests`. Try it: perturb `STUDY_DESK_BOX.maxZ` locally and confirm `case02SpawnWalk.test.ts` fails, then revert. Open: none expected.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.3, 6.4, 7.6, 7.8_

  - [x] 1.2 Implement `case02PenlightState.ts` and `case02PenlightMath.ts` with unit tests
    - ID: `case-02-investigation-study/1.2`
    - Covers: `R2.5`, `R8.1`, `R8.3`, `R8.4`, `R8.6`; design §2 "Investigator Brass Penlight", `DD-4`, `DD-5`
    - Depends on: none
    - Owns: `src/interaction/case02PenlightState.ts`, `src/interaction/case02PenlightState.test.ts`, `src/world/case02/case02PenlightMath.ts`, `src/world/case02/case02PenlightMath.test.ts`
    - Work:
      - Implement plain-TS `case02PenlightState.ts` (`getCase02PenlightOn`, `setCase02PenlightOn`, `toggleCase02Penlight`, `resetCase02Penlight`, `subscribeCase02Penlight`, default `true`), obeying `interactionBoundary` and never touching `flashlightState.ts`.
      - Implement pure `case02PenlightMath.ts` (`PENLIGHT_COLOR = '#ffebd0'`, `PENLIGHT_SPOT_INTENSITY = 22`, `PENLIGHT_DISTANCE = 9.5`, `PENLIGHT_ANGLE = 0.48`, `PENLIGHT_PENUMBRA = 0.68`, `PENLIGHT_DECAY = 1.55`, `computePenlightWorldPose`, `computePenlightSway`, `computePenlightIntensity`).
      - Unit-test listener deduplication, `Object.is` no-op guard, isolation from `flashlightState.ts`, emitter offset `< 0.30 m`, `intensity = 0` when OFF, and `ZERO_SWAY` when `freezeOrReduced === true`.
    - Exit check: `npx.cmd vitest --run src/interaction/case02PenlightState.test.ts src/world/case02/case02PenlightMath.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/1.2: isolated Case 02 penlight store and aiming math`. Try it: run both Vitest files. Open: none expected.
    - _Requirements: 2.5, 8.1, 8.3, 8.4, 8.6_

  - [x] 1.3 Implement `case02ScarePlayback.ts` and `src/world/case02/sound.ts` with unit tests
    - ID: `case-02-investigation-study/1.3`
    - Covers: `R1.4`, `R3.4`–`R3.6`, `R9.1`–`R9.9`; design §3 "Five Psychological Cyber-Intrusion Scares", `DD-6`, `DD-7`
    - Depends on: `case-02-the-other-end/1.2` (`Case02Event` with `C2_SCARE_01`–`06`)
    - Owns: `src/world/case02/sound.ts`, `src/world/case02/case02ScarePlayback.ts`, `src/world/case02/case02ScarePlayback.test.ts`
    - Work:
      - Define `Case02WorldSoundCue` (`'penlightClick' | 'webcamRelayClick' | 'privacyCurtainSeek' | 'deadAirDisconnect' | 'windowSashRattle' | 'transformerArcChime' | 'yarnSnap'`, shared 1-to-1 with `src/app/case02Sound.ts`), `Case02WorldSound`, and `NOOP_CASE02_WORLD_SOUND` in `src/world/case02/sound.ts`.
      - Implement `case02ScarePlayback.ts` (`FULL` & `REDUCED` plans for `C2_SCARE_01`–`C2_SCARE_05`, `C2_SCARE_06` ignored, `sampleCase02Track`, `advanceScareClock` freezing while `pauseOpen === true`, `createCase02ScarePlayback` with `EventId` deduplication and stale-`runId` timer drop, and shared `case02ScareSignals`).
      - Unit-test all 5 scares in `FULL` and `REDUCED` modes, `<= 3` flashes/sec, `>= 500 ms` reduced ramps, `pauseOpen` clock freeze/resume, duplicate `EventId` ignore, `C2_SCARE_06` ignore, and stale-`runId` delayed sound cancellation.
    - Exit check: `npx.cmd vitest --run src/world/case02/case02ScarePlayback.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/1.3: pure cyber-intrusion scare playback and sound port`. Try it: run `case02ScarePlayback.test.ts`. Open: none expected.
    - _Requirements: 1.4, 3.4, 3.5, 3.6, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9_

- [x] 2. Build R3F 3D Study Room, Constant 6-Light Scene, Rig, Penlight, & Scare Components
  - Parallel: `2.1` and `2.2` run in parallel in Wave 1 alongside Property tasks `3.1`–`3.8`; `2.3` updates the barrel in Wave 2.
  - [x] 2.1 Build `MargaretStudyRoom.tsx`, `Case02PresentScene.tsx`, and `Case02InteractionMarkers.tsx`
    - ID: `case-02-investigation-study/2.1`
    - Covers: `R1.6`, `R2.3`, `R5.8`, `R7.7`, `R8.5`; design §2 "Constant 6-Light WebGL Shader Budget", §4, `DD-1`, `DD-16`
    - Depends on: `1.1`, `1.3`
    - Owns: `src/world/case02/MargaretStudyRoom.tsx`, `src/world/case02/Case02PresentScene.tsx`, `src/world/case02/Case02InteractionMarkers.tsx`, `src/world/case02/Case02LightBudget.test.ts`
    - Work:
      - Build `<MargaretStudyRoom />` rendering the static `7.6 m × 8.4 m × 3.05 m` Craftsman 3-Zone shell from `case02StudyBlocks.ts` (all meshes `raycast={noRaycast}`; ready to bind `case02Textures.ts` from `case-02-environment-art`).
      - Build `<Case02PresentScene />` mounting exactly `1` `AmbientLight` (`ambient-study`) and `4` `PointLight`s (`point-bankers-desk`, `point-hearth-embers`, `point-parlor-lamp`, `point-bay-storm`, all `castShadow={false}`), modulating `point-bankers-desk` (`C2_SCARE_02`) and `point-bay-storm` (`C2_SCARE_04`) from `case02ScareSignals`, and fading lights over `600 ms` on `lighting="dark"` when `reduceEffects` is on (`!pauseOpen`). Render clean primitive silhouettes for the 10 furnishings and `OBJ_01`–`OBJ_06` anchors until `case-02-environment-art` props wire in.
      - Build `<Case02InteractionMarkers />` rendering an amber-brass focus halo around `channel.target` (`raycast={noRaycast}`).
      - Add `Case02LightBudget.test.ts` asserting the declared room light descriptor table equals `1 AmbientLight + 4 PointLights` (`castShadow: false`).
    - Exit check: `npx.cmd vitest --run src/world/case02/Case02LightBudget.test.ts src/ui/selectors-only.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/2.1: MargaretStudyRoom, 5-room-light Case02PresentScene and markers`. Try it: run `Case02LightBudget.test.ts`. Open: `case-02-environment-art` binds PBR textures and parametric props into these exact mounts.
    - _Requirements: 1.6, 2.3, 5.8, 7.7, 8.5_

  - [x] 2.2 Build `Case02PlayerRig.tsx`, `Case02Targeting.tsx`, `InvestigatorPenlightRig.tsx`, and `Case02Scares.tsx`
    - ID: `case-02-investigation-study/2.2`
    - Covers: `R1.5`, `R1.6`, `R3.2`, `R3.6`, `R6.1`–`R6.8`, `R7.6`, `R8.2`–`R8.6`, `R9.1`–`R9.11`; design §2–§4
    - Depends on: `1.1`, `1.2`, `1.3`
    - Owns: `src/world/case02/Case02PlayerRig.tsx`, `src/world/case02/Case02PlayerRig.test.ts`, `src/world/case02/Case02Targeting.tsx`, `src/world/case02/InvestigatorPenlightRig.tsx`, `src/world/case02/Case02Scares.tsx`
    - Work:
      - Implement `Case02PlayerRig` (`createCase02RigState`, `stepCase02PlayerRig`, `1500 ms` `CASE02_ENTRY_START -> CASE02_SPAWN_POINT` glide setting `transitionPlaying`, `resolveMove` against `CASE02_COLLISION_SET`, `ACT1 <-> ACT2` pose keep, stops writing in `ACT3`/`ACT4`, `100 ms` `onPose` throttle). Unit-test `stepCase02PlayerRig` in Node.
      - Implement `Case02Targeting` running `pickTarget` against `CASE02_OBJ_ANCHORS`, `CASE02_PLACED_POINTS`, and `CASE02_OCCLUDERS` only while `pointerLock === 'locked'` and `inputMode === 'room'`.
      - Implement `InvestigatorPenlightRig` (`KeyF` toggle in `Controls_Active`, `onRunReset -> resetCase02Penlight()`, bottom-right brushed-brass penlight + trench-coat cuff viewmodel with `raycast={noRaycast}`, and `1` permanently mounted shadowless `SpotLight` setting `intensity = 0` when OFF).
      - Implement `Case02Scares` subscribing to `case02Store.subscribeEvents`, advancing via `advanceScareClock` (`!pauseOpen`), writing `case02ScareSignals`, rendering the `C2_SCARE_04` wet bay-glass chair silhouette mesh (`meshBasicMaterial`, `0` lights, `raycast={noRaycast}`), and reporting `onScarePlayed`.
    - Exit check: `npx.cmd vitest --run src/world/case02/Case02PlayerRig.test.ts src/ui/selectors-only.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/2.2: Case02PlayerRig, Case02Targeting, InvestigatorPenlightRig and Case02Scares`. Try it: run `Case02PlayerRig.test.ts`. Open: none expected.
    - _Requirements: 1.5, 1.6, 3.2, 3.6, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 7.6, 8.2, 8.3, 8.4, 8.5, 8.6, 9.1, 9.5, 9.9, 9.10, 9.11_

  - [x] 2.3 Update `src/world/case02/index.ts` barrel while preserving temporary `Case02PresentProps` compatibility
    - ID: `case-02-investigation-study/2.3`
    - Covers: intermediate build compatibility until `9.2` swaps `App.tsx`
    - Depends on: `2.1`, `2.2`
    - Owns: `src/world/case02/index.ts`
    - Work: Export `MargaretStudyRoom`, `Case02PresentScene`, `Case02PlayerRig`, `Case02Targeting`, `Case02InteractionMarkers`, `InvestigatorPenlightRig`, `Case02Scares`, `case02Layout` constants, and `Case02WorldSound` types, while **retaining** `Case02PresentProps` and `Case02FlashbackScene` re-exports so untouched `src/app/App.tsx` compiles cleanly until Task `9.2`.
    - Exit check: `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test -- --maxWorkers=2 --exclude src/ui/case02/Case02Room.test.tsx --exclude src/ui/case02/Case02BoardDebrief.test.tsx --exclude src/app/case02.integration.test.tsx` *(legacy v1 suites migrated in `7.6`, `9.1`, and `9.2`)*, `npm.cmd run build` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/2.3: export Case 02 3D study modules from barrel`. Try it: `npm.cmd run build`. Open: `Case02PresentProps` deleted in `9.2`.
    - _Requirements: 1.6, 2.3_

- [x] 3. Author Atomic Property Tests `Property 1`–`Property 8` for Study Geometry, Penlight, & Scares
  - Parallel: `3.1`–`3.8` each own one dedicated `.test.ts` file under `src/world/case02/props/` and run in parallel in Wave 1.
  - [x] 3.1 Write property test `p1-study-walk-bounds.test.ts`
    - ID: `case-02-investigation-study/3.1`
    - **Property 1: Movement never leaves the `7.6 m × 8.4 m` Study-Parlor or enters any of the 10 Furniture Colliders**
    - **Validates: Requirements 5.1, 5.3, 6.3, 6.4**
    - Depends on: `1.1`
    - Owns: `src/world/case02/props/p1-study-walk-bounds.test.ts`
    - Work: Generate arbitrary WASD key sets, yaws in `[0, 360)`, `deltaSec ∈ (0, 0.1]`, and valid start positions; assert `resolveMove` stays inside `CASE02_ROOM_BOUNDS` and outside all 10 `CASE02_COLLISION_SET` boxes (`numRuns >= 100`).
    - Exit check: `npx.cmd vitest --run src/world/case02/props/p1-study-walk-bounds.test.ts` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/3.1: property P1 study walk bounds`.
    - _Requirements: 5.1, 5.3, 6.3, 6.4_

  - [x] 3.2 Write property test `p2-study-diagonal-speed.test.ts`
    - ID: `case-02-investigation-study/3.2`
    - **Property 2: Frame-rate-independent and normalized diagonal walking speed in Margaret's study**
    - **Validates: Requirements 6.3, 6.4**
    - Depends on: `1.1`
    - Owns: `src/world/case02/props/p2-study-diagonal-speed.test.ts`
    - Work: Compare unobstructed straight vs two-key diagonal steps across arbitrary `deltaSec` subdivisions (`numRuns >= 100`).
    - Exit check: `npx.cmd vitest --run src/world/case02/props/p2-study-diagonal-speed.test.ts` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/3.2: property P2 normalized diagonal speed`.
    - _Requirements: 6.3, 6.4_

  - [x] 3.3 Write property test `p3-study-walked-sightlines.test.ts`
    - ID: `case-02-investigation-study/3.3`
    - **Property 3: All 10 `CASE02_COLLISION_SET` AABBs are pairwise disjoint with `>= 1.25 m` inter-zone walkways, and all 6 anchors have unobstructed walked sightlines**
    - **Validates: Requirements 5.3, 5.4, 5.6, 7.6, 7.8**
    - Depends on: `1.1`
    - Owns: `src/world/case02/props/p3-study-walked-sightlines.test.ts`
    - Work: Step all 6 `CASE02_WALKED_POSES` across generated frame rates `hz ∈ [20, 144]` and small aim perturbations within the `0.40 m` sphere; assert `pickTarget === id` and `hasLineOfSight === true` (`numRuns >= 100`).
    - Exit check: `npx.cmd vitest --run src/world/case02/props/p3-study-walked-sightlines.test.ts` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/3.3: property P3 walked sightlines across frame rates`.
    - _Requirements: 5.3, 5.4, 5.6, 7.6, 7.8_

  - [x] 3.4 Write property test `p4-penlight-isolation.test.ts`
    - ID: `case-02-investigation-study/3.4`
    - **Property 4: Investigator Penlight channel isolation from Case #01 `flashlightState`**
    - **Validates: Requirements 1.6, 8.1, 8.2**
    - Depends on: `1.2`
    - Owns: `src/world/case02/props/p4-penlight-isolation.test.ts`
    - Work: Interleave arbitrary Case #01 flashlight operations and Case #02 penlight operations; assert zero cross-state mutation or cross-listener firing (`numRuns >= 100`).
    - Exit check: `npx.cmd vitest --run src/world/case02/props/p4-penlight-isolation.test.ts` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/3.4: property P4 penlight channel isolation`.
    - _Requirements: 1.6, 8.1, 8.2_

  - [x] 3.5 Write property test `p5-penlight-pose-sway.test.ts`
    - ID: `case-02-investigation-study/3.5`
    - **Property 5: Penlight world-pose offset bound and zero-sway under `reduceEffects` or `pauseOpen`**
    - **Validates: Requirements 8.3, 8.4, 8.6**
    - Depends on: `1.2`
    - Owns: `src/world/case02/props/p5-penlight-pose-sway.test.ts`
    - Work: Generate camera poses, unit quaternions, elapsed times, and velocities; assert emitter distance `< 0.30 m`, `spotIntensity === 0` when OFF, and exact `ZERO_SWAY` when `freezeOrReduced` is `true` (`numRuns >= 100`).
    - Exit check: `npx.cmd vitest --run src/world/case02/props/p5-penlight-pose-sway.test.ts` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/3.5: property P5 penlight pose and sway bounds`.
    - _Requirements: 8.3, 8.4, 8.6_

  - [x] 3.6 Write property test `p6-scare-once-stale-guard.test.ts`
    - ID: `case-02-investigation-study/3.6`
    - **Property 6: Once-per-`EventId` scare playback and stale-`runId` discard (`C2_SCARE_01`–`C2_SCARE_05`)**
    - **Validates: Requirements 1.4, 3.4, 3.5, 3.6, 9.1**
    - Depends on: `1.3`
    - Owns: `src/world/case02/props/p6-scare-once-stale-guard.test.ts`
    - Work: Generate arbitrary interleavings of `Case02Event`s (`C2_SCARE_01`–`06`, duplicates, stale `runId`s) and Restarts against `createCase02ScarePlayback` with a fake scheduler (`numRuns >= 100`).
    - Exit check: `npx.cmd vitest --run src/world/case02/props/p6-scare-once-stale-guard.test.ts` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/3.6: property P6 once-per-event scare playback`.
    - _Requirements: 1.4, 3.4, 3.5, 3.6, 9.1_

  - [x] 3.7 Write property test `p7-scare-flash-ceiling.test.ts`
    - ID: `case-02-investigation-study/3.7`
    - **Property 7: Scare flash-rate ceiling (`<= 3` flashes/sec) and `reduceEffects` smooth-ramp guarantee (`>= 500 ms`)**
    - **Validates: Requirements 9.7, 9.8**
    - Depends on: `1.3`
    - Owns: `src/world/case02/props/p7-scare-flash-ceiling.test.ts`
    - Work: Sample random `1000 ms` windows `[t, t + 1000]` across all 5 scare plans (and multi-scare superpositions); assert `<= 3` rises in `FULL` and `0` rises + `>= 500 ms` ramps in `REDUCED` (`numRuns >= 100`).
    - Exit check: `npx.cmd vitest --run src/world/case02/props/p7-scare-flash-ceiling.test.ts` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/3.7: property P7 flash ceiling and reduced ramps`.
    - _Requirements: 9.7, 9.8_

  - [x] 3.8 Write property test `p8-scare-pause-freeze.test.ts`
    - ID: `case-02-investigation-study/3.8`
    - **Property 8: `pauseOpen` freezes `advanceScareClock` with zero drift on resume**
    - **Validates: Requirements 9.9, 15.2**
    - Depends on: `1.3`
    - Owns: `src/world/case02/props/p8-scare-pause-freeze.test.ts`
    - Work: Generate sequences of `(deltaSec, pauseOpen)` pairs; assert accumulated clock time equals the unpaused sum and sampled track values match bit-for-bit (`numRuns >= 100`).
    - Exit check: `npx.cmd vitest --run src/world/case02/props/p8-scare-pause-freeze.test.ts` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/3.8: property P8 pauseOpen scare clock freeze`.
    - _Requirements: 9.9, 15.2_

- [x] 4. Checkpoint `C2I-M1` — 3D Study Blockout, Penlight, & Scare Core Verified
  - ID: `case-02-investigation-study/4` · Depends on: `1.1`–`1.3`, `2.1`–`2.3`, `3.1`–`3.8` · Owns: no files
  - Exit check: `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test -- --maxWorkers=2 --exclude src/ui/case02/Case02Room.test.tsx --exclude src/ui/case02/Case02BoardDebrief.test.tsx --exclude src/app/case02.integration.test.tsx` *(legacy v1 suites migrated in `7.6`, `9.1`, and `9.2`)*, `npm.cmd run build` -> all exit 0.

---

### `C2I-M2` — Briefing, Compact Mission HUD, & Physical Props (`OBJ_01`–`OBJ_03`)

- [x] 5. Build Upgraded `Case02Briefing`, `Case02Hud` (`data-compact` + Penlight Pill), Key Router, & Physical Prop Overlays
  - Parallel: `5.1`, `5.2`, `5.3`, and `5.4` own disjoint files and run in parallel in Wave 4 (`5.5` wires `Case02OverlayLayer` in Wave 5).
  - [x] 5.1 Verify dual-case `CaseSelect.tsx` and upgrade `Case02Briefing.tsx` (`20:45` intake + Back to Board)
    - ID: `case-02-investigation-study/5.1`
    - Covers: `R4.1`–`R4.6`, `R15.5`, `R16.1`, `R16.2`; design §6.1
    - Depends on: `4`, `case-02-the-other-end/2.2`
    - Owns: `src/ui/screens/CaseSelect.tsx`, `src/ui/screens/CaseSelect.test.tsx`, `src/ui/case02/Case02Briefing.tsx`, `src/ui/case02/Case02Briefing.test.tsx`
    - Work:
      - Ensure `<CaseSelect store={store} case02Store={case02Store} />` exposes `case_01_dem_xe_so` and `case_02` as `'UNLOCKED'` and promotes `case_03` `'LOCKED' -> 'COMING_SOON'` when `case01Finished || case02Finished`, while keeping single-store `<CaseSelect store={store} />` behavior untouched (`R4.1`, `C2E-R4.4`).
      - Upgrade `<Case02Briefing />` with `OhioHouseMapArt` slot, `20:45` waveform (`reduceEffects` safe), Margaret & Emily caller badge, saved-dossier consent blockquote (`data-evidence`), `data-testid="case02-briefing-accept"` (focused on mount -> `acceptCase02()`), `data-testid="case02-briefing-back"` (click/`Escape` -> `exitCase02ToBoard()`), and `callRingWithRain` sound lifecycle.
    - Exit check: `npx.cmd vitest --run src/ui/screens/CaseSelect.test.tsx src/ui/case02/Case02Briefing.test.tsx` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/5.1: dual-case CaseSelect and Case02Briefing back-to-board`.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 15.5, 16.1, 16.2_

  - [x] 5.2 Upgrade `Case02Hud.tsx` (`data-compact`, `case02-hud-penlight`), `Case02LabelBar.tsx`, `Case02ClueNotice.tsx`, `Case02HintPanel.tsx`, and `useCase02RoomKeys.ts`
    - ID: `case-02-investigation-study/5.2`
    - Covers: `R7.1`–`R7.5`, `R7.7`, `R7.9`, `R8.7`, `R10.1`–`R10.8`; design §6.1, `DD-11`, `DD-13`
    - Depends on: `4`, `case-02-the-other-end/2.2`
    - Owns: `src/ui/case02/Case02Hud.tsx`, `src/ui/case02/Case02LabelBar.tsx`, `src/ui/case02/Case02ClueNotice.tsx`, `src/ui/case02/Case02HintPanel.tsx`, `src/ui/case02/useCase02RoomKeys.ts`, `src/ui/case02/Case02Hud.test.tsx`
    - Work:
      - Upgrade `<Case02Hud />` with `data-compact={overlay !== null || enginePhase === 'ACT2' ? 'true' : 'false'}` on `hud-top-left`, `data-testid="case02-hud-penlight"` (`data-on="true"|"false"`, subscribed to `case02PenlightState`), localized bottom shortcut bar via `t()`, `<ClickToContinue store={bridgeStore} channel={channel} ... />`, uncovered `clue-counter` / `Clue_Notice` / `hud-pause`, updated `OBJ_01`–`OBJ_06` rows in `Case02LabelBar` (`OBJ_03` = Fireplace Mantel), once-per-`EventId` `Case02ClueNotice`, and `Case02HintPanel`.
      - Verify `useCase02RoomKeys.ts` maps `OBJ_01`–`OBJ_06` (`KeyE`), `Tab` (`Case02Journal`), `KeyQ` (`openCase02Board()`), `KeyH` (`requestCase02Hint()` in `'room'` and `'board'` only, ignored in `'overlay'`), and `Escape`.
    - Exit check: `npx.cmd vitest --run src/ui/case02/Case02Hud.test.tsx src/ui/selectors-only.test.ts src/interaction/pointerLock.clickSites.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/5.2: compact Case02Hud with penlight pill and room key routing`.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.7, 7.9, 8.7, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8_

  - [x] 5.3 Build `NotebookCloseup.tsx` (`OBJ_01`), `MantelKeepsakeOverlay.tsx` (`OBJ_03`), and `Case02Journal.tsx` (`Tab`)
    - ID: `case-02-investigation-study/5.3`
    - Covers: `R10.6`, `R11.1`, `R11.2`, `R11.5`, `R15.1`–`R15.5`; design §6.4, `DD-6`
    - Depends on: `4`, `case-02-the-other-end/2.2`
    - Owns: `src/ui/case02/overlays/NotebookCloseup.tsx`, `src/ui/case02/overlays/MantelKeepsakeOverlay.tsx`, `src/ui/case02/overlays/Case02Journal.tsx`, `src/ui/case02/NotebookMantelJournal.test.tsx`
    - Work:
      - `NotebookCloseup.tsx` (`OBJ_01`): spiral teacher's planner pages (`data-evidence`), `"Daniel — Westbridge Support — +1 (800) 555-0194 — 19:14"`, `data-testid="case02-obj01-check"` -> `checkNotebookEntry()`, live `E3` cross-match indicator from `getCase02InspectionMarks`, `X` button focused on open.
      - `MantelKeepsakeOverlay.tsx` (`OBJ_03`): `MargaretEmilyPortraitArt` + `RetirementPlaqueArt` (*`"34 Years — Maple Grove Elementary — Margaret Wilson"`*) + hearth note (`data-evidence`), dispatching **zero** actions (`R11.5`).
      - `Case02Journal.tsx`: `Tab`-opened `E1`–`E6` dossier journal with empty state and `X`/`Tab`/`Escape` close.
    - Exit check: `npx.cmd vitest --run src/ui/case02/NotebookMantelJournal.test.tsx src/ui/selectors-only.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/5.3: OBJ_01 planner, non-gating OBJ_03 mantel and Tab journal`.
    - _Requirements: 10.6, 11.1, 11.2, 11.5, 15.1, 15.2, 15.3, 15.4, 15.5_

  - [x] 5.4 Build `DocumentForensicsLighttable.tsx` and `InvoicesOverlay.tsx` (`OBJ_02` `$48,500` Wires -> `E5`)
    - ID: `case-02-investigation-study/5.4`
    - Covers: `R11.3`, `R11.4`, `R15.1`–`R15.5`, `R16.3`; design §6.4, `DD-11`
    - Depends on: `4`, `case-02-the-other-end/2.2`
    - Owns: `src/ui/case02/forensics/DocumentForensicsLighttable.tsx`, `src/ui/case02/overlays/InvoicesOverlay.tsx`, `src/ui/case02/InvoicesLighttable.test.tsx`
    - Work:
      - Build backlit `<DocumentForensicsLighttable />` (`data-testid="case02-obj02-lighttable"`) carrying `Simulated_Dossier_Badge` and aligning the generic unauthenticated `"Westbridge Support"` `$48,500.00 USD` invoice against County Bank Outgoing Wire #1 (`19:31` · `$24,000.00 USD`) and Wire #2 (`19:39` · `$24,500.00 USD`) (`data-evidence`).
      - Wire `data-testid="case02-obj02-verify"` in `InvoicesOverlay.tsx` to dispatch `inspectInvoices()` (`E5` + `C2_SCARE_04`), restoring `e5InvoicesMatched` on reopen via `getCase02InspectionMarks`.
    - Exit check: `npx.cmd vitest --run src/ui/case02/InvoicesLighttable.test.tsx src/ui/selectors-only.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/5.4: DocumentForensicsLighttable and OBJ_02 E5 verification`.
    - _Requirements: 11.3, 11.4, 15.1, 15.3, 15.4, 15.5, 16.3_

  - [x] 5.5 Update `Case02OverlayLayer.tsx` to mount `MantelKeepsakeOverlay` in `'CABINET'` and delete legacy `SessionLogShelf.tsx`
    - ID: `case-02-investigation-study/5.5`
    - Covers: `R7.9`, `R11.5`, `R15.2`; `DD-8`
    - Depends on: `5.3`, `5.4`
    - Owns: `src/ui/case02/Case02OverlayLayer.tsx`, `src/ui/case02/overlays/SessionLogShelf.tsx` *(delete)*
    - Work: Route `'CABINET'` (`OBJ_03`) to `<MantelKeepsakeOverlay />` inside `Case02OverlayLayer.tsx` and delete `src/ui/case02/overlays/SessionLogShelf.tsx` (session log inspection now lives in `MargaretComputer`'s `TimelineSyncComparator`).
    - Exit check: `npm.cmd run typecheck`, `npm.cmd run lint`, `npx.cmd vitest --run src/ui/selectors-only.test.ts` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/5.5: route OBJ_03 to MantelKeepsakeOverlay and remove legacy SessionLogShelf`.
    - _Requirements: 7.9, 11.5, 15.2_

- [x] 6. Checkpoint `C2I-M2` — Briefing, Compact HUD, & Physical Props Verified
  - ID: `case-02-investigation-study/6` · Depends on: `5.1`–`5.5` · Owns: no files
  - Exit check: `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0 (`Case02Room.test.tsx` updates in `7.6` once `OBJ_04`/`OBJ_05` land).

---

### `C2I-M3` — Digital Forensics Suite (`OBJ_04` Windows 11 PC & `OBJ_05` Portrait Phone)

- [x] 7. Build Modular Digital Forensic Tools (`E1`, `E2`, `E3`, `E4`, `E6`), `MargaretComputer`, & `MargaretPhone`
  - Parallel: `7.1`, `7.2`, `7.3`, and `7.5` own disjoint files and run in parallel in Wave 7; `7.4` composes `MargaretComputer.tsx` in Wave 8; `7.6` updates `Case02Room.test.tsx` in Wave 9.
  - [x] 7.1 Build `BrowserDevToolsInspector.tsx` (`E1` + Official Support Guide Tab)
    - ID: `case-02-investigation-study/7.1`
    - Covers: `R12.2`, `R12.3`, `R12.4` (Guide half), `R12.7`, `R15.5`, `R16.3`; design §6.2
    - Depends on: `6`
    - Owns: `src/ui/case02/forensics/BrowserDevToolsInspector.tsx`, `src/ui/case02/forensics/BrowserDevToolsInspector.test.tsx`
    - Work:
      - Render browser chrome with `Simulated_Dossier_Badge` (`data-testid="simulated-dossier-badge"`), Tab 1 (*Ohio Daily Digest* `https://ohiodailydigest.example/local/autumn-council-budget` with `OhioDigestPhotoArt` slot + `"CRITICAL SECURITY ALERT — CALL +1 (800) 555-0194"` modal, `data-testid="case02-e1-inspect-tab"` -> `inspectSavedAlertTab()`), and Tab 2 (*Bookmarked Official OS Support Guide*, `data-testid="case02-e2-check-guide"` -> `checkOfficialSupportGuide()`).
      - Implement `[Inspect Source / DevTools (F12)]` (`data-testid="case02-devtools-toggle"` + `F12` key listener) revealing `data-testid="case02-devtools-pane"` with clickable DOM anomalies `case02-dom-flag-origin` -> `flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN')` and `case02-dom-flag-trap` -> `flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP')` (non-anomalous DOM lines dispatch nothing). Read found flags from `getCase02InspectionMarks`.
    - Exit check: `npx.cmd vitest --run src/ui/case02/forensics/BrowserDevToolsInspector.test.tsx src/ui/selectors-only.test.ts` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/7.1: BrowserDevToolsInspector for E1 DOM anomalies and official guide`.
    - _Requirements: 12.2, 12.3, 12.4, 12.7, 15.5, 16.3_

  - [x] 7.2 Build `TimelineSyncComparator.tsx` (`E2` OS Security Log + `E4` `19:22:08` Session Audit & `C2_SCARE_02` Privacy Curtain Replay)
    - ID: `case-02-investigation-study/7.2`
    - Covers: `R9.3`, `R12.2`, `R12.4`, `R12.5`, `R12.7`, `R15.5`, `R15.6`, `R16.3`; design §6.2
    - Depends on: `6`
    - Owns: `src/ui/case02/forensics/TimelineSyncComparator.tsx`, `src/ui/case02/forensics/TimelineSyncComparator.test.tsx`
    - Work:
      - Left pane (*OS Event Viewer `19:00`–`19:30`*): `0` kernel/defender threats (`data-evidence`), `case02-e2-check-security` -> `checkOsSecurityLog()`, plus `case02-e2-sync-both` -> `compareSecurityAndGuide()`.
      - Right pane (*Remote Support Session Audit `#WB-8841`*): **`19:22:08`** inbound remote handshake (`8 min` after `19:14` call), `Privacy Curtain Mode: ENABLED 19:24–19:40`, background reads of `Retirement_403b.pdf` and `CountyBank_Wire.pdf`, `RemotePrivacyDiagramArt` slot, and `case02-e4-inspect-session` -> `inspectSessionLog()`.
      - Enact `C2_SCARE_02` Privacy Curtain Replay (`data-testid="case02-privacy-curtain-replay"`, `650 ms` `[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]` banner, `pointer-events: none`, `600 ms` steady tint under `reduceEffects`, restoring full `>= 4.5:1` contrast immediately on end).
    - Exit check: `npx.cmd vitest --run src/ui/case02/forensics/TimelineSyncComparator.test.tsx src/ui/selectors-only.test.ts` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/7.2: TimelineSyncComparator and C2_SCARE_02 Privacy Curtain replay`.
    - _Requirements: 9.3, 12.2, 12.4, 12.5, 12.7, 15.5, 15.6, 16.3_

  - [x] 7.3 Build `SourceDiffTracer.tsx` (`E6` Shared Press-Release Clause + Dissolved Same-Name Registry)
    - ID: `case-02-investigation-study/7.3`
    - Covers: `R12.2`, `R12.6`, `R12.7`, `R15.5`, `R16.3`, `R16.4`; design §6.2
    - Depends on: `6`
    - Owns: `src/ui/case02/forensics/SourceDiffTracer.tsx`, `src/ui/case02/forensics/SourceDiffTracer.test.tsx`
    - Work:
      - Side-by-side article diff with `Simulated_Dossier_Badge`, highlighting verbatim **`"According to the announcement…"`** / **`"Theo thông báo…"`** (`case02-e6-trace-articles` -> `tracePublicArticles()`) and proving both articles stem from one overseas raid press release with zero link to Margaret's session.
      - Corporate Registry Lookup card showing dissolved domestic `"Westbridge Support LLC"` (`case02-e6-check-business` -> `checkSameNameBusiness()`). Zero stereotyping copy (`R16.4`).
    - Exit check: `npx.cmd vitest --run src/ui/case02/forensics/SourceDiffTracer.test.tsx src/ui/selectors-only.test.ts` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/7.3: SourceDiffTracer and unlinked business registry for E6`.
    - _Requirements: 12.2, 12.6, 12.7, 15.5, 16.3, 16.4_

  - [x] 7.4 Compose `MargaretComputer.tsx` (`OBJ_04` Windows 11 Shell, Context Apps, & `C2_SCARE_01` Phantom Cursor)
    - ID: `case-02-investigation-study/7.4`
    - Covers: `R9.2`, `R12.1`–`R12.7`, `R15.1`–`R15.5`; design §6.2, `DD-9`
    - Depends on: `7.1`, `7.2`, `7.3`
    - Owns: `src/ui/case02/overlays/MargaretComputer.tsx`, `src/ui/case02/case02-room.css`, `src/ui/case02/MargaretComputer.test.tsx`
    - Work:
      - Build the 5-app Windows 11 desktop shell (`browser`, `comparator`, `tracer`, `planner`, `mail`), taskbar (`case02-taskbar`), `20:45` tray, `X` close (`case02-computer-close` focused on open), `focusApp` restoration on minimize/desktop return, read-only Maple Grove `planner` & Emily `mail` draft windows (`0` dispatches), and `C2_SCARE_01` Phantom Cursor (`case02-phantom-cursor`, `pointer-events: none`, once per `EventId`).
    - Exit check: `npx.cmd vitest --run src/ui/case02/MargaretComputer.test.tsx src/ui/selectors-only.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/7.4: Windows 11 MargaretComputer shell, context apps and phantom cursor`.
    - _Requirements: 9.2, 12.1, 12.7, 15.1, 15.3, 15.4, 15.5_

  - [x] 7.5 Build `CrossMatchWidget.tsx` and `MargaretPhone.tsx` (`OBJ_05` Unlocked 5-App Portrait Phone -> `E3`)
    - ID: `case-02-investigation-study/7.5`
    - Covers: `R13.1`–`R13.4`, `R15.1`–`R15.5`, `R16.4`; design §6.3, `DD-8`, `DD-10`
    - Depends on: `6`
    - Owns: `src/ui/case02/forensics/CrossMatchWidget.tsx`, `src/ui/case02/overlays/MargaretPhone.tsx`, `src/ui/case02/MargaretPhone.test.tsx`
    - Work:
      - Build `<CrossMatchWidget />` (`data-testid="case02-cross-match-widget"`) displaying the `19:14` (`26m 18s`) outgoing call to `+1 (800) 555-0194` (`case02-obj05-check-call` -> `checkOutgoingCall()`) and live bidirectional `OBJ_01 <-> OBJ_05` pairing status (`E3` + `C2_SCARE_03`).
      - Build unlocked 5-app `<MargaretPhone />` (`recents`, `messages` with Emily + `19:52` County Bank `$48,500` SMS alert, `voicemail` Emily `19:58` transcript with zero scammer voice clip, `contacts`, `photos` with `MargaretEmilyPortraitArt` slot; `case02-phone-close` focused on open).
    - Exit check: `npx.cmd vitest --run src/ui/case02/MargaretPhone.test.tsx src/ui/selectors-only.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/7.5: unlocked 5-app MargaretPhone and E3 CrossMatchWidget`.
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 15.1, 15.3, 15.4, 15.5, 16.4_

  - [x] 7.6 Migrate `src/ui/case02/Case02Room.test.tsx` to cover full `ACT1` 5-tool workflow, `EN`/`VI` live toggle, and keyboard safety
    - ID: `case-02-investigation-study/7.6`
    - Covers: `R10.1`–`R10.8`, `R11`–`R13`, `R15.1`–`R15.4`, `R16.1`–`R16.4`
    - Depends on: `5.5`, `7.4`, `7.5`
    - Owns: `src/ui/case02/Case02Room.test.tsx`
    - Work: Replace disposable v1 assertions in `Case02Room.test.tsx` with end-to-end jsdom integration tests across `Case02Hud`, `Case02OverlayLayer`, `useCase02RoomKeys`, and all 5 `ACT1` object screens (`E1`–`E6` collection in reversed & interleaved orders, `data-compact`, `KeyF` penlight pill, `Escape` vs `X` lock requests, and live `EN <-> VI` switching).
    - Exit check: `npx.cmd vitest --run src/ui/case02/Case02Room.test.tsx` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test -- --maxWorkers=2 --exclude src/ui/case02/Case02BoardDebrief.test.tsx --exclude src/app/case02.integration.test.tsx` *(legacy v1 suites migrated in `9.1` and `9.2`)* -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/7.6: full ACT1 5-tool integration suite in Case02Room.test.tsx`.
    - _Requirements: 10.1, 10.2, 11.2, 11.4, 11.5, 12.3, 12.4, 12.5, 12.6, 12.7, 13.3, 15.1, 15.4, 16.2_

- [x] 8. Checkpoint `C2I-M3` — Digital Forensics Suite (`OBJ_04` & `OBJ_05`) Verified
  - ID: `case-02-investigation-study/8` · Depends on: `7.1`–`7.6` · Owns: no files
  - Exit check: `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test -- --maxWorkers=2 --exclude src/ui/case02/Case02BoardDebrief.test.tsx --exclude src/app/case02.integration.test.tsx` *(legacy v1 suites migrated in `9.1` and `9.2`)*, `npm.cmd run build` -> all exit 0.

---

### `C2I-M4` — `ACT2` 3-Verdict Corkboard, `App.tsx` Isolation Wiring, & Properties `P9`–`P16`

- [x] 9. Upgrade `Case02Board.tsx` (`ACT2` SVG-Yarn Corkboard) and Wire Isolated Study into `src/app/App.tsx`
  - Parallel: `9.1` runs in Wave 10; `9.2` (Integration) wires `App.tsx` and deletes superseded v1 world files in Wave 11.
  - [x] 9.1 Upgrade `Case02Board.tsx` (SVG catenary yarn, `H2` chronology, `H3` single-source highlight + `C2_SCARE_05` yarn snap, 5-step timeline, `Reconstruct`)
    - ID: `case-02-investigation-study/9.1`
    - Covers: `R1.1`, `R9.6`, `R10.8`, `R14.1`–`R14.8`, `R15.1`–`R15.5`; design §6.4, `DD-12`
    - Depends on: `8`, `case-02-the-other-end/3.1`
    - Owns: `src/ui/case02/Case02Board.tsx`, `src/ui/case02/case02-board-debrief.css`, `src/ui/case02/Case02BoardDebrief.test.tsx`
    - Work:
      - Upgrade `Case02Board.tsx` with `OhioHouseMapArt` header slot, `H1`–`H3` hypothesis cards, `E1`–`E6` brass-pin evidence cards, dynamic quadratic-Bézier SVG catenary yarn threads (`pointer-events: none`), `REFUTED` / `SUPPORTED` / `INSUFFICIENT` buttons, `H2` `19:14 -> 19:22` chronology `<select>`s, `H3 + SUPPORTED` non-punitive `"According to the announcement…"` callout (`case02-h3-callout`, `case02-h3-return-dossier`, `case02-h3-dismiss`) with `C2_SCARE_05` slack-yarn animation (`reduceEffects` safe), 4-tier hint highlighting (`HYPOTHESIS_PAIR_HIGHLIGHT`, `HYPOTHESIS_FULL_GUIDE`, `RECONSTRUCT_POINTER`), 5-step `Causal_Timeline`, and single-fire `[Reconstruct 19:12]` (`case02-reconstruct`).
      - Preserve the exact `pointerLock.request()` call site in `Case02Board.tsx` (`pointerLock.clickSites.test.ts` green) and update `Case02BoardDebrief.test.tsx`.
    - Exit check: `npx.cmd vitest --run src/ui/case02/Case02BoardDebrief.test.tsx src/interaction/pointerLock.clickSites.test.ts src/ui/selectors-only.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/9.1: SVG-yarn Case02Board with H3 callout and C2_SCARE_05`.
    - _Requirements: 1.1, 9.6, 10.8, 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 15.1, 15.3_

  - [x] 9.2 Wire `<MargaretStudyRoom />`, `<Case02PresentScene />`, `<Case02PlayerRig />`, `<Case02Targeting />`, `<InvestigatorPenlightRig />`, `<Case02Scares />`, and synchronous `ACT3_Handoff` in `src/app/App.tsx`, deleting superseded v1 world files (Integration)
    - ID: `case-02-investigation-study/9.2`
    - Covers: `R1.2`–`R1.6`, `R2.1`–`R2.8`, `R3.6`; design §7 "`Composition_Root` Isolation Wiring", `DD-1`, `DD-14`
    - Depends on: `2.3`, `7.6`, `9.1`, `case-02-the-other-end/5` (`case02.pressureWriter` exposed in `case-02-the-other-end/3.1`; `worldSound` falls back to `NOOP_CASE02_WORLD_SOUND` until `case-02-rewind-and-notebook/9.1` wires `case02Sound`)
    - Owns: `src/app/App.tsx`, `src/app/case02Handoff.test.tsx`, `src/app/case02.integration.test.tsx`, `src/world/case02/index.ts`, `src/world/case02/Case02PresentProps.tsx` *(delete)*, `src/world/case02/case02Blocks.ts` *(delete)*, `src/world/case02/case02Blocks.test.ts` *(delete)*
    - Work:
      - Update `Case02GameLayers` in `src/app/App.tsx` to pass `room={<MargaretStudyRoom />}` and `ACT1`/`ACT2` `slot` (`<Case02PresentScene />`, `<Case02PlayerRig />`, `<Case02Targeting />`, `<Case02InteractionMarkers />`, `<InvestigatorPenlightRig sound={worldSound} />`, `<Case02Scares sound={worldSound} />` with `const worldSound = case02.worldSound ?? NOOP_CASE02_WORLD_SOUND`), wire `EffectLayer`, `EntryFade`, `TopLayer`, and `data-last-scare` on `layer-canvas`, and enable `<CaseSelect store={store} case02Store={result.case02.store} />` in `PhaseScreen`.
      - Update `Case02RoomSession` so `ACT1 | ACT2 -> ACT3` (`ACT3_Handoff`) synchronously writes `PRESSURE_OFF` to `case02.pressureWriter`, releases `Pointer_Lock` (`channel.pointerLock.release()` / `port.exit()`), clears `target`/`overlay`/`transitionPlaying`, and stops `worldSound` + `uiSound` before `ACT3` renders.
      - Update `src/app/case02.integration.test.tsx` (adding the two `flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN')` and `flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP')` dispatches alongside `inspectSavedAlertTab()` at L159 so `E1` collects cleanly and unfiltered `npm.cmd run test -- --maxWorkers=2` is 100% green from `9.2` onward; `case-02-rewind-and-notebook/9.1` subsequently updates its `ACT3` steps when `Case02Act3Screens` mounts).
      - Delete legacy `Case02PresentProps.tsx`, `case02Blocks.ts`, and `case02Blocks.test.ts`, and remove `Case02PresentProps` from `src/world/case02/index.ts`.
      - Author `src/app/case02Handoff.test.tsx` verifying 5-layer DOM order, zero `<Room />` mount in Case #02, synchronous `ACT3_Handoff` cleanup, and `<PauseMenu />` availability in `ACT3`.
    - Exit check: `npx.cmd vitest --run src/app/case02Handoff.test.tsx src/app/case02.integration.test.tsx src/app/App.test.tsx src/app/boundaries.test.ts src/ui/selectors-only.test.ts src/interaction/pointerLock.clickSites.test.ts` -> pass; `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test -- --maxWorkers=2`, `npm.cmd run build` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/9.2: wire isolated MargaretStudyRoom and synchronous ACT3 handoff in App.tsx`.
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.6, 2.7, 2.8, 3.6_

- [x] 10. Author Atomic Property Tests `Property 9`–`Property 16`
  - Parallel: `10.1`–`10.8` each own one dedicated `.test.ts(x)` file and run in parallel in Wave 12.
  - [x] 10.1 Write property test `p9-input-gate-blocks-rig.test.ts`
    - ID: `case-02-investigation-study/10.1`
    - **Property 9: Input gating blocks movement, look, and penlight outside `Controls_Active`**
    - **Validates: Requirements 1.5, 6.2, 6.6, 7.1, 8.2, 15.4**
    - Depends on: `9.2`
    - Owns: `src/world/case02/props/p9-input-gate-blocks-rig.test.ts`
    - Exit check: `npx.cmd vitest --run src/world/case02/props/p9-input-gate-blocks-rig.test.ts` -> pass (`numRuns >= 100`).
    - Handoff evidence: commit `case-02-investigation-study/10.1: property P9 input gate blocks rig and penlight`.
    - _Requirements: 1.5, 6.2, 6.6, 7.1, 8.2, 15.4_

  - [x] 10.2 Write property test `p10-board-pose-keep.test.ts`
    - ID: `case-02-investigation-study/10.2`
    - **Property 10: `ACT1 <-> ACT2` Corkboard round-trip preserves exact camera pose**
    - **Validates: Requirements 6.7, 14.1**
    - Depends on: `9.2`
    - Owns: `src/world/case02/props/p10-board-pose-keep.test.ts`
    - Exit check: `npx.cmd vitest --run src/world/case02/props/p10-board-pose-keep.test.ts` -> pass (`numRuns >= 100`).
    - Handoff evidence: commit `case-02-investigation-study/10.2: property P10 ACT1-ACT2 pose preservation`.
    - _Requirements: 6.7, 14.1_

  - [x] 10.3 Write property test `p11-late-grant-rejection.test.ts`
    - ID: `case-02-investigation-study/10.3`
    - **Property 11: Pointer Lock late-grant rejection and click-site boundary invariant**
    - **Validates: Requirements 2.8, 7.3, 7.4, 7.5, 14.8**
    - Depends on: `9.2`
    - Owns: `src/world/case02/props/p11-late-grant-rejection.test.ts`
    - Exit check: `npx.cmd vitest --run src/world/case02/props/p11-late-grant-rejection.test.ts` -> pass (`numRuns >= 100`).
    - Handoff evidence: commit `case-02-investigation-study/10.3: property P11 late Pointer Lock grant rejection`.
    - _Requirements: 2.8, 7.3, 7.4, 7.5, 14.8_

  - [x] 10.4 Write property test `p12-inspection-marks-reopen.test.tsx`
    - ID: `case-02-investigation-study/10.4`
    - **Property 12: Multi-tool sub-inspection persistence across overlay close/reopen (`getCase02InspectionMarks`)**
    - **Validates: Requirements 3.1, 11.2, 11.4, 12.3–12.7, 13.3, 13.4**
    - Depends on: `9.2`
    - Owns: `src/ui/case02/props/p12-inspection-marks-reopen.test.tsx`
    - Exit check: `npx.cmd vitest --run src/ui/case02/props/p12-inspection-marks-reopen.test.tsx` -> pass (`numRuns >= 100`).
    - Handoff evidence: commit `case-02-investigation-study/10.4: property P12 inspection marks persistence across reopen`.
    - _Requirements: 3.1, 11.2, 11.4, 12.7, 13.4_

  - [x] 10.5 Write property test `p13-non-gating-props.test.tsx`
    - ID: `case-02-investigation-study/10.5`
    - **Property 13: Non-gating `OBJ_03` Mantel and context-app state invariance**
    - **Validates: Requirements 11.5, 12.1**
    - Depends on: `9.2`
    - Owns: `src/ui/case02/props/p13-non-gating-props.test.tsx`
    - Exit check: `npx.cmd vitest --run src/ui/case02/props/p13-non-gating-props.test.tsx` -> pass (`numRuns >= 100`).
    - Handoff evidence: commit `case-02-investigation-study/10.5: property P13 non-gating OBJ_03 and context apps`.
    - _Requirements: 11.5, 12.1_

  - [x] 10.6 Write property test `p14-h3-callout-preservation.test.tsx`
    - ID: `case-02-investigation-study/10.6`
    - **Property 14: `Case02Board` `H3 + SUPPORTED` non-punitive preservation**
    - **Validates: Requirements 9.6, 14.4, 14.5**
    - Depends on: `9.2`
    - Owns: `src/ui/case02/props/p14-h3-callout-preservation.test.tsx`
    - Exit check: `npx.cmd vitest --run src/ui/case02/props/p14-h3-callout-preservation.test.tsx` -> pass (`numRuns >= 100`).
    - Handoff evidence: commit `case-02-investigation-study/10.6: property P14 H3 single-source non-punitive preservation`.
    - _Requirements: 9.6, 14.4, 14.5_

  - [x] 10.7 Write property test `p15-preferences-keep-study-state.test.ts`
    - ID: `case-02-investigation-study/10.7`
    - **Property 15: Live `Language` and `Reduce_Effects` toggles preserve Case #02 run state, open overlay, and camera pose**
    - **Validates: Requirements 9.10, 15.2, 16.1, 16.2**
    - Depends on: `9.2`
    - Owns: `src/ui/case02/props/p15-preferences-keep-study-state.test.ts`
    - Exit check: `npx.cmd vitest --run src/ui/case02/props/p15-preferences-keep-study-state.test.ts` -> pass (`numRuns >= 100`).
    - Handoff evidence: commit `case-02-investigation-study/10.7: property P15 preference toggles preserve study state`.
    - _Requirements: 9.10, 15.2, 16.1, 16.2_

  - [x] 10.8 Write property test `p16-act3-handoff.test.ts`
    - ID: `case-02-investigation-study/10.8`
    - **Property 16: Synchronous `ACT3_Handoff` cleanup invariant**
    - **Validates: Requirements 1.1, 1.2, 1.3**
    - Depends on: `9.2`
    - Owns: `src/ui/case02/props/p16-act3-handoff.test.ts`
    - Exit check: `npx.cmd vitest --run src/ui/case02/props/p16-act3-handoff.test.ts` -> pass (`numRuns >= 100`).
    - Handoff evidence: commit `case-02-investigation-study/10.8: property P16 synchronous ACT3 handoff cleanup`.
    - _Requirements: 1.1, 1.2, 1.3_

- [x] 11. Checkpoint `C2I-M4` — Corkboard, Isolation Wiring, & All 16 Properties Verified
  - ID: `case-02-investigation-study/11` · Depends on: `9.1`, `9.2`, `10.1`–`10.8` · Owns: no files
  - Exit check: `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test -- --maxWorkers=2`, `npm.cmd run build` -> all exit 0; zero Case #01 files modified.

---

### `C2I-M5` — Headless `virtualPointerLock.ts` & Full Playwright Acceptance Suite

- [x] 12. Implement Zero-OS-Mouse-Lock Harness (`virtualPointerLock.ts`) and Headless Playwright Suites
  - Parallel: `12.1` builds the shared virtual lock helper in Wave 14; `12.2`, `12.3`, and `12.4` own disjoint spec files and run in Wave 15.
  - [x] 12.1 Implement `tests/e2e/helpers/virtualPointerLock.ts` and `tests/e2e/helpers/case02Journey.ts` (Zero OS Mouse Lock!)
    - ID: `case-02-investigation-study/12.1`
    - Covers: `R17.1`–`R17.3`; design §8 "Mandatory Headless Zero-OS-Mouse-Lock Harness", `DD-15`
    - Depends on: `11`
    - Owns: `tests/e2e/helpers/virtualPointerLock.ts`, `tests/e2e/helpers/case02Journey.ts`
    - Work:
      - Implement `installVirtualPointerLock(page)`, `virtualMouseLook(page, dx, dy)`, and `expectVirtualPointerLocked(page, expected)` in `tests/e2e/helpers/virtualPointerLock.ts` via `page.addInitScript`—overriding `HTMLElement.prototype.requestPointerLock`, `Document.prototype.exitPointerLock`, and `Document.prototype.pointerLockElement` purely inside the headless page context with **zero native Win32 cursor lock** and **zero `src/**` edits**.
      - Implement `tests/e2e/helpers/case02Journey.ts` exporting `playCase02ToStudy(page, opts?)`, `walkStudyTo(page, pointId)` (driving real WASD + `virtualMouseLook` to each row of `CASE02_WALKED_POSES`), and `playCase02ToAct3Handoff(page, opts?)` (reused by `case-02-rewind-and-notebook`).
    - Exit check: `npm.cmd run typecheck`, `npm.cmd run lint` -> exit 0.
    - Handoff evidence: commit `case-02-investigation-study/12.1: headless virtualPointerLock shim and Case 02 journey helpers`.
    - _Requirements: 17.1, 17.2, 17.3_

  - [x] 12.2 Author `tests/e2e/case-02-study-m1-penlight.spec.ts` (Entry Glide, Penlight `KeyF`, Spawn-Walk `OBJ_01`, & `Escape`/`X` Lock Matrix)
    - ID: `case-02-investigation-study/12.2`
    - Covers: `R16.5`, `R17.1`, `R17.4`
    - Depends on: `12.1`
    - Owns: `tests/e2e/case-02-study-m1-penlight.spec.ts`
    - Work: Run strictly in `--project=chromium-headless` with `installVirtualPointerLock(page)` + `recordNetwork(page)`: verify `START_MENU` (`EN` default) -> `CASE_SELECT` (`case_02` & `case_01_dem_xe_so` unlocked, `case_03` locked) -> `Case02Briefing` (`Back to Board` round-trip, then `Accept`) -> `1500 ms` entry glide -> `ClickToContinue` -> `KeyF` penlight toggle (`F: Penlight OFF` -> `ON`) -> straight `KeyW` walk to `OBJ_01` -> `KeyE` -> `Escape` close (`ClickToContinue` shown, `KeyW` blocked) -> `ClickToContinue` -> reopen & `X` close (virtual lock held) -> `PauseMenu` over overlay keeps overlay open without requesting lock.
    - Exit check: `npm.cmd run build` && `npx.cmd playwright test tests/e2e/case-02-study-m1-penlight.spec.ts --project=chromium-headless` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/12.2: headless E2E for entry, penlight, OBJ_01 walk and lock matrix`.
    - _Requirements: 16.5, 17.1, 17.4_

  - [x] 12.3 Author `tests/e2e/case-02-study-investigation.spec.ts` (Full 5-Tool `E1`–`E6`, Scares `C2_SCARE_01`–`05`, `H3` Callout, & `ACT3_Handoff`)
    - ID: `case-02-investigation-study/12.3`
    - Covers: `R16.5`, `R17.1`, `R17.5`
    - Depends on: `12.1`
    - Owns: `tests/e2e/case-02-study-investigation.spec.ts`, `tests/e2e/case-02-the-other-end.spec.ts` *(delete legacy v1 spec)*
    - Work: Delete legacy v1 `tests/e2e/case-02-the-other-end.spec.ts` so `npm.cmd run test:e2e` never runs a non-`virtualPointerLock` v1 spec, and author `tests/e2e/case-02-study-investigation.spec.ts` running strictly in `--project=chromium-headless` with `installVirtualPointerLock(page)` + `recordNetwork(page)`: walk to all 6 `Interaction_Point`s, complete `BrowserDevToolsInspector` (`E1` + `C2_SCARE_01`), `TimelineSyncComparator` (`E2` & `E4` + `C2_SCARE_02`), `SourceDiffTracer` (`E6`), `NotebookCloseup` + `MargaretPhone` `CrossMatchWidget` (`E3` + `C2_SCARE_03`), `DocumentForensicsLighttable` (`E5` + `C2_SCARE_04`), and non-gating `MantelKeepsakeOverlay` (`OBJ_03`); verify `6/6` HUD + `Tab` Journal; open `OBJ_06` Corkboard (`ACT2`); trigger `H3 + SUPPORTED` (`case02-h3-callout` with `"According to the announcement…"` + `6/6` clues intact); test `H2` wrong-order feedback then solve `H1`, `H2` (`19:14 -> 19:22`), and `H3` (`INSUFFICIENT`); verify 5-step `Causal_Timeline`; press `Reconstruct`; assert `ACT3_Handoff` (`case02-board`, `case02-reconstruct`, `hud-bottom-bar` absent and `pointerLockElement === null`).
    - Exit check: `npm.cmd run build` && `npx.cmd playwright test tests/e2e/case-02-study-investigation.spec.ts --project=chromium-headless` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/12.3: full 6-evidence and 3-verdict corkboard headless E2E journey`.
    - _Requirements: 16.5, 17.1, 17.5_

  - [x] 12.4 Author `tests/e2e/case-02-study-readability.spec.ts` (`EN`/`VI` Parity, `Reduce_Effects` Scare Check, `data-compact` HUD, & WCAG `1280×720` / `1920×1080`)
    - ID: `case-02-investigation-study/12.4`
    - Covers: `R15.5`, `R15.6`, `R16.1`–`R16.5`, `R17.1`, `R17.6`
    - Depends on: `12.1`
    - Owns: `tests/e2e/case-02-study-readability.spec.ts`
    - Work: Run strictly in `--project=chromium-headless` at both `1280 × 720` and `1920 × 1080` with `installVirtualPointerLock(page)` + `recordNetwork(page)`: verify live `EN <-> VI` switching across `PauseMenu` over open overlays, `Reduce_Effects` `C2_SCARE_01`/`04` parity via `data-last-scare`, `data-compact="true"` on `hud-top-left` whenever an overlay or `ACT2` board is open, `Simulated_Dossier_Badge` presence, and `fontSize >= 16px` + WCAG contrast `>= 4.5:1` + zero effect-layer occlusion on every `[data-evidence]` element.
    - Exit check: `npm.cmd run build` && `npx.cmd playwright test tests/e2e/case-02-study-readability.spec.ts --project=chromium-headless` -> pass.
    - Handoff evidence: commit `case-02-investigation-study/12.4: headless bilingual, reduceEffects and WCAG readability E2E`.
    - _Requirements: 15.5, 15.6, 16.1, 16.2, 16.3, 16.5, 17.1, 17.6_

- [x] 13. Checkpoint `C2I-M5` — Complete Case #02 Study Investigation & `ACT3_Handoff` Ready
  - ID: `case-02-investigation-study/13` · Depends on: `11`, `12.1`–`12.4` · Owns: no files
  - Exit check: `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test -- --maxWorkers=2`, `npm.cmd run build`, and `npx.cmd playwright test tests/e2e/case-02-study-*.spec.ts --project=chromium-headless` -> all exit 0 with zero host mouse-cursor lock and zero Case #01 file modifications.

---

## Cross-Spec Integration Notes

- **With `.kiro/specs/case-02-the-other-end/` (`C2E`):** Tasks `1.3` and `5.1`–`9.2` consume `Case02Action` constructors (`flagE1DomAnomaly`, `checkOsSecurityLog`, `checkOfficialSupportGuide`, `inspectSessionLog`, `inspectInvoices`, `checkNotebookEntry`, `checkOutgoingCall`, `tracePublicArticles`, `checkSameNameBusiness`, `submitHypothesis`, `dismissH3Callout`, `pressCase02Reconstruct`), `Case02Event` (`C2_SCARE_01`–`06`), `getCase02InspectionMarks`, `src/locales/case02.{en,vi}.ts`, and `compose.ts` handles delivered by `C2E`. Zero tasks in `C2I` edit `src/engine/case02/**`, `src/cases/**`, or `src/locales/case02.{en,vi}.ts`.
- **With `.kiro/specs/case-02-environment-art/` (`C2A`):** `MargaretStudyRoom.tsx` (`2.1`), `Case02PresentScene.tsx` (`2.1`), `Case02Briefing.tsx` (`5.1`), `MantelKeepsakeOverlay.tsx` (`5.3`), `BrowserDevToolsInspector.tsx` (`7.1`), `TimelineSyncComparator.tsx` (`7.2`), `MargaretPhone.tsx` (`7.5`), and `Case02Board.tsx` (`9.1`) expose clean slots/signals for `C2A`'s `case02Textures.ts`, parametric 3D props (`src/world/case02/art/*`), and 5 vector SVG illustrations (`src/ui/case02/art/*`), while keeping `case02Layout.ts` coordinates, colliders, occluders, and the 6-light budget frozen (`visual-direction.md`).
- **With `.kiro/specs/case-02-rewind-and-notebook/` (`C2N`):** `case02Layout.ts` (`1.1`) exports `CASE02_DESK_ANCHOR` and `CASE02_SEAT_FRAMINGS`; `App.tsx` (`9.2`) hands the mounted `<MargaretStudyRoom />` `<Canvas>` and `<TopLayer />` cleanly to `C2N` at `ACT3_Handoff` and accepts `C2N`'s `createCase02WorldSound` (`src/app/case02Sound.ts`); `case02Journey.ts` (`12.1`) exports `playCase02ToAct3Handoff` for `C2N`'s headless E2E suite.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2", "3.1", "3.2", "3.3", "3.4", "3.5", "3.6", "3.7", "3.8"] },
    { "id": 2, "tasks": ["2.3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5.1", "5.2", "5.3", "5.4"] },
    { "id": 5, "tasks": ["5.5"] },
    { "id": 6, "tasks": ["6"] },
    { "id": 7, "tasks": ["7.1", "7.2", "7.3", "7.5"] },
    { "id": 8, "tasks": ["7.4"] },
    { "id": 9, "tasks": ["7.6"] },
    { "id": 10, "tasks": ["8"] },
    { "id": 11, "tasks": ["9.1"] },
    { "id": 12, "tasks": ["9.2"] },
    { "id": 13, "tasks": ["10.1", "10.2", "10.3", "10.4", "10.5", "10.6", "10.7", "10.8"] },
    { "id": 14, "tasks": ["11"] },
    { "id": 15, "tasks": ["12.1"] },
    { "id": 16, "tasks": ["12.2", "12.3", "12.4"] },
    { "id": 17, "tasks": ["13"] }
  ]
}
```
