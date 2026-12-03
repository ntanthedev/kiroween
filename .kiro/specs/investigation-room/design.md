# Design Document

## Overview

`investigation-room` builds everything the Player touches from START_MENU through the ACT3_Handoff: `src/world` (the 3D Room, Camera, movement, collision, targeting, light scares), `src/ui` (menu, case select, briefing, HUD, Notebook, Object_Screens, phone, laptop, Deduction_Board, Pause_Menu, Effect_Layer), their wiring in `src/app` and `src/main.tsx`, and the Playwright journeys in `tests/e2e`. It renders what the Engine (`src/engine`) already decides and copies none of its rules.

The design rests on six decisions, each made concrete below with file paths:

1. **One Interaction_Channel, created once by the Composition_Root, carries every display-only signal `world` and `ui` share** (R2.2): the Target, which Overlay is open, the Pointer_Lock status, and the Presentation_Contract (Requirement 29). Living in a new plain-TypeScript module, `src/interaction` (not `src/world` or `src/ui`, so neither imports the other through it), it is the only thing both import besides the Engine, matching `tech.md`'s rule that `world` and `ui` do not import each other. `src/presentation`, proposed by `rewind-and-debrief/design.md`, is a sibling module this spec adopts rather than duplicates (see "Answers to rewind-and-debrief open items").
2. **Pointer Lock is a small hand-written state machine**, not `PointerLockControls` from three-stdlib/Drei, because the controls component binds `requestPointerLock`/`exitPointerLock` to its own click handler and `pointerlockchange`/`pointerlockerror` listeners inside a `useEffect`, while this spec's R9.3/R9.5/R9.10 need those two calls to run at exact, enumerated Player-click moments that also live outside the Canvas (Click_To_Continue, Overlay close buttons, Pause_Menu buttons). Reusing Drei here would mean fighting its binding rather than replacing hand-written code, which is the one case `tech.md` says to avoid Drei for. The state machine is ~80 lines in `src/interaction/pointerLock.ts`.
3. **Movement and camera turn live in one `useFrame` callback** reading the pointer-lock state and held keys, applying React Three Fiber's own frame-delta pattern (`position += delta`, confirmed current for installed `@react-three/fiber`@9.8.2 via Context7, see "Library versions") so speed is frame-rate independent per R8.2.
4. **The Room is boxes and planes with named numeric anchors** in `src/world/room/layout.ts`, one shared source for the Collision_Set, the Interaction_Points, the Camera's Spawn_Point and the Desk zones named in D-1.
5. **The Engine stays the sole source of run truth.** World and UI read exactly the Selectors and dispatch exactly the Actions named in "Engine surface used" below, by their names in `src/engine/index.ts`. No formula, phase rule or text appears twice.
6. **M1 ships the shortest path that is still real play**: every system this design lists for M1 is the production code path, not a stub swapped out later.

### Current repository state

`src/world`, `src/ui`, `src/interaction`, React Three Fiber, Three, Playwright and a `build` script do not exist yet (confirmed by `list_directory` on `src/` and `package.json`). `package.json` has React `~19.3.1`, React DOM `~19.3.1`, Vite `^8.4.1`, Vitest `^5.1.2`, fast-check `^4.11.0`, Zod `^4.6.7`; no `@react-three/*`, `three`, `@playwright/test`, `@vitejs/plugin-react` or `jsdom`/`@testing-library/react`. `eslint.config.js` has no rule yet for `src/world`/`src/ui`/`src/interaction` import boundaries, only for `src/engine`. `.github/workflows/ci.yml` runs `npm ci`, `npm run typecheck`, `npm run test`, `npm run lint` on Node 22; it has no build step and no browser install step. `vitest.config.ts` runs in the `node` environment over `src/**/*.test.ts` only. `index.html` has one `<div id="root">` and `<script type="module" src="/src/main.tsx">`; `lang="vi"` is hard-coded (R25.5 needs it to change). `src/main.tsx` calls `composeApp()` once at module scope and renders `<App result={result} />`. `src/app/App.tsx` is the placeholder error/ok screen from `case-engine`; this spec replaces its `OkScreen` body. `.kiro/specs/rewind-and-debrief/design.md` already exists and is read in full below.

## Library versions (checked against installed `package.json` before use, per `tech.md`)

Checked via `npm view` and Context7 on the date of this design.

| Package | Chosen version | Compatibility evidence |
|---|---|---|
| `three` | `^0.187.0` (latest at check time) | Satisfies R3F 9's `three >= 0.156` peer range and Drei's `three >= 0.159` peer range. |
| `@react-three/fiber` | `^9.8.2` | `npm view @react-three/fiber peerDependencies` reports `"react": ">=19 <19.4"`, `"react-dom": ">=19 <19.4"`, `"three": ">=0.156"`. Installed React is `~19.3.1`, inside that range — **this design flags no action**, but a later `npm install` that bumps React to `19.4+` would break the peer range; re-run this check at install time as `tech.md` requires. Context7 (`/pmndrs/react-three-fiber`, "Install react-three-fiber with npm") confirms "`@react-three/fiber@9` pairs with `react@19`." |
| `@react-three/drei` | not added in M1; `^10.7.9` recorded for if/when M2 needs one helper | `npm view` peers: `"react": "^19"`, `"three": ">=0.159"`, `"react-dom": "^19"`, `"@react-three/fiber": "^9.0.0"`. Compatible if added. Drei's own docs (`/pmndrs/drei`, "Controls") describe `PointerLockControls`'s `selector` prop as binding click-to-lock "to other elements than `document`"; decision 2 above explains why this spec still hand-writes the controller instead. |
| `@vitejs/plugin-react` | `^6.3.1` (peer `vite: ^8.0.0`) | Matches installed Vite `^8.4.1`. Added because Fast Refresh and the automatic JSX runtime for `.tsx` work without it only by accident of Vite 8's default Oxc transform (recorded in the `fastcheck-and-vite-tooling-facts` memory); an explicit plugin and `vite.config.ts` make the JSX pipeline a decision instead of a default. |
| `@playwright/test` | `^1.65.2` | No React/Vite peer constraint; drives a built static page. |
| `jsdom` | `^31.0.1` | Vitest's `environment: 'jsdom'`, used only for `src/world`/`src/ui`/`src/interaction` component tests (see vitest config change below); `src/engine` tests keep `environment: 'node'`. |
| `@testing-library/react` | `^16.3.3` | Peer-compatible with React 19. |

No AI/model package is added or referenced; none of this design's dependencies name a language model, an agent runtime, or a usage quota or budget.

### Needed root/config changes (flagged, not applied by this design document)

Per `AGENTS.md`, editing `package.json` and root config files is a shared-file change owned jointly; listing them here is the design's job, landing them is a task.

- `package.json`: add the dependencies above; add scripts `"build": "tsc --noEmit && vite build"`, `"preview": "vite preview --port 4173 --strict-port"`, `"test:e2e": "playwright test"`.
- New `vite.config.ts` registering `@vitejs/plugin-react`.
- New `playwright.config.ts` (see "Playwright strategy").
- `vitest.config.ts`: split into two projects, or two `include` globs with different `environment`, so `src/engine/**` keeps `node` and `src/world|ui|interaction|app/**` get `jsdom`. Vitest's `test.environmentMatchGlobs` (already in Vitest 5) does this without a second config file.
- `eslint.config.js`: add the `src/world`/`src/ui` import-boundary rule (R2.3, R2.4; see "Module boundaries").
- `.github/workflows/ci.yml`: add a `build` step after lint, and once `tests/e2e` exists, a second job that installs Playwright's Chromium (`npx playwright install --with-deps chromium`) and runs `npm run test:e2e` against `npm run preview`.
- `index.html`: `lang` becomes a runtime-set attribute (R25.5); the static value stays `vi` as the pre-hydration default.
- `.kiro/steering/structure.md` and `tech.md`: see "Answers to rewind-and-debrief open items" #2, which this spec also needs (it adds `src/interaction`, not only `src/presentation`).

## Answers to `rewind-and-debrief` open items

