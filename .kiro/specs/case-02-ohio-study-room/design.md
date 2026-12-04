# Design Document — `case-02-ohio-study-room`

## Overview

`case-02-ohio-study-room` implements the complete 3D world (`src/world/case02/`), multi-app 2D forensic interfaces and phase screens (`src/ui/case02/`), dual-case scene mounting (`src/app/App.tsx`, `src/ui/screens/CaseSelect.tsx`), and headless zero-OS-mouse-lock Playwright journeys (`tests/e2e/helpers/virtualPointerLock.ts`, `tests/e2e/case-02-the-other-end.spec.ts`) for **"Case #02: The Other End"** (*Hồ sơ #02 — Đầu dây bên kia*).

Six architectural decisions govern the design:

1. **Zero Case #01 World or UI Reuse where Identity Differs (`R1.1`–`R1.3`).** Margaret Wilson's home in suburban Ohio is rendered by a bespoke **`6.4 m × 7.2 m × 2.85 m` Retired Teacher's Study-Den (`MargaretStudyRoom`)** with its own numeric layout (`CASE02_LAYOUT`), procedural `THREE.DataTexture` material library (`case02Textures.ts`), two-state scene slots (`Case02PresentScene`, `Case02FlashbackScene`), and dedicated rig/targeting (`Case02PlayerRig`, `Case02Targeting`, `Case02InteractionMarkers`). Case #01's `<Room />`, `<PresentProps />`, `<FlashlightRig />`, `<PlayerRig />`, `<Targeting />`, `<SceneScares />`, and `src/ui/overlays/**` are **never mounted for Case #02 and never edited**.
2. **Shared Engine/Interaction Infrastructure Without `.run` Leaks (`R1.4`–`R1.7`).** Case #02 reuses the generic `<Scene>` `<Canvas>` shell, `PointerLockGate`, `TopLayer` (`PauseMenu` + `RestartConfirmation`), `EntryFade`, `DomPorts`, and `exportRuleCard` by passing `result.case02.bridgeStore` and `result.case02.channel`. All production code in `src/world/case02/**` and `src/ui/case02/**` obeys `eslint.config.js` (`worldBoundary`, `uiBoundary`, `noRemoteBoundary`), `src/ui/selectors-only.test.ts` (**zero `.run` or `['run']` property accesses anywhere**, including local helper objects), and `src/interaction/pointerLock.clickSites.test.ts`.
3. **Deterministic Procedural PBR `THREE.DataTexture` Palette (`R3.1`–`R3.4`).** Every wood grain, honey-oak plank, braided autumn rug, sage-oatmeal Craftsman wallpaper, white Shaker wainscot, red hearth brick, ember bed, linen corkboard, rain-streaked glass, contact shadow, warm lamp pool, and glyph-free 24-inch monitor graphic is generated via seeded Mulberry32 `Uint8Array -> THREE.DataTexture` singletons. Zero `THREE.CanvasTexture`, zero external `.glb`/image files, zero 3D letters or digits, `raycast={noRaycast}` on every decorative mesh, and `<= 4` `PointLight`s + `1` `AmbientLight` (`0` `SpotLight`s) keep WebGL shader compilation fast and deterministic.
4. **Mathematically Verified `6.4 m × 7.2 m × 2.85 m` Blockout & Walked Poses (`R2.8`, `R4.1`–`R4.7`).** Every furniture collision box in `CASE02_COLLISION_SET` (8 boxes), raycast occluder in `CASE02_OCCLUDERS` (19 boxes), object anchor in `CASE02_OBJ_ANCHORS` (`OBJ_01`–`OBJ_06`), and walked pose from `CASE02_SPAWN_POINT` has been verified against `resolveMove`, `walkDisplacement`, `hasLineOfSight`, and `pickTarget` at both `60 Hz` and `30 Hz`.
5. **Authentic Multi-App Consumer Forensics (`R6.*`, `R7.*`, `R8.*`).** `OBJ_04` opens a Windows 11-inspired All-in-One Desktop OS (`MargaretComputer`) combining everyday read-only context apps (*Maple Grove Lesson Notes*, *Email Draft to Emily*) with all 4 `"Simulated dossier material"` / `"Tư liệu mô phỏng"` forensic apps (`E1` Browser + Pop-up + HTML Source Inspector, `E2` OS Event Viewer + Official Support Guide, `E4` Remote Support Audit Log `19:22:08`, `E6` Shared-Source Diff + Business Registry). `OBJ_05` opens an unlocked 5-App Portrait Smartphone (`MargaretPhone`: **Recents/Call Log** `19:14` `26m 18s` -> `E3`, **Contacts**, **Messages**, **Photos** bespoke SVG, **Notes**).
6. **Mandatory Zero-OS-Mouse-Lock Playwright Harness (`R10.1`–`R10.6`).** Automated E2E tests run strictly in `chromium-headless` (never `--headed` or `headless: false`) and install `tests/e2e/helpers/virtualPointerLock.ts` via `page.addInitScript` so Chromium never invokes native `Element.prototype.requestPointerLock()` / Win32 `ClipCursor`, while production `AppPointerLockPort` and `DomPorts` execute their real `pointerlockchange` path unmodified.

---

## Architecture

```mermaid
flowchart LR
  subgraph app["src/app (Composition & Routing)"]
    CA["composeApp()"]
    BR["createCase02BridgeStore()"]
    AP["App.tsx / Case02GameLayers"]
    DP["DomPorts + AppPointerLockPort"]
  end

  subgraph engine["src/engine/case02 (Pure TS)"]
    CS["Case02Store + Selectors + Actions"]
  end

  subgraph interaction["src/interaction (Shared Pure State)"]
    IC["case02.channel (target, overlay, pointerLock, pause)"]
    TG["targetGeometry.ts (pickTarget, hasLineOfSight)"]
  end

  subgraph world02["src/world/case02 (Bespoke Ohio Study 3D)"]
    LY["case02Layout.ts (6.4m x 7.2m x 2.85m)"]
    TX["case02Textures.ts (Mulberry32 DataTextures)"]
    MR["MargaretStudyRoom.tsx (Shared Shell ACT1-ACT4)"]
    PS["Case02PresentScene.tsx (20:15 Warm Study)"]
    PR["Case02PlayerRig.tsx (Entry + WASD + Look)"]
    TR["Case02Targeting.tsx + Case02InteractionMarkers.tsx"]
    FS["Case02FlashbackScene.tsx (19:12-19:14 Seated POV)"]
  end

  subgraph ui02["src/ui/case02 (Multi-App Forensics & Screens)"]
    BF["Case02Briefing.tsx (Guidance + Intake Call)"]
    HD["Case02Hud.tsx (Enlarged / Compact Mission HUD)"]
    KR["useCase02RoomKeys.ts (E, Tab, Q, H, Esc)"]
    OL["Case02OverlayLayer.tsx"]
    DT["MargaretComputer.tsx (OBJ_04 Win11 6-App OS)"]
    PH["MargaretPhone.tsx (OBJ_05 Portrait 5-App Phone)"]
    SK["NotebookCloseup (OBJ_01) + InvoicesOverlay (OBJ_02) + MantelKeepsake (OBJ_03) + Case02Journal"]
    BD["Case02Board.tsx (ACT2 SVG-Yarn 3-Verdict Corkboard)"]
    A3["Case02Act3.tsx (ACT3 19:12-19:14 POV)"]
    DB["Case02Debrief.tsx (ACT4 The Notebook + PNG Rule Card + FTC)"]
  end

  CA --> CS
  CA --> BR
  CA --> IC
  AP --> DP
  AP --> MR
  AP --> PS
  AP --> FS
  AP --> BF
  AP --> HD
  AP --> KR
  AP --> OL
  AP --> BD
  AP --> A3
  AP --> DB
  PS --> LY
  PS --> TX
  MR --> LY
  MR --> TX
  FS --> LY
  FS --> TX
  PR --> LY
  PR --> IC
  TR --> LY
  TR --> TG
  TR --> IC
  HD --> CS
  HD --> IC
  OL --> DT
  OL --> PH
  OL --> SK
  DT --> CS
  PH --> CS
  SK --> CS
  BD --> CS
  BD --> IC
  A3 --> CS
  DB --> CS
```

### Static Gate Guardrails (`R1.4`–`R1.7`)

| Repository Gate | Rule Enforced on `src/world/case02/**` & `src/ui/case02/**` | Concrete Design Guardrail |
|---|---|---|
| `eslint.config.js` (`worldBoundary`) | `src/world/**` cannot import `ui`, `app`, `cases`, `locales` | `MargaretStudyRoom`, `Case02PresentScene`, `Case02FlashbackScene`, `Case02PlayerRig`, and `Case02Targeting` render zero text and read only `src/engine`, `src/engine/case02`, `src/interaction`, and sibling `src/world` helpers (`collision.ts`, `movement.ts`, `scriptedMove.ts`, `cameraOwner.ts`). |
| `eslint.config.js` (`uiBoundary`) | `src/ui/**` cannot import `world`, `app` | `src/ui/case02/**` imports only `src/engine`, `src/engine/case02`, `src/interaction`, `src/locales/ui`, and shared UI utilities (`closeOverlay`, `TopLayer`, `BriefingGuidance`, `HudControlsHint`, `exportRuleCard`). |
| `eslint.config.js` (`noRemoteBoundary`) | Bans `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon` identifiers and `.fetch` member expressions | Zero network calls in 3D or UI; external FTC link in `Case02Debrief` is a plain `<a href="..." target="_blank" rel="noopener noreferrer">`. |
| `src/ui/selectors-only.test.ts` | Bans `.run` / `['run']` property access and direct `getState().<prop>` reads in `src/ui/**` and `src/world/**` | Every store read goes through `useCase02Selector(case02Store, selector)` or `selector(store.getState())`; **never name any local object field or method `.run` inside `src/ui/case02/**` or `src/world/case02/**`**. |
| `src/interaction/pointerLock.clickSites.test.ts` | Native `requestPointerLock`/`exitPointerLock` only in `src/app/pointerLockPort.ts`; `pointerLock.request(` only in the 6 allowlisted files | `Case02Hud` mounts shared `<ClickToContinue store={bridgeStore} channel={channel} />`; `Case02OverlayLayer` closes overlays through shared `closeOverlay(bridgeStore, channel, kind, { byClick })`; `Case02Board.tsx` is already in `REQUEST_CALL_SITES` for its `X` close button; `PauseMenu` sits in shared `TopLayer`. No new file calls `channel.pointerLock.request(`. |

---

## Exact Numeric `6.4 m × 7.2 m × 2.85 m` Room Blockout (`src/world/case02/case02Layout.ts`)

### Coordinate & Camera Conventions

- **Origin `(0, 0, 0)`:** Floor center of Margaret's study-den.
- **Axes:** `+X` East (fireplace wall), `-X` West (built-in bookcases & corkboard wall), `+Y` Up, `-Z` North (study desk & Colonial bay window), `+Z` South (6-panel entry door).
- **Heading (`yawDeg` ψ) & Pitch (`pitchDeg` φ):** Identical to `src/interaction/targetGeometry.ts` and `src/world/movement.ts`:
  - `ψ = 0°` faces `+Z` (South), `ψ = 90°` faces `+X` (East), `ψ = 180°` faces `-Z` (North), `ψ = 270°` faces `-X` (West).
  - Forward unit vector: `f(ψ, φ) = (cos φ · sin ψ, sin φ, cos φ · cos ψ)`.
- **Frustum:** Vertical FOV `60°`, reference aspect `16 / 9` (`1280×720` and `1920×1080`), horizontal FOV `91.49°`.

### Core Constants (`src/world/case02/case02Layout.ts`)

```ts
import type { Box3, CameraPose, Point3, PointId } from '../../interaction/targetGeometry';
import type { CollisionSet } from '../collision';
import type { Rect2 } from '../room/layout';

export const CASE02_ROOM_BOUNDS: Rect2 = {
  minX: -3.2,
  maxX: 3.2,
  minZ: -3.6,
  maxZ: 3.6,
}; // 6.4 m (E-W) x 7.2 m (N-S)

export const CASE02_ROOM_HEIGHT = 2.85;
export const CASE02_EYE_HEIGHT = 1.6;
export const CASE02_SEATED_EYE_HEIGHT = 1.24;
export const CASE02_FOV_VERTICAL_DEG = 60;
export const CASE02_ASPECT_16_9 = 16 / 9;

export const CASE02_WALK_SPEED = 2.0;          // m/s (within [1.5, 2.5])
export const CASE02_INTERACTION_RANGE = 2.0;   // m to nearest point on hit sphere
export const CASE02_INTERACTION_RADIUS = 0.4;  // m hit sphere radius
export const CASE02_PLAYER_RADIUS = 0.3;       // m horizontal body circle
export const CASE02_ENTRY_DURATION_MS = 1500;  // ms scripted step-in from doorway

export const CASE02_DOOR = {
  x: -0.95,
  z: 3.6,
  width: 1.0,
  height: 2.15,
} as const;

export const CASE02_WINDOW = {
  x: 0.15,
  y: 1.55,
  z: -3.6,
  width: 1.8,
  height: 1.25,
} as const;

export const CASE02_ENTRY_START: CameraPose = {
  x: -0.95,
  y: CASE02_EYE_HEIGHT,
  z: 3.25,
  yawDeg: 180,
  pitchDeg: -8,
};

export const CASE02_SPAWN_POINT: CameraPose = {
  x: -0.95,
  y: CASE02_EYE_HEIGHT,
  z: 2.4,
  yawDeg: 180,
  pitchDeg: -27,
};
```

### Spawn Frustum Verification (`CASE02_SPAWN_POINT`, `60° × 16:9`, `R2.8`)

At `CASE02_SPAWN_POINT = (-0.95, 1.60, 2.40, yawDeg = 180, pitchDeg = -27)`, vertical view spans `[-57°, +3°]` and horizontal view spans `[-45.7°, +45.7°]`:

| Landmark | World Position `(x, y, z)` | Projected NDC `(ndcX, ndcY)` | Inside `[-1, 1]²`? |
|---|---|---|---|
| `OBJ_01` (Teacher's Spiral Planner on Desk) | `(-0.95, 0.80, -1.95)` | `(0.000, +0.520)` | Yes |
| `OBJ_04` (24" All-in-One Desktop on Desk) | `(-0.10, 1.04, -1.95)` | `(+0.197, +0.623)` | Yes |
| `OBJ_06` (West Evidence Corkboard) | `(-3.14, 1.50, -0.25)` | `(-0.888, +0.799)` | Yes |
| `CASE02_WINDOW` (North Colonial Sash Bay Window) | `(+0.15, 1.55, -3.60)` | `(+0.198, +0.861)` | Yes |

### Furniture Footprint & `CASE02_COLLISION_SET` Table (8 Grounded Boxes, `R2.1`–`R2.7`, `R4.2`)

`CASE02_COLLISION_SET: CollisionSet = { bounds: CASE02_ROOM_BOUNDS, boxes: [...] }` contains 8 solid furniture AABBs (all resting flush on `minY = 0`). With `CASE02_PLAYER_RADIUS = 0.30 m`, every walkway provides wide clearance (`>= 0.97 m` body-center width, `>= 1.27 m` wall-to-wall):

| Box Constant | Zone & Prop | `minX .. maxX` (m) | `minZ .. maxZ` (m) | `minY .. maxY` (m) | Player-Radius (`0.30 m`) Clearance Proof |
|---|---|---|---|---|---|
| `DESK_BOX` | North Solid-Oak Teacher's Study Desk | `-1.55 .. +0.35` (`1.90 m`) | `-2.25 .. -1.45` (`0.80 m`) | `0.00 .. 0.76` | North window aisle `z ∈ [-3.60, -2.25]` (`1.35 m`); NW corridor to `BOOKCASE_NORTH_BOX` (`maxX = -2.82`) is **`1.27 m` wide** (`x ∈ [-2.52, -1.85]` valid body centers). |
| `CREDENZA_BOX` | NW Mahogany Filing Credenza (`OBJ_02`) | `-3.05 .. -1.95` (`1.10 m`) | `-3.55 .. -2.95` (`0.60 m`) | `0.00 .. 0.82` | `0.70 m` clear South of credenza before `DESK_BOX` North face (`z = -2.25`); open approach at `z = -2.20`. |
| `FIREPLACE_HEARTH_BOX` | East Red-Brick Hearth & Mantel (`OBJ_03`) | `+2.65 .. +3.20` (`0.55 m`) | `-1.10 .. +0.70` (`1.80 m`) | `0.00 .. 1.38` | `2.30 m` clear East walkway between `DESK_BOX` (`maxX = +0.35`) and hearth (`minX = +2.65`). |
| `BOOKCASE_NORTH_BOX` | West Built-in Oak Bookcase (North wing) | `-3.20 .. -2.82` (`0.38 m`) | `-2.05 .. -0.95` (`1.10 m`) | `0.00 .. 2.15` | `1.27 m` clear gap to `DESK_BOX` (`minX = -1.55`); `1.40 m` central recess between North and South bookcases for `OBJ_06`. |
| `BOOKCASE_SOUTH_BOX` | West Built-in Oak Bookcase (South wing) | `-3.20 .. -2.82` (`0.38 m`) | `+0.45 .. +1.55` (`1.10 m`) | `0.00 .. 2.15` | `2.05 m` clear South-West floor to room center and South door (`x = -0.95`). |
| `ARMCHAIR_BOX` | SE Forest-Green Tufted Reading Armchair | `+1.85 .. +2.75` (`0.90 m`) | `+1.75 .. +2.65` (`0.90 m`) | `0.00 .. 0.96` | Nestled in SE reading nook; `2.20 m` open floor West of `END_TABLE_BOX` (`minX = +1.25`) toward spawn (`x = -0.95`). |
| `END_TABLE_BOX` | SE Round Walnut End-Table (`OBJ_05` + Tea) | `+1.25 .. +1.75` (`0.50 m`) | `+1.35 .. +1.85` (`0.50 m`) | `0.00 .. 0.64` | Directly accessible from room center `(0.55, 1.60)` with `0.65 m` clearance past `0.30 m` body radius. |
| `FLOOR_LAMP_BASE_BOX` | SE Warm Brass Floor Lamp | `+2.75 .. +3.05` (`0.30 m`) | `+2.75 .. +3.05` (`0.30 m`) | `0.00 .. 1.72` | Tucked behind armchair in SE corner (`x = 2.90, z = 2.90`), zero path obstruction. |

*(Note: Margaret's Windsor captain's chair at `(x = -0.35, z = -1.05)` is a non-colliding decorative mesh with `raycast={noRaycast}` tucked in front of the right half of the desk so it never blocks the `x = -0.95` straight walk to `OBJ_01` or the `x = -0.10` approach to `OBJ_04`.)*

### `CASE02_OCCLUDERS` Table (19 Raycast Boxes, `R4.4`, `R4.7`)

`CASE02_OCCLUDERS: readonly Box3[]` splits the desk into its top slab (`y ∈ [0.71, 0.76]`) and four corner legs (`0.07 m × 0.07 m`, `y ∈ [0, 0.71]`) and adds the upper chimney breast and corkboard backing frame so line-of-sight rays match visible 3D solids:

| # | Occluder | `minX .. maxX` | `minY .. maxY` | `minZ .. maxZ` |
|---|---|---|---|---|
| 1–4 | Outer North / South / West / East Walls (`WALL = 0.12 m`) | Perimeter of `[-3.2, 3.2]` | `0.00 .. 2.85` | Perimeter of `[-3.6, 3.6]` |
| 5–6 | Floor (`[-0.12, 0]`) & Ceiling (`[2.85, 2.97]`) | `-3.20 .. +3.20` | `-0.12..0` / `2.85..2.97` | `-3.60 .. +3.60` |
| 7 | Desk Top Slab | `-1.55 .. +0.35` | `0.71 .. 0.76` | `-2.25 .. -1.45` |
| 8–11 | Four Desk Corner Legs (`0.07 m` square) | `{-1.55..-1.48, +0.28..+0.35}` | `0.00 .. 0.71` | `{-2.25..-2.18, -1.52..-1.45}` |
| 12 | `CREDENZA_BOX` | `-3.05 .. -1.95` | `0.00 .. 0.82` | `-3.55 .. -2.95` |
| 13 | `FIREPLACE_HEARTH_BOX` | `+2.65 .. +3.20` | `0.00 .. 1.38` | `-1.10 .. +0.70` |
| 14 | `FIREPLACE_CHIMNEY_UPPER_BOX` | `+2.92 .. +3.20` | `1.38 .. 2.85` | `-0.95 .. +0.55` |
| 15 | `BOOKCASE_NORTH_BOX` | `-3.20 .. -2.82` | `0.00 .. 2.15` | `-2.05 .. -0.95` |
| 16 | `BOOKCASE_SOUTH_BOX` | `-3.20 .. -2.82` | `0.00 .. 2.15` | `+0.45 .. +1.55` |
| 17 | `CORKBOARD_FRAME_BOX` | `-3.20 .. -3.16` | `1.05 .. 1.95` | `-0.85 .. +0.35` |
| 18 | `ARMCHAIR_BOX` | `+1.85 .. +2.75` | `0.00 .. 0.96` | `+1.75 .. +2.65` |
| 19 | `END_TABLE_BOX` | `+1.25 .. +1.75` | `0.00 .. 0.64` | `+1.35 .. +1.85` |

### `CASE02_OBJ_ANCHORS` & Mathematically Verified Walked Poses Table (`R4.6`, `R4.7`)

Every anchor in `CASE02_OBJ_ANCHORS` sits strictly outside all 19 `CASE02_OCCLUDERS` boxes (resting above its supporting surface or proud of its wall frame). Every row below was verified in Node by stepping `walkDisplacement` + `resolveMove` from `CASE02_SPAWN_POINT = (-0.95, 1.60, 2.40)` at both `1/60 s` and `1/30 s`:

| Point | Surface & World Anchor `(x, y, z)` | Walked Legs from `CASE02_SPAWN_POINT` | Reached Camera `(x, y, z)` | Aim `(yaw°, pitch°)` | Center / Sphere Dist (`<= 2.0 m`) | Ray Perp Offset (`<= 0.40 m`) | `hasLineOfSight` & `pickTarget` |
|---|---|---|---|---|---|---|---|
| `OBJ_01` (Teacher's Planner) | Desk Left `(-0.95, 0.80, -1.95)` (`0.04 m` above `0.76 m` desk) | Hold `KeyW` at `yaw 180°` until `DESK_BOX` stops player (`maxZ -1.45 + 0.30 = -1.15`) | `(-0.95, 1.60, -1.15)` | `(180.0°, -27.0°)` *(zero mouse move; `-45.0°` dead-center)* | `1.131 m` / **`0.731 m`** | **`0.350 m`** (`0.000 m` at `-45°`) | `true` -> `'OBJ_01'` (`60 Hz` & `30 Hz`) |
| `OBJ_02` (Invoices & Statements) | NW Credenza `(-2.45, 0.88, -3.20)` (`0.06 m` above `0.82 m` top) | `yaw 270°` for `1.40 m`, then `yaw 180°` for `4.60 m` | `(-2.35, 1.60, -2.20)` | `(185.7°, -35.6°)` | `1.236 m` / **`0.836 m`** | **`0.0004 m`** | `true` -> `'OBJ_02'` |
| `OBJ_03` (Mantel Portrait, Plaque & Clock) | East Mantel `(+2.78, 1.56, -0.20)` (`0.18 m` above `1.38 m` mantel, `0.14 m` proud of upper chimney `2.92`) | `yaw 180°` for `2.60 m`, then `yaw 90°` for `2.55 m` | `(+1.60, 1.60, -0.20)` | `(90.0°, -1.9°)` | `1.181 m` / **`0.781 m`** | **`0.0009 m`** | `true` -> `'OBJ_03'` |
| `OBJ_04` (24" All-in-One Desktop PC) | Desk Right `(-0.10, 1.04, -1.95)` (screen center above `0.76 m` desk) | `yaw 90°` for `0.85 m`, then `yaw 180°` until `DESK_BOX` stops player | `(-0.10, 1.60, -1.15)` | `(180.0°, -35.0°)` | `0.977 m` / **`0.577 m`** | **`0.0001 m`** | `true` -> `'OBJ_04'` |
| `OBJ_05` (Portrait Smartphone on Dock) | SE End-Table `(+1.50, 0.74, +1.60)` (`0.10 m` above `0.64 m` tabletop) | `yaw 180°` for `0.80 m`, then `yaw 90°` for `1.50 m` | `(+0.55, 1.60, +1.60)` | `(90.0°, -42.2°)` | `1.281 m` / **`0.881 m`** | **`0.0010 m`** | `true` -> `'OBJ_05'` |
| `OBJ_06` (Wide Evidence Corkboard) | West Wall `(-3.14, 1.50, -0.25)` (`0.02 m` proud of `-3.16` frame) | `yaw 180°` for `2.65 m`, then `yaw 270°` for `0.90 m` | `(-1.85, 1.60, -0.25)` | `(270.0°, -4.4°)` | `1.294 m` / **`0.894 m`** | **`0.0007 m`** | `true` -> `'OBJ_06'` |

### `CASE02_SEAT_FRAMINGS` (`ACT3` / `ACT4` Seated POV at Windsor Desk Chair, `R3.6`)

| Beat / Outcome | Camera `(x, y, z)` | `(yawDeg, pitchDeg)` | Visual Composition |
|---|---|---|---|
| `BEAT_1` (`19:12`) | `(-0.30, 1.24, -1.08)` | `(170.0°, -12.5°)` | Seated at Margaret's desk facing the 24" All-in-One PC (`OBJ_04`) and green banker's lamp; bay window rain at upper-right. |
| `BEAT_2` & `DECISION` (`19:13`–`19:14`) | `(-0.40, 1.26, -1.02)` | `(174.0°, -16.0°)` | Slight lean encompassing both the 24" monitor (`OBJ_04`) and the open spiral planner (`OBJ_01`) where `"Daniel — Westbridge Support"` would be written. |
| `OUTCOME` (`CALL_POPUP`) | `(-0.45, 1.24, -1.05)` | `(176.0°, -18.0°)` | Holds steady on the alert-lit monitor and planner (`attentionActive = true`, zero shake, zero red strobe). |
| `OUTCOME` (`BOOKMARKED_SUPPORT`) | `(-0.20, 1.24, -1.06)` | `(173.0°, -12.0°)` | Settles calmly onto the monitor as its screen graphic switches to the calm green/slate official guide (`attentionActive = false`). |
| `OUTCOME` (`CALL_EMILY`) & `ACT4` | `(-0.50, 1.25, -1.00)` | `(162.0°, -14.0°)` | Turns slightly toward the warm hearth & planner while the monitor attention glow eases down (`attentionActive = false`). |

---

## Procedural PBR `THREE.DataTexture` Palette & Two-State Lighting (`src/world/case02/`)

### Procedural Textures (`src/world/case02/case02Textures.ts`, `R3.1`–`R3.3`)

All textures are cached module singletons created via `createPrng` (Mulberry32) into `Uint8Array` RGBA buffers (`THREE.SRGBColorSpace` for albedo/emissive maps, `THREE.NoColorSpace` for roughness/alpha maps), with **zero `CanvasTexture` and zero glyphs**:

| Singleton Function | Resolution | Surface / Prop | Visual Pattern |
|---|---|---|---|
| `honeyOakPlankTexture()` + `honeyOakRoughnessTexture()` | `256 × 256` (repeat `6 × 7`) | Study floor (`y = 0`) | Warm honey-amber oak boards (`#8b5e34`–`#a67446`), staggered plank seams, subtle satin grain roughness variation. |
| `braidedAutumnRugTexture()` | `256 × 256` | Centered oval floor rug (`x ∈ [-1.6, 1.4], z ∈ [-0.9, 1.5]`) | Concentric braided rings of russet, oatmeal, forest sage, and muted burgundy with soft alpha fringe. |
| `craftsmanWallpaperTexture()` | `128 × 128` (repeat `8 × 2`) | Upper walls (`y ∈ [0.95, 2.73]`) | Warm sage-oatmeal woven linen (`#c9c5b4` / `#9aa38f`) with subtle vertical Craftsman stripe tone. |
| `shakerWainscotTexture()` | `128 × 128` (repeat `8 × 1`) | Lower walls (`y ∈ [0, 0.95]`), door, window trim, crown (`y ∈ [2.73, 2.85]`) | Warm cream painted wood (`#e8e2d5`) with subtle brushed-enamel grain and recessed Shaker stile shading. |
| `hearthBrickTexture()` + `emberBedTexture()` | `128 × 128` | East fireplace (`x ∈ [2.65, 3.20]`) | Aged Ohio red-brown clay brick with warm mortar joints; soft low-glow amber charcoal ember bed inside firebox. |
| `quarterSawnOakTexture()` / `mahoganyWoodTexture()` | `128 × 128` | Desk, West bookcases, corkboard frame (`oak`); NW credenza & SE end-table (`mahogany/walnut`) | Rich quarter-sawn medullary rays (`#6d4726`) and deep reddish-brown mahogany (`#4e2a1e`). |
| `tuftedForestFabricTexture()` | `128 × 128` | SE reading armchair | Deep forest-green woven wool (`#274235`) with diamond button-tuft shading. |
| `corkboardLinenTexture()` | `128 × 128` | `OBJ_06` West corkboard (`z ∈ [-0.85, 0.35]`) | Warm tan cork/linen weave (`#b99362`) with pinned index-card blocks and colored yarn line segments (zero text). |
| `colonialWindowGlassTexture()` | `128 × 128` (alpha) | North sash bay window glass (`z = -3.566`, `renderOrder={2}`) | Translucent condensation mist near mullions + vertical rain-streak alpha channels catching porch/streetlamp amber rim. |
| `studyContactShadowTexture()` + `warmLampPoolTexture()` | `128 × 128` (alpha) | Floor under all 8 furniture groups + desk/end-table focal props | Soft radial/elliptical ambient-occlusion contact core (`depthWrite={false}`) + warm amber pool halo under banker's lamp and SE floor lamp. |
| `monitorScreenTexture(kind)` | `240 × 150` | `OBJ_04` 24" All-in-One screen face (`0.53 m × 0.31 m`) | **Glyph-free** layouts: `'desktop2015'` (autumn wallpaper + multi-window cards + centered taskbar strip), `'popupAlert1912'` (news column bars + centered amber/coral modal card with icon blocks), `'calmGuide1914'` (calm slate/sage verified support cards). |

### Two-State Lighting Budget (`<= 4` `PointLight`s + `1` `AmbientLight`, `0` `SpotLight`s, `R3.4`–`R3.7`)

| Light Slot | `Case02PresentScene` (`ACT1`/`ACT2`, `20:15`) | `Case02FlashbackScene` (`ACT3`/`ACT4`, `19:12`–`19:14`) |
|---|---|---|
| `ambientLight` | `#cbbba4`, intensity `0.52` (cozy-turned-quiet warm interior fill; every wall & corner clearly legible without a flashlight) | `#d4c3aa`, intensity `0.56` |
| `PointLight 1` — Desk Banker's Lamp | `(-1.32, 1.18, -1.82)`, `#ffcf87`, intensity `2.1`, distance `3.6` (highlights `OBJ_01` planner & oak desk) | Same position, `#ffd596`, intensity `2.2`, distance `3.8` |
| `PointLight 2` — 24" Monitor Spill | `(-0.10, 1.06, -1.78)`, `#b8d4ff`, intensity `0.65`, distance `1.8` (`desktop2015` screen) | Interpolated by `attentionLevel ∈ [0, 1]`: `#ffb07a` (`0.95` when `attentionActive = true`) smoothly easing (`exp(-dt * 3.5)`) to `#a8d5ba` (`0.45` when `attentionActive = false`) |
| `PointLight 3` — Hearth & Mantel Warmth | `(+2.48, 0.95, -0.20)`, `#ff9b54`, intensity `1.35`, distance `4.2` (warms East brickwork, `OBJ_03` portrait/plaque, braided rug) | Same position, `#ffa463`, intensity `1.45`, distance `4.2` |
| `PointLight 4` — SE Reading Nook / Bay Window | `(+2.15, 1.65, +2.15)`, `#ffdca8`, intensity `1.65`, distance `4.5` (illuminates `OBJ_05` smartphone dock, chamomile tea mug, green armchair, and West corkboard across room) | `(0.15, 1.75, -3.25)`, `#9db4d8`, intensity `0.85`, distance `3.5` (evening rain/porch rim across North bay window) |

- **`reduceEffects` & `pauseOpen` Discipline (`R3.7`):** Subtle fireplace ember breath (`±4%` intensity at `0.6 Hz`) and exterior rain streak drift advance only while `!pauseOpen && !reduceEffects`. When `reduceEffects === true`, rain streaks stand still as a quiet wet-window backdrop, ember/monitor intensities have **zero oscillation**, and `attentionLevel` steps/fades cleanly with `0` flashes/sec.

---

## Multi-App UI & Screen Contracts (`src/ui/case02/`)

### Component & File Ownership Map

| File | Responsibility | Key `data-testid` / Selectors |
|---|---|---|
| `Case02Briefing.tsx` | Pre-briefing `<BriefingGuidance />`, Margaret caller card, warm waveform, consent quote (`data-evidence`), `sound.play('callRingWithRain')`, `Open Dossier & Examine Room` (`acceptCase02`), `Back to Case Board` (`exitCase02ToBoard`) | `data-testid="case02-briefing"`, `case02-briefing-accept`, `case02-briefing-back` |
| `Case02Hud.tsx` | Enlarged Mission & Objectives HUD (`data-compact="false"` in Room Mode, `"true"` when `overlay !== null \|\| phase === 'ACT2'`), clock `20:15`, Pause `II`, `<HudControlsHint />` (no `hud-flashlight`), `Tab/Q/H` bar, `crosshair`, `Case02LabelBar`, `Case02ClueNotice`, `Case02HintPanel`, `<ClickToContinue store={bridgeStore} channel={channel} />` | `hud-top-left`, `clue-counter`, `hud-mission-badge`, `hud-objective`, `hud-question`, `hud-stage-tip`, `hud-clock`, `hud-pause`, `crosshair`, `label-bar`, `clue-notice`, `hint-panel` |
| `useCase02RoomKeys.ts` | Single `window` `keydown` router reading `inputGate`: `KeyE` -> `OBJ_01`..`OBJ_05` overlay or `OBJ_06` (`openCase02Board()`), `Tab` -> `'NOTEBOOK'` journal toggle, `KeyQ` -> toggle board, `KeyH` -> `requestCase02Hint()`, `Escape` -> close overlay (`byClick: false`), close board, or cancel restart | Zero room-key firing while `overlay !== null` (`R9.2`) |
| `Case02OverlayLayer.tsx` | Renders active `OverlayKind` (`'OBJ_01'`->`NotebookCloseup`, `'WASTEBASKET'`->`InvoicesOverlay`, `'CABINET'`->`MantelKeepsakeOverlay`, `'LAPTOP'`->`MargaretComputer`, `'PHONE'`->`MargaretPhone`, `'NOTEBOOK'`->`Case02Journal`) and closes via shared `closeOverlay(bridgeStore, channel, kind, { byClick })` | Moves initial focus to safe `X` button (`R9.2`) |
| `overlays/MargaretComputer.tsx` (`OBJ_04`) | **Windows 11 Multi-App All-in-One Desktop OS**: Ohio maple wallpaper, desktop icons, centered taskbar (`20:15`), **2 read-only context apps** (*Maple Grove Lesson Notes*, *Email Draft to Emily* — zero `data-evidence`, zero dispatches), and **4 badged forensic apps** (`data-testid="case02-simulated-badge"`):<br/>1. **Browser + Pop-up + HTML Source Inspector (`E1`)** -> `case02-obj04-tab1-action` (`inspectSavedAlertTab()`)<br/>2. **OS Event Viewer + Official Support Guide (`E2`)** -> `case02-obj04-tab2-action` (`compareSecurityAndGuide()`)<br/>3. **Remote Support Audit Log `19:22:08` (`E4`)** -> `case02-obj04-session-action` (`inspectSessionLog()`)<br/>4. **Public Search: Shared-Source Diff + Business Registry (`E6`)** -> `case02-obj04-trace-action` (`tracePublicArticles()`) & `case02-obj04-business-action` (`checkSameNameBusiness()`) | `case02-obj04-screen`, `case02-desktop-taskbar`, `case02-simulated-badge`, `case02-obj04-tab-1..4`, `case02-obj04-context-notes`, `case02-obj04-context-draft` |
| `overlays/MargaretPhone.tsx` (`OBJ_05`) | **Unlocked Portrait 5-App Smartphone**: notch/status bar (`20:15`), home pill, and 5 apps:<br/>1. **Recents / Call Log** (`19:14` Outgoing `+1 (800) 555-0194`, `26m 18s` -> `case02-obj05-check` `checkOutgoingCall()`)<br/>2. **Contacts** (`Emily`, `County Bank`, `Maple Grove`)<br/>3. **Messages** (warm SMS with Emily, zero `data-evidence`)<br/>4. **Photos** (`MargaretEmilyPhotoArt` SVG)<br/>5. **Notes** (everyday reading-group reminders, zero `data-evidence`) | `case02-obj05-screen`, `case02-phone-app-calls`, `case02-phone-app-contacts`, `case02-phone-app-messages`, `case02-phone-app-photos`, `case02-phone-app-notes`, `case02-obj05-check` |
| `overlays/NotebookCloseup.tsx` (`OBJ_01`) | Skeuomorphic wire-bound spiral Teacher's Planner showing `"Daniel — Westbridge Support"` (`+1 (800) 555-0194`) -> `checkNotebookEntry()` | `case02-obj01-screen`, `case02-obj01-check` |
| `overlays/InvoicesOverlay.tsx` (`OBJ_02`) | Accordion folder with `"Westbridge Support"` invoice + redacted County Bank wire receipt (`****-4819`, `$48,500 USD`) + simulated badge -> `inspectInvoices()` | `case02-obj02-screen`, `case02-obj02-inspect` |
| `overlays/MantelKeepsakeOverlay.tsx` (`OBJ_03`) | `MargaretEmilyPhotoArt` SVG + `"34 Years — Maple Grove Elementary"` brass-on-walnut plaque + mantel clock note (non-gating, zero dispatches) | `case02-obj03-screen` |
| `overlays/photos/MargaretEmilyPhotoArt.tsx` | Original inline vector SVG (`viewBox="0 0 320 240"`) depicting Margaret & Emily smiling beneath autumn Ohio maple trees | Reused in `OBJ_03` and `OBJ_05` Photos app |
| `overlays/Case02Journal.tsx` (`NOTEBOOK`) | Collected `E1`–`E6` cards from `getCase02Journal` with empty-state prompt | `case02-journal` |
| `Case02Board.tsx` (`ACT2`) | Oak-framed linen corkboard, `H1`–`H3` cards, `E1`–`E6` pinned index cards, `<svg aria-hidden="true">` yarn connectors, 3 Verdict buttons (`REFUTED`, `SUPPORTED`, `INSUFFICIENT`), `H2` `Earlier (19:14)` / `Later (19:22)` chronology slots, `H3` `"According to the announcement…"` / `"Theo thông báo…"` callout (`Return to dossier` + `Dismiss`), 5-step timeline, single-fire `Reconstruct`, and `X` close (`channel.pointerLock.request()`) | `case02-board`, `case02-h3-callout`, `case02-h3-return-dossier`, `case02-h3-dismiss`, `case02-board-timeline`, `case02-reconstruct` |
| `Case02Act3.tsx` (`ACT3`) | Seated `19:12`–`19:14` POV HUD, persistent `$48,500` historical-record disclaimer, player-paced `BEAT_1`/`BEAT_2`, zero-timer `DECISION` (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`), `OUTCOME` reaction + 1-sentence explanation + `Open The Notebook`, `data-attention="active" \| "eased"` | `case02-act3`, `case02-act3-disclaimer`, `case02-choice-*`, `case02-proceed-debrief` |
| `Case02Debrief.tsx` (`ACT4`) | *The Notebook* spiral page + investigator inscription, Margaret & Emily lines, 3 structured summary rows, primary `19:14` choice recap, inline `19:14` alternative simulator under historical-vs-hypothetical disclaimer, `1080×1920` PNG Rule Card download (`exportRuleCard`), verified FTC link (`target="_blank" rel="noopener noreferrer"`), live `VI`/`EN`, `Play Case #02 Again`, `Back to the case board` | `case02-debrief`, `case02-debrief-notebook-note`, `case02-debrief-alternatives`, `case02-download-rule-card`, `case02-ftc-link` |

### `OverlayKind` Mapping for Case #02 (`useCase02RoomKeys.ts` & `Case02OverlayLayer.tsx`)

Case #02 reuses `InteractionChannel`'s existing `OverlayKind` union without editing `src/interaction/channel.ts`:

| `PointId` / Key | `OverlayKind` | Case #02 Component |
|---|---|---|
| `OBJ_01` (`KeyE`) | `'OBJ_01'` | `NotebookCloseup` (Teacher's Spiral Planner) |
| `OBJ_02` (`KeyE`) | `'WASTEBASKET'` | `InvoicesOverlay` (`$48,500` Invoices & Redacted Statements) |
| `OBJ_03` (`KeyE`) | `'CABINET'` | `MantelKeepsakeOverlay` (Autumn Portrait, Plaque & Mantel Clock) |
| `OBJ_04` (`KeyE`) | `'LAPTOP'` | `MargaretComputer` (Windows 11 6-App Desktop OS) |
| `OBJ_05` (`KeyE`) | `'PHONE'` | `MargaretPhone` (Portrait 5-App Smartphone) |
| `OBJ_06` (`KeyE` or `KeyQ`) | *(none; phase becomes `'ACT2'`)* | `Case02Board` (3-Verdict Corkboard) |
| `Tab` | `'NOTEBOOK'` | `Case02Journal` (`E1`–`E6` Evidence Journal) |

---

## Mandatory Playwright Zero-OS-Mouse-Lock Design (`tests/e2e/helpers/virtualPointerLock.ts`, `R10.1`–`R10.6`)

### Why Native `requestPointerLock()` Must Be Virtualized on Windows

When Chromium executes native `Element.prototype.requestPointerLock()` on Windows (even in certain headless/GPU configurations or if anyone ever invokes Playwright locally), Chromium's browser process can invoke Win32 `ClipCursor` / raw mouse capture, hijacking or freezing the developer's physical desktop mouse cursor. At the same time, `AGENTS.md` and `R10.5` forbid adding test-only hooks or shortcuts to `src/**`.

Because `src/app/pointerLockPort.ts` interacts with the browser exclusively through three standard DOM surfaces—`target.requestPointerLock()`, `document.exitPointerLock()`, and `document.pointerLockElement`—and `src/app/DomPorts.tsx` listens to `document.addEventListener('pointerlockchange', ...)`, virtualizing those three DOM properties via `page.addInitScript` inside `tests/e2e/helpers/virtualPointerLock.ts` exercises **100% of the unmodified production `AppPointerLockPort` + `DomPorts` + `pointerLockReducer` + `Case02PlayerRig` + `Case02Targeting` code path** while guaranteeing **zero native browser/OS cursor lock calls**.

### Exact Helper Contract (`tests/e2e/helpers/virtualPointerLock.ts`)

```ts
import { test, type Page } from '@playwright/test';

/**
 * Installs a strictly in-page virtual Pointer Lock shim before any app script runs.
 * - Never calls native Element.prototype.requestPointerLock (zero Win32 ClipCursor).
 * - Preserves production AppPointerLockPort + DomPorts pointerlockchange flow.
 */
export async function installVirtualPointerLock(page: Page): Promise<void> {
  await page.addInitScript(() => {
    let virtualLockedElement: Element | null = null;

    Object.defineProperty(Document.prototype, 'pointerLockElement', {
      configurable: true,
      get() {
        return virtualLockedElement;
      },
    });

    Element.prototype.requestPointerLock = function requestVirtualPointerLock(): Promise<void> {
      if (!this.isConnected) {
        document.dispatchEvent(new Event('pointerlockerror'));
        return Promise.resolve();
      }
      virtualLockedElement = this;
      document.dispatchEvent(new Event('pointerlockchange'));
      return Promise.resolve();
    };

    Document.prototype.exitPointerLock = function exitVirtualPointerLock(): void {
      if (virtualLockedElement !== null) {
        virtualLockedElement = null;
        document.dispatchEvent(new Event('pointerlockchange'));
      }
    };

    // Match browser-native Escape behavior when pointer lock is held:
    window.addEventListener(
      'keydown',
      (event: KeyboardEvent) => {
        if (event.code === 'Escape' && virtualLockedElement !== null) {
          virtualLockedElement = null;
          document.dispatchEvent(new Event('pointerlockchange'));
        }
      },
      true,
    );
  });
}

/** Dispatches a synthetic relative mouse-look delta to the locked document without moving the OS cursor. */
export async function dispatchVirtualLook(page: Page, movementX: number, movementY: number): Promise<void> {
  await page.evaluate(
    ({ dx, dy }) => {
      document.dispatchEvent(
        new MouseEvent('mousemove', {
          bubbles: true,
          cancelable: true,
          movementX: dx,
          movementY: dy,
        }),
      );
    },
    { dx: movementX, dy: movementY },
  );
}

/** Registers automatic post-test cleanup so no virtual/native lock can ever leak across tests. */
export function registerVirtualPointerLockCleanup(getPage: () => Page | undefined): void {
  test.afterEach(async () => {
    const page = getPage();
    if (!page || page.isClosed()) return;
    await page.evaluate(() => {
      if (document.pointerLockElement !== null) {
        document.exitPointerLock();
      }
    }).catch(() => {});
  });
}
```

---

## Correctness Properties

*Each property is implemented as a fast-check property test (`numRuns >= 100`) under `src/world/case02/props/` or `src/ui/case02/props/`, tagged `// Feature: case-02-ohio-study-room, Property N: <title>`.*

### Property 1: Study Walk Bounds & 8-Box Furniture Non-Overlap

For all valid starting positions outside `CASE02_COLLISION_SET`, all subsets of held `WASD` keys, all camera yaws `ψ ∈ [-720°, 720°]`, and all frame deltas `Δt ∈ (0, 0.1] s`, stepping `walkDisplacement` + `resolveMove(..., CASE02_COLLISION_SET, CASE02_PLAYER_RADIUS)` keeps the `0.30 m` player body circle strictly inside `CASE02_ROOM_BOUNDS` (`[-3.2, 3.2] × [-3.6, 3.6]`) and outside all 8 furniture boxes of `CASE02_COLLISION_SET`.

**Validates: Requirements `R2.1`, `R2.3`–`R2.7`, `R4.2`**

### Property 2: Frame-Rate-Independent Normalized Walking Speed

For all camera yaws `ψ` and frame deltas `Δt ∈ (0, 0.1] s` in open floor space away from collision contact, every two-key diagonal (`WA`, `WD`, `SA`, `SD`) produces the exact same horizontal displacement magnitude `CASE02_WALK_SPEED * Δt` (`±1e-9`) as a single cardinal key (`W`, `A`, `S`, `D`), and opposite key pairs (`WS`, `AD`) cancel to zero.

**Validates: Requirements `R4.2`**

### Property 3: Anchor Isolation, Spawn Frustum, and Walked-Pose Reachability

Across `CASE02_LAYOUT`: (a) every anchor in `CASE02_OBJ_ANCHORS` (`OBJ_01`–`OBJ_06`) lies strictly outside all 19 boxes of `CASE02_OCCLUDERS`; (b) at `CASE02_SPAWN_POINT`, `OBJ_01`, `OBJ_04`, `OBJ_06`, and `CASE02_WINDOW` project inside `[-1, 1]²` NDC (`60° × 16:9`); (c) holding `KeyW` from `CASE02_SPAWN_POINT` with zero mouse movement stops at `(-0.95, 1.60, -1.15)` and `pickTarget` returns `'OBJ_01'` at both `60 Hz` and `30 Hz`; and (d) walking each row of `CASE02_WALKED_POSES` from `CASE02_SPAWN_POINT` reaches its target position (`±1e-4 m`) where `hasLineOfSight` is `true` and `pickTarget` returns that exact `PointId`.

**Validates: Requirements `R2.8`, `R4.4`, `R4.6`, `R4.7`**

### Property 4: Procedural `case02Textures` Determinism, Buffer Integrity, and Zero DOM/Canvas Dependency

For every exported generator in `src/world/case02/case02Textures.ts`, repeated calls return the identical cached `THREE.DataTexture` singleton (or aspect/kind-keyed singleton), its `image.data` is a `Uint8Array` of exact length `width * height * 4` with finite bytes and non-degenerate variance, and `case02Textures.ts` executes cleanly in Node (`typeof document === 'undefined'`) with zero `CanvasTexture` instances.

**Validates: Requirements `R3.1`, `R3.3`**

### Property 5: Two-State Lighting Budget, Monotonic Attention Ease, and `Reduce effects` / Pause Discipline

For all sequences of `(phase, beat, choice, attentionActive, reduceEffects, pauseOpen, dt)` stepped through the pure lighting/attention helper of `Case02PresentScene` / `Case02FlashbackScene`: (a) `attentionLevel` stays bounded in `[0, 1]`; (b) while `pauseOpen === true`, `attentionLevel` and ambient timers advance by `0`; (c) when `attentionActive === false` and `!pauseOpen`, `attentionLevel` decreases monotonically toward `0`; (d) when `reduceEffects === true`, periodic ember/rain oscillation amplitude is identically `0`; and (e) active lights never exceed `4` `PointLight`s + `1` `AmbientLight` (`0` `SpotLight`s).

**Validates: Requirements `R3.4`, `R3.5`, `R3.6`, `R3.7`, `R8.4`**

### Property 6: Camera Pose Preservation Across `ACT1 <-> ACT2` and Full Reset on `runId` Change

For any valid camera pose reached in `ACT1`, transitioning `ACT1 -> ACT2 -> ACT1` (`openCase02Board()` then `closeCase02Board()`) preserves `(x, y, z, yawDeg, pitchDeg)` identically, whereas any action that increments `runId` (`confirmCase02Restart()`, `restartCase02PlayAgain()`, or `exitCase02ToBoard()` -> `selectCase02()` -> `acceptCase02()`) resets the rig to `CASE02_ENTRY_START -> CASE02_SPAWN_POINT` and clears `channel.target` and `channel.overlay` to `null`.

**Validates: Requirements `R4.1`, `R4.3`**

### Property 7: Enlarged vs Compact HUD & Input-Gate Invariant

For all combinations of `(case02Phase, overlay, pauseOpen, restartConfirmation, transitionPlaying)`: (a) `Case02Hud`'s `hud-top-left` renders `data-compact="false"` iff `case02Phase === 'ACT1' && overlay === null`, and `data-compact="true"` whenever `overlay !== null || case02Phase === 'ACT2'`; and (b) `useCase02RoomKeys` ignores `KeyE`, `KeyQ`, and `Tab` room shortcuts whenever `inputGate !== 'room'` (except `Tab` closing `'NOTEBOOK'` and `KeyQ`/`KeyH`/`Escape` on `'board'`).

**Validates: Requirements `R5.3`, `R7.5`, `R9.2`**

### Property 8: Multi-App Desktop (`OBJ_04`) & Portrait Phone (`OBJ_05`) Context-App Isolation

For all sequences of opening, switching, and clicking inside the read-only context apps of `MargaretComputer` (*Maple Grove Lesson Notes*, *Email Draft to Emily*) and `MargaretPhone` (**Contacts**, **Messages**, **Photos**, **Notes**), the `Case02State` reference remains `Object.is`-identical (zero actions dispatched) and zero rendered elements inside those context views carry `data-evidence`, while every forensic app inside `MargaretComputer` renders `data-testid="case02-simulated-badge"`.

**Validates: Requirements `R6.2`, `R6.3`, `R7.1`**

### Property 9: Source-Tree Static Boundary Invariants

Scanning the workspace source tree verifies: (a) zero Case #01 protected files (`R1.3`) differ from base `701ab88`; (b) zero `.run` or `['run']` accesses exist in `src/ui/**` or `src/world/**` (`selectors-only.test.ts`); (c) native `requestPointerLock`/`exitPointerLock` appear only in `src/app/pointerLockPort.ts` and `pointerLock.request(` appears only in the allowlist (`pointerLock.clickSites.test.ts`); and (d) every mesh in `src/world/case02/**` carries `raycast={noRaycast}` (`R3.2`).

**Validates: Requirements `R1.3`–`R1.7`, `R3.2`**

### Property 10: Virtual Pointer Lock Harness Fidelity

For all sequences of `requestPointerLock()`, `exitPointerLock()`, and `Escape` keydowns executed against `installVirtualPointerLock`, `document.pointerLockElement` transitions deterministically between the connected target element and `null`, emits matching `pointerlockchange` events, rejects disconnected targets with `pointerlockerror`, and invokes native browser `requestPointerLock` **zero times**.

**Validates: Requirements `R10.2`, `R10.3`, `R10.4`, `R10.5`**

---

## Error Handling

- **WebGL / Headless Software Renderer Resilience:** All materials in `MargaretStudyRoom`, `Case02PresentScene`, and `Case02FlashbackScene` use standard `meshStandardMaterial`, `meshLambertMaterial`, and `meshBasicMaterial` with `<= 4` `PointLight`s and `0` shadows-casting lights (grounding comes from deterministic `Contact_Shadow` decal planes), preventing shader-compile timeouts on SwiftShader / headless Chromium.
- **Audio Gate & Unmount Cleanup:** `Case02Briefing` plays `callRingWithRain` through `UiSound` only after user gesture unlock and calls `stop()` in its `useEffect` cleanup; `Case02RoomSession` stops `worldSound.stopAll()` and `uiSound.stopAll()` synchronously on `ACT2 -> ACT3` and on unmount.
- **Rule Card PNG Export Failure Recovery:** Identical to `DebriefScreen`, `Case02Debrief` guards double-clicks via `busyRef`, discards stale exports if `getCase02RunId` changed mid-export (`status: 'discarded'`), and surfaces `role="alert"` (`data-testid="case02-rule-card-error"`) if Canvas 2D or `toBlob` fails without crashing or losing `ACT4` state.
- **Pointer Lock Refusal / Escape:** If Pointer Lock is not yet held or released via `Escape`, `ClickToContinue` renders cleanly over `MargaretStudyRoom` with zero error modal (`R9.2`).

---

## Testing & Headless Visual Audit Strategy

1. **Node Unit & Property Suite (`npx vitest --run src/world/case02`):**
   - `case02Layout.test.ts`: Asserts `6.4 m × 7.2 m × 2.85 m` dimensions, spawn frustum NDC bounds, non-overlap of all 6 anchors with all 19 occluders, `60 Hz` & `30 Hz` straight walk to `OBJ_01`, and walked-pose targeting for all `OBJ_01`–`OBJ_06`.
   - `case02Textures.test.ts`: Asserts deterministic Mulberry32 output, singleton caching, valid RGBA byte dimensions, and zero `CanvasTexture` / DOM access.
   - `props/p1..p6`: Fast-check suites (`numRuns >= 100`) for collision bounds, diagonal speed, layout/targeting invariants, texture integrity, lighting/attention easing, and pose preservation.
2. **jsdom Component & Boundary Suite (`npx vitest --run src/ui/case02 src/app`):**
   - Component tests for `CaseSelect` (`case_01` + `case_02` `UNLOCKED`, `case_03` `LOCKED` -> `COMING_SOON`), `Case02Briefing`, `Case02Hud` (`data-compact`), `MargaretComputer` (all 6 apps, HTML Source Inspector, Event Viewer + Guide, `19:22:08` Audit Log, Shared-Source Diff + Business Registry, simulated badges, read-only context isolation), `MargaretPhone` (all 5 apps, `19:14` `26m 18s` Recents -> `E3`), `NotebookCloseup` (`OBJ_01`), `InvoicesOverlay` (`OBJ_02`, `$48,500`), `MantelKeepsakeOverlay` (`OBJ_03`), `Case02Journal`, `Case02Board` (SVG yarn, 3 verdicts, `19:14 -> 19:22`, `H3` callout), `Case02Act3`, and `Case02Debrief` (`exportRuleCard` + FTC link).
   - Static repo gates: `src/ui/selectors-only.test.ts`, `src/interaction/pointerLock.clickSites.test.ts`, `src/app/boundaries.test.ts`, and `src/app/case02.integration.test.tsx`.
3. **Headless Zero-OS-Mouse-Lock Playwright Suite (`npm run test:e2e -- tests/e2e/case-02-the-other-end.spec.ts --project=chromium-headless`):**
   - Always installs `installVirtualPointerLock(page)` before `page.goto('/')` and registers `registerVirtualPointerLockCleanup`.
   - Exercises full EN and VI player journeys (`START_MENU` -> `CASE_SELECT` -> `Case02Briefing` -> walked `OBJ_01`–`OBJ_06` room investigation -> `ACT2` `H3` callout + `H1`/`H2`/`H3` solve + `Reconstruct` -> `ACT3` `19:12`–`19:14` POV + `Reduce effects` -> `ACT4` *The Notebook* + PNG Rule Card download + FTC link check + `Back to the case board`).
   - Verifies `data-evidence` `font-size >= 16px`, contrast `>= 4.5:1`, zero horizontal overflow at `1280×720` and `1920×1080`, and zero external network requests.
