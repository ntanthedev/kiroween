# Design Document

## Overview

`rewind-and-debrief` turns the `PRESS_RECONSTRUCT` handoff into the end of Case #01: the SCARE_05 rewind, the same Room at 23:15, four Beats played as Ms. Lan, one Final_Choice on her phone, the Consequence, the ACT4 debrief, and the replay paths. It adds code to `src/world`, `src/ui`, `tests/e2e`, and one new plain-TypeScript folder, `src/presentation`, that holds the timing machinery both layers need. It also specifies its `src/app` wiring, which the toolchain integration task lands.

The Engine (`src/engine`) already implements every rule this spec needs: `src/engine/handlers/flashback.ts` (Beats, the Final_Choice, the move to ACT4), `src/engine/handlers/restart.ts` (Restart_Confirmation and Restart routing), `src/engine/scoring.ts` (Skill_Results), `src/engine/selectors.ts` (every Selector this design reads) and `src/engine/phase.ts` / `src/engine/events.ts` (the ACT2→ACT3 edge and the `SCARE_05` event). This design adds **no** Engine code, proposes **no** Engine change, and reads the Engine only through the Selectors and Action constructors named below, by their real names in `src/engine/index.ts`.

What this spec adds is presentation: when things appear, what the Room looks like, how a pause freezes it, and how a restart wipes it. The design rests on five decisions.

1. **One presentation controller, outside React.** A `PresentationController` in `src/presentation` owns every timed step of ACT3 (rewind, reveals, the Beat 4 message sequence, the Consequence scene). It takes an injected clock and an injected audio port. React components and R3F components read its progress through the one shared Presentation_Contract of `src/interaction/presentationContract.ts` (`presentationStep`) and its elapsed time through the controller's own `presentationClock`. A remount therefore loses nothing, and tests run it with a fake clock and fake audio.
2. **Progress is data, not callbacks.** Each sequence is a fixed list of steps with offsets in presentation time. The screen shown at any moment is a pure function of `(Engine state, contract progress, Preferences)`. With no `presentationStep` the same function derives the screen from Selectors alone and shows it with its content already shown. Replaying, skipping and "show everything at once after a remount" all fall out of that function.
3. **Run identity guards everything.** The Interaction_Channel resets the contract when `getRunIdentity` changes; the controller cancels its own timers, sounds and callbacks and resets its own state in the same dispatch, in whichever order the two store listeners run. Every timer and audio callback also re-checks the run it was created for.
4. **The Engine stays the authority for the choice.** A small `ChoiceGate` dispatches `choose` only while every R10.4 precondition holds, holds an in-flight lock while the dispatch runs, and reads `getFinalChoice` right after it: recorded means the buttons go away, not recorded means they come back. The UI never decides which choice counts and is never left with dead buttons.
5. **M1 is text-first, M2 adds effects.** M1 uses the same step schedule as M2, so timing never changes between milestones. M2 adds sounds, animations, the PNG Rule Card and the extended journeys.

### Current repository state

`src/world`, `src/ui`, `src/interaction`, `src/presentation`, React Three Fiber, Three, Playwright and a `build` script do not exist yet (`src/` holds `app`, `cases`, `engine`, `locales` and `main.tsx`; `src/locales` holds `en.ts`, `vi.ts` and `index.ts`, no `ui.*.ts` yet). `package.json` has React `~19.3.1`, Vite `^8.4.1`, Vitest `^5.1.2`, fast-check `^4.11.0`, `@fast-check/vitest` and Zod. `src/app` holds `compose.ts` (the Composition_Root, one `EngineStore`) and a placeholder `App.tsx`. `investigation-room/design.md` now exists and is the authority for the shared seam this design uses: the Interaction_Channel and the one Presentation_Contract in `src/interaction/presentationContract.ts` (with `Tagged`, `PressureState`, `SequenceKind`, `StepRef`, `ContractSnapshot`, `PauseHandle`, `PressureWriter`, `StepWriter`, `createPresentationContract`), `createInteractionChannel(store)` returning `{ channel, writers }` (IR DD-10), the five DOM layers, the one `<Canvas>` with its scene slot and `cameraOwner(phase)`, `PresentProps({ visible, lighting })` and `DESK_ANCHOR` from `src/world/room` (IR DD-13), the single `RedBorder` and `HeartbeatPlayer` with their shared `pressurePlayback` rule (IR DD-14, DD-20), the `t(language, key, vars)` helper with `src/locales/ui.vi.ts`/`ui.en.ts`, the toolchain integration task (its DD-18) and the shared E2E helper `tests/e2e/helpers/journey.ts`. This design imports those pieces by those names and defines none of them again. The steering files (`tech.md`, `structure.md`) do not list `src/interaction` or `src/presentation` yet; the combined steering edit lands in the same docs PR as the two designs, and tasks do not start before it is merged (see "Open items for the spec owners").

Any R3F, Drei or Three API named below (`Canvas`, `useFrame`, `useThree`) is the long-standing public surface. `tech.md` requires checking Context7 for the exact installed versions before the first world task uses them; this design does not replace that check.

## Architecture

### Ownership seam

Taken from the requirements' ownership table (requirements.md "Transition owner"), mapped to paths.

| Concern | Owner | Paths |
|---|---|---|
| Reconstruct button, `pressReconstruct()`, release of room controls, removal of room HUD, board and effects at the handoff, `pressure` off at ACT2→ACT3 (IR-R29.5) | `investigation-room` | `src/world`, `src/ui` (IR) |
| Shared_Pause_Component (Pause_Menu, Restart_Confirmation); its `PauseHandle` writes `pauseOpen` | `investigation-room` | `src/ui/pause/` (IR) |
| The one Presentation_Contract (type, instance, per-owner write handles), `createInteractionChannel(store)` returning `{ channel, writers }`, and the contract's reset on a Run change through the `ContractReset` only `createInteractionChannel` holds | `investigation-room` | `src/interaction/presentationContract.ts`, `src/interaction/channel.ts` (IR) |
| Room geometry, the one Canvas and its scene slot, `cameraOwner(phase)`, `PresentProps({ visible, lighting })` with its Reduce-effects fade, `DESK_ANCHOR`, Effect_Layer, the single `RedBorder` and `HeartbeatPlayer` with `pressurePlayback`, layer stacking, Language attribute | `investigation-room` | `src/world/room/`, `src/world`, `src/ui/effects/` (IR) |
| ACT3 and ACT4 screens, ACT3 HUD, Rewind_Effect, Flashback_State, Seat_View, the ACT3 camera | this spec | `src/ui/flashback/`, `src/ui/debrief/`, `src/world/flashback/` |
| Timed steps and their sounds, elapsed presentation time (`presentationClock`), pause hold, reset of its own state on a Run change, report-and-retry, choice gate, the `presentationStep` writes and the ACT3 `pressure` writes | this spec | `src/presentation/` |
| Ports for browser clock and audio, controller wiring | specified here, landed by the toolchain integration task (IR DD-18), which owns `src/app`, `package.json`, the lockfile, root configs and CI | `src/app/presentation.ts` (called from `compose.ts`) |
| VI and EN values of this spec's UI_Text_Keys | the per-wave integration task that owns the UI locale files | `src/locales/ui.vi.ts`, `src/locales/ui.en.ts` |
| Journeys | this spec, on top of IR's shared helper | `tests/e2e/rewind-and-debrief/`, `tests/e2e/helpers/journey.ts` (IR) |

### Layers and imports

```mermaid
flowchart LR
  subgraph engine[src/engine - plain TS, single source of run state]
    E[Engine_Store, Selectors, Actions, Engine_Events]
  end
  subgraph inter[src/interaction - owned by investigation-room]
    I[Interaction_Channel, presentationContract:<br/>types, the one instance, write handles]
  end
  subgraph pres[src/presentation - plain TS, no React, no DOM, no timers]
    P[sequencer, controller, presentationClock,<br/>choiceGate, beat4Reporter, router, rewindClock, effects catalogue]
  end
  W[src/world/flashback]
  U[src/ui/flashback, src/ui/debrief]
  A[src/app - composition root]
  L[src/locales]
  C[src/cases]
  I --> E
  P --> E
  P --> I
  W --> E
  W --> I
  W --> P
  U --> E
  U --> I
  U --> P
  U --> L
  C --> E
  C --> L
  A --> E
  A --> I
  A --> P
  A --> W
  A --> U
  A --> L
  A --> C
```

This keeps `tech.md`'s rule "world and ui ... do not import each other" intact: `src/interaction` and `src/presentation` are the only modules besides the Engine that both import, and neither imports `world` or `ui`. The edges match the set the investigation-room design lists for the combined steering edit: `world → interaction`, `ui → interaction`, `world → presentation`, `ui → presentation`, `interaction → engine`, `presentation → engine`, `presentation → interaction`. There is no edge `interaction → presentation`, so the two modules form no cycle.

- `src/presentation` imports `src/engine` (types, selectors, Action constructors) and `src/interaction/presentationContract.ts` (the contract types and the write-handle types). It never creates a contract: the Composition_Root passes it the one instance and the handles, and there is no module-level singleton. It has no React, Three, DOM, timer or clock globals; it receives time and audio through ports. A lint override, landed by the toolchain integration task in `eslint.config.js` next to investigation-room's `src/world`/`src/ui`/`src/interaction` rules, mirrors the Engine boundary: no React/Three imports; no imports of `world`, `ui`, `app`, `cases`, `locales`; from `src/interaction` only `presentationContract.ts`; and the restricted globals of `eslint.config.js` (`window`, `document`, `setTimeout`, `requestAnimationFrame`, `performance`, `Date.now`, `Math.random`).
- `src/world` and `src/ui` import `src/engine`, `src/interaction` and `src/presentation`; `src/ui` also imports `src/locales` for `t()`. They still do not import each other. The pure Room-look code lives in `src/world/flashback`, the screen router in `src/presentation` (it is pure and reads only Selectors and a `StepRef`).
- `src/app` is the only place that touches real timers and real audio. It builds the browser clock and the Web Audio port and passes them to `createPresentationController`.

### Handoff and rewind flow

```mermaid
sequenceDiagram
  participant P as Player
  participant UI as IR Deduction_Board
  participant S as Engine_Store
  participant C as PresentationController
  participant K as Presentation_Contract (src/interaction)
  participant R as React and R3F renderers
  P->>UI: Reconstruct
  UI->>S: pressReconstruct()
  S-->>C: state listener (phase ACT2 to ACT3, beat 1)
  Note over C: no write; IR has set pressure off (IR-R29.5)
  S-->>C: event listener (SCARE_05, id)
  Note over C: new EventId of this Run: starts the rewind sequence
  C->>K: step.set(run, rewind, 0 cut, running)
  Note over S,R: dispatch returns, then React renders ACT3
  K-->>R: RewindScreen, Present props still shown
  C->>K: steps noise, breath
  C->>K: step switch (dark): Flashback_State, Seat_View
  C->>K: step relight, then rewind done
  R-->>P: Beat 1 panel
```

Store listeners are called in subscription order, all state listeners before any event (`src/engine/store.ts`: "Each eligible State_Listener is called once ... Then the events are delivered"), and both happen inside the `dispatch(pressReconstruct())` call. A store notification only schedules a React render; React renders after that `dispatch` returns. So by the first ACT3 render the SCARE_05 listener has already written `{ kind: 'rewind', index: 0, status: 'running' }`, and no frame shows Beat 1 before the rewind. A component test checks that the first committed ACT3 render after a real `pressReconstruct()` is the RewindScreen. The rewind starts only for a newly delivered SCARE_05 of the current Run; its `EventId` (`{ runId, seq }`, `src/engine/events.ts`) is kept so a second delivery of the same id does nothing (requirements R3.6). If ACT3 is ever rendered with no `presentationStep` (a controller created after ACT3 began, or a contract just reset), the router derives the screen from Selectors and the rewind does not play (see "Router").

### Time model

