# Design Document — `case-02-investigation-study`

## Overview

`case-02-investigation-study` specifies the 3D Study-Parlor runtime (`src/world/case02/`), the isolated Investigator Penlight channel (`src/interaction/case02PenlightState.ts`), the five psychological cyber-intrusion scares (`C2_SCARE_01`–`C2_SCARE_05`), the five interactive forensic overlays and 3-verdict Hypothesis Corkboard (`src/ui/case02/`), `Case02GameLayers` mounting in `src/app/App.tsx`, and the headless zero-OS-mouse-lock Playwright suite (`tests/e2e/helpers/virtualPointerLock.ts`, `tests/e2e/case-02-study-investigation.spec.ts`) for **Case #02: The Other End** (*Hồ sơ #02 — Đầu dây bên kia*).

It replaces the disposable v1 Case #02 room/overlay prototype at `Base: 701ab88` while keeping **100% of Case #01's world, art, flashlight, HUD, overlays, and tests untouched**.

The architecture rests on six concrete engineering pillars:

1. **Complete Scene-Graph Isolation from Case #01 (`R1.6`):** `Case02GameLayers` (`src/app/App.tsx`) mounts `<MargaretStudyRoom />` (`room` prop of `<Scene>`) and `<Case02PresentScene />`, `<Case02PlayerRig />`, `<Case02Targeting />`, `<Case02InteractionMarkers />`, `<InvestigatorPenlightRig />`, and `<Case02Scares />` (`slot` prop in `ACT1`/`ACT2`). Case #01's `<Room />`, `<PresentProps />`, `<PlayerRig />`, `<Targeting />`, `<FlashlightRig />`, `<SceneScares />`, and `<Hud />` are never imported or modified by Case #02.
2. **Node-Verified `7.6 m × 8.4 m × 3.05 m` 3-Zone Craftsman Blockout (`src/world/case02/case02Layout.ts`, `R5.1`–`R5.8`):** Pure TypeScript geometry constants define the SW Foyer Threshold, North Study & 3-Panel Storm Bay Alcove, and East Masonry Hearth & SE Reading Parlor: 10 pairwise-disjoint `Rect2` furniture colliders with `>= 1.25 m` inter-zone walkways, 23 3D `Box3` targeting occluders, 6 `Interaction_Point` anchors (`OBJ_01`–`OBJ_06`), 6 frame-rate-independent walked poses (`60 Hz` and `30 Hz`), and shared `CASE02_DESK_ANCHOR` + `CASE02_SEAT_FRAMINGS` exports for `case-02-rewind-and-notebook`.
3. **Constant 6-Light WebGL Graph & Dedicated Brass Penlight (`R8.1`–`R8.7`):** `case02PenlightState.ts` isolates `KeyF` penlight state from Case #01's `flashlightState.ts`. Across `ACT1` and `ACT2`, the entire scene keeps exactly **`1` `AmbientLight` + `4` `PointLight`s + `1` `SpotLight` (`castShadow={false}` on all 6)** permanently mounted—modulating `intensity` down to `0` when toggled OFF or dimmed during brownouts so Three.js `WebGLPrograms` compiles shaders **once** with zero toggle stalls.
4. **Deterministic Psychological Cyber-Intrusion Scares (`C2_SCARE_01`–`C2_SCARE_05`, `R9.1`–`R9.11`):** Pure `createCase02ScarePlayback` (`case02ScarePlayback.ts`) drives webcam LED double-blinks & phantom cursor twitches (`C2_SCARE_01`), Privacy Curtain blackouts & banker's-lamp dips (`C2_SCARE_02`), `26m 18s` hold static + 3 disconnect tones + sash rattles (`C2_SCARE_03`), cyan-white transformer arcs + glass reflection silhouettes + Grandfather Clock chimes (`C2_SCARE_04`), and `H3` yarn snaps (`C2_SCARE_05`), honoring `reduceEffects` (`>= 500 ms` smooth ramps, `<= 3` flashes/s) and freezing cleanly on `pauseOpen`.
5. **Five Selector-Driven Interactive Forensic Tools (`R11`–`R14`):** `BrowserDevToolsInspector` (`E1`), `TimelineSyncComparator` (`E2` & `E4`), `SourceDiffTracer` (`E6`), `CrossMatchWidget` (`E3`), and `DocumentForensicsLighttable` (`E5`), plus the SVG-yarn `Case02Board` (`ACT2`), read state solely through `src/engine/case02` Selectors (`getCase02InspectionMarks`, `getCase02BoardView`) with zero `.run` property accesses (`selectors-only.test.ts`).
6. **Zero-OS-Mouse-Lock Headless Playwright Protocol (`virtualPointerLock.ts`, `R17.1`–`R17.6`):** `page.addInitScript` virtualizes `requestPointerLock` / `exitPointerLock` / `pointerLockElement` in `chromium-headless` so E2E journeys drive the unmodified production `AppPointerLockPort` and `DomPorts` without ever invoking native Win32 cursor capture.

### Current Repository Baseline (`701ab88` / `156ec4a`) and Clean-Slate Transition

At `Base: 701ab88`, disposable v1 prototype files exist under `src/world/case02/` (`Case02PresentProps.tsx`, `Case02FlashbackScene.tsx`, `case02Blocks.ts`, `case02Blocks.test.ts`, `index.ts`) and `src/ui/case02/` (`Case02Briefing.tsx`, `Case02Hud.tsx`, `Case02LabelBar.tsx`, `Case02ClueNotice.tsx`, `Case02HintPanel.tsx`, `Case02OverlayLayer.tsx`, `useCase02RoomKeys.ts`, `Case02Board.tsx`, `Case02Act3.tsx`, `Case02Debrief.tsx`, `overlays/{NotebookCloseup,InvoicesOverlay,SessionLogShelf,MargaretComputer,MargaretPhone,Case02Journal}.tsx`, `case02-room.css`, `case02-board-debrief.css`, `Case02Room.test.tsx`, `Case02BoardDebrief.test.tsx`), while `src/app/App.tsx` temporarily passes `<Room />` + `<PlayerRig />` + `<Case02PresentProps />` into `Case02GameLayers`.

To keep `npm.cmd run typecheck`, `npm.cmd run lint`, and `npm.cmd run test` green after every intermediate task:
- `C2I-M1` adds the new `src/world/case02/` modules alongside `Case02PresentProps` (keeping `Case02PresentProps` re-exported from `src/world/case02/index.ts` until `C2I-M4` updates `src/app/App.tsx`).
- `C2I-M2` and `C2I-M3` upgrade `src/ui/case02/` overlays in place, replacing `SessionLogShelf.tsx` with `MantelKeepsakeOverlay.tsx` inside `Case02OverlayLayer.tsx` (`CABINET` slot for `OBJ_03`) and migrating `Case02Room.test.tsx` in the same task that updates `MargaretComputer`/`MargaretPhone`.
- `C2I-M4` updates `Case02Board.tsx` (with `Case02BoardDebrief.test.tsx`) and wires `<MargaretStudyRoom />` + `<Case02PresentScene />` + `<Case02PlayerRig />` + `<Case02Targeting />` + `<Case02InteractionMarkers />` + `<InvestigatorPenlightRig />` + `<Case02Scares />` in `src/app/App.tsx`, updating `src/app/case02.integration.test.tsx` (`E1` DOM anomaly flags) and deleting the superseded v1 files (`Case02PresentProps.tsx`, `case02Blocks.ts`, `case02Blocks.test.ts`) cleanly in that integration step.

---

## Architecture

### Module Dependency & Boundary Graph

```mermaid
flowchart LR
  subgraph c01["Case #01 Shared Infra (Read-Only, Unmodified)"]
    E1["src/engine (EngineStore, Phase)"]
    IC["src/interaction/{channel,pointerLock,inputGate,targetGeometry}"]
    SC["src/world/{Scene,PointerLockGate,collision,movement,scriptedMove}"]
    SH["src/ui/{pause/TopLayer,hud/ClickToContinue,overlays/closeOverlay}"]
  end

  subgraph c02e["Spec 1: case-02-the-other-end"]
    E2["src/engine/case02 (Case02Store, Actions, Selectors, Events)"]
    LC["src/locales/{case02.en,case02.vi,ui.ts t()}"]
    BR["src/app/{case02Bridge,compose}"]
  end

  subgraph c02i["Spec 2: case-02-investigation-study (THIS SPEC)"]
    PL["src/interaction/case02PenlightState.ts"]
    W2["src/world/case02/{case02Layout,MargaretStudyRoom,Case02PresentScene,<br/>Case02PlayerRig,Case02Targeting,InvestigatorPenlightRig,Case02Scares}"]
    U2["src/ui/case02/{Case02Briefing,Case02Hud,MargaretComputer,<br/>MargaretPhone,InvoicesOverlay,NotebookCloseup,MantelKeepsakeOverlay,Case02Board}"]
    AP["src/app/App.tsx (Case02GameLayers + Case02RoomSession)"]
    VP["tests/e2e/helpers/virtualPointerLock.ts"]
  end

  subgraph c02a["Spec 4: case-02-environment-art"]
    ART3D["src/world/case02/{case02Textures,art/*}"]
    ARTSVG["src/ui/case02/art/*"]
  end

  subgraph c02n["Spec 3: case-02-rewind-and-notebook"]
    PR2["src/presentation/case02/* + src/app/case02Sound.ts"]
  end

  W2 --> E2
  W2 --> IC
  W2 --> PL
  W2 --> SC
  W2 -.->|"C2A props/textures"| ART3D
  U2 --> E2
  U2 --> IC
  U2 --> PL
  U2 --> LC
  U2 --> SH
  U2 -.->|"C2A SVGs"| ARTSVG
  AP --> BR
  AP --> W2
  AP --> U2
  AP --> PR2
```

### Top-Down Architectural Floorplan (`7.6 m × 8.4 m`, Y-Up, `yaw 180° = -Z` North)

