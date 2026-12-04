# Design Document

## Overview

`investigation-room` builds everything the Player touches from START_MENU through the ACT3_Handoff: `src/world` (the 3D Room, Camera, movement, collision, targeting, light scares), `src/ui` (menu, case select, briefing, HUD, Notebook, Object_Screens, phone, laptop, Deduction_Board, Pause_Menu, Effect_Layer), their wiring in `src/app` and `src/main.tsx`, and the Playwright journeys in `tests/e2e`. It renders what the Engine (`src/engine`) already decides and copies none of its rules.

The design rests on six decisions, each made concrete below with file paths:

1. **One Interaction_Channel, created once by the Composition_Root, carries every display-only signal `world` and `ui` share** (R2.2): the Target, which Overlay is open, whether a screen transition or Scripted_Camera_Move is playing (`transitionPlaying`), the Pointer_Lock status, and the one Presentation_Contract instance (Requirement 29, D-17). Living in a new plain-TypeScript module, `src/interaction` (not `src/world` or `src/ui`, so neither imports the other through it), it is the only thing both import besides the Engine, matching `tech.md`'s rule that `world` and `ui` do not import each other. The Composition_Root creates the contract **inside** `createInteractionChannel` (DD-10), so there is exactly one instance and no module-level singleton. `src/presentation`, owned by `rewind-and-debrief/design.md`, imports the contract types from here, receives the one instance and its write handles from the Composition_Root (DD-10), and keeps its own sequencer, controller and elapsed-time clock (`presentationClock`, which no code of this spec reads; see "Answers to rewind-and-debrief open items").
2. **Pointer Lock is a small hand-written state machine**, not `PointerLockControls` from three-stdlib/Drei, because the controls component binds `requestPointerLock`/`exitPointerLock` to its own click handler and `pointerlockchange`/`pointerlockerror` listeners inside a `useEffect`, while this spec's R9.3/R9.5/R9.10 need those two calls to run at exact, enumerated Player-click moments that also live outside the Canvas (Click_To_Continue, Overlay close buttons, Pause_Menu buttons). Reusing Drei here would mean fighting its binding rather than replacing hand-written code, which is the one case `tech.md` says to avoid Drei for. The state machine is ~80 lines in `src/interaction/pointerLock.ts`.
3. **Movement and camera turn live in one `useFrame` callback** reading the pointer-lock state and held keys, applying React Three Fiber's own frame-delta pattern (`position += speed * delta`) so speed is frame-rate independent per R8.2. The exact R3F/Three version is checked against `package.json` with Context7 at the toolchain integration task, not assumed here (DD-18).
4. **The Room is boxes and planes with named numeric anchors** in `src/world/room/layout.ts`, one shared source for the Collision_Set, the Interaction_Points, the Camera's Spawn_Point and the Desk zones named in D-1.
5. **The Engine stays the sole source of run truth.** World and UI read exactly the Selectors and dispatch exactly the Actions named in "Engine surface used" below, by their names in `src/engine/index.ts`. No formula, phase rule or text appears twice.
6. **M1 ships the shortest path that is still real play**: every system this design lists for M1 is the production code path, not a stub swapped out later.

### Current repository state

`src/world`, `src/ui`, `src/interaction`, `src/presentation`, React Three Fiber, Three, Playwright and `build`/`preview`/`test:e2e` scripts do not exist yet (confirmed by `list_directory` on `src/` and `package.json`). `package.json` has React `~19.3.1`, React DOM `~19.3.1`, Vite `^8.4.1`, Vitest `^5.1.2`, fast-check `^4.11.0`, Zod `^4.6.7`; its only scripts are `typecheck`, `test`, `test:watch`, `lint` (no `dev`, `build`, `preview` or `test:e2e`); no `@react-three/*`, `three`, `@playwright/test`, `@vitejs/plugin-react` or `jsdom`/`@testing-library/react` is installed. No version in the "Library versions" table below is installed yet; each is verified by a real install and Context7 at the toolchain integration task (DD-18). `eslint.config.js` has no rule yet for `src/world`/`src/ui`/`src/interaction` import boundaries, only for `src/engine`. `.github/workflows/ci.yml` runs `npm ci`, `npm run typecheck`, `npm run test`, `npm run lint` on Node 22; it has no build step and no browser install step. `vitest.config.ts` runs in the `node` environment over `src/**/*.test.ts` only. `index.html` has one `<div id="root">` and `<script type="module" src="/src/main.tsx">`; `lang="vi"` is hard-coded (R25.5 needs it to change). `src/main.tsx` calls `composeApp()` once at module scope and renders `<App result={result} />`. `src/app/App.tsx` is the placeholder error/ok screen from `case-engine`; this spec replaces its `OkScreen` body. `.kiro/specs/rewind-and-debrief/design.md` already exists and is read in full below.

## Library versions (checked against installed `package.json` before use, per `tech.md`)

Checked via `npm view` and Context7 on the date of this design.

| Package | Chosen version | Compatibility evidence |
|---|---|---|
| `three` | `^0.187.0` (latest at check time) | Satisfies R3F 9's `three >= 0.156` peer range and Drei's `three >= 0.159` peer range. |
| `@react-three/fiber` | `^9.8.2` (recorded at design time; reconfirmed at install) | `npm view @react-three/fiber peerDependencies` reported `"react": ">=19 <19.4"`, `"react-dom": ">=19 <19.4"`, `"three": ">=0.156"`. `package.json` React is `~19.3.1`, inside that range at design time. Nothing is installed yet: the toolchain integration task runs `npm install`, then `npm ci`, `npm run build` and `npm run typecheck`, and re-checks the peer range with Context7 before pinning (DD-18). A later React bump to `19.4+` would break the range, so the task, not this document, is the point of truth for the pinned version. |
| `@react-three/drei` | not added in M1; `^10.7.9` recorded for if/when M2 needs one helper | `npm view` peers: `"react": "^19"`, `"three": ">=0.159"`, `"react-dom": "^19"`, `"@react-three/fiber": "^9.0.0"`. Compatible if added. Drei's own docs (`/pmndrs/drei`, "Controls") describe `PointerLockControls`'s `selector` prop as binding click-to-lock "to other elements than `document`"; decision 2 above explains why this spec still hand-writes the controller instead. |
| `@vitejs/plugin-react` | `^6.3.1` (peer `vite: ^8.0.0`) | Matches the Vite `^8.4.1` already in `package.json`. Added because Fast Refresh and the automatic JSX runtime for `.tsx` work without it only by accident of Vite 8's default Oxc transform (recorded in the `fastcheck-and-vite-tooling-facts` memory); an explicit plugin and `vite.config.ts` make the JSX pipeline a decision instead of a default. |
| `@playwright/test` | `^1.65.2` | No React/Vite peer constraint; drives a built static page. |
| `jsdom` | `^31.0.1` | Vitest's `environment: 'jsdom'`, used only for `src/ui` tests and the `src/world`/`src/app` tests that render React (see vitest config change below); `src/engine`, `src/cases`, `src/interaction` and `src/presentation` tests keep `environment: 'node'`. |
| `@testing-library/react` | `^16.3.3` | Peer-compatible with React 19. |

No AI/model package is added or referenced; none of this design's dependencies name a language model, an agent runtime, or a usage quota or budget.

### Root/config changes land in one toolchain integration task (DD-18)