- **Presentation time** `pt` is milliseconds since a sequence started, counting only while not paused. The controller keeps `elapsed` plus `runningSince`. On pause, `elapsed += clock.now() - runningSince`.
- Each sequence is a list of steps with an absolute offset `atMs` from the sequence start (non-decreasing). The sequencer schedules a timer only for the next due step. When it fires it reaches every step whose `atMs <= elapsed`.
- Continuous animation (clock spin, fades, camera moves, shake) reads `controller.presentationClock.elapsedMs()` each frame, so it freezes while paused with no extra code. Elapsed time is not a Presentation_Contract field (IR-R29.8); only this spec's World and UI read it.
- The Engine never sees time (`tech.md`: "the engine receives time through actions and never reads the system clock"). The only Engine-facing time-dependent Action is `reportBeat4Presented()`, which the controller dispatches at a step boundary — this is exactly the Action `src/engine/handlers/flashback.ts` defines for that purpose (`REPORT_BEAT4_PRESENTED`, R11.7 in case-engine's own numbering).

## Components and Interfaces

### Engine surface used (exact names from `src/engine/index.ts`)

| Kind | Name | Used for |
|---|---|---|
| Selector | `getPhase` | router, controller phase watch |
| Selector | `getBeat` | router and its no-step fallback, sequence start triggers |
| Selector | `getBeatContentKeys` | Beat panels |
| Selector | `getTestDepositResult` | Beat 1 result, `beat1Result` sequence trigger, router fallback |
| Selector | `getPhoneActions` | Beat 4 buttons, choice gate precondition (`enabled`, listed `phoneAction`), report retry condition, router fallback |
| Selector | `getConsequence` | Consequence screen, `consequence` sequence trigger, pressure-off condition, router fallback |
| Selector | `getFinalChoice` | choice gate precondition and post-dispatch read, Beat 4 `chosen` state, pressure-off condition, router fallback |
| Selector | `getDebrief` | Debrief screen |
| Selector | `getSkillResults` | (also inside `getDebrief`; not read separately by UI) |
| Selector | `getStage` | ACT3 HUD objective/question |
| Selector | `getClockLabel` | ACT3 HUD clock, rewind-end check |
| Selector | `getRestartConfirmation` | report retry trigger, choice gate precondition, Pause/Restart dialog |
| Selector | `getRunIdentity` | controller run-change guard, every stale-check, contract reads and writes, choice gate precondition |
| Selector | `getPreferences` | Language, Reduce_Effects for rendering and effect variant |
| Action | `confirmTestDeposit()` | Beat 1 `[Confirm]` |
| Action | `advanceBeat()` | each Beat's Continue_Control |
| Action | `reportBeat4Presented()` | controller, at `settled` and on retry |
| Action | `choose(phoneAction)` | dispatched by the choice gate inside the Phone_Action_Button's input event |
| Action | `proceedFromConsequence()` | Consequence screen's Continue_Control |
| Action | `restartPlayAgain()` | Debrief restart button |
| Action | `restartToBoard()` | Debrief restart button |
| Action | `requestRestart()` | Pause_Menu "Play this case again" in ACT3 (the Shared_Pause_Component, which this spec opens through `channel.pause.open()`, passed on as `controller.pause`, and does not build) |
| Action | `confirmRestart()` / `cancelRestart()` | Restart_Confirmation dialog (built by `investigation-room`; this spec does not add buttons for these) |
| Action | `setLanguage(language)` | Debrief Language control |
| Action | `setReduceEffects(on)` | read-only here; the control lives in the Pause_Menu (IR) |
| Event | `SCARE_05` (`EngineEvent` with `kind: 'SCARE'`) | starts the `rewind` sequence, identified by `EventId` |
| Phase edges | `ACT2 → ACT3` (`PRESS_RECONSTRUCT`), `ACT3 → ACT4` (`PROCEED_FROM_CONSEQUENCE`), `ACT4 → CASE_BRIEFING` / `ACT4 → CASE_SELECT` (Restart), `ACT3 → CASE_BRIEFING` (Restart) | from `src/engine/phase.ts` `ALLOWED_TRANSITIONS`; drive the router and the run-reset guard |

No other Selector, Action or Engine_Event is used. No game rule, scoring formula or choice-to-outcome mapping is duplicated in `world`/`ui`/`presentation`: `PHONE_ACTION_CHOICES` (the phoneAction→choice table), the Beat order, the outcome-to-money mapping and the five Skill_Levels all stay inside `src/engine` (`ids.ts`, `handlers/flashback.ts`, `scoring.ts`). The UI reads `getPhoneActions().actions[i].phoneAction` and passes that value straight to `choose(...)`; it never constructs a `ChoiceId` or a `PhoneAction` literal itself beyond matching the Engine's own returned value.

### `src/presentation`

#### Ports (`ports.ts`)

```ts
export type TimerHandle = { cancel(): void };

export interface Clock {
  now(): number;                                   // ms, monotonic
  setTimer(delayMs: number, cb: () => void): TimerHandle;
}

// No 'heartbeat': the heartbeat is investigation-room's single player, driven by `pressure`.
export type CueId =
  | 'rewindCassette' | 'heavyBreathing' | 'ting' | 'messagePing'
  | 'phoneVibrate' | 'ringtone' | 'frozenThud';

export interface SoundHandle {
  pause(): void;
  resume(): void;
  stop(): void;
  readonly positionMs: number;   // advances only while resumed
}

export interface AudioPort {
  play(cue: CueId, opts?: { loop?: boolean }): SoundHandle;
}
```

M1 passes a silent `AudioPort` whose handles do nothing. M2 passes the Web Audio port from `src/app`. An error inside `play` is caught by the sequencer and never blocks a step (see Error Handling).

#### Presentation_Contract (imported, not defined here)

This spec defines no contract. `src/presentation`, `src/world/flashback` and `src/ui` import the types from `src/interaction/presentationContract.ts` (investigation-room design, section "`src/interaction`"): `Tagged`, `PressureState`, `SequenceKind`, `StepRef`, `ContractSnapshot`, `PresentationContract`, `PauseHandle`, `PressureWriter`, `StepWriter`. The Composition_Root calls `const { channel, writers } = createInteractionChannel(store)`, which creates the one instance inside it (`createPresentationContract()`, IR DD-10). It hands this spec's controller four handles: `channel.presentationContract` (the read side), `channel.pause` (the `PauseHandle`), `writers.pressure` (the `PressureWriter`) and `writers.step` (the only `StepWriter`). This spec never receives the bundle's `ContractReset`, which stays inside `createInteractionChannel`, and never resets the contract. There is no second store and no module-level singleton.

What this spec does with each field:

| Field | This spec | How |
|---|---|---|
| `presentationStep` | the only writer, in ACT3 only | `step.set(runId, ref)` on every step reached, on each pause hold and resume, and when a sequence ends (`status: 'done'`). This spec reads it only through `readStep(state, contract)` (`src/presentation/router.ts`), which returns `contract.getStep(getRunIdentity(state))` while `getPhase` is ACT3 and `null` otherwise, so it reads as none in ACT4 without a write outside ACT3 |
| `pressure` | writer in ACT3 only (R2.5, IR-R29.2) | `pressure.set(runId, { on: true, periodMs: 450 })` at `beat4.enter`; `{ on: false }` in the same Run, still in ACT3, when `getFinalChoice` or `getConsequence` becomes non-null (see "Controller", item 6). No write when the Phase leaves ACT3: the same Run leaves ACT3 only after the Consequence, when `pressure` is already off, or by a Restart, whose Interaction_Channel reset turns it off |
| `pauseOpen` | reader; opens the component | reads `contract.getPauseOpen()`; ACT3 screens call `pause.open()` on the `PauseHandle` the controller passes on as `controller.pause` (R5.2); the Shared_Pause_Component calls `pause.close()` |

Every read passes the current Run_Identity (`readStep`, `contract.getPressure(getRunIdentity(state))`), so a value tagged with an older Run reads as `null` / off (IR-R29.6). Every write is tagged with the Run_Identity current at the write. The controller holds no `ContractReset` and never resets the contract; the Interaction_Channel does that on a Run change (IR-R29.4, IR DD-10).

A `done` `StepRef` tagged with the current Run is a valid stored value: the field keeps the last finished sequence until the next one starts, so a remount resumes the right screen (R1.5, R9.10, R9.14, IR-R29.2). It reads as none in ACT4 (`readStep`) and for a new Run (the tag). `held` means the sequence is frozen by the pause; UI uses it only for `data-` attributes the E2E suite reads.

Elapsed presentation time is not on the contract (IR-R29.8). The controller exposes it to this spec's World and UI as `presentationClock` (see "Controller").

#### Sequencer (`sequencer.ts`)

```ts
export type StepDef = {
  id: string;
  atMs: number;
  cues?: readonly { cue: CueId; loop?: boolean; stopAt?: 'sequenceEnd' | 'never' }[];
};
export type SequenceDef = { kind: SequenceKind; steps: readonly StepDef[] };

export interface Sequencer {
  start(): void;
  pause(): void;
  resume(): void;
  cancel(): void;                       // stops timers and every sound it started
  readonly reached: number;             // -1 before the first step
  readonly status: 'idle' | 'running' | 'held' | 'done' | 'cancelled';
  elapsedMs(): number;
}

export function createSequencer(args: {
  def: SequenceDef;
  runId: number;
  isCurrentRun: (runId: number) => boolean;
  clock: Clock;
  audio: AudioPort;
  onStep: (index: number, step: StepDef) => void;
}): Sequencer;
```

Rules:

- A step is reached at most once. `reached` only increases.
- A timer callback first checks `isCurrentRun(runId)` and its own `cancelled` flag. If either fails it returns with no output (R17.2).
- `pause()` cancels the pending timer, folds running time into `elapsed`, and calls `pause()` on every live `SoundHandle`. `resume()` reschedules the remaining time and calls `resume()` on each handle. No cue is started again (R9.12, R9.13).
- `cancel()` stops every handle it started, including loops (ringtone).
- A step with a cue starts that cue exactly when the step is reached.
- Cue loops marked `stopAt: 'never'` (the ringtone) outlive their sequence. When the sequence ends, the controller takes over their handles: it pauses them at their position while `pauseOpen` is true, resumes them when it turns false, and stops them on a Final_Choice, on a Run change, or on leaving ACT3.
- The sequencer plays only this spec's cues (`CueId`). The heartbeat is not one of them (see "Heartbeat and red border").

#### Sequence data (`sequences.ts`)

All durations live here as data. M1 and M2 use the same table.

| Kind | Step id @ offset (ms) | What it drives |
|---|---|---|
| `rewind` (4000 total, within 2–6 s per R3.3) | `cut` @0, `noise` @300, `breath` @1000, `switch` @1600, `relight` @2800, `done` @4000 | `cut`: lights out, clock spin starts, cassette cue. `noise`: VHS layer on. `breath`: breathing cue. `switch`: Room becomes Flashback_State, Camera to Seat_View, while dark. `relight`: lights fade up to Beat 1 lighting. `done`: noise off, clock shows `getClockLabel`, Beat 1 panel appears |
| `beat1Result` | `result` @0, `explanation` @900 | Starts when `getTestDepositResult` becomes non-null. `result`: green flash, fireworks, "Ting!". `explanation`: explanation and Continue appear |
| `beat2` | `g1` @400, `g2` @1400, `g3` @2400, `g4` @3400, `explanation` @4400 | Group messages one by one, phone vibrates on each. After `explanation`, Continue appears |
| `beat3` | `intro` @0, `frozen` @2200, `gone` @4000, `explanation` @5200 | `frozen`: balance turns red, lighting goes cold red, canvas shake. `gone`: "User does not exist" replaces the messages. `explanation`: Continue appears |
| `beat4` | `enter` @0, `officer` @600, `follow1` @2200, `follow2` @3800, `call` @5400, `settled` @6000 | `enter`: `pressure` on (the shared red border and heartbeat start), clock `23:15`. `officer`/`follow1`/`follow2`: message arrival, vibration and ping. `call`: Minh's call, ringtone loop. `settled`: all text on screen; the sequence becomes `done` and the controller dispatches `reportBeat4Presented()` |
| `consequence` | `scene` @0, `settled` @1500 | `scene`: Consequence_Scene starts (`pressure` is already off, controller item 6). `settled`: Continue appears |

Group message count (4) and follow-up count (2) are exported constants. The UI maps them to UI_Text_Keys, so the number of keys and the number of steps cannot drift (checked by a unit test).

#### Controller (`controller.ts`)

```ts
import type {
  PresentationContract, PauseHandle, PressureWriter, StepWriter, SequenceKind,
} from '../interaction/presentationContract';

export interface PresentationClock {
  /** Running time of the current sequence in ms; frozen while it is held; 0 when none runs. */
  elapsedMs(): number;
  /** The sequence that time belongs to, or null. */
  current(): { runId: number; kind: SequenceKind } | null;
}

export interface PresentationController {
  readonly choiceGate: ChoiceGate;
  readonly presentationClock: PresentationClock;
  /** channel.pause, passed on unchanged for this spec's ACT3 screens; the controller never calls it. */
  readonly pause: PauseHandle;
  dispose(): void;
}

export function createPresentationController(args: {
  store: EngineStore;
  contract: PresentationContract;   // channel.presentationContract, the read side
  pause: PauseHandle;               // channel.pause
  pressure: PressureWriter;         // writers.pressure, written in ACT3 only
  step: StepWriter;                 // writers.step, the only StepWriter
  clock: Clock;
  audio: AudioPort;
}): PresentationController;        // no ContractReset argument: it stays inside createInteractionChannel
```

It subscribes to the store (state and events, through `store.subscribe` / `store.subscribeEvents` of `src/engine/store.ts`) and to the contract (`contract.subscribe`, for `pauseOpen`). Every entry point (state listener, event listener, contract listener, timer callback, `choiceGate.activate`) first calls `syncRun()`: if `getRunIdentity(store.getState())` differs from the Run the controller last saw, it runs item 1 before anything else. Run cleanup uses this store listener, not `channel.onRunReset`: the investigation-room design offers that hook on the channel to its own display-state modules, and the Composition_Root hands the controller only the four handles above, not the channel (IR DD-10, IR-R29.4). Then it does the following.

1. **Run change.** It cancels every sequencer and timer, stops every sound it started (loops included), clears the in-flight lock, the recorded Beat 4 Run, the report bookkeeping and the played `EventId`s, and sets `presentationClock` to none. It writes nothing to the contract and holds no `ContractReset`: the Interaction_Channel resets the contract in the same dispatch (IR-R29.4, IR DD-10). The result does not depend on which store listener runs first. If the channel's listener runs first, its reset notifies the controller's contract listener with `pauseOpen` false, and `syncRun()` there sees the new Run and cancels the held sequence instead of resuming it (R17.4). If the controller runs first, the contract still holds old-Run values until the channel's listener runs, but every read passes the current Run_Identity and gets the new-Run value by the tag (IR-R29.6), and no render happens between the two listeners because both run inside one `dispatch`. All of this is synchronous, well inside R17.1's 100 ms.
2. **Rewind.** On `SCARE_05` with `id.runId === getRunIdentity`, an `EventId` not yet played in this Run and `getPhase` ACT3, it starts the `rewind` sequence. An event with another `runId` or an id already played is dropped silently. Nothing else starts the rewind: no phase edge, no remount and no adoption.
3. **Beats.** It starts `beat2`, `beat3` and `beat4` when `getBeat` becomes 2, 3 or 4, `beat1Result` when `getTestDepositResult` becomes non-null, and `consequence` when `getConsequence` becomes non-null. A started sequence writes `{ kind, index: -1, status: 'running' }` at once, so the contract never names an earlier sequence while a later one runs. Starting `beat4` records the Beat 4 Run (`getRunIdentity` at that moment) for the report and the choice gate.
4. **Adoption.** Only at creation: if the first state the controller sees is in ACT3 and `readStep(state, contract)` is `null` (it was created after ACT3 began, for example in a test that builds the state directly), it writes `adoptedStepFor(state)`, the `done` ref of the sequence the router fallback shows, so the router gives the same screen with or without that write. It starts no sequencer and plays no sound, the ringtone included (R1.5, R9.10). In Beat 4 with no Final_Choice it also records the Beat 4 Run, writes `pressure` on (R9.4), and, if `getPhoneActions().enabled` is false and `getRestartConfirmation` is false, dispatches `reportBeat4Presented()` once, because every item is on screen at once (R9.5); the R9.6 retries then apply. A React remount is not an adoption: the controller and the contract outlive the component tree, so remounted screens read the same `presentationStep`.
5. **Pause.** On `pauseOpen` true it pauses the running sequencer, its sounds and the loops it holds (the ringtone), and freezes `presentationClock`. On false it resumes them from the held position (R5.3, R9.11 to R9.13), unless `syncRun()` found a new Run. The shared heartbeat follows the rule in "Heartbeat and red border" below.
6. **Pressure and ringtone.** The controller writes `pressure` in ACT3 only (R2.5, IR-R29.2). It writes `pressure` on (`{ on: true, periodMs: 450 }`, tagged with the Beat 4 Run) at the `beat4.enter` step. It writes it off, and stops the ringtone, in the state listener that sees, in the same Run and still in ACT3, `getFinalChoice` or `getConsequence` become non-null. Because that state listener runs inside the `choose` dispatch, before React renders, `pressure` is off no later than the render that shows the Consequence_Screen (R9.4). Investigation-room has already set `pressure` off at ACT2→ACT3 (IR-R29.5), so this spec's first write is at `beat4.enter`. The controller writes no `pressure` when the Phase leaves ACT3 and none on a Run change (item 1): the same Run leaves ACT3 only through `proceedFromConsequence()`, when `pressure` is already off, and a Restart from ACT3 changes the Run, so the Interaction_Channel's reset turns it off (IR-R29.4). So `pressure` reads off in ACT4 and right after a Restart without a write outside ACT3. The ringtone is a sound, not a contract field; the controller also stops it on a Run change (item 1) and on leaving ACT3. The `pressure` writes arrive in M2 with R9.4; M1 never writes `pressure`.
7. **Steps to contract.** Every reached step, every hold and resume and every sequence end is mirrored to `step.set(runId, { kind, index, status })` with the sequence's own Run, only while `getPhase` is ACT3. Nothing is written at ACT3→ACT4; `readStep` makes `presentationStep` read as none in ACT4.
8. **Report.** See `beat4Reporter` below.
9. **Beat 4 state.** See "Beat 4 states" below.

#### Beat 4 reporter (`beat4Reporter.ts`)

A pure decision function plus the controller bookkeeping around it.

```ts
export type ReportContext = {
  sequenceRunId: number;          // run recorded when the beat4 sequence started
  currentRunId: number;           // getRunIdentity
  beat: Beat | null;              // getBeat
  presented: boolean;             // getPhoneActions()?.enabled === true
  sequenceComplete: boolean;      // step 'settled' reached, or Beat 4 adopted as done
  restartConfirmationVisible: boolean; // getRestartConfirmation
};
export type ReportTrigger = 'settled' | 'adopted' | 'pauseClosed' | 'confirmationCancelled';

export function shouldReport(trigger: ReportTrigger, ctx: ReportContext): boolean;
```

`shouldReport` is true only when `sequenceRunId === currentRunId`, `beat === 4`, `sequenceComplete`, `!presented` and `!restartConfirmationVisible` (the Engine ignores everything but Confirm and Cancel while the confirmation is visible, `src/engine/handlers/restart.ts`, so a report then would be lost). Triggers:

- `settled`: the `settled` step is reached (R9.5). In play this is the only time the first report is sent.
- `adopted`: the controller was created over Beat 4 with no `presentationStep` (controller item 4); every item is shown at once, so the items have fully appeared (R9.5).
- `pauseClosed`: `pauseOpen` goes true to false (R9.6).
- `confirmationCancelled`: `getRestartConfirmation` goes true to false and the state is still ACT3 in the same run (R9.6).

`shouldReport` returns false once `presented` is true, so after the Engine accepts the first report no retry fires. In normal play the retry never fires, because the sequence is held while the pause is open and so cannot complete while the confirmation is visible. The retry is defensive, for a report dropped by the Engine for any reason. Tests drive it by calling the trigger directly. Note: `investigation-room` R22.5 sends Cancel back to the Pause_Menu, so `pauseOpen` stays true after `confirmationCancelled`. The report may therefore be sent while the held presentation is still held. That is harmless: the sequence is already complete, and the report is a plain Action.

#### Beat 4 states (`beat4State.ts`)

Beat 4 has three explicit states, derived purely from the Engine state and the current `StepRef`:

```ts
export type Beat4State = 'running' | 'done' | 'chosen';

/** null outside Beat 4 and its Final_Choice. */
export function beat4StateOf(state: EngineState, ref: StepRef | null): Beat4State | null;
```

- `running`: `getBeat` is 4 and `ref` is a `beat4` ref with status `running` or `held`. The message sequence is playing or held by the pause.
- `done`: `getBeat` is 4 and `ref` is a `beat4` ref with status `done`, or there is no ref (router fallback, adoption). Every item is shown; the report is sent (`enabled` true) or waits for a retry (`enabled` false).
- `chosen`: `getPhase` is ACT3 and `getFinalChoice` is non-null. Beat 4 has ended.

| Situation | `running` | `done` | `chosen` |
|---|---|---|---|
| On screen | The items whose step is reached; HUD `23:15`; `pressure` on from `enter` | Every item | Phone_Action_Buttons removed (R10.5). In the same dispatch `getConsequence` becomes non-null and `consequence` starts, so the next render is the Consequence_Screen. Only the Case_Data-mismatch guard shows Beat 4 in this state, without buttons |
| Phone_Action_Buttons | Shown, disabled (`enabled` false); the gate refuses `notEnabled` | Enabled while `enabled` is true and no in-flight lock is held; disabled otherwise | Removed; the gate refuses `alreadyChosen` |
| Sounds | Vibration and ping per officer message, ringtone loop from `call`; the shared heartbeat from `pressure` | Ringtone loop and heartbeat at a fixed rhythm, no new Pressure_Effect (R12.4) | Ringtone stopped and `pressure` off in the state listener of the `choose` dispatch (controller item 6) |
| Remount | Rebuilt from `{ beat4, i, running }`: the same items, no arrival replayed; the sequencer goes on in the controller | Rebuilt from `{ beat4, last, done }` or from no ref: every item at once, no arrival step, no sound replayed, no report (R9.10) | The Consequence_Screen from the `consequence` ref, or from no ref with its content shown |
| Pause opens, then closes | Sequencer held at step i (`held`), its sounds and the ringtone paused at their positions, heartbeat held; on close it resumes with the remaining time and shows no item again (R9.11 to R9.13) | Ringtone paused at its position by the controller, heartbeat held; on close both resume, and with `enabled` false the close sends the R9.6 retry | Holds the `consequence` sequence; no Beat 4 sound is left to hold |
| Held Enter (`repeat`) | Focus is on the thread region, which records nothing (R10.6); disabled buttons take no focus; nothing is dispatched | On a focused enabled button the first keydown is one activation; every keydown with `repeat` is prevented and refused (`repeat`). If that `choose` is not recorded, the buttons come back and the held key sends nothing more (R10.4, R10.11) | No buttons; nothing to activate |
| Restart confirmed (from the Pause_Menu) | Sequencer cancelled, sounds stopped, no report, no later step (R9.15, R17.4) | Ringtone stopped, in-flight lock and Beat 4 Run cleared; `pressure` reads off by the tag and the channel's reset | The `consequence` sequence cancelled (R17.1) |
| Language change | Text re-renders; step, timers and sounds unchanged (R20.2) | Buttons keep their enabled state and focus; the in-flight lock is untouched because it lives in the controller | Same Consequence; no control returns to Beat 4 (R10.5) |

Each cell is an example test with `FakeClock` and `FakeAudio` against the real store (see Testing Strategy).

#### Choice gate (`choiceGate.ts`)

```ts
export type ActivationInput =
  | { kind: 'click'; detail: number }   // MouseEvent.detail: 1 for a single click, 2+ for later clicks of a multi-click
  | { kind: 'key'; repeat: boolean };   // Enter or Space keydown on the focused button

export type ChoiceRefusal =
  | 'repeat' | 'multiClick' | 'inFlight' | 'notEnabled' | 'alreadyChosen'
  | 'paused' | 'restartConfirmation' | 'otherRun' | 'unlisted';

export type ChoiceResult =
  | { kind: 'refused'; reason: ChoiceRefusal }   // nothing dispatched
  | { kind: 'recorded'; choice: ChoiceId }       // one choose dispatched and recorded
  | { kind: 'notRecorded' };                     // one choose dispatched, getFinalChoice still null

export type ChoiceGateSnapshot = { readonly runId: number; readonly inFlight: boolean };

export interface ChoiceGate {
  activate(phoneAction: PhoneAction, input: ActivationInput): ChoiceResult;
  subscribe(listener: () => void): () => void;
  getSnapshot(): ChoiceGateSnapshot;   // same object between changes, for useSyncExternalStore
}
```

`activate` runs synchronously inside the button's input handler:

1. `syncRun()` (controller item 1).
2. It refuses, dispatching nothing, when the input is a key event with `repeat` set (`repeat`); a click with `detail > 1` (`multiClick`); the in-flight lock is held (`inFlight`); `getPhoneActions(state)?.enabled !== true` (`notEnabled`); `getFinalChoice(state) !== null` (`alreadyChosen`); `contract.getPauseOpen()` is true (`paused`); `getRestartConfirmation(state)` is true (`restartConfirmation`); `getRunIdentity(state)` differs from the Beat 4 Run the controller recorded (`otherRun`); or `phoneAction` is not one of the `phoneAction` values `getPhoneActions(state).actions` lists (`unlisted`).
3. It sets the in-flight lock `{ runId }` and notifies its subscribers, so all three buttons render disabled and a second activation in the same tick is refused (`inFlight`).
4. It calls `store.dispatch(choose(phoneAction))`. `dispatch` is synchronous, and `activate` is called only from input handlers, never from a store listener, so the Action is processed, not queued, before `dispatch` returns.
5. It reads `getFinalChoice(store.getState())`. Non-null: it returns `recorded`; the lock stays held for the rest of the Run, the Beat 4 state is `chosen` and the buttons are removed (R10.5). Null: it releases the lock, notifies, and returns `notRecorded`; the buttons return to their R10.2 state (enabled while `enabled` is true), so the Player is never left without a working button, and nothing more is sent until a new activation (R10.11).

The lock lives in the controller, not in a component, so a remount and a Language change keep it; it clears on a Run change (controller item 1). Under the R10.4 preconditions the Engine records the first `choose`: it records `choose` in Beat 4 with Beat4_Presented and no Final_Choice (`src/engine/handlers/flashback.ts`); `getPhoneActions` is non-null only in ACT3 Beat 4, with `enabled` equal to Beat4_Presented (`src/engine/selectors.ts`); and while the Restart_Confirmation is visible only confirm and cancel pass (`src/engine/handlers/restart.ts`). So at most one Final_Choice is recorded per Run and, in every reachable state, at most one `choose` is dispatched per Run (R10.4, D-11). The `notRecorded` path cannot be reached through the real Engine; it is a guard, tested with a fake store that drops `CHOOSE`.

`PhoneActionButtons` passes the `phoneAction` value it rendered from `getPhoneActions` (R2.4); the gate checks it against the Selector again at activation.

#### Heartbeat and red border (investigation-room's single renderer and player)

The red border and the heartbeat are investigation-room's single `RedBorder` (`src/ui/effects/RedBorder.tsx`) and single `HeartbeatPlayer` (`src/ui/effects/HeartbeatPlayer.tsx`, driving the `HeartbeatAudio` port of `src/app/heartbeatAudio.ts`), mounted once in the Effect_Layer from ACT1 through ACT4. Both read `contract.getPressure(getRunIdentity())` and `contract.getPauseOpen()` in every Phase and take their state from the one pure rule `pressurePlayback(pressure, pauseOpen)` (`src/ui/effects/pressurePlayback.ts`: `off`, `running` or `held`) (IR-R23.11, IR DD-14). This spec adds none of them: no second renderer, no heartbeat cue, no audio helper. In ACT3 it only writes `pressure` (controller item 6), and the controller holds and cancels only its own sequencer sounds (ringtone, vibration, pings).

The investigation-room design fixes the hold rule this spec needs for RD-R5.3, R9.12 and R9.13 (IR DD-14, DD-20, section "Light scares and Pressure_State"):

- In every Phase, ACT3 included, while `pauseOpen` is true and `pressure` is on, `HeartbeatPlayer` pauses the heartbeat at its playback position and `RedBorder` holds its pulse phase (`held`). When `pauseOpen` becomes false, both continue from the held position, so they stay on the same beat.
- `pressure` does not change on a pause; this spec writes nothing to `pressure` when the pause opens or closes.
- A Restart confirmed while paused resets the contract, so `pressure` reads off and the player calls `stop()` instead of `resume()` (R17.4).
- Under Reduce effects the border is steady whenever `pressure` is on, ACT3 included, and the heartbeat sound is unchanged (R18.4, R18.5).

#### Pure helpers

- `rewindClock.ts`: `spinClockLabel(elapsedMs, reduce): string | null`. Returns `HH:MM` text for `0 <= elapsed < SPIN_END (3400)`, else `null` (the UI then shows `getClockLabel`). Full: `minutes = 1420 - floor(e / 20)`. Reduced: `minutes = 1420 - floor(e / 334) * 17`, which changes at most 3 times per second at the same average rate. The only literal clock text in the game (requirements R20.1 exception).
- `effects.ts`: the effect catalogue with `full` and `reduced` variants and each effect's flash times, used by the flash-budget test (R18.7). `variantOf(effectId, reduceEffects)` returns the variant; nothing else about an effect depends on Reduce effects (R18.1).
- `router.ts`: `readStep(state, contract)`, `act3ScreenFor(state, ref)` and `adoptedStepFor(state)`, see "Router" under `src/ui/flashback`. Pure, so it is testable here.
- `progress.ts`: `progressOf(kind, stepRef)` returns `{ reached: number; done: boolean }` for a sequence kind given the effective `StepRef` (`ref ?? adoptedStepFor(state)`). Kinds are ordered `rewind < beat1Result < beat2 < beat3 < beat4 < consequence`. A kind earlier than the ref's kind is complete; a later kind has not started; the same kind uses the ref. This makes screens independent of history.

### `src/world/flashback`

Everything here is inside the one `<Canvas>` that `investigation-room` owns. One Canvas and one Room geometry stay mounted from ACT1 through ACT4 (IR DD-13); `src/app` fills the Canvas's scene slot by Phase, and from the ACT3_Handoff the slot holds this spec's `FlashbackDirector`. From then on this spec owns the ACT3 visuals and the camera (`cameraOwner(phase)` names `CameraRig` in ACT3). In ACT4 the Debrief_Screen is shown above the canvas layer and the World shows no interactive Room content (R4.7).

| File | Responsibility | Milestone |
|---|---|---|
| `roomLook.ts` | `roomLookFor({ phase, beat, outcome, rewindStep, beat3Step }) => RoomLook`, a pure total function | M1 |
| `seatFraming.ts` | Seat_View framings table, offsets from `DESK_ANCHOR`, and `framingFor(look)` | M1 |
| `FlashbackDirector.tsx` | Reads state, `presentationStep` and `presentationClock`; renders investigation-room's `PresentProps` until the rewind `switch` step and `FlashbackProps` from it on; applies `RoomLook` to lights; mounts `CameraRig` | M1 |
| `FlashbackProps.tsx` | Flashback_State props: chair in front of the Desk, intact passbook, phone beside the hand, heavy rain, swaying curtain | M1 |
| `FlashbackLights.tsx` | Lighting modes: `dark`, `warmDim`, `coldRed`, with fade times | M1 (steps), M2 (Reduce fades) |
| `CameraRig.tsx` | Eased move between framings in presentation time; shake impulse; writes the camera only while `cameraOwner(getPhase)` names it | M1 (framing), M2 (shake) |
| `PhoneVibration.tsx` | Vibrates the phone prop on message-arrival steps | M2 |

```ts
export type RoomLook = {
  variant: 'present' | 'flashback';
  lights: 'present' | 'dark' | 'warmDim' | 'coldRed';
  laptop: 'redText' | 'greenProfit' | 'redFrozen';
  phone: 'faceDownShelf' | 'onDeskIdle' | 'screenOff';
  rain: 'present' | 'heavy';
  framing: 'spawn' | 'beat1' | 'beat2' | 'beat3' | 'beat4' | 'consequence';
};
```

`roomLookFor` rules, from the requirements:

- ACT1/ACT2: Present state, `lights: 'present'`, `laptop: 'redText'`, `phone: 'faceDownShelf'`. In these Phases the scene slot holds investigation-room's content and nothing of this spec is mounted; the function still returns the Present state so it is total and a new Run shows no Flashback prop (R17.5).
- ACT3 before the rewind `switch` step: Present variant (investigation-room's `PresentProps` still shown) with `lights: 'dark'` from `cut` on.
- ACT3 from `switch` on: `variant: 'flashback'`, passbook intact, chair in front of the Desk, no aftermath prop, phone `onDeskIdle`, `rain: 'heavy'` (R4.2, R4.3, R4.8).
- Lights: `dark` during `cut` to `relight`, `warmDim` and `greenProfit` in Beats 1 and 2 and Beat 3 before `frozen`, `coldRed` and `redFrozen` from Beat 3 `frozen` through Beat 4 and the Consequence (R4.4, R4.5).
- Consequence `neutral`: `phone: 'screenOff'` (R11.3).
- ACT4: `framing: 'consequence'`, no interactive prop; the Debrief screen sits above it. No camera writer acts in ACT4, so the camera keeps that last framing.

Seat_View framings are eye height 1.2 m seated, at the Desk, looking at the laptop. `beat1`/`beat2` centre the laptop with the phone at the edge of view, `beat3` is tighter on the laptop, `beat4` lowers and turns toward the phone next to the hand, `consequence` is wider. Coordinates are offsets from `DESK_ANCHOR` (`{ x: -1.1, y: 0.74, z: -0.95 }`, exported by `src/world/room/layout.ts`). The Camera moves only between these framings, eased over 800 ms of presentation time; there is no Player control (D-1).

**Present props and the switch.** `FlashbackDirector` renders investigation-room's exported `PresentProps({ visible, lighting: 'present' | 'dark' })` (IR DD-13, "Room blockout") from `RoomLook`, which it computes from the reached rewind step:

| Rewind progress | `PresentProps` | `FlashbackProps` |
|---|---|---|
| first ACT3 frame until `cut` | `visible: true, lighting: 'present'` | not mounted |
| from `cut` until `switch` | `visible: true, lighting: 'dark'` | not mounted |
| from `switch` on | `visible: false` (or unmounted; same frame) | mounted |

So the Present dressing is hidden only while the Room is dark, and the Player never sees the Present props leave a lit Room. With Reduce effects off the Present lights go out in the `cut` frame. With Reduce effects on, `PresentProps` itself fades them out over 600 ms (R18.2's at least 0.5 s), advancing by frame delta only while `pauseOpen` is false and ending before `switch` at 1600 ms (IR "Room blockout"); this spec does not fade the Present lights itself and passes `PresentProps` no `presentationClock` or `presentationStep`. The Room geometry is shared and never remounted (R4.1). This spec adds no prop to investigation-room's `Room`.

**One camera writer per frame.** `CameraRig` computes its pose in a pure `cameraRigFrame(phase, look, elapsedMs, from)` that returns a pose only when investigation-room's `cameraOwner(phase)` names `CameraRig`, and `null` otherwise. Both camera writers read `getPhase(store.getState())` inside the frame callback, not a value captured at render, so on the frame of the ACT2→ACT3 edge both see the same Phase and exactly one owner acts. From the edge until the `switch` step `CameraRig` holds the pose `PlayerRig` left; at `switch`, while the Room is dark, it places the camera at the `beat1` framing in one step (R3.2). Later framing changes ease over 800 ms.

World never reads text. Anything the Player reads comes through UI.

### `src/ui/flashback`

| File | Responsibility | Milestone |
|---|---|---|
| `Act3Screens.tsx` | Mounts `Act3Hud`, `useAct3Keys`, and the screen chosen by `act3ScreenFor` | M1 |
| `Act3Hud.tsx` | Objective and question (`getStage`), clock (`getClockLabel`), Pause button | M1 |
| `SpinClock.tsx` | Shows `spinClockLabel` during the rewind, else `getClockLabel` | M2 (M1 shows `23:40` then the label) |
| `RewindScreen.tsx` | The only screen while the rewind runs: no Beat_Panel, no ACT3 control | M1 |
| `VhsNoise.tsx` | Noise layer in the Effect_Layer, still dim variant under Reduce | M2 |
| `BeatPanel.tsx` | Common frame: narration, body slot, Continue_Control | M1 |
| `Beat1Panel.tsx` | Ad, 2,000,000 VND order, `[Confirm]`, result, explanation | M1 (text), M2 (flash, fireworks) |
| `Beat2Panel.tsx` | Deposit and withdrawal, group messages, explanation | M1 |
| `Beat3Panel.tsx` | Last-slot message, frozen balance, "User does not exist", explanation | M1 |
| `Beat4Panel.tsx` | Message thread, Minh's call, `PhoneActionButtons` | M1 |
| `ConsequenceScreen.tsx` | Title, text, money line, scene slot, Continue | M1 |
| `ConsequenceScene.tsx` | Three scenes (bad, neutral, best) | M2 (M1 shows the still Seat_View) |
| `ContinueControl.tsx` | Button with the multi-click guard | M1 |
| `useAct3Keys.ts` | Esc opens the Pause_Menu | M1 |
| `useFocusRestore.ts` | Returns focus after the Pause_Menu closes | M1 |
| `uiKeys.ts` | UI_Text_Key id constants for this spec; their VI and EN values live in `src/locales/ui.vi.ts`/`ui.en.ts` and are read through `t(language, key, vars)` | M1 |
| `GreenFlash.tsx`, `Fireworks.tsx` | Beat 1 result effects with Reduce variants | M2 |

**Router.** `act3ScreenFor(state, ref)` (`src/presentation/router.ts`) takes the Engine state and `readStep(state, contract)`, which may be `null`, and returns one of `{ kind: 'rewind' }`, `{ kind: 'beat', beat: 1..4 }`, `{ kind: 'consequence' }`:

1. `ref` is a `rewind` ref with status `running` or `held`: `rewind`.
2. Otherwise the screen comes from Selectors alone: `getConsequence` non-null gives `consequence`; `getFinalChoice` non-null with `getConsequence` null gives Beat 4 with the buttons removed (the Case_Data-mismatch guard, see Error Handling); else `getBeat` gives the Beat. `getTestDepositResult` and `getPhoneActions` decide what that screen shows (the Beat 1 result, the Beat 4 buttons).

It always returns exactly one screen. With `ref === null` (a fresh mount, a remount over a controller created after ACT3 began, or a contract just reset) panels use `adoptedStepFor(state)`, the `done` ref of the shown screen's sequence (`rewind` for Beat 1 before Confirm, `beat1Result` after it, `beat2`, `beat3`, `beat4`, `consequence`), so the screen shows with its content already shown. The rewind screen needs a `rewind` ref, and only a newly delivered SCARE_05 writes one (controller item 2), so a remount never replays the rewind. `act3ScreenFor(state, null)` equals `act3ScreenFor(state, adoptedStepFor(state))`, which is what controller item 4 writes on adoption, so the router and adoption agree.

**Reading state.** Components use a `useSyncExternalStore` hook over `store.subscribe` and `store.getState`, a second one over `contract.subscribe` and `contract.getSnapshot` (IR-R29.7), and a third one over `choiceGate.subscribe` and `choiceGate.getSnapshot` for the Beat 4 buttons (mirroring `investigation-room` R3.8's own hook requirement). Each file imports only selectors. Selector results that build new arrays are memoized on the state snapshot, as the Engine's own note in `src/engine/selectors.ts` says. Continuous visuals read `presentationClock.elapsedMs()` in `useFrame` (World) or in a `requestAnimationFrame` loop started in an effect with cleanup (UI, `SpinClock`).

**Screens gated by progress.** Each panel shows an item when `progressOf(kind, ref).reached >= itemStep`. Examples: Beat 2 shows group message `k` when `reached >= k - 1`; the Beat 2 explanation and Continue appear when `reached >= explanation`. Beat 1 additionally requires `getTestDepositResult() !== null`; the explanation shows only when the Engine returned its key and the `explanation` step was reached. So the Engine says what exists, and the sequence says when it appears.

**Beat 4.** Items follow `progressOf('beat4', ref)`: officer message at `officer`, follow-ups at `follow1` and `follow2`, Minh's call at `call`. No explanation line is shown (R9.7). `PhoneActionButtons` renders the three entries of `getPhoneActions` in the order returned, with `captionKey`, and follows `beat4StateOf` (see "Beat 4 states"). Focus lands on the message thread region (`tabIndex={-1}`), so no button holds default focus (R10.6).

**Phone button activation.** `onClick` calls `choiceGate.activate(phoneAction, { kind: 'click', detail: event.detail })`. `onKeyDown` for Enter and Space calls `preventDefault()` (so the browser synthesizes no click from the key) and then `choiceGate.activate(phoneAction, { kind: 'key', repeat: event.repeat })`; `onKeyUp` for Space also calls `preventDefault()`. So each key press reaches the gate once, as a key event, and a held key reaches it only as refused repeats. The buttons are disabled when `getPhoneActions().enabled` is false or the gate snapshot has `inFlight` true, and removed when `getFinalChoice()` is non-null (R10.5). The gate sets `inFlight` before it dispatches, so the input event that dispatches `choose` disables all three (R10.3); if the `choose` is not recorded, `inFlight` is false again when `activate` returns and the buttons are back in their R10.2 state (R10.11).

**Multi-click guard.** `ContinueControl` and the Debrief restart buttons ignore a `click` whose `detail > 1` (the second click of a double click; keyboard activations have `detail 0`). Without this, a double click on the Consequence Continue could land its second click on a Debrief restart button in the same screen position. This goes slightly beyond R16.1/R16.3 and keeps "once per activation".

**Pause.** The HUD Pause button and `useAct3Keys` open the Shared_Pause_Component by calling `controller.pause.open()`, which is `channel.pause`, the same `PauseHandle` investigation-room's `PauseMenu` uses (IR-R29.3, IR DD-10). `useAct3Keys` registers a capture-phase `keydown` listener on `window` that records whether the pause was open at the start of the event, and a bubble-phase listener that opens the pause on Esc only if it was not. That stops the same Esc that closes the Pause_Menu from reopening it. Tab, Q, H and E have no handler in ACT3; Tab keeps normal browser focus order.

**Focus.** `useFocusRestore` stores `document.activeElement` when `pauseOpen` goes true and restores it when it goes false (R5.4). It is idempotent with the `investigation-room` component's own restore.

### `src/ui/debrief`

| File | Responsibility | Milestone |
|---|---|---|
| `DebriefScreen.tsx` | `DECODED` stamp, timeline, skills, alternatives, news, scammed line, fiction note, language control, restart buttons; focus on heading | M1 |
| `SkillResults.tsx` | The five results in returned order; mistaken-transfer line and share invite beside the right skill | M1 |
| `AlternativeConsequences.tsx` | Title, text, money of each of the two other outcomes, read-only | M1 |
| `NewsLinks.tsx` | `<a href={url} target="_blank" rel="noopener noreferrer">`, title, description, language note | M1 |
| `DebriefLanguage.tsx` | VI / EN control dispatching `setLanguage` | M1 |
| `RestartButtons.tsx` | `restartPlayAgain()` and `restartToBoard()`, ignore `repeat` and `detail > 1` | M1 |
| `RuleCardButton.tsx` | `[Download Family Rule Card]`, error text on failure | M2 |
| `ruleCard/layout.ts` | Pure text layout for the 1080 × 1920 card | M2 |
| `ruleCard/contrast.ts` | Contrast ratio formula | M2 |
| `ruleCard/draw.ts` | Canvas 2D drawing from a layout | M2 |
| `ruleCard/export.ts` | Font wait, draw, `toBlob`, download, run-change guard | M2 |
| `assets/fonts/` | One Vietnamese-capable font file shipped in the build, with its license recorded | M2 |

The Debrief reads only `getDebrief` and `getPreferences` (`getSkillResults` is embedded in `getDebrief`'s own result and is not read a second time). It shows no ending title (requirements C-5: the title is on the Consequence_Screen only). If `getDebrief()` is `null` in ACT4 (not reachable through play — `getDebrief` only returns `null` when `getFinalChoice()` is also `null`, which cannot happen once ACT4 is reached through the Engine's own transition table — but the Selector's type allows it), it shows a short localized notice and both restart buttons so the Player is never stuck (see Error Handling).

**Rule Card.** This design proposes drawing the card with the browser's built-in **Canvas 2D API** (`HTMLCanvasElement.getContext('2d')`, `CanvasRenderingContext2D.fillText`, `measureText`, `canvas.toBlob('image/png')`). No new dependency, because:

- The requirement is a single static 1080×1920 PNG with three short paragraphs of text — no layered DOM, no CSS, no screenshot of live content — so DOM-to-image conversion (and its usual dependency, `html2canvas` or `dom-to-image`) solves a harder problem than this one has.
- Canvas 2D ships in every browser `tech.md` targets; it needs no `package.json` entry, so it adds zero bytes, zero version risk and zero Context7 lookup.
- `measureText` gives the pure word-wrap layer (`ruleCard/layout.ts`) real character widths once a font is loaded, satisfying R14.4's line-width and font-size requirements without guessing character widths.

If a future task finds Canvas 2D text metrics insufficient for Vietnamese diacritic shaping on some target browser, the fallback is an SVG `<text>` drawn into an `<img>` via a data URL, still dependency-free; this is noted as a fallback, not built now (YAGNI).

1. `export.ts` captures the Language at the moment of the click (R20.3) and the `runId`;
2. awaits `document.fonts.load()` for the shipped font; if it rejects, shows the error and stops (R14.3, R14.6);
3. draws on a 1080 × 1920 canvas, `toBlob('image/png')`; a `null` blob is an error;
4. re-checks `getRunIdentity() === runId`; if the run changed it discards the blob and downloads nothing (R17.1);
5. downloads `family-rule-card-vi.png` or `family-rule-card-en.png` through an object URL that is revoked afterward.

It dispatches no Action and makes no network request (R14.5). The three rule texts and the card title come from `getDebrief().ruleCardKeys` (already defined in `src/engine/selectors.ts`, backed by `src/engine/textkeys.ts` `debriefRuleKey` and the `debrief.rule.1..3` locale entries already authored in `src/locales/en.ts` / `vi.ts`); this design adds no new Engine or locale key for rule text.

### `src/app`

This spec specifies the `src/app` pieces below; the toolchain integration task owns `src/app` and lands them (IR DD-18).

`src/app/presentation.ts` builds the browser Clock (wrapping `setTimeout`, `clearTimeout`, `performance.now`) and the Web Audio port (M2), calls `createPresentationController` with `channel.presentationContract`, `channel.pause`, `writers.pressure` and `writers.step`, and returns the controller. `compose.ts` calls it once, after `const { channel, writers } = createInteractionChannel(store)`, so the controller's store subscriptions come after the channel's; the design does not depend on that order (controller item 1). The result `ok: true` carries `presentation` (the controller) next to the channel, as the investigation-room design's `compose.ts` bullet lists; `writers` is not returned, and only the controller receives `writers.step` (IR DD-10). The controller is created before React mounts, so React's store subscriptions come after it. Nothing in `src/app` resets the contract for this spec, and the `ContractReset` never leaves `createInteractionChannel`; the channel resets the contract (IR-R29.4). `App.tsx` routes ACT3 to `Act3Screens` (with investigation-room's Top_Layer, the Shared_Pause_Component, still available) and ACT4 to `DebriefScreen` above the canvas layer; in ACT3 and ACT4 it fills the one Canvas's scene slot with `FlashbackDirector` (IR DD-13).

The Web Audio port starts only after the first Player gesture (matching `investigation-room` R4.6) and builds each cue from a short CC0 file or from oscillator and noise synthesis. The choice is made in the M2 audio task; the port hides it. Any file is recorded in the asset credits file per `tech.md` ("Assets").

### Dependencies and handoffs

What this design takes from `investigation-room`, by the names its design gives them:

- `src/interaction/presentationContract.ts`: the contract types and write-handle types, and the one instance created inside `createInteractionChannel` (IR-R29.1, IR DD-10). This spec's controller receives `channel.presentationContract`, `channel.pause`, `writers.pressure` and `writers.step` from the Composition_Root, never the `ContractReset`, and the channel resets the contract on a Run change (IR-R29.4, IR DD-10).
- `channel.pause.open()` (passed on as `controller.pause`) to open the Shared_Pause_Component from ACT3 screens (IR-R1.8, IR-R29.3).
- `PresentProps({ visible, lighting: 'present' | 'dark' })` with its 600 ms Reduce-effects fade, and `DESK_ANCHOR`, from `src/world/room`, `cameraOwner(phase)`, and the one Canvas with the scene slot `src/app` fills (IR DD-13).
- The Effect_Layer and the five-layer stacking (IR-R2.6), the single `RedBorder` and `HeartbeatPlayer` reading `pressure` in every Phase through `pressurePlayback`, with the pause hold (IR-R23.11, IR DD-14, DD-20), and `pressure` set off at ACT2→ACT3 before this spec writes (IR-R29.5).
- `lang` attribute handling (IR-R25.5), and the Language and Reduce effects Action wiring (`setLanguage`, `setReduceEffects`).
- A key router that stops handling Tab, Q, H and E as room controls outside ACT1/ACT2 (IR-R1.2, IR-R11.5).
- `t(language, key, vars)` in `src/locales` and the UI locale files `src/locales/ui.vi.ts`/`ui.en.ts` (IR DD-16).
- The shared E2E helper `tests/e2e/helpers/journey.ts` with `playToAct3Handoff(page)` (IR-R27.5, IR DD-18).

Handoffs that land outside this spec's paths:

- **Root config and `src/app`.** This spec adds no root config. `package.json`, the lockfile, `src/app` (including `src/app/presentation.ts` and the `compose.ts`/`App.tsx` lines above), `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js` (the `src/presentation` boundary rule) and CI belong to the toolchain integration task (IR DD-18).
- **UI locale values.** The VI and EN values of this spec's UI_Text_Keys, the C-6 Phone_Action labels included, go in `src/locales/ui.vi.ts`/`ui.en.ts`, owned by one integration task per wave. They are not added to the engine locale files `src/locales/vi.ts`/`en.ts`, whose key sets `src/cases/case-01.test.ts` locks.
- **C-7 trims.** The trims of `beat.1.content`, `beat.2.content` and `beat.3.content` in `src/locales/vi.ts`/`en.ts` change values only and keep the key sets. They are done by a content task that runs after investigation-room's script/locale content task, because both edit the same files.
- **C-8 and C-9.** The approved §4 and §5 wording is applied by investigation-room's script/locale content task (requirements D-11); this design already assumes it (the officer only sends texts, Minh is the only caller, the passbook is intact at 23:15).

Start order. No task starts before the steering PR is merged ("Open items", item 5). The pure controller, router, clock and gate work (`src/presentation`, `roomLook`, `seatFraming`) can start once `src/interaction/presentationContract.ts` exists (investigation-room M1); its tests use Engine states reached with the Engine's own helpers (`src/engine/__fixtures__/`). Screens need the real Engine path into ACT3 and the one Canvas. The end-to-end journeys need investigation-room M3 (the Reconstruct press and the ACT3_Handoff).

## Data Models

### Presentation state (display only, never in the Engine)

| Name | Shape | Writer | Reset |
|---|---|---|---|
| `pauseOpen` (contract) | `boolean` | `investigation-room`'s `PauseHandle` (its `PauseMenu` and this spec's ACT3 screens) | false on new Run, by the Interaction_Channel |
| `pressure` (contract) | `Tagged<PressureState>` | `investigation-room` (ACT1/2, `FloodPressureSource`), controller (ACT3 only) | off on new Run by the Interaction_Channel, and whenever the tag differs from the current Run; already off before ACT4 (controller item 6) |
| `presentationStep` (contract) | `Tagged<StepRef \| null>` | controller only, in ACT3 | null on new Run by the Interaction_Channel and whenever the tag differs; reads as none in ACT4 through `readStep` |
| `presentationClock` | `elapsedMs(): number`, read per frame; frozen while held | controller | none (0) on new Run |
| `inFlight` lock | `{ runId } \| null` inside the controller | choice gate | cleared on new Run; released when a dispatched `choose` is not recorded |
| `beat4RunId` | `number \| null` inside the controller | controller, when `beat4` starts or is adopted | cleared on new Run |
| live sequencer and held loops | at most one `Sequencer`, plus the ringtone handle once `beat4` is done | controller | cancelled and stopped on new Run |
| `playedEvents` | set of `EventId` inside the controller | controller | cleared on new Run |

Nothing here records a Beat, a deposit result, a Phone_Action enabled state, a choice, a Consequence or a Skill_Level (requirements R2.6). Those come from Selectors listed in "Engine surface used" above.

### Fixed data

- **Sequence table** (above), in `sequences.ts`.
- **Seat_View framings**, in `seatFraming.ts`: six entries keyed by `RoomLook.framing`.
- **Effect catalogue**, in `effects.ts`:

| Effect | Full | Reduced | Flash times (ms, within its sequence) |
|---|---|---|---|
| Rewind light cut | lights out at once | fade over 600 ms, done by investigation-room's `PresentProps` (`lighting: 'dark'`, IR DD-13) | 0 |
| VHS noise | animated noise | still dim overlay | none (noise is not a luminance flash) |
| Spin clock | 1 min per 20 ms | at most 3 changes per second | none |
| Beat 1 flash | one bright green flash, fireworks | one green tint over at least 500 ms, still highlight | 0 |
| Beat 3 shake | canvas shake | motionless highlight | none |
| Phone vibration | shake | motionless highlight | none |

Each effect's timing and trigger step are the same in both variants (R18.1). The catalogue test checks that no one-second window holds more than three flash times (R18.7). The red border and the heartbeat are not in this catalogue: investigation-room's single `RedBorder` and `HeartbeatPlayer` draw them from `pressure` (pulse, or steady under Reduce effects, R18.4, IR DD-14), and neither is a luminance flash.

- **Audio cues**, listed in `CueId`, attached to steps in `sequences.ts`. The heartbeat is not a `CueId`.

### UI_Text_Keys

New keys go in the UI locale files `src/locales/ui.vi.ts` and `src/locales/ui.en.ts` (owned by one integration task per wave) and are read through the shared `t(language, key, vars)` helper of `src/locales`; none goes in the engine locale files `src/locales/vi.ts`/`en.ts`. They follow the existing dot-separated style: `ui.flashback.pause`, `ui.flashback.continue`, `ui.flashback.beat1.confirm`, `ui.flashback.beat1.ad`, `ui.flashback.beat1.order`, `ui.flashback.beat2.group.1` to `.4`, `ui.flashback.beat3.lastSlot`, `ui.flashback.beat3.frozen`, `ui.flashback.beat3.gone`, `ui.flashback.beat4.followup.1` and `.2`, `ui.flashback.beat4.thread`, `ui.flashback.phone.transfer`, `ui.flashback.phone.decline`, `ui.flashback.phone.answer`, `ui.debrief.stamp`, `ui.debrief.heading`, `ui.debrief.alternatives`, `ui.debrief.download`, `ui.debrief.cardError`, `ui.debrief.playAgain`, `ui.debrief.backToBoard`, `ui.debrief.language`, `ui.debrief.unavailable`. VI and EN wording follows requirements R20.4 where the script fixes it. Follow-up officer messages add no plot fact absent from script §6 and §9 (R9.8). Phone labels are at most 24 characters in both Languages (R10.8); a locale test checks it. Rule Card text is **not** a new key: `debrief.rule.1`, `.2`, `.3` already exist in `src/locales/en.ts` / `vi.ts` and are exposed through `getDebrief().ruleCardKeys`.

## Correctness Properties

_A correctness property is a characteristic or behavior that should hold true across all valid executions of a system, stated formally. These statements bridge human-readable specifications and machine-verifiable correctness guarantees._

Reflection on the prework: the prework marked these as property-testable: sequencer replay and ordering (R3.6, R9.11, R9.14), pause equivalence (R5.3), stale-run discard (R9.15, R17.1 to R17.4), audio hold and resume of this spec's own cues (R9.12, R9.13), the Beat 4 report rules including the adoption trigger (R9.5, R9.6), the choice gate preconditions and its in-flight lock (R10.2, R10.3, R10.4, R10.7, R10.11), the router with its no-step fallback and adoption (R1.5, R9.10), Preference invariance (R18.1, R18.6, R20.2), the spin clock (R3.7, R18.2), the Room look (R4.2 to R4.5, R4.8, R11.3, R17.5), the Rule Card layout (R14.1, R14.4) and the contract tags with either listener order on a Run change (R2.5). Redundancy removed: R3.6 is folded into the no-replay property; R9.14 and R9.11 into the no-replay and pause properties; R9.15 and R17.2 to R17.4 into the stale-run property; R17.5 into the Room look property; R9.10 and the router fallback into the remount property; the lock-release half of R10.11 into the choice property. Left as examples: the not-recorded path of R10.11 (unreachable through the real Engine, so tested with a fake store that drops `CHOOSE`), the Beat 4 state table, the first ACT3 render (R1.1), the one-camera-writer edge (R4.1, R4.7) and the shared heartbeat under pause (owned by investigation-room's player). The remaining twelve each test a different module or a different failure.

### Property 1: A sequence never replays a step

For any sequence definition, any run, any interleaving of clock advances, pauses, resumes, duplicate `start` calls and duplicate SCARE_05 deliveries of the same `EventId`, each step is reached at most once, steps are reached in index order, and `reached` never decreases.

**Validates: Requirements 3.6, 9.11, 9.14**

### Property 2: Pause does not change what is reached

For any sequence definition and any total running time T, the steps reached after T ms of running time are the same whatever the number, position and length of pauses inserted, and no step is reached while the sequence is held.

**Validates: Requirements 5.3, 9.11**

### Property 3: Nothing from a previous run fires

For any interleaving of clock advances, pauses, resumes and a restart that changes the Run_Identity, once the run has changed, no step callback, `reportBeat4Presented` dispatch, contract write tagged with the old run or audio `play` call from a sequence of the old run occurs, however far the clock advances. This holds whether the restart arrives while running or while held.

**Validates: Requirements 9.15, 17.1, 17.2, 17.3, 17.4**

### Property 4: Sounds play once and hold their position

For any sequence with cues and any interleaving of pauses and resumes, each cue is played exactly once, a handle's `positionMs` equals the running time since it started (it does not advance while paused), a pause pauses every live handle (including the ringtone the controller holds after `beat4` is done), a resume resumes the same handles, and after a run change every handle of the old run is stopped.

**Validates: Requirements 9.12, 9.13, 17.1**

### Property 5: Beat 4 is reported only at the right moments

For any interleaving of clock advances, pause open and close, restart confirmation open and cancel, UI remounts, Language changes and a restart, driven against the real Engine store at Beat 4, and for a controller created either before Beat 4 or over a Beat 4 state with no `presentationStep`: `reportBeat4Presented` is dispatched only when the Beat 4 Run equals `getRunIdentity`, `getBeat` is 4, the `settled` step has been reached or Beat 4 was adopted as done, `getPhoneActions().enabled` is false and `getRestartConfirmation` is false; it is never dispatched before `settled` in a played sequence; it is never dispatched by a remount; the number of dispatches does not exceed one plus the number of pause-close and confirmation-cancel events that followed `settled` (or the adoption) while the Engine had not recorded it; and once `getPhoneActions().enabled` is true no further dispatch happens.

**Validates: Requirements 9.5, 9.6, 9.14, 17.3**

### Property 6: At most one choice per run

For any sequence of activation attempts on the three Phone_Actions (clicks with any `detail`, key activations with and without `repeat`), changes of the enabled state, pause open and close, Restart_Confirmation open and cancel, Language changes, remounts, clock advances and Run changes, driven against the real Engine store: `choiceGate.activate` dispatches `choose` only for an attempt at which `getPhoneActions(state)?.enabled` is true, `getFinalChoice` is null, `pauseOpen` is false, `getRestartConfirmation` is false, `getRunIdentity` equals the Beat 4 Run, the `phoneAction` is listed, the input is not a key repeat and not a click with `detail > 1`, and no in-flight lock is held; it dispatches at most one `choose` per Run and at most one per attempt; nothing but an attempt dispatches `choose`; the recorded Final_Choice is the one that maps from the first dispatched `choose`, or none if none was dispatched; and whenever `activate` returns, the in-flight lock is held exactly when a Final_Choice is recorded in the current Run.

**Validates: Requirements 10.2, 10.3, 10.4, 10.7, 10.11, 12.2**

### Property 7: Screens depend on state and progress, not on history

For any Engine state reached by legal play in ACT3 and any `StepRef` or none: `act3ScreenFor` returns exactly one screen; it is the rewind screen only for a `rewind` ref that is running or held, and otherwise its kind agrees with `getBeat`, `getConsequence` and `getFinalChoice`; `act3ScreenFor(state, null)` equals `act3ScreenFor(state, adoptedStepFor(state))`, is never the rewind screen and shows every item of the matching Beat or Consequence; a Beat panel never shows an item whose step has not been reached; and a remount over the same controller, or a controller created late over the same state (adoption), yields the same screen and the same visible items as the no-step fallback, with no rewind played; for Beat 4 with `enabled` true every item is visible and no arrival step, sound or report occurs.

**Validates: Requirements 1.5, 1.1, 9.10**

### Property 8: Preferences change appearance, not progress

For any state in ACT3 or ACT4 and any `setLanguage` or `setReduceEffects` Action, the controller's progress (step reached, status, `presentationClock` time, Beat 4 state, in-flight lock, report count, scheduled timers, audio cues) is identical before and after, and the effect catalogue returns the same trigger step and moment for `full` and `reduced`.

**Validates: Requirements 18.1, 18.5, 18.6, 20.2**

### Property 9: The spinning clock only counts down

For any elapsed time in the spin interval, `spinClockLabel` returns a valid `HH:MM`, the value at time zero is `23:40`, later times never give a later clock value, and with Reduce effects on the label changes at most three times in any one-second window. At and after the end of the interval it returns `null`.

**Validates: Requirements 3.7, 18.2**

### Property 10: The Flashback Room look is consistent

For any ACT3 input (rewind step, Beat, Beat 3 step, outcome) from `switch` onward, `roomLookFor` returns the Flashback variant with the passbook intact, no aftermath prop and heavy rain; along any legal progression the lights only move `warmDim` to `coldRed`, never back; the phone is `screenOff` exactly for the neutral Consequence; and for any Engine state in ACT1 or ACT2, including the first state of a new Run after a restart, it returns the Present variant.

**Validates: Requirements 4.2, 4.3, 4.4, 4.5, 4.8, 11.3, 17.5**

### Property 11: Rule Card text fits and keeps its words

For any title and rule strings (including Vietnamese diacritics, very long words and extra whitespace) and any positive measure function, every laid-out line is no wider than the available width, the font size is at least 40 px, and joining the lines with single spaces gives the input with whitespace normalized (words may be split only when one word alone is wider than a line, and then the pieces concatenate to the word).

**Validates: Requirements 14.1, 14.4**

### Property 12: Stale contract values read as new-Run values

For any play of ACT3 against the real Engine store and the real contract from `createPresentationContract()`, with Run changes at any point and the Interaction_Channel's reset listener subscribed either before or after the controller: every `pressure` and `presentationStep` value the controller writes is tagged with the Run current at the write, is written only while `getPhase` is ACT3, with no exception, and is never written in the listener round of a Run change or of the Action that takes the Run out of ACT3; after each processed Action, `getPressure(getRunIdentity())` and `getStep(getRunIdentity())` return `off` and `null` unless the stored tag equals the current Run, whichever listener ran first; `getPressure(getRunIdentity())` is off whenever `getPhase` is ACT4; and `readStep` returns `null` outside ACT3.

**Validates: Requirements 2.5, 9.4, 17.1**

## Error Handling

| Situation | Behavior |
|---|---|
| Audio `play` throws, or the audio context is blocked | The sequencer catches it, skips the cue, keeps the step schedule. Steps, reveals and `reportBeat4Presented` never wait on audio. No error text. |
| A timer fires late (hidden tab) | The sequencer reaches every step with `atMs <= elapsed`. Steps stay in order; nothing is replayed. |
| A timer fires early (clock mismatch) | The sequencer sees `elapsed < atMs`, reschedules the remainder, reaches nothing. |
| A SCARE_05 event arrives with another `runId` | Dropped with no output and no log. |
| A SCARE_05 event arrives twice | The second is ignored by `EventId`. |
| ACT3 is rendered with no `presentationStep` (fresh mount, controller created after ACT3 began, contract just reset) | The router derives the screen from Selectors and shows the matching Beat or Consequence with its content already shown; no rewind, no arrival sounds. A controller created over such a state adopts it with the same `done` ref; at Beat 4 with `enabled` false it sends the report once (controller item 4). |
| A React remount in ACT3 | The controller and the contract outlive the tree; the remounted screens read the same `presentationStep` and `presentationClock`. Nothing is replayed, and the rewind is never restarted. |
| Pause opens while a sequence runs | Timers cancelled, sounds paused, progress kept. Resume continues from the same step. |
| Restart confirmed while paused | The held sequence and its held sounds are discarded, not resumed (R17.4); `pressure` reads off after the channel's reset, so the shared heartbeat stops too. |
| `reportBeat4Presented` is dropped by the Engine | Retried on pause close and on confirmation cancel while `enabled` is still false. If the Player can never get `enabled`, the Pause_Menu is the way out (D-5). |
| A `choose` the gate sent is not recorded (`getFinalChoice` still null when `dispatch` returns) | The gate releases the in-flight lock and the buttons return to their R10.2 state, enabled while `getPhoneActions().enabled` is true, so the Player is never stuck (R10.11). No second `choose` is sent until a new activation: the held key's repeats and the second click of a double click are refused. Under the R10.4 preconditions the real Engine always records the first `choose`, so this path is reached only with a fake store in tests. |
| Two activations in the same tick | The first sets the in-flight lock before it dispatches; the second is refused (`inFlight`). |
| An activation while the Pause_Menu or the Restart_Confirmation is open, in another Run, or with an unlisted `phoneAction` | Refused (`paused`, `restartConfirmation`, `otherRun`, `unlisted`); nothing is dispatched and the buttons keep their state. |
| `getDebrief()` is `null` in ACT4 | The screen shows a localized notice and both restart buttons. Never an empty screen. |
| `getConsequence()` is `null` while `getFinalChoice()` is set (Case_Data mismatch) | The router shows the Beat 4 screen with the Phone_Action_Buttons removed and the Pause_Menu available. The Case_Data validation rejects this at load, so this is a last-resort guard. |
| Rule Card font load fails, canvas draw fails, `toBlob` returns `null` | An error message on the Debrief_Screen; every other control stays usable (R14.6). |
| The run changes during Rule Card generation | The result is discarded and nothing is downloaded (R17.1). |
| A store listener throws | The Engine store drops queued Actions and rethrows from the outermost `dispatch` (documented behavior of `src/engine/store.ts`). The controller keeps its own state valid because every listener step is idempotent. |
| Double click on a Continue or restart button | The second click (`detail > 1`) is ignored. |
| Held Enter on a focused button | `keydown` with `repeat` is prevented and ignored (R16.3, R10.4); on a Phone_Action_Button the gate refuses it (`repeat`). |
| `pressure` or `presentationStep` written for an old run | Reads as `off` / `null` by the tag rule. |
| The Interaction_Channel's reset listener and the controller's listener run in either order on a Run change | The controller writes nothing on a Run change, cancels on whichever listener reaches it first (`syncRun()`), and never resumes a held sequence of the old Run; readers get new-Run values by the tag (controller item 1). |

Residual risks:

- **Shared files.** `compose.ts`, `App.tsx`, the root configs, the UI locale files and the engine locale files are shared. This spec's edits to them are listed in "Dependencies and handoffs" and land through the task that owns each file (the toolchain integration task, the per-wave locale integration task, the content tasks).
- **R3F surface.** The version-specific R3F and Drei behavior (frame loop, camera control, canvas element access for the E2E marker) is unverified until the first world task checks Context7 for the installed versions.
- **Fake clock in the browser.** The E2E suite relies on Playwright's page clock replacing `setTimeout` and `performance.now`. The browser Clock port calls both through the global at call time, not at import time, so the fake takes effect. The first E2E task confirms it.
- **Audio assets and autoplay.** Sounds start only after a Player gesture. Some browsers may still suspend the context; the failure is silent by design.
- **Shake marker.** The E2E suite reads only the DOM and screenshots (`investigation-room` R27.1). The world sets `data-shake="on" | "off"` on the canvas element, and shake is a camera jitter, not a DOM transform, so Evidence_Text cannot move (R19.3).
- **Tab throttling.** A hidden tab slows timers. Steps stay in order, so only timing, not correctness, is affected.

## Testing Strategy

Two kinds of tests complement each other. Property tests (fast-check with Vitest, at least 100 runs each, `size: 'max'` for action-sequence arbitraries so runs get past the early phases) cover the twelve properties above. Example tests cover rendering, content, wiring and journeys.

**Property tests.** Each property is one test, tagged `Feature: rewind-and-debrief, Property N: <title>`. Files live in `src/presentation/props/` (Properties 1 to 9 and 12), `src/world/flashback/` (10) and `src/ui/debrief/ruleCard/` (11). Longer model-based properties get an explicit timeout as the third argument of `test.prop` (default 5 s is too short under the full suite). No property-based testing library is written from scratch; `fast-check` and `@fast-check/vitest`, already in `package.json`, are reused as `src/engine/props/` already does.

**Test environments.** As fixed by the investigation-room design (IR DD-18): `src/presentation` tests run in `node`, since the folder has no DOM, React or Three import. Every test under `src/ui` (`src/ui/flashback`, `src/ui/debrief`, including `ruleCard/`) and every `src/world/flashback` test that renders React, named `.test.tsx`, run in `jsdom`. The pure `src/world/flashback` tests (`roomLookFor`, `seatFraming`, Property 10, the one-camera-writer frame test), named `.test.ts`, run in `node`. The toolchain integration task sets this up in `vitest.config.ts` with the rest of the shared config.

**Fakes.** `src/presentation/__fixtures__/` holds `FakeClock` (manual advance; timers fire in due-time order, ties in insertion order), `FakeAudio` (handles with a `positionMs` that advances with `FakeClock` only while resumed, and a call log), a `DroppingStore` that wraps a real store and drops `CHOOSE` (for R10.11), and a harness that builds a real Engine store at ACT3 or Beat 4 with the Engine's own fixtures (`src/engine/__fixtures__/reach.ts`, `arbitraries.ts`). The harness uses the real `createPresentationContract()` from `src/interaction`, passes its `contract`, `pause`, `pressure` and `step` to the controller, and keeps the bundle's `reset` for a test-only store listener that calls `reset.resetForNewRun(newRunId)` on a Run change as the Interaction_Channel does (IR-R29.4), subscribed before or after the controller as the test chooses. Test files may import across folders; production code may not.

**Unit and component tests.**

- Controller with `FakeClock` and `FakeAudio`: rewind length is within 2 to 6 s and the clock label is `getClockLabel` at the end (R3.3, R3.5); Beat 4 order, report, retry, remount and single play (R9.2, R9.5, R9.6, R9.10, R9.11, R9.14); pause hold and resume (R5.3); stale-step discard after a restart (R9.15, R17.1 to R17.4) (R22.12); `presentationClock` freezes while paused.
- Beat 4 state table: one example test per cell of the table in "Beat 4 states" (`running`, `done`, `chosen` against on screen, buttons, sounds, remount, pause, held Enter, Restart and Language change), with `FakeClock` and `FakeAudio` against the real store. A remount is an unmount and mount of the screens over the same controller.
- Choice gate, not-recorded path, with `DroppingStore`: an accepted activation returns `notRecorded`, exactly one `choose` reached the store, the gate snapshot has `inFlight` false, and the component shows the three buttons enabled again (R10.11). After that, a `keydown` with `repeat`, and a click with `detail` 2, dispatch nothing; a new single click dispatches exactly one more `choose`. A second test calls `activate` again from inside the dispatch and checks it is refused with `inFlight`.
- Choice gate refusals: one example each for `paused`, `restartConfirmation`, `otherRun`, `unlisted`, `notEnabled` and `alreadyChosen`, each dispatching nothing.
- Pressure writes: `pressure` is on from `beat4.enter`, off in the state listener of the `choose` dispatch, so the first render of the Consequence_Screen already reads it off (R9.4); every controller `pressure` write happens while `getPhase` is ACT3 (R2.5, IR-R29.2). After `proceedFromConsequence()`, `getPressure(getRunIdentity())` reads off in ACT4 and the controller made no write in that dispatch. After a Restart confirmed from Beat 4 while `pressure` is on (paused and unpaused cases), it reads off right after the `confirmRestart()` dispatch, with the channel's reset subscribed before or after the controller, and the controller made no write in that dispatch.
- Router fallback: for each screen (Beat 1 before and after Confirm, Beats 2 to 4, Consequence), `act3ScreenFor(state, null)` shows it with every item and never the rewind screen.
- First ACT3 render: a component test reaches ACT2 with the Engine fixtures, dispatches `pressReconstruct()` through the real store, and checks the first committed ACT3 render is the RewindScreen (R1.1, R3.4).
- One camera writer per frame: a pure frame-loop test runs frames across the ACT2→ACT3 edge and into ACT4, calling investigation-room's `cameraOwner(getPhase(store.getState()))` and this spec's `cameraRigFrame` on each frame from the same snapshot; exactly one owner exists in every ACT1 to ACT3 frame, none in ACT4, and `cameraRigFrame` returns a pose only on frames it owns.
- Fake audio: pause and resume keep each of this spec's Beat 4 sounds (vibration, pings, the held ringtone) at its position; no sound of an earlier run plays after a restart (R9.12, R9.13, R17.6, R22.14). The heartbeat and border under pause are covered by investigation-room's `pressurePlayback`, `HeartbeatPlayer` and `RedBorder` tests, which include a `pressure` value written through `writers.pressure` in ACT3 (IR Testing Strategy, IR DD-14); this spec adds none.
- Component tests (jsdom): each panel shows what the Selectors return and only that (R2.2); no countdown element (R12.1); focus targets (R10.6, R13.7); Continue and restart buttons ignore `repeat` and `detail > 1`; one Enter or Space press on a Phone_Action_Button reaches the gate once; `[Confirm]` dispatches once; news link attributes (R15.2); the Debrief shows five skill results in order and the two alternative consequences (R13.2, R13.4); Language switch keeps screen, step, enabled state and focus (R20.2).
- Locale tests, next to investigation-room's `src/ui/locale.test.ts` checks on the UI key files: every UI_Text_Key of this spec has non-empty VI and EN text in `ui.vi.ts`/`ui.en.ts`; phone labels are at most 24 characters; no sentence of a caption appears in Beat 4 narration (R10.10); beat content is free of text the panel items repeat (R19.6, after the C-7 trim); the engine key-set test in `src/cases/case-01.test.ts` is unchanged.
- Effect catalogue test: no one-second window has more than three flash times (R18.7).
- Boundary test, in the style of `src/engine/boundary.test.ts`: `src/presentation` imports only `src/engine` and `src/interaction/presentationContract.ts`, with no restricted globals, and no file in it calls `createPresentationContract` or `resetForNewRun`.
- Seat_View and `roomLookFor` example tests for the framing table and the neutral phone prop.
- Rule Card: layout example for the shipped VI and EN rule text at 1080 × 1920; palette contrast at least 4.5:1; file name by Language.

**Playwright (`tests/e2e/rewind-and-debrief/`).** Chromium, 1280 × 720, keyboard and mouse, reading only the DOM, document title, downloads and canvas screenshots (`investigation-room` R27.1). Journeys run against the built preview, like investigation-room's. Each journey starts at START_MENU and reaches the Reconstruct press through `playToAct3Handoff(page)` from investigation-room's shared helper `tests/e2e/helpers/journey.ts` (IR-R27.5), then continues from its handoff marker. DOM markers (`data-testid`, `data-*`) are observation-only: the suite reads them to assert and never sets one to drive the Game. The suite never sleeps for an animation: it waits on an element, text, enabled state, download or URL, or moves the page clock with `page.clock` (R22.13). A request recorder fails any journey that contacts another origin (R22.11).

| Journey (R22) | Covers | Milestone |
|---|---|---|
| 22.1 start from handoff marker | Setup for all | M1 |
| 22.2 the M1 acceptance journey, built first: branch C (`Answer`, listen to Minh) to the debrief and back to CASE_BRIEFING | R1, R3.2–3.6, R5, R6, R7, R8, R9.1–9.2, R10, R11, R13, R15, R16 | M1 |
| 22.6 Language switches in Beat 2, Beat 4, Debrief | R20.2, R10.5 | M1 |
| 22.7 choice-once with real clicks and keys | R10 | M1 |
| 22.8 restart during rewind, then during the Beat 4 sequence, with the page clock moved past each | R17 | M1 |
| 22.9 news links | R15 | M1 |
| 22.11 network recorder (on every journey) | R21 | M1 |
| 22.3 one journey per Phone_Action | R11, R13 | M2 |
| 22.4 `Transfer` journey with TRAP_01 click, then Case #02 Coming_Soon_Notice | R13.3, R16 | M2 |
| 22.5 Reduce effects journey | R18 | M2 |
| 22.10 PNG is 1080 × 1920 (IHDR bytes read in the test) | R14 | M2 |
| 22.15 Rule Card in VI and EN, different names and contents | R14, R20.3 | M2 |

Unit-level items R22.12 (M1), R22.14 (M2) and R17.6 (M2) are in the unit list above.

**Milestone exit checks.** M1: R22.2 (branch C) passes first; R22.6 (VI/EN) and R22.7 (choice-once) stay in M1 with R22.8, R22.9 and R22.11; the fake-clock tests of R22.12 pass; and `npm run typecheck`, `npm run test` and `npm run lint` pass. M2: R22.3, R22.4, R22.5, R22.10 and R22.15 pass on top of M1, with the fake-audio tests of R17.6 and R22.14.

**Start order.** No task starts before the steering PR is merged ("Open items", item 5). The pure work (sequencer, controller, `presentationClock`, router, Beat 4 state, choice gate, `roomLook`, `seatFraming`) and its node tests can start once `src/interaction/presentationContract.ts` exists (investigation-room M1). Screens need the real Engine path into ACT3. The Playwright journeys need investigation-room M3 (Reconstruct and the ACT3_Handoff through `playToAct3Handoff`).

### Component split by milestone

Matches the requirements document's own "Delivery milestones" table verbatim; this table only adds the file-level breakdown.

| M1 (text-first, whole case playable) | M2 (Rule Card, animations, extended journeys) |
|---|---|
| `src/presentation`: ports, sequencer, sequence table, controller, `presentationClock`, report, Beat 4 state, choice gate, progress, router, silent audio port (the contract is imported from `src/interaction`) | Web Audio port and cue assets (no heartbeat cue), the held ringtone loop, ACT3 `pressure` writes (rendered by investigation-room's red border and heartbeat) |
| `roomLook`, `seatFraming`, `FlashbackDirector` (with `PresentProps` until `switch`), `FlashbackProps`, step-based `FlashbackLights`, `CameraRig` framings and the one-writer frame test | Reduce fades for lights, camera shake, `PhoneVibration` |
| `Act3Screens`, `Act3Hud`, `RewindScreen`, `BeatPanel`, Beat 1 to 4 panels, `PhoneActionButtons`, `ConsequenceScreen` (still scene), `ContinueControl`, keys, focus restore | `VhsNoise`, `SpinClock`, `GreenFlash`, `Fireworks`, message-arrival motion, `ConsequenceScene` (three scenes) |
| `DebriefScreen`, skills, alternatives, news, language, restart buttons | `RuleCardButton`, `ruleCard/*`, font asset |
| Boundary test (the lint rule lands with the toolchain integration task), UI_Text_Key ids, locale tests | Effect catalogue test with real variants |
| E2E 22.1, 22.2, 22.6 to 22.9, 22.11 | E2E 22.3, 22.4, 22.5, 22.10, 22.15 and the fake-audio tests |

This matches the requirements' milestone table: the same step schedule runs in M1 and M2 so the timing never changes; M2 adds the effects that ride on those steps.

## Decisions made in this document

- **DD-1** The controller lives in a new plain-TypeScript folder, `src/presentation`, so World and UI can share it without importing each other and the whole timing layer is testable with no browser.
- **DD-2** The Presentation_Contract carries progress, including finished sequences (`status: 'done'`), so a remount rebuilds the screen from the contract alone. Investigation-room's design accepts a `done` value tagged with the current Run (IR-R29.2); it reads as none in ACT4 and for a new Run. With no value the router falls back to Selectors (DD-13).
- **DD-3** The rewind starts only on a newly delivered SCARE_05 `EventId` of the current Run. The event is delivered inside the same `dispatch` as the ACT2→ACT3 change and React renders after that `dispatch` returns, so there is no frame of Beat 1 before the rewind; no pending mark is kept, and nothing else (phase edge, remount, adoption) starts the rewind.
- **DD-4** The first Beat 4 report is sent at the `settled` step (or once at adoption, DD-13); retries fire on pause close and on confirmation cancel, only while the Engine has not recorded the report.
- **DD-5** The choice gate's in-flight lock lives in the controller. It is set synchronously in the input event before `choose` is dispatched, kept when the `choose` is recorded, released when it is not, and cleared on a Run change; a remount and a Language change keep it. Buttons are inert while paused. This replaces the earlier permanent per-Run latch, which left the buttons disabled until a Restart if a `choose` was not recorded.
- **DD-6** Continue and restart buttons ignore the second click of a multi-click (`detail > 1`).
- **DD-7** M1 and M2 share one step schedule. Only the effects change between milestones.
- **DD-8** The canvas shake is a camera jitter with a `data-shake` marker on the canvas element, never a DOM transform.
- **DD-9** The rewind lasts 4000 ms and each reveal uses the offsets in the sequence table; they are data and can be tuned without changing behavior.
- **DD-10** The spin clock counts down 1 minute per 20 ms (reduced: 17 minutes per 334 ms), ending at 3400 ms.
- **DD-11** The PNG Rule Card is drawn with the browser's built-in Canvas 2D API; no new npm dependency is added for it (see "`src/ui/debrief`" above).
- **DD-12** This spec defines no Presentation_Contract. `src/presentation` imports the types and write-handle types from `src/interaction/presentationContract.ts`. `createInteractionChannel(store)` returns `{ channel, writers }`, and the Composition_Root hands the controller `channel.presentationContract` (read side), `channel.pause` (`PauseHandle`), `writers.pressure` and `writers.step` (IR DD-10); the controller passes `channel.pause` on unchanged as `controller.pause` for the ACT3 screens. It writes only `presentationStep` and `pressure`, in ACT3 only, reads `presentationStep` through `readStep` (none outside ACT3), reads `pauseOpen`, and opens the Shared_Pause_Component through `pause.open()`. It never receives the `ContractReset` and never resets the contract; on a Run change its own store listener (`syncRun()`, not `channel.onRunReset`, since it is not handed the channel) cancels its own timers, sounds and callbacks and resets its own state, correctly in either store-listener order. Elapsed presentation time is the controller's `presentationClock`, not a contract field (IR-R29.8). `src/presentation` imports `src/engine` and `src/interaction` only, and its tests run in `node`.
- **DD-13** `act3ScreenFor(state, ref)` works with `ref === null`: it derives the screen from `getBeat`, `getTestDepositResult`, `getPhoneActions`, `getConsequence` and `getFinalChoice` and shows it with its content already shown (`adoptedStepFor(state)`). Only a running or held `rewind` ref gives the rewind screen, so a remount never replays the rewind. Adoption at controller creation writes the same `done` ref, starts no sequencer and plays no sound; at Beat 4 with `enabled` false it sends the report once.
- **DD-14** Beat 4 is modelled as three states, `running`, `done` and `chosen` (`beat4StateOf`), with the behavior of each under remount, Pause, held Enter, Restart and Language change fixed in the "Beat 4 states" table and tested cell by cell with the fake clock and fake audio.
- **DD-15** The choice gate dispatches `choose` only when `getPhoneActions(state)?.enabled === true`, `getFinalChoice(state) === null`, `pauseOpen` is false, `getRestartConfirmation(state)` is false, `getRunIdentity` equals the Beat 4 Run, the `phoneAction` is listed, the key event has no `repeat` and the click has `detail <= 1`. It reads `getFinalChoice` right after the synchronous `dispatch`: recorded removes the buttons (R10.5), not recorded returns them to their R10.2 state (R10.11). Under these preconditions at most one `choose` is dispatched per Run in reachable states (R10.4, D-11).
- **DD-16** This spec writes `pressure` in ACT3 only (R2.5, IR-R29.2): on at `beat4.enter`, and off, in the same Run and still in ACT3, when `getFinalChoice` or `getConsequence` becomes non-null. It writes nothing when the Phase leaves ACT3 and nothing on a Run change: the same Run leaves ACT3 only after the Consequence, when `pressure` is already off, or by a Restart, whose Interaction_Channel reset turns it off. The red border and the heartbeat are investigation-room's single `RedBorder` and `HeartbeatPlayer`, reading `pressure` and `pauseOpen` in every Phase through `pressurePlayback`; this spec adds no renderer, no heartbeat cue and no audio helper. While `pauseOpen` is true and `pressure` is on, in every Phase, the shared player holds the heartbeat at its playback position and the border holds its pulse phase, and both continue from there on close (IR DD-14, DD-20); this spec holds and cancels only its own sequencer sounds (ringtone, vibration, pings).
- **DD-17** One Canvas and one Room geometry stay mounted from ACT1 to ACT4, and `src/app` fills the scene slot. From the ACT3_Handoff this spec owns the ACT3 visuals and the camera (`cameraOwner(phase)`); in ACT4 the Debrief_Screen sits above the canvas layer and no camera writer acts. `FlashbackDirector` renders investigation-room's `PresentProps` with `visible: true, lighting: 'present'` until the rewind `cut` step, `lighting: 'dark'` from `cut` until `switch` (under Reduce effects `PresentProps` fades its lights over 600 ms, IR DD-13), and `visible: false` from `switch` on, then the Flashback_State, and places the camera at the `beat1` framing at that step. Seat_View framings are offsets from `DESK_ANCHOR`. No `RoomLook` prop is proposed for investigation-room's `Room`.
- **DD-18** This spec's UI_Text_Keys, the C-6 Phone_Action labels included, go in `src/locales/ui.vi.ts`/`ui.en.ts` and are read through `t(language, key, vars)`; one integration task per wave owns those files. The C-7 trims of `beat.<n>.content` in the engine locale files keep their key sets and are done by a content task that runs after investigation-room's script/locale content task. C-8 and C-9 are applied by investigation-room's script/locale content task.
- **DD-19** This spec adds no root config: `package.json`, the lockfile, `src/app`, the configs and CI belong to the toolchain integration task. Journeys start through investigation-room's `playToAct3Handoff(page)`, read DOM markers for observation only, and the M1 acceptance journey (R22.2) takes branch C first, with the VI/EN (R22.6) and choice-once (R22.7) journeys kept in M1. No task starts before the steering PR is merged. Pure controller, router, clock and gate work starts once `src/interaction/presentationContract.ts` exists (investigation-room M1); screens need the real Engine path; the journeys need investigation-room M3.

## Open items for the spec owners

Everything the earlier draft flagged as unsettled with `investigation-room` is now decided and recorded: where the contract lives, the `done` status, the pause API, the Desk anchor and the Room seam, who plays the heartbeat, who owns the locale edits, and C-8 and C-9 (DD-2, DD-5, DD-12 to DD-19).

Items 1 to 4 of the previous list are resolved by the investigation-room design, and this design now follows its answers:

- **Item 1, heartbeat and red border under pause; steady border in ACT3. Resolved by IR DD-14 and DD-20.** `RedBorder` and `HeartbeatPlayer` hold through `pressurePlayback` while `pauseOpen` is true and `pressure` is on, in every Phase; the border is steady under Reduce effects whenever `pressure` is on, ACT3 included; IR's "Answers" item 5 now says this spec adds no `PressureAudio` helper.
- **Item 2, test environment of `src/presentation`. Resolved by IR DD-18:** `node`.
- **Item 3, `PresentProps` fields. Resolved by IR DD-13 and "Room blockout":** `PresentProps({ visible: boolean; lighting: 'present' | 'dark' })`, with the 600 ms Reduce-effects fade inside the component.
- **Item 4, how `compose.ts` reaches the write handles. Resolved by IR DD-10:** `createInteractionChannel(store)` returns `{ channel, writers }`; the controller receives `channel.presentationContract`, `channel.pause`, `writers.pressure` and `writers.step`; the `ContractReset` stays inside `createInteractionChannel`.

Still open:

- **Item 5 — Steering edit. Landed in the same docs PR.** `tech.md` and `structure.md` now list `src/interaction` and `src/presentation` with the edges named in the investigation-room design ("Answers", item 2). No task of this spec starts before that PR is merged.
- **Item 6 — The `src/presentation` lint override. Resolved.** `investigation-room/1.1` adds the `eslint.config.js` boundary for `src/presentation` (imports only `src/engine` and `src/interaction`; no React, Three or DOM; the restricted globals of the engine rule), and `rewind-and-debrief/1.8` adds the Vitest boundary test.