```text
                      NORTH (-Z, z = -4.20) — Colonial Storm Street & Maple Trees
        x = -3.80                     x = 0.00 (3-Panel Storm Bay Alcove)                 x = +3.80
        +---------------------------+========= BAY WINDOW [-1.35..+1.35] =========+---------------+
z=-4.12 | [5] NW_CREDENZA_BOX       |          (Wet Glass, Parted Curtains,       |               |
        |  x:[-3.75..-2.55]         |           Rain Streaks, Transformer Arc)    |               |
        |  z:[-4.12..-3.15]         |                 >= 1.75 m walkway           |               |
        |  * OBJ_02 (-3.05,-3.60)   |                                             |               |
z=-2.85 |    Cam2: (-3.05,-2.85)    |      +-------------------------------+      |               |
        |         \ >=1.26m         |      | [6] STUDY_DESK_BOX            |      |               |
z=-2.35 +----------+                |      |  x:[-1.50..+0.35]             |      |               |
        | [4] WEST |  >= 1.92 m     |      |  z:[-2.45..-1.65]             |      |               |
        | BOOKCASE |  walkway       |      |  * OBJ_01 (-1.10,-2.05) Plan  |      |               |
        | NORTH    |                |      |  * OBJ_04 (-0.15,-2.10) 24"PC |      |               |
z=-1.25 +----------+                |      +-------------------------------+      |               |
        |                           |         ^ Cam1:(-1.10,-1.35)  ^ Cam4:(-0.15,-1.35)          |
        | * OBJ_06 (-3.72,-0.50)    |                               +---------+   +---------------+
z=-0.50 |   CORKBOARD  <-- Cam6:(-2.85,-0.50)                       | [7]DESK |   | [8] FIREPLACE |
        |   (Catenary Yarn)         |                               |  CHAIR  |   |  HEARTH BOX   |
        |                           |            Cam3:(2.40,-0.30) -+->[0.55..|   | x:[2.70..3.80]|
z=+0.25 +----------+                |            faces +X (yaw 90)  |  1.15]  |   | z:[-1.10..0.50|
        | [3] WEST |                |                 >= 1.55 m     +---------+   | * OBJ_03      |
        | BOOKCASE |                |                   walkway                   |  (3.18,-0.30) |
        | SOUTH    |                |                                             +---------------+
z=+1.35 +----------+                |                  CENTRAL                    |  >= 1.25 m    |
z=+1.55 +-----------+               |               KASHAN CARPET                 |               |
        | [2] GRAND-|               |                  PARLOR          Cam5:(1.10,1.82)           |
        |  FATHER   |               |                    |             faces +X   +--------+      |
        |  CLOCK    |               |                    |                +------>| [9] SE |      |
        | (-3.48,   |               |                    |                        | END    |      |
        |   1.90)   |               |                    |                        | TABLE  |      |
z=+2.25 +-----------+               |                    v                        | *OBJ_05|------+
        |                           |       SPAWN_POINT (-1.10, +2.75)            +--------+ [10] |
        |                           |         (yaw 180°, pitch -22°)                       | WING-|
z=+3.15 +------------+              |                    ^                                 | BACK |
        | [1] FOYER  | >= 2.05 m    |                    | 1.50 s Entry Glide              | CHAIR|
        | HALL TREE  |   foyer      |       ENTRY_START (-1.10, +3.75)                     +------+
z=+4.05 +------------+              |         (yaw 180°, pitch -18°)                              |
        +---------------------------+===========[ DOOR x=-1.10 ]==================+---------------+
                                    SOUTH (+Z, z = +4.20) — Front Hallway Threshold
```

### `Case02Scares`, `InvestigatorPenlightRig`, & `pauseOpen` / `reduceEffects` State Machine

```mermaid
stateDiagram-v2
  [*] --> IdleLit: Run Start (runId = 1000, penlightOn = true)
  IdleLit --> ScareActive: Case02Event(C2_SCARE_01..05) && guard.accept(id)
  ScareActive --> ScareFrozen: pauseOpen === true (hold keyframe tMs & sway = 0)
  ScareFrozen --> ScareActive: pauseOpen === false (resume from held tMs)
  ScareActive --> IdleLit: Track reaches terminal keyframe
  IdleLit --> HandedOff: ACT2 -> ACT3 (synchronous release, stopAll, unmount)
  ScareActive --> HandedOff: ACT2 -> ACT3 (cancel timers, stopAll, unmount)
  IdleLit --> IdleLit: onRunReset(newRunId) -> clear played, reset penlightOn = true
  ScareActive --> IdleLit: onRunReset(newRunId) -> cancel timers <100ms, reset tracks
```

### Headless Zero-OS-Mouse-Lock Protocol (`virtualPointerLock.ts` <-> `AppPointerLockPort`)

```mermaid
sequenceDiagram
  participant PW as Playwright Test (chromium-headless)
  participant Shim as virtualPointerLock.ts (addInitScript)
  participant UI as ClickToContinue / Case02Board X
  participant Ch as case02.channel.pointerLock
  participant Port as src/app/pointerLockPort.ts (UNMODIFIED)
  participant Dom as src/app/DomPorts.tsx (UNMODIFIED)

  PW->>Shim: installVirtualPointerLock(page) before page.goto('/')
  PW->>UI: page.getByTestId('click-to-continue').click()
  UI->>Ch: channel.pointerLock.request() [stamps {runId, phase:'ACT1'}]
  Ch->>Port: port.request() -> canvas.requestPointerLock()
  Port->>Shim: Overridden HTMLElement.prototype.requestPointerLock()
  Note over Shim: ZERO Win32/OS cursor capture! Sets virtualLockedEl = canvas
  Shim->>Dom: document.dispatchEvent(new Event('pointerlockchange'))
  Dom->>Ch: onLockChange(port.isLockTarget(document.pointerLockElement))
  Note over Ch: acceptable === true -> state = 'locked' (Controls_Active!)
  PW->>Shim: virtualMouseLook(page, dx, dy) / keyboard.down('KeyW')
  Shim->>Dom: MouseEvent('mousemove', { movementX: dx, movementY: dy })
```

---

## Components and Interfaces

### 1. Canonical 3-Zone Room Layout (`src/world/case02/case02Layout.ts`)

Pure TypeScript module importing types only from `../../interaction/targetGeometry`, `../collision`, and `../room/layout` (`eslint.config.js` `worldBoundary` clean; Node-testable without WebGL):

```ts
// src/world/case02/case02Layout.ts
import type { Box3, CameraPose, Point3, PointId } from '../../interaction/targetGeometry';
import type { CollisionSet } from '../collision';
import type { Rect2 } from '../room/layout';

export const CASE02_POINT_IDS: readonly PointId[] = [
  'OBJ_01',
  'OBJ_02',
  'OBJ_03',
  'OBJ_04',
  'OBJ_05',
  'OBJ_06',
];

export const CASE02_ROOM_BOUNDS: Rect2 = {
  minX: -3.80,
  maxX: 3.80,
  minZ: -4.20,
  maxZ: 4.20,
}; // 7.60 m (X) x 8.40 m (Z)

export const CASE02_ROOM_HEIGHT = 3.05;
export const CASE02_EYE_HEIGHT = 1.60;
export const CASE02_SEATED_EYE_HEIGHT = 1.18;
export const CASE02_FOV_VERTICAL_DEG = 60;
export const CASE02_ASPECT_16_9 = 16 / 9;

export const CASE02_WALK_SPEED = 2.0;         // m/s, inside [1.5, 2.5]
export const CASE02_PLAYER_RADIUS = 0.30;     // m, body half-extent
export const CASE02_INTERACTION_RANGE = 2.0;  // m, nearest point on sphere
export const CASE02_INTERACTION_RADIUS = 0.40; // m, per-anchor sphere radius
export const CASE02_ENTRY_MOVE_MS = 1500;     // ms, threshold-to-spawn glide

export const CASE02_DOOR = { x: -1.10, z: 4.20, width: 1.04, height: 2.18 } as const;
export const CASE02_BAY_WINDOW = {
  x: 0.00,
  y: 1.55,
  z: -4.20,
  width: 2.70,
  height: 1.68,
  recessDepth: 0.42,
} as const;

export const CASE02_ENTRY_START: CameraPose = {
  x: -1.10,
  y: CASE02_EYE_HEIGHT,
  z: 3.75,
  yawDeg: 180,
  pitchDeg: -18,
};

export const CASE02_SPAWN_POINT: CameraPose = {
  x: -1.10,
  y: CASE02_EYE_HEIGHT,
  z: 2.75,
  yawDeg: 180,
  pitchDeg: -22,
};

// 10 pairwise-disjoint furniture AABBs (inter-zone walkways >= 1.25 m)
export const FOYER_HALL_TREE_BOX: Rect2 = { minX: -3.80, maxX: -3.15, minZ: 3.15, maxZ: 4.05 };
export const GRANDFATHER_CLOCK_BOX: Rect2 = { minX: -3.80, maxX: -3.16, minZ: 1.55, maxZ: 2.25 }; // center (-3.48, 1.90)
export const WEST_BOOKCASE_SOUTH_BOX: Rect2 = { minX: -3.80, maxX: -3.42, minZ: 0.25, maxZ: 1.35 };
export const WEST_BOOKCASE_NORTH_BOX: Rect2 = { minX: -3.80, maxX: -3.42, minZ: -2.35, maxZ: -1.25 };
export const NW_CREDENZA_BOX: Rect2 = { minX: -3.75, maxX: -2.55, minZ: -4.12, maxZ: -3.15 };
export const STUDY_DESK_BOX: Rect2 = { minX: -1.50, maxX: 0.35, minZ: -2.45, maxZ: -1.65 };
export const DESK_CHAIR_BOX: Rect2 = { minX: 0.55, maxX: 1.15, minZ: -1.55, maxZ: -0.95 };
export const FIREPLACE_HEARTH_BOX: Rect2 = { minX: 2.70, maxX: 3.80, minZ: -1.10, maxZ: 0.50 };
export const SE_END_TABLE_BOX: Rect2 = { minX: 1.40, maxX: 2.00, minZ: 1.54, maxZ: 2.10 };
export const SE_WINGBACK_CHAIR_BOX: Rect2 = { minX: 2.20, maxX: 3.15, minZ: 1.95, maxZ: 2.90 };

export const CASE02_DESK_ZONES = {
  plannerZone: { minX: -1.50, maxX: -0.62, minZ: -2.45, maxZ: -1.65 } as Rect2,  // holds OBJ_01
  computerZone: { minX: -0.62, maxX: 0.35, minZ: -2.45, maxZ: -1.65 } as Rect2,  // holds OBJ_04
} as const;

/** Shared desk & ACT3 seated framings consumed by case-02-rewind-and-notebook (aligned 1-to-1 with case02SeatFraming.ts). */
export const CASE02_DESK_ANCHOR: Point3 = { x: -0.58, y: 0.76, z: -2.05 };
export const CASE02_SEAT_FRAMINGS = {
  beat1: { x: -0.45, y: CASE02_SEATED_EYE_HEIGHT, z: -1.04, yawDeg: 174.51, pitchDeg: -10.84 },
  beat2: { x: -0.46, y: CASE02_SEATED_EYE_HEIGHT, z: -0.98, yawDeg: 177.86, pitchDeg: -13.65 },
  decision: { x: -0.42, y: CASE02_SEATED_EYE_HEIGHT, z: -1.00, yawDeg: 176.70, pitchDeg: -14.01 },
  outcomePopup: { x: -0.28, y: CASE02_SEATED_EYE_HEIGHT, z: -1.18, yawDeg: 171.96, pitchDeg: -8.57 },
  outcomeBookmark: { x: -0.38, y: CASE02_SEATED_EYE_HEIGHT, z: -1.08, yawDeg: 174.29, pitchDeg: -11.26 },
  outcomeEmily: { x: -0.26, y: CASE02_SEATED_EYE_HEIGHT, z: -1.06, yawDeg: 158.88, pitchDeg: -18.74 },
  notebookDebrief: { x: -0.58, y: CASE02_SEATED_EYE_HEIGHT, z: -0.96, yawDeg: 185.19, pitchDeg: -15.20 },
} as const satisfies Readonly<Record<string, CameraPose>>;

export const CASE02_COLLISION_SET: CollisionSet = {
  bounds: CASE02_ROOM_BOUNDS,
  boxes: [
    FOYER_HALL_TREE_BOX,
    GRANDFATHER_CLOCK_BOX,
    WEST_BOOKCASE_SOUTH_BOX,
    WEST_BOOKCASE_NORTH_BOX,
    NW_CREDENZA_BOX,
    STUDY_DESK_BOX,
    DESK_CHAIR_BOX,
    FIREPLACE_HEARTH_BOX,
    SE_END_TABLE_BOX,
    SE_WINGBACK_CHAIR_BOX,
  ],
};

export const CASE02_OBJ_ANCHORS: Readonly<Record<PointId, Point3>> = {
  OBJ_01: { x: -1.10, y: 0.80, z: -2.05 }, // Spiral Teacher's Planner on Study Desk (West)
  OBJ_02: { x: -3.05, y: 0.88, z: -3.60 }, // Redacted Wires & Invoice on NW Credenza
  OBJ_03: { x: 3.18, y: 1.56, z: -0.30 },  // Portrait & 34-Yr Plaque on East Hearth Mantel
  OBJ_04: { x: -0.15, y: 1.05, z: -2.10 }, // 24" All-in-One Desktop PC on Study Desk (East)
  OBJ_05: { x: 1.78, y: 0.74, z: 1.82 },   // Unlocked Portrait Smartphone on SE End-Table Dock
  OBJ_06: { x: -3.72, y: 1.52, z: -0.50 }, // West Wall 3D Catenary-Yarn Corkboard
};

const WALL = 0.12;
export const CASE02_OCCLUDERS: readonly Box3[] = [
  // 6 boundary slabs (West, East, North, South walls; Floor; Ceiling)
  { minX: -3.80 - WALL, maxX: -3.80, minZ: -4.20 - WALL, maxZ: 4.20 + WALL, minY: 0, maxY: CASE02_ROOM_HEIGHT },
  { minX: 3.80, maxX: 3.80 + WALL, minZ: -4.20 - WALL, maxZ: 4.20 + WALL, minY: 0, maxY: CASE02_ROOM_HEIGHT },
  { minX: -3.80, maxX: 3.80, minZ: -4.20 - WALL, maxZ: -4.20, minY: 0, maxY: CASE02_ROOM_HEIGHT },
  { minX: -3.80, maxX: 3.80, minZ: 4.20, maxZ: 4.20 + WALL, minY: 0, maxY: CASE02_ROOM_HEIGHT },
  { minX: -3.80, maxX: 3.80, minZ: -4.20, maxZ: 4.20, minY: -WALL, maxY: 0 },
  { minX: -3.80, maxX: 3.80, minZ: -4.20, maxZ: 4.20, minY: CASE02_ROOM_HEIGHT, maxY: CASE02_ROOM_HEIGHT + WALL },
  // Foyer Hall Tree & Grandfather Clock
  { ...FOYER_HALL_TREE_BOX, minY: 0, maxY: 1.95 },
  { ...GRANDFATHER_CLOCK_BOX, minY: 0, maxY: 2.28 },
  // West South & North Oak Bookcases
  { ...WEST_BOOKCASE_SOUTH_BOX, minY: 0, maxY: 2.15 },
  { ...WEST_BOOKCASE_NORTH_BOX, minY: 0, maxY: 2.15 },
  // NW Credenza body (top at y = 0.85 < OBJ_02.y = 0.88)
  { ...NW_CREDENZA_BOX, minY: 0, maxY: 0.85 },
  // Study Desk top slab (y in [0.71, 0.76] < OBJ_01.y = 0.80 & OBJ_04.y = 1.05) + 2 pedestals
  { minX: -1.50, maxX: 0.35, minZ: -2.45, maxZ: -1.65, minY: 0.71, maxY: 0.76 },
  { minX: -1.48, maxX: -1.12, minZ: -2.42, maxZ: -1.68, minY: 0, maxY: 0.71 },
  { minX: -0.03, maxX: 0.33, minZ: -2.42, maxZ: -1.68, minY: 0, maxY: 0.71 },
  // Pushed-aside Swivel Desk Chair (seat + backrest)
  { minX: 0.55, maxX: 1.15, minZ: -1.55, maxZ: -0.95, minY: 0, maxY: 0.48 },
  { minX: 0.98, maxX: 1.15, minZ: -1.52, maxZ: -0.98, minY: 0.48, maxY: 1.02 },
  // East Fireplace: raised brick hearth, chimney breast (minX = 3.28 > OBJ_03.x = 3.18), mantel shelf (maxY = 1.50 < 1.56)
  { minX: 2.70, maxX: 3.28, minZ: -1.10, maxZ: 0.50, minY: 0, maxY: 0.14 },
  { minX: 3.28, maxX: 3.80, minZ: -1.10, maxZ: 0.50, minY: 0, maxY: CASE02_ROOM_HEIGHT },
  { minX: 3.04, maxX: 3.28, minZ: -1.16, maxZ: 0.56, minY: 1.42, maxY: 1.50 },
  // SE End-Table (maxY = 0.71 < OBJ_05.y = 0.74) & SE Wingback Chair (seat + high back)
  { ...SE_END_TABLE_BOX, minY: 0, maxY: 0.71 },
  { minX: 2.20, maxX: 3.15, minZ: 1.95, maxZ: 2.90, minY: 0, maxY: 0.52 },
  { minX: 2.85, maxX: 3.15, minZ: 1.95, maxZ: 2.90, minY: 0.52, maxY: 1.16 },
  // West Corkboard oak backing frame (maxX = -3.75 < OBJ_06.x = -3.72)
  { minX: -3.80, maxX: -3.75, minZ: -1.15, maxZ: 0.15, minY: 1.05, maxY: 1.98 },
];

export const CASE02_PLACED_POINTS: readonly PointId[] = CASE02_POINT_IDS;
```

