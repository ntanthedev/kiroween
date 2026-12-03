# Implementation Plan: investigation-room

## Overview

This plan builds `src/interaction`, `src/world`, `src/ui`, their wiring in `src/app` and `src/main.tsx`, the toolchain additions and the Playwright journeys in `tests/e2e`, in TypeScript, following the approved `design.md`. Work is grouped into three milestones. Each ends at a checkpoint that is playable from START_MENU in the Static_Build:

- **IR-M1, first playable path** (checkpoint 6): menu → Case #01 → briefing → Room → walk to the Desk → E on OBJ_01 → counter `1/7` → close by Esc or X → walk on. Nothing in IR-M1 depends on case-engine/22–23.
- **IR-M2, full scene, evidence and settings** (checkpoint 13). The screens that read `getEvidenceMarks` depend on case-engine/23.
- **IR-M3, deduction and ACT3_Handoff** (checkpoint 18). Its end marker is where `rewind-and-debrief` takes over.

### Conventions for every task

- **Base.** No task starts before the docs PR is merged on `main`: both room designs, the steering edit that adds `src/interaction` and `src/presentation`, and the task lists. A task's base is a `main` commit that contains that PR and every task in its **Depends on**.
- **Branch and worktree** (AGENTS.md): `git worktree add -b task/investigation-room-<id> ../kiroween-investigation-room-<id> <BASE>`, then `npm ci` in the worktree. One writer per branch. Edit only the paths in **Owns**; if another file must change, stop and report to the spec owner.
- **Depends on.** A bare ID is a task of this spec (`2.1` means `investigation-room/2.1`). Tasks of other specs are prefixed (`case-engine/23`).
- **Integration tasks.** These shared files change only in a task marked **Integration**: `package.json`, `package-lock.json`, `tsconfig.json`, `src/app/**`, `src/main.tsx`, `index.html`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js`, `.github/workflows/ci.yml`, `src/locales/ui.vi.ts`, `src/locales/ui.en.ts`, `src/locales/ui.ts` (the `t()` helper) and the Commands table of `.kiro/steering/structure.md`. The UI key-id constants `src/ui/uiKeys.ts` and the UI locale test `src/ui/locale.test.ts` travel with the locale files. Each wave has at most one Integration task: a *foundation* task opens a milestone (dependencies, configs, the UI_Text_Keys and port types that milestone's components need, taken from the design) and a *wiring* task closes it (`compose.ts`, `App.tsx`, `DomPorts`). Task 2.6 is the Integration task of wave 1 for `playwright.config.ts`, `ci.yml` and the Commands table. Component tasks never edit these files. A component task that finds a missing UI_Text_Key or config change stops and sends the key with its VI/EN wording (or the change) to the integrator, who lands it through an Integration task. `package.json` changes need the case-engine spec owner's sign-off (AGENTS.md).
- **Engine files stay with case-engine.** No task edits `src/engine/**`, `src/cases/**`, `src/locales/vi.ts` or `src/locales/en.ts`, except 7.1 (values only, key sets unchanged). A needed Engine change goes to the case-engine spec owner as a blocking example.
- **Green** means `npm run typecheck`, `npm run test`, `npm run lint` and, from 1.1 on, `npm run build` all exit 0. A journey is run as `npm run build`, then the listed `npm run test:e2e -- <file>` command, in the project 2.6 chose.
- **Handoff note** (AGENTS.md), carried by the last commit of the task branch:

  ```text
  Task: investigation-room/<id>   Base: <sha>   Head: <sha>
  Files: <changed files, all inside Owns>
  Commands: <command> → <actual result>
  Try it: <steps to play it yourself>
  Open: <one remaining risk or question>
  ```

  Commit messages use `investigation-room/<id>: <behavior>`. Push `task/investigation-room-<id>`; do not merge into `main`. The integrator merges, runs the shared checks and updates the checkboxes in this file. A task stopped midway commits its partial work with `Last green: <sha>`, `Failing: <test or step>`, `Next: <action>`.
- **Property tests**: one file per property under `src/<module>/props/`, `test.prop` from `@fast-check/vitest`, `numRuns` ≥ 100, `size: 'max'` for Action-sequence arbitraries, an explicit timeout for heavy `fc.modelRun` properties, tagged `// Feature: investigation-room, Property N: <title>`.
- **Component tests** are `.test.tsx` files run in jsdom with Testing Library, through a real Engine_Store from `composeApp()` or the Engine fixtures in `src/engine/__fixtures__/` unless the task says a Selector value is stubbed. React Three Fiber components are not rendered in jsdom (no WebGL): their rules live in pure modules tested in node, and their rendering is proven by the journeys.
- **Text and markers.** Every player-facing string comes through `t(language, key, vars)` from a UI_Text_Key or a Selector Text_Key (R25.1); World receives no text of its own (R2.5). DOM markers (`data-testid`, `data-*`) are observation-only: journeys read them and never set one to drive the Game. Evidence_Text elements carry `data-evidence`. Journeys use keyboard and mouse only and never touch the Engine_Store (R27.1).
- **Optional (`*`)** marks test sub-tasks outside IR-M1 that may be skipped to reach IR-M2 or IR-M3 faster; do them before the spec closes. Every IR-M1 task is required.

## Tasks

### IR-M1 — First playable path

Order inside IR-M1: toolchain first; then the pure cores, the Pointer Lock spike and the Phase_Screens; then the Room, controls and HUD; then wiring; then the journey. The pure spawn-walk geometry test (2.3) is green before any task that renders the Room or plays it in a browser (3.1, 3.2, 4.1, 5.1). The spike 2.6 tests only the browser's Pointer Lock grant on a fixture page, so it runs next to 2.3.

- [x] 1. Land the IR-M1 toolchain foundation
  - Parallel: 1.1 runs alone in wave 0 among IR-M1 tasks; 7.1 (IR-M2 content) can run beside it because their Owns are disjoint.
  - [x] 1.1 Install the 3D and test toolchain, configs, lint boundaries, CI build step and the IR-M1 UI text (Integration, foundation)
    - ID: investigation-room/1.1
    - Covers: R2.3, R2.4, R25.1, R25.3 (IR-M1 keys), R26.1; design "Library versions", "Root/config changes", "Locale and the `t()` helper", DD-16, DD-18
    - Depends on: none (a base with the docs PR)
    - Owns: `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `.github/workflows/ci.yml`, `src/locales/ui.ts`, `src/locales/ui.vi.ts`, `src/locales/ui.en.ts`, `src/ui/uiKeys.ts`, `src/ui/locale.test.ts`, `src/app/boundaries.test.ts`, `src/app/environment.test.tsx`, `.kiro/steering/structure.md` (Commands table and the sentence above it only)
    - Work:
      - Versions: before installing, check each package with Context7 at the version to be pinned and with `npm view <pkg> peerDependencies`: `three` (^0.187) with `@types/three` at the matching minor (three ships no types), `@react-three/fiber` (^9.8.2; peers `react`/`react-dom` `>=19 <19.4`, `three >=0.156`), `@vitejs/plugin-react` (^6.3.1, peer `vite ^8`), `@playwright/test` (^1.65.2), `jsdom` (^31.0.1), `@testing-library/react` (^16.3.3) with its peer `@testing-library/dom` (^10). React stays `~19.3.1`; if a peer range excludes the installed React or Vite, stop and report to the spec owner. No Drei, no physics library (R8.5). Commit the lockfile.
      - Scripts: add `dev` (`vite`), `build` (`tsc --noEmit && vite build`), `preview` (`vite preview --port 4173 --strict-port`), `test:e2e` (`playwright test`); keep the four existing scripts.
      - `vite.config.ts` registers `@vitejs/plugin-react`. `tsconfig.json` `include` adds `vite.config.ts`, `playwright.config.ts` and `tests`.
      - Vitest: widen `include` to `src/**/*.test.{ts,tsx}`. Run `src/engine`, `src/cases`, `src/interaction`, `src/presentation`, `src/locales` and every `src/{world,app}/**/*.test.ts` in `node`; run `src/ui/**` and `src/{world,app}/**/*.test.tsx` in `jsdom`. Use `test.projects` if the installed Vitest 5 supports it (check Context7; `environmentMatchGlobs` no longer exists), otherwise per-file `// @vitest-environment jsdom` docblocks. Write the choice in a comment at the top of `vitest.config.ts`; with docblocks, every later `.test.tsx` starts with the docblock.
      - `eslint.config.js`: production-source blocks, test files exempt: `src/world` imports nothing from `src/ui`, `src/app`, `src/cases`, `src/locales`; `src/ui` imports nothing from `src/world`, `src/app`; `src/interaction` imports only `src/engine`, with no React or Three import and the DOM globals of the existing engine rule restricted; `src/presentation` imports only `src/engine` and `src/interaction`, with no React, Three or DOM import and the same restricted globals as the engine rule (DD-18).
      - `.github/workflows/ci.yml`: add a `Build` step (`npm run build`) after `Lint`.
      - Locales: `src/locales/ui.ts` exports `t(language, key, vars?)` with `language` `'VI' | 'EN'` (a local union, no `src/engine` import). It resolves UI_Text_Keys from `ui.vi.ts`/`ui.en.ts` and Engine Text_Keys from the existing `src/locales/index.ts` (read-only), and fills `{name}` placeholders; an unknown key or an unfilled placeholder throws. `src/ui/uiKeys.ts` holds the key-id constants. Author the IR-M1 keys, VI from the VI script and EN from the EN script (R25.4), own wording where the script is silent (R25.7): Start; case-select heading and one status marker per CaseStatus; briefing caller "Minh", Minh's §4 dialogue with the approved C-8 wording (EN "About twenty minutes ago I video-called home…", VI "Khoảng hai mươi phút trước em gọi video về…", EN with the approximate USD amount next to 300 million from `enMeta`); "Accept the case & Go to the scene"; "Click to continue"; the OBJ_01 Label_Bar name and E-action; the OBJ_01 close-up texts of §6 (passbook settlement, three dated notebook entries, sticky note with the PIN and the line about Minh's birthday); the close button; the Clue_Notice template.
      - `src/ui/locale.test.ts`: VI and EN UI key sets equal and equal to `uiKeys.ts`; every value non-empty and free of `TODO`/`lorem ipsum`; the `{...}` placeholders of each key equal between VI and EN and equal to the `vars` listed for it in a table in the test (the one call site's vars). `src/cases/case-01.test.ts` stays unchanged and green.
      - `src/app/boundaries.test.ts`, in the style of `src/engine/boundary.test.ts`: ESLint `lintText` on synthetic files reports an error for each forbidden import above and none for the same code in a `.test.ts` file. `src/app/environment.test.tsx` renders one element with Testing Library, proving the jsdom side runs `.test.tsx` files.
      - structure.md: after the checks below pass, add `npm run build` to the Commands table. `npm run dev` and `npm run preview` are long-running and are not recorded.
    - Exit check: `npm ci` → exit 0; `npx vitest --run src/ui/locale.test.ts src/app/boundaries.test.ts src/app/environment.test.tsx src/cases/case-01.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0, and `dist/index.html` exists.
    - Handoff evidence: commit `investigation-room/1.1: 3D and test toolchain, boundaries and IR-M1 UI text`. Note fields: Task investigation-room/1.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm ci && npm run build && npm run preview`, open http://localhost:4173 and see the placeholder screen, Open: any version that differed from the design table and the Vitest environment mechanism chosen.
    - _Requirements: 2.3, 2.4, 25.1, 25.3, 25.4, 25.7, 26.1_

- [x] 2. Build the pure cores, the Pointer Lock spike and the Phase_Screens
  - Parallel: 2.1, 2.3, 2.6 and 2.7 own disjoint files and need only 1.1 (wave 1). 2.2 needs 2.1; 2.4 and 2.5 need 2.3; those three run in wave 2 next to task 3.
  - [x] 2.1 Implement the Interaction_Channel, the Presentation_Contract, the input gate and the pointer-lock reducer
    - ID: investigation-room/2.1
    - Covers: R2.2, R3.4, R3.5, R1.2 (release on leaving ACT1), R6.5, R8.7, R9.2, R9.4, R9.6, R9.7, R9.11, R9.12, R11.5, R20.8, R29.1–R29.4, R29.6–R29.8 (built here, accepted at IR-M2); design "Pointer Lock state machine", "HUD, targeting and the Interaction_Channel shape", "`src/interaction`", DD-10, DD-11, DD-12
    - Depends on: 1.1
    - Owns: `src/interaction/presentationContract.ts`, `src/interaction/channel.ts`, `src/interaction/pointerLock.ts`, `src/interaction/inputGate.ts`, `src/interaction/presentationContract.test.ts`, `src/interaction/channel.test.ts`, `src/interaction/pointerLock.test.ts`, `src/interaction/inputGate.test.ts`
    - Work:
      - `presentationContract.ts`: the types and `createPresentationContract()` exactly as in the design (`Tagged`, `PressureState`, `SequenceKind`, `StepRef`, `ContractSnapshot`, `PresentationContract`, `PauseHandle`, `PressureWriter`, `StepWriter`, `ContractReset`, the bundle). `getSnapshot` returns the same object between field changes; `getPressure`/`getStep` return the new-Run value for a stale tag; no `elapsedMs`. This is the type `rewind-and-debrief` imports.
      - `pointerLock.ts`: the pure `pointerLockReducer` over `REQUEST`/`LOCK_CHANGE`/`LOCK_ERROR`/`RELEASE` with the design's rules; the file contains no `document`, `requestPointerLock` or `exitPointerLock` token.
      - `inputGate.ts`: `inputGate(phase, overlay, pauseOpen, restartConfirmation, transitionPlaying)` returns `'room'` (ACT1, no Overlay, nothing paused or playing), `'overlay'` (ACT1 with an Overlay), `'board'` (ACT2, nothing paused) or `'none'` (pause, Restart_Confirmation, transition, any other Phase).
      - `channel.ts`: `createInteractionChannel(store, port?)` returns `{ channel, writers }` with the design's shape. The optional `port` is a `PointerLockPort` (`request(): void`, `exit(): void`) declared here and implemented in `src/app` (4.1); without it no native call is made. `pointerLock.request()` stamps the `{ runId, phase }` token and calls `port.request()` synchronously only on the `unlocked → pending` step; `onLockChange(lockedToTarget)` computes `acceptable` (token equals the current Run and Phase and the gate is `'room'` now) and calls `port.exit()` for an unacceptable grant (R9.12). The channel releases the lock itself when `overlay` becomes non-null, `pauseOpen` becomes true, `transitionPlaying` becomes true or `getPhase` leaves ACT1 (R9.4, R1.2, R20.8). It subscribes to the store once; on a `getRunIdentity` change it clears `target` and `overlay`, sets `transitionPlaying` false, releases the lock, calls the kept `ContractReset` and runs every `onRunReset` cleanup. `writers` holds only `pressure` and `step`; the reset never leaves this file.
    - Exit check: `npx vitest --run src/interaction` → pass (snapshot identity, tagged reads, reset re-tagging, write handles absent from the channel, auto-release on Overlay open, the Run-change reset through a real store, one native request for a double click, every gate row); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/2.1: interaction channel, contract, gate and lock reducer`. Note fields: Task investigation-room/2.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/interaction`, Open: none expected (state that `createInteractionChannel` gained the optional `port` argument).
    - _Requirements: 1.2, 2.2, 3.4, 3.5, 6.5, 8.7, 9.2, 9.4, 9.6, 9.7, 9.11, 9.12, 11.5, 20.8, 29.1, 29.2, 29.3, 29.4, 29.6, 29.7, 29.8_

  - [x] 2.2 Write property test for the pointer-lock reducer and the late-grant examples
    - ID: investigation-room/2.2
    - **Property 3: The pure pointer-lock reducer only reaches reachable states, and an unacceptable grant never locks**
    - **Validates: Requirements 9.2, 9.4, 9.6, 9.7, 9.11, 9.12, 1.2**
    - Covers: R9.12 examples (DD-12)
    - Depends on: 2.1
    - Owns: `src/interaction/props/p3-pointer-lock.test.ts`, `src/interaction/lateGrant.test.ts`
    - Work: P3 over generated `PointerLockEvent` sequences from `'unlocked'`, `numRuns` ≥ 100, tagged. `lateGrant.test.ts` drives the channel with a real store and a fake port: a grant after an Overlay opened, after a Restart (new `runId`) and after a Phase change (`openDeductionBoard()`) each ends `'unlocked'` with `port.exit()` called once; an acceptable grant ends `'locked'`.
    - Exit check: `npx vitest --run src/interaction/props/p3-pointer-lock.test.ts src/interaction/lateGrant.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/2.2: property P3 and late-grant examples`. Note fields: Task investigation-room/2.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: make `LOCK_CHANGE{ acceptable: false }` return `'locked'` locally and rerun (expect failure, then revert), Open: the shrunk counterexample if it ever fails.
    - _Requirements: 1.2, 9.2, 9.4, 9.6, 9.7, 9.11, 9.12_

  - [x] 2.3 Implement the Room layout, target geometry, collision and movement with the spawn-walk and layout tests
    - ID: investigation-room/2.3
    - Covers: R7.1 (layout data), R7.3 (Desk and OBJ_01 in the spawn view), R7.4 (anchors), R8.1, R8.2, R8.3, R8.4, R8.5, R10.1 (pick rule), R10.6; design "Room blockout", "Movement", DD-5, DD-15
    - Depends on: 1.1
    - Owns: `src/world/room/layout.ts`, `src/world/collision.ts`, `src/world/movement.ts`, `src/interaction/targetGeometry.ts`, `src/world/room/layout.test.ts`, `src/world/room/spawnWalk.test.ts`, `src/world/collision.test.ts`, `src/interaction/targetGeometry.test.ts`
    - Work:
      - `layout.ts`: every constant of the design with its value (`ROOM_BOUNDS`, `ROOM_HEIGHT`, `EYE_HEIGHT`, `FOV_VERTICAL_DEG`, `ASPECT_16_9`, `DOOR`, `DESK` with both zones, `DESK_ANCHOR`, `CHAIR`, `CABINET`, `SHELF`, `WALL_PHOTO`, `SPAWN_POINT`, `OBJ_ANCHORS`, `WALK_SPEED`, `INTERACTION_RANGE`, `INTERACTION_RADIUS`, `PLAYER_RADIUS`), plus `COLLISION_SET` (Room bounds and the one Desk box), `OCCLUDERS` (wall planes, floor, desk top slab, four desk legs, cabinet, shelf, as boxes) and `PLACED_POINTS = ['OBJ_01']`, the Interaction_Points the Room renders and Targeting considers (IR-M2 and IR-M3 extend it). Pure data: no React or Three import.
      - `collision.ts`: `resolveMove(position, displacement, collisionSet)`, the axis-separated slide with a body radius of `PLAYER_RADIUS`; a component that would overlap a box moves only until the body touches that face (clamp to contact, design "Movement"), so the stop point does not depend on the frame rate.
      - `movement.ts`: `walkDisplacement(heldCodes, yawDeg, deltaSec)` (KeyW/KeyA/KeyS/KeyD by `KeyboardEvent.code`, diagonal normalized, length `WALK_SPEED · deltaSec`) and `applyLook(yawDeg, pitchDeg, dx, dy, sensitivity)` with pitch clamped to ±85°. These are the pure halves of `PlayerRig`.
      - `targetGeometry.ts`: `forwardVector(yawDeg, pitchDeg)` with the design's yaw/pitch convention, `distanceTo`, `hasLineOfSight(origin, point, occluders)` and `pickTarget(pose, anchors, placed, occluders, range, radius)` returning the nearest qualifying `ObjId` or `null`. Plain math; it takes the layout values as arguments and imports only `src/engine` types.
      - `spawnWalk.test.ts`: from `SPAWN_POINT`, frames of 1/60 s and, separately, 1/30 s holding only KeyW with no look change, through `walkDisplacement` and `resolveMove` until the position stops changing. The stop is x = −1.1, z = −0.25 (±1e-6); `pickTarget` there returns OBJ_01; `pickTarget` over all six anchors returns only `null`, OBJ_02 or OBJ_01 at every frame of the walk (OBJ_02, under the desk, is in the ray for camera z from 0.93 to 0.50, design "The R10.6 scripted walk") and OBJ_01 at the stop; at the spawn pose the Desk and OBJ_01 lie inside the 60° × 16:9 view.
      - `layout.test.ts`: for each of the six rows of the design's pose table, start at `SPAWN_POINT` and walk the row's legs through `walkDisplacement` and `resolveMove` (face the leg's yaw and hold KeyW in 1/60 s frames, with a shorter last frame so a leg with a length ends at that length; the OBJ_01 and OBJ_06 walk ends when the position stops changing); the end position equals the row's camera position (±1e-6); then, at that walked position with the row's yaw and pitch, `pickTarget` over all six anchors returns that point. The test never places the Camera at a table position directly. At the OBJ_05 pose a level look (pitch 0°) returns `null`; no anchor lies inside an `OCCLUDERS` box; adding the full Desk box to the occluders makes the OBJ_02 pose return `null`; `WALK_SPEED` lies in [1.5, 2.5]; the Room is 5 m × 6 m.
      - `collision.test.ts`: the Desk corner, a straight wall approach, a slide along one face at an angle, and the D-9 corner stop. `targetGeometry.test.ts`: range measured to the nearest point of the hit sphere, an occluder in front blocks, the nearest of two qualifying points wins.
    - Exit check: `npx vitest --run src/world/room/spawnWalk.test.ts src/world/room/layout.test.ts src/world/collision.test.ts src/interaction/targetGeometry.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/2.3: room layout, target geometry and the spawn walk`. Note fields: Task investigation-room/2.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: change `SPAWN_POINT.pitchDeg` to −20 locally and rerun `spawnWalk.test.ts` (expect failure, then revert), Open: none expected.
    - _Requirements: 7.1, 7.3, 7.4, 8.1, 8.2, 8.3, 8.4, 8.5, 10.1, 10.6_

  - [x] 2.4 Write property test for movement bounds and walking speed
    - ID: investigation-room/2.4
    - **Property 1: Movement never leaves the Room or enters the Desk**
    - **Validates: Requirements 8.1, 8.2, 8.4, 8.5**
    - Depends on: 2.3
    - Owns: `src/world/props/p1-walk-bounds.test.ts`
    - Work: generated held-key sets, yaws, start positions outside the Collision_Set and frame deltas in (0, 100] ms, applied through `walkDisplacement` and `resolveMove`; `numRuns` ≥ 100; tagged. The design names one file `collision.props.test.ts` for P1 and P2; one file per property keeps 2.4 and 2.5 parallel.
    - Exit check: `npx vitest --run src/world/props/p1-walk-bounds.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/2.4: property P1`. Note fields: Task investigation-room/2.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: drop the Desk box from `COLLISION_SET` locally and rerun (expect failure, then revert), Open: the shrunk counterexample if it ever fails.
    - _Requirements: 8.1, 8.2, 8.4, 8.5_

  - [x] 2.5 Write property test for diagonal speed
    - ID: investigation-room/2.5
    - **Property 2: Diagonal movement is not faster than straight movement**
    - **Validates: Requirements 8.2**
    - Depends on: 2.3
    - Owns: `src/world/props/p2-diagonal-speed.test.ts`
    - Work: every two-key diagonal against each single key, generated yaws and deltas, no collision contact; `numRuns` ≥ 100; tagged.
    - Exit check: `npx vitest --run src/world/props/p2-diagonal-speed.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/2.5: property P2`. Note fields: Task investigation-room/2.5, Base/Head shas, Files = Owns, Commands → actual results, Try it: remove the normalization in `walkDisplacement` locally and rerun (expect failure, then revert), Open: none expected.
    - _Requirements: 8.2_

  - [x] 2.6 Spike real Pointer Lock in Chromium, locally and on the CI runner, and pin the e2e mode (Integration for `playwright.config.ts`, the CI e2e job and the Commands table in wave 1)
    - ID: investigation-room/2.6
    - Covers: R27.1; design "Playwright strategy", DD-8, DD-18, "Open items" 1
    - Depends on: 1.1
    - Owns: `playwright.config.ts`, `.github/workflows/ci.yml`, `.gitignore`, `tests/e2e/spike/pointer-lock.spec.ts`, `.kiro/steering/structure.md` (Commands table only)
    - Work:
      - The spike owns `playwright.config.ts` and the CI e2e job, not 1.1, because its result decides the project and mode both files pin.
      - Config: `testDir: 'tests/e2e'`, `use: { baseURL: 'http://localhost:4173', viewport: { width: 1280, height: 720 } }`, `webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI }`, and two projects: `chromium-headless` (Chromium's new headless mode) and `chromium-headed` (`headless: false`).
      - Spec: serve a minimal fixture page on the preview origin with `page.route(...).fulfill(...)` (nothing is added to the build). It has one element whose click handler calls `requestPointerLock()`. Click it like a Player; read through `page.evaluate` that a `pointerlockchange` fired and `document.pointerLockElement` is that element; move the mouse with `page.mouse.move` and read that `movementX` was non-zero while locked (mouse look needs it).
      - CI: add a job `e2e` (`needs: check`, Node 22, `npm ci`, `npx playwright install --with-deps chromium`, `npm run build`, then `npm run test:e2e -- --project=chromium-headless` and `xvfb-run -a npm run test:e2e -- --project=chromium-headed`) and a `workflow_dispatch` trigger so the job runs on the pushed task branch. Run both projects locally too.
      - Choose the mode that grants Pointer Lock on the GitHub Actions `ubuntu-latest` runner, preferring headless when both do. Then pin it: every spec under `tests/e2e/` runs in the chosen project by default, files named `*.headless.spec.ts` run in `chromium-headless`, and the CI e2e job runs `npm run test:e2e` once in the chosen mode (`xvfb-run -a` when headed). Write the choice and the CI run URL in a comment at the top of `playwright.config.ts`.
      - `.gitignore`: add `test-results/` and `playwright-report/`. After `npm run test:e2e` exits 0, add it to the structure.md Commands table.
      - If neither mode grants Pointer Lock on the runner, stop: commit the partial work with `Last green`, `Failing: tests/e2e/spike/pointer-lock.spec.ts in <mode>` and `Next`, and report to the spec owner. Do not add a test-only lock shortcut (AGENTS.md: normal play path only).
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/spike/pointer-lock.spec.ts --project=chromium-headless` and `npm run test:e2e -- tests/e2e/spike/pointer-lock.spec.ts --project=chromium-headed` → result of each recorded with the local OS; the CI `e2e` job on the task branch → pass in the chosen project; after pinning, `npm run test:e2e` → pass locally and on CI; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0. Chosen project: `chromium-headless` (Chromium's new headless mode); CI runs `npm run test:e2e` once without `xvfb-run` (spike run: https://github.com/ntanthedev/kiroween/actions/runs/47088739937).
    - Handoff evidence: commit `investigation-room/2.6: spike Pointer Lock in Chromium and pin the e2e mode`. Note fields: Task investigation-room/2.6, Base/Head shas, Files = Owns, Commands → actual results for both modes locally and on CI, with the CI run URL and the chosen project, Try it: `npm run build && npm run test:e2e -- tests/e2e/spike/pointer-lock.spec.ts`, Open: whether the chosen mode also grants Pointer Lock on the developers' Windows and macOS machines.
    - _Requirements: 27.1_

  - [x] 2.7 Build the minimal Phase_Screens: StartMenu, CaseSelect and CaseBriefing
    - ID: investigation-room/2.7
    - Covers: R3.1, R3.8, R4.4, R5.1, R5.2, R5.3, R6.1, R6.3, R24.1, R25.1; design "`src/ui`", DD-2, DD-17
    - Depends on: 1.1
    - Owns: `src/ui/hooks.ts`, `src/ui/screens/StartMenu.tsx`, `src/ui/screens/CaseSelect.tsx`, `src/ui/screens/CaseBriefing.tsx`, `src/ui/hooks.test.tsx`, `src/ui/screens/StartMenu.test.tsx`, `src/ui/screens/CaseSelect.test.tsx`, `src/ui/screens/CaseBriefing.test.tsx`
    - Work:
      - `hooks.ts`: `useEngineState(store)`, `useSelector(store, selector)` (memoized on the state snapshot reference) and `useChannel(sub)`, all on `useSyncExternalStore`, so a dispatch that changes nothing re-renders nothing (R3.8). Components take `store` and `channel` as props.
      - StartMenu: the Start button; click or Enter dispatches `startGame()` (R4.4). Language and Reduce effects arrive in 10.3.
      - CaseSelect: the entries of `getCaseCatalog` in their order, each with its title Text_Key and a marker for its CaseStatus; Case #01 is first and gets focus on mount. Selecting an entry by click or Enter branches exhaustively on `getCaseStatus(state, caseId)` over `'UNLOCKED'`, `'LOCKED'`, `'COMING_SOON'` and `'UNAVAILABLE'` with a `never` default, and dispatches `selectCase(caseId)` for every catalog status (the Engine decides what LOCKED and COMING_SOON do) and nothing for `'UNAVAILABLE'`. The Coming_Soon_Notice arrives in 9.8.
      - CaseBriefing: dark overlay, pulsing call waveform (CSS), Minh as caller, Minh's §4 dialogue as DOM text with the EN USD amount; "Accept the case & Go to the scene" by click or Enter dispatches `acceptCase()`. The call sound arrives in 9.8.
    - Exit check: `npx vitest --run src/ui/hooks.test.tsx src/ui/screens` → pass (no re-render on a no-op dispatch; Start, Case #01 and Accept by click and by Enter each dispatch once; Case #01 listed first with focus; VI and EN text from `t()`); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/2.7: minimal start menu, case select and briefing`. Note fields: Task investigation-room/2.7, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/screens`, Open: none expected.
    - _Requirements: 3.1, 3.8, 4.4, 5.1, 5.2, 5.3, 6.1, 6.3, 24.1, 25.1_

- [x] 3. Build the Room, the controls, the HUD and the OBJ_01 close-up
  - Parallel: 3.1, 3.2, 3.3 and 3.4 own disjoint files and run together in wave 2, next to 2.2, 2.4 and 2.5. `Scene` takes the Room and the slot content as props, so 3.2 does not import 3.1; the wiring task 4.1 composes them.
  - [x] 3.1 Build the Room blockout and the IR-M1 PresentProps
    - ID: investigation-room/3.1
    - Covers: R7.1, R7.3 (Desk and OBJ_01 rendered in view), R7.4 (OBJ_01 in the Notebook_Zone), R7.5 (credits file); design "Room blockout", "`PresentProps`", DD-13
    - Depends on: 1.1, 2.3
    - Owns: `src/world/room/roomBlocks.ts`, `src/world/room/roomBlocks.test.ts`, `src/world/room/Room.tsx`, `src/world/assets/CREDITS.md`
    - Work: `roomBlocks.ts` is a pure list (position, size, colour per block) derived from `layout.ts`: walls, floor, ceiling, the door on the +Z wall, the Desk top slab and four legs inside the Desk box. `Room.tsx` exports `Room` (the shared geometry, rendered from `roomBlocks`) and `PresentProps({ visible, lighting })` with the design's type. In IR-M1 `PresentProps` holds the cold blue-grey Present lights, bright enough to read the Desk, the toppled chair at `CHAIR`, and the torn passbook and notebook at `OBJ_ANCHORS.OBJ_01`; `lighting: 'dark'` turns its lights off, `visible: false` hides the group. The rest of the Present dressing arrives in 9.1. `CREDITS.md` states that there are no external assets yet and gives the entry format (file, source URL, license).
    - Exit check: `npx vitest --run src/world/room/roomBlocks.test.ts` → pass (legs inside the Desk footprint, door on the +Z wall, every block inside the Room, passbook inside the Notebook_Zone); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0. The rendered Room is checked by the journey in 5.1.
    - Handoff evidence: commit `investigation-room/3.1: room blockout and IR-M1 present props`. Note fields: Task investigation-room/3.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 7.1, 7.3, 7.4, 7.5_

  - [x] 3.2 Build the Scene, PlayerRig, Targeting, PointerLockGate, InteractionMarkers and cameraOwner
    - ID: investigation-room/3.2
    - Covers: R3.1, R3.2, R3.8, R7.3 (spawn placement), R8.1–R8.7, R9.3 (Lock_Target click), R9.9 (no Drei controls), R9.11, R10.1, R10.2 (Target marked in the Room), R10.6, R6.5 and R8.7 (IR-M1 entry flag); design "`src/world`", "Spawn and pose-keep", "One camera owner per phase", DD-13
    - Depends on: 1.1, 2.1, 2.3
    - Owns: `src/world/Scene.tsx`, `src/world/PlayerRig.tsx`, `src/world/Targeting.tsx`, `src/world/PointerLockGate.tsx`, `src/world/room/InteractionMarkers.tsx`, `src/world/cameraOwner.ts`, `src/world/cameraOwner.test.ts`, `src/world/hooks.ts`, `src/world/hooks.test.tsx`
    - Work:
      - `hooks.ts`: `useEngineSelector(store, selector)` and `useChannelValue(sub)` on `useSyncExternalStore`, and a `WorldContext` provider for `{ store, channel }` that `Scene` mounts inside the Canvas, so components with fixed props such as `PresentProps` read the store and channel.
      - `Scene.tsx`: one `<Canvas>` with a perspective camera (vertical FOV 60°); props `{ store, channel, room, slot, onLockTarget, onPose }`; renders `room` outside the slot and `slot` inside it.
      - `PointerLockGate.tsx`: passes the Canvas DOM node to `onLockTarget` (and `null` on unmount); a click on the Canvas calls `channel.pointerLock.request()` only while the gate is `'room'` and the lock is `'unlocked'` (R9.3). No Drei `PointerLockControls`.
      - `PlayerRig.tsx`: writes the Camera only while `cameraOwner(getPhase(state)) === 'player'`. On mount (the Canvas mounts when ACT1 is entered from CASE_BRIEFING) and on a Run change (through `channel.onRunReset`) it places the Camera at `SPAWN_POINT`, holding `channel.transitionPlaying` true until the first frame at that pose has rendered; 9.3 replaces this entry with the §4 transition. It stays mounted across ACT1/ACT2, so the pose is kept. It tracks held W/A/S/D by `code` and `movementX/Y` only while the lock is `'locked'` and clears both when the lock leaves `'locked'` (R8.6). Each frame applies `walkDisplacement`, `resolveMove` and `applyLook` only while the lock is `'locked'` and the gate is `'room'`. It reports the Camera position (rounded to 0.01 m) and yaw through `onPose` at most every 100 ms, for the observation-only `data-camera` marker 4.1 writes.
      - `Targeting.tsx`: each frame while locked, `pickTarget` over `PLACED_POINTS` against `OCCLUDERS`; writes `channel.target` only on change; clears it when the lock leaves `'locked'`.
      - `InteractionMarkers.tsx`: a visible highlight around the Target's anchor while `channel.target` is non-null.
      - `cameraOwner.ts`: `cameraOwner(phase)` returns `'player'` for ACT1/ACT2, `'rewind'` for ACT3 and `'none'` otherwise.
    - Exit check: `npx vitest --run src/world/cameraOwner.test.ts src/world/hooks.test.tsx` → pass (every Phase mapped; no re-render on a no-op dispatch); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0. Rendering and walking are checked by 5.1.
    - Handoff evidence: commit `investigation-room/3.2: scene, player rig, targeting and lock gate`. Note fields: Task investigation-room/3.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: the mouse-look sensitivity chosen.
    - _Requirements: 3.1, 3.2, 3.8, 6.5, 7.3, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.3, 9.9, 9.11, 10.1, 10.2, 10.6_

  - [x] 3.3 Build the IR-M1 HUD: counter, crosshair, Label_Bar, Clue_Notice and Click_To_Continue
    - ID: investigation-room/3.3
    - Covers: R3.3, R3.6, R9.1, R9.2, R9.6, R9.7 (Click_To_Continue; the Pause button arrives in 9.7), R9.8, R10.2, R10.3, R11.9 (counter and Clue_Notice uncovered), R12.1, R12.5, R12.6, R25.1
    - Depends on: 1.1, 2.1, 2.7
    - Owns: `src/ui/hud/Hud.tsx`, `src/ui/hud/LabelBar.tsx`, `src/ui/hud/ClueNotice.tsx`, `src/ui/hud/ClickToContinue.tsx`, `src/ui/hud/Hud.test.tsx`
    - Work: `Hud` shows at top left the case title, the location and the counter from `getHudHeader` (`t(clueCounterKey, { found, total })`), in a band that Object_Screens leave uncovered (R11.9), and the crosshair (`data-testid="crosshair"`) only while the lock is `'locked'` and the gate is `'room'`. `LabelBar` reads `channel.target` and shows `[name • E: action]` from a local table of UI_Text_Keys (IR-M1: the OBJ_01 row), hidden when there is no Target. `ClueNotice` listens through `store.subscribeEvents` and shows the clue title (`clue.<ID>.title`) for 3 s per `CLUE_COLLECTED`, at most once per `` `${runId}:${seq}` ``, ignoring an event whose `runId` is not current; its played set and timer are cleared on unmount and through `channel.onRunReset`. `ClickToContinue` shows while the gate is `'room'` and the lock is not `'locked'`; its click calls `channel.pointerLock.request()`; a refused lock shows no error text (R9.6).
    - Exit check: `npx vitest --run src/ui/hud` → pass (counter reads `1/7` after CLUE_01; one notice per event id, none for a duplicate or a stale run, hidden after 3 s with fake timers; Click_To_Continue per lock state and one request per click; crosshair only when locked; Label_Bar shown and hidden with the Target); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/3.3: IR-M1 HUD`. Note fields: Task investigation-room/3.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/hud`, Open: none expected.
    - _Requirements: 3.3, 3.6, 9.1, 9.2, 9.6, 9.7, 9.8, 10.2, 10.3, 11.9, 12.1, 12.5, 12.6, 25.1_

  - [x] 3.4 Build the key router and the OBJ_01 close-up with Esc and X
    - ID: investigation-room/3.4
    - Covers: R9.3, R9.4, R9.5, R9.10, R10.4 (OBJ_01), R10.5, R11.1, R11.2, R11.5, R11.9 (layout), R14.1–R14.4, R24.1, R25.1; design "E key dispatch table", "Key routing and what Tab does", DD-8, DD-11
    - Depends on: 1.1, 2.1, 2.7
    - Owns: `src/ui/useRoomKeys.ts`, `src/ui/overlays/closeOverlay.ts`, `src/ui/overlays/OverlayLayer.tsx`, `src/ui/overlays/Obj01Closeup.tsx`, `src/ui/useRoomKeys.test.tsx`, `src/ui/overlays/Obj01Closeup.test.tsx`
    - Work:
      - `useRoomKeys(store, channel)`: one `window` `keydown` listener in an effect with cleanup, reading `inputGate`. In `'room'`, E with a Target runs its dispatch-table row (IR-M1: OBJ_01 dispatches `openObj01Closeup()` and sets `overlay` to `'OBJ_01'`; the channel releases the lock, R9.4); E with no Target does nothing (R10.5); `repeat` events of E are ignored. In `'overlay'`, Esc closes the open Overlay by key; W, A, S, D, E, Tab, Q and H do nothing (R11.5). Tab, Q and H arrive in 9.12 and 15.3.
      - `closeOverlay(store, channel, kind, { byClick })`: dispatches the kind's close Action (OBJ_01: `closeObj01Closeup()`), sets `overlay` to `null`, and only when `byClick` is true and the Game is back in Room_Mode calls `channel.pointerLock.request()` in the same call stack (R9.5). A key close never requests (R9.10).
      - `OverlayLayer`: renders the Overlay named by `channel.overlay` (IR-M1: OBJ_01); its layer `div` has `pointer-events: none` when nothing is open.
      - `Obj01Closeup`: the §6 passbook settlement of 300,000,000 VND, the three dated notebook entries and the sticky note with the PIN and the line about Minh's birthday, as DOM text marked `data-evidence`; an X button that closes with `byClick: true`; focus moves to X on open; laid out below the HUD top-left band (R11.9).
    - Exit check: `npx vitest --run src/ui/useRoomKeys.test.tsx src/ui/overlays` → pass, through a real store and channel: E on OBJ_01 dispatches once and opens; E with no Target leaves the state reference and `overlay` unchanged; Esc closes with no request; X closes with one request; reopening emits no second `CLUE_COLLECTED`; W/E while open do nothing; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/3.4: key router and OBJ_01 close-up`. Note fields: Task investigation-room/3.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/overlays`, Open: none expected.
    - _Requirements: 9.3, 9.4, 9.5, 9.10, 10.4, 10.5, 11.1, 11.2, 11.5, 11.9, 14.1, 14.2, 14.3, 14.4, 24.1, 25.1_

- [x] 4. Wire IR-M1 in the Composition_Root
  - Parallel: 4.1 runs alone in wave 3; it is the only writer of `src/app` and `src/main.tsx` in that wave.
  - [x] 4.1 Wire the channel, the five layers, the one Canvas and the native Pointer Lock port (Integration, wiring)
    - ID: investigation-room/4.1
    - Covers: R2.1, R2.2, R2.5, R2.6, R2.7, R3.1, R9.2, R9.3, R9.11, R11.9 (layer order), R26.1; design "`src/app`", "DOM layers and React mount points", "Native port", DD-12, DD-13
    - Depends on: 2.1, 2.3, 2.7, 3.1, 3.2, 3.3, 3.4
    - Owns: `src/app/compose.ts`, `src/app/compose.test.ts`, `src/app/App.tsx`, `src/app/App.test.tsx`, `src/app/pointerLockPort.ts`, `src/app/pointerLockPort.test.ts`, `src/app/DomPorts.tsx`, `src/app/DomPorts.test.tsx`, `src/app/app.css`, `src/main.tsx`; and `src/locales/ui.vi.ts`, `src/locales/ui.en.ts`, `src/ui/uiKeys.ts`, `src/ui/locale.test.ts` only for keys a wave-2 task reported missing
    - Work:
      - `pointerLockPort.ts`: `createPointerLockPort()` with `setTarget(el)`, `request()` (calls `target.requestPointerLock()` synchronously), `exit()` (calls `document.exitPointerLock()` only while `document.pointerLockElement` is non-null) and `isLockTarget(el)`. The only native Pointer Lock calls in the repo.
      - `compose.ts`: after the store, `const { channel, writers } = createInteractionChannel(store, port)`; return `{ ok: true, store, channel, world: { store, channel }, ui: { store, channel, pressureWriter: writers.pressure } }`. `writers` and the reset stay inside; `rewind-and-debrief` adds its controller line later. `ok: false` creates no channel.
      - `DomPorts.tsx`: one `pointerlockchange`/`pointerlockerror` pair on `document` in a `useEffect` with a cleanup that removes it, feeding `channel.pointerLock.onLockChange(port.isLockTarget(document.pointerLockElement))` and `.onLockError()`.
      - `App.tsx` `OkScreen`: START_MENU, CASE_SELECT and CASE_BRIEFING show only their Phase_Screen, with no Canvas. From ACT1 it mounts the five layers in fixed order (canvas 0, Effect_Layer 10, HUD 20, Overlay 30, Top_Layer 40; Effect_Layer and Top_Layer stay empty in IR-M1), one `Scene` that is not remounted across ACT1/ACT2, with `room={<Room/>}` and the ACT1/ACT2 slot (`PresentProps visible lighting="present"`, `PlayerRig`, `Targeting`, `InteractionMarkers`), `onLockTarget` wired to `port.setTarget`, `onPose` writing the observation-only `data-camera` attribute on the canvas layer, the HUD, `OverlayLayer`, `DomPorts` and the key router. The ACT3/ACT4 slot and layers stay empty until 16.1. The error screen is unchanged (R2.7).
      - `app.css`: full-viewport layers with their z-index bands; the Overlay layer passes clicks through when empty.
      - Gating: check that the IR-M1 entry flag from `PlayerRig` hides Click_To_Continue and blocks E until the Camera is at the Spawn_Point.
    - Exit check: `npx vitest --run src/app` → pass: one channel with `world.channel === ui.channel` and `world.store === ui.store`; no write handle or reset reachable from `channel`; `pressureWriter` only on `ui`; Phase_Screens render no canvas; ACT1 renders the five layers in order (with `Scene` mocked, since jsdom has no WebGL); `ok: false` shows the error screen and creates no channel; under StrictMode `DomPorts` leaves exactly one listener pair and removes it on unmount; `exit()` calls nothing without a locked element; the existing notebook integration test stays green. `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0. Manually: `npm run dev`, play menu → Room → Click_To_Continue → walk, and record the URL used.
    - Handoff evidence: commit `investigation-room/4.1: wire channel, layers, canvas and pointer lock port`. Note fields: Task investigation-room/4.1, Base/Head shas, Files = Owns actually changed, Commands → actual results, Try it: `npm run dev`, open the printed URL, Start → Case #01 → Accept → click to continue → hold W, Open: any UI_Text_Key added for a wave-2 task.
    - _Requirements: 2.1, 2.2, 2.5, 2.6, 2.7, 3.1, 9.2, 9.3, 9.11, 11.9, 26.1_

- [x] 5. Prove the IR-M1 path in the browser
  - Parallel: 5.1 and 5.2 own disjoint files and both need only 4.1 (and 2.6 for 5.1); wave 4.
  - [x] 5.1 Write the IR-M1 journey and the shared journey helper
    - ID: investigation-room/5.1
    - Covers: R10.6, R14.2, R14.3, R14.4, R26.1, R27.1, R27.2, R27.3, R27.4 (OBJ_01 close-up), R27.10 (OBJ_01 close-up); design "Playwright", DD-18
    - Depends on: 2.6, 4.1
    - Owns: `tests/e2e/helpers/journey.ts`, `tests/e2e/m1-path.spec.ts`
    - Work: `journey.ts` exports `playToRoom(page)` (open `/`, Start, Case #01, Accept, wait for Click_To_Continue, click it, wait for the crosshair) and small helpers: `holdKey(page, code, ms)`, `labelBar(page)`, `cameraPose(page)` (reads `data-camera`), `pointerLockHeld(page)` (`document.pointerLockElement !== null` through `page.evaluate`). Later journeys of both room specs import this file. `m1-path.spec.ts` plays R27.2 step by step: hold W with no mouse movement until `data-camera` stops changing at the Desk (z ≈ −0.25) and the Label_Bar names OBJ_01; E; the close-up shows the PIN note, the counter reads `1/7`, one Clue_Notice appears; Esc closes; Click_To_Continue is shown; click it; hold S until the Label_Bar hides; hold W until it names OBJ_01 again; E reopens with the counter still `1/7` and no new Clue_Notice; X closes; click Click_To_Continue if shown; hold S and see the Label_Bar hide. It also covers R27.3 (after the Esc close, W leaves `data-camera` unchanged; after the click, W changes it), R27.4 for the close-up (a click on its content and the Esc close leave `pointerLockHeld` false; the X click that returns to Room_Mode makes it true) and R27.10 (Esc and X each close it). Assertions use accessible names of the rendered text and observation markers only.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/m1-path.spec.ts` → pass locally; the CI `e2e` job → pass on the pushed branch; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `investigation-room/5.1: IR-M1 journey and shared helper`. Note fields: Task investigation-room/5.1, Base/Head shas, Files = Owns, Commands → actual results with the CI run URL, Try it: `npm run build && npm run test:e2e -- tests/e2e/m1-path.spec.ts --headed`, Open: the hold durations chosen and their margin over the 1.375 s walk.
    - _Requirements: 10.6, 14.2, 14.3, 14.4, 26.1, 27.1, 27.2, 27.3, 27.4, 27.10_

  - [x] 5.2 Write the Pointer Lock call-site boundary test
    - ID: investigation-room/5.2
    - Covers: R9.3; design "Exact click-to-request mapping", DD-12
    - Depends on: 4.1
    - Owns: `src/interaction/pointerLock.clickSites.test.ts`
    - Work: a node test that reads the source tree: `requestPointerLock` and `exitPointerLock` appear only in `src/app/pointerLockPort.ts`; `src/interaction/pointerLock.ts` contains no `document`, `requestPointerLock` or `exitPointerLock` token; `pointerLock.request(` appears only in an allow-list of production files, each tagged with its R9.3 row (IR-M1: `ClickToContinue.tsx`, `PointerLockGate.tsx`, `closeOverlay.ts`). 9.6 and 15.1 add their call sites to this list.
    - Exit check: `npx vitest --run src/interaction/pointerLock.clickSites.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/5.2: pointer lock call-site boundary test`. Note fields: Task investigation-room/5.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: add `channel.pointerLock.request()` to `Obj01Closeup.tsx` locally and rerun (expect failure, then revert), Open: none expected.
    - _Requirements: 9.3_

- [x] 6. Checkpoint IR-M1 — first playable path (demo)
  - ID: investigation-room/6 · Depends on: 1.1, 2.1–2.7, 3.1–3.4, 4.1, 5.1, 5.2 · Owns: no files (empty commit carrying the handoff note)
  - Exit check: on the merged head, `npm ci` → exit 0; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0; `npm run test:e2e` → pass locally and in the CI `e2e` job (run URL in the note).
  - Handoff evidence: commit `investigation-room/6: IR-M1 first playable path` (`git commit --allow-empty`). The note gives the exact commands `npm run dev` (Vite dev server; record the URL it printed and that was opened) and `npm run build && npm run preview` (http://localhost:4173), the URL actually tried, Commands → actual results, Try it: the playtest steps below, Open: one remaining risk, plus the reminder that deployment of `dist/` (CD) is not set up yet.
  - Review: required (playtest). Someone other than the implementer plays the build in a desktop browser and records browser, OS and result in the PR: menu → Start → Case #01 → Accept → click to continue → hold W to the Desk → the Label_Bar names OBJ_01 → E → close-up with the PIN note, counter `1/7`, one Clue_Notice → Esc closes → Click_To_Continue → click → E reopens, counter still `1/7`, no new notice → X closes → walk on with WASD and the mouse.
  - Ensure all tests pass, ask the user if questions arise.

### IR-M2 — Full scene, evidence and settings

IR-M2 starts after checkpoint 6, except the content task 7.1, which has no code dependency and runs in wave 0. The screens that read `getEvidenceMarks` (9.10 wastebasket Leaflet_Read on reopen, 10.1 laptop tab 2 marks on reopen, 10.2 phone thread 2 Officer_Findings on reopen) depend on case-engine/23.

- [x] 7. Apply the approved script and engine-locale wording
  - Parallel: 7.1 depends on nothing and owns files no other task of this spec writes; the graph places it in wave 0 beside 1.1. It must be merged before 8.1.
  - [x] 7.1 Script and engine-locale wording: OQ-9, C-8, C-9
    - ID: investigation-room/7.1
    - Covers: R25.4, R25.8; requirements OQ-9 and D-17; `rewind-and-debrief` requirements C-8 and C-9
    - Depends on: none (a base with the docs PR)
    - Owns: `docs/story/case-01-dem-xe-so.md`, `docs/story/case-01-dem-xe-so.vi.md`, `src/locales/vi.ts`, `src/locales/en.ts`, `src/locales/desk-zones.test.ts`
    - Work:
      - OQ-9: the §7 Assistant example in both scripts and the `hint.passcode` value name the Notebook_Zone: EN "The phone is locked. Try looking for a passcode note around the main desk."; VI "Điện thoại bị khóa, thử tìm ghi chú mật khẩu quanh mặt bàn chính xem".
      - C-8: Minh's §4 line in both scripts: EN "About twenty minutes ago I video-called home…" in place of "Half an hour ago I video-called home…"; VI "Khoảng hai mươi phút trước em gọi video về…" in place of "Nửa tiếng trước em gọi video về…". Search `src/locales` for the old line; today no engine locale string carries it (the briefing text is a UI_Text_Key that 1.1 writes with the new wording). If one does, change only that value.
      - C-9: the §5 Phone row, 23:15 column, in both scripts: EN "Right next to her hand, vibrating nonstop as the "Officer" messages arrive, then ringing when Minh calls"; VI "Nằm ngay cạnh tay, rung bần bật liên tục mỗi khi "Cán bộ" nhắn tin tới, rồi đổ chuông khi Minh gọi".
      - Values only: no engine key is added or removed, and `src/cases/case-01.test.ts` stays unmodified and green.
      - `desk-zones.test.ts` (R25.8): a table of the Text_Keys that name a Desk zone (`hint.area.OBJ_01` and `hint.passcode` for the Notebook_Zone, `hint.area.OBJ_04` for the Laptop_Zone). In each Language, each value contains its zone's fixed term ("main desk" / "mặt bàn chính", "work desk" / "bàn làm việc") and not the other zone's term, compared after lower-casing both sides. 8.1 adds the UI_Text_Keys that name a zone.
    - Exit check: `npx vitest --run src/locales/desk-zones.test.ts src/cases/case-01.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0 (and `npm run build` if the base has it); `git grep -n -F -e "Half an hour ago I video-called" -e "Nửa tiếng trước em gọi video" -e "passcode note around the desk." -e "quanh bàn làm việc xem" -e "vibrating nonstop when the" -e "liên tục khi" -- docs/story src/locales` → no output (exit 1).
    - Handoff evidence: commit `investigation-room/7.1: apply OQ-9, C-8 and C-9 wording`. Note fields: Task investigation-room/7.1, Base/Head shas, Files = Owns, Commands → actual results including the empty grep, Try it: read §4, §5 and §7 of both scripts, Open: the `rewind-and-debrief` C-7 trims of `beat.<n>.content` edit the same locale files and must start after this task is merged.
    - _Requirements: 25.4, 25.8_

- [x] 8. Land the IR-M2 foundation
  - Parallel: 8.1 runs alone in wave 6.
  - [x] 8.1 Author the IR-M2 UI text, the sound port types, the no-remote lint rule and the base text styles (Integration, foundation)
    - ID: investigation-room/8.1
    - Covers: R24.5 (base size), R25.3, R25.4, R25.6, R25.7, R25.8 (UI keys), R26.4; design "Locale and the `t()` helper", DD-16
    - Depends on: 6, 7.1
    - Owns: `src/locales/ui.vi.ts`, `src/locales/ui.en.ts`, `src/ui/uiKeys.ts`, `src/ui/locale.test.ts`, `src/locales/desk-zones.test.ts`, `src/ui/sound.ts`, `src/world/sound.ts`, `eslint.config.js`, `src/app/boundaries.test.ts`, `src/app/app.css`
    - Work:
      - UI_Text_Keys, VI from the VI script and EN from the EN script where the script gives the wording (R25.4), author's wording otherwise (R25.7): menu Language and Reduce effects labels; Coming_Soon_Notice close; briefing call labels; HUD bottom bar `Tab: Notebook | Q: Deduction board | H: Assistant (Hints)`, the Pause button `II`; Pause_Menu items (Language, Reduce effects, Play this case again, Resume) and the Restart_Confirmation text with Confirm and Cancel; Notebook title and empty message; the Label_Bar names and E-actions of OBJ_02–OBJ_05; the wastebasket, cabinet, laptop and phone texts of §6 (leaflet, loan note; photo, roof notice, bills, copied note; tabs, chart, "SYSTEM ERROR", address, Check Domain result, "Master Quang", the ad; lock screen "12 missed calls from Minh (Son)", PIN pad, both thread names, the thread 1 group messages and X-Ray result, the thread 2 messages, flood messages, `[TRANSFER 20,000,000 VND NOW]`, `[Close / Verify]`, the ID photo areas); the Image_Magnifier button "M", "Click a suspicious spot" and the turn-on line (R28.3, R28.6). Add every UI key that names a Desk zone to the `desk-zones.test.ts` table; extend the placeholder table in `locale.test.ts`.
      - Port types (type-only files, implemented by 11.1): `src/ui/sound.ts` exports `UiSound` with `play(cue)` and `stopAll()` for the call ring with rain, door lock click, rain, static burst; `src/world/sound.ts` exports `WorldSound` with the same shape for fluorescent buzz, louder clock tick, low thunder, window rattle and the three door knocks.
      - `eslint.config.js`: in `src/world` and `src/ui` production source, restrict `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` and `navigator.sendBeacon` (R26.4); add matching cases to `boundaries.test.ts`.
      - `app.css`: a font stack served by the operating system that covers Vietnamese diacritics (R25.6), and Evidence_Text at 16 CSS px or more by default (R24.5).
    - Exit check: `npx vitest --run src/ui/locale.test.ts src/locales/desk-zones.test.ts src/app/boundaries.test.ts` → pass; `git grep -n -F -e "Half an hour ago I video-called" -e "Nửa tiếng trước em gọi video" -- src/locales` → no output; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/8.1: IR-M2 UI text, sound ports and no-remote lint`. Note fields: Task investigation-room/8.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/locale.test.ts`, Open: keys written without script wording (R25.7), listed for the copy review at checkpoint 13.
    - _Requirements: 24.5, 25.3, 25.4, 25.6, 25.7, 25.8, 26.4_

- [x] 9. Build the IR-M2 scene, effects, settings and first evidence screens
  - Parallel: 9.1–9.16 own disjoint files and all run in wave 7 once 8.1 is merged; 9.10 also needs case-engine/23. Within the wave no task imports a file another wave-7 task creates.
  - [x] 9.1 Complete the Present state and place OBJ_02–OBJ_06
    - ID: investigation-room/9.1
    - Covers: R7.2, R7.3 (laptop and phone in the spawn view), R7.4, R7.5, R10.4 (OBJ_02–OBJ_05 targetable), R23.6, R23.13; design "Scope note on R7.3", OQ-4
    - Depends on: 6
    - Owns: `src/world/room/Room.tsx`, `src/world/room/roomBlocks.ts`, `src/world/room/roomBlocks.test.ts`, `src/world/room/layout.ts`, `src/world/room/layout.test.ts`, `src/world/assets/CREDITS.md`
    - Work: add the cabinet, side shelf, window and wall photo (OBJ_06 frame) to `roomBlocks`. Complete `PresentProps` (§5): cold blue-grey light with dark corners, chair pushed over, passbook torn and scattered on the Desk, the laptop screen glowing with red text lines (drawn as red bars, since World takes no text, R2.5; the readable text is on the Laptop screen), the phone face down with light around its edges (OQ-4), rain with lightning outside the window. Ambient lightning and light flicker stay at three flashes or fewer per second and, while Reduce effects is on, become a gradual brightness change of at least 0.5 s at the same moments (R23.6, R23.13). `lighting: 'dark'` fades the lights over 600 ms while Reduce effects is on, advancing only while `pauseOpen` is false (read through `WorldContext`). Set `PLACED_POINTS` to OBJ_01–OBJ_05 (OBJ_06 joins in 15.4). R7.3: put OBJ_05 at the desk end (§6 "Side shelf / desk end") so the phone is inside the spawn view, and update its anchor and its row in `layout.test.ts`, and send the new pose row to the spec owner for the design table; if no desk-end spot keeps the R10.6 walk targeting only `null`, OBJ_02 or OBJ_01 with OBJ_01 at the stop, keep the shelf anchor and record the owner question (does "in view" mean "visible as the Player turns") in `Open:`. `src/world/room/spawnWalk.test.ts` must stay green unmodified.
    - Exit check: `npx vitest --run src/world/room` → pass (including the unmodified `spawnWalk.test.ts`); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.1: full present state and object placement`. Note fields: Task investigation-room/9.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run dev`, enter the Room and look at the Desk, laptop and phone from the spawn, Open: the R7.3 phone decision.
    - _Requirements: 7.2, 7.3, 7.4, 7.5, 10.4, 23.6, 23.13_

  - [x] 9.2 Build the 3D Scare_Effects with once-per-event playback
    - ID: investigation-room/9.2
    - Covers: R1.4 (no SCARE_05), R3.6, R3.7, R3.9, R3.10, R23.1, R23.2, R23.4 (room darkening and knocks), R23.5, R23.6, R23.7; design "Light scares and Pressure_State", DD-7, D-6
    - Depends on: 6, 8.1
    - Owns: `src/world/scares/playback.ts`, `src/world/scares/playback.test.ts`, `src/world/scares/SceneScares.tsx`
    - Work: `playback.ts` is a pure guard with an injected scheduler: each `EventId` plays at most once, a part whose `runId` differs from the current one at the moment it acts is dropped with no output, and every pending delayed part is cancelled through `channel.onRunReset`. `SceneScares({ sound, onScarePlayed })` reads the store and channel from `WorldContext`, listens through `store.subscribeEvents` and owns its own tube light, lightning light and curtain-shadow meshes (positions from `layout.ts`). SCARE_01: the tube light flickers twice, then stays dim for the rest of the Run, with the buzz and the louder clock. SCARE_02: lightning through the window, a dark shadow behind the curtain that vanishes, thunder and a window rattle. SCARE_04: the Room darkens behind the phone screen and 3 s later three knocks play unless the Run changed (D-6). SCARE_05 and every other event are ignored (R1.4). With Reduce effects on, each flicker or flash becomes one gradual change of at least 0.5 s, started at the same moment with the same sounds; no effect exceeds three flashes per second. `onScarePlayed(scare)` lets 11.1 set the observation-only `data-last-scare` marker for R27.7.
    - Exit check: `npx vitest --run src/world/scares` → pass (duplicate delivery plays once; a knock due after a Restart is dropped; cancel runs on a Run change; a flash schedule never exceeds three per second); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.2: 3D scare effects`. Note fields: Task investigation-room/9.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/world/scares`, Open: none expected.
    - _Requirements: 1.4, 3.6, 3.7, 3.9, 3.10, 23.1, 23.2, 23.4, 23.5, 23.6, 23.7_

  - [x] 9.3 Play the §4 entry transition through `transitionPlaying`
    - ID: investigation-room/9.3
    - Covers: R6.4, R6.5, R8.7, R9.12 (no grant during a transition); design "Scripted_Camera_Move"
    - Depends on: 6, 8.1
    - Owns: `src/world/scriptedMove.ts`, `src/world/scriptedMove.test.ts`, `src/world/PlayerRig.tsx`, `src/ui/effects/EntryFade.tsx`, `src/ui/effects/EntryFade.test.tsx`
    - Work: `scriptedMove(from, to, durationMs, elapsedMs)` is a pure tween that ends exactly at `to`. `PlayerRig` replaces the IR-M1 one-frame entry: on mount from CASE_BRIEFING it plays a short Scripted_Camera_Move from just inside the door to `SPAWN_POINT` with `channel.transitionPlaying` true for its whole length, using frame deltas, then clears the flag. `EntryFade({ store, channel, sound })` shows the fade from black while `transitionPlaying` is true on entry and plays the door lock click, then rain, through `UiSound`.
    - Exit check: `npx vitest --run src/world/scriptedMove.test.ts src/ui/effects/EntryFade.test.tsx` → pass (tween ends at the Spawn_Point; fade shown and sounds called once in order while the flag is true); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.3: section 4 entry transition`. Note fields: Task investigation-room/9.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: the transition length chosen.
    - _Requirements: 6.4, 6.5, 8.7, 9.12_

  - [x] 9.4 Build the Effect_Layer, the red border, the heartbeat player and the glitch
    - ID: investigation-room/9.4
    - Covers: R3.10, R23.3 (glitch component), R23.4 (red border pulse), R23.5, R23.6, R23.10, R23.11, R23.12 (steady border), R24.2, R24.3, R29.2 (pressure readers); design "Light scares and Pressure_State", DD-14, DD-20
    - Depends on: 6, 8.1
    - Owns: `src/ui/effects/EffectLayer.tsx`, `src/ui/effects/FilmGrain.tsx`, `src/ui/effects/Vignette.tsx`, `src/ui/effects/Glitch.tsx`, `src/ui/effects/RedBorder.tsx`, `src/ui/effects/HeartbeatPlayer.tsx`, `src/ui/effects/pressurePlayback.ts`, `src/ui/effects/pressurePlayback.test.ts`, `src/ui/effects/RedBorder.test.tsx`, `src/ui/effects/HeartbeatPlayer.test.tsx`, `src/ui/effects/Glitch.test.tsx`
    - Work: `pressurePlayback(pressure, pauseOpen)` returns `'off'`, `'running'` or `'held'`. `HeartbeatPlayer({ audio })` renders nothing and drives the `HeartbeatAudio` port declared in its file (`start`, `pause`, `resume`, `stop`). `RedBorder` and `HeartbeatPlayer` read only `getPressure(getRunIdentity())`, `getPauseOpen()` and `getPreferences` in every Phase: both start, pulse and stop together; on `'held'` the player pauses and the border's pulse animation pauses, and both resume from there; a reset to off while held calls `stop()` and removes the border. With Reduce effects on the border is steady while `pressure` is on, sounds unchanged. `EffectLayer` mounts film grain, vignette, `RedBorder` and `HeartbeatPlayer`, all `pointer-events: none` and below the Overlay layer (R24.2). `Glitch({ sound })` is the SCARE_03 laptop glitch that 10.1 mounts inside the Laptop screen: on a SCARE_03 event (once per `EventId`, current Run only) it shows the red-and-black distorted AI face for 0.3 s with a static burst, or one tint change of at least 0.5 s with Reduce effects on; the covered text returns at full contrast when it ends (R24.3). No effect exceeds three flashes per second.
    - Exit check: `npx vitest --run src/ui/effects` → pass: `pressurePlayback` for every pair; with a fake `HeartbeatAudio` and the real store and channel, `pressure` written through `writers.pressure` in ACT1 then the pause opening calls `pause()` and pauses the border, closing calls `resume()`, a Restart confirmed while paused calls `stop()` and never `resume()`, Reduce effects gives a steady border with the same audio calls; the glitch plays once per event and lasts 0.3 s; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.4: effect layer, red border, heartbeat and glitch`. Note fields: Task investigation-room/9.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/effects`, Open: none expected.
    - _Requirements: 3.10, 23.3, 23.4, 23.5, 23.6, 23.10, 23.11, 23.12, 24.2, 24.3, 29.2_

  - [x] 9.5 Build the Image_Magnifier
    - ID: investigation-room/9.5
    - Covers: R17.5, R17.7, R28.1–R28.8; design "Magnifier", D-12
    - Depends on: 8.1
    - Owns: `src/ui/magnifier/ImageMagnifier.tsx`, `src/ui/magnifier/hitAreas.ts`, `src/ui/magnifier/ImageMagnifier.test.tsx`
    - Work: `useMagnifier(resetKey)` returns `{ active, toggle, turnOff }`, starts off on mount and turns off when `resetKey` (tab or thread) changes or the owning screen unmounts. `ImageMagnifier` shows the `[Image Magnifier]` button labelled M, pressed while active; a `KeyM` listener (by `code`) exists only while the button is shown; while active, a round lens with the enlarged area under the pointer replaces the cursor over the photo and the line "Click a suspicious spot" shows; while off, the turn-on line shows and the cursor is normal. `hitAreas.ts` holds the fixed rectangles of `SIX_FINGER`, `CERT_TEXT`, `INSIGNIA`, `NAMEPLATE` and `ACCOUNT` in photo-local coordinates and a pure `hitAt(photo, x, y)`. The magnifier dispatches nothing itself; 10.1 and 10.2 dispatch on a hit while active.
    - Exit check: `npx vitest --run src/ui/magnifier` → pass (each D-12 end condition: second press, M again, reset-key change, unmount; off on open; `hitAt` inside and outside every rectangle); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.5: image magnifier`. Note fields: Task investigation-room/9.5, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/magnifier`, Open: none expected.
    - _Requirements: 17.5, 17.7, 28.1, 28.2, 28.3, 28.4, 28.5, 28.6, 28.7, 28.8_

  - [x] 9.6 Build the Shared_Pause_Component, the settings controls and the Top_Layer
    - ID: investigation-room/9.6
    - Covers: R1.8 (component), R4.2, R4.3 (shared controls), R9.3, R9.5, R9.10, R11.4, R11.6, R11.8, R11.10, R22.1–R22.7, R23.10, R25.2, R29.3; DD-15
    - Depends on: 8.1
    - Owns: `src/ui/pause/PauseMenu.tsx`, `src/ui/pause/RestartConfirmation.tsx`, `src/ui/pause/TopLayer.tsx`, `src/ui/settings/SettingsControls.tsx`, `src/ui/pause/PauseMenu.test.tsx`, `src/ui/settings/SettingsControls.test.tsx`, `src/interaction/pointerLock.clickSites.test.ts`
    - Work: `TopLayer` shows `PauseMenu` while `getPauseOpen()` is true and `RestartConfirmation` while `getRestartConfirmation` is true, above every other layer. `PauseMenu` is opened and closed only through `channel.pause` (the HUD button in 9.7, `rewind-and-debrief` screens in ACT3); it remembers the focused element at open and restores it on close; it has Language and Reduce effects (`SettingsControls`, which dispatch `setLanguage`/`setReduceEffects` and keep focus on the changed control), Play this case again (`requestRestart()`) and Resume. While the Restart_Confirmation is not shown, Resume, X or Esc closes it; its own `keydown` listener handles Esc while it is open, so this works in ACT3 where the room router is unmounted. A Resume or X click calls `pause.close()` and then, only when `getPhase` is ACT1 and `overlay` is null, `channel.pointerLock.request()` in the same click (R9.5); it requests nothing with an Overlay below or in ACT3 (R9.10). `RestartConfirmation` says the run's progress will be erased; Confirm dispatches `confirmRestart()`; Cancel or Esc dispatches `cancelRestart()`; focus starts on Cancel. Add `PauseMenu.tsx` (Resume and X rows of R9.3) to the allow-list in `pointerLock.clickSites.test.ts`.
    - Exit check: `npx vitest --run src/ui/pause src/ui/settings src/interaction/pointerLock.clickSites.test.ts` → pass (open over an OBJ_01 close-up keeps it open below and restores focus on close; a Language change re-renders the Overlay below in the new Language with focus kept; Resume requests once in ACT1 Room_Mode and never with an Overlay below; Esc cancels the Restart_Confirmation; Confirm starts a new Run); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.6: pause menu, restart confirmation and top layer`. Note fields: Task investigation-room/9.6, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/pause`, Open: none expected.
    - _Requirements: 1.8, 4.2, 4.3, 9.3, 9.5, 9.10, 11.4, 11.6, 11.8, 11.10, 22.1, 22.2, 22.3, 22.4, 22.5, 22.6, 22.7, 23.10, 25.2, 29.3_

  - [x] 9.7 Complete the HUD: Stage, clock, Pause button, bottom bar and Label_Bar rows
    - ID: investigation-room/9.7
    - Covers: R9.7 (Pause button), R10.2 (OBJ_02–OBJ_05 rows), R11.9 (Pause button uncovered), R12.2, R12.3, R12.4, R25.2
    - Depends on: 8.1
    - Owns: `src/ui/hud/Hud.tsx`, `src/ui/hud/LabelBar.tsx`, `src/ui/hud/Hud.test.tsx`
    - Work: top left adds the objective and open question of `getStage`; top right shows `getClockLabel` and the Pause button `II`, which calls `channel.pause.open()` and requests no lock; the bottom bar shows in ACT1 and ACT2; the Pause button stays uncovered while an Object_Screen is open. `LabelBar` gains the OBJ_02–OBJ_05 rows.
    - Exit check: `npx vitest --run src/ui/hud` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.7: full HUD`. Note fields: Task investigation-room/9.7, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/hud`, Open: none expected.
    - _Requirements: 9.7, 10.2, 11.9, 12.2, 12.3, 12.4, 25.2_

  - [x] 9.8 Complete CaseSelect (Coming_Soon_Notice) and CaseBriefing (call sound)
    - ID: investigation-room/9.8
    - Covers: R5.4, R5.5, R6.1, R6.2; D-3
    - Depends on: 8.1
    - Owns: `src/ui/screens/CaseSelect.tsx`, `src/ui/screens/CaseBriefing.tsx`, `src/ui/screens/CaseSelect.test.tsx`, `src/ui/screens/CaseBriefing.test.tsx`
    - Work: CaseSelect shows the Coming_Soon_Notice while `getComingSoonNotice` returns a Text_Key, with a close button; the button or Esc dispatches `dismissComingSoonNotice()`. CaseBriefing takes a `UiSound` prop and plays the call ring with rain while it is shown, with no recorded voice (D-3), stopping when it unmounts.
    - Exit check: `npx vitest --run src/ui/screens/CaseSelect.test.tsx src/ui/screens/CaseBriefing.test.tsx` → pass (the notice state is built by setting `case01Finished` on a state reached through play, per the Engine fixtures); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.8: coming-soon notice and briefing call sound`. Note fields: Task investigation-room/9.8, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: none expected.
    - _Requirements: 5.4, 5.5, 6.1, 6.2_

  - [x] 9.9 Build the cabinet screen and the Notebook
    - ID: investigation-room/9.9
    - Covers: R11.1, R11.6, R11.7, R13.2, R13.3, R13.4 (X), R16.1, R24.1, R24.5, R24.6
    - Depends on: 8.1
    - Owns: `src/ui/overlays/Cabinet.tsx`, `src/ui/overlays/Notebook.tsx`, `src/ui/overlays/Cabinet.test.tsx`, `src/ui/overlays/Notebook.test.tsx`
    - Work: Cabinet shows the photo of Ms. Lan with Minh, the roof repair notice, the household bills and the copied note "Keep this absolutely confidential from your family", worded from §6. Notebook lists `getNotebook` cards in order with title and summary, or the empty-notebook message. Both mark Evidence_Text with `data-evidence`, have an X button that closes through `closeOverlay` with `byClick: true`, move focus to a safe control on open, and activate buttons only by click, Enter or Space.
    - Exit check: `npx vitest --run src/ui/overlays/Cabinet.test.tsx src/ui/overlays/Notebook.test.tsx` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.9: cabinet screen and notebook`. Note fields: Task investigation-room/9.9, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: none expected.
    - _Requirements: 11.1, 11.6, 11.7, 13.2, 13.3, 13.4, 16.1, 24.1, 24.5, 24.6_

  - [x] 9.10 Build the wastebasket screen
    - ID: investigation-room/9.10
    - Covers: R3.11, R11.1, R11.6, R11.7, R15.1–R15.5, R24.1
    - Depends on: 8.1, case-engine/23
    - Owns: `src/ui/overlays/Wastebasket.tsx`, `src/ui/overlays/Wastebasket.test.tsx`
    - Work: shows the crumpled ward police leaflet and the handwritten loan note of §6. Picking up the note shows its §6 text and dispatches `pickUpLoanNote()`; unfolding the leaflet shows its text and dispatches `readLeaflet()`; the screen closes without unfolding it. On open, while `getEvidenceMarks(state)?.leafletRead === true`, the leaflet is shown unfolded. The marks are read only through `getEvidenceMarks` (R3.11). X closes with `byClick: true`; focus starts on a safe control.
    - Exit check: `npx vitest --run src/ui/overlays/Wastebasket.test.tsx` → pass (close and reopen after reading shows the leaflet unfolded, through a real store); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.10: wastebasket screen`. Note fields: Task investigation-room/9.10, Base/Head shas (the base contains case-engine/23), Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 3.11, 11.1, 11.6, 11.7, 15.1, 15.2, 15.3, 15.4, 15.5, 24.1_

  - [x] 9.11 Build the phone screen shell, the lock screen and the PIN entry
    - ID: investigation-room/9.11
    - Covers: R11.1, R11.6, R11.7, R18.1–R18.5, R19.1, R23.14; DD-17
    - Depends on: 8.1
    - Owns: `src/ui/overlays/Phone.tsx`, `src/ui/overlays/phone/LockScreen.tsx`, `src/ui/overlays/phone/Messages.tsx`, `src/ui/overlays/Phone.test.tsx`, `src/ui/overlays/phone/LockScreen.test.tsx`
    - Work: `Phone({ store, channel, pressureWriter })` shows `LockScreen` iff `isPhoneLocked(state) === true` (the Selector can return the truthy `'UNAVAILABLE'`), otherwise `Messages`. `LockScreen`: "12 missed calls from Minh (Son)", a four-digit entry by digit keys (`Digit0`–`Digit9`, `Numpad0`–`Numpad9`) and by clicks, and the message of `getFindPasscodeMessage` while it returns a Text_Key. A complete entry dispatches `submitPin(digits)` and clears; every wrong submission shakes the lock screen (a motionless highlight with Reduce effects on, R23.14) and shows `getWrongPasscodeMessage`; no attempt limit, no waiting. `Messages` lists thread 1 ("REAL-WORLD INVESTMENT VIP CLUB (48 members)") and thread 2 ("Lt. Col. Hung — Department for Recovery of Frozen Capital"); opening one dispatches `openThread(n)` and keeps the shown thread as UI-local state. The thread bodies and `pressureWriter` use arrive in 10.2. X closes with `byClick: true`.
    - Exit check: `npx vitest --run src/ui/overlays/Phone.test.tsx src/ui/overlays/phone` → pass (wrong PIN twice shows the message both times; the PIN from OBJ_01 unlocks; `'UNAVAILABLE'` never shows the lock screen); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.11: phone shell, lock screen and PIN`. Note fields: Task investigation-room/9.11, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test files, Open: none expected.
    - _Requirements: 11.1, 11.6, 11.7, 18.1, 18.2, 18.3, 18.4, 18.5, 19.1, 23.14_

  - [x] 9.12 Extend the key router: E on OBJ_02–OBJ_05, Tab for the Notebook, Esc on every Object_Screen
    - ID: investigation-room/9.12
    - Covers: R9.10 (Tab close), R10.4 (OBJ_02–OBJ_05), R11.1, R11.5, R11.8 (router silent under the Restart_Confirmation), R13.1, R13.4, R13.5; DD-11
    - Depends on: 8.1
    - Owns: `src/ui/useRoomKeys.ts`, `src/ui/overlays/closeOverlay.ts`, `src/ui/useRoomKeys.test.tsx`
    - Work: dispatch-table rows OBJ_02 (`WASTEBASKET`, no Action), OBJ_03 (`examineObj03()`, `CABINET`), OBJ_04 (`LAPTOP`, no Action), OBJ_05 (`openPhone()`, `PHONE`). In Room_Mode, Tab opens the Notebook with `preventDefault()`, and the auto-repeat events of that press are part of it (R13.5); while the Notebook is open, Tab closes it by key with `preventDefault()`. On any other Object_Screen Tab is left to the browser's focus order. Esc closes the open Object_Screen or the Notebook by key. While the gate is `'none'` (pause, Restart_Confirmation) the router acts on no key.
    - Exit check: `npx vitest --run src/ui/useRoomKeys.test.tsx` → pass (each row dispatches once; held Tab does not close the Notebook it opened; a second Tab does; Tab inside the phone screen is not prevented; Esc with the Pause_Menu open does nothing in the router); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.12: router rows for OBJ_02-OBJ_05 and the notebook`. Note fields: Task investigation-room/9.12, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 9.10, 10.4, 11.1, 11.5, 11.8, 13.1, 13.4, 13.5_

  - [x] 9.13 Add the shared network recorder and wrap the IR-M1 journey
    - ID: investigation-room/9.13
    - Covers: R26.2, R26.3, R27.8
    - Depends on: 6
    - Owns: `tests/e2e/helpers/network.ts`, `tests/e2e/m1-path.spec.ts`
    - Work: `recordNetwork(page)` collects every request of the page; `expectSameOrigin(recorder, baseURL)` fails the test on any request to an origin other than the Static_Build's (`data:` and `blob:` allowed) and lists the offending URLs. Wrap `m1-path.spec.ts` with it. Every later journey of this spec wraps itself the same way.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/m1-path.spec.ts` → pass with the recorder on; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `investigation-room/9.13: network recorder for journeys`. Note fields: Task investigation-room/9.13, Base/Head shas, Files = Owns, Commands → actual results, Try it: add a request to another origin in a scratch test and see it fail, then remove it, Open: none expected.
    - _Requirements: 26.2, 26.3, 27.8_

  - [ ]* 9.14 Write property test for input blocked by an open Overlay
    - ID: investigation-room/9.14
    - **Property 4: An open Overlay accepts no movement or look input**
    - **Validates: Requirements 11.5, 9.1, 9.4**
    - Depends on: 6
    - Owns: `src/world/props/p4-overlay-blocks-input.test.ts`
    - Work: Engine states reached by legal Action sequences with the Engine fixtures, a channel with some Overlay open (or ACT2), generated held keys and mouse deltas; one frame of the `PlayerRig` rule (gate, lock state, `walkDisplacement`, `applyLook`) leaves the pose unchanged; `numRuns` ≥ 100; tagged.
    - Exit check: `npx vitest --run src/world/props/p4-overlay-blocks-input.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.14: property P4`. Note fields: Task investigation-room/9.14, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the file, Open: the shrunk counterexample if it ever fails.
    - _Requirements: 9.1, 9.4, 11.5_

  - [ ]* 9.15 Write property test for the Run-change reset of the Interaction_Channel
    - ID: investigation-room/9.15
    - **Property 6: A Run change resets every Interaction_Channel field to its new-Run value**
    - **Validates: Requirements 3.5, 3.10, 29.4, 29.6**
    - Depends on: 6
    - Owns: `src/interaction/props/p6-channel-reset.test.ts`
    - Work: generated writes to `target`, `overlay`, the lock and the contract (through the write handles), then a Restart through the real store; every field reads its new-Run value; `numRuns` ≥ 100; tagged.
    - Exit check: `npx vitest --run src/interaction/props/p6-channel-reset.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.15: property P6`. Note fields: Task investigation-room/9.15, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the file, Open: none expected.
    - _Requirements: 3.5, 3.10, 29.4, 29.6_

  - [ ]* 9.16 Write property test for Preference changes keeping progress
    - ID: investigation-room/9.16
    - **Property 7: Reduce_Effects and Language changes never change run progress**
    - **Validates: Requirements 23.10, 25.2**
    - Depends on: 6
    - Owns: `src/interaction/props/p7-preferences-keep-progress.test.ts`
    - Work: through the real store and channel, `setReduceEffects`/`setLanguage` interleaved with generated play Actions leave `getPhase`, `getCollectedClues`, `getSolvedConclusions`, `overlay`, the lock state and a pose stepped by the pure movement rule identical before and after each preference Action; `numRuns` ≥ 100; tagged. The design places this file in `src/app`, which belongs to Integration tasks, so it lives in `src/interaction/props/`.
    - Exit check: `npx vitest --run src/interaction/props/p7-preferences-keep-progress.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/9.16: property P7`. Note fields: Task investigation-room/9.16, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the file, Open: none expected.
    - _Requirements: 23.10, 25.2_

- [x] 10. Build the laptop, the phone threads with TRAP_01, and the menu settings
  - Parallel: 10.1, 10.2, 10.3 and 10.4 own disjoint files and run in wave 8; 10.1 and 10.2 need case-engine/23.
  - [x] 10.1 Build the laptop screen
    - ID: investigation-room/10.1
    - Covers: R3.11, R11.1, R11.6, R11.7, R17.1–R17.9, R23.3, R24.1, R24.2 (glitch exception), R28.1, R28.7; D-13
    - Depends on: 8.1, 9.4, 9.5, case-engine/23
    - Owns: `src/ui/overlays/Laptop.tsx`, `src/ui/overlays/Laptop.test.tsx`
    - Work: two browser tabs and a toolbar with `[Check Domain]` and `[Image Magnifier]`. Tab 1: the fake candlestick chart, the red "SYSTEM ERROR" dialog and `https://vn-protrade-vip99.example/withdraw`; `[Check Domain]` dispatches `checkDomain()` and shows the §6 result (registered 11 days ago, anonymous foreign server, not on the list of licensed financial services, warning signs to verify). Tab 2: the "Master Quang" photo with the certificate and the "Guaranteed 20% profit per day" ad, inspected with `ImageMagnifier` keyed on the tab; a click on the six-finger hand or the distorted certificate text while the magnifier is on dispatches `markTab2Anomaly('SIX_FINGER' | 'CERT_TEXT')`, any other click nothing. Found marks come from `getEvidenceMarks(state)?.tab2Anomalies` and the Check Domain result from `getCollectedClues` containing CLUE_04, so they show again on reopen (D-13). `Glitch` is mounted over the screen for SCARE_03. X closes with `byClick: true`.
    - Exit check: `npx vitest --run src/ui/overlays/Laptop.test.tsx` → pass (close and reopen keeps both anomalies and the domain result; a click with the magnifier off or outside the rectangles dispatches nothing); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/10.1: laptop screen`. Note fields: Task investigation-room/10.1, Base/Head shas (the base contains case-engine/23), Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 3.11, 11.1, 11.6, 11.7, 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7, 17.8, 17.9, 23.3, 24.1, 24.2, 28.1, 28.7_

  - [x] 10.2 Build the phone threads, TRAP_01 and the ACT1 pressure writer
    - ID: investigation-room/10.2
    - Covers: R3.11, R19.2–R19.14, R23.4 (border with heartbeat during the flood), R23.12, R24.4, R28.1, R28.7, R29.2 (ACT1 `pressure`); DD-14, DD-20
    - Depends on: 8.1, 9.5, 9.11, case-engine/23
    - Owns: `src/ui/overlays/Phone.tsx`, `src/ui/overlays/phone/Messages.tsx`, `src/ui/overlays/phone/Thread1.tsx`, `src/ui/overlays/phone/Thread2.tsx`, `src/ui/effects/FloodPressureSource.tsx`, `src/ui/overlays/phone/Thread1.test.tsx`, `src/ui/overlays/phone/Thread2.test.tsx`, `src/ui/effects/FloodPressureSource.test.tsx`
    - Work:
      - Thread 1: the §6 group messages and `[Account Check / X-Ray]`, enabled exactly while `getThread1View` returns `xRayEnabled: true`; X-Ray dispatches `xrayThread1()` and shows the §6 result (46/48 accounts created within one week, avatars with AI traits, messages exactly 3 s apart), also shown on open while `getCollectedClues` contains CLUE_06 (D-13).
      - Thread 2, all from `getThread2View`: while `floodVisible`, the §6 pop-up flood over the thread and the flashing Transfer_Button with no countdown (steady with Reduce effects on, each message at the same moment, R23.12); the Transfer_Button dispatches `pressTransfer()`; while `warningVisible`, the `warningKey` text with a close button dispatching `closeWarning()`; while `closeVerifyAvailable`, `[Close / Verify]` dispatching `closeVerify()`; while `messagesReadable`, the "Lt. Col. Hung" messages and ID photo unobstructed with the `ImageMagnifier` keyed on the thread; with the magnifier on and `officerMarkingEnabled`, a click on the insignia, name plate or receiving account dispatches `markOfficerFinding(...)`; otherwise nothing. Marked findings come from `getEvidenceMarks(state)?.officerFindings`.
      - Focus: a flood message never moves focus onto the Transfer_Button (R19.10); every phone control is reachable by Tab and Shift+Tab, with the Transfer_Button after `[Close / Verify]` (R19.13).
      - `FloodPressureSource({ pressureWriter, active })`, rendered by `Thread2` with `active` true exactly while the phone shows thread 2 and `floodVisible` is true: it writes `pressure` on (`periodMs` 600, tagged with the current Run) while active and off in the same render when it stops being active or unmounts (phone closed, thread switched, Close_Verify). It writes nothing when the pause opens or closes. `Phone` passes `pressureWriter` down through `Messages`.
    - Exit check: `npx vitest --run src/ui/overlays/phone src/ui/effects/FloodPressureSource.test.tsx` → pass (pressure on and off at the listed moments, unchanged under the pause; focus never on the Transfer_Button after a flood message; Tab order; reopen shows the X-Ray result and marked findings); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/10.2: phone threads, TRAP_01 and flood pressure`. Note fields: Task investigation-room/10.2, Base/Head shas (the base contains case-engine/23), Files = Owns, Commands → actual results, Try it: run the test files, Open: none expected.
    - _Requirements: 3.11, 19.2, 19.3, 19.4, 19.5, 19.6, 19.7, 19.8, 19.9, 19.10, 19.11, 19.12, 19.13, 19.14, 23.4, 23.12, 24.4, 28.1, 28.7, 29.2_

  - [x] 10.3 Add Language and Reduce effects to the start menu
    - ID: investigation-room/10.3
    - Covers: R4.1, R4.2, R4.3, R4.5, R25.2
    - Depends on: 9.6
    - Owns: `src/ui/screens/StartMenu.tsx`, `src/ui/screens/StartMenu.test.tsx`
    - Work: StartMenu shows the VI / EN choice and the Reduce effects switch through `SettingsControls`, with the values of `getPreferences`, next to Start; a change dispatches `setLanguage`/`setReduceEffects` and all visible text follows on the next render.
    - Exit check: `npx vitest --run src/ui/screens/StartMenu.test.tsx` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/10.3: start menu language and reduce effects`. Note fields: Task investigation-room/10.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 4.1, 4.2, 4.3, 4.5, 25.2_

  - [ ]* 10.4 Write property test for once-per-event scare playback
    - ID: investigation-room/10.4
    - **Property 5: Each Engine_Event plays at most once, and never for a stale run**
    - **Validates: Requirements 3.6, 3.7, 3.9, 3.10, 23.7**
    - Depends on: 9.2
    - Owns: `src/world/props/p5-event-once.test.ts`
    - Work: generated interleavings of SCARE events (duplicate `EventId`s, events of an earlier `runId`), Restarts and delayed-part firing times against the `playback.ts` guard with a fake scheduler; output happens at most once per `EventId` and never after the Run changed; `numRuns` ≥ 100; tagged. The design names `src/world/scares/events.props.test.ts`; this plan keeps one file per property under `props/`.
    - Exit check: `npx vitest --run src/world/props/p5-event-once.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/10.4: property P5`. Note fields: Task investigation-room/10.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the file, Open: none expected.
    - _Requirements: 3.6, 3.7, 3.9, 3.10, 23.7_

- [x] 11. Wire IR-M2 in the Composition_Root
  - Parallel: 11.1 runs alone in wave 9.
  - [x] 11.1 Wire the effects, sound ports, Top_Layer, Overlay routes and the document language (Integration, wiring)
    - ID: investigation-room/11.1
    - Covers: R2.6 (layers filled), R3.5, R3.10, R4.6, R6.2, R11.10, R23.1–R23.4 (sounds), R25.5, R26.3, R26.4, R27.7 (marker), R29.1, R29.3; design "`src/app`", DD-14
    - Depends on: 9.1–9.13, 10.1, 10.2, 10.3
    - Owns: `src/app/compose.ts`, `src/app/compose.test.ts`, `src/app/App.tsx`, `src/app/App.test.tsx`, `src/app/DomPorts.tsx`, `src/app/DomPorts.test.tsx`, `src/app/heartbeatAudio.ts`, `src/app/sound.ts`, `src/app/sound.test.ts`, `src/app/lang.test.tsx`, `src/main.tsx`, `src/ui/overlays/OverlayLayer.tsx`; and `src/locales/ui.vi.ts`, `src/locales/ui.en.ts`, `src/ui/uiKeys.ts`, `src/ui/locale.test.ts` only for keys a wave-7 or wave-8 task reported missing
    - Work:
      - `heartbeatAudio.ts` builds the `HeartbeatAudio` port and `sound.ts` builds the `UiSound` and `WorldSound` ports, all synthesized with Web Audio (no audio file, so nothing leaves the Static_Build, R26.3) and silent until the first click or key press of the Session, which `DomPorts` detects with one listener in an effect with cleanup (R4.6). Each port's `stopAll()` stops its sounds.
      - `App.tsx`: the Effect_Layer (`EffectLayer` with `HeartbeatPlayer` given the heartbeat port, and `EntryFade`) mounts from ACT1 through ACT4 outside the phase switch, so the same `RedBorder` and `HeartbeatPlayer` serve ACT3 (DD-14). The Top_Layer mounts `TopLayer`. The ACT1/ACT2 slot adds `SceneScares` with the `WorldSound` port and `onScarePlayed` writing the observation-only `data-last-scare` attribute on the canvas layer. CaseBriefing gets the `UiSound` port.
      - `OverlayLayer.tsx` routes `WASTEBASKET`, `CABINET`, `LAPTOP`, `PHONE` (with `pressureWriter` from `ui`) and `NOTEBOOK`.
      - `main.tsx` sets `document.documentElement.lang` to `vi` or `en` from `getPreferences` at mount and on every change (R25.5); `index.html` keeps `lang="vi"` as the default.
    - Exit check: `npx vitest --run src/app` → pass (each Overlay kind renders its screen; Effect_Layer and Top_Layer present from ACT1; no sound starts before a gesture; `lang` follows a Language change; a Restart stops every port's sounds within the same callback); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/m1-path.spec.ts` → pass.
    - Handoff evidence: commit `investigation-room/11.1: wire IR-M2 effects, sounds, pause and overlays`. Note fields: Task investigation-room/11.1, Base/Head shas, Files = Owns actually changed, Commands → actual results, Try it: `npm run dev`, play to the phone, unlock it with the PIN, open thread 2, open the Pause_Menu over the flood and close it, Open: any key added for a component task.
    - _Requirements: 2.6, 3.5, 3.10, 4.6, 6.2, 11.10, 23.1, 23.2, 23.3, 23.4, 25.5, 26.3, 26.4, 27.7, 29.1, 29.3_

- [x] 12. Prove IR-M2 in the browser
  - Parallel: 12.1 and 12.8 run in wave 10. 12.2–12.7 each own one spec file and run together in wave 11 after 12.1.
  - [x] 12.1 Add the navigation helper and the object-reach journey
    - ID: investigation-room/12.1
    - Covers: R7.4, R10.4 (OBJ_02–OBJ_05), R27.1, R27.10 (each M2 Object_Screen)
    - Depends on: 11.1
    - Owns: `tests/e2e/helpers/journey.ts`, `tests/e2e/navigation.spec.ts`
    - Work: `journey.ts` gains `walkTo(page, objId)`, which from the Spawn_Point turns and walks to the reachable pose of that point (the walk and pose in that point's row of the design's pose table) with keys and mouse moves until the Label_Bar names it, and `openObject(page, objId)` (`walkTo` then E). `navigation.spec.ts` reaches OBJ_01–OBJ_05 in turn, opens each and closes each once by Esc and once by X, wrapped in the network recorder.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/navigation.spec.ts` → pass locally and in the CI `e2e` job; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `investigation-room/12.1: navigation helper and object-reach journey`. Note fields: Task investigation-room/12.1, Base/Head shas, Files = Owns, Commands → actual results with the CI run URL, Try it: `npm run test:e2e -- tests/e2e/navigation.spec.ts --headed`, Open: the mouse-move-to-degrees factor the helper assumes.
    - _Requirements: 7.4, 10.4, 27.1, 27.10_

  - [x] 12.2 Write the VI and EN journey
    - ID: investigation-room/12.2
    - Covers: R25.2, R25.5, R27.6
    - Depends on: 12.1
    - Owns: `tests/e2e/locales.spec.ts`
    - Work: play the IR-M1 journey once in VI and once in EN (Language chosen on the start menu), checking the visible text at each step against `src/locales` (imported by the test) for that Language, and the `lang` attribute of the document; switch Language from the Pause_Menu over the OBJ_01 close-up and check the close-up re-renders in the new Language while staying open with focus kept. Wrapped in the network recorder.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/locales.spec.ts` → pass locally and in the CI `e2e` job.
    - Handoff evidence: commit `investigation-room/12.2: VI and EN journey`. Note fields: Task investigation-room/12.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the spec with `--headed`, Open: none expected.
    - _Requirements: 25.2, 25.5, 27.6_

  - [x] 12.3 Write the Reduce effects journey
    - ID: investigation-room/12.3
    - Covers: R23.5, R27.7
    - Depends on: 12.1
    - Owns: `tests/e2e/reduce-effects.spec.ts`
    - Work: with Reduce effects on from the start menu, open and close OBJ_01 for the first time and check that SCARE_01 still occurs at that close, through the `data-last-scare` marker and a canvas screenshot that differs from the one taken before the close. Wrapped in the network recorder.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/reduce-effects.spec.ts` → pass locally and in the CI `e2e` job.
    - Handoff evidence: commit `investigation-room/12.3: reduce effects journey`. Note fields: Task investigation-room/12.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the spec with `--headed`, Open: none expected.
    - _Requirements: 23.5, 27.7_

  - [x] 12.4 Write the TRAP_01 focus-safety journey
    - ID: investigation-room/12.4
    - Covers: R19.10, R19.13, R27.9
    - Depends on: 12.1
    - Owns: `tests/e2e/focus-safety.spec.ts`
    - Work: read the PIN from OBJ_01, unlock the phone, open thread 2; after the flood appears and after later flood messages, fail if the Transfer_Button holds focus, if E or Enter with the default focus produces the Mistaken_Transfer warning, or if Tab from the default focus does not reach the Transfer_Button after `[Close / Verify]`. Wrapped in the network recorder.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/focus-safety.spec.ts` → pass locally and in the CI `e2e` job.
    - Handoff evidence: commit `investigation-room/12.4: TRAP_01 focus-safety journey`. Note fields: Task investigation-room/12.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the spec with `--headed`, Open: none expected.
    - _Requirements: 19.10, 19.13, 27.9_

  - [x] 12.5 Write the Overlay and Pointer Lock matrix journey
    - ID: investigation-room/12.5
    - Covers: R9.3, R9.5, R9.10, R11.4, R13.4, R22.6, R27.4, R27.10 (IR-M2 Overlays and the Pause_Menu)
    - Depends on: 12.1
    - Owns: `tests/e2e/overlay-lock-matrix.spec.ts`
    - Work: for each Object_Screen and the Notebook: a click on its content requests no lock; Esc closes it with no lock and Click_To_Continue shown; X closes it and holds the lock; Tab closes the Notebook with no lock. With the Pause_Menu open over an Object_Screen, X or Resume closes only the Pause_Menu, keeps the Object_Screen open and requests no lock; Resume from Room_Mode holds the lock. Fail if Esc or X leaves an Overlay open. Lock is read through `document.pointerLockElement`. Wrapped in the network recorder.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/overlay-lock-matrix.spec.ts` → pass locally and in the CI `e2e` job.
    - Handoff evidence: commit `investigation-room/12.5: overlay and pointer lock matrix`. Note fields: Task investigation-room/12.5, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the spec with `--headed`, Open: none expected.
    - _Requirements: 9.3, 9.5, 9.10, 11.4, 13.4, 22.6, 27.4, 27.10_

  - [x] 12.6 Write the TRAP_01 one-click journey
    - ID: investigation-room/12.6
    - Covers: R19.5, R19.6, R19.7, R19.9, R27.11
    - Depends on: 12.1
    - Owns: `tests/e2e/trap-one-click.spec.ts`
    - Work: from START_MENU, unlock the phone with the PIN from OBJ_01, open thread 2, click the Transfer_Button once, check the warning text, close the warning, press `[Close / Verify]`, turn the magnifier on, mark one Officer_Finding and check that a Clue_Notice for CLUE_07 appears. Wrapped in the network recorder.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/trap-one-click.spec.ts` → pass locally and in the CI `e2e` job.
    - Handoff evidence: commit `investigation-room/12.6: TRAP_01 one-click journey`. Note fields: Task investigation-room/12.6, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the spec with `--headed`, Open: none expected.
    - _Requirements: 19.5, 19.6, 19.7, 19.9, 27.11_

  - [x] 12.7 Write the readable-evidence journey
    - ID: investigation-room/12.7
    - Covers: R24.1, R24.2, R24.3, R24.5, R24.6
    - Depends on: 12.1
    - Owns: `tests/e2e/readability.spec.ts`
    - Work: at 1280 × 720 and at 1920 × 1080, open every Object_Screen and the Notebook; for every `[data-evidence]` element check through `getComputedStyle` that it is DOM text of at least 16 CSS px with a contrast ratio of at least 4.5:1 against its background, and that no effect layer sits above it (elements from point), including while the TRAP_01 flood border is on. Wrapped in the network recorder.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/readability.spec.ts` → pass locally and in the CI `e2e` job.
    - Handoff evidence: commit `investigation-room/12.7: readable-evidence journey`. Note fields: Task investigation-room/12.7, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the spec, Open: how background colour is resolved for text over a gradient.
    - _Requirements: 24.1, 24.2, 24.3, 24.5, 24.6_

  - [ ]* 12.8 Write the static check that UI reads run facts only through Selectors
    - ID: investigation-room/12.8
    - Covers: R3.1, R3.11
    - Depends on: 11.1
    - Owns: `src/ui/selectors-only.test.ts`
    - Work: read every production file under `src/ui` and `src/world` and fail on a `.run.` property access or a `getState().` access other than through a Selector call.
    - Exit check: `npx vitest --run src/ui/selectors-only.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/12.8: selectors-only static check`. Note fields: Task investigation-room/12.8, Base/Head shas, Files = Owns, Commands → actual results, Try it: add `store.getState().run.leafletRead` to a UI file locally and rerun (expect failure, then revert), Open: none expected.
    - _Requirements: 3.1, 3.11_

- [x] 13. Checkpoint IR-M2 — full scene, evidence and settings
  - ID: investigation-room/13 · Depends on: 7.1, 8.1, 9.1–9.13, 10.1–10.3, 11.1, 12.1–12.7, case-engine/23 · Owns: no files (empty commit carrying the handoff note)
  - Exit check: on the merged head, `npm ci` → exit 0; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0; `npm run test:e2e` → pass locally and in the CI `e2e` job (run URL in the note).
  - Handoff evidence: commit `investigation-room/13: IR-M2 full scene, evidence and settings` (`git commit --allow-empty`). The note gives Commands → actual results, the optional tasks skipped (9.14–9.16, 10.4, 12.8), the R7.3 phone decision from 9.1, the UI keys written without script wording (from 8.1), Try it: `npm run build && npm run preview`, open http://localhost:4173 and play all five Object_Screens, the PIN, TRAP_01 and the Pause_Menu in VI and EN, Open: one remaining risk.
  - Review: required. A reviewer checks the VI and EN wording against the scripts (R25.4) and plays the build once with Reduce effects off and once with it on.
  - Ensure all tests pass, ask the user if questions arise.

### IR-M3 — Deduction and ACT3_Handoff

IR-M3 starts after checkpoint 13. Its last journey ends at the ACT3_Handoff marker, which `rewind-and-debrief` journeys start from.

- [ ] 14. Land the IR-M3 foundation
  - Parallel: 14.1 runs alone in wave 13.
  - [ ] 14.1 Author the IR-M3 UI text (Integration, foundation)
    - ID: investigation-room/14.1
    - Covers: R20.2–R20.7 (labels), R21.2 (panel), R25.3, R25.4, R25.7
    - Depends on: 13, rewind-and-debrief/3.1 (the shared locale window, see Notes)
    - Owns: `src/locales/ui.vi.ts`, `src/locales/ui.en.ts`, `src/ui/uiKeys.ts`, `src/ui/locale.test.ts`, `src/locales/desk-zones.test.ts`
    - Work: UI_Text_Keys for the Deduction_Board (title, Combine, Assistant, X, the two neutral messages of R20.5, the Reconstruct_Action label "Reconstruct the case"), the hint panel heading and the OBJ_06 Label_Bar name and E-action, from the scripts where they give the wording (§7). Extend the placeholder and Desk-zone tables if a new key needs it, and keep the check, added by `rewind-and-debrief/3.1`, that the union of `src/ui/uiKeys.ts` and `src/ui/flashback/uiKeys.ts` equals the VI and EN key sets.
    - Exit check: `npx vitest --run src/ui/locale.test.ts src/locales/desk-zones.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/14.1: IR-M3 UI text`. Note fields: Task investigation-room/14.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/locale.test.ts`, Open: keys written without script wording.
    - _Requirements: 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 21.2, 25.3, 25.4, 25.7_

- [ ] 15. Build the Deduction_Board, hints and the OBJ_06 path
  - Parallel: 15.1, 15.2, 15.3 and 15.4 own disjoint files and run together in wave 14.
  - [ ] 15.1 Build the Deduction_Board and the Reconstruct_Action
    - ID: investigation-room/15.1
    - Covers: R1.1, R9.5 (X closes to Room_Mode), R11.3 (X), R11.6, R20.2–R20.8, R21.1 (Assistant button), R21.3, R21.4, R21.5 (no marking), R24.1; D-5
    - Depends on: 14.1
    - Owns: `src/ui/overlays/DeductionBoard.tsx`, `src/ui/overlays/DeductionBoard.test.tsx`, `src/interaction/pointerLock.clickSites.test.ts`
    - Work: shows the cards of `getNotebook` and of `getSolvedConclusionCards`, each Conclusion with its heading and text; a click toggles a card's selection and a red string joins the selected cards; Combine dispatches `submitCombination(selected)` and clears the selection. Feedback compares `getSolvedCount` and `getWrongCombinationCount` before and after: a raised solved count shows the new Conclusion, a raised wrong count alone shows the "no conclusion" message, neither shows "nothing was formed" (R20.5). While `getConclusionChain` returns a value, the three Conclusions show as one chain in its order. The Reconstruct_Action shows exactly while `getReconstruct` returns `available: true`, with the line of `leadLineKey`, and one press dispatches `pressReconstruct()` once (repeat key events and a second click of a double click are ignored). The Assistant button dispatches `requestHint()`. While `getCurrentHint` is a `PAIR_HIGHLIGHT` or `FULL_HIGHLIGHT` hint its `cards` are marked yellow; a `RECONSTRUCT_POINTER` hint marks the Reconstruct_Action; `null` marks nothing. X dispatches `closeDeductionBoard()` and then, back in Room_Mode, calls `channel.pointerLock.request()` in the same click; add `DeductionBoard.tsx` to the call-site allow-list. The board holds no lock (the channel released it when the Phase left ACT1).
    - Exit check: `npx vitest --run src/ui/overlays/DeductionBoard.test.tsx src/interaction/pointerLock.clickSites.test.ts` → pass (the three R20.5 branches from stubbed Selector values, each shown once; chain order; one dispatch per Reconstruct press; hint marking per kind); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/15.1: deduction board and reconstruct`. Note fields: Task investigation-room/15.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 1.1, 9.5, 11.3, 11.6, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 20.8, 21.1, 21.3, 21.4, 21.5, 24.1_

  - [ ] 15.2 Add the hint panel and the OBJ_06 Label_Bar row
    - ID: investigation-room/15.2
    - Covers: R10.2 (OBJ_06 row), R21.2, R21.5; D-4
    - Depends on: 14.1
    - Owns: `src/ui/hud/HintPanel.tsx`, `src/ui/hud/Hud.tsx`, `src/ui/hud/LabelBar.tsx`, `src/ui/hud/Hud.test.tsx`
    - Work: `HintPanel` shows the text of `getCurrentHint().textKey` while it returns a value and nothing while it returns `null`; `Hud` mounts it in the HUD layer, which Object_Screens do not cover with hint text because H is not accepted on them (D-4). `LabelBar` gains the OBJ_06 row.
    - Exit check: `npx vitest --run src/ui/hud` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/15.2: hint panel and OBJ_06 label`. Note fields: Task investigation-room/15.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/hud`, Open: none expected.
    - _Requirements: 10.2, 21.2, 21.5_

  - [ ] 15.3 Extend the key router: Q, H, E on OBJ_06, the board keys and no room keys after ACT2
    - ID: investigation-room/15.3
    - Covers: R1.2 (keys), R10.4 (OBJ_06), R11.3 (Esc), R11.5, R20.1, R21.1; D-4
    - Depends on: 14.1
    - Owns: `src/ui/useRoomKeys.ts`, `src/ui/useRoomKeys.test.tsx`
    - Work: in `'room'`, Q dispatches `openDeductionBoard()`, H dispatches `requestHint()`, and E on OBJ_06 dispatches `openDeductionBoard()` with no local Overlay. In `'board'` (ACT2), Esc dispatches `closeDeductionBoard()` and requests no lock, H dispatches `requestHint()`, and no other key acts. H does nothing while an Object_Screen is open (D-4). In ACT3 and ACT4 the router acts on no key, even if it is still mounted for a render.
    - Exit check: `npx vitest --run src/ui/useRoomKeys.test.tsx` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/15.3: router keys for the board and hints`. Note fields: Task investigation-room/15.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 1.2, 10.4, 11.3, 11.5, 20.1, 21.1_

  - [ ] 15.4 Make OBJ_06 targetable, keep the pose across the board and stop World input after ACT2
    - ID: investigation-room/15.4
    - Covers: R1.2 (World input), R7.4 (OBJ_06), R7.6, R10.4 (OBJ_06); D-10, DD-13
    - Depends on: 13
    - Owns: `src/world/room/layout.ts`, `src/world/room/layout.test.ts`, `src/world/room/Room.tsx`, `src/world/PlayerRig.tsx`
    - Work: add OBJ_06 to `PLACED_POINTS` and make sure the wall photo renders at `WALL_PHOTO`. `PlayerRig` keeps the Camera untouched on ACT1 → ACT2 → ACT1 (it is not remounted and does not reset), and from ACT3 on it reads no key or mouse input and writes no Camera, because `cameraOwner` is no longer `'player'`. The layout test checks the OBJ_06 pose (the R10.6 stop, turned to yaw 241.5°, pitch −3.6°) against the full `PLACED_POINTS`, and that the R10.6 walk still ends on OBJ_01 with only `null`, OBJ_02 or OBJ_01 on the way.
    - Exit check: `npx vitest --run src/world` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/15.4: OBJ_06 target, pose keep and input stop`. Note fields: Task investigation-room/15.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the world tests, Open: none expected.
    - _Requirements: 1.2, 7.4, 7.6, 10.4_

- [ ] 16. Wire the Deduction_Board and the ACT3_Handoff
  - Parallel: 16.1 runs alone in wave 15.
  - [ ] 16.1 Wire the board in ACT2 and hand the screen over at ACT2 → ACT3 (Integration, wiring)
    - ID: investigation-room/16.1
    - Covers: R1.2, R1.4, R1.6, R1.7, R1.8, R1.9, R11.3 (shown exactly in ACT2), R20.8, R29.5; design "`src/app`", DD-13, DD-14
    - Depends on: 15.1, 15.2, 15.3, 15.4
    - Owns: `src/app/App.tsx`, `src/app/App.test.tsx`, `src/app/handoff.test.tsx`; and `src/locales/ui.vi.ts`, `src/locales/ui.en.ts`, `src/ui/uiKeys.ts`, `src/ui/locale.test.ts` only for keys a wave-14 task reported missing
    - Work: the Overlay layer shows `DeductionBoard` exactly while `getPhase` is ACT2. On the render in which `getPhase` turns ACT3: the board, the Reconstruct_Action, the HUD and Click_To_Continue are gone; the key router is unmounted; the lock is released (`port.exit()` if any is held); `pressure` is written off for the current Run through `writers.pressure` before anything of `rewind-and-debrief` renders, and this spec writes no other contract field afterwards except `pauseOpen` through the Shared_Pause_Component (R29.5); `SceneScares` unmounts and the `WorldSound` and `UiSound` ports stop every sound this spec started (R1.9); the heartbeat follows `pressure` and is not stopped separately. The Canvas stays mounted; in ACT3 and ACT4 the scene slot and the layers above the Effect_Layer render the children `rewind-and-debrief` supplies (empty until it integrates), and the Top_Layer stays mounted so its screens can open the Shared_Pause_Component through `channel.pause` (R1.7, R1.8). No SCARE_05 presentation exists in this spec (R1.4).
    - Exit check: `npx vitest --run src/app` → pass, with `handoff.test.tsx` playing to ACT2 through Actions on a real store (Scene mocked): after `pressReconstruct()` the same render has no board, Reconstruct_Action, HUD bottom bar or Click_To_Continue; the port's `exit()` ran if locked; `getPressure` reads off; every port's `stopAll()` ran; `channel.pause.open()` in ACT3 shows the Pause_Menu and Resume there requests no lock; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `investigation-room/16.1: deduction board wiring and ACT3 handoff`. Note fields: Task investigation-room/16.1, Base/Head shas, Files = Owns actually changed, Commands → actual results, Try it: `npm run dev`, solve the board and press Reconstruct; the screen empties to the Room with no HUD, Open: the slot props `rewind-and-debrief` fills.
    - _Requirements: 1.2, 1.4, 1.6, 1.7, 1.8, 1.9, 11.3, 20.8, 29.5_

- [ ] 17. Prove the full investigation in the browser
  - Parallel: 17.1 and 17.2 own disjoint files and run together in wave 16.
  - [ ] 17.1 Write the full-investigation journey and `playToAct3Handoff`
    - ID: investigation-room/17.1
    - Covers: R1.6, R7.6, R27.5, R27.8; RD-R22.1
    - Depends on: 16.1
    - Owns: `tests/e2e/helpers/journey.ts`, `tests/e2e/full-investigation.spec.ts`
    - Work: `journey.ts` gains `playToAct3Handoff(page, opts?)`, which plays the full investigation and returns at the ACT3_Handoff marker. `opts` is `{ language?: 'VI' | 'EN'; reduceEffects?: boolean; pressTransferOnce?: boolean }`: `language` and `reduceEffects` are set on the start menu before Start (the controls of 10.3), and `pressTransferOnce` presses the Transfer_Button once during TRAP_01 as 12.6 does and then closes the warning and uses `[Close / Verify]`, so that the Evaluate Scored_Fact exists for `rewind-and-debrief` journeys. With no `opts` the journey is the one described here. `journey.ts` also exports `restartToBriefing(page)` (from the Pause_Menu: Play this case again, Confirm, wait for CASE_BRIEFING) so a second Run can start without reloading. The handoff marker is: the Deduction_Board, the Reconstruct_Action and the HUD bottom bar absent from the DOM and `document.pointerLockElement === null`. `rewind-and-debrief` journeys import it from this path and depend on this task. `full-investigation.spec.ts` plays, in one journey, all seven clues through their Object_Screens, the PIN with one wrong PIN first, TRAP_01 handled with `[Close / Verify]` and no Transfer_Button click, all three Conclusions with one Wrong_Combination, and the Reconstruct press, and stops at the marker without checking anything `rewind-and-debrief` shows. It also checks that `data-camera` before Q equals `data-camera` after the board closes (R7.6). A second test in the same file calls `playToAct3Handoff(page, { language: 'VI', reduceEffects: true, pressTransferOnce: true })` and checks the same marker and `lang="vi"`. Wrapped in the network recorder.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/full-investigation.spec.ts` → pass locally and in the CI `e2e` job; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `investigation-room/17.1: full investigation journey and ACT3 handoff helper`. Note fields: Task investigation-room/17.1, Base/Head shas, Files = Owns, Commands → actual results with the CI run URL, Try it: `npm run test:e2e -- tests/e2e/full-investigation.spec.ts --headed`, Open: the journey's run time on CI.
    - _Requirements: 1.6, 7.6, 27.5, 27.8_

  - [ ] 17.2 Extend the Overlay and Pointer Lock matrix to the Deduction_Board
    - ID: investigation-room/17.2
    - Covers: R11.3, R20.8, R27.4, R27.10 (Deduction_Board)
    - Depends on: 16.1
    - Owns: `tests/e2e/overlay-lock-matrix.spec.ts`
    - Work: Q opens the board with no lock held; a click on a card requests no lock; Esc closes it with no lock and Click_To_Continue shown; X closes it and holds the lock; fail if Esc or X leaves it open.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/overlay-lock-matrix.spec.ts` → pass locally and in the CI `e2e` job.
    - Handoff evidence: commit `investigation-room/17.2: board rows in the overlay lock matrix`. Note fields: Task investigation-room/17.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the spec with `--headed`, Open: none expected.
    - _Requirements: 11.3, 20.8, 27.4, 27.10_

- [ ] 18. Checkpoint IR-M3 — deduction and ACT3_Handoff (handoff boundary)
  - ID: investigation-room/18 · Depends on: 14.1, 15.1–15.4, 16.1, 17.1, 17.2 · Owns: no files (empty commit carrying the handoff note)
  - Exit check: on the merged head, `npm ci` → exit 0; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0; `npm run test:e2e` → pass locally and in the CI `e2e` job (run URL in the note).
  - Handoff evidence: commit `investigation-room/18: IR-M3 deduction and ACT3 handoff` (`git commit --allow-empty`). The note says this head is the boundary where `rewind-and-debrief` takes over: the Reconstruct press empties the screen, and until `rewind-and-debrief` is integrated no call, flashback or debrief follows, so this checkpoint is not a demo of the call. Commands → actual results, Try it: `npm run build && npm run preview`, open http://localhost:4173 and play to Reconstruct, Open: one remaining risk.
  - Review: required.
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- **Start condition.** Every task starts only on a base that contains the merged docs PR (both room designs, the steering edit for `src/interaction` and `src/presentation`, and these task lists).
- **case-engine/22–23** (the Evidence_Marks_Selector) can run in parallel with all of IR-M1: nothing in IR-M1 depends on case-engine beyond what is already on `main`. Only 9.10, 10.1 and 10.2 read `getEvidenceMarks`, and they depend on case-engine/23; checkpoint 13 lists it too.
- **Content task 7.1** is listed under IR-M2 because checkpoint 13 needs it, but it depends on nothing and owns no file an IR-M1 task writes, so the graph schedules it in wave 0 beside 1.1, ahead of checkpoint 6. Checkpoint 6 does not include it. `rewind-and-debrief`'s C-7 trims edit the same engine locale files and start after 7.1 is merged.
- **Safe in parallel, per wave** (disjoint Owns, dependencies met):
  - Wave 0: 1.1 and 7.1.
  - Wave 1: 2.1, 2.3, 2.6, 2.7. Task 2.6 is this wave's only writer of `playwright.config.ts`, `ci.yml`, `.gitignore` and the Commands table.
  - Wave 2: 2.2, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4.
  - Wave 3: 4.1 alone (Integration). Wave 4: 5.1 and 5.2. Wave 5: checkpoint 6.
  - Wave 6: 8.1 alone (Integration). Wave 7: 9.1–9.16. Wave 8: 10.1–10.4. Wave 9: 11.1 alone (Integration). Wave 10: 12.1 and 12.8. Wave 11: 12.2–12.7. Wave 12: checkpoint 13.
  - Wave 13: 14.1 alone (Integration). Wave 14: 15.1–15.4. Wave 15: 16.1 alone (Integration). Wave 16: 17.1 and 17.2. Wave 17: checkpoint 18.
- **One implementer writes a file at a time.** Several files are owned by tasks in different waves, for example `src/ui/useRoomKeys.ts` (3.4, 9.12, 15.3), `src/ui/hud/Hud.tsx` (3.3, 9.7, 15.2), `src/world/room/layout.ts` and `Room.tsx` (2.3 or 3.1, 9.1, 15.4), `src/world/PlayerRig.tsx` (3.2, 9.3, 15.4), `tests/e2e/helpers/journey.ts` (5.1, 12.1, 17.1), `src/interaction/pointerLock.clickSites.test.ts` (5.2, 9.6, 15.1), `src/locales/desk-zones.test.ts` (7.1, 8.1, 14.1) and every Integration file. The later task starts from a base that already contains the earlier task's merge; two open branches never write the same file.
- **Integration tasks per wave.** Shared files change only in 1.1, 2.6 (Playwright and CI only), 4.1, 8.1, 11.1, 14.1 and 16.1, one per wave. A missing UI_Text_Key or config change found by a component task is reported to the integrator, not added by the component task.
- **Locale-file window shared with `rewind-and-debrief`.** `rewind-and-debrief/3.1` (its UI_Text_Keys) edits the same UI locale files as 8.1, 11.1, 14.1 and 16.1. The two specs' Integration tasks never run at the same time: `rewind-and-debrief/3.1` is scheduled right after 11.1 has merged, while this spec runs 12.1–12.8 and checkpoint 13 (none of them edits a locale file), and merges before 14.1 starts; 14.1 lists it in **Depends on**. This is the earliest window, and no other window is planned.
- **`rewind-and-debrief` dependencies.** Its `src/presentation` work can start once 2.1 (the Presentation_Contract) is merged. Its screens need the one Canvas and the ACT3 slot (16.1). Its journeys import `playToAct3Handoff(page)` from `tests/e2e/helpers/journey.ts` and depend on investigation-room/17.1. Its own lines in `src/app/compose.ts` and `src/app/App.tsx` land through an Integration task of the wave in which they merge.
- **File choices that fill gaps in the design** (no behavior change): `createInteractionChannel(store, port?)` takes the native Pointer Lock port as an optional second argument; the pure halves of `PlayerRig` live in `src/world/movement.ts`, the Room block list in `src/world/room/roomBlocks.ts`; `useSyncExternalStore` hooks exist once per layer (`src/ui/hooks.ts`, `src/world/hooks.ts`) because World and UI may not import each other; each property has its own file under `props/` instead of the design's shared file names, and P7 lives in `src/interaction/props/` because `src/app/**` belongs to Integration tasks; the sound port types are `src/ui/sound.ts` and `src/world/sound.ts`; `data-camera` and `data-last-scare` are observation-only markers for the journeys.
- **Optional tasks** (`*`): 9.14, 9.15, 9.16, 10.4 and 12.8. Every IR-M1 task is required, and the IR-M2/IR-M3 journeys are required because the requirements list them for those milestones.
- **Outside this plan** (not code): the independent playtest at checkpoint 6, the VI/EN copy review at checkpoint 13, and deployment of `dist/` (CD).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "7.1"] },
    { "id": 1, "tasks": ["2.1", "2.3", "2.6", "2.7"] },
    { "id": 2, "tasks": ["2.2", "2.4", "2.5", "3.1", "3.2", "3.3", "3.4"] },
    { "id": 3, "tasks": ["4.1"] },
    { "id": 4, "tasks": ["5.1", "5.2"] },
    { "id": 5, "tasks": ["6"] },
    { "id": 6, "tasks": ["8.1"] },
    { "id": 7, "tasks": ["9.1", "9.2", "9.3", "9.4", "9.5", "9.6", "9.7", "9.8", "9.9", "9.10", "9.11", "9.12", "9.13", "9.14", "9.15", "9.16"] },
    { "id": 8, "tasks": ["10.1", "10.2", "10.3", "10.4"] },
    { "id": 9, "tasks": ["11.1"] },
    { "id": 10, "tasks": ["12.1", "12.8"] },
    { "id": 11, "tasks": ["12.2", "12.3", "12.4", "12.5", "12.6", "12.7"] },
    { "id": 12, "tasks": ["13"] },
    { "id": 13, "tasks": ["14.1"] },
    { "id": 14, "tasks": ["15.1", "15.2", "15.3", "15.4"] },
    { "id": 15, "tasks": ["16.1"] },
    { "id": 16, "tasks": ["17.1", "17.2"] },
    { "id": 17, "tasks": ["18"] }
  ]
}
```