Per `AGENTS.md`, `package.json`, the lockfile and root config are shared files. One integration task owns all of them together — `package.json`, `package-lock.json`, `src/app`, `src/main.tsx`, `index.html`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js` and `.github/workflows/ci.yml` — and runs a real `npm install` then `npm ci`, `npm run build`, `npm run typecheck` with Context7 checks to pin every version (DD-18). Listing the edits here is the design's job; landing them is that task's.

- `package.json`: add the dependencies above (versions pinned by the task after the real install); add scripts `"dev": "vite"`, `"build": "tsc --noEmit && vite build"`, `"preview": "vite preview --port 4173 --strict-port"`, `"test:e2e": "playwright test"`. None of these scripts exists today.
- New `vite.config.ts` registering `@vitejs/plugin-react`.
- New `playwright.config.ts` (see "Playwright strategy").
- `vitest.config.ts`: the locked Vitest major (`^5.1.2`) has **no** `test.environmentMatchGlobs` (removed; confirmed via Context7). Run `src/engine`, `src/cases`, `src/interaction` (plain TS) and `src/presentation` (plain TS, owned by `rewind-and-debrief`) in `node`, and `src/ui` plus the `src/world` component tests and the `src/app` tests that render React in `jsdom`, with `test.projects` (one project per environment; a `src/world` or `src/app` test that renders React is named `.test.tsx`, so the `jsdom` project globs `src/ui/**` and `src/{world,app}/**/*.test.tsx` and the `node` project takes the rest), or with a per-file `// @vitest-environment jsdom` docblock on each component test; the integration task chooses between the two against the installed Vitest. Either way the `include` must widen to `src/**/*.test.{ts,tsx}` so `.test.tsx` files run at all (today it is `src/**/*.test.ts` only).
- `eslint.config.js`: add the `src/world`/`src/ui`/`src/interaction` import-boundary rules (R2.3, R2.4; see "Module boundaries"), plus one for `src/presentation` (owned by `rewind-and-debrief`): plain TypeScript that imports only `src/engine` and `src/interaction`, with no React, Three or DOM imports and the same restricted globals the `src/engine` rule already uses.
- `.github/workflows/ci.yml`: add a `build` step after lint, and once `tests/e2e` exists, a second job that installs Playwright's Chromium (`npx playwright install --with-deps chromium`) and runs `npm run test:e2e` against the built `npm run preview`.
- `index.html`: `lang` becomes a runtime-set attribute (R25.5); the static value stays `vi` as the pre-hydration default.
- `.kiro/steering/structure.md` and `tech.md`: the one combined steering edit adding `src/interaction` and `src/presentation` lands in the same docs PR as this design; tasks must not start before it is merged (see "Answers to rewind-and-debrief open items" #2 and "Open items", item 3).

## Answers to `rewind-and-debrief` open items

An earlier draft of `rewind-and-debrief/design.md` listed six open points; four named `investigation-room` by name or by dependency. Each is answered here, and that design now adopts these answers (its DD-12 to DD-19). Its later alignment found four gaps in this document: the heartbeat and red border under pause, the test environments, the `PresentProps` type, and how the write handles reach each owner. They are settled in "Light scares and Pressure_State", DD-18, "Room blockout" and "HUD, targeting and the Interaction_Channel shape". Nothing here edits that spec's files.

**Item 1 — Shapes this design proposed without agreement (`channel.pause.open()`, a `RoomLook`-accepting `Room`, a Desk anchor export). Settled (DD-13).**
The Shared_Pause_Component opens through `channel.pause`, the `PauseHandle` of the one Presentation_Contract, not a channel `rewind-and-debrief` builds: `pauseOpen` has its own open/close handle (`channel.pause.open()`/`.close()`) that both specs call (Item 3, R29.3). The Desk anchor is exported from `src/world/room/layout.ts` as `DESK_ANCHOR`, a plain `{ x, y, z }` plus the zone split, so `rewind-and-debrief`'s Seat_View framings import it with no React or Three dependency of their own.

The Canvas seam is settled as one shared scene, not two prop-taking components or two sibling variant groups (DD-13):

- There is exactly **one `<Canvas>` and one Room geometry**, mounted from ACT1 through ACT4 and never remounted at ACT2→ACT3, so there is one WebGL context for the whole Run and the Room geometry is shared (RD-R4.1).
- `src/app` decides, from `getPhase`, the content of the five DOM layers **and** a single scene slot inside the Canvas. This spec owns the Room visuals, the `PlayerRig` and the camera in ACT1 and ACT2; from the ACT3_Handoff on, `rewind-and-debrief` owns the ACT3 visuals (its `FlashbackDirector`/`FlashbackProps`) and the ACT3 camera; in ACT4 the Debrief_Screen is shown above the canvas layer with no interactive Room.
- This spec's `src/world/room/Room.tsx` exports the component `PresentProps({ visible, lighting })` (typed under "Room blockout") — the Present-state dressing group (R7.2: cold lighting, toppled chair, torn passbook, red laptop text, face-down phone, rain/lightning) — which `rewind-and-debrief` reuses. This spec renders it with `visible: true, lighting: 'present'` in ACT1/ACT2. `rewind-and-debrief` passes `lighting: 'dark'` from the rewind `cut` step until `switch` and `visible: false` from `switch` on (unmounting it at `switch` gives the same frame), so the Present dressing is hidden only while the Room is dark and the Player never sees the Present props pop out of a lit Room.
- One `cameraOwner(phase)` rule (ACT1/ACT2 → this spec's `PlayerRig`; ACT3 → `rewind-and-debrief`'s `CameraRig`; ACT4 → neither writes, the still Seat_View is held) guarantees no frame has two camera writers. The ACT2→ACT1 pose is kept (R7.6, see "Spawn and pose-keep").

**Item 2 — `tech.md`'s dependency diagram and `structure.md`'s target tree have no `src/interaction` or `src/presentation` node. Decided; lands in the same docs PR as this design.**
Both modules are added in one steering edit, done once, naming both modules and the edges `world → interaction`, `ui → interaction`, `world → presentation`, `ui → presentation`, `interaction → engine`, `presentation → engine`, and `presentation → interaction` (clarifying that `interaction` holds the Target/Overlay/`transitionPlaying`/Pointer_Lock fields of this spec plus the one Presentation_Contract instance the two specs share per Item 3; `presentation`, owned by `rewind-and-debrief`, holds its own timers/sequencer/controller and elapsed-time clock, imports the contract types from `interaction` and receives the instance from the Composition_Root). The edit to `tech.md` and `structure.md` lands in the same docs PR as this design; tasks must not start before it is merged ("Open items", item 3).

**Item 3 — Where the Presentation_Contract type lives. Settled in favour of `src/interaction` (D-17, DD-10).**
The one `PresentationContract` type and its factory (`createPresentationContract`) live in `src/interaction/presentationContract.ts`. The Composition_Root creates exactly one instance **inside** `createInteractionChannel` (no module-level singleton) and injects that same instance into this spec's World and UI and into `rewind-and-debrief`'s World, UI and presentation controller (R29.1). `rewind-and-debrief`'s `src/presentation` module **imports** the types from here and **receives** the instance and its write handles from the Composition_Root, instead of defining a second contract in `src/presentation/contract.ts`; its sequencer, controller, ports and elapsed-time clock stay in `src/presentation`. The full interface is defined below under "Presentation_Contract" and is the type `rewind-and-debrief` imports. The Interaction_Channel resets the contract when `getRunIdentity` changes (R29.4), through a `ContractReset` handle that only `createInteractionChannel` holds; the `PresentationContract` read side has no reset operation (R29.7).

**Item 4 — `presentationStep`'s "or none" wording versus the `done` status `rewind-and-debrief` adds. Settled (R29.2, R29.6, D-17).**
`presentationStep` is a `Tagged<StepRef | null>` where `StepRef` carries a `status: 'running' | 'held' | 'done'` (the type is defined below). A `done` value tagged with the current Run and sequence is a valid stored value, so a remount resumes the right screen; it reads as none (`null`) for a new Run through the tag (`getStep`, R29.6) and in ACT4 through `rewind-and-debrief`'s `readStep(state, contract)`, which returns `null` whenever `getPhase` is not ACT3, so nobody writes the field outside ACT3. `rewind-and-debrief` is the only writer (R29.2 "Writer" column); this spec hosts the storage, provides the step write handle (`writers.step`) only to `rewind-and-debrief`'s controller, and resets it on a Run change (R29.4, through the `ContractReset` handle only `createInteractionChannel` holds). The requirements' Requirement 29 table already describes the "last ACT3_Presentation of the current Run that has finished, marked done", so `done` is part of the field's contract and this is no longer a mismatch.

**Item 5 — Heartbeat audio ownership. Settled: the single renderer and player live in this spec (DD-14).** The one red-border renderer (`src/ui/effects/RedBorder.tsx`) and the one heartbeat player (`src/ui/effects/HeartbeatPlayer.tsx`, driving an audio port built in `src/app`) read `pressure` in every Phase, ACT3 included, and follow the pause hold in "Light scares and Pressure_State". `rewind-and-debrief` writes `pressure` in ACT3 and adds no second heartbeat renderer, no heartbeat cue and no `PressureAudio` helper (its DD-16).

**Item 6 — Rule Card library.** This names `rewind-and-debrief`'s own ACT4 Rule Card and needs nothing from this spec.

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
  subgraph presentation[src/presentation - plain TS, owned by rewind-and-debrief]
    P[sequencer, controller, presentationClock - imports contract types from src/interaction]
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
  W --> P
  U --> E
  U --> IC
  U --> P
  U --> L
  C --> E
  C --> L
  A --> E
  A --> IC
  A --> P
  A --> W
  A --> U
  A --> L
  A --> C
```

`src/interaction` imports only `src/engine` (types, `getRunIdentity`, `EventId`). It has no React import; the pointer-lock state machine is a plain reducer over DOM event names passed in as strings by its caller, so it is unit-testable in Node and driven from a `useEffect` in `src/world`. `src/world` and `src/ui` import `src/engine`, `src/interaction` and `src/presentation`; they still do not import each other (R2.3). `src/app` is the only module that touches `document`, `window`, Pointer Lock APIs and audio construction directly; it builds the DOM event listeners and the layer mount points, and passes refs/callbacks down.

### DOM layers and React mount points

`index.html`'s single `#root` is the React root (`src/main.tsx`, unchanged). Inside it, `src/app/App.tsx`'s `OkScreen` renders five sibling layers in fixed DOM order, each a plain `<div>` with its own `z-index` band, matching D-11 and R2.6:

| Layer | z-index band | Contents | Module |
|---|---|---|---|
| Canvas | 0 | `<Canvas>` (R3F), `Room`, lighting, Camera | `src/world/Scene.tsx` |
| Effect_Layer | 10 | film grain, vignette, red border, glitch overlays, each positioned `absolute`, `pointer-events: none` | `src/ui/effects/EffectLayer.tsx` |
| HUD | 20 | top-left/top-right/bottom bars, crosshair, Label_Bar, Clue_Notice, hint panel, Click_To_Continue | `src/ui/hud/Hud.tsx` |
| Overlay | 30 | Object_Screens, Notebook, Deduction_Board (each `pointer-events: auto`; the layer `div` itself has `pointer-events: none` when no Overlay is open, so HUD under it stays clickable per R11.9) | `src/ui/overlays/OverlayLayer.tsx` |
| Top_Layer | 40 | Pause_Menu, Restart_Confirmation | `src/ui/pause/TopLayer.tsx` |

The Canvas is one `<Canvas>` element; `rewind-and-debrief`'s `FlashbackDirector`/`FlashbackProps` mount in the scene slot of the same `<Canvas>`, next to the shared Room geometry (Item 1 above), so there is exactly one WebGL context for the whole Run, never two. `App.tsx`'s `OkScreen` is the only place that decides, from `getPhase`, whether to show this spec's Room/HUD/Overlay/Top_Layer tree or hand the children slot to `rewind-and-debrief`'s ACT3/ACT4 components (R1.7); it does this with a simple phase switch, not a shared base component, so each spec's render function stays in its own files.

### Pointer Lock state machine

`src/interaction/pointerLock.ts` is a **pure** reducer with no DOM access of any kind — no `document.exitPointerLock()`, no `requestPointerLock()` (DD-12). All native calls live in the `src/app` port below:

```ts
export type PointerLockState = 'unlocked' | 'pending' | 'locked';
export type LockToken = { runId: number; phase: Phase }; // stamped on each REQUEST
export type PointerLockEvent =
  | { type: 'REQUEST'; token: LockToken }                  // a qualifying click asked for lock
  | { type: 'LOCK_CHANGE'; lockedToTarget: boolean; acceptable: boolean } // pointerlockchange fired
  | { type: 'LOCK_ERROR' }                                 // pointerlockerror fired
  | { type: 'RELEASE' };                                   // Overlay/Pause/transition opened, or phase left ACT1

export function pointerLockReducer(state: PointerLockState, event: PointerLockEvent): PointerLockState;
```

Rules (from R9.2–R9.12, R1.2), all pure — the reducer only returns the next state:

- `REQUEST` from `'unlocked'` moves to `'pending'` and records its `token`. `REQUEST` while `'pending'` or `'locked'` is a no-op (idempotent), so a double click before the first `pointerlockchange` cannot double-request. The native `requestPointerLock()` is not called by the reducer; the gate calls it synchronously in the originating click handler (below), so the user-activation requirement holds.
- `LOCK_CHANGE { lockedToTarget: true, acceptable: true }` moves to `'locked'` from any state. Movement and look turn on only from this transition (R9.11): the gate computes `acceptable` and the reducer never assumes a grant is wanted.
- `LOCK_CHANGE { lockedToTarget: true, acceptable: false }` moves to `'unlocked'` (R9.12 late grant): the browser granted lock when the Game is no longer in the Room_Mode of the current Run and Phase. The gate reacts to this transition by calling `port.exit()`.
- `LOCK_CHANGE { lockedToTarget: false }` moves to `'unlocked'` from any state — how Esc, a window/tab switch or any browser-initiated release is observed (R9.7, R9.11; `Controls_Active` is exactly `state === 'locked'`).
- `LOCK_ERROR` moves any state to `'unlocked'` (R9.6: browser did not grant lock; show Click_To_Continue, no error text).
- `RELEASE` moves to `'unlocked'`; the gate calls `port.exit()` alongside dispatching it. Issued when an Overlay/Pause/Phase_Screen/transition appears (R9.4) or when `getPhase` leaves ACT1 (R1.2, R1.6).

**`acceptable` and the token (R9.12).** The gate computes `acceptable` at the moment the `pointerlockchange` is handled: `acceptable === true` iff the grant's `token` still equals the current `{ runId: getRunIdentity(state), phase: getPhase(state) }` **and** the Game is in Room_Mode now (Phase is ACT1, no Overlay open, `pauseOpen` false, `transitionPlaying` false). A grant that arrives while an Overlay/Pause/Phase_Screen/transition is shown, or after the Run or Phase changed since the request, is `acceptable: false` → `'unlocked'` + `port.exit()`. The token makes a grant whose request belongs to a stale Run/Phase recognisable even if the current mode momentarily looks like Room_Mode.

**Native port (`src/app`, DD-12).** `src/app` owns the only code that touches the Pointer Lock DOM API, as a small port: `request(target: Element)` (calls `target.requestPointerLock()`), `exit()` (calls `document.exitPointerLock()` if `document.pointerLockElement` is non-null), and `lockedElement()` (returns `document.pointerLockElement`). Exactly one `pointerlockchange`/`pointerlockerror` listener pair is attached in a React **effect with a cleanup** that removes them (StrictMode-safe through the cleanup, not through module scope), feeding `channel.pointerLock.onLockChange(lockedToTarget)` / `.onLockError()`. The Lock_Target is the Canvas DOM node. `src/ui`'s Click_To_Continue button and every Overlay/Pause close control call `channel.pointerLock.request()` / `.release()` — thin wrappers that dispatch `REQUEST`/`RELEASE` and, for `request()`, call `port.request(target)` synchronously in the same click task — never touching `document` directly. This keeps the native call sites to `src/app` plus these wrappers, auditable against R9.3's exact list.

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

Each "Yes" row is one call site that invokes `channel.pointerLock.request()`; a boundary test (`src/interaction/pointerLock.clickSites.test.ts`) grep-checks that the native `requestPointerLock`/`exitPointerLock` appear in no file outside `src/app` (the port), that `channel.pointerLock.request()` is called only from the enumerated sites in this table, and that the reducer file contains no `document`/`requestPointerLock`/`exitPointerLock` token at all (DD-12), so a future click handler cannot silently start requesting lock and the reducer cannot regain a DOM dependency.

### HUD, targeting and the Interaction_Channel shape

```ts
// src/interaction/channel.ts
export type InteractionChannel = {
  readonly target: { subscribe(l: () => void): () => void; get(): ObjId | null; set(t: ObjId | null): void };
  readonly overlay: { subscribe(l: () => void): () => void; get(): OverlayKind | null; set(o: OverlayKind | null): void };
  // transitionPlaying: the §4 screen transition or a Scripted_Camera_Move is running; input is blocked (R6.5, R8.7).
  // Writer: the world code that plays the transition / scripted camera move.
  readonly transitionPlaying: { subscribe(l: () => void): () => void; get(): boolean; set(v: boolean): void };
  readonly pointerLock: {
    subscribe(l: () => void): () => void;
    get(): PointerLockState;
    request(): void;   // dispatch REQUEST(token) and call the src/app port.request(target) in the same click task
    release(): void;   // dispatch RELEASE and call the src/app port.exit()
    onLockChange(lockedToTarget: boolean): void; // called by the one listener pair in src/app; computes `acceptable`
    onLockError(): void;
  };
  readonly presentationContract: PresentationContract; // the read side; src/interaction/presentationContract.ts, Item 3, D-17
  readonly pause: PauseHandle;                         // open()/close() of pauseOpen, called by both specs (R29.3)
  // Registers a module's run-change cleanup (e.g. cancelPendingEffects). The reset itself is internal to
  // createInteractionChannel and is not a channel method, so World and UI cannot reset the contract (R29.7).
  onRunReset(cleanup: () => void): () => void;
};

// The pressure and step write handles. Held only by the Composition_Root, never put on the channel (R29.7).
// The bundle's ContractReset is in neither: createInteractionChannel keeps it.
export type ContractWriters = { pressure: PressureWriter; step: StepWriter };

// The open-Overlay field holds one of the five Object_Screens or the Notebook only (R29, paragraph under the
// Requirement 29 table). The Deduction_Board is shown from getPhase === 'ACT2' (R11.3), the Restart_Confirmation
// from getRestartConfirmation (R22.4) and the Pause_Menu from presentationContract.getPauseOpen() — none of them
// is an OverlayKind.
export type OverlayKind = 'OBJ_01' | 'WASTEBASKET' | 'CABINET' | 'LAPTOP' | 'PHONE' | 'NOTEBOOK';

export function createInteractionChannel(store: EngineStore): { channel: InteractionChannel; writers: ContractWriters };
```

**How each owner gets its write handles (R29.7).** `createInteractionChannel(store)` calls `createPresentationContract()` once and splits the bundle: `contract` becomes `channel.presentationContract` (the read side) and `pause` becomes `channel.pause` (the `PauseHandle` both specs call); `pressure` and `step` are returned in `writers`, outside the channel; `reset` (the `ContractReset`) stays inside `createInteractionChannel`, is never returned in `writers` and is never passed to World, UI or `rewind-and-debrief`. Only the Composition_Root holds `writers`. It passes `writers.pressure` to this spec's `FloodPressureSource` component (`src/ui/effects/FloodPressureSource.tsx`, ACT1/ACT2) and to `rewind-and-debrief`'s controller (ACT3), and `writers.step` only to that controller. It also passes `channel.pause` (the `PauseHandle`) to that controller, which hands it to its ACT3 screens. The `channel` that World and UI of both specs receive therefore carries no `pressure` or `step` write and no reset: readers get only read operations, and each writer only its own writes (R29.7).

Each sub-object is a tiny external store (`subscribe`/`get`), read with `useSyncExternalStore` exactly like the Engine_Store (R3.8). `createInteractionChannel` creates the one `PresentationContract` instance (DD-10), subscribes to the Engine_Store once and runs its internal run-change reset whenever `getRunIdentity` changes (R3.5, R3.10): it clears `target`, closes `overlay`, sets `transitionPlaying` false, releases Pointer_Lock, calls `reset.resetForNewRun(newRunId)` on the `ContractReset` it kept (R29.4), and runs every cleanup registered through `channel.onRunReset`. This is the single place that reacts to a Run change for every piece of display-only state this spec owns, so no component needs its own run-change `useEffect`.

**The Pause_Menu stacks on the Top_Layer above an open Overlay** (R11.4): opening it does not clear `overlay`; closing it returns to that same Overlay and restores the keyboard focus held before it opened. `pauseOpen` lives on the contract, not in `overlay`, precisely so the two can be shown at once.

**One pure input gate.** `inputGate(phase, overlay, pauseOpen, restartConfirmation, transitionPlaying)` in `src/interaction/inputGate.ts` returns, as data, what keyboard and mouse input is live: room controls (WASD/mouse-look/E/Tab/Q/H), Overlay-local keys, or none. It is the single rule both the world key handling and the UI key router read, so "an Overlay blocks room controls" (R11.5) and "input is blocked during a transition" (R6.5, R8.7) are decided in one place and property-tested without a DOM. Room controls are live only when `phase === 'ACT1'` (or ACT2 for Q/H/Tab per R11.3/R13), no Overlay is open, `pauseOpen` is false, `restartConfirmation` is false and `transitionPlaying` is false.

**Targeting.** `src/world/Targeting.tsx` runs the raycast in a `useFrame` callback, writes `channel.target.set(...)` only on change (so unrelated frames trigger no re-render), and clears it whenever Pointer_Lock state leaves `'locked'` (R10.1). It casts one ray from the screen center through the Camera, checks every Interaction_Point's volume (a sphere of radius `INTERACTION_RADIUS` = 0.40 m at its anchor from `layout.ts`) for both distance ≤ `INTERACTION_RANGE` (2.0 m, measured to the nearest point of the volume) and no geometry between the Camera and that point (a second raycast against the **Occluder_Set** — wall planes, floor, the desk top slab and legs, the cabinet and the shelf, kept as separate meshes, **not** the single Desk collision box — keeping only the first hit); the nearest qualifying point wins (R10.1). Splitting the Occluder_Set from the walk Collision_Set is what lets a ray reach OBJ_02 under the desk between the legs without the full Desk box blocking it (DD-15). `src/ui/hud/LabelBar.tsx` reads `channel.target` and, while non-null, shows `[<objectNameKey> • E: <actionKey>]` from a fixed local table (UI_Text_Keys, not Engine Selectors — object names and E-actions are never run facts).

**E key dispatch table** (R10.4, matches the requirements' own table):

| Target | Action dispatched | Overlay opened |
|---|---|---|
| OBJ_01 | `openObj01Closeup()` | `'OBJ_01'` |
| OBJ_02 | none | `'WASTEBASKET'` |
| OBJ_03 | `examineObj03()` | `'CABINET'` |
| OBJ_04 | none | `'LAPTOP'` |
| OBJ_05 | `openPhone()` | `'PHONE'` |
| OBJ_06 | `openDeductionBoard()` | *(no local Overlay; `getPhase` becomes ACT2, which routes to the board screen directly — see "Deduction_Board")* |

A single key router, `src/ui/useRoomKeys.ts`, wires E (`KeyboardEvent.code === 'KeyE'`) to this table and Tab/Q/H/Esc to their handlers (DD-11). It is **one** `window` `keydown` listener attached in an effect with cleanup (replacing the former separate `src/world/useInteract.ts` and `src/ui/useGlobalKeys.ts`). It reads `inputGate(...)` to decide whether a key is a live room control, an Overlay-local key or ignored, then: E (room controls live and `channel.target !== null`) dispatches the table's Action and sets `overlay` (R10.4, R10.5); Tab opens/closes the Notebook (R13); Q dispatches `openDeductionBoard()` (R20.1); H dispatches `requestHint()` (R21.1); Esc closes the open Overlay (R11.1) or, with the Restart_Confirmation shown, cancels it (R11.8). Because it lives in `src/ui` it reads the channel and dispatches Actions without importing `src/world`.

## Components and Interfaces

### Engine surface used (exact names from `src/engine/index.ts`)

| Kind | Name | Used for |
|---|---|---|
| Selector | `getPhase` | routing every screen, gating controls, HUD visibility |
| Selector | `getCaseCatalog` | CASE_SELECT list |
| Selector | `getCaseStatus` | `CaseSelect`: on selecting an entry, branch exhaustively on `getCaseStatus(state, caseId)` over every `CaseStatus` member (`'UNLOCKED'`, `'LOCKED'`, `'COMING_SOON'`, read from `src/engine/catalog.ts`) plus `'UNAVAILABLE'`, dispatching `selectCase(caseId)` and reacting to the resulting notice/transition. The list itself comes from `getCaseCatalog` (DD-17) |
| Selector | `getComingSoonNotice` | Coming_Soon_Notice |
| Selector | `getRestartConfirmation` | Restart_Confirmation dialog |
| Selector | `isPhoneLocked` | phone lock screen; the lock screen shows iff `isPhoneLocked(state) === true` (the Selector returns `boolean \| 'UNAVAILABLE'`, and `'UNAVAILABLE'` is truthy, so the UI compares `=== true`, DD-17) |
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
| Dependency (CE-M8) | `getEvidenceMarks` | tab 2 anomalies, Officer_Findings, Leaflet_Read on reopen (R3.11, R15.5, R17.8, R17.9, R19.11). Case-engine Requirement 21, delivered by **case-engine/22** with checkpoint **case-engine/23**; shape `{ tab2Anomalies, officerFindings, leafletRead } | null` (`null` outside ACT1). **Not yet in `src/engine/index.ts`**; M2 tasks that need it are blocked on it (see "CE-M8 dependency") |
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
| `Scene.tsx` | `<Canvas>` and camera; mounts the shared `Room` geometry outside the scene slot (never remounted, ACT1–ACT4) and renders the slot child `App.tsx` picks by Phase. The ACT1/ACT2 slot content is `PresentProps` (`visible: true, lighting: 'present'`; the Present lights are part of it), `PlayerRig`, `Targeting`, `InteractionMarkers` and `SceneScares`; from the ACT3_Handoff the slot holds `rewind-and-debrief`'s `FlashbackDirector` (DD-13) | M1 |
| `PlayerRig.tsx` | Camera position/rotation state (a `ref`, not React state, updated in `useFrame`), movement integration, collision resolution | M1 |
| `PointerLockGate.tsx` | Reads `channel.pointerLock`, exposes the Canvas DOM node as the Lock_Target to the `src/app` port; the one `pointerlockchange`/`pointerlockerror` listener pair lives in `src/app` (DD-12) | M1 |
| `Targeting.tsx` | Raycast each frame against the Occluder_Set, writes `channel.target` | M1 |
| `room/layout.ts` | All anchors, box definitions, conventions and `DESK_ANCHOR` (see "Room blockout"); pure data, no React/Three import, so `rewind-and-debrief`'s Seat_View math can import it | M1 |
| `room/Room.tsx` | Box/plane meshes for walls, floor, door, Desk, chair, cabinet, shelf, window; exports the `PresentProps({ visible, lighting })` component (the Present-state dressing group: Present lights, toppled chair, torn passbook, red laptop text, face-down phone light, rain; the dressing itself is fixed inside the component, see "Room blockout") reused by `rewind-and-debrief` (DD-13); the Present dressing stays visible until `rewind-and-debrief` passes `visible: false` at the rewind `switch` step, in the dark | M1 (geometry, Spawn_Point view, Desk + OBJ_01), M2 (full Present dressing) |
| `room/InteractionMarkers.tsx` | Visible highlight on the current Target (outline or rim-light) | M1 |
| `collision.ts` | Pure `resolveMove(position, velocity, collisionSet): Vector2` — axis-separated AABB slide, clamped to contact | M1 |
| `scares/SceneScares.tsx` | Subscribes to `store.subscribeEvents`, plays SCARE_01/02/04's 3D parts (light flicker, lightning, darkening) once per `EventId`, drops events whose `id.runId !== getRunIdentity()` (R3.9) | M2 |
| `assets/CREDITS.md` | External asset source/license records (R7.5); empty while every asset is a primitive shape | M1 (file exists, states "no external assets yet") |

**Movement** (`PlayerRig.tsx` + `collision.ts`, R8.1–R8.6):

- Walking speed: **2.0 m/s** (within the required 1.5–2.5 m/s band; a `WALK_SPEED` constant in `layout.ts` so a design tweak is one line).
- Each frame, `useFrame((_, delta) => ...)` reads which of W/A/S/D (`KeyboardEvent.code`, so layout-independent per D-7) are held, builds a unit-length-or-zero horizontal direction vector in camera space (diagonals normalized, so diagonal speed equals straight speed, R8.2), scales by `WALK_SPEED * delta`, and calls `resolveMove`.
- `resolveMove` tries the full displacement; if the resulting AABB (a 0.3 m-radius circle approximated as a square for axis-separated resolution, matching R8.4's "body circle") overlaps the Room bounds or the Desk box, it re-tries the X-only and then the Z-only component separately, and a component that would overlap moves only until the body touches the face it meets, which is the standard axis-separated slide (D-9: a corner may still stop the Player, since both sub-moves can be blocked there — accepted by that decision). Clamping to contact keeps the stop point independent of the frame rate (R8.2): holding W from the Spawn_Point stops at camera z = −0.25 at 1/60 s and at 1/30 s, while dropping the blocked component would stop short, at z ≈ −0.233.
- Mouse look: `useFrame` also reads accumulated `mousemove` deltas (captured by a `pointermove` listener attached only while `pointerLock.get() === 'locked'`) and rotates the Camera's yaw freely and clamps pitch to ±85° (R8.3).
- Movement and look apply only while `pointerLock.get() === 'locked'` (R8.7, R8.1, R8.3); outside that state the frame callback still runs (for Scripted_Camera_Moves) but skips both key-reading and mouse-reading branches.
- `Controls_Active` ending for any reason (blur, Esc, Overlay open) is observed as a `'locked' → 'unlocked'` transition; `PlayerRig` clears its "held keys" set on that transition (via a `keyup`-equivalent reset) so a key released while unfocused cannot appear stuck held (R8.6).

**Scripted_Camera_Move** (R8.7, R7.3, R7.6, R6.5): a tiny tween helper `scriptedMove(from, to, durationMs, clockNowMs)` in `src/world/scriptedMove.ts`, pure and testable, driving the §4 transition and reused nowhere else in M1 (`rewind-and-debrief` has its own camera rig). While it runs, the world code sets `channel.transitionPlaying` true, so `inputGate` blocks movement, look and E (R6.5, R8.7) and no Pointer_Lock grant is `acceptable` (R9.12); it clears the flag when the move ends. The transition's elapsed time comes from `performance.now()` deltas read inside `src/app`/`src/world`, never inside `src/engine` (`tech.md`).

**One camera owner per phase (R7.6, D-10, DD-13).** A single rule `cameraOwner(phase)` decides who writes the camera each frame, so no frame has two writers: ACT1/ACT2 → this spec's `PlayerRig`; ACT3 → `rewind-and-debrief`'s `CameraRig`; ACT4 → neither (the still Seat_View pose is held). The one `<Canvas>` and Room geometry stay mounted from ACT1 through ACT4 (no remount at ACT2→ACT3), so the camera ref survives across the handoff and `PlayerRig` simply stops writing when `cameraOwner` leaves it.

**Spawn and pose-keep (R7.3, R7.6, D-10):** `PlayerRig` subscribes to `getPhase`. On every `CASE_BRIEFING → ACT1` transition it sets the Camera to the fixed `SPAWN_POINT` from `layout.ts` (`{ x: -1.1, y: 1.6, z: 2.5, yawDeg: 180, pitchDeg: -38 }`, see "Room blockout"). On every `ACT2 → ACT1` transition it does nothing — the Camera ref already holds the position/rotation it had when `OPEN_DEDUCTION_BOARD` fired, because opening the board does not unmount `PlayerRig` (the Canvas and its tree stay mounted across ACT1/ACT2; only the Overlay layer changes), so the pose is kept (R7.6). A Run change (new `getRunIdentity`) resets the Camera to `SPAWN_POINT` regardless of Phase, via a cleanup `PlayerRig` registers through `channel.onRunReset`, run by the same run-change reset the Interaction_Channel triggers.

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
| `effects/HeartbeatPlayer.tsx`, `effects/pressurePlayback.ts` | The one heartbeat player (renders nothing, drives the `src/app` heartbeat audio port) and the pure `off`/`running`/`held` rule it shares with `RedBorder.tsx` (see "Light scares and Pressure_State") | M2 |
| `effects/FloodPressureSource.tsx` | This spec's ACT1/ACT2 `pressure` writer component, given the `PressureWriter` handle `writers.pressure` by the Composition_Root (DD-14) | M2 |
| `magnifier/ImageMagnifier.tsx` | Shared magnifier for laptop tab 2 and phone thread 2 | M2 |
| `useRoomKeys.ts` | The one key router (E/Tab/Q/H/Esc), one `window` `keydown` listener with cleanup, reads `inputGate` (DD-11) | M1 |
| `uiKeys.ts` | UI_Text_Key **id** constants (object names, E-action labels, button labels); the VI/EN values live in `src/locales/ui.vi.ts`/`ui.en.ts` and are read through `t()` (DD-16) | M1 |

**M1 scope note.** The requirements' own M1 milestone (table at the end of `requirements.md`) is narrower than "every file above fully built"; this design's M1 column lists only the fraction of each file needed for the exact M1 path (menu Start button dispatch, briefing Accept, Room with Desk+OBJ_01, OBJ_01 close-up, HUD counter/crosshair/Clue_Notice, Click_To_Continue). Language/Reduce effects controls, the full HUD, OBJ_02–06 and Pause_Menu are M2 per the requirements' table and are listed above at the milestone the requirements assign them.

**Reading state.** Every component uses two tiny hooks: `useEngineState()` over `store.subscribe`/`store.getState`, and `useChannel<T>(selector)` over the relevant Interaction_Channel sub-store's `subscribe`/`get`, both built on `useSyncExternalStore` (R3.8). Selector results that allocate (e.g. `getNotebook`'s array) are read with `useSyncExternalStoreWithSelector`-style memoization keyed on the state snapshot reference, matching `selectors.ts`'s own documented caller contract.

**Key routing and what Tab does (R11.5, R13, DD-11).** The one `src/ui/useRoomKeys.ts` router, mounted once in `App.tsx`'s ACT1/ACT2 branch, listens on `window` for `keydown` and reads `inputGate(...)`:

- **In Room_Mode** (no Overlay): Tab opens the Notebook and calls `preventDefault()` so browser focus navigation does not also act on that press (R13.1); Q dispatches `openDeductionBoard()`; H dispatches `requestHint()`; E opens the Target's Object_Screen (R10.4). Auto-repeat events of the opening Tab press are treated as part of that press (R13.5).
- **While the Notebook is open:** Tab closes the Notebook (R13.4) and calls `preventDefault()`; Esc and X also close it (R13.4). No other room control acts (R11.5).
- **While any other Object_Screen is open:** the router intercepts no key except Esc (close, R11.1) and H on the Deduction_Board (R21.1). Tab is **not** intercepted — it performs normal browser focus traversal inside the open Overlay, which is what R19.13 needs for the phone screen's focus order; it never acts as a room control and never closes the Object_Screen (R11.5). W/A/S/D/E/Q are ignored as room controls (R11.5).

The Notebook's open/closed state is local to the channel (`overlay === 'NOTEBOOK'`), not an Engine flag; Q/H dispatch Engine Actions. This resolves the earlier text, which said Tab was `preventDefault`'d for every open Overlay: Tab is only intercepted in Room_Mode (to open the Notebook) and while the Notebook is open (to close it); for any other Object_Screen it is left to the browser's focus traversal, matching R11.5's "ignore ... as room controls" and R19.13.

### `src/interaction`

`channel.ts`, `pointerLock.ts` and `inputGate.ts` are specified above. Two more files:

**`presentationContract.ts` — the one Presentation_Contract (DD-10, D-17, Requirement 29).** This is the type `rewind-and-debrief`'s `src/presentation` imports; it defines no second store. The Composition_Root creates one instance inside `createInteractionChannel`; there is no module-level singleton.

```ts
// src/interaction/presentationContract.ts
import type { Phase } from '../engine';

export type Tagged<T> = { runId: number; value: T };
export type PressureState = { on: false } | { on: true; periodMs: number };
export type SequenceKind = 'rewind' | 'beat1Result' | 'beat2' | 'beat3' | 'beat4' | 'consequence';
export type StepRef = { kind: SequenceKind; index: number; status: 'running' | 'held' | 'done' };

// The snapshot returned by getSnapshot keeps the same object identity (Object.is)
// between two field changes, for useSyncExternalStore (R29.7).
export type ContractSnapshot = {
  readonly pauseOpen: boolean;
  readonly pressure: Tagged<PressureState>;
  readonly presentationStep: Tagged<StepRef | null>;
};

export interface PresentationContract {
  subscribe(listener: () => void): () => void;
  getSnapshot(): ContractSnapshot;

  // Readers take the current Run_Identity and return the new-Run value when the
  // stored tag differs (R29.6). getStep reads null for a new Run; the ACT4 "none"
  // is applied by rewind-and-debrief's readStep(state, contract), which returns null
  // whenever getPhase is not ACT3. A `done` value tagged with the current Run and
  // sequence is kept so a remount resumes the right screen (R29.2, Item 4).
  getPauseOpen(): boolean;
  getPressure(currentRunId: number): PressureState;   // off when the tag !== currentRunId
  getStep(currentRunId: number): StepRef | null;      // null when the tag !== currentRunId
  // Read operations only: no write and no reset on this side (R29.7).
}

// Separate per-owner write handles (R29.7: each writer gets only its own writes).
export interface PauseHandle { open(): void; close(): void; }                        // Shared_Pause_Component + RD screens (R29.3)
export interface PressureWriter { set(runId: number, value: PressureState): void; }  // this spec in ACT1/ACT2, RD in ACT3
export interface StepWriter { set(runId: number, value: StepRef | null): void; }     // RD only
// The Run-change reset (R29.4). Held only by createInteractionChannel: never put on the channel,
// never returned in writers, never passed to World, UI or RD (R29.7).
export interface ContractReset { resetForNewRun(newRunId: number): void; }

export type PresentationContractBundle = {
  contract: PresentationContract; // the read side injected into both specs' World and UI and RD's controller
  pause: PauseHandle;
  pressure: PressureWriter;
  step: StepWriter;
  reset: ContractReset;           // kept inside createInteractionChannel only
};

export function createPresentationContract(): PresentationContractBundle;
```

There is no `elapsedMs` on the contract (R29.8): the elapsed ACT3 presentation time stays inside `rewind-and-debrief`'s own controller. `SequenceKind` and `StepRef` are taken verbatim from `rewind-and-debrief`'s design so that spec imports them unchanged. `createInteractionChannel(store)` puts `contract` on `channel.presentationContract` and `pause` on `channel.pause` (this spec's `PauseMenu` and `rewind-and-debrief`'s ACT3 screens open/close it), and returns `pressure` and `step` in `writers`, which only the Composition_Root holds: `writers.pressure` goes to this spec's `FloodPressureSource` component (ACT1/ACT2, DD-14) and to `rewind-and-debrief`'s controller (ACT3), `writers.step` only to that controller (see "How each owner gets its write handles"). `createInteractionChannel` keeps the bundle's `reset` and calls `reset.resetForNewRun(newRunId)` on a Run change (R29.4), which re-tags `pressure` to `off` and `presentationStep` to `null` for the new Run; no other code holds that handle.

**`targetGeometry.ts`:** pure distance/visibility math shared by `Targeting.tsx` and its unit tests (`distanceTo`, `hasLineOfSight` given a list of AABBs), kept here rather than `src/world` so the geometry example test and property tests run in Node without a Canvas (M1, DD-15).

### `src/app`

- `compose.ts` (edit): after `createEngine`/`createStore`, calls `const { channel, writers } = createInteractionChannel(store)` — which creates the one `PresentationContract` inside it (DD-10) — and returns `{ ok: true, store, channel, world: { store, channel }, ui: { store, channel, pressureWriter: writers.pressure }, presentation }`; inside `ui`, `pressureWriter` is passed only to `FloodPressureSource`. `writers` itself is not returned, and the `ContractReset` never leaves `createInteractionChannel`. `rewind-and-debrief`'s `presentation.ts` is called from here too, after the channel exists, and its controller is handed `channel.presentationContract`, `channel.pause` (the `PauseHandle`, which the controller hands to its ACT3 screens), `writers.pressure` and `writers.step` rather than building a second contract; no other code receives `writers.step`. This spec's edit adds the channel-creation line, `rewind-and-debrief`'s edit adds the controller line, both reviewed together per `AGENTS.md`. `compose.ts` and `App.tsx` are owned by the toolchain integration task (DD-18).
- `App.tsx` (edit): replaces `OkScreen`'s body with the five-layer stack above. START_MENU/CASE_SELECT/CASE_BRIEFING show only their Phase_Screen with no Canvas (the Room need not exist before ACT1, keeping first paint light). The **one `<Canvas>` mounts at ACT1 and stays mounted through ACT4 with no remount** (DD-13); `App.tsx` chooses the content of the scene slot inside it (this spec's ACT1/ACT2 slot content listed under `Scene.tsx`; `rewind-and-debrief`'s `FlashbackDirector` from the ACT3_Handoff on), while the shared Room geometry stays outside the slot, and which DOM layers are shown. ACT1/ACT2 show this spec's HUD/Overlay/Top_Layer; ACT3 shows `rewind-and-debrief`'s screens with only this spec's Top_Layer (the Shared_Pause_Component) still available; ACT4 shows the Debrief_Screen above the canvas layer with no interactive Room. The Effect_Layer, with the one `RedBorder` and `HeartbeatPlayer`, stays mounted from ACT1 through ACT4 outside the phase switch, so the same instances render `pressure` in ACT3. The phase switch is a plain conditional, not a shared base component, so each spec's render stays in its own files.
- `pointerLockPort.ts` + a `<DomPorts>` effect component (new): `pointerLockPort.ts` holds `request(target)`, `exit()`, `lockedElement()` (the only native Pointer Lock calls, DD-12). `<DomPorts>`, mounted once by `App.tsx`, attaches the one `pointerlockchange`/`pointerlockerror` listener pair on `document` in a `useEffect` **with a cleanup that removes them**, wired to `channel.pointerLock.onLockChange`/`.onLockError`; and the one first-gesture listener that unlocks audio playback (R4.6), also in an effect with cleanup. Cleanup (not module scope) is what makes this StrictMode-safe: StrictMode mounts, cleans up, and remounts, so a cleaned-up listener is never left doubled.
- `heartbeatAudio.ts` (new, M2): builds the `HeartbeatAudio` port that `src/ui/effects/HeartbeatPlayer.tsx` drives (Web Audio, started only after the first Player gesture, R4.6; a silent port until the M2 audio task). `App.tsx` passes it to `HeartbeatPlayer`; it is the only heartbeat audio in the Game.
- `src/main.tsx` (edit): sets `document.documentElement.lang` from `getPreferences(store.getState()).language.toLowerCase()` once at mount and re-applies it inside a `store.subscribe` callback (R25.5); no Engine change needed since `getPreferences` already exists.

### Room blockout (numbers, DD-15)

All in `src/world/room/layout.ts`, meters, Y-up, origin at the Room's floor center.

**Conventions (fixed here so the geometry test and the camera agree).**

- **Axes:** +X right, +Y up, −Z toward the Desk. The door is on the +Z wall behind the spawn.
- **Yaw** ψ is rotation about +Y with horizontal heading `h(ψ) = (sin ψ, 0, cos ψ)`: ψ = 0° faces +Z (the door), ψ = 180° faces −Z (the Desk), ψ = 90° faces +X. **Pitch** φ is the angle above horizontal, positive up, negative down. The forward unit vector is `f(ψ, φ) = (cos φ · sin ψ, sin φ, cos φ · cos ψ)`.
- **Spawn pitch** is −38° (looking down 38°), chosen below so holding W targets OBJ_01.
- **Vertical FOV** 60°; **aspect** at 1280×720 is 16:9 = 1.7778, so horizontal FOV = 2·atan(tan(30°)·1.7778) = 91.5°. At spawn the view spans pitch −68°…−8° vertically.

```ts
export const ROOM_BOUNDS = { minX: -2.5, maxX: 2.5, minZ: -3.0, maxZ: 3.0 }; // 5 m x 6 m (R7.1's "about 5 m x 6 m")
export const ROOM_HEIGHT = 2.6;
export const EYE_HEIGHT = 1.6;
export const FOV_VERTICAL_DEG = 60;
export const ASPECT_16_9 = 16 / 9; // the 1280x720 viewport (R24.1, R27.1)

export const DOOR = { x: 0, z: 3.0, width: 1.0 }; // on the +Z wall, behind the spawn

export const DESK = {
  // One collision box; two zones split along X; OBJ_02 underneath (D-1). 1.4 m wide, 0.8 m deep, 0.74 m tall.
  box: { minX: -1.8, maxX: -0.4, minZ: -1.35, maxZ: -0.55, minY: 0, maxY: 0.74 },
  notebookZone: { minX: -1.8, maxX: -1.0, minZ: -1.35, maxZ: -0.55 }, // "Main desk" / "Mặt bàn chính" (holds OBJ_01)
  laptopZone: { minX: -1.0, maxX: -0.4, minZ: -1.35, maxZ: -0.55 },   // "Work desk" / "Bàn làm việc" (holds OBJ_04)
};
export const DESK_ANCHOR = { x: -1.1, y: 0.74, z: -0.95 }; // top surface, over the walk line; exported for rewind-and-debrief (DD-13)

export const CHAIR = { x: -0.5, z: -0.1, facingDeg: 160 }; // toppled to one side in the Present state (not a collider)

export const CABINET = { x: 1.9, z: -2.3 };
export const SHELF = { x: -0.25, z: -0.95 }; // phone's side shelf at the Desk's +X end
export const WALL_PHOTO = { x: -2.5, y: 1.5, z: -1.0 }; // OBJ_06, on the -X wall

// Just inside the door, aligned in X with OBJ_01 so a straight -Z walk aims at it (R10.6).
export const SPAWN_POINT = { x: -1.1, y: EYE_HEIGHT, z: 2.5, yawDeg: 180, pitchDeg: -38 };

export const OBJ_ANCHORS = {
  OBJ_01: { x: -1.1, y: 0.82, z: -1.15 },  // Notebook_Zone, on the desk top, on the x=-1.1 walk line
  OBJ_02: { x: -1.1, y: 0.12, z: -0.95 },  // under the Desk
  OBJ_03: { x: 1.9, y: 1.0, z: -2.26 },    // on the cabinet (front face toward room center)
  OBJ_04: { x: -0.65, y: 0.80, z: -0.95 }, // Laptop_Zone, x offset 0.45 m off the walk line (not targeted en route)
  OBJ_05: { x: -0.2, y: 0.84, z: -0.95 },  // side shelf at the Desk end, 0.4+ m off the x=-1.1 walk line
  OBJ_06: { x: -2.48, y: 1.5, z: -1.0 },   // -X wall
} as const;

export const WALK_SPEED = 2.0;        // m/s, within [1.5, 2.5]
export const INTERACTION_RANGE = 2.0; // m, to the nearest point of a hit volume
export const INTERACTION_RADIUS = 0.40; // m, per-point hit sphere
export const PLAYER_RADIUS = 0.3;     // m, body circle for the walk Collision_Set
```

**The R10.6 scripted walk, worked out.** Spawn camera `C0 = (−1.1, 1.6, 2.5)`, yaw 180° (heading `(0,0,−1)`, pure −Z), pitch −38°, so the fixed forward ray is `d = f(180°, −38°) = (0, −sin38°, −cos38°) = (0, −0.6157, −0.7880)`. Holding W with no mouse keeps x = −1.1 and decreases z. The walk Collision_Set is the Room bounds plus the one Desk box; the Desk spans x ∈ [−1.8, −0.4], and x = −1.1 is inside that span, so the Desk stops the Player. The body circle (radius 0.30) meets the Desk's near face (`maxZ = −0.55`) when the camera reaches **z = −0.55 + 0.30 = −0.25**. Stop pose `C = (−1.1, 1.6, −0.25)`.

- **OBJ_01** is at `P = (−1.1, 0.82, −1.15)`. Vector `C→P = (0, −0.78, −0.90)`. **Distance** `|C→P| = √(0.78² + 0.90²) = √1.4184 = 1.191 m ≤ INTERACTION_RANGE` (2.0). ✔
- **Perpendicular ray distance.** Projection `(C→P)·d = (−0.78)(−0.6157) + (−0.90)(−0.7880) = 0.4802 + 0.7092 = 1.1894` (positive, so OBJ_01 is ahead). Closest point on the ray `C + 1.1894·d = (−1.1, 0.8677, −1.1873)`. Perpendicular offset `P − that = (0, −0.0477, 0.0373)`, magnitude `√(0.0477² + 0.0373²) = 0.0605 m`. This is far below `INTERACTION_RADIUS` (0.40), so the centre ray lands inside OBJ_01's hit sphere at the stop. ✔ (The exact aim pitch would be atan(0.78/0.90) = 40.9°; the spawn −38° is close enough that the 0.40 sphere is hit.)
- **Line of sight.** The ray clears the Desk's near top edge: at z = −0.55 the ray is at y = 1.3656 (well above the desk top 0.74), so the desk top slab does not occlude an object resting on it. ✔
- **Not another object.** OBJ_04 sits at x = −0.65, 0.45 m off the x = −1.1 walk line; 0.45 > 0.40, so the straight-walk ray never enters OBJ_04's hit sphere, and OBJ_01 is the unique Target at the stop. ✔ Once IR-M2 places OBJ_02, the same ray also passes through OBJ_02's hit sphere under the desk: for camera z from 0.93 down to 0.50 (14 frames at 1/60 s) OBJ_02 is the Target, and the segment to it passes under the top slab (y 0.43–0.53 at z = −0.55). R10.6 asks only for OBJ_01 at the stop, so the walk test allows `null`, OBJ_02 or OBJ_01 on the way, and the E2E holds W until `data-camera` stops changing before it presses E.

**DESK_ANCHOR** `(−1.1, 0.74, −0.95)` is the desk-top centre over the walk line, with OBJ_02 directly underneath (D-1), giving `rewind-and-debrief`'s Beat framings one stable point to offset from. It stays a plain `{ x, y, z }` in `layout.ts`, with no React or Three type.

**`PresentProps` (exported from `room/Room.tsx`, DD-13).** The Present-state dressing group takes two props and nothing else; the dressing itself (Present lights, toppled chair, torn passbook, red laptop text, face-down phone, rain) is fixed inside the component.

```ts
export type PresentPropsProps = {
  visible: boolean;              // false hides the whole dressing group, its lights included
  lighting: 'present' | 'dark';  // 'dark' turns the Present lights out
};
export function PresentProps(props: PresentPropsProps): JSX.Element | null;
```

| Who renders it | When | Props |
|---|---|---|
| This spec (`Scene.tsx` slot content) | ACT1, ACT2 | `visible: true, lighting: 'present'` |
| `rewind-and-debrief` (`FlashbackDirector`) | ACT3, from the first frame until the rewind `cut` step | `visible: true, lighting: 'present'` |
| `rewind-and-debrief` | from `cut` until `switch` | `visible: true, lighting: 'dark'` |
| `rewind-and-debrief` | from `switch` on | `visible: false` (or unmounted; same frame) |

When `lighting` becomes `'dark'` the Present lights go out in that frame, or, while `getPreferences(state).reduceEffects` is on, fade out over 600 ms (at least 0.5 s, RD-R18.2). The fade advances by `useFrame` delta only while `channel.presentationContract.getPauseOpen()` is false, so it holds with the rest of the rewind (RD-R5.3), and it ends before `switch` (1600 ms). `PresentProps` reads no `presentationClock` and no `presentationStep`.

**Collision_Set vs Occluder_Set (DD-15).** The walk Collision_Set is only the Room bounds and the one Desk box (tech.md). The targeting Occluder_Set is the render meshes — wall planes, floor, the desk **top slab and the four legs** (not the single box), the cabinet and the shelf — so a ray can reach OBJ_02 under the desk between the legs. Each of the six Interaction_Points has at least one reachable, aimable pose, checked by the layout test. The test reaches each pose by walking the listed legs from the Spawn_Point through `walkDisplacement` and `resolveMove` (face the leg's yaw, hold W for the leg's length), never by placing the Camera at the listed position, and then sets the listed yaw and pitch:

| Point | Reachable pose (camera) and walk from the Spawn_Point | Aim | Note |
|---|---|---|---|
| OBJ_01 | the R10.6 stop `(−1.1, 1.6, −0.25)`, yaw 180°, pitch −38°; walk: yaw 180° until the Desk stops the Player | perpendicular 0.06 m, dist 1.19 m | worked out above |
| OBJ_02 | `(−1.1, 1.6, 0.30)`, yaw 180°, pitch ≈ −55°; walk: yaw 180° 2.2 m | dist ≈ 1.94 m; ray passes under the top slab (y ≈ 0.59 at z = −0.55) between the legs | occluder split needed |
| OBJ_03 | `(1.0, 1.6, −2.3)`, yaw 90° (+X), pitch −34°; walk: yaw 90° 2.1 m, then yaw 180° 4.8 m | anchor 0.9 m across and 0.6 m below the eye: dist 1.08 m, exact aim yaw 87.5°, pitch −33.7°; perpendicular 0.04 m at yaw 90°, pitch −34° | a pitch above −12° misses the 0.40 m sphere |
| OBJ_04 | `(−0.65, 1.6, 0.0)`, yaw 180°, pitch ≈ −33°; walk: yaw 90° 0.45 m, then yaw 180° 2.5 m | laptop-zone surface, x aligned | |
| OBJ_05 | `(0.5, 1.6, −0.3)`, yaw 227°, pitch −38.5°; walk: yaw 90° 1.6 m, then yaw 180° 2.8 m | phone 0.7 m to the left, 0.65 m ahead and 0.76 m below the eye: exact aim yaw 227.1°, pitch −38.5°, dist 1.22 m; perpendicular 0.002 m at yaw 227°, pitch −38.5° | hit only for pitch between about −57.6° and −19.4°; a level look misses (perpendicular 0.76 m) |
| OBJ_06 | the R10.6 stop `(−1.1, 1.6, −0.25)`, yaw 241.5°, pitch −3.6°; walk: as OBJ_01, then turn | photo 1.57 m away (1.17 m to the sphere); perpendicular 0.001 m; the segment stays at y ≥ 1.5, above the desk | the earlier pose `(−1.8, 1.6, −1.0)` is not reachable: at z = −1.0 the body circle (0.30 m) clears the Desk (minX −1.8) and the wall (−2.5) only for x ∈ [−2.2, −2.1], a 0.1 m strip; the R10.6 stop is a pose every Player already reaches |

The M1 layout builds only the Room blockout, door, Desk, chair and OBJ_01; OBJ_02–OBJ_06 props arrive in M2/M3 (DD-19), but their anchors and reachable poses are fixed here so the layout test can assert all six from the start.

**Scope note on R7.3 "in view at spawn".** M1 only needs the **Desk and OBJ_01** in view at spawn (the M1 milestone row scopes R7.3 to "Desk and OBJ_01 in view", and instruction F), which the −38° pitch satisfies (both lie on the −Z centre line, within the −68°…−8° vertical span). The **full** R7.3 also wants the red laptop screen and the phone in view: the laptop (OBJ_04, on the desk) is in view. A phone on the +X wall at `(2.16, 1.05, 0.4)` would lie ~57° off the forward axis, outside the 91.5° horizontal FOV at spawn. Task 9.1 placed OBJ_05 at the **desk end** instead (§6 names OBJ_05 "Side shelf / desk end"), at `(−0.2, 0.84, −0.95)` on the shelf at `SHELF = (−0.25, −0.95)`, so the face-down phone falls inside the spawn framing; the layout test asserts it. The project owner approved keeping this position.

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

`presentationContract.pressure` is `Tagged<PressureState>` (`{ on: false } | { on: true; periodMs: number }`, DD-10). This spec's writer is **`FloodPressureSource`** (`src/ui/effects/FloodPressureSource.tsx`), a component that writes through the `PressureWriter` handle `writers.pressure`, which the Composition_Root passes to it — UI-side on purpose (DD-14), because the trigger depends on which phone thread is on screen, and the Engine does **not** record that (the thread choice is UI-local; `getThread2View` has `floodVisible` but no "which thread is shown" field). The writer sets, on each render:

- **ACT1:** `pressure` on (`periodMs` = `FLOOD_HEARTBEAT_MS`, 600 ms, a tunable constant) **exactly while the Phone Object_Screen is open, its thread-2 tab is the one shown (UI-local state), and `getThread2View(state).floodVisible === true`**; off in the same render in which the phone screen closes, the thread tab switches away, or Close_Verify ends the flood (`floodVisible` goes false). There is no SCARE_04-driven pressure: the former "on at SCARE_04 delivery / off when the phone closes after ENDED" rule is removed. SCARE_04's own room darkening and the 3 s door knock stay event-driven in `SceneScares` (R23.4), unrelated to `pressure`.
- **ACT2:** off.
- **ACT2 → ACT3:** this spec sets `pressure` off before `rewind-and-debrief` writes anything (R29.5, R1.9); from ACT3 on, `rewind-and-debrief` is the `pressure` writer.

**One red-border renderer and one heartbeat player for every Phase (R23.11, D-14).** `src/ui/effects/RedBorder.tsx` and `src/ui/effects/HeartbeatPlayer.tsx` are mounted once by `EffectLayer.tsx`, which stays mounted from ACT1 through ACT4. Both read `channel.presentationContract.getPressure(getRunIdentity())` and `getPauseOpen()` **in every Phase**: they render the same value whether this spec (ACT1/ACT2) or `rewind-and-debrief` (ACT3) wrote it, so the border and the heartbeat start, pulse and stop together. Neither reads `trap`, `floodVisible` or any Engine field other than `getRunIdentity` and `getPreferences`. `rewind-and-debrief` adds no second heartbeat renderer, no heartbeat cue and no border of its own; in ACT3 it only writes `pressure` (its DD-16).

`HeartbeatPlayer` renders nothing. It drives the `HeartbeatAudio` port that `src/app/heartbeatAudio.ts` builds, and both effects take their state from one pure rule:

```ts
// src/ui/effects/HeartbeatPlayer.tsx
export interface HeartbeatAudio {
  start(periodMs: number): void; // loop from the first beat
  pause(): void;                 // hold at the playback position
  resume(): void;                // continue from the held position
  stop(): void;
}

// src/ui/effects/pressurePlayback.ts
export type PressurePlayback = 'off' | 'running' | 'held';
// 'off' while pressure is off; 'held' while pressure is on and pauseOpen is true; else 'running'.
export function pressurePlayback(pressure: PressureState, pauseOpen: boolean): PressurePlayback;
```

**Pause hold, the same in every Phase.** While `pauseOpen` is true and `pressure` is on, the heartbeat player pauses the heartbeat at its playback position (`pause()`) and the red border holds its pulse phase (its CSS pulse animation gets `animation-play-state: paused`). When `pauseOpen` becomes false both continue from the held position (`resume()`, `running`), so they stay on the same beat. In ACT3 (`getPhase` returns ACT3) this is the rule `rewind-and-debrief` needs for RD-R5.3, RD-R9.12 and RD-R9.13; in ACT1 it applies while the Pause_Menu is open over the phone during the TRAP_01 flood. `pressure` itself does not change on a pause: neither spec writes it when the pause opens or closes, and `FloodPressureSource` keeps it on under the Pause_Menu because the phone Object_Screen stays open below (R11.4). A Restart confirmed while paused resets the contract (R29.4), so `pressure` reads off, the player calls `stop()` instead of `resume()` and the border is removed (R3.10). A new `periodMs` while on restarts the loop at the new rhythm; in play the period changes only across an off (ACT1 600 ms, ACT3 450 ms, `pressure` off at ACT2→ACT3).

Checked against this spec's requirements, nothing in R22 or R23 rules out the ACT1 hold. R22.2 and R22.7 need the Overlay below the Pause_Menu kept open at the same screen and step and shown with a changed Reduce effects value on the next render; a held border does both. R23.11 holds because the hold starts and stops nothing (`pressure` is unchanged) and both effects hold the same phase together. R23.10 applies a Reduce effects change made during the pause on the next render, so a held pulsing border turns steady at once. R19.4 asks for the heartbeat while thread 2 shows the flood. **Owner decision (2026-12-03, DD-20):** the Pause_Menu over the phone holds the heartbeat and the red border by the same hold rule as in every Phase, and this hold does not count as the heartbeat stopping; both resume at their held position on close.

**Steady border under Reduce effects.** While Reduce_Effects is on, the red border is steady whenever `pressure` is on, in every Phase: in ACT1 that is the TRAP_01 flood (R23.12), in ACT3 Beat 4 (RD-R18.4). It is rendered from the same `pressure` value, and the heartbeat sound is unchanged (R23.5, RD-R18.5).

Each Scare_Effect plays from exactly one `SCARE_0n` `EngineEvent`, identified by `EventId` (R23.7, R3.6): `SceneScares.tsx` and `ui/effects/*` both subscribe via `store.subscribeEvents`, keep a `Set<string>` of `` `${id.runId}:${id.seq}` `` already played, and drop any event whose `id.runId !== getRunIdentity(store.getState())` at the moment it is *acted on* (not just received), covering a delayed timer (e.g. SCARE_04's 3 s knock) that fires after a Restart (R3.7, R3.9). A Run change (R3.10) calls a shared `cancelPendingEffects()` registered by each effect module through `channel.onRunReset`, so every `setTimeout` started for a delayed part is cleared within the same synchronous callback — well inside the 100 ms bound.

**Reduce_Effects (R23.5, R23.10, R25.2, D-15).** Every effect component reads `getPreferences(state).reduceEffects` on each render and branches its own visual treatment (flicker → fade, shake → highlight, flash → tint) at the *same trigger moment and for the same sounds* either way; no component holds a cached "which variant" flag that would need a separate "apply immediately" code path — because the branch is computed fresh every render, toggling the preference already takes effect on the very next render with no extra wiring, satisfying R23.10 and R25.2/D-15 (language and effects apply live, keeping Overlay/Camera/focus untouched) for free.

### CE-M8 dependency (`getEvidenceMarks`)

Not present in `src/engine/index.ts` today (confirmed by `grep_search`). It is case-engine Requirement 21, delivered by **case-engine/22** with checkpoint **case-engine/23** (requirements "Dependencies on other specs"), and blocks M2 only, not M1. This design's M2 UI code that needs it (`Laptop.tsx`'s anomaly "already found" display, `Phone.tsx`'s Officer_Finding display, `Wastebasket.tsx`'s Leaflet_Read-on-reopen, per D-13's split between `getEvidenceMarks` and `getCollectedClues`) is written against its specified shape: `getEvidenceMarks(state)` returns `{ tab2Anomalies, officerFindings, leafletRead } | null` — fixed-order `SIX_FINGER`/`CERT_TEXT` and `INSIGNIA`/`NAMEPLATE`/`ACCOUNT` lists and a `leafletRead: boolean` in ACT1, `null` outside ACT1. Those three files are blocked on case-engine/22 landing; this design adds no workaround (no shadow copy of the marks in `src/interaction`) because the requirements name the Engine as sole owner of this state (R3.1, R3.2). If the landed shape differs, only the affected UI files change; `src/world` and `src/interaction` have no dependency on it.

### Locale and the `t()` helper (DD-16)

UI_Text_Keys live in two new dictionaries, `src/locales/ui.vi.ts` and `src/locales/ui.en.ts`, **separate** from the engine locale files `src/locales/vi.ts`/`en.ts`. The engine files' key sets are asserted exactly by `src/cases/case-01.test.ts` (`Object.keys(vi)` has length 118, `Object.keys(en)` 120, each equal to the Engine's Required_Key_Set); adding a UI key to them would break that test, so the UI keys stay in the separate `ui.*` files and that engine key-set test is not touched (DD-16).

One helper `t(language, key, vars?)` selects the `ui.vi`/`ui.en` dictionary by `language` (`'VI' | 'EN'` from `getPreferences(state).language`) and substitutes `{name}`-style placeholders from `vars`. It lives in `src/locales` (e.g. `src/locales/ui.ts`), so `src/ui` imports it along the allowed `ui → locales` edge and nothing new crosses the `tech.md` dependency direction; it does not import `src/engine` (the caller passes the language value). The same helper interpolates `getHudHeader().clueCounterKey` (`hud.clueCounter`, with `{found}`/`{total}`), which is an engine key but also a template.

Tests (`src/ui/locale.test.ts`, mirroring `src/cases`'s cross-reference test):

- `Object.keys(ui.vi)` equals `Object.keys(ui.en)` (the two UI key sets are identical).
- Every value in both is non-empty and free of `TODO`/`lorem ipsum` (R25.3).
- For each key, the set of `{...}` placeholders in the VI value equals the set in the EN value, and equals the `vars` the one call site passes (so `t()` never leaves a placeholder unfilled or fills an unknown one).
- The engine key-set test in `src/cases/case-01.test.ts` is unchanged.
- **R25.8 Desk-zone check is case-insensitive:** the test lower-cases both the locale value and the expected term before comparing, because the OQ-9 PIN hint uses "main desk" / "mặt bàn chính" in lower case mid-sentence while the zone label uses title case. The OQ-9 hint wording ("around the main desk" / "quanh mặt bàn chính") is applied by the script/locale content task of this spec's `tasks.md`, not by UI code; the R25.8 test only reads the resulting `src/locales` values.

## Data Models

Everything in this section is display-only state outside the Engine (R3.4); none of it duplicates a field the Engine already owns (collected clues, solved conclusions, the recorded Final_Choice, Preferences, Run_Identity stay exclusively in `EngineState`).

### Interaction_Channel fields (`src/interaction/channel.ts`)

| Field | Shape | Writer | Reset on Run change |
|---|---|---|---|
| `target` | `ObjId \| null` | `src/world/Targeting.tsx` | `null` |
| `overlay` | `OverlayKind \| null` (five Object_Screens or `NOTEBOOK` only) | `src/ui` Overlay open/close handlers (the board/restart/pause are **not** here) | `null` |
| `transitionPlaying` | `boolean` | `src/world` (the code playing the §4 transition / Scripted_Camera_Move) | `false` |
| `pointerLock` | `PointerLockState` (`'unlocked' \| 'pending' \| 'locked'`) | the pure `pointerLockReducer`, driven by the `src/app` `<DomPorts>` listener pair and the enumerated `src/ui`/`src/world` click handlers; the native calls are in the `src/app` port | `'unlocked'` (via `RELEASE`) |
| `presentationContract.pauseOpen` | `boolean` | `channel.pause` (the `PauseHandle`), called by `src/ui/pause/PauseMenu.tsx` (this spec) and the `rewind-and-debrief` ACT3 screens | `false` |
| `presentationContract.pressure` | `Tagged<PressureState>` | `writers.pressure` (the `PressureWriter`), held by the Composition_Root and passed to **`FloodPressureSource`** (`src/ui/effects/FloodPressureSource.tsx`, ACT1/ACT2, DD-14) and to `rewind-and-debrief`'s controller (ACT3); not on the channel | `off`, re-tagged to the new `runId` by the `ContractReset` |
| `presentationContract.presentationStep` | `Tagged<StepRef \| null>` | `writers.step` (the `StepWriter`), passed only to `rewind-and-debrief`'s controller (this spec never writes it); not on the channel | `null`, re-tagged to the new `runId` by the `ContractReset` |

The `ContractReset` (`resetForNewRun(newRunId)`) is part of the `PresentationContractBundle` but is held only by `createInteractionChannel`: it is not a `PresentationContract` operation, not on the channel, not in `writers`, and no writer in this table holds it (R29.4, R29.7).

### World display-only state (not on the channel; local to components)

| Name | Shape | Owner | Notes |
|---|---|---|---|
| Camera position/rotation | a mutable Three.js `Vector3`/quaternion held in a `ref`, not React state | `src/world/PlayerRig.tsx` | Updated in `useFrame`; read by `Targeting.tsx` for the raycast origin. Reset to `SPAWN_POINT` on `CASE_BRIEFING → ACT1` and on a Run change; kept across `ACT2 → ACT1` (R7.3, R7.6). |
| Held movement keys | `Set<string>` of `KeyboardEvent.code` values | `src/world/PlayerRig.tsx` | Cleared whenever Pointer_Lock leaves `'locked'` (R8.6). |
| Played `EventId`s | `Set<string>` (`` `${runId}:${seq}` ``) per effect module | `src/world/scares/*`, `src/ui/hud/ClueNotice.tsx` | Cleared on a Run change by each module's own `channel.onRunReset` registration (R3.6, R3.10). |
| Magnifier active flag | `boolean` | `src/ui/magnifier/ImageMagnifier.tsx`'s `useMagnifier` hook | Local to the mounted Object_Screen; not persisted across a close (R28.8). |

### Fixed data

- **Room layout constants** (`src/world/room/layout.ts`): `ROOM_BOUNDS`, `DESK`, `DESK_ANCHOR`, `CHAIR`, `CABINET`, `SHELF`, `WALL_PHOTO`, `SPAWN_POINT`, `OBJ_ANCHORS`, `WALK_SPEED`, `INTERACTION_RANGE`, `INTERACTION_RADIUS`, `PLAYER_RADIUS` — listed with values in "Room blockout" above.
- **E-key dispatch table** (`src/ui/useRoomKeys.ts`, DD-11): the six-row table in "HUD, targeting and the Interaction_Channel shape" above, mapping each `ObjId` to its Action constructor and `OverlayKind`.
- **UI_Text_Keys** (`src/ui/uiKeys.ts` holds the key **id** constants; the VI/EN **values** live in `src/locales/ui.vi.ts`/`ui.en.ts`, DD-16): object names and E-action labels for the Label_Bar, button labels, Object_Screen chrome text — anything the Engine's Selectors do not already return as a `TextKey`. Follows the existing dot-separated style (e.g. `ui.room.obj01.name`, `ui.room.obj01.action`) and is read through the `t(key, vars)` helper. These two locale files are separate from the engine locale files `src/locales/vi.ts`/`en.ts`, whose key sets are locked by `src/cases/case-01.test.ts` and must not change (DD-16). VI and EN wording is authored against the script per R25.4/R25.7 by the per-wave integration task (shared files, `AGENTS.md`).
- **Anomaly/finding hit rectangles** (`src/ui/magnifier/hitAreas.ts`): fixed `{ x, y, width, height }` rectangles per `anomaly`/`finding` id, in the Object_Screen's local coordinate space — UI layout data, not a game rule, since which pixels count as "the six-finger hand" is a drawing decision, not something the Engine could define.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — a formal statement about what the system should do. Properties bridge human-readable specifications and machine-verifiable guarantees.*

Prework (abbreviated; full reasoning carried in the session's prework tool call) marked as property-testable: frame-rate-independent movement and collision (R8.1, R8.2, R8.4), the pure pointer-lock reducer's transitions including the late-grant rule (R9.2–R9.12), Overlay-closes-lock / Overlay-open-blocks-input (R9.1, R9.4, R11.5), event/effect playback exactly once with stale-run discard (R3.6, R3.7, R3.9, R3.10), the Interaction_Channel's run-reset (R3.5), the Presentation_Contract's run-tag read-as-new-Run rule (R29.6, shared with `rewind-and-debrief`'s own Property 12 — this spec tests only the fields it writes), and Preference changes leaving progress untouched (R23.10, R25.2). Rendering content (HUD text, Object_Screen contents, button labels) is example-tested, not property-tested, because it does not vary over an interesting input space — it is a fixed mapping from Selector output to Text_Key, already covered by the Engine's own property tests for Selector correctness; duplicating that here would test rendering fidelity with unit examples, which the Testing Strategy below does.

Reflection removed two redundant candidates: a separate "collision never allows re-entry after one frame" property is subsumed by the stronger "collision never allows overlap at any point along any move sequence" (Property 1); a separate "Overlay open implies no lock" property is subsumed by Property 3's full state-machine characterization.

### Property 1: Movement never leaves the Room or enters the Desk

For all sequences of held-key sets and frame deltas (each delta in `(0, 100]` ms), for all initial positions outside the Collision_Set, applying `resolveMove` frame by frame never produces a position whose body circle (radius `PLAYER_RADIUS`) overlaps the Room bounds' exterior or the Desk box, and the total 2D distance moved over any time window `T` (summed over frames covering exactly `T`) is within a small, delta-step-count-dependent tolerance of `WALK_SPEED * T` when every frame's held-key set is the same non-diagonal direction with no collision contact.

**Validates: Requirements 8.1, 8.2, 8.4, 8.5**

### Property 2: Diagonal movement is not faster than straight movement

For all frame deltas and all two-key diagonal combinations (e.g. W+D) with no collision contact, the distance moved per unit time equals the distance moved per unit time holding one key alone, within floating-point tolerance.

**Validates: Requirements 8.2**

### Property 3: The pure pointer-lock reducer only reaches reachable states, and an unacceptable grant never locks

For all finite sequences of `PointerLockEvent`s starting from `'unlocked'`, the reducer never returns a value outside `{'unlocked','pending','locked'}`; `'locked'` is reached only after at least one `REQUEST` followed by a `LOCK_CHANGE{ lockedToTarget: true, acceptable: true }` with no intervening `LOCK_CHANGE{ lockedToTarget: false }`/`LOCK_ERROR`/`RELEASE`; a `LOCK_CHANGE{ lockedToTarget: true, acceptable: false }` (a late grant arriving outside the Room_Mode of the current Run and Phase) always yields `'unlocked'`; and a `RELEASE` or any `LOCK_CHANGE{ lockedToTarget: false }` from any state always yields `'unlocked'`.

**Validates: Requirements 9.2, 9.4, 9.6, 9.7, 9.11, 9.12, 1.2**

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
| `pointerlockchange` fires with an element other than the Lock_Target while `'pending'` or `'locked'` | Treated as `LOCK_CHANGE{ lockedToTarget: false }`: `'unlocked'`, Click_To_Continue shown (matches R9.11's "or none"). |
| A grant (`lockedToTarget: true`) arrives after an Overlay/Pause/Phase_Screen/transition opened, or after the Run or Phase changed since the request (R9.12) | The gate computes `acceptable: false` (token mismatch or not Room_Mode now); the reducer goes to `'unlocked'` and the gate calls `port.exit()` at once; no movement or look is enabled. Covered by example tests for a grant after an Overlay opened and after a Run/Phase change (DD-12). |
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

**Property tests** (fast-check + `@fast-check/vitest`, ≥100 runs each, `size: 'max'` for Action-sequence arbitraries per the project's own recorded fast-check behavior). Tagged `Feature: investigation-room, Property N: <title>`. Files: `src/world/collision.props.test.ts` (1, 2), `src/interaction/pointerLock.props.test.ts` (3), `src/interaction/inputGate.props.test.ts` or a `src/world`/`src/app` integration props file (4, reusing `src/engine/__fixtures__` state generators), `src/world/scares/events.props.test.ts` (5), `src/interaction/channel.props.test.ts` (6), `src/app/preferences.props.test.ts` (7, driving the real store).

**Unit and component tests (Vitest).** The locked Vitest major has no `test.environmentMatchGlobs`, so `src/engine`, `src/cases`, `src/interaction` (plain TS) and `src/presentation` (plain TS, owned by `rewind-and-debrief`) run in `node`, and `src/ui`, the `src/world` component tests and the `src/app` tests that render React (named `.test.tsx`) run in `jsdom`, via `test.projects` (or per-file `// @vitest-environment jsdom` docblocks), chosen at the toolchain task against the installed Vitest; the `include` widens to `.test.ts` and `.test.tsx` (DD-18).

- `collision.ts`: example tests for the Desk corner, a straight wall approach, and the documented D-9 corner-stick case.
- `pointerLock.ts`: example tests for each table row in "Exact click-to-request mapping," run against the pure reducer directly (not the DOM); plus two late-grant example tests (R9.12, DD-12): a `LOCK_CHANGE{ lockedToTarget: true, acceptable: false }` arriving after an Overlay opened, and one after a Run/Phase change, each asserting the result is `'unlocked'` and that the gate would call `port.exit()`; plus the grep-based call-site boundary test (no native lock call outside `src/app`, no `document` token in the reducer file).
- `inputGate.ts`: example/property tests that room controls are live only in the Room_Mode combination and blocked by any Overlay, `pauseOpen`, `restartConfirmation` or `transitionPlaying` (R6.5, R8.7, R11.5).
- `targetGeometry.ts` + `layout.ts`: a **pure geometry example test** (no Canvas) that starts at `SPAWN_POINT`, steps the fixed −38° ray forward in `WALK_SPEED·delta` frames through `resolveMove` until the Desk stops the Player, and asserts the Target sequence ends with OBJ_01 at the stop (the R10.6/R27.2 walk, DD-15); and a **layout test** that every one of the six Interaction_Points has at least one reachable, aimable pose from the table in "Room blockout", reached by walking that row's legs from `SPAWN_POINT` through `resolveMove` (within `INTERACTION_RANGE`, perpendicular ray distance ≤ `INTERACTION_RADIUS`, line of sight clear against the Occluder_Set), and that OBJ_02 under the desk is reachable only because the Occluder_Set excludes the full Desk box.
- HUD/Overlay components: component tests (Testing Library + jsdom) asserting each panel shows exactly the fields its Selector returns and no more; the OBJ_01 close-up shows the Clue_Notice once (R14.2) and not on reopen (R14.3); Deduction_Board shows the three feedback branches of R20.5 exactly once each, from mocked Selector return values (unit-level, not through the real store, to isolate the branch).
- Magnifier: `useMagnifier` example tests for each D-12 end condition (second press, M key, tab/thread switch, screen close).
- Heartbeat and red border: example tests of `pressurePlayback` for each `(pressure, pauseOpen)` pair, and `HeartbeatPlayer` + `RedBorder` with a fake `HeartbeatAudio` against the real store and channel: `pressure` on in ACT1 (thread-2 flood, written by `FloodPressureSource`) or ACT3 (a value written through `writers.pressure`), Pause opens → `pause()` and a paused border animation, Pause closes → `resume()`, a Restart confirmed while paused → `stop()` and no `resume()`, Reduce effects on → a steady border in both Phases with the same sound calls.
- Locale coverage: a test mirroring `src/cases`'s own cross-reference test, checking every `uiKeys.ts` constant has non-empty VI and EN text with no `TODO`/`lorem ipsum` (R25.3), and the Desk-zone naming consistency (R25.8) — this test's data comes from `src/locales`, owned by `case-engine`; this spec's test only reads it.
- Boundary test, `src/app/boundaries.test.ts`, in the style of `src/engine/boundary.test.ts`: `src/world` imports nothing from `src/ui`/`src/app`/`src/cases`/`src/locales`; `src/ui` imports nothing from `src/world`/`src/app`; `src/interaction` imports only `src/engine`.
- `eslint.config.js` addition enforcing the same boundary via `no-restricted-imports`, so `npm run lint` fails independent of the Vitest boundary test (R2.4).

**Playwright (`tests/e2e/`).**

Chromium at 1280×720, keyboard and mouse only, reading the DOM/title/canvas screenshots, never the Engine_Store (R27.1). Every journey runs against the **built `npm run preview`** of the Static_Build, not a dev server (R26.1, R27.1). DOM markers (`data-testid`, `data-*`) exist **only for observation**, never to drive the Game: the suite clicks and types like a Player and reads markers to assert, it never flips a marker to control behavior.

**Pointer Lock in CI is a task-time spike, not a settled decision (DD-18).** The first E2E task spikes whether `requestPointerLock()` is granted on the real GitHub Actions `ubuntu-latest` runner — comparing the new headless Chromium against headed Chromium run under `xvfb-run` — and records the result in that task before any Pointer-Lock-dependent journey is pinned to a mode. The config below provides both a headless project and a headed project so the spike can choose; Pointer-Lock-independent journeys (menu, case select, briefing, Coming_Soon_Notice) run headless regardless.

**One shared E2E helper module, used by both specs (DD-18).** `tests/e2e/helpers/journey.ts` exposes `playToRoom(page)` (menu → Start → Case #01 → Accept → regain Pointer_Lock in the Room) and `playToAct3Handoff(page)` (the full investigation through the Reconstruct press, ending at the observable ACT3_Handoff). Both `investigation-room`'s journeys and `rewind-and-debrief`'s journeys import these, so the path to each spec's start point is written once (R27.5, RD-R22.1).

- `playwright.config.ts` (proposed): `webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI }`, two projects (`chromium-headless` with `channel: 'chromium'`, `chromium-headed` with `headless: false`), `use: { viewport: { width: 1280, height: 720 } }`.
- The M1 journey (R27.2) and the Esc-close journey (R27.3) run in the Pointer-Lock-capable project the spike chose; they assert via `getByText`/`getByRole`/`getByTestId` on normal-play DOM (accessible names from UI_Text_Keys' rendered text, or a `data-testid` where no accessible name exists, e.g. the crosshair), never a store read.
- The full-investigation journey (R27.5) and the Reduce-effects journey (R27.7) run in that same Pointer-Lock project, since both walk and must hold Pointer_Lock.
- The TRAP_01-with-one-click journey (R27.11) runs in that project too (it unlocks the phone by walking to OBJ_01 first).
- VI/EN (R27.6), network recording (R27.8), focus-after-flood (R27.9) and the Overlay Esc/X matrix (R27.4, R27.10) run under whichever project each needs Pointer_Lock for; network recording itself is project-independent (a `page.on('request')` listener failing the test on a foreign origin).
- Separate spec files per the requirements' own split: `tests/e2e/m1-path.spec.ts` (R27.2, R27.3), `tests/e2e/full-investigation.spec.ts` (R27.5, ends at the observable ACT3_Handoff: Deduction_Board, Reconstruct_Action and HUD bottom bar absent from the DOM, no Pointer_Lock held — checked by DOM absence and `document.pointerLockElement === null` via `page.evaluate`, still DOM-only per R27.1's own allowance for reading "the DOM"), `tests/e2e/trap-one-click.spec.ts` (R27.11, starts fresh at START_MENU per that requirement's own wording), `tests/e2e/locales.spec.ts` (R27.6), `tests/e2e/reduce-effects.spec.ts` (R27.7), `tests/e2e/focus-safety.spec.ts` (R27.9), `tests/e2e/overlay-lock-matrix.spec.ts` (R27.4, R27.10), each wrapping its assertions with the shared network recorder (R27.8).

**Milestone exit checks (DD-19).** M1, in order: **first** the pure geometry example test and the layout test (no browser), **then** Pointer Lock in a real browser (the spike), then `collision.props.test.ts` (1, 2), `pointerLock.props.test.ts` (3) with the late-grant example tests, `m1-path.spec.ts`, plus `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build`. The M1 E2E path is: menu → briefing → room → hold W → Label names OBJ_01 → E → HUD `1/7` → Esc closes → click regains lock → E reopens with no second clue → X closes → can walk. M2: adds Properties 4–7, the magnifier/locale/`inputGate`/boundary unit tests, and `locales.spec.ts`, `reduce-effects.spec.ts`, `focus-safety.spec.ts`, `overlay-lock-matrix.spec.ts`, `trap-one-click.spec.ts`. M3: Deduction_Board and Reconstruct unit tests and `full-investigation.spec.ts` (moved out of M2, DD-19) passing end-to-end through the ACT3_Handoff.

## Milestones

Matches `requirements.md`'s own "Delivery milestones" table; this section only adds the file-level mapping.

| Milestone | This design's files | Requirements |
|---|---|---|
| M1 — First playable path (does **not** depend on case-engine/22, DD-19) | `src/interaction/{channel,pointerLock,inputGate,presentationContract,targetGeometry}.ts`; `src/world/{Scene,PlayerRig,PointerLockGate,Targeting,collision,scriptedMove}.tsx/.ts`, `room/{layout,Room,InteractionMarkers}.ts/.tsx`, `assets/CREDITS.md`; `src/ui/{hud/{Hud,LabelBar,ClueNotice,ClickToContinue},overlays/Obj01Closeup,useRoomKeys,uiKeys}.tsx/.ts`; `src/locales/{ui.vi,ui.en,ui}.ts` (minimal M1 keys); `src/app/{compose.ts edit, App.tsx edit, pointerLockPort.ts, DomPorts}`; root config via the toolchain task (`vite.config.ts`, `package.json` scripts, `eslint.config.js` boundary rule, `vitest.config.ts` projects); `tests/e2e/m1-path.spec.ts` + `tests/e2e/helpers/journey.ts` | R2, R3.1–R3.4, R3.6, R3.8, R4.4, R5.1–R5.3, R6.1, R6.3, R7.1, R7.3 (Desk and OBJ_01 in view), R8, R9.1–R9.12, R10.1–R10.3, R10.4–R10.6 (OBJ_01), R11.1, R11.2, R11.5, R11.9 (counter and Clue_Notice), R12.1, R12.5, R12.6, R14, R24.1, R25.1, R26.1, R27.1–R27.4, R27.10 (OBJ_01 close-up) |
| M2 — Full scene, evidence and settings (evidence-mark pieces blocked on case-engine/23, DD-19) | remaining `src/world/scares/*`; remaining `src/ui/{screens/*, overlays/{Wastebasket,Cabinet,Laptop,Phone,Notebook}, pause/*, effects/* incl. `RedBorder`+`HeartbeatPlayer`+`pressurePlayback`+`FloodPressureSource`, magnifier/*, hud/HintPanel}`; `src/app/heartbeatAudio.ts`; the full Present state (R7.2); the `getEvidenceMarks`-dependent UI pieces (blocked, see "CE-M8 dependency"); `tests/e2e/{locales,reduce-effects,focus-safety,overlay-lock-matrix,trap-one-click}.spec.ts`; CI build/e2e job additions | R3.5, R3.7, R3.9–R3.11, R4.1–R4.3, R4.5, R4.6, R5.4, R5.5, R6.2, R6.4, R6.5, R7.2, R7.4, R7.5, R10.4 (OBJ_02–05), R11.4, R11.6–R11.8, R11.9 (Pause), R11.10, R12.2–R12.4, R13, R15–R19, R22, R23, R24.2–R24.6, R25.2–R25.8, R26.2–R26.4, R27.6–R27.9, R27.10 (M2 Overlays), R27.11, R28, R29.1–R29.4, R29.6–R29.8 |
| M3 — Deduction, Reconstruct and ACT3_Handoff | `src/ui/overlays/DeductionBoard.tsx`; Reconstruct wiring; ACT3_Handoff cleanup in `App.tsx`'s ACT2→ACT3 branch (pressure off before RD writes, R29.5); the full-investigation E2E (moved out of M2, DD-19); `tests/e2e/full-investigation.spec.ts` passes end-to-end | R1, R7.6, R10.4 (OBJ_06), R11.3, R20, R21, R27.5, R27.10 (board), R29.5 |

## Decisions made in this document

- **DD-1** `src/interaction` is a new plain-TypeScript module, the one thing `world` and `ui` both import besides `src/engine`, so neither imports the other (mirrors `rewind-and-debrief`'s own `src/presentation` decision; both need a steering update, see "Answers," Item 2).
- **DD-2** Pointer Lock is a hand-written reducer (`src/interaction/pointerLock.ts`), not Drei's `PointerLockControls`, because this spec's click-site rules are more specific than that component's own binding model (see "Architecture," Pointer Lock).
- **DD-3** The Presentation_Contract's storage lives in `src/interaction/presentationContract.ts`, created once inside `createInteractionChannel`; `rewind-and-debrief`'s `src/presentation` imports the types and receives the instance from the Composition_Root rather than defining a second store. Settled by the owner as D-17; the full interface is DD-10.
- **DD-4** The Desk is one box with two named zones (D-1, carried forward), with concrete numbers in `src/world/room/layout.ts`, exported as `DESK_ANCHOR` for `rewind-and-debrief`'s Seat_View math.
- **DD-5** Collision uses axis-separated AABB resolution with a circular Player body approximated per-axis; no physics library (R8.5).
- **DD-6** Reduce_Effects and Language branch fresh on every render rather than being cached per-mount, so "apply at once" (D-15) needs no extra wiring beyond the branch itself.
- **DD-7** Every Scare_Effect and the Clue_Notice play from `EngineEvent`/`EventId` identity, checked against `getRunIdentity` at the moment each delayed part fires, not only at receipt.
- **DD-8** The Playwright mode for Pointer-Lock-dependent journeys in CI is chosen by a spike on the real GitHub Actions `ubuntu-latest` runner (new headless Chromium vs headed under `xvfb-run`), run by the first E2E task and recorded there (DD-18); Pointer-Lock-independent journeys run headless regardless. The config ships both projects so the spike can pick.
- **DD-9** No shadow copy of `getEvidenceMarks`'s data is kept in `src/interaction`; the dependent M2 UI files are blocked on that Selector (case-engine/22, checkpoint case-engine/23) rather than worked around.
- **DD-10** There is exactly **one** `PresentationContract`, defined in `src/interaction/presentationContract.ts` and created inside `createInteractionChannel` (no module-level singleton). Its fields are `pauseOpen: boolean`, `pressure: Tagged<PressureState>` and `presentationStep: Tagged<StepRef | null>` (with `SequenceKind`/`StepRef` taken verbatim from `rewind-and-debrief`). It exposes `subscribe`, a `getSnapshot` whose value is identical under `Object.is` between field changes (R29.7), readers that take the current Run_Identity and return the new-Run value for a stale tag (R29.6), and **separate per-owner write handles** — a `PauseHandle` (`open()`/`close()`) for the Shared_Pause_Component and RD screens, a `PressureWriter`, and a `StepWriter` (RD only). `presentationStep` reads as none for a new Run (the tag) and in ACT4 (RD's `readStep`, which reads none outside ACT3); a `done` value tagged with the current Run and sequence is allowed so a remount resumes. There is no `elapsedMs` on the contract (R29.8); RD keeps elapsed time in its controller (`presentationClock`). The Interaction_Channel resets the contract on a Run change (R29.4) through a `ContractReset` handle (`resetForNewRun(newRunId)`) in the `PresentationContractBundle`, which `createInteractionChannel` keeps: it is not a `PresentationContract` operation, is never returned in `writers` and is never passed to World, UI or RD, so readers get only read operations and each writer only its own writes (R29.7). `createInteractionChannel(store)` returns `{ channel, writers }`: `channel.presentationContract` is the read side, `channel.pause` the `PauseHandle` both specs call, and `writers: { pressure: PressureWriter; step: StepWriter }` is held only by the Composition_Root, which passes `writers.pressure` to this spec's `FloodPressureSource` component and to RD's controller, and `writers.step` only to RD's controller; it also passes `channel.pause` (the `PauseHandle`) to RD's controller, which hands it to its ACT3 screens.
- **DD-11** `OverlayKind` is the five Object_Screens (`OBJ_01`, `WASTEBASKET`, `CABINET`, `LAPTOP`, `PHONE`) and `NOTEBOOK` only; the Deduction_Board is shown from `getPhase === 'ACT2'`, the Restart_Confirmation from `getRestartConfirmation`, the Pause_Menu from `pauseOpen` (which stacks above an open Overlay and restores focus on close). One pure `inputGate(phase, overlay, pauseOpen, restartConfirmation, transitionPlaying)` decides live input; `transitionPlaying` is a channel field written by the world transition/scripted-camera code. The former `src/world/useInteract.ts` and `src/ui/useGlobalKeys.ts` merge into one `src/ui/useRoomKeys.ts` router with one `window` listener and cleanup. Tab opens the Notebook in Room_Mode and closes it while the Notebook is open; while any other Object_Screen is open Tab is left to the browser's focus traversal (R11.5, R13, R19.13).
- **DD-12** `pointerLockReducer` is pure — no `document`/`requestPointerLock`/`exitPointerLock` inside it. `src/app` owns the only native port (`request(target)`, `exit()`, `lockedElement()`) and the one `pointerlockchange`/`pointerlockerror` listener pair, attached in an effect with cleanup (StrictMode-safe through the cleanup, not module scope). `requestPointerLock()` is called synchronously in the qualifying click handler; movement and look turn on only after `pointerlockchange` confirms. A late grant that arrives outside the Room_Mode of the current Run and Phase yields `unlocked` and triggers `exit()`; each request carries a `{ runId, phase }` token so stale grants are recognisable (R9.12).
- **DD-13** One `<Canvas>` and one Room geometry stay mounted from ACT1 through ACT4 (no remount at ACT2→ACT3). `src/app` decides the five layers and a single scene slot. This spec owns ACT1/ACT2 visuals, `PlayerRig` and the camera; after the ACT3_Handoff `rewind-and-debrief` owns ACT3 visuals and camera; ACT4 shows the Debrief above the canvas layer with no interactive Room. A single `cameraOwner(phase)` rule ensures no frame has two camera writers, and the ACT2→ACT1 pose is kept. The shared Room geometry sits outside the scene slot; the ACT1/ACT2 slot content is this spec's, and from the ACT3_Handoff the slot holds RD's `FlashbackDirector`. `src/world/room/Room.tsx` exports `PresentProps({ visible: boolean; lighting: 'present' | 'dark' })`, which this spec renders with `visible: true, lighting: 'present'` in ACT1/ACT2 and RD renders with `lighting: 'dark'` from the rewind `cut` step until `switch` and `visible: false` from `switch` on, so the Present dressing is hidden only in the dark; `src/world/room/layout.ts` exports `DESK_ANCHOR` as a plain `{ x, y, z }`.
- **DD-14** The ACT1/ACT2 `pressure` writer is the `FloodPressureSource` component, `src/ui/effects/FloodPressureSource.tsx`, which writes through the `PressureWriter` handle (UI-side, because the trigger needs the UI-local open-thread state the Engine does not record). `pressure` is on exactly while the phone Object_Screen shows thread 2 and `getThread2View(state).floodVisible === true`; off in the same render when the phone closes, the thread switches or Close_Verify ends the flood; off in ACT2; set off at ACT2→ACT3 before RD writes (R29.5). SCARE_04's room darkening and knock stay event-driven. One red-border renderer (`src/ui/effects/RedBorder.tsx`) and one heartbeat player (`src/ui/effects/HeartbeatPlayer.tsx`, driving the `HeartbeatAudio` port from `src/app/heartbeatAudio.ts`) read `pressure` in every Phase (R23.11); RD adds no second heartbeat renderer. In every Phase, while `pauseOpen` is true and `pressure` is on, the player pauses the heartbeat at its playback position and the border holds its pulse phase, and both continue from there when the pause closes; `pressure` does not change on a pause, and a Restart resets the contract so `pressure` reads off and the heartbeat stops. Under Reduce effects the border is steady whenever `pressure` is on, ACT3 included, with the heartbeat sound unchanged.
- **DD-15** The Room layout is fixed so holding W from the Spawn_Point (x = −1.1, z = 2.5, yaw 180°, pitch −38°) stops at the Desk (camera z = −0.25) with the centre ray targeting OBJ_01 (distance 1.19 m ≤ 2.0, perpendicular ray distance 0.06 m ≤ 0.40, line of sight clear) and no other object. The walk Collision_Set (Room bounds + the one Desk box) is separate from the targeting Occluder_Set (wall/floor meshes, desk top slab and legs, cabinet, shelf), so OBJ_02 under the desk is not blocked by the full Desk box. Each of the six Interaction_Points has an aimable pose that the layout test reaches by walking from the Spawn_Point. M1 builds only the Room blockout, door, Desk, chair and OBJ_01.
- **DD-16** UI_Text_Keys live in `src/locales/ui.vi.ts`/`ui.en.ts`, separate from the engine locale files `src/locales/vi.ts`/`en.ts` (whose key sets are locked by `src/cases/case-01.test.ts` and are not changed). One `t(language, key, vars)` helper lives in `src/locales` so `src/ui` imports it along the allowed edge. Tests assert the VI and EN UI key sets are equal, every value is non-empty and free of `TODO`/`lorem`, placeholders match between languages and the `vars` passed, and the R25.8 Desk-zone check is case-insensitive; the OQ-9 hint wording is applied by the script/locale content task, not UI code.
- **DD-17** The phone lock screen shows iff `isPhoneLocked(state) === true` (the Selector returns `boolean | 'UNAVAILABLE'`, and `'UNAVAILABLE'` is truthy). `CaseSelect` reads `getCaseCatalog` for the list and, on selecting an entry, branches exhaustively on `getCaseStatus(state, caseId)` over every `CaseStatus` member (`'UNLOCKED'`, `'LOCKED'`, `'COMING_SOON'`) plus `'UNAVAILABLE'`.
- **DD-18** One toolchain integration task owns `package.json`, the lockfile, `src/app`, `src/main.tsx`, `index.html`, the root configs and CI. Its `eslint.config.js` boundary rules cover `src/world`, `src/ui`, `src/interaction` and also `src/presentation` (owned by `rewind-and-debrief`): plain TS that imports only `src/engine` and `src/interaction`, with no React/Three/DOM imports and the same restricted globals the `src/engine` rule already uses. Versions are verified by a real install (`npm install` then `npm ci`, `npm run build`, `npm run typecheck`) and Context7; no claim is made that any R3F/Three version is already installed. Vitest runs `.test.ts` and `.test.tsx` via `test.projects` (`src/engine`, `src/cases`, `src/interaction` and `src/presentation`, all plain TS, in `node`; `src/ui`, the `src/world` component tests and the `src/app` tests that render React, named `.test.tsx`, in `jsdom`) or per-file docblocks, chosen against the installed Vitest (no `environmentMatchGlobs`). The first E2E task spikes Pointer Lock on the real CI runner and records the result; M1 E2E runs against the built preview; DOM markers are observation-only; one shared E2E helper module serves both specs' journeys.
- **DD-19** Milestones: M1 is the first playable path (StartMenu/CaseSelect/CaseBriefing minimal screens, Room blockout, movement, collision, OBJ_01 targeting, Pointer Lock, OBJ_01 close-up, HUD counter/crosshair/Clue_Notice/Click_To_Continue, input blocked during transitions, static build) and does not depend on case-engine/22; M1 order is the geometry test first, then Pointer Lock in a real browser. M2 adds OBJ_02–05, PIN, trap, magnifier, Pause/Settings, Notebook, pressure, the full Present state and the `getEvidenceMarks`-dependent pieces (blocked on case-engine/23). M3 is the Deduction_Board, Reconstruct, the ACT3_Handoff and the full-investigation E2E (moved out of M2).
- **DD-20** Owner decision on R19.4 (2026-12-03): the Pause_Menu over the phone holds the heartbeat and red border (DD-14's hold rule, the same in every Phase); a hold does not count as the heartbeat stopping.

## Open items for the spec owners

Everything the earlier draft flagged has been decided by the owner and folded into the DD list: the Presentation_Contract lives in `src/interaction` (D-17, DD-10); the root config and toolchain land in one integration task (DD-18); `getEvidenceMarks` is the approved dependency case-engine/22 with checkpoint case-engine/23, blocking M2 only. The four gaps the `rewind-and-debrief` alignment found are settled here: the heartbeat and red border under pause (DD-14), the test environments (DD-18), the `PresentProps` type (DD-13) and the write-handle routing (DD-10). The R19.4 reading of the pause hold is an owner decision (DD-20). Three items remain open:

1. **The Pointer Lock CI spike result (DD-8, DD-12, DD-18).** Whether the new headless Chromium grants `requestPointerLock()` on the real GitHub Actions `ubuntu-latest` runner, or whether headed under `xvfb-run` is needed, is not known until the first E2E task runs the spike. **Action:** that task records the result and pins the Pointer-Lock-dependent journeys to the mode that works; this document ships both projects so the choice is a config value, not a redesign.
2. **R25.8 Desk-zone wording once the content task lands (OQ-9, DD-16).** The §7 PIN hint must read "around the main desk" / "quanh mặt bàn chính" and every zone-naming text must use the fixed pair, matched case-insensitively by the R25.8 test. **Action:** the script/locale content task of this spec's `tasks.md` applies the OQ-9 wording in `src/locales` and the two script files; the R25.8 test only passes once it does.
3. **The combined steering edit (Item 2).** The edit adding `src/interaction` and `src/presentation`, with the modules and edges named in Item 2, to `tech.md`'s dependency diagram and `structure.md`'s target tree lands in the same docs PR as this design; tasks must not start before it is merged.