#### Node-Verified Walked Pose, Targeting, & Frustum NDC Tables

Every row below has been verified in Node against the exact `walkDisplacement`, `resolveMove`, `distanceTo`, `hasLineOfSight`, and `pickTarget` functions of `src/world/` and `src/interaction/`:

| Point | Anchor `(x, y, z)` | Walk Legs from `CASE02_SPAWN_POINT (-1.10, 2.75)` | Walked Pose `(x, y, z, yaw°, pitch°)` | `centerDist` | `sphereDist` (`<= 2.0 m`) | `perp` (`<= 0.40 m`) | `LOS` & `pickTarget` |
|---|---|---|---|---|---|---|---|
| **`OBJ_01`** | `(-1.10, 0.80, -2.05)` | `yaw 180°` until `STUDY_DESK_BOX` stops (`4.10 m`) | `(-1.10, 1.60, -1.35, 180°, -48°)` | `1.063 m` | `0.663 m` | `0.0151 m` | `true` -> `'OBJ_01'` *(also hit en route at `pitch -22°` for `z ∈ [0.18, -1.12]`, `40` frames @ `60 Hz`)* |
| **`OBJ_02`** | `(-3.05, 0.88, -3.60)` | `270°` `1.10 m` -> `180°` `5.50 m` -> `270°` `0.85 m` -> `180°` until `NW_CREDENZA_BOX` stops | `(-3.05, 1.60, -2.85, 180°, -44°)` | `1.040 m` | `0.640 m` | `0.0031 m` | `true` -> `'OBJ_02'` |
| **`OBJ_03`** | `(3.18, 1.56, -0.30)` | `180°` `3.05 m` -> `90°` until `FIREPLACE_HEARTH_BOX` stops (`3.50 m`) | `(2.40, 1.60, -0.30, 90°, -3°)` | `0.781 m` | `0.381 m` | `0.0009 m` | `true` -> `'OBJ_03'` |
| **`OBJ_04`** | `(-0.15, 1.05, -2.10)` | `90°` `0.95 m` -> `180°` until `STUDY_DESK_BOX` stops (`4.10 m`) | `(-0.15, 1.60, -1.35, 180°, -36°)` | `0.930 m` | `0.530 m` | `0.0041 m` | `true` -> `'OBJ_04'` |
| **`OBJ_05`** | `(1.78, 0.74, 1.82)` | `180°` `0.93 m` -> `90°` until `SE_END_TABLE_BOX` stops (`2.20 m`) | `(1.10, 1.60, 1.82, 90°, -52°)` | `1.096 m` | `0.696 m` | `0.0064 m` | `true` -> `'OBJ_05'` |
| **`OBJ_06`** | `(-3.72, 1.52, -0.50)` | `180°` `3.25 m` -> `270°` `1.75 m` | `(-2.85, 1.60, -0.50, 270°, -5°)` | `0.874 m` | `0.474 m` | `0.0039 m` | `true` -> `'OBJ_06'` |

**Spawn Vista Frustum NDC (`CASE02_SPAWN_POINT = (-1.10, 1.60, 2.75, 180°, -22°)`, `60° × 16:9`):**
- `OBJ_01` Planner: `(ndcX = 0.000, ndcY = +0.385, depth = 4.75 m)` — dead-center horizontal walk line.
- `OBJ_04` 24" Monitor: `(ndcX = +0.197, ndcY = +0.481, depth = 4.70 m)` — right of planner on study desk.
- `OBJ_06` Corkboard: `(ndcX = -0.839, ndcY = +0.651, depth = 3.04 m)` — framed on left Craftsman wall.
- `CASE02_BAY_WINDOW` (`0.00, 1.55, -4.20`): `(ndcX = +0.166, ndcY = +0.685, depth = 6.46 m)` — storm window framed above desk.
- `CASE02_SEAT_FRAMINGS.beat1` (`-0.45, 1.18, -1.04, 174.51°, -10.84°`): frames `OBJ_04` at `(+0.176, +0.121)` and `OBJ_01` at `(-0.726, -0.340)`.

---

### 2. Investigator Brass Penlight & Constant 6-Light WebGL Budget (`R8.*`)

#### Plain-TS Penlight Channel (`src/interaction/case02PenlightState.ts`)

```ts
// src/interaction/case02PenlightState.ts
// Dedicated Case #02 penlight toggle state (zero React/Three/DOM imports; never touches flashlightState.ts).
type Listener = () => void;

let penlightOn = true;
const listeners = new Set<Listener>();

export function getCase02PenlightOn(): boolean;
export function setCase02PenlightOn(on: boolean): void;
export function toggleCase02Penlight(): boolean;
export function resetCase02Penlight(): void; // resets penlightOn = true on Run reset
export function subscribeCase02Penlight(listener: Listener): () => void;
```

#### Pure Penlight Math (`src/world/case02/case02PenlightMath.ts`) & `<InvestigatorPenlightRig />`