`rewind-and-debrief/design.md`'s "Open items for the spec owners" lists six points; four name `investigation-room` by name or by dependency. Each is answered here as this spec's position; `rewind-and-debrief`'s owner still has to agree before either spec's `app`/compose task lands (that spec's own text says so), and nothing here edits that spec's files.

**Item 1 — Shapes this design proposed without agreement (`channel.pause.open()`, a `RoomLook`-accepting `Room`, a Desk anchor export).**
Decision: accept the shape of `channel.pause.open()` as the opening call for the Shared_Pause_Component, but place it on the Interaction_Channel this spec owns (`src/interaction/channel.ts`), not on a channel `rewind-and-debrief` builds — see Item 3. Accept a Desk anchor export; this design places it at `src/world/room/layout.ts` as `DESK_ANCHOR` (see "Room blockout"), a plain `{ x, y, z }` plus the zone split, so `rewind-and-debrief`'s Seat_View framings can import it with no React or Three dependency of their own. Decline the `RoomLook`-accepting `Room` component signature as drawn in that design (a single component taking a `RoomLook` prop); instead this spec's `src/world/room/Room.tsx` takes the narrower `RoomPresentState` it alone needs (R7.2: lighting, chair, passbook, laptop text, phone, rain, all Present-state only) and `rewind-and-debrief`'s own `FlashbackDirector`/`FlashbackProps` (its design, "src/world/flashback") mounts beside it as a sibling inside the same Canvas, switching visibility by Phase. This way a Present-state rendering decision in this spec's M2 does not require `rewind-and-debrief`'s component to change its prop type. **Flag:** `rewind-and-debrief`'s design should adjust its "Room geometry is shared (R4.1)" sentence to describe two sibling groups sharing the Canvas and the Desk anchor, not one component taking a variant prop.

**Item 2 — `tech.md`'s dependency diagram and `structure.md`'s target tree have no `src/presentation` node.**
This spec independently needs the same kind of edit for `src/interaction` (decision 1 above): a module both `world` and `ui` import that is not `src/engine`, `src/cases` or `src/locales`. Decision: both additions belong in one steering edit, done once, naming both modules and the edges `world → interaction`, `ui → interaction`, `world → presentation`, `ui → presentation`, `interaction → engine`, `presentation → engine` (and clarifying that `interaction` and `presentation` do not import each other — `interaction` holds the Target/Overlay/Pointer_Lock fields of this spec plus the Presentation_Contract storage the two specs agree to share per Item 3; `presentation`, owned by `rewind-and-debrief`, holds its own timers/sequencer and reads the contract through `interaction`'s export). **Flag:** a steering task, not a design-document edit, should land before or alongside whichever spec's `app`/compose task runs first; this design does not pre-empt it.

**Item 3 — Where the Presentation_Contract type lives.**
Decision: it lives in `src/interaction/presentationContract.ts`, inside the module this spec already owns and creates once in its Composition_Root task (R29.1 says the Composition_Root creates it once for both specs; this spec's `compose.ts` edit is the Composition_Root). `rewind-and-debrief`'s design currently proposes `src/presentation/contract.ts` as the single source; this spec's position is that the contract's three fields (`pauseOpen`, `pressure`, `presentationStep`) are written by this spec in ACT1/ACT2 (`pauseOpen` always, `pressure` in ACT1/ACT2) and read by both, so the storage belongs next to the Interaction_Channel this spec already owns and passes to both specs' World and UI, exactly as R29.1 names the Composition_Root as sole creator. `rewind-and-debrief`'s `src/presentation` module then **imports** the type and the store instance from `src/interaction/presentationContract.ts` instead of defining a second one; its sequencer, controller and ports stay in `src/presentation` untouched by this decision. **Flag:** this is the one open item where the two designs propose different owning modules; `rewind-and-debrief`'s owner must confirm or counter-propose before either `compose.ts` task lands, per that spec's own flag.

**Item 4 — `presentationStep`'s "or none" wording versus the `done` status `rewind-and-debrief` wants to add.**
This field is written only by `rewind-and-debrief` (R29.2's table, "Writer" column); this spec never writes or reads its content, only hosts its storage (Item 3) and resets it to `none`/`null` on a Run change (R29.4, implemented in `src/interaction/presentationContract.ts`'s `resetForNewRun()`). Decision: this spec takes no position on whether `'done'` is a valid value for the field — that is `rewind-and-debrief`'s question about its own writer's contract, not this spec's requirements. This spec's `resetForNewRun()` is written against the requirements' literal wording (`null`/`none`) and accepts whatever value `rewind-and-debrief` writes afterward without inspecting it. **Flag:** unchanged from that spec's own flag; no `investigation-room` action needed.

Item 5 (heartbeat audio ownership) and Item 6 (Rule Card library) name `rewind-and-debrief`'s own ACT3 audio and ACT4 Rule Card, not this spec's ACT1/ACT2 systems; this design's `pressure` writer (R23.11, Requirement 29) already renders the red border and the heartbeat sound from one `Pressure_State` value in `src/interaction/presentationContract.ts` for ACT1/ACT2 (see "Light scares and Pressure_State"), which is the same single-source pattern that spec's Item 5 proposes for ACT3; adopting the same `PressureAudio` helper there, once it exists, is consistent with this spec's own design but is that spec's task to add, not this one's.

## Architecture

### Module boundaries and the Interaction_Channel

```mermaid
flowchart LR
  subgraph engine[src/engine - plain TS]
    E[Engine_Store, Selectors, Actions, Engine_Events]
  end
  subgraph interaction[src/interaction - plain TS, no React/Three/DOM in storage types]
    IC[channel: target, overlay, pointerLock state machine,<br/>presentationContract]
  end
  subgraph presentation[src/presentation - owned by rewind-and-debrief]
    P[sequencer, controller - reads presentationContract from src/interaction]
  end
  W[src/world]
  U[src/ui]
  A[src/app]
  L[src/locales]
  C[src/cases]
  IC --> E
  P --> E
  P --> IC
  W --> E
  W --> IC
  U --> E
  U --> IC
  U --> L
  C --> E
  C --> L
  A --> E
  A --> IC
  A --> W
  A --> U
  A --> L
  A --> C
```

`src/interaction` imports only `src/engine` (types, `getRunIdentity`, `EventId`). It has no React import; the pointer-lock state machine is a plain reducer over DOM event names passed in as strings by its caller, so it is unit-testable in Node and driven from a `useEffect` in `src/world`. `src/world` and `src/ui` import `src/engine` and `src/interaction`; they still do not import each other (R2.3). `src/app` is the only module that touches `document`, `window`, Pointer Lock APIs and audio construction directly; it builds the DOM event listeners and the layer mount points, and passes refs/callbacks down.

### DOM layers and React mount points

`index.html`'s single `#root` is the React root (`src/main.tsx`, unchanged). Inside it, `src/app/App.tsx`'s `OkScreen` renders five sibling layers in fixed DOM order, each a plain `<div>` with its own `z-index` band, matching D-11 and R2.6:

| Layer | z-index band | Contents | Module |
|---|---|---|---|
| Canvas | 0 | `<Canvas>` (R3F), `Room`, lighting, Camera | `src/world/Scene.tsx` |
| Effect_Layer | 10 | film grain, vignette, red border, glitch overlays, each positioned `absolute`, `pointer-events: none` | `src/ui/effects/EffectLayer.tsx` |
| HUD | 20 | top-left/top-right/bottom bars, crosshair, Label_Bar, Clue_Notice, hint panel, Click_To_Continue | `src/ui/hud/Hud.tsx` |
| Overlay | 30 | Object_Screens, Notebook, Deduction_Board (each `pointer-events: auto`; the layer `div` itself has `pointer-events: none` when no Overlay is open, so HUD under it stays clickable per R11.9) | `src/ui/overlays/OverlayLayer.tsx` |
| Top_Layer | 40 | Pause_Menu, Restart_Confirmation | `src/ui/pause/TopLayer.tsx` |

The Canvas is one `<Canvas>` element; `rewind-and-debrief`'s `FlashbackDirector`/`FlashbackProps` mount as siblings inside the same `<Canvas>` tree (Item 1 above), so there is exactly one WebGL context for the whole Run, never two. `App.tsx`'s `OkScreen` is the only place that decides, from `getPhase`, whether to show this spec's Room/HUD/Overlay/Top_Layer tree or hand the children slot to `rewind-and-debrief`'s ACT3/ACT4 components (R1.7); it does this with a simple phase switch, not a shared base component, so each spec's render function stays in its own files.

### Pointer Lock state machine

`src/interaction/pointerLock.ts` is a reducer with no DOM access:

```ts
export type PointerLockState = 'unlocked' | 'pending' | 'locked';
export type PointerLockEvent =
  | { type: 'REQUEST' }                 // a qualifying click asked for lock
  | { type: 'LOCK_CHANGE'; lockedToTarget: boolean } // pointerlockchange fired
  | { type: 'LOCK_ERROR' }              // pointerlockerror fired
  | { type: 'RELEASE' };                // this spec asks the browser to release it (Overlay open, phase change)

export function pointerLockReducer(state: PointerLockState, event: PointerLockEvent): PointerLockState;
```

Rules (from R9.2–R9.11, R1.2):

- `REQUEST` from `'unlocked'` moves to `'pending'` and the caller (an `useEffect` in `src/world/PointerLockGate.tsx`) calls `elementRef.current.requestPointerLock()` in the same browser task as the originating click, so the user-activation requirement holds.
- `LOCK_CHANGE { lockedToTarget: true }` moves to `'locked'` from any state. `LOCK_CHANGE { lockedToTarget: false }` moves to `'unlocked'` from any state — this is how Esc, a window/tab switch, or any browser-initiated release is observed (R9.7, R9.11; Controls_Active in the requirements glossary is exactly `state === 'locked'`).
- `LOCK_ERROR` moves `'pending'` to `'unlocked'` (R9.6: browser did not grant lock; show Click_To_Continue again, no error text).
- `RELEASE` calls `document.exitPointerLock()` if currently locked and moves to `'unlocked'`; issued when an Overlay opens (R9.4) or when `getPhase` leaves ACT1 (R1.2).
- A `REQUEST` while already `'locked'` or `'pending'` is a no-op (idempotent), so a double click before the first `pointerlockchange` cannot double-request.

`src/world/PointerLockGate.tsx` is the one component that owns the single global `pointerlockchange`/`pointerlockerror` listener pair (attached once, in `src/app`, to `document`) and feeds them into this reducer via the Interaction_Channel; `src/ui`'s Click_To_Continue button and every Overlay's X button, plus the Pause_Menu's Resume/X, call `channel.pointerLock.request()` or `.release()` — thin wrappers around dispatching `REQUEST`/`RELEASE` — never touching `document` directly. This keeps the DOM API call sites few and auditable against R9.3's exact list.

**Exact click-to-request mapping (R9.3, R9.5, D-8):**

| Click | Requests lock? |
|---|---|
| Click_To_Continue button, in Room_Mode without lock | Yes |
| The Lock_Target itself (the Canvas), in Room_Mode without lock | Yes |
| X on the last open Overlay, when it is the only Overlay open (closes to Room_Mode) | Yes, from that same click |
| Resume on the Pause_Menu, when no other Overlay stays open after it closes and Phase is ACT1 (closes to Room_Mode) | Yes, from that same click |
| X on the Pause_Menu while another Overlay stays open underneath | No |
| Resume while another Overlay stays open underneath, or while Phase is ACT3 | No |
| Esc closing the last Overlay, or Tab closing the Notebook | No (R9.10 — Click_To_Continue is shown instead) |
| A click on Overlay content, on the HUD, or on a Phase_Screen | No |

Each row is one call site in `src/ui`; a boundary test (`src/interaction/pointerLock.clickSites.test.ts`) grep-checks that `requestPointerLock` is called from no file outside `src/interaction/pointerLock.ts` and `src/app`, and that the call sites in `src/ui`/`src/world` that call `channel.pointerLock.request()` match exactly this table (enumerated by name, not by counting), so a future click handler cannot silently start requesting lock.

### HUD, targeting and the Interaction_Channel shape

```ts
// src/interaction/channel.ts
export type InteractionChannel = {
  readonly target: { subscribe(l: () => void): () => void; get(): ObjId | null; set(t: ObjId | null): void };
  readonly overlay: { subscribe(l: () => void): () => void; get(): OverlayKind | null; set(o: OverlayKind | null): void };
  readonly pointerLock: {
    subscribe(l: () => void): () => void;
    get(): PointerLockState;
    request(): void;
    release(): void;
    onLockChange(lockedToTarget: boolean): void; // called by the one document listener in src/app
    onLockError(): void;
  };
  readonly presentationContract: PresentationContract; // src/interaction/presentationContract.ts, Item 3
  resetForNewRun(): void; // clears target, overlay to null, releases lock, resets presentationContract
};

export type OverlayKind =
  | 'OBJ_01' | 'WASTEBASKET' | 'CABINET' | 'LAPTOP' | 'PHONE' | 'NOTEBOOK'
  | 'DEDUCTION_BOARD' | 'PAUSE' | 'RESTART_CONFIRM';

export function createInteractionChannel(store: EngineStore): InteractionChannel;
```

Each sub-object is a tiny external store (`subscribe`/`get`), read with `useSyncExternalStore` exactly like the Engine_Store (R3.8). `createInteractionChannel` subscribes to the Engine_Store once and calls `resetForNewRun()` whenever `getRunIdentity` changes (R3.5, R3.10): it clears `target`, closes `overlay`, releases Pointer_Lock, and calls `presentationContract.resetForNewRun()`. This is the single place that reacts to a Run change for every piece of display-only state this spec owns, so no component needs its own run-change `useEffect`.

**Targeting.** `src/world/Targeting.tsx` runs the raycast in a `useFrame` callback, writes `channel.target.set(...)` only on change (so unrelated frames trigger no re-render), and clears it whenever Pointer_Lock state leaves `'locked'` (R10.1). It casts one ray from the screen center through the Camera, checks every Interaction_Point's volume (a sphere of radius 0.4 m at its anchor from `layout.ts`) for both distance ≤ Interaction_Range (2.0 m) and no Room/Desk geometry between the Camera and that point (a second raycast against the Collision_Set meshes, keeping only the first hit); the nearest qualifying point wins (R10.1). `src/ui/hud/LabelBar.tsx` reads `channel.target` and, while non-null, shows `[<objectNameKey> • E: <actionKey>]` from a fixed local table (UI_Text_Keys, not Engine Selectors — object names and E-actions are never run facts).

**E key dispatch table** (R10.4, matches the requirements' own table):

| Target | Action dispatched | Overlay opened |
|---|---|---|
| OBJ_01 | `openObj01Closeup()` | `'OBJ_01'` |
| OBJ_02 | none | `'WASTEBASKET'` |
| OBJ_03 | `examineObj03()` | `'CABINET'` |
| OBJ_04 | none | `'LAPTOP'` |
| OBJ_05 | `openPhone()` | `'PHONE'` |
| OBJ_06 | `openDeductionBoard()` | *(no local Overlay; `getPhase` becomes ACT2, which routes to the board screen directly — see "Deduction_Board")* |

`src/world/useInteract.ts` is the one hook wiring E (`KeyboardEvent.code === 'KeyE'`) to this table, guarded by `pointerLock.get() === 'locked' && target !== null` (R10.4, R10.5).

## Components and Interfaces

### Engine surface used (exact names from `src/engine/index.ts`)

| Kind | Name | Used for |
|---|---|---|
| Selector | `getPhase` | routing every screen, gating controls, HUD visibility |
| Selector | `getCaseCatalog` | CASE_SELECT list |
| Selector | `getCaseStatus` | not read directly by UI (catalog entries already carry status); kept available for a future per-entry re-check, unused in M1/M2 |
| Selector | `getComingSoonNotice` | Coming_Soon_Notice |
| Selector | `getRestartConfirmation` | Restart_Confirmation dialog |
| Selector | `isPhoneLocked` | phone lock screen |
| Selector | `getFindPasscodeMessage` | phone lock screen hint line |
| Selector | `getWrongPasscodeMessage` | phone lock screen shake/message |
| Selector | `getThread1View` | thread 1 X-Ray button |
| Selector | `getThread2View` | thread 2 flood, warning, Close/Verify, marking |
| Selector | `getSolvedConclusions`, `getSolvedCount` | Deduction_Board feedback |
| Selector | `getSolvedConclusionCards` | Deduction_Board solved cards |
| Selector | `getConclusionChain` | Deduction_Board chain view |
| Selector | `getReconstruct` | Reconstruct_Action |
| Selector | `getWrongCombinationCount` | Deduction_Board neutral-message branch |
| Selector | `getHudHeader` | HUD top-left |
| Selector | `getStage` | HUD objective/question |
| Selector | `getClockLabel` | HUD clock |
| Selector | `getCurrentHint` | hint panel, Deduction_Board highlight |
| Selector | `getHintRequestCount` | not read by UI; the Engine's own bookkeeping, unused here |
| Selector | `getNotebook` | Notebook list |
| Selector | `getCollectedClues` | reopen-screen "already found" checks (D-13) |
| Selector | `getClueCount` | not read separately; `getHudHeader().cluesFound` already covers it |
| Selector | `getPreferences` | Language, Reduce_Effects controls and rendering |
| Selector | `getRunIdentity` | `createInteractionChannel`'s reset trigger, event-id guards |
| Dependency (CE-M8) | `getEvidenceMarks` (proposed name) | tab 2 anomalies, Officer_Findings, Leaflet_Read on reopen (R3.11, R15.5, R17.8, R17.9, R19.11) — **not yet in `src/engine/index.ts`**; M2 tasks that need it are blocked on that Selector landing, see "CE-M8 dependency" |
| Action | `startGame()` | Start button |
| Action | `selectCase(caseId)` | CASE_SELECT entry |
| Action | `acceptCase()` | briefing "Accept" |
| Action | `dismissComingSoonNotice()` | Coming_Soon_Notice close |
| Action | `openDeductionBoard()` | Q, OBJ_06 |
| Action | `closeDeductionBoard()` | X/Esc on the board |
| Action | `openObj01Closeup()` | E on OBJ_01 |
| Action | `closeObj01Closeup()` | X/Esc on the OBJ_01 close-up |
| Action | `pickUpLoanNote()` | wastebasket pickup |
| Action | `readLeaflet()` | wastebasket unfold |
| Action | `examineObj03()` | E on OBJ_03 |
| Action | `checkDomain()` | laptop tab 1 button |
| Action | `markTab2Anomaly(anomaly)` | laptop tab 2 magnifier click |
| Action | `xrayThread1()` | phone thread 1 tool |
| Action | `openPhone()` | E on OBJ_05 |
| Action | `submitPin(pin)` | phone PIN entry |
| Action | `openThread(thread)` | phone thread tab |
| Action | `pressTransfer()` | TRAP_01 button |
| Action | `closeWarning()` | Mistaken_Transfer warning close |
| Action | `closeVerify()` | `[Close / Verify]` |
| Action | `markOfficerFinding(finding)` | phone thread 2 magnifier click |
| Action | `submitCombination(clues)` | Deduction_Board Combine |
| Action | `pressReconstruct()` | Reconstruct_Action |
| Action | `requestHint()` | H, Assistant button |
| Action | `requestRestart()` | Pause_Menu "Play this case again" |
| Action | `confirmRestart()` / `cancelRestart()` | Restart_Confirmation |
| Action | `setLanguage(language)` | menu and Pause_Menu Language control |
| Action | `setReduceEffects(on)` | menu and Pause_Menu Reduce effects switch |
| Event | `CLUE_COLLECTED` (`EngineEvent` kind) | Clue_Notice |
| Event | `SCARE_01`..`SCARE_04` (`EngineEvent` kind `'SCARE'`, `scare` field) | light scares |
| Phase edges | every edge of `ALLOWED_TRANSITIONS` except `ACT2 → ACT3` and `ACT3 → ACT4` (owned by `rewind-and-debrief`) | routing, Spawn_Point placement, pose-keep logic |

No other Selector or Action is used by this spec. `restartPlayAgain`, `restartToBoard`, `confirmTestDeposit`, `advanceBeat`, `reportBeat4Presented`, `choose`, `proceedFromConsequence` belong to `rewind-and-debrief`'s ACT3/ACT4 screens and are never dispatched from `src/world` or this spec's `src/ui`.

No game rule is copied: the Case_Status rule (`caseStatusOf`), the Stage order, the Wrong_Combination/solved-conclusion logic, the TRAP_01 state machine, PIN checking, and every Text_Key selection stay inside `src/engine`. UI reads `getPhoneActions`-style views (here, `getThread2View`, `getReconstruct`, etc.) and renders exactly their fields.

### `src/world`

| File | Responsibility | Milestone |
|---|---|---|
| `Scene.tsx` | `<Canvas>`, camera, lighting rig, mounts `Room`, `PlayerRig`, `Targeting` | M1 |
| `PlayerRig.tsx` | Camera position/rotation state (a `ref`, not React state, updated in `useFrame`), movement integration, collision resolution | M1 |
| `PointerLockGate.tsx` | Owns no DOM listener itself; reads `channel.pointerLock`, exposes `elementRef` for the Canvas DOM node as the Lock_Target | M1 |
| `useInteract.ts` | E key -> Action dispatch + Overlay open, per the table above | M1 |
| `Targeting.tsx` | Raycast each frame, writes `channel.target` | M1 |
| `room/layout.ts` | All anchors and box definitions (see "Room blockout"); pure data, no React/Three import, so `rewind-and-debrief`'s Seat_View math can import it | M1 |
| `room/Room.tsx` | Box/plane meshes for walls, floor, door, Desk, chair, cabinet, shelf, window; `RoomPresentState` prop controls lighting mode, chair pose, laptop screen text mode, phone light, rain intensity | M1 (geometry, Spawn_Point view), M2 (full Present-state dressing: torn passbook mesh, red laptop text overlay, rain particles) |
| `room/InteractionMarkers.tsx` | Visible highlight on the current Target (outline or rim-light) | M1 |
| `collision.ts` | Pure `resolveMove(position, velocity, collisionSet): Vector2` — axis-separated AABB slide | M1 |
| `scares/SceneScares.tsx` | Subscribes to `store.subscribeEvents`, plays SCARE_01/02/04's 3D parts (light flicker, lightning, darkening) once per `EventId`, drops events whose `id.runId !== getRunIdentity()` (R3.9) | M2 |
| `assets/CREDITS.md` | External asset source/license records (R7.5); empty while every asset is a primitive shape | M1 (file exists, states "no external assets yet") |

**Movement** (`PlayerRig.tsx` + `collision.ts`, R8.1–R8.6):

- Walking speed: **2.0 m/s** (within the required 1.5–2.5 m/s band; a `WALK_SPEED` constant in `layout.ts` so a design tweak is one line).
- Each frame, `useFrame((_, delta) => ...)` reads which of W/A/S/D (`KeyboardEvent.code`, so layout-independent per D-7) are held, builds a unit-length-or-zero horizontal direction vector in camera space (diagonals normalized, so diagonal speed equals straight speed, R8.2), scales by `WALK_SPEED * delta`, and calls `resolveMove`.
- `resolveMove` tries the full displacement; if the resulting AABB (a 0.3 m-radius circle approximated as a square for axis-separated resolution, matching R8.4's "body circle") overlaps the Room bounds or the Desk box, it re-tries the X-only and Z-only components separately and keeps whichever sub-moves do not overlap, which is the standard axis-separated slide (D-9: a corner may still stop the Player, since both sub-moves can fail there — accepted by that decision).
- Mouse look: `useFrame` also reads accumulated `mousemove` deltas (captured by a `pointermove` listener attached only while `pointerLock.get() === 'locked'`) and rotates the Camera's yaw freely and clamps pitch to ±85° (R8.3).
- Movement and look apply only while `pointerLock.get() === 'locked'` (R8.7, R8.1, R8.3); outside that state the frame callback still runs (for Scripted_Camera_Moves) but skips both key-reading and mouse-reading branches.
- `Controls_Active` ending for any reason (blur, Esc, Overlay open) is observed as a `'locked' → 'unlocked'` transition; `PlayerRig` clears its "held keys" set on that transition (via a `keyup`-equivalent reset) so a key released while unfocused cannot appear stuck held (R8.6).

**Scripted_Camera_Move** (R8.7, R7.3, R7.6): a tiny tween helper `scriptedMove(from, to, durationMs, clockNowMs)` in `src/world/scriptedMove.ts`, pure and testable, driving the §4 transition and reused nowhere else in M1 (M2 reuses it for nothing new; `rewind-and-debrief` has its own camera rig). The Composition_Root passes the DOM transition's elapsed time via `performance.now()` deltas read inside `src/app`, never inside `src/engine` (`tech.md`).

**Spawn and pose-keep (R7.3, R7.6, D-10):** `PlayerRig` subscribes to `getPhase`. On every `CASE_BRIEFING → ACT1` transition it sets the Camera to the fixed `SPAWN_POINT` from `layout.ts`. On every `ACT2 → ACT1` transition it does nothing — the Camera ref already holds whatever position/rotation it had when `OPEN_DEDUCTION_BOARD` fired, because opening the board does not unmount `PlayerRig` (the Canvas and its component tree stay mounted across ACT1/ACT2; only the Overlay layer changes). A Run change (new `getRunIdentity`) resets the Camera to `SPAWN_POINT` regardless of Phase, via the same `resetForNewRun()` the Interaction_Channel already triggers.

### `src/ui`

| File | Responsibility | Milestone |
|---|---|---|
| `screens/StartMenu.tsx` | Language/Reduce effects/Start (R4.*) | M1 (Start only wired to `startGame()`; full controls M2) — see M1 scope note below |
| `screens/CaseSelect.tsx` | Catalog list, Coming_Soon_Notice | M2 |
| `screens/CaseBriefing.tsx` | §4 intake scene, Accept button | M1 (text and Accept only; call sound M2) |
| `hud/Hud.tsx` | Top-left header+stage, top-right clock+Pause, bottom bar, crosshair | M1 (counter, crosshair, Clue_Notice only); M2 (Stage, clock, bottom bar, Pause button) |
| `hud/LabelBar.tsx` | Target name + E action | M1 |
| `hud/ClueNotice.tsx` | 3 s notice on `CLUE_COLLECTED`, played once per `EventId` | M1 |
| `hud/ClickToContinue.tsx` | Shown while `pointerLock.get() !== 'locked'` in Room_Mode | M1 |
| `hud/HintPanel.tsx` | `getCurrentHint` text | M2 |
| `overlays/Obj01Closeup.tsx` | OBJ_01 panel | M1 |
| `overlays/Wastebasket.tsx`, `Cabinet.tsx`, `Laptop.tsx`, `Phone.tsx` | OBJ_02–OBJ_05 panels | M2 |
| `overlays/Notebook.tsx` | Tab-opened card list | M2 |
| `overlays/DeductionBoard.tsx` | Card select/combine/chain/Reconstruct, opened by Q/OBJ_06 and by `getPhase === 'ACT2'` | M2 (board itself is M3 per the requirements' own milestones, see "Milestones") |
| `pause/PauseMenu.tsx`, `RestartConfirmation.tsx`, `TopLayer.tsx` | Pause/Restart | M2 |
| `effects/EffectLayer.tsx`, `Vignette.tsx`, `Glitch.tsx`, `FilmGrain.tsx`, `RedBorder.tsx` | Screen-wide effects, reduced variants | M2 |
| `magnifier/ImageMagnifier.tsx` | Shared magnifier for laptop tab 2 and phone thread 2 | M2 |
| `uiKeys.ts` | UI_Text_Key constants (object names, E-action labels, button labels) | M1 |

**M1 scope note.** The requirements' own M1 milestone (table at the end of `requirements.md`) is narrower than "every file above fully built"; this design's M1 column lists only the fraction of each file needed for the exact M1 path (menu Start button dispatch, briefing Accept, Room with Desk+OBJ_01, OBJ_01 close-up, HUD counter/crosshair/Clue_Notice, Click_To_Continue). Language/Reduce effects controls, the full HUD, OBJ_02–06 and Pause_Menu are M2 per the requirements' table and are listed above at the milestone the requirements assign them.

**Reading state.** Every component uses two tiny hooks: `useEngineState()` over `store.subscribe`/`store.getState`, and `useChannel<T>(selector)` over the relevant Interaction_Channel sub-store's `subscribe`/`get`, both built on `useSyncExternalStore` (R3.8). Selector results that allocate (e.g. `getNotebook`'s array) are read with `useSyncExternalStoreWithSelector`-style memoization keyed on the state snapshot reference, matching `selectors.ts`'s own documented caller contract.

**Notebook (Tab) and Deduction_Board (Q) key handling.** A single `src/ui/useGlobalKeys.ts` hook, mounted once in `App.tsx`'s ACT1/ACT2 branch, listens on `window` for `keydown` and ignores the event (not just "does nothing" — calls `preventDefault` on Tab specifically, since Tab's default browser behavior is focus movement, R13.1) when: an Overlay is already open and the key is not Tab/Esc-on-that-overlay/H-on-the-board (R11.5); it dispatches `openDeductionBoard()`/`requestHint()` and opens/closes the Notebook Overlay (purely local state in the channel, no Action — the Notebook has no engine-side open/closed flag) according to R13.*.

### `src/interaction`

Already specified above (`channel.ts`, `pointerLock.ts`, `presentationContract.ts`). One more file:

- `targetGeometry.ts`: pure distance/visibility math shared by `Targeting.tsx` and its unit tests (`distanceTo`, `hasLineOfSight` given a list of AABBs), kept here rather than `src/world` so property tests can run in Node without a Canvas (M1).

### `src/app`

- `compose.ts` (edit): after `createEngine`/`createStore`, calls `createInteractionChannel(store)` and returns `{ ok: true, store, channel, world: { store, channel }, ui: { store, channel } }`. `rewind-and-debrief`'s own `presentation.ts` is called from here too, after the channel exists, per that spec's design — this spec's edit adds the channel creation line; `rewind-and-debrief`'s edit adds the controller line; both are small, reviewed together per `AGENTS.md`'s shared-file rule.
- `App.tsx` (edit): replaces `OkScreen`'s body with the five-layer stack above, switching the Canvas/HUD/Overlay/Top_Layer children by `getPhase`: START_MENU/CASE_SELECT/CASE_BRIEFING show only their Phase_Screen (no Canvas yet — the Room does not need to exist before ACT1, keeping the bundle's first paint light); ACT1/ACT2 show the full stack from this spec; ACT3/ACT4 show `rewind-and-debrief`'s screens with only this spec's Top_Layer still mounted (Item in "Dependencies" of that spec's requirements).
- `domListeners.ts` (new): the one `pointerlockchange`/`pointerlockerror` listener pair on `document`, wired to `channel.pointerLock.onLockChange`/`.onLockError`; and the one first-gesture listener that unlocks audio playback (R4.6), both attached once outside React (module scope, like `compose.ts` itself) so StrictMode's double-invoke cannot double-attach them.
- `src/main.tsx` (edit): sets `document.documentElement.lang` from `getPreferences(store.getState()).language.toLowerCase()` once at mount and re-applies it inside a `store.subscribe` callback (R25.5); no Engine change needed since `getPreferences` already exists.

### Room blockout (numbers)

All in `src/world/room/layout.ts`, meters, Y-up, origin at the Room's floor center.

```ts
export const ROOM_BOUNDS = { minX: -2.5, maxX: 2.5, minZ: -3.0, maxZ: 3.0 }; // 5 m x 6 m (R7.1's "about 5 m x 6 m")
export const ROOM_HEIGHT = 2.6;
export const EYE_HEIGHT = 1.6;

export const DOOR = { x: 0, z: 3.0, width: 1.0 }; // on the +Z wall, matches "just inside the door" spawn

export const DESK = {
  // One box; two zones split along X, OBJ_02 underneath (D-1).
  box: { minX: -1.6, maxX: -0.2, minZ: -1.2, maxZ: -0.5, minY: 0, maxY: 0.75 },
  notebookZone: { minX: -1.6, maxX: -0.9, minZ: -1.2, maxZ: -0.5 }, // "Main desk" / "Mặt bàn chính"
  laptopZone: { minX: -0.9, maxX: -0.2, minZ: -1.2, maxZ: -0.5 },  // "Work desk" / "Bàn làm việc"
};
export const DESK_ANCHOR = { x: -1.1, y: 0.75, z: -0.85 }; // top surface center; exported for rewind-and-debrief (Item 1)

export const CHAIR = { x: -0.6, z: -0.2, facingDeg: 160 }; // pushed to one side in the Present state

export const CABINET = { x: 1.8, z: -2.2 };
export const SHELF = { x: 2.2, z: 0.5 }; // phone's side shelf
export const WALL_PHOTO = { x: -2.5, y: 1.5, z: -1.0 }; // OBJ_06, on a wall

export const SPAWN_POINT = { x: 0, y: EYE_HEIGHT, z: 2.4, yawDeg: 180 }; // facing the Desk, inside the door

export const OBJ_ANCHORS = {
  OBJ_01: { x: -1.25, y: 0.75, z: -0.85 }, // Notebook_Zone surface
  OBJ_02: { x: -1.1, y: 0.1, z: -0.85 },   // under the Desk
  OBJ_03: { x: 1.8, y: 1.0, z: -2.2 },     // on the cabinet
  OBJ_04: { x: -0.55, y: 0.78, z: -0.85 }, // Laptop_Zone surface
  OBJ_05: { x: 2.2, y: 1.1, z: 0.5 },      // side shelf
  OBJ_06: { x: -2.48, y: 1.5, z: -1.0 },   // wall
} as const;

export const WALK_SPEED = 2.0;       // m/s, within [1.5, 2.5]
export const INTERACTION_RANGE = 2.0; // m
export const INTERACTION_RADIUS = 0.4; // m, per-point hit sphere
export const PLAYER_RADIUS = 0.3;     // m, body circle for collision
```

`DESK_ANCHOR` sits at the laptop-zone edge of the notebook zone deliberately, matching D-1's "OBJ_02 sits underneath" and giving `rewind-and-debrief`'s Beat framings one stable point to offset from. Walking from `SPAWN_POINT` straight at `-Z` (holding W with the initial yaw) reaches the Desk's `minZ` boundary (`-1.2`) after crossing from `z=2.4`, well within `INTERACTION_RANGE` of `OBJ_01` at `z=-0.85`, satisfying R27.2/R27.6's scripted journey; this is checked by an example test, not asserted here as a proof.

### Magnifier (Requirement 28)

`src/ui/magnifier/ImageMagnifier.tsx`, used identically by `Laptop.tsx` (tab 2) and `Phone.tsx` (thread 2, `messagesReadable: true`):

```ts
export type MagnifierState = { active: boolean };
export function useMagnifier(resetKey: unknown): {
  active: boolean;
  toggle(): void;
  turnOff(): void;
};
```

- Shown as a toolbar button labeled with its key, `M` (R28.1). `resetKey` is the current tab number or thread number; the hook's internal `useEffect` turns the magnifier off whenever `resetKey` changes (tab/thread switch, D-12) or when the owning Object_Screen unmounts (screen close, D-12, R28.4).
- `toggle()` flips `active`; a `keydown` listener for `KeyM`, mounted only while the button is shown, also calls `toggle()` (R28.2, R28.4).
- While `active`, the image area renders a round lens following `onPointerMove` with a CSS `background-position` trick sampling an enlarged copy of the same image (no extra asset), and a line "Click a suspicious spot" (R28.3). The cursor is hidden over the image (`cursor: none`) and restored when `active` goes false (R28.5).
- Click handling: `Laptop.tsx`/`Phone.tsx` own the `onClick` on the photo; it dispatches `markTab2Anomaly`/`markOfficerFinding` only while `magnifier.active` is true and the click lands within the anomaly's fixed hit rectangle (data, not an Engine rule — which rectangle maps to which `anomaly`/`finding` id is UI layout, not game logic); outside an anomaly rectangle, or while inactive, it dispatches nothing (R28.7, R17.7).
- On Object_Screen open, `active` starts `false` (R28.8) because `useMagnifier`'s state is freshly mounted with each Overlay open (Overlays unmount their content on close in this design, simplifying reset).

### Light scares and Pressure_State (R23.*, Requirement 29 field `pressure`)

`src/interaction/presentationContract.ts` holds `pressure: Tagged<PressureState>` exactly as `rewind-and-debrief/design.md` specifies it (`{ on: false } | { on: true; periodMs: number }`, tagged with `runId`). This spec's writer is `src/world/scares/PressureWriter.ts`, active only in ACT1/ACT2: it sets `pressure` on at `SCARE_04` delivery (periodMs matching the heartbeat's pulse, 900 ms) and off when the phone screen closes after `trap === 'ENDED'` or on a Run change. `src/ui/effects/RedBorder.tsx` and a `src/app/audio/heartbeat.ts` oscillator-based cue both render from `channel.presentationContract.getPressure(getRunIdentity())` alone (R23.11): neither reads `trap` or any Engine field directly, so the two effects cannot drift apart.

Each Scare_Effect plays from exactly one `SCARE_0n` `EngineEvent`, identified by `EventId` (R23.7, R3.6): `SceneScares.tsx` and `ui/effects/*` both subscribe via `store.subscribeEvents`, keep a `Set<string>` of `` `${id.runId}:${id.seq}` `` already played, and drop any event whose `id.runId !== getRunIdentity(store.getState())` at the moment it is *acted on* (not just received), covering a delayed timer (e.g. SCARE_04's 3 s knock) that fires after a Restart (R3.7, R3.9). A Run change (R3.10) calls a shared `cancelPendingEffects()` registered by each effect module with the Interaction_Channel's `resetForNewRun()`, so every `setTimeout` started for a delayed part is cleared within the same synchronous callback — well inside the 100 ms bound.

**Reduce_Effects (R23.5, R23.10, R25.2, D-15).** Every effect component reads `getPreferences(state).reduceEffects` on each render and branches its own visual treatment (flicker → fade, shake → highlight, flash → tint) at the *same trigger moment and for the same sounds* either way; no component holds a cached "which variant" flag that would need a separate "apply immediately" code path — because the branch is computed fresh every render, toggling the preference already takes effect on the very next render with no extra wiring, satisfying R23.10 and R25.2/D-15 (language and effects apply live, keeping Overlay/Camera/focus untouched) for free.

### CE-M8 dependency (`getEvidenceMarks`)

Not present in `src/engine/index.ts` today (confirmed by `grep_search`). This design's M2 UI code that needs it (`Laptop.tsx`'s anomaly "already found" display, `Phone.tsx`'s Officer_Finding display, `Wastebasket.tsx`'s Leaflet_Read-on-reopen, per D-13's split between `getEvidenceMarks` and `getCollectedClues`) is written against the exact shape the dependency section of `requirements.md` already specifies: a nullary-outside-ACT1 Selector returning fixed-order `SIX_FINGER`/`CERT_TEXT`, `INSIGNIA`/`NAMEPLATE`/`ACCOUNT` lists and a `leafletRead: boolean`. Tasks that implement those three files are blocked on that Selector landing in `case-engine`'s own milestone M8 task list; this design adds no workaround (no shadow copy of the marks in `src/interaction`) because the requirements name the Engine as sole owner of this state (R3.1, R3.2) and a shadow copy would violate that on the first Reduce_Effects or Run-change edge case. If the Selector's landed shape differs from the proposed one, the affected UI files are the only ones that change; `src/world` and `src/interaction` have no dependency on it.

## Data Models

Everything in this section is display-only state outside the Engine (R3.4); none of it duplicates a field the Engine already owns (collected clues, solved conclusions, the recorded Final_Choice, Preferences, Run_Identity stay exclusively in `EngineState`).

### Interaction_Channel fields (`src/interaction/channel.ts`)

| Field | Shape | Writer | Reset on Run change |
|---|---|---|---|
| `target` | `ObjId \| null` | `src/world/Targeting.tsx` | `null` |
| `overlay` | `OverlayKind \| null` | `src/ui` Overlay open/close handlers | `null` |
| `pointerLock` | `PointerLockState` (`'unlocked' \| 'pending' \| 'locked'`) | the pointer-lock reducer, driven by `src/app/domListeners.ts` and `src/ui`/`src/world` click handlers | `'unlocked'` (via `RELEASE`) |
| `presentationContract.pauseOpen` | `boolean` | `src/ui/pause/PauseMenu.tsx` (this spec) and `rewind-and-debrief` UI in ACT3 | `false` |
| `presentationContract.pressure` | `Tagged<PressureState>` (`{ runId, value: { on: false } \| { on: true; periodMs } }`) | `src/world/scares/PressureWriter.ts` (ACT1/ACT2), `rewind-and-debrief` (ACT3) | `off`, re-tagged to the new `runId` |
| `presentationContract.presentationStep` | `Tagged<StepRef \| null>` | `rewind-and-debrief` only (this spec never writes it) | `null`, re-tagged to the new `runId` |

### World display-only state (not on the channel; local to components)

| Name | Shape | Owner | Notes |
|---|---|---|---|
| Camera position/rotation | a mutable Three.js `Vector3`/quaternion held in a `ref`, not React state | `src/world/PlayerRig.tsx` | Updated in `useFrame`; read by `Targeting.tsx` for the raycast origin. Reset to `SPAWN_POINT` on `CASE_BRIEFING → ACT1` and on a Run change; kept across `ACT2 → ACT1` (R7.3, R7.6). |
| Held movement keys | `Set<string>` of `KeyboardEvent.code` values | `src/world/PlayerRig.tsx` | Cleared whenever Pointer_Lock leaves `'locked'` (R8.6). |
| Played `EventId`s | `Set<string>` (`` `${runId}:${seq}` ``) per effect module | `src/world/scares/*`, `src/ui/hud/ClueNotice.tsx` | Cleared on a Run change by each module's own `resetForNewRun()` registration (R3.6, R3.10). |
| Magnifier active flag | `boolean` | `src/ui/magnifier/ImageMagnifier.tsx`'s `useMagnifier` hook | Local to the mounted Object_Screen; not persisted across a close (R28.8). |

### Fixed data

- **Room layout constants** (`src/world/room/layout.ts`): `ROOM_BOUNDS`, `DESK`, `DESK_ANCHOR`, `CHAIR`, `CABINET`, `SHELF`, `WALL_PHOTO`, `SPAWN_POINT`, `OBJ_ANCHORS`, `WALK_SPEED`, `INTERACTION_RANGE`, `INTERACTION_RADIUS`, `PLAYER_RADIUS` — listed with values in "Room blockout" above.
- **E-key dispatch table** (`src/world/useInteract.ts`): the six-row table in "HUD, targeting and the Interaction_Channel shape" above, mapping each `ObjId` to its Action constructor and `OverlayKind`.
- **UI_Text_Keys** (`src/ui/uiKeys.ts`): object names and E-action labels for the Label_Bar, button labels, Object_Screen chrome text — anything the Engine's Selectors do not already return as a `TextKey`. Follows the existing dot-separated style in `src/locales` (e.g. `ui.room.obj01.name`, `ui.room.obj01.action`). VI and EN wording is authored against the script per R25.4/R25.7 by the `case-engine` locale owner (shared file, `AGENTS.md`).
- **Anomaly/finding hit rectangles** (`src/ui/magnifier/hitAreas.ts`): fixed `{ x, y, width, height }` rectangles per `anomaly`/`finding` id, in the Object_Screen's local coordinate space — UI layout data, not a game rule, since which pixels count as "the six-finger hand" is a drawing decision, not something the Engine could define.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — a formal statement about what the system should do. Properties bridge human-readable specifications and machine-verifiable guarantees.*

Prework (abbreviated; full reasoning carried in the session's prework tool call) marked as property-testable: frame-rate-independent movement and collision (R8.1, R8.2, R8.4), the pointer-lock state machine's transitions (R9.2–R9.11), Overlay-closes-lock / Overlay-open-blocks-input (R9.1, R9.4, R11.5), event/effect playback exactly once with stale-run discard (R3.6, R3.7, R3.9, R3.10), the Interaction_Channel's run-reset (R3.5), the Presentation_Contract's run-tag read-as-new-Run rule (R29.6, shared with `rewind-and-debrief`'s own Property 12 — this spec tests only the fields it writes), and Preference changes leaving progress untouched (R23.10, R25.2). Rendering content (HUD text, Object_Screen contents, button labels) is example-tested, not property-tested, because it does not vary over an interesting input space — it is a fixed mapping from Selector output to Text_Key, already covered by the Engine's own property tests for Selector correctness; duplicating that here would test rendering fidelity with unit examples, which the Testing Strategy below does.

Reflection removed two redundant candidates: a separate "collision never allows re-entry after one frame" property is subsumed by the stronger "collision never allows overlap at any point along any move sequence" (Property 1); a separate "Overlay open implies no lock" property is subsumed by Property 3's full state-machine characterization.

### Property 1: Movement never leaves the Room or enters the Desk

For all sequences of held-key sets and frame deltas (each delta in `(0, 100]` ms), for all initial positions outside the Collision_Set, applying `resolveMove` frame by frame never produces a position whose body circle (radius `PLAYER_RADIUS`) overlaps the Room bounds' exterior or the Desk box, and the total 2D distance moved over any time window `T` (summed over frames covering exactly `T`) is within a small, delta-step-count-dependent tolerance of `WALK_SPEED * T` when every frame's held-key set is the same non-diagonal direction with no collision contact.

**Validates: Requirements 8.1, 8.2, 8.4, 8.5**

### Property 2: Diagonal movement is not faster than straight movement

For all frame deltas and all two-key diagonal combinations (e.g. W+D) with no collision contact, the distance moved per unit time equals the distance moved per unit time holding one key alone, within floating-point tolerance.

**Validates: Requirements 8.2**

### Property 3: The pointer-lock state machine only reaches reachable states

For all finite sequences of `PointerLockEvent`s starting from `'unlocked'`, the reducer never returns a value outside `{'unlocked','pending','locked'}`; `'locked'` is reached only after at least one `REQUEST` followed by a `LOCK_CHANGE{true}` with no intervening `LOCK_CHANGE{false}`/`LOCK_ERROR`/`RELEASE`; and a `RELEASE` or any `LOCK_CHANGE{false}` from any state always yields `'unlocked'`.

**Validates: Requirements 9.2, 9.4, 9.6, 9.7, 9.11, 1.2**

### Property 4: An open Overlay accepts no movement or look input

For all Engine states reached by legal Action sequences from the real reducer (using the Engine's own fixtures) where some Overlay is open (`getPhase` is ACT1 with a local Overlay flag set, or ACT2), and for all held-key sets and mouse deltas applied in that state, the Camera's position and rotation after one frame equal the Camera's position and rotation before it.

**Validates: Requirements 11.5, 9.1, 9.4**

### Property 5: Each Engine_Event plays at most once, and never for a stale run

For all finite interleavings of Engine_Events (including duplicate deliveries of the same `EventId` and events carrying a `runId` that does not equal the `runId` of a later Restart), and for all delayed-effect firing times, a scare's visible/audible output occurs at most once per distinct `EventId`, and never at all once a Restart has produced a different `getRunIdentity()` value, however the delayed timer's firing is interleaved with that Restart.

**Validates: Requirements 3.6, 3.7, 3.9, 3.10, 23.7**

### Property 6: A Run change resets every Interaction_Channel field to its new-Run value

For all sequences of `target`/`overlay` writes, Pointer_Lock transitions and Presentation_Contract writes tagged with a run, followed by a Run change to a new `runId`, the Interaction_Channel's `target` is `null`, `overlay` is `null`, Pointer_Lock is `'unlocked'`, and `presentationContract.getPressure`/`getStep` for the new `runId` both return their new-Run values, regardless of what was written before the change.

**Validates: Requirements 3.5, 3.10, 29.4, 29.6**

### Property 7: Reduce_Effects and Language changes never change run progress

For all Engine states and all sequences of `setReduceEffects`/`setLanguage` Actions interleaved with reads of `getPhase`, `getCollectedClues`, `getSolvedConclusions`, the open Overlay, the Camera position/rotation and the Pointer_Lock state, every one of those values is identical immediately before and immediately after each preference-only Action.

**Validates: Requirements 23.10, 25.2**

## Error Handling

| Situation | Behavior |
|---|---|
| `requestPointerLock()` rejects or the browser never grants it | `LOCK_ERROR` returns to `'unlocked'`; Click_To_Continue shown; no error text (R9.6). |
| `pointerlockchange` fires with an element other than the Lock_Target while `'pending'` or `'locked'` | Treated as `LOCK_CHANGE{false}`: `'unlocked'`, Click_To_Continue shown (matches R9.11's "or none"). |
| E pressed with no Target | No Action dispatched, no Overlay opens (R10.5). |
| Esc pressed with the Restart_Confirmation shown | Treated as Cancel, dispatches `cancelRestart()` (R11.8), not as a generic Overlay-close. |
| `composeApp()` returns `ok: false` | Unchanged from `case-engine`'s existing `ErrorScreen`; no World, no UI, no Interaction_Channel created (R2.7). |
| `getEvidenceMarks` not yet available (current repo state) | M2 tasks touching it are blocked, not stubbed; no shadow state is written in its place (see "CE-M8 dependency"). |
| A `SCARE_0n` event's delayed part (e.g. SCARE_04's knock) fires after the Player has already left ACT1 by any path, including a Restart | Dropped if the `runId` differs (Property 5); if the Run is the same but the Phase changed (e.g. board opened), the sound still plays once (sound is not Phase-gated, only Run-gated, matching the glossary's "World and UI play each Engine_Event at most once" with no Phase condition in R3.6). |
| Two `REQUEST`s in the same tick (double click before the first `pointerlockchange`) | Second `REQUEST` is a no-op per the state machine (Property 3), so only one native `requestPointerLock()` call is made. |
| Window loses focus while `'locked'` | The browser itself fires `pointerlockchange` to none in every evergreen browser on focus loss; this spec relies on that native event rather than a `blur` listener, per R8.6's "Controls_Active ends for any reason." |
| A `markTab2Anomaly`/`markOfficerFinding` click lands outside every anomaly rectangle | No Action dispatched (R17.7, R28.7); the click has no other effect. |

## Testing Strategy

Two kinds of tests, both needed. Unit/property tests run under Vitest; journeys run under Playwright.

**Property tests** (fast-check + `@fast-check/vitest`, ≥100 runs each, `size: 'max'` for Action-sequence arbitraries per the project's own recorded fast-check behavior). Tagged `Feature: investigation-room, Property N: <title>`. Files: `src/world/collision.props.test.ts` (1, 2), `src/interaction/pointerLock.props.test.ts` (3), `src/world/useInteract.props.test.ts` or a `src/app` integration props file (4, reusing `src/engine/__fixtures__` state generators), `src/world/scares/events.props.test.ts` (5), `src/interaction/channel.props.test.ts` (6), `src/app/preferences.props.test.ts` (7, driving the real store).

**Unit and component tests (Vitest, jsdom environment for `world`/`ui`/`interaction`/`app`).**

- `collision.ts`: example tests for the Desk corner, a straight wall approach, and the documented D-9 corner-stick case.
- `pointerLock.ts`: example tests for each table row in "Exact click-to-request mapping," run against the reducer directly (not the DOM), plus the grep-based call-site boundary test.
- `Targeting.tsx`/`targetGeometry.ts`: example test reproducing R27.2's scripted walk (`SPAWN_POINT` → hold W → OBJ_01 becomes Target) using the layout constants, no Canvas required (pure geometry).
- HUD/Overlay components: component tests (Testing Library + jsdom) asserting each panel shows exactly the fields its Selector returns and no more; the OBJ_01 close-up shows the Clue_Notice once (R14.2) and not on reopen (R14.3); Deduction_Board shows the three feedback branches of R20.5 exactly once each, from mocked Selector return values (unit-level, not through the real store, to isolate the branch).
- Magnifier: `useMagnifier` example tests for each D-12 end condition (second press, M key, tab/thread switch, screen close).
- Locale coverage: a test mirroring `src/cases`'s own cross-reference test, checking every `uiKeys.ts` constant has non-empty VI and EN text with no `TODO`/`lorem ipsum` (R25.3), and the Desk-zone naming consistency (R25.8) — this test's data comes from `src/locales`, owned by `case-engine`; this spec's test only reads it.
- Boundary test, `src/app/boundaries.test.ts`, in the style of `src/engine/boundary.test.ts`: `src/world` imports nothing from `src/ui`/`src/app`/`src/cases`/`src/locales`; `src/ui` imports nothing from `src/world`/`src/app`; `src/interaction` imports only `src/engine`.
- `eslint.config.js` addition enforcing the same boundary via `no-restricted-imports`, so `npm run lint` fails independent of the Vitest boundary test (R2.4).

**Playwright (`tests/e2e/`).**

Chromium at 1280×720, keyboard and mouse only, reading the DOM/title/canvas screenshots, never the Engine_Store (R27.1). Pointer Lock in Playwright's Chromium: per Playwright's own GitHub issue history and release notes (checked via Context7/web search above), `requestPointerLock()` throws a DOM exception in some older automated contexts when called on an element outside certain "valid" conditions, and Playwright has shipped a distinct "new Chromium headless" mode (`channel: 'chromium'`) alongside the older headless-shell mode that differs in some web-platform behaviors. Decision: run the Pointer-Lock-dependent journeys in **headed Chromium** in CI (`--headed` with the sandboxed CI runner, matching the pattern the requirements' "For the design" note anticipated as "headed Chromium in CI"), and keep a separate `channel: 'chromium'` headless project for every journey that does not touch Pointer_Lock (menu, case select, briefing, Coming_Soon_Notice, Notebook-without-walking); a first E2E task confirms whether `requestPointerLock` succeeds headlessly under `channel: 'chromium'` on the CI image before this design's headed-only fallback is treated as final — flagged as a verify-at-task-time item, not asserted here as settled.

- `playwright.config.ts` (proposed): `webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI }`, two projects (`chromium-headless` with `channel: 'chromium'`, `chromium-headed` with `headless: false`), `use: { viewport: { width: 1280, height: 720 } }`.
- The M1 journey (R27.2) and the Esc-close journey (R27.3) run headed; they assert via `getByText`/`getByRole`/`getByTestId` on normal-play DOM (accessible names from UI_Text_Keys' rendered text, or a `data-testid` where no accessible name exists, e.g. the crosshair), never a store read.
- The full-investigation journey (R27.5) and the Reduce-effects journey (R27.7) run headed, since both walk and must hold Pointer_Lock.
- The TRAP_01-with-one-click journey (R27.11) runs headed (it unlocks the phone by walking to OBJ_01 first).
- VI/EN (R27.6), network recording (R27.8), focus-after-flood (R27.9) and the Overlay Esc/X matrix (R27.4, R27.10) run under whichever project each needs Pointer_Lock for; network recording itself is project-independent (a `page.on('request')` listener failing the test on a foreign origin).
- Separate spec files per the requirements' own split: `tests/e2e/m1-path.spec.ts` (R27.2, R27.3), `tests/e2e/full-investigation.spec.ts` (R27.5, ends at the observable ACT3_Handoff: Deduction_Board, Reconstruct_Action and HUD bottom bar absent from the DOM, no Pointer_Lock held — checked by DOM absence and `document.pointerLockElement === null` via `page.evaluate`, still DOM-only per R27.1's own allowance for reading "the DOM"), `tests/e2e/trap-one-click.spec.ts` (R27.11, starts fresh at START_MENU per that requirement's own wording), `tests/e2e/locales.spec.ts` (R27.6), `tests/e2e/reduce-effects.spec.ts` (R27.7), `tests/e2e/focus-safety.spec.ts` (R27.9), `tests/e2e/overlay-lock-matrix.spec.ts` (R27.4, R27.10), each wrapping its assertions with the shared network recorder (R27.8).

**Milestone exit checks.** M1: `collision.props.test.ts` (1, 2), `pointerLock.props.test.ts` (3), the Targeting example test, `m1-path.spec.ts`, plus `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build`. M2: adds Properties 4–7, the magnifier/locale/boundary unit tests, and `full-investigation.spec.ts`, `locales.spec.ts`, `reduce-effects.spec.ts`, `focus-safety.spec.ts`, `overlay-lock-matrix.spec.ts`, `trap-one-click.spec.ts`. M3: Deduction_Board and Reconstruct unit tests plus whatever portion of `full-investigation.spec.ts` needs the board (the journey file is written once in M2's milestone scope per the table below but only passes end-to-end once M3's board exists — tracked as an open item in `tasks.md`, not resolved here).

## Milestones

Matches `requirements.md`'s own "Delivery milestones" table; this section only adds the file-level mapping.

| Milestone | This design's files | Requirements |
|---|---|---|
| M1 — First playable path | `src/interaction/{channel,pointerLock,presentationContract,targetGeometry}.ts`; `src/world/{Scene,PlayerRig,PointerLockGate,Targeting,useInteract,collision,scriptedMove}.tsx/.ts`, `room/{layout,Room,InteractionMarkers}.ts/.tsx`, `assets/CREDITS.md`; `src/ui/{hud/{Hud,LabelBar,ClueNotice,ClickToContinue},overlays/Obj01Closeup,uiKeys}.tsx/.ts`; `src/app/{compose.ts edit, App.tsx edit, domListeners.ts}`; root config additions (`vite.config.ts`, `package.json` scripts, `eslint.config.js` boundary rule, `vitest.config.ts` environment split); `tests/e2e/m1-path.spec.ts` | R2, R3.1–R3.4, R3.6, R3.8, R4.4, R5.1–R5.3, R6.1, R6.3, R7.1, R7.3, R8, R9, R10.1–R10.6, R11.1, R11.2, R11.5, R11.9, R12.1, R12.5, R12.6, R14, R24.1, R25.1, R26.1, R27.1–R27.4, R27.10 |
| M2 — Full scene, evidence and settings | remaining `src/world/scares/*`; remaining `src/ui/{screens/*, overlays/{Wastebasket,Cabinet,Laptop,Phone,Notebook}, pause/*, effects/*, magnifier/*, hud/HintPanel}`; CE-M8-dependent UI pieces (blocked, see "CE-M8 dependency"); `tests/e2e/{full-investigation(partial),locales,reduce-effects,focus-safety,overlay-lock-matrix,trap-one-click}.spec.ts`; CI build/e2e job additions | R3.5, R3.7, R3.9–R3.11, R4.1–R4.3, R4.5, R4.6, R5.4, R5.5, R6.2, R6.4, R6.5, R7.2, R7.4, R7.5, R10.4 (OBJ_02–05), R11.4, R11.6–R11.8, R11.9 (Pause), R11.10, R12.2–R12.4, R13, R15–R19, R22, R23, R24.2–R24.6, R25.2–R25.8, R26.2–R26.4, R27.6–R27.9, R27.10 (M2 Overlays), R27.11, R28, R29.1–R29.4, R29.6 |
| M3 — Deduction and ACT3_Handoff | `src/ui/overlays/DeductionBoard.tsx`; Reconstruct wiring; ACT3_Handoff cleanup in `App.tsx`'s ACT2→ACT3 branch; `full-investigation.spec.ts` passes end-to-end | R1, R7.6, R10.4 (OBJ_06), R11.3, R20, R21, R27.5, R27.10 (board), R29.5 |

## Decisions made in this document

- **DD-1** `src/interaction` is a new plain-TypeScript module, the one thing `world` and `ui` both import besides `src/engine`, so neither imports the other (mirrors `rewind-and-debrief`'s own `src/presentation` decision; both need a steering update, see "Answers," Item 2).
- **DD-2** Pointer Lock is a hand-written reducer (`src/interaction/pointerLock.ts`), not Drei's `PointerLockControls`, because this spec's click-site rules are more specific than that component's own binding model (see "Architecture," Pointer Lock).
- **DD-3** The Presentation_Contract's storage lives in `src/interaction/presentationContract.ts`, created once by this spec's Composition_Root edit; `rewind-and-debrief`'s `src/presentation` imports it rather than defining a second store (flagged as needing that spec's sign-off, Item 3).
- **DD-4** The Desk is one box with two named zones (D-1, carried forward), with concrete numbers in `src/world/room/layout.ts`, exported as `DESK_ANCHOR` for `rewind-and-debrief`'s Seat_View math.
- **DD-5** Collision uses axis-separated AABB resolution with a circular Player body approximated per-axis; no physics library (R8.5).
- **DD-6** Reduce_Effects and Language branch fresh on every render rather than being cached per-mount, so "apply at once" (D-15) needs no extra wiring beyond the branch itself.
- **DD-7** Every Scare_Effect and the Clue_Notice play from `EngineEvent`/`EventId` identity, checked against `getRunIdentity` at the moment each delayed part fires, not only at receipt.
- **DD-8** Pointer-Lock-dependent Playwright journeys run headed in CI; Pointer-Lock-independent journeys run under Playwright's `channel: 'chromium'` headless mode. The headed requirement is flagged for task-time reconfirmation against the actual CI image.
- **DD-9** No shadow copy of `getEvidenceMarks`'s data is kept in `src/interaction`; the dependent M2 UI files are blocked on that Selector rather than worked around.

## Open items for the spec owners

1. **CE-M8's `getEvidenceMarks` Selector does not exist yet** in `src/engine/index.ex` (confirmed by search). M2 tasks `Laptop.tsx` (anomaly reopen), `Phone.tsx` (Officer_Finding reopen) and `Wastebasket.tsx` (Leaflet_Read reopen) cannot be finished until `case-engine`'s milestone M8 lands it. **Owner action needed:** `case-engine` owner confirms the Selector's exact shape and ships it before those three M2 tasks start.
2. **The Presentation_Contract ownership disagreement with `rewind-and-debrief`** (Item 3 in "Answers to rewind-and-debrief open items" above): this design places its storage in `src/interaction`; that spec's design currently places it in `src/presentation`. **Owner action needed:** the two spec owners agree on one module before either `compose.ts` edit lands.
3. **Steering files need one combined edit**, not two separate ones, adding `src/interaction` and `src/presentation` to `tech.md`'s dependency diagram and `structure.md`'s target tree (Item 2 above). **Owner action needed:** a steering task, scheduled once, covering both specs' additions.
4. **Headed-vs-headless Pointer Lock in CI (DD-8)** is this design's best reading of Playwright's documented behavior at the time of writing, not a verified fact for this repository's CI image. **Owner action needed:** the first E2E task spikes both modes against the real GitHub Actions `ubuntu-latest` runner and records which one actually grants `requestPointerLock()`, updating this decision if it disagrees.
5. **Root config changes** (`package.json` dependencies/scripts, `vite.config.ts`, `playwright.config.ts`, `vitest.config.ts` environment split, `eslint.config.js` boundary rule, `.github/workflows/ci.yml` build/e2e steps) are listed under "Needed root/config changes" above but are not applied by this design document; per `AGENTS.md` they need the `case-engine` owner's sign-off as shared files, same as `rewind-and-debrief`'s own equivalent list.