```ts
// src/world/case02/case02PenlightMath.ts
import type { Quat, Vec3 } from '../flashlightMath';

export const PENLIGHT_COLOR = '#ffebd0';          // Warm brushed-brass tungsten cone
export const PENLIGHT_SPOT_INTENSITY = 22;
export const PENLIGHT_DISTANCE = 9.5;
export const PENLIGHT_ANGLE = 0.48;               // Tighter forensic inspection beam than Case #01 halogen
export const PENLIGHT_PENUMBRA = 0.68;
export const PENLIGHT_DECAY = 1.55;
export const PENLIGHT_AIM_PITCH_OFFSET_RAD = -0.045;
export const PENLIGHT_TARGET_DISTANCE = 4.2;
export const PENLIGHT_SPOT_LOCAL_OFFSET: Vec3 = Object.freeze({ x: 0.13, y: -0.10, z: -0.19 });
export const PENLIGHT_VIEWMODEL_OFFSET: Vec3 = Object.freeze({ x: 0.195, y: -0.145, z: -0.32 });
export const PENLIGHT_VIEWMODEL_ROTATION: readonly [number, number, number] = [0.05, 0.12, -0.06];

export type PenlightWorldPose = {
  readonly spotPosition: Vec3;
  readonly targetPosition: Vec3;
  readonly aimDirection: Vec3;
};

export function computePenlightWorldPose(cameraPos: Vec3, cameraQuat: Quat): PenlightWorldPose;
export function computePenlightSway(
  timeS: number,
  moveWeight: number,
  lookVelX: number,
  lookVelY: number,
  freezeOrReduced: boolean,
): { offsetX: number; offsetY: number; offsetZ: number; rotX: number; rotY: number; rotZ: number };
export function computePenlightIntensity(on: boolean, lightLevel: number): {
  spotIntensity: number;
  lensEmissive: number;
};
```

#### Constant 6-Light WebGL Shader Budget (`ACT1` & `ACT2`)

To satisfy both `case-02-investigation-study` (`R8.5`) and `case-02-environment-art`'s `perfProbe` budget (`<= 4 PointLights + 1 AmbientLight + <= 1 SpotLight`, `drawCalls <= 165`, `triangles <= 45,000`) with **zero runtime WebGL shader recompilations**, every light below stays mounted across `ACT1`/`ACT2` with `castShadow={false}`:

| # | Light Node Name | Type | Owner Component | World Position `(x, y, z)` | Base Color & Intensity | Scare / Toggle Modulation |
|---|---|---|---|---|---|---|
| 1 | `ambient-study` | `AmbientLight` | `Case02PresentScene` | scene-wide | `#222938` · `0.42` | Drops to `0` only on `ACT3` `cut` |
| 2 | `point-bankers-desk` | `PointLight` #1 | `Case02PresentScene` | `(-0.62, 1.18, -1.96)` | `#ffcf88` · `1.85` (`d=4.6`) | Dips to `25%` -> `85%` during `C2_SCARE_02` brownout |
| 3 | `point-hearth-embers` | `PointLight` #2 | `Case02PresentScene` | `(2.92, 0.42, -0.30)` | `#ff6d38` · `1.15` (`d=4.2`) | Subtle `0.12 Hz` ember breath (steady under `reduceEffects`) |
| 4 | `point-parlor-lamp` | `PointLight` #3 | `Case02PresentScene` | `(2.06, 1.48, 2.38)` | `#ffd9a0` · `1.45` (`d=4.5`) | Steady warm reading pool over `OBJ_05` dock |
| 5 | `point-bay-storm` | `PointLight` #4 | `Case02PresentScene` | `(0.00, 1.85, -4.05)` | `#7fa4d8` · `0.65` (`d=6.8`) | Surges to `#c9f2ff` · `28.0` during `C2_SCARE_04` Transformer Arc |
| 6 | `penlight-spot` | `SpotLight` #1 | `InvestigatorPenlightRig` | camera-relative | `#ffebd0` · `22.0` (`d=9.5`) | `intensity = 0` when `KeyF` toggles penlight `OFF` (stays mounted!) |

---

### 3. Five Psychological Cyber-Intrusion Scares (`case02ScarePlayback.ts` & `<Case02Scares />`, `R9.*`)

```ts
// src/world/case02/sound.ts (port type shared 1-to-1 with src/app/case02Sound.ts in case-02-rewind-and-notebook;
// C2I provides NOOP_CASE02_WORLD_SOUND fallback until C2N/9.1 wires createCase02WorldSound)
export type Case02WorldSoundCue =
  | 'penlightClick'
  | 'webcamRelayClick'
  | 'privacyCurtainSeek'
  | 'deadAirDisconnect'
  | 'windowSashRattle'
  | 'transformerArcChime'
  | 'yarnSnap';

export interface Case02WorldSound {
  play(cue: Case02WorldSoundCue): void;
  stopAll(): void;
}

export const NOOP_CASE02_WORLD_SOUND: Case02WorldSound = {
  play: () => undefined,
  stopAll: () => undefined,
};
```

```ts
// src/world/case02/case02ScarePlayback.ts
// Pure TypeScript (no React, Three, or system clock).
import type { Case02Event, Case02EventId, Case02ScareId } from '../../engine/case02';
import type { Scheduler } from '../scares/playback';
import type { Case02WorldSound, Case02WorldSoundCue } from './sound';

export type Case02RoomScareId =
  | 'C2_SCARE_01'
  | 'C2_SCARE_02'
  | 'C2_SCARE_03'
  | 'C2_SCARE_04'
  | 'C2_SCARE_05';

export type Case02ScareTrack =
  | 'webcamLed'        // 0..1 emissive intensity on OBJ_04 AllInOneMonitor3D green LED
  | 'bankersDip'       // multiplier 0.25..1.0 on point-bankers-desk & BankersLamp3D shade
  | 'windowSash'       // 0..1 sash vibration & sheer curtain gust on BayWindowAlcove
  | 'transformerArc'   // 0..1 cyan-white surge on point-bay-storm & exterior pole silhouette
  | 'chairSilhouette'  // 0..1 opacity on wet bay-glass reflection silhouette mesh
  | 'yarnSnap';        // 0..1 slack/recoil factor on CorkPinboard3D H3 yarn tube

export type Keyframe = { readonly atMs: number; readonly value: number };
export type PlannedCase02Sound = { readonly atMs: number; readonly cue: Case02WorldSoundCue };
export type Case02ScarePlan = {
  readonly tracks: Readonly<Partial<Record<Case02ScareTrack, readonly Keyframe[]>>>;
  readonly sounds: readonly PlannedCase02Sound[];
};

/** Shared mutable signal snapshot read each frame by Case02PresentScene & C2A art props. */
export type Case02ScareSignals = {
  runId: number;
  webcamLed: number;        // rest 0 -> settles at 0.45 after C2_SCARE_01
  bankersMultiplier: number;// rest 1 -> dips to 0.25 then settles at 0.85 after C2_SCARE_02
  windowSash: number;       // rest 0
  transformerArc: number;   // rest 0
  chairSilhouette: number;  // rest 0
  yarnSnap: number;         // rest 0 -> settles at 1.0 once H3 yarn snaps on C2_SCARE_05
};

export function isCase02RoomScare(scare: Case02ScareId): scare is Case02RoomScareId;
export function case02ScarePlan(scare: Case02ScareId, reduceEffects: boolean): Case02ScarePlan | null;
export function sampleCase02Track(keys: readonly Keyframe[], elapsedMs: number): number;
/** Advances virtual scare clock only while `!pauseOpen` (R9.9). */
export function advanceScareClock(currentMs: number, deltaSec: number, pauseOpen: boolean): number;
export function createCase02ScarePlayback(deps: {
  currentRunId: () => number;
  scheduler: Scheduler;
  sound: Case02WorldSound;
  start: (scare: Case02RoomScareId) => void;
  onScarePlayed?: ((scare: Case02RoomScareId) => void) | undefined;
}): {
  handle(event: Case02Event, reduceEffects: boolean): void;
  cancel(): void;
};
```

**Keyframe Schedules (`FULL` vs `REDUCED`, verified `<= 3` flashes/s under `MAX_FLASHES_PER_SECOND`):**
- **`C2_SCARE_01` (*Webcam LED & Phantom Cursor*):**
  - `FULL`: `webcamLed: [(0,0), (50,1), (140,0.08), (340,1), (460,0.12), (760,0.45)]` (`2` pulses), `sounds: [{ atMs: 0, cue: 'webcamRelayClick' }]`.
  - `REDUCED`: `webcamLed: [(0,0), (600,0.45)]` (`0` flashes, smooth `600 ms` ramp), same sound.
- **`C2_SCARE_02` (*Privacy Curtain & Banker's Lamp Brownout*):**
  - `FULL`: `bankersDip: [(0,1), (90,0.25), (260,0.55), (440,0.28), (1100,0.85)]`, `sounds: [{ atMs: 0, cue: 'privacyCurtainSeek' }]`.
  - `REDUCED`: `bankersDip: [(0,1), (650,0.85)]` (`0` flashes), same sound.
- **`C2_SCARE_03` (*`26m 18s` Dead Air Echo & Sash Rattle*):**
  - `FULL`: `windowSash: [(0,0), (180,0.85), (520,0.35), (900,0)]`, `sounds: [{ atMs: 0, cue: 'deadAirDisconnect' }, { atMs: 420, cue: 'windowSashRattle' }]`.
  - `REDUCED`: `windowSash: [(0,0), (600,0.25), (1200,0)]`, same sounds (zero human voice/accent).
- **`C2_SCARE_04` (*Transformer Arc, Chair Reflection Silhouette, & Clock Chime*):**
  - `FULL`: `transformerArc: [(0,0), (60,1), (200,0.35), (720,0)]`, `chairSilhouette: [(0,0), (140,0.72), (680,0.72), (1090,0)]`, `sounds: [{ atMs: 0, cue: 'transformerArcChime' }]` *(whose WebAudio recipe in `case02Sound.ts` embeds the `420 ms` `F2`/`C2` Grandfather Clock strike)*.
  - `REDUCED`: `transformerArc: [(0,0), (600,0.32), (1200,0)]`, `chairSilhouette: [(0,0), (600,0.45), (1200,0)]`, same sound.
- **`C2_SCARE_05` (*Echo Chamber Yarn Snap*):**
  - `FULL`: `yarnSnap: [(0,0), (110,1.0)]`, `sounds: [{ atMs: 0, cue: 'yarnSnap' }]`.
  - `REDUCED`: `yarnSnap: [(0,0), (550,1.0)]`, same sound.

---

### 4. `Case02_World` Scene & Rig Components (`src/world/case02/`)

| File | Responsibility & Props | Milestone |
|---|---|---|
| `case02Layout.ts` | Canonical room bounds, 10 `Rect2` colliders, 23 `Box3` occluders, 6 anchors, walked poses, `CASE02_DESK_ANCHOR`, `CASE02_SEAT_FRAMINGS` | `C2I-M1` |
| `case02StudyBlocks.ts` | Pure architectural block/trim descriptor generator derived from `case02Layout.ts` (3 zones, shaker wainscot bands, coffered ceiling beams, recessed North Bay Alcove, doorway frame, hearth corbels); Node-tested before WebGL | `C2I-M1` |
| `MargaretStudyRoom.tsx` | Shared static room shell (`<MargaretStudyRoom />`) mounted outside `<Scene>`'s `slot` so one WebGL `<Canvas>` persists from `ACT1` through `ACT4`; hosts `C2A` PBR textures when available, all meshes `raycast={noRaycast}` | `C2I-M1` |
| `Case02PresentScene.tsx` | `Case02PresentScene({ case02Store, channel, visible, lighting })` — mounts the `1 AmbientLight + 4 PointLights` rig and `20:45` study props (`GrandfatherClock3D`, `BankersLamp3D`, `WingbackChair3D`, `EndTableCluster`, `BayWindowAlcove`, `SpiralPlanner3D`, `CredenzaDossierArt`, `HearthMantelArt`, `AllInOneMonitor3D`, `CorkPinboard3D`, `DustMotesInstanced` from `C2A`, falling back to clean primitive silhouettes before `C2A` merges) | `C2I-M1` |
| `Case02PlayerRig.tsx` | Dedicated Case #02 FPS controller (`stepCase02PlayerRig`, `CASE02_ENTRY_START -> CASE02_SPAWN_POINT` `1500 ms` glide, `resolveMove` against `CASE02_COLLISION_SET`, `ACT1 <-> ACT2` pose preservation, stops writing in `ACT3`/`ACT4`) | `C2I-M1` |
| `Case02Targeting.tsx` | Per-frame `pickTarget` against `CASE02_OBJ_ANCHORS`, `CASE02_PLACED_POINTS`, `CASE02_OCCLUDERS`, `2.0 m` range, `0.40 m` radius while `pointerLock === 'locked'` and `inputMode === 'room'` | `C2I-M1` |
| `Case02InteractionMarkers.tsx` | Subtle warm-brass focus ring around `channel.target` (`raycast={noRaycast}`) | `C2I-M1` |
| `case02PenlightMath.ts` & `InvestigatorPenlightRig.tsx` | Pure aiming/sway math + bottom-right brushed-brass penlight & trench-coat cuff viewmodel + `1` shadowless `SpotLight` (`KeyF` toggle via `case02PenlightState.ts`) | `C2I-M1` |
| `case02ScarePlayback.ts` & `Case02Scares.tsx` | Pure event-guarded keyframe engine + R3F controller enacting `C2_SCARE_01`–`C2_SCARE_05`, updating `Case02ScareSignals` and `data-last-scare` | `C2I-M1` |

```ts
// src/world/case02/Case02PresentScene.tsx
export type Case02PresentSceneProps = {
  readonly case02Store: Case02Store;
  readonly channel: InteractionChannel;
  readonly visible: boolean;
  readonly lighting: 'present' | 'dark'; // 'dark' turns lights out (or 600 ms fade under reduceEffects) during ACT3 cut
};
export function Case02PresentScene(props: Case02PresentSceneProps): JSX.Element | null;
```

---

### 5. `Case02_Engine` Surface Consumed (`case-02-the-other-end` Exact Alignment)

Zero game rules are duplicated in `src/world/case02/` or `src/ui/case02/`. Every fact comes from an exported Selector and every player step dispatches an exported Action constructor from `src/engine/case02/index.ts`:

| Kind | Exact Identifier (`src/engine/case02`) | Consumer(s) in This Spec |
|---|---|---|
| Selector | `getCase02LifecyclePhase`, `getCase02EnginePhase` | `App.tsx`, `Case02PlayerRig`, `Case02Hud`, `useCase02RoomKeys`, `Case02Board` |
| Selector | `getCase02RunId` | `App.tsx` (`ACT3_Handoff`), `Case02Scares`, `InvestigatorPenlightRig`, `Case02ClueNotice`, `MargaretComputer`, `Case02Board` |
| Selector | `getCase02Preferences` | `CaseSelect`, `Case02Briefing`, `Case02Scares`, `InvestigatorPenlightRig`, all overlays (`language`, `reduceEffects`, `case02Finished`) |
| Selector | `getCase02RestartConfirmation` | `Case02Hud`, `useCase02RoomKeys`, `Case02Board` (`inputGate` computation) |
| Selector | `getCase02HudHeader`, `getCase02Stage`, `getCase02ClockKey` | `Case02Hud` |
| Selector | `getCase02Journal`, `getCase02CollectedEvidence`, `getCase02SolvedHypotheses` | `Case02Journal`, `Case02Board`, `Case02PresentScene` (`CorkPinboard3D` in `ACT1`), `MargaretPhone` (`CrossMatchWidget`), `NotebookCloseup` |
| Selector | `getCase02InspectionMarks` | `NotebookCloseup` (`notebookChecked`), `InvoicesOverlay` (`e5InvoicesMatched`), `MargaretComputer` (`e1AlertTabOpened`, `e1DomFlags`, `e2SecurityCompared`, `e2GuideChecked`, `e4SessionInspected`, `articleSourceTraced`, `sameNameChecked`), `MargaretPhone` (`callLogChecked`, `notebookChecked`) |
| Selector | `getCase02CurrentHint` | `Case02HintPanel` (`ACT1`), `Case02Board` (`ACT2` highlight & banner) |
| Selector | `getCase02BoardView` | `Case02Board` (`hypotheses`, `solvedHypotheses`, `h3SingleSourceCalloutVisible`, `lastFeedback`, `timelineVisible`, `reconstructAvailable`) |
| Action | `selectCase02()`, `acceptCase02()`, `exitCase02ToBoard()` | `CaseSelect`, `Case02Briefing` |
| Action | `checkNotebookEntry()` | `NotebookCloseup` (`OBJ_01`) |
| Action | `checkOutgoingCall()` | `MargaretPhone` `CrossMatchWidget` (`OBJ_05`) |
| Action | `inspectInvoices()` | `InvoicesOverlay` `DocumentForensicsLighttable` (`OBJ_02` -> `E5`) |
| Action | `inspectSavedAlertTab()`, `flagE1DomAnomaly(anomaly)` | `MargaretComputer` `BrowserDevToolsInspector` (`OBJ_04` -> `C2_SCARE_01`, `E1`) |
| Action | `checkOsSecurityLog()`, `checkOfficialSupportGuide()`, `compareSecurityAndGuide()` | `MargaretComputer` `TimelineSyncComparator` (`OBJ_04` -> `E2`) |
| Action | `inspectSessionLog()` | `MargaretComputer` `TimelineSyncComparator` (`OBJ_04` -> `E4`, `C2_SCARE_02`) |
| Action | `tracePublicArticles()`, `checkSameNameBusiness()` | `MargaretComputer` `SourceDiffTracer` + Registry (`OBJ_04` -> `E6`) |
| Action | `openCase02Board()`, `closeCase02Board()`, `submitHypothesis(p)`, `dismissH3Callout()`, `pressCase02Reconstruct()` | `useCase02RoomKeys` (`KeyQ`, `OBJ_06`), `Case02Board` (`ACT2`) |
| Action | `requestCase02Hint()` | `useCase02RoomKeys` (`KeyH`), `Case02Board` `[Assistant (H)]` |
| Event | `EVIDENCE_COLLECTED` (`evidenceId`, `id`) | `Case02ClueNotice` (`3000 ms` banner) |
| Event | `C2_SCARE` (`C2_SCARE_01`..`05`, `id`) | `Case02Scares`, `MargaretComputer` (`C2_SCARE_01`/`02` UI layers), `Case02Board` (`C2_SCARE_05` SVG yarn) |

---

### 6. `Case02_UI` Screens, Compact Mission HUD, & Five Bespoke Forensic Tools (`src/ui/case02/`)

#### 6.1 `Case02Briefing.tsx` & `Case02Hud.tsx` (`R4.*`, `R8.7`, `R10.*`)

- **`Case02Briefing({ case02Store, sound })`:** Renders `OhioHouseMapArt` (or clean blueprint header until `C2A` lands), `20:45` live call waveform (`animation: none` when `reduceEffects`), Margaret & Emily caller badge, saved-dossier consent blockquote (`data-evidence`), `data-testid="case02-briefing-accept"` (focused on mount, dispatches `acceptCase02()`), and `data-testid="case02-briefing-back"` (click or `Escape` dispatches `exitCase02ToBoard()`).
- **`Case02Hud({ case02Store, bridgeStore, channel })`:**
  - Top-left (`data-testid="hud-top-left"`, `data-compact={overlay !== null || enginePhase === 'ACT2' ? 'true' : 'false'}`): Case title, Ohio study location, `X/6` counter (`data-testid="clue-counter"`), and 6-stage mission objective + open question (`investigate`, `matchCall`, `deduce`, `reconstruct`).
  - Top-right (`data-testid="hud-top-right"`): `20:45` clock (`data-testid="hud-clock"`) and Pause button (`data-testid="hud-pause"` -> `channel.pause.open()`).
  - Penlight pill (`data-testid="case02-hud-penlight"`, `data-on={penlightOn ? 'true' : 'false'}`): subscribes to `case02PenlightState` via `useChannel({ subscribe: subscribeCase02Penlight, get: getCase02PenlightOn })`, rendering `F: Penlight ON` / `F: Penlight OFF`.
  - Mounts `<ClickToContinue store={bridgeStore} channel={channel} objectiveText={objectiveText} questionText={questionText} language={language} />`, `<Case02LabelBar />` (`OBJ_01`–`OBJ_06` localized names & `E` actions), `<Case02ClueNotice />`, and `<Case02HintPanel />`.

#### 6.2 `OBJ_04` Windows 11 Workspace (`MargaretComputer.tsx`, `R12.*`)

```ts
// src/ui/case02/overlays/MargaretComputer.tsx
export type Case02ComputerAppId = 'browser' | 'comparator' | 'tracer' | 'planner' | 'mail';
export type Case02ComputerView = 'desktop' | Case02ComputerAppId;

export type MargaretComputerProps = {
  readonly case02Store: Case02Store;
  readonly bridgeStore: EngineStore;
  readonly channel: InteractionChannel;
  readonly uiSound?: Case02UiSound | undefined;
};
```

- **Windows 11 Multi-App Shell:** Bottom centered taskbar (`data-testid="case02-taskbar"`), desktop shortcut icons (`case02-app-browser`, `case02-app-comparator`, `case02-app-tracer`, `case02-app-planner`, `case02-app-mail`), `20:45` system tray, `X` close button (`data-testid="case02-computer-close"`, focused on open, calls `closeOverlay(bridgeStore, channel, 'LAPTOP', { byClick: true })`), and **Phantom Cursor Layer** (`data-testid="case02-phantom-cursor"`, `pointer-events: none`, enacting `C2_SCARE_01` once per `EventId`: `380 ms` `28 px` ghost glide toward `Retirement_403b.pdf`, or `600 ms` steady highlight under `reduceEffects`).
- **Tool 1 — `BrowserDevToolsInspector` (`browser` app, `E1` & `E2` Guide):**
  - Tab 1 (*Ohio Daily Digest* — `https://ohiodailydigest.example/local/autumn-council-budget`): displays `Simulated_Dossier_Badge`, `OhioDigestPhotoArt` autumn Maple Grove banner, and the injected `"CRITICAL SECURITY ALERT — CALL +1 (800) 555-0194"` lockup modal (`data-evidence`). Button `data-testid="case02-e1-inspect-tab"` dispatches `inspectSavedAlertTab()`.
  - Toolbar button `data-testid="case02-devtools-toggle"` (or `F12` key while inside `browser`) opens the split-pane HTML/DOM Source Inspector (`data-testid="case02-devtools-pane"`):
    - Clickable node `data-testid="case02-dom-flag-origin"` -> `flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN')`.
    - Clickable node `data-testid="case02-dom-flag-trap"` -> `flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP')`.
    - Non-anomalous `<header>` / `<article>` lines are inert (`R12.3`).
  - Tab 2 (*Bookmarked Official OS Support Guide* — `https://support.os-vendor.example/security-popups`): displays `Simulated_Dossier_Badge`, explains why real OS kernel alerts never demand calling a browser pop-up phone number, and provides `data-testid="case02-e2-check-guide"` -> `checkOfficialSupportGuide()`.
- **Tool 2 — `TimelineSyncComparator` (`comparator` app, `E2` & `E4` + `C2_SCARE_02`):**
  - Left Pane (*OS Event Viewer `19:00`–`19:30`*): `0` security threats logged at `19:12`–`19:14` (`data-evidence`), button `data-testid="case02-e2-check-security"` -> `checkOsSecurityLog()`, plus combined quick-sync button `data-testid="case02-e2-sync-both"` -> `compareSecurityAndGuide()`.
  - Right Pane (*Remote Support Tool Session Audit*): `Session #WB-8841` started **`19:22:08`** (`8 min` after Margaret's `19:14` outgoing call), `Privacy Curtain Mode: ENABLED (19:24:12–19:40:05)`, silent reads of `C:\Users\Margaret\Documents\Retirement_403b.pdf` and `CountyBank_Wire.pdf`, rendered alongside `RemotePrivacyDiagramArt`. Button `data-testid="case02-e4-inspect-session"` dispatches `inspectSessionLog()` -> collects `E4` and plays the `650 ms` `C2_SCARE_02` Privacy Curtain Replay banner (`data-testid="case02-privacy-curtain-replay"`, `pointer-events: none`, smooth `600 ms` tint under `reduceEffects`, restoring full `>= 4.5:1` contrast immediately on end).
- **Tool 3 — `SourceDiffTracer` & Business Registry (`tracer` app, `E6`):**
  - Split-view comparing two syndicated news snippets about an enforcement raid on a call center in India: clicking `data-testid="case02-e6-trace-articles"` highlights the verbatim shared lead **`"According to the announcement…"`** / **`"Theo thông báo…"`** (`1` upstream press release, `0` technical link to Session `#WB-8841`) and dispatches `tracePublicArticles()`.
  - Adjacent Corporate Registry Lookup card showing dissolved domestic `"Westbridge Support LLC"` (Ohio 2019, unrelated to `+1 (800) 555-0194` or Margaret's invoice): clicking `data-testid="case02-e6-check-business"` dispatches `checkSameNameBusiness()`.
- **Context Apps (`planner` & `mail`):** Read-only Maple Grove 3rd-grade autumn reading list and Margaret's warm unsent email draft to Emily (`0` `data-evidence` puzzle gates, `0` engine dispatches).

#### 6.3 `OBJ_05` Portrait 5-App Smartphone (`MargaretPhone.tsx` + `CrossMatchWidget`, `R13.*`)

```ts
export type Case02PhoneAppId = 'recents' | 'messages' | 'voicemail' | 'contacts' | 'photos';
```

- Opens **unlocked** (`data-testid="case02-phone"`) onto a 5-tile Home Grid (`case02-phone-app-recents`, `messages`, `voicemail`, `contacts`, `photos`) + urgent `Recents / County Bank` notification banner; `X` button (`data-testid="case02-phone-close"`) focused on open.
- **`recents` + `CrossMatchWidget` (`data-testid="case02-cross-match-widget"`):** Displays **`19:14` · Outgoing · `+1 (800) 555-0194` · `26m 18s`** (`data-evidence`) and Emily's `19:58` incoming call. Button `data-testid="case02-obj05-check-call"` dispatches `checkOutgoingCall()`, showing live two-part pairing status (`notebookChecked` + `callLogChecked` -> `E3` + `C2_SCARE_03`).
- **`messages`:** Emily's warm check-in thread + **`19:52` County Bank Fraud Alert SMS** confirming `$24,000` (`19:31`) and `$24,500` (`19:39`) outgoing wires (`data-evidence`).
- **`voicemail` / `contacts` / `photos`:** Text transcript of Emily's `19:58` callback (zero scammer audio clip), trusted contacts list, and `MargaretEmilyPortraitArt`.

#### 6.4 Physical Props (`OBJ_01`–`OBJ_03`), `Case02Journal` (`Tab`), & `Case02Board` (`ACT2`, `R11.*`, `R14.*`)

- **`NotebookCloseup.tsx` (`OBJ_01`, `channel.overlay === 'OBJ_01'`):** Renders spiral wire-O planner pages (`data-evidence`), `"Daniel — Westbridge Support — +1 (800) 555-0194"`, and `data-testid="case02-obj01-check"` -> `checkNotebookEntry()` with live `E3` cross-match indicator.
- **`InvoicesOverlay.tsx` + `DocumentForensicsLighttable` (`OBJ_02`, `channel.overlay === 'WASTEBASKET'`):** Backlit lighttable (`data-testid="case02-obj02-lighttable"`) with `Simulated_Dossier_Badge`, generic unauthenticated `"Westbridge Support"` `$48,500` invoice, `19:31` `$24,000` wire receipt, and `19:39` `$24,500` wire receipt (`data-evidence`); `data-testid="case02-obj02-verify"` dispatches `inspectInvoices()` (`E5` + `C2_SCARE_04`).
- **`MantelKeepsakeOverlay.tsx` (`OBJ_03`, `channel.overlay === 'CABINET'`, replacing `SessionLogShelf.tsx`):** Displays `MargaretEmilyPortraitArt`, `RetirementPlaqueArt` (*`"34 Years — Maple Grove Elementary — Margaret Wilson"`*), and hearth note with zero engine dispatches (`R11.5`).
- **`Case02Board.tsx` (`ACT2`, `R14.*`):**
  - Renders corkboard header (`OhioHouseMapArt` vignette), `H1`–`H3` cards, `E1`–`E6` pin cards, dynamic `<svg className="case02-board-yarn-svg" pointerEvents="none">` catenary `<path d="M x1 y1 Q cx cy x2 y2" />` threads joining selected evidence pins to the active hypothesis card, `REFUTED` / `SUPPORTED` / `INSUFFICIENT` verdict buttons, `H2` chronology `<select>`s (`case02-chronology-earlier`, `case02-chronology-later`), `H3` non-punitive `"According to the announcement…"` callout (`case02-h3-callout`, `[Return to Dossier]` + `[Select Another Verdict]`) with `C2_SCARE_05` snapped-yarn path state, 5-step `Causal_Timeline`, and single-fire `[Reconstruct 19:12]` (`case02-reconstruct`).

---

### 7. `Composition_Root` Isolation Wiring (`src/app/App.tsx`, `R1.1`–`R1.6`, `R2.1`)

`Case02GameLayers` and `Case02RoomSession` in `src/app/App.tsx` mount Case #02's dedicated room and rig with zero Case #01 world components:

```tsx
// src/app/App.tsx (Case #02 section)
const CASE02_SPAWN_REPORT: CameraPoseReport = {
  x: CASE02_SPAWN_POINT.x,
  z: CASE02_SPAWN_POINT.z,
  yawDeg: CASE02_SPAWN_POINT.yawDeg,
};

function Case02GameLayers({
  result,
  phase,
}: {
  result: Composed;
  phase: Exclude<Case02LifecyclePhase, 'IDLE' | 'CASE_BRIEFING'>;
}) {
  const { case02, port, ui } = result;
  const { store: case02Store, bridgeStore, channel } = case02;
  const worldSound = case02.worldSound ?? NOOP_CASE02_WORLD_SOUND;
  const room = phase === 'ACT1' || phase === 'ACT2';
  const [pose, setPose] = useState<CameraPoseReport>(CASE02_SPAWN_REPORT);
  const [lastScare, setLastScare] = useState<Case02RoomScareId | null>(null);
  useEffect(() => channel.onRunReset(() => setLastScare(null)), [channel]);

  const sceneSlot = room ? (
    <>
      <Case02PresentScene case02Store={case02Store} channel={channel} visible lighting="present" />
      <Case02PlayerRig case02Store={case02Store} />
      <Case02Targeting />
      <Case02InteractionMarkers />
      <InvestigatorPenlightRig case02Store={case02Store} sound={worldSound} lit />
      <Case02Scares case02Store={case02Store} sound={worldSound} onScarePlayed={setLastScare} />
    </>
  ) : (
    <Case02FlashbackScene case02Store={case02Store} channel={channel} />
  );

  return (
    <div className="game case02-game" data-testid="game">
      <div
        className="layer layer-canvas"
        data-testid="layer-canvas"
        data-camera={JSON.stringify(pose)}
        data-last-scare={lastScare ?? undefined}
      >
        <Scene
          store={bridgeStore}
          channel={channel}
          room={<MargaretStudyRoom />}
          slot={sceneSlot}
          onLockTarget={port.setTarget}
          onPose={setPose}
        />
      </div>
      <div className="layer layer-effects" data-testid="layer-effects">
        <EffectLayer store={bridgeStore} channel={channel} audio={result.audio.heartbeat} />
        {room ? <EntryFade store={bridgeStore} channel={channel} sound={ui.sound} /> : null}
      </div>
      <div className="layer layer-hud" data-testid="layer-hud">
        {room ? <Case02Hud case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} /> : null}
      </div>
      <div
        className="layer layer-overlay"
        data-testid="layer-overlay"
        style={phase === 'ACT3' || phase === 'ACT4' ? { pointerEvents: 'auto' } : undefined}
      >
        {phase === 'ACT1' ? (
          <Case02OverlayLayer case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />
        ) : null}
        {phase === 'ACT2' ? <Case02Board case02Store={case02Store} channel={channel} /> : null}
        {phase === 'ACT3' ? <Case02Act3 case02Store={case02Store} channel={channel} /> : null}
        {phase === 'ACT4' ? <Case02Debrief case02Store={case02Store} /> : null}
      </div>
      <div className="layer layer-top" data-testid="layer-top">
        <TopLayer store={bridgeStore} channel={channel} />
      </div>
      {room ? (
        <Case02RoomSession
          case02Store={case02Store}
          bridgeStore={bridgeStore}
          channel={channel}
          port={port}
          pressureWriter={case02.pressureWriter}
          uiSound={ui.sound}
          worldSound={worldSound}
        />
      ) : null}
    </div>
  );
}
```

---

### 8. Mandatory Headless Zero-OS-Mouse-Lock Harness (`tests/e2e/helpers/virtualPointerLock.ts`, `R17.*`)

Native `HTMLElement.prototype.requestPointerLock` in headed browsers can capture the developer's Windows OS cursor. To enforce **zero OS mouse lock** while testing `src/app/pointerLockPort.ts`, `src/app/DomPorts.tsx`, and `src/interaction/channel.ts` **100% unmodified** in `chromium-headless`:

```ts
// tests/e2e/helpers/virtualPointerLock.ts
import { expect, type Page } from '@playwright/test';

/**
 * Installs a strictly page-local Pointer Lock implementation before navigation.
 * Never calls Chromium/Win32 native cursor capture, and adds zero hooks to src/**.
 */
export async function installVirtualPointerLock(page: Page): Promise<void> {
  await page.addInitScript(() => {
    let lockedElement: Element | null = null;

    Object.defineProperty(Document.prototype, 'pointerLockElement', {
      configurable: true,
      get() {
        return lockedElement;
      },
    });

    HTMLElement.prototype.requestPointerLock = function requestVirtualPointerLock(): Promise<void> {
      if (!this.isConnected) {
        document.dispatchEvent(new Event('pointerlockerror'));
        return Promise.resolve();
      }
      if (lockedElement !== this) {
        lockedElement = this;
        document.dispatchEvent(new Event('pointerlockchange'));
      }
      return Promise.resolve();
    };

    Document.prototype.exitPointerLock = function exitVirtualPointerLock(): void {
      if (lockedElement !== null) {
        lockedElement = null;
        document.dispatchEvent(new Event('pointerlockchange'));
      }
    };

    // Match browser-native Escape behavior: pressing Escape while Pointer Lock is held
    // releases Pointer Lock and fires `pointerlockchange` to null.
    window.addEventListener(
      'keydown',
      (event: KeyboardEvent) => {
        if (event.code === 'Escape' && lockedElement !== null) {
          lockedElement = null;
          document.dispatchEvent(new Event('pointerlockchange'));
        }
      },
      { capture: true },
    );
  });
}

/** Dispatches synthetic relative mouse movement consumed by Case02PlayerRig while virtually locked. */
export async function virtualMouseLook(page: Page, movementX: number, movementY: number): Promise<void> {
  await page.evaluate(
    ({ dx, dy }) => {
      document.dispatchEvent(
        new MouseEvent('mousemove', { bubbles: true, movementX: dx, movementY: dy }),
      );
    },
    { dx: movementX, dy: movementY },
  );
}

export async function expectVirtualPointerLocked(page: Page, expected: boolean): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => document.pointerLockElement !== null))
    .toBe(expected);
}
```

---

## Data Models (Display-Only State Outside `Case02_Engine`)

| State Slice | Type | Owner | Reset on `onRunReset` |
|---|---|---|---|
| `case02Channel.target` | `PointId \| null` | `Case02Targeting.tsx` | `null` |
| `case02Channel.overlay` | `OverlayKind \| null` (`OBJ_01`, `WASTEBASKET`, `CABINET`, `LAPTOP`, `PHONE`, `NOTEBOOK`) | `useCase02RoomKeys.ts`, `closeOverlay.ts` | `null` |
| `case02Channel.transitionPlaying` | `boolean` | `Case02RoomSession`, `Case02PlayerRig` | `false` (then `true` on `ACT1` entry) |
| `case02Channel.pointerLock` | `'unlocked' \| 'pending' \| 'locked'` | `pointerLockReducer` + `AppPointerLockPort` | `'unlocked'` |
| `case02PenlightOn` | `boolean` | `src/interaction/case02PenlightState.ts` | `true` (`ON`) |
| `RigState` (`x, z, yawDeg, pitchDeg, held, entry`) | mutable `useRef<RigState>` | `Case02PlayerRig.tsx` | `CASE02_ENTRY_START` + `entry: 'moving'` |
| `Case02ScareSignals` & played `Set<string>` | mutable `ref` + module signal | `Case02Scares.tsx` | rest values + `played.clear()` |
| Active Desktop app/tab/DevTools & Phone sub-app | React `useState` | `MargaretComputer.tsx`, `MargaretPhone.tsx` | Unmounted when overlay closes |

---

## Correctness Properties

*A property is a formal invariant that holds across all valid inputs and execution interleavings, verified via `@fast-check/vitest` (`numRuns >= 100`).*

### Property 1: Movement never leaves the `7.6 m × 8.4 m` Study-Parlor or enters any of the 10 Furniture Colliders

For all finite sequences of held WASD key sets, yaw angles in `[0, 360)`, frame deltas `deltaSec ∈ (0, 0.1]`, and starting positions outside `CASE02_COLLISION_SET`, `resolveMove(pos, walkDisplacement(held, yaw, deltaSec), CASE02_COLLISION_SET, CASE02_PLAYER_RADIUS)` keeps the `0.30 m` body square strictly inside `CASE02_ROOM_BOUNDS` and strictly non-overlapping with all 10 furniture AABBs.

**Validates: Requirements 5.1, 5.3, 6.3, 6.4**

### Property 2: Frame-rate-independent and normalized diagonal walking speed in Margaret's study

For all unobstructed positions in `CASE02_ROOM_BOUNDS`, yaw angles, single-key vs two-key diagonal combinations, and subdivisions of a total duration `T` into `deltaSec ∈ (0, 0.1]` steps, the 2D distance traveled equals `CASE02_WALK_SPEED * T` within floating-point tolerance (`1e-9`), and diagonal speed never exceeds straight speed.

**Validates: Requirements 6.3, 6.4**

### Property 3: All 10 `CASE02_COLLISION_SET` AABBs are pairwise disjoint with `>= 1.25 m` inter-zone walkways, and all 6 anchors have unobstructed walked sightlines

Across all pairs in `CASE02_COLLISION_SET`, overlap area is `0`, every inter-zone corridor clearance is `>= 1.25 m`, zero anchors in `CASE02_OBJ_ANCHORS` intersect any `Box3` in `CASE02_OCCLUDERS`, and walking each plan in `CASE02_WALKED_POSES` at any frame rate `hz ∈ [20, 144]` reaches the target `(x, z)` within `1e-6 m` where `pickTarget === id`.

**Validates: Requirements 5.3, 5.4, 5.6, 7.6, 7.8**

### Property 4: Investigator Penlight channel isolation from Case #01 `flashlightState`

For all arbitrary sequences of `toggleCase02Penlight()`, `setCase02PenlightOn(b)`, `resetCase02Penlight()`, `toggleFlashlight()`, `setFlashlightOn(b)`, and `resetFlashlight()`, `getFlashlightOn()` depends solely on Case #01 calls and `getCase02PenlightOn()` depends solely on Case #02 calls, with zero cross-channel listener notifications.

**Validates: Requirements 1.6, 8.1, 8.2**

### Property 5: Penlight world-pose offset bound and zero-sway under `reduceEffects` or `pauseOpen`

For all camera positions inside walkable study bounds, arbitrary unit camera quaternions, elapsed times `t >= 0`, movement weights, and mouse velocities: (a) `computePenlightWorldPose` places the emitter within `PLAYER_RADIUS` (`< 0.30 m`) of the camera so it never pokes behind walls; (b) `computePenlightIntensity(false, level)` returns `{ spotIntensity: 0, lensEmissive: 0 }`; and (c) `computePenlightSway(..., true)` returns exact `ZERO_SWAY` whenever `reduceEffects || pauseOpen`.

**Validates: Requirements 8.3, 8.4, 8.6**

### Property 6: Once-per-`EventId` scare playback and stale-`runId` discard (`C2_SCARE_01`–`C2_SCARE_05`)

For all finite interleavings of `Case02Event`s (including duplicate `{ runId, seq }` deliveries, `C2_SCARE_06` events owned by `case-02-rewind-and-notebook`, and Restarts advancing `getCase02RunId`), `createCase02ScarePlayback` starts tracks and fires immediate/delayed `Case02WorldSound` cues at most once per `EventId`, ignores `C2_SCARE_06`, and drops any delayed sound callback whose `event.id.runId !== currentRunId()`.

**Validates: Requirements 1.4, 3.4, 3.5, 3.6, 9.1**

### Property 7: Scare flash-rate ceiling (`<= 3` flashes/sec) and `reduceEffects` smooth-ramp guarantee (`>= 500 ms`)

For every `scare ∈ {'C2_SCARE_01'..'C2_SCARE_05'}`, every track in `case02ScarePlan(scare, reduceEffects)`, and every `1000 ms` sliding window `[t, t + 1000]`: (a) rising transitions `>= 0.30` within `200 ms` never exceed `3`; and (b) when `reduceEffects === true`, rising-flash count is `0` and every transition span is `>= 500 ms` while preserving identical `PlannedCase02Sound` cues.

**Validates: Requirements 9.7, 9.8**

### Property 8: `pauseOpen` freezes `advanceScareClock` with zero drift on resume

For all non-negative frame delta sequences `[(dt_i, pauseOpen_i)]`, `advanceScareClock` increments accumulated track time by `0` whenever `pauseOpen_i === true` and by `min(dt_i, 0.1) * 1000` whenever `pauseOpen_i === false`, so sampled keyframe values remain bit-identical across arbitrarily long pauses.

**Validates: Requirements 9.9, 15.2**

### Property 9: Input gating blocks movement, look, and penlight outside `Controls_Active`

For all `Case02_State` snapshots and `InteractionChannel` combinations where `overlay !== null`, `phase !== 'ACT1'`, `pauseOpen === true`, `restartConfirmation === true`, `transitionPlaying === true`, or `pointerLock !== 'locked'`, `stepCase02PlayerRig` applies zero WASD displacement and zero mouse-look rotation, and `KeyF` leaves `getCase02PenlightOn()` unchanged.

**Validates: Requirements 1.5, 6.2, 6.6, 7.1, 8.2, 15.4**

### Property 10: `ACT1 <-> ACT2` Corkboard round-trip preserves exact camera pose

For all reachable `(x, z, yawDeg, pitchDeg)` poses in `ACT1` after `entry === 'done'`, dispatching `openCase02Board()` (`ACT1 -> ACT2`), stepping any number of frames with arbitrary key/mouse inputs in `ACT2`, and dispatching `closeCase02Board()` (`ACT2 -> ACT1`) leaves `(x, z, yawDeg, pitchDeg)` bit-identical.

**Validates: Requirements 6.7, 14.1**

### Property 11: Pointer Lock late-grant rejection and click-site boundary invariant

For all `PointerLockEvent` sequences on `case02.channel` where a `LOCK_CHANGE { lockedToTarget: true }` arrives after an overlay opened, `openCase02Board()` entered `ACT2`, `pauseOpen` turned `true`, `transitionPlaying` turned `true`, or `getCase02RunId` incremented, `case02.channel.pointerLock.get()` resolves to `'unlocked'` and `port.exit()` is invoked once.

**Validates: Requirements 2.8, 7.3, 7.4, 7.5, 14.8**

### Property 12: Multi-tool sub-inspection persistence across overlay close/reopen (`getCase02InspectionMarks`)

For all permutations of `ACT1` sub-inspection actions (`INSPECT_SAVED_ALERT_TAB`, `FLAG_E1_DOM_ANOMALY`, `CHECK_OS_SECURITY_LOG`, `CHECK_OFFICIAL_SUPPORT_GUIDE`, `CHECK_NOTEBOOK_ENTRY`, `CHECK_OUTGOING_CALL`, `INSPECT_SESSION_LOG`, `INSPECT_INVOICES`, `TRACE_PUBLIC_ARTICLES`, `CHECK_SAME_NAME_BUSINESS`), closing (`channel.overlay.set(null)`) and reopening any Case #02 overlay renders the exact set of completed sub-marks returned by `getCase02InspectionMarks(state)` with zero lost or phantom flags.

**Validates: Requirements 3.1, 11.2, 11.4, 12.3–12.7, 13.3, 13.4**

### Property 13: Non-gating `OBJ_03` Mantel and context-app state invariance

For all `Case02_State` snapshots in `ACT1`, opening, interacting with, and closing `MantelKeepsakeOverlay` (`OBJ_03`) or `MargaretComputer`'s `planner` and `mail` context apps dispatches zero `Case02Action`s (`Object.is(afterState, beforeState) === true`) and emits zero events.

**Validates: Requirements 11.5, 12.1**

### Property 14: `Case02Board` `H3 + SUPPORTED` non-punitive preservation

For all `ACT2` states with any subset of `collectedEvidence` and `solvedHypotheses` (where `H3` is unsolved), submitting `H3` with `verdict: 'SUPPORTED'` displays `h3SingleSourceCalloutVisible === true` (`"According to the announcement…"` / `"Theo thông báo…"`), preserves `collectedEvidence` and `solvedHypotheses` identically, and emits `C2_SCARE_05` on the first such submission only.

**Validates: Requirements 9.6, 14.4, 14.5**

### Property 15: Live `Language` and `Reduce_Effects` toggles preserve Case #02 run state, open overlay, and camera pose

For all reachable `Case02_State`s, open `OverlayKind`s, and `RigState` poses, arbitrary sequences of `setCase02Language('EN' | 'VI')` and `setCase02ReduceEffects(boolean)` keep `state.active` reference-identical (`Object.is`), keep `channel.overlay` and `pointerLock` unchanged, and keep `(x, z, yawDeg, pitchDeg)` unchanged.

**Validates: Requirements 9.10, 15.2, 16.1, 16.2**

### Property 16: Synchronous `ACT3_Handoff` cleanup invariant

When `pressCase02Reconstruct()` transitions `getCase02LifecyclePhase` from `'ACT2'` to `'ACT3'`, within that same synchronous notification cycle `case02.channel.pointerLock.get() === 'unlocked'`, `target === null`, `overlay === null`, `transitionPlaying === false`, `presentationContract.getPressure(runId).on === false`, and `worldSound.stopAll()` + `uiSound.stopAll()` have executed before the first `ACT3` component mounts.

**Validates: Requirements 1.1, 1.2, 1.3**

---

## Error Handling

| Edge Case / Failure Mode | Deterministic Handling |
|---|---|
| `composeApp()` fails `case01` or `case02` schema/locale validation | Renders `ErrorScreen` listing `ValidationIssue` paths; creates zero stores, channels, or WebGL `<Canvas>` (`C2E-R15.1`). |
| `requestPointerLock()` rejected or blocked | `pointerlockerror` transitions reducer to `'unlocked'`; `<ClickToContinue />` stays visible with zero error toast (`R7.1`, `R7.5`). |
| Late `pointerlockchange` grant after opening an Overlay, `Case02Board`, `PauseMenu`, or Restart | Token/mode check (`acceptable === false`) transitions immediately to `'unlocked'` and calls `port.exit()` (`Property 11`). |
| Double-click or held `Enter`/`Space` on `[Reconstruct 19:12]` | Guarded by `reconstructDispatchedRef` + `event.detail <= 1` + `!event.repeat` + engine `rewindHappened` check; dispatches once (`R1.1`). |
| Delayed scare sound (`C2_SCARE_03` `420 ms` `windowSashRattle`) fires after Restart | `PlaybackGuard.later` checks `event.id.runId === getCase02RunId(...)` and `cancel()` clears timers on `onRunReset` (`< 100 ms`, `Property 6`). |
| Clicking non-anomalous HTML lines in `BrowserDevToolsInspector` | No-op; zero `flagE1DomAnomaly` dispatch (`R12.3`). |
| Pressing `Escape` while `<RestartConfirmation />` is open over a Case #02 overlay | Handled by `<RestartConfirmation />` (`cancelRestart()` via `bridgeStore`), leaving the underlying overlay open (`R15.2`). |
| Missing WebAudio support (`AudioContext` unavailable in jsdom/CI) | `AudioGate.context()` returns `null`; all `Case02WorldSound` / `UiSound` calls safely no-op. |

---

## Testing Strategy

1. **Pure Node Geometry, Penlight, & Scare Tests (`vitest` `node` project, `src/world/case02/*.test.ts` & `src/interaction/*.test.ts`):**
   - `case02Layout.test.ts` & `case02SpawnWalk.test.ts`: verifies `7.6 m × 8.4 m × 3.05 m` bounds, 10 disjoint colliders, `>= 1.25 m` inter-zone walkways, 0 anchor-occluder intersections, Spawn & Seat frustum NDC inside `[-1, 1]²`, and all 6 walked poses from `CASE02_SPAWN_POINT` at `60 Hz` and `30 Hz`.
   - `case02PenlightState.test.ts` & `case02PenlightMath.test.ts`: verifies channel isolation from `flashlightState.ts`, quaternion aiming, intensity scaling, and `ZERO_SWAY` under `reduceEffects` / `pauseOpen`.
   - `case02ScarePlayback.test.ts`: verifies `C2_SCARE_01`–`05` `FULL` vs `REDUCED` plans, `<= 3` flashes/s, `>= 500 ms` reduced ramps, `advanceScareClock` pause freeze, duplicate `EventId` rejection, and stale-`runId` discard.
2. **Property-Based Tests (`@fast-check/vitest`, `numRuns >= 100`, tagged `// Feature: case-02-investigation-study, Property N: ...`):**
   - `src/world/case02/props/p1-study-walk-bounds.test.ts` through `p16-act3-handoff.test.ts` covering all 16 Correctness Properties above.
3. **Component & Static Boundary Tests (`vitest` `jsdom` & `node`):**
   - `Case02Briefing.test.tsx`, `Case02Hud.test.tsx` (`data-compact`, `case02-hud-penlight`), `PhysicalOverlays.test.tsx` (`OBJ_01`–`OBJ_03`), `MargaretComputer.test.tsx` (`E1`, `E2`, `E4`, `E6`, `C2_SCARE_01`/`02`, `Simulated_Dossier_Badge`), `MargaretPhone.test.tsx` (`E3` `CrossMatchWidget`), `Case02Board.test.tsx` (`H1`–`H3`, `H3 + SUPPORTED` callout, `C2_SCARE_05`, `Reconstruct`), `case02Handoff.test.tsx` (`App.tsx` isolation & synchronous `ACT3_Handoff`).
   - Static AST & boundary suites (`src/ui/selectors-only.test.ts`, `src/interaction/pointerLock.clickSites.test.ts`, `src/app/boundaries.test.ts`, `npm.cmd run lint`) must pass with zero warnings/errors.
4. **Headless Zero-OS-Mouse-Lock Playwright Suite (`tests/e2e/case-02-study-investigation.spec.ts`):**
   - Executed strictly via `npx.cmd playwright test tests/e2e/case-02-study-investigation.spec.ts --project=chromium-headless` (after `npm.cmd run build`), installing `installVirtualPointerLock(page)` before every navigation (`R17.1`–`R17.6`).

---

## Design Decisions (`DD-1`–`DD-16`)

- **DD-1:** `<MargaretStudyRoom />` mounts as `Scene`'s `room` prop inside `Case02GameLayers`, keeping one WebGL `<Canvas>` alive across `ACT1`–`ACT4` while never sharing Case #01's `<Room />`.
- **DD-2:** `CASE02_COLLISION_SET` uses `{ bounds: CASE02_ROOM_BOUNDS, boxes }` matching `src/world/collision.ts`'s exact `CollisionSet` type (`bounds`, never `room`).
- **DD-3:** `GRANDFATHER_CLOCK_BOX` is centered at `(-3.48, 1.90)` and `CASE02_BAY_WINDOW` at `(0.00, 1.55, -4.20)` so `case-02-environment-art`'s `GrandfatherClock3D` and `BayWindowAlcove` drop in with zero coordinate translation.
- **DD-4:** `case02PenlightState.ts` lives in `src/interaction/` (plain TS) so both `src/world/case02/InvestigatorPenlightRig.tsx` and `src/ui/case02/Case02Hud.tsx` subscribe to it legally under `eslint.config.js`.
- **DD-5:** `InvestigatorPenlightRig` uses `1` shadowless `SpotLight` (`intensity = 0` when OFF) and `0` bounce `PointLight`s, holding the room's total WebGL light count strictly constant at `1 AmbientLight + 4 PointLights + 1 SpotLight`.
- **DD-6:** `C2_SCARE_04`'s transformer arc modulates existing `point-bay-storm` (`#7fa4d8 -> #c9f2ff`) and uses a `meshBasicMaterial` glass silhouette plane, adding `0` lights.
- **DD-7:** `advanceScareClock` gates keyframe progression on `!pauseOpen` so opening `<PauseMenu />` mid-scare freezes both 3D room tracks and `InvestigatorPenlightRig` sway cleanly.
- **DD-8:** `Case02OverlayLayer` maps `OBJ_03` to the `'CABINET'` `OverlayKind` slot (`MantelKeepsakeOverlay.tsx`, replacing v1 `SessionLogShelf.tsx`), avoiding any edit to shared `src/interaction/channel.ts`'s `OverlayKind` union.
- **DD-9:** `MargaretComputer` hosts `E1`, `E2`, `E4`, and `E6` across three dedicated forensic apps (`browser`, `comparator`, `tracer`) plus two read-only life-context apps (`planner`, `mail`), matching PR #53's multi-app desktop pattern.
- **DD-10:** `MargaretPhone` opens unlocked with 5 apps (`recents`, `messages`, `voicemail`, `contacts`, `photos`) and zero Case #01 PIN/`TRAP_01` mechanics.
- **DD-11:** Every internal webpage, DOM tree, log viewer, article diff, registry card, and invoice/wire sheet renders `data-testid="simulated-dossier-badge"`.
- **DD-12:** `Case02Board` draws quadratic Bézier SVG catenary yarn paths between selected `E1`–`E6` pins and the active hypothesis card, snapping slack on `C2_SCARE_05` (`H3 + SUPPORTED`).
- **DD-13:** `<ClickToContinue />` in `Case02Hud` receives `store={bridgeStore}` and `channel={channel}`, reusing the allowlisted `ui/hud/ClickToContinue.tsx` click site without touching `pointerLock.clickSites.test.ts`.
- **DD-14:** `Case02RoomSession` performs synchronous `ACT3_Handoff` cleanup inside its `case02Store.subscribe` listener before React renders `ACT3`.
- **DD-15:** `virtualPointerLock.ts` intercepts `requestPointerLock` / `exitPointerLock` / `pointerLockElement` purely in `tests/e2e/helpers/` via `page.addInitScript`, guaranteeing zero Win32 cursor hijacking and zero `src/` test hooks.
- **DD-16:** Before `case-02-environment-art` (`C2A`) tasks merge, `MargaretStudyRoom` and `Case02PresentScene` render clean primitive geometry from `case02StudyBlocks.ts` so `C2I` milestones build, test, and play standalone.
