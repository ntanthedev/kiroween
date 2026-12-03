# Design Document

## Overview

`rewind-and-debrief` turns the `PRESS_RECONSTRUCT` handoff into the end of Case #01: the SCARE_05 rewind, the same Room at 23:15, four Beats played as Ms. Lan, one Final_Choice on her phone, the Consequence, the ACT4 debrief, and the replay paths. It adds code to `src/world`, `src/ui`, `src/app`, `tests/e2e`, and one new plain-TypeScript folder, `src/presentation`, that holds the timing machinery both layers need.

The Engine (`src/engine`) already implements every rule this spec needs: `src/engine/handlers/flashback.ts` (Beats, the Final_Choice, the move to ACT4), `src/engine/handlers/restart.ts` (Restart_Confirmation and Restart routing), `src/engine/scoring.ts` (Skill_Results), `src/engine/selectors.ts` (every Selector this design reads) and `src/engine/phase.ts` / `src/engine/events.ts` (the ACT2→ACT3 edge and the `SCARE_05` event). This design adds **no** Engine code, proposes **no** Engine change, and reads the Engine only through the Selectors and Action constructors named below, by their real names in `src/engine/index.ts`.

What this spec adds is presentation: when things appear, what the Room looks like, how a pause freezes it, and how a restart wipes it. The design rests on five decisions.

1. **One presentation controller, outside React.** A `PresentationController` in `src/presentation` owns every timed step of ACT3 (rewind, reveals, the Beat 4 message sequence, the Consequence scene). It takes an injected clock and an injected audio port. React components and R3F components only read its progress through the Presentation_Contract. A remount therefore loses nothing, and tests run it with a fake clock and fake audio.
2. **Progress is data, not callbacks.** Each sequence is a fixed list of steps with offsets in presentation time. The screen shown at any moment is a pure function of `(Engine state, contract progress, Preferences)`. Replaying, skipping and "show everything at once after a remount" all fall out of that function.
3. **Run identity guards everything.** The controller resets synchronously when `getRunIdentity` changes, and every timer and audio callback also re-checks the run it was created for.
4. **The Engine stays the authority for the choice.** A small `ChoiceGate` lets the first activation through and drops the rest, but the Engine would also drop a second `choose`. The UI never decides which choice counts; it only avoids sending a second one.
5. **M1 is text-first, M2 adds effects.** M1 uses the same step schedule as M2, so timing never changes between milestones. M2 adds sounds, animations, the PNG Rule Card and the extended journeys.

### Current repository state

`src/world`, `src/ui`, React Three Fiber, Three, Playwright and a `build` script do not exist yet. `package.json` has React `~19.3.1`, Vite `^8.4.1`, Vitest `^5.1.2`, fast-check `^4.11.0`, `@fast-check/vitest` and Zod. `src/app` holds `compose.ts` (the Composition_Root, one `EngineStore`) and a placeholder `App.tsx`. `investigation-room` has requirements only; it has no `design.md` yet (confirmed: `.kiro/specs/investigation-room/` holds only `requirements.md` and `.config.kiro`). This design therefore names the shared pieces it needs from `investigation-room` as interfaces (see "Dependencies and handoffs") and keeps everything it can in pure modules that need none of them. Every such dependency is also listed in "Open items for the spec owners" because nothing outside this spec can be assumed settled until `investigation-room/design.md` exists.

Any R3F, Drei or Three API named below (`Canvas`, `useFrame`, `useThree`) is the long-standing public surface. `tech.md` requires checking Context7 for the exact installed versions before the first world task uses them; this design does not replace that check.

## Architecture

### Ownership seam

Taken from the requirements' ownership table (requirements.md "Transition owner"), mapped to paths.

| Concern | Owner | Paths |
|---|---|---|
| Reconstruct button, `pressReconstruct()`, release of room controls, removal of room HUD, board and effects at the handoff | `investigation-room` | `src/world`, `src/ui` (IR) |
| Shared_Pause_Component (Pause_Menu, Restart_Confirmation), writes `pauseOpen` | `investigation-room` | `src/ui/pause/` (IR) |
| Room geometry, Canvas, Effect_Layer, layer stacking, Language attribute | `investigation-room` | `src/world/room/`, `src/app` (IR) |
| ACT3 and ACT4 screens, ACT3 HUD, Rewind_Effect, Flashback_State, Seat_View | this spec | `src/ui/flashback/`, `src/ui/debrief/`, `src/world/flashback/` |
| Timed steps, pause hold, run reset, report-and-retry, choice gate | this spec | `src/presentation/` |
| Ports for browser clock and audio, controller wiring | this spec | `src/app/presentation.ts` (called from `compose.ts`) |
| Journeys | this spec | `tests/e2e/rewind-and-debrief/` |

### Layers and imports

```mermaid
flowchart LR
  subgraph engine[src/engine - plain TS, single source of run state]
    E[Engine_Store, Selectors, Actions, Engine_Events]
  end
  subgraph pres[src/presentation - plain TS, no React, no DOM, no timers]
    P[contract, sequencer, controller,<br/>choiceGate, beat4Reporter, rewindClock, effects catalogue]
  end
  W[src/world/flashback]
  U[src/ui/flashback, src/ui/debrief]
  A[src/app - composition root]
  L[src/locales]
  C[src/cases]
  P --> E
  W --> E
  W --> P
  U --> E
  U --> P
  U --> L
  C --> E
  C --> L
  A --> E
  A --> P
  A --> W
  A --> U
  A --> L
  A --> C
```

This keeps `tech.md`'s rule "world and ui ... do not import each other" intact: `src/presentation` is the only thing both import, and it imports only `src/engine`, so it adds no new edge between `world` and `ui`. It does add one new node (`src/presentation`) and three new edges (`world → presentation`, `ui → presentation`, `presentation → engine`) to the diagram in `tech.md`; see "Open items for the spec owners".

- `src/presentation` imports `src/engine` only (types, selectors, Action constructors). It has no React, Three, DOM, timer or clock globals. It receives time and audio through ports. A lint override mirrors the Engine boundary: no React/Three imports, no imports of `world`, `ui`, `app`, `cases`, `locales`, and the restricted globals of `eslint.config.js` (`window`, `document`, `setTimeout`, `requestAnimationFrame`, `performance`, `Date.now`, `Math.random`).
- `src/world` and `src/ui` import `src/engine` and `src/presentation`. They still do not import each other. The pure Room-look code lives in `src/world`, the screen router in `src/ui`.
- `src/app` is the only place that touches real timers and real audio. It builds the browser clock and the Web Audio port and passes them to `createPresentationController`.

### Handoff and rewind flow

```mermaid
sequenceDiagram
  participant P as Player
  participant UI as IR Deduction_Board
  participant S as Engine_Store
  participant C as PresentationController
  participant R as React and R3F renderers
  P->>UI: Reconstruct
  UI->>S: pressReconstruct()
  S-->>C: state listener (phase ACT2 to ACT3, beat 1)
  Note over C: marks rewind pending for this run
  S-->>C: event listener (SCARE_05, id)
  Note over C: starts the rewind sequence once per event id
  S-->>R: state listener (renders RewindScreen, room still Present)
  C-->>R: presentationStep: cut, noise, breath
  C-->>R: step switch (dark): Room becomes Flashback_State, Seat_View
  C-->>R: step relight, then done
  R-->>P: Beat 1 panel
```

Store listeners are called in subscription order, all state listeners before any event (`src/engine/store.ts`: "Each eligible State_Listener is called once ... Then the events are delivered"). The controller subscribes first (the Composition_Root creates it before React mounts). So by the time React renders ACT3, the controller has already recorded "rewind pending" from the phase change, and no frame shows Beat 1 before the rewind. The SCARE_05 event then starts the sequence; its `EventId` (`{ runId, seq }`, `src/engine/events.ts`) is kept so a second delivery of the same id does nothing (requirements R3.6).

### Time model

- **Presentation time** `pt` is milliseconds since a sequence started, counting only while not paused. The controller keeps `elapsed` plus `runningSince`. On pause, `elapsed += clock.now() - runningSince`.
- Each sequence is a list of steps with an absolute offset `atMs` from the sequence start (non-decreasing). The sequencer schedules a timer only for the next due step. When it fires it reaches every step whose `atMs <= elapsed`.
- Continuous animation (clock spin, fades, camera moves, shake) reads `contract.elapsedMs()` each frame, so it freezes while paused with no extra code.
- The Engine never sees time (`tech.md`: "the engine receives time through actions and never reads the system clock"). The only Engine-facing time-dependent Action is `reportBeat4Presented()`, which the controller dispatches at a step boundary — this is exactly the Action `src/engine/handlers/flashback.ts` defines for that purpose (`REPORT_BEAT4_PRESENTED`, R11.7 in case-engine's own numbering).

## Components and Interfaces

### Engine surface used (exact names from `src/engine/index.ts`)

| Kind | Name | Used for |
|---|---|---|
| Selector | `getPhase` | router, controller phase watch |
| Selector | `getBeat` | router, sequence start triggers |
| Selector | `getBeatContentKeys` | Beat panels |
| Selector | `getTestDepositResult` | Beat 1 result, `beat1Result` sequence trigger |
| Selector | `getPhoneActions` | Beat 4 buttons, `beat4` gate, report retry condition |
| Selector | `getConsequence` | Consequence screen, `consequence` sequence trigger, pressure-off condition |
| Selector | `getFinalChoice` | choice gate latch check, router |
| Selector | `getDebrief` | Debrief screen |
| Selector | `getSkillResults` | (also inside `getDebrief`; not read separately by UI) |
| Selector | `getStage` | ACT3 HUD objective/question |
| Selector | `getClockLabel` | ACT3 HUD clock, rewind-end check |
| Selector | `getRestartConfirmation` | report retry trigger, Pause/Restart dialog |
| Selector | `getRunIdentity` | controller run-change guard, every stale-check |
| Selector | `getPreferences` | Language, Reduce_Effects for rendering and effect variant |
| Action | `confirmTestDeposit()` | Beat 1 `[Confirm]` |
| Action | `advanceBeat()` | each Beat's Continue_Control |
| Action | `reportBeat4Presented()` | controller, at `settled` and on retry |
| Action | `choose(phoneAction)` | Phone_Action_Buttons, through the choice gate |
| Action | `proceedFromConsequence()` | Consequence screen's Continue_Control |
| Action | `restartPlayAgain()` | Debrief restart button |
| Action | `restartToBoard()` | Debrief restart button |
| Action | `requestRestart()` | Pause_Menu "Play this case again" in ACT3 (opened by the Shared_Pause_Component, which this spec does not build) |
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

export type CueId =
  | 'rewindCassette' | 'heavyBreathing' | 'ting' | 'messagePing'
  | 'phoneVibrate' | 'ringtone' | 'heartbeat' | 'frozenThud';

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

#### Contract (`contract.ts`)

The Presentation_Contract of investigation-room's Requirement 29, as a small external store. It is created once by the Composition_Root and passed to World, UI and the controller — of both this spec and `investigation-room`, since IR-R29.1 says the Composition_Root creates it once for both.

```ts
export type Tagged<T> = { runId: number; value: T };

export type PressureState = { on: false } | { on: true; periodMs: number };

export type SequenceKind =
  | 'rewind' | 'beat1Result' | 'beat2' | 'beat3' | 'beat4' | 'consequence';

export type StepRef = {
  kind: SequenceKind;
  index: number;                    // last step reached, 0-based
  status: 'running' | 'held' | 'done';
};

export interface PresentationContract {
  // pauseOpen: writer is the Shared_Pause_Component (IR)
  getPauseOpen(): boolean;
  setPauseOpen(open: boolean): void;
  // pressure: writer is IR in ACT1/ACT2, this spec in ACT3
  getPressure(currentRunId: number): PressureState;
  setPressure(runId: number, value: PressureState): void;
  // presentationStep: writer is this spec in ACT3
  getStep(currentRunId: number): StepRef | null;
  setStep(runId: number, value: StepRef | null): void;
  // continuous presentation time, read each frame; freezes while paused
  elapsedMs(): number;
  setElapsedSource(read: () => number): void;
  // useSyncExternalStore support
  subscribe(listener: () => void): () => void;
  getSnapshot(): ContractSnapshot;  // stable identity until a field changes
  resetForNewRun(): void;           // called by the Composition_Root on a run change
}
```

`getPressure` and `getStep` take the current Run_Identity and return the new-Run value (`off`, `null`) when the stored tag differs (investigation-room R29.6). `resetForNewRun` also clears them (investigation-room R29.4).

`StepRef.status` is a decision on top of investigation-room's Requirement 29. Its table there says `presentationStep` is "the ACT3_Presentation that is running and its current step, or none". After a sequence ends, the screens still need to know it ended (this spec's R1.5, R9.10, R9.14). So the field keeps the last sequence with `status: 'done'` until the next one starts. This is flagged as a mismatch; see "Open items for the spec owners".

`held` means the sequence is frozen by the pause. UI uses it only for `data-` attributes the E2E suite can read.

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
- Cue loops marked `stopAt: 'never'` are stopped by the controller on a Final_Choice, on a run change, or on leaving ACT3.

#### Sequence data (`sequences.ts`)

All durations live here as data. M1 and M2 use the same table.

| Kind | Step id @ offset (ms) | What it drives |
|---|---|---|
| `rewind` (4000 total, within 2–6 s per R3.3) | `cut` @0, `noise` @300, `breath` @1000, `switch` @1600, `relight` @2800, `done` @4000 | `cut`: lights out, clock spin starts, cassette cue. `noise`: VHS layer on. `breath`: breathing cue. `switch`: Room becomes Flashback_State, Camera to Seat_View, while dark. `relight`: lights fade up to Beat 1 lighting. `done`: noise off, clock shows `getClockLabel`, Beat 1 panel appears |
| `beat1Result` | `result` @0, `explanation` @900 | Starts when `getTestDepositResult` becomes non-null. `result`: green flash, fireworks, "Ting!". `explanation`: explanation and Continue appear |
| `beat2` | `g1` @400, `g2` @1400, `g3` @2400, `g4` @3400, `explanation` @4400 | Group messages one by one, phone vibrates on each. After `explanation`, Continue appears |
| `beat3` | `intro` @0, `frozen` @2200, `gone` @4000, `explanation` @5200 | `frozen`: balance turns red, lighting goes cold red, canvas shake. `gone`: "User does not exist" replaces the messages. `explanation`: Continue appears |
| `beat4` | `enter` @0, `officer` @600, `follow1` @2200, `follow2` @3800, `call` @5400, `settled` @6000 | `enter`: pressure on, clock `23:15`. `officer`/`follow1`/`follow2`: message arrival and vibration. `call`: Minh's call, ringtone loop. `settled`: all text on screen; the controller dispatches `reportBeat4Presented()` |
| `consequence` | `scene` @0, `settled` @1500 | `scene`: Consequence_Scene starts, pressure off. `settled`: Continue appears |

Group message count (4) and follow-up count (2) are exported constants. The UI maps them to UI_Text_Keys, so the number of keys and the number of steps cannot drift (checked by a unit test).

#### Controller (`controller.ts`)

```ts
export interface PresentationController {
  readonly contract: PresentationContract;
  readonly choiceGate: ChoiceGate;
  dispose(): void;
}

export function createPresentationController(args: {
  store: EngineStore;
  contract: PresentationContract;
  clock: Clock;
  audio: AudioPort;
}): PresentationController;
```

It subscribes to the store (state and events, through `store.subscribe` / `store.subscribeEvents` of `src/engine/store.ts`) and to the contract's `pauseOpen`, and does the following.

1. **Run change.** When `getRunIdentity` changes, it cancels every sequencer, stops every sound, clears the choice latch and the report bookkeeping, and calls `contract.resetForNewRun()`. This runs inside the state listener, so it is synchronous (well inside R17.1's 100 ms). A restart confirmed while paused discards the held sequence the same way (R17.4).
2. **Rewind.** On the phase change ACT2 to ACT3 in the same run, it records "rewind pending". On `SCARE_05` with `id.runId === getRunIdentity` it starts the `rewind` sequence, once per `EventId`. Events with another `runId` are dropped silently.
3. **Beats.** It starts `beat2`, `beat3`, `beat4` when `getBeat` becomes 2, 3 or 4 and the rewind is done. It starts `beat1Result` when `getTestDepositResult` becomes non-null. It starts `consequence` when `getConsequence` becomes non-null.
4. **Adoption.** If the first state it sees is already past a sequence (the UI mounted late, or a test builds the state directly), it marks the earlier sequences `done` with no callbacks, no sounds and no report (R1.5, R9.10). One exception: Beat 4 with `getPhoneActions().enabled === false` and no history starts the `beat4` sequence normally, because the Engine is waiting for the report.
5. **Pause.** On `pauseOpen` true it pauses the running sequencer and its sounds; on false it resumes them (R5.3). It also pauses the continuous clock source.
6. **Pressure.** In ACT3 it writes `pressure` on (periodMs 450) at the `beat4.enter` step, and off in the state listener that sees `getFinalChoice() !== null`, `getConsequence() !== null`, or a phase other than ACT3. Because that listener runs before React renders, pressure is off no later than the render that shows the Consequence_Screen (R9.4). M1 never writes it.
7. **Steps to contract.** Every reached step is mirrored to `contract.setStep(runId, { kind, index, status })`.
8. **Report.** See `beat4Reporter` below.

#### Beat 4 reporter (`beat4Reporter.ts`)

A pure decision function plus the controller bookkeeping around it.

```ts
export type ReportContext = {
  sequenceRunId: number;          // run recorded when the beat4 sequence started
  currentRunId: number;           // getRunIdentity
  beat: Beat | null;              // getBeat
  presented: boolean;             // getPhoneActions()?.enabled === true
  sequenceComplete: boolean;      // step 'settled' reached
  restartConfirmationVisible: boolean; // getRestartConfirmation
};
export type ReportTrigger = 'settled' | 'pauseClosed' | 'confirmationCancelled';

export function shouldReport(trigger: ReportTrigger, ctx: ReportContext): boolean;
```

`shouldReport` is true only when `sequenceRunId === currentRunId`, `beat === 4`, `sequenceComplete`, `!presented` and `!restartConfirmationVisible` (the Engine ignores everything but Confirm and Cancel while the confirmation is visible, `src/engine/handlers/restart.ts`, so a report then would be lost). Triggers:

- `settled`: the `settled` step is reached (R9.5). This is the only time the first report is sent.
- `pauseClosed`: `pauseOpen` goes true to false (R9.6).
- `confirmationCancelled`: `getRestartConfirmation` goes true to false and the state is still ACT3 in the same run (R9.6).

`shouldReport` returns false once `presented` is true, so after the Engine accepts the first report no retry fires. In normal play the retry never fires, because the sequence is held while the pause is open and so cannot complete while the confirmation is visible. The retry is defensive, for a report dropped by the Engine for any reason. Tests drive it by calling the trigger directly. Note: `investigation-room` R22.5 sends Cancel back to the Pause_Menu, so `pauseOpen` stays true after `confirmationCancelled`. The report may therefore be sent while the held presentation is still held. That is harmless: the sequence is already complete, and the report is a plain Action.

#### Choice gate (`choiceGate.ts`)

```ts
export type ChoiceAttempt = {
  runId: number;
  phoneAction: PhoneAction;
  enabled: boolean;               // getPhoneActions()?.enabled
  finalChoice: ChoiceId | null;   // getFinalChoice
  paused: boolean;                // contract.getPauseOpen
  repeat: boolean;                // KeyboardEvent.repeat
};

export interface ChoiceGate {
  attempt(a: ChoiceAttempt): Action | null;    // choose(phoneAction) or null
  used(runId: number): boolean;
  subscribe(l: () => void): () => void;
}
```

`attempt` returns `choose(phoneAction)` only if `enabled && !paused && !repeat && finalChoice === null && !used(runId)`. It then latches the run. The latch lives in the controller, not in a component, so a remount, a Language change and a Pause_Menu close cannot clear it (R10.5). It clears on a run change. Because `enabled` is required and the Pause_Menu is modal, a dispatch the Engine would drop can never burn the latch. If the Engine did drop it anyway, the Engine is still the authority: `finalChoice` stays `null`, the buttons stay disabled by the latch, and the only way out is a Restart, which is a safe failure (see Error Handling).

The UI dispatches the returned Action itself (requirements R2.4: UI dispatches `choose` with the `phoneAction` that `getPhoneActions` listed).

#### Pure helpers

- `rewindClock.ts`: `spinClockLabel(elapsedMs, reduce): string | null`. Returns `HH:MM` text for `0 <= elapsed < SPIN_END (3400)`, else `null` (the UI then shows `getClockLabel`). Full: `minutes = 1420 - floor(e / 20)`. Reduced: `minutes = 1420 - floor(e / 334) * 17`, which changes at most 3 times per second at the same average rate. The only literal clock text in the game (requirements R20.1 exception).
- `effects.ts`: the effect catalogue with `full` and `reduced` variants and each effect's flash times, used by the flash-budget test (R18.7). `variantOf(effectId, reduceEffects)` returns the variant; nothing else about an effect depends on Reduce effects (R18.1).
- `router.ts`: `act3ScreenFor(state, progress)`, see UI below. Pure, so it is testable here.
- `progress.ts`: `progressOf(kind, stepRef)` returns `{ reached: number; done: boolean }` for a sequence kind given the current `StepRef`. Kinds are ordered `rewind < beat1Result < beat2 < beat3 < beat4 < consequence`. A kind earlier than the ref's kind is complete; a later kind has not started; the same kind uses the ref. This makes screens independent of history.

### `src/world/flashback`

Everything here is inside the Canvas that `investigation-room` owns (`src/world/room`). It mounts `FlashbackDirector` as a child of the Room scene, always present, active only in ACT3 and ACT4.

| File | Responsibility | Milestone |
|---|---|---|
| `roomLook.ts` | `roomLookFor({ phase, beat, outcome, rewindStep, beat3Step }) => RoomLook`, a pure total function | M1 |
| `seatFraming.ts` | Seat_View framings table and `framingFor(look)` | M1 |
| `FlashbackDirector.tsx` | Reads state and contract, applies `RoomLook` to lights, props and Camera | M1 |
| `FlashbackProps.tsx` | Flashback_State props: chair in front of the Desk, intact passbook, phone beside the hand, heavy rain, swaying curtain | M1 |
| `FlashbackLights.tsx` | Lighting modes: `dark`, `warmDim`, `coldRed`, with fade times | M1 (steps), M2 (Reduce fades) |
| `CameraRig.tsx` | Eased move between framings in presentation time; shake impulse | M1 (framing), M2 (shake) |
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

- ACT1/ACT2: Present state, `lights: 'present'`, `laptop: 'redText'`, `phone: 'faceDownShelf'`. Not changed by this spec (`investigation-room` owns ACT1/ACT2 room look); the function returns it so a new Run shows the Present state with no Flashback prop (R17.5).
- ACT3 before the rewind `switch` step: Present variant with `lights: 'dark'` from `cut` on.
- ACT3 from `switch` on: `variant: 'flashback'`, passbook intact, chair in front of the Desk, no aftermath prop, phone `onDeskIdle`, `rain: 'heavy'` (R4.2, R4.3, R4.8).
- Lights: `dark` during `cut` to `relight`, `warmDim` and `greenProfit` in Beats 1 and 2 and Beat 3 before `frozen`, `coldRed` and `redFrozen` from Beat 3 `frozen` through Beat 4 and the Consequence (R4.4, R4.5).
- Consequence `neutral`: `phone: 'screenOff'` (R11.3).
- ACT4: `framing: 'consequence'`, no interactive prop; the Debrief screen sits above it.

Seat_View framings are eye height 1.2 m seated, at the Desk, looking at the laptop. `beat1`/`beat2` centre the laptop with the phone at the edge of view, `beat3` is tighter on the laptop, `beat4` lowers and turns toward the phone next to the hand, `consequence` is wider. Coordinates are expressed relative to the Desk anchor exported by `investigation-room`'s room layout module. The Camera moves only between these framings, eased over 800 ms of presentation time; there is no Player control (D-1).

Flashback props are mounted as a group; the Present aftermath group is hidden by `variant`. The Room geometry is shared (R4.1).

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
| `uiKeys.ts` | UI_Text_Key constants for this spec | M1 |
| `GreenFlash.tsx`, `Fireworks.tsx` | Beat 1 result effects with Reduce variants | M2 |

**Router.** `act3ScreenFor(state, progress)` returns one of `{ kind: 'rewind' }`, `{ kind: 'beat', beat: 1..4 }`, `{ kind: 'consequence' }`, from `getPhase`, `getBeat`, `getConsequence` and `progressOf('rewind', …)`. While the rewind is pending or running it returns `rewind`. Once done, or when adopted without a rewind (R1.5), it returns the beat or consequence screen. It always returns exactly one screen.

**Reading state.** Components use a `useSyncExternalStore` hook over `store.subscribe` and `store.getState`, and a second one over `contract.subscribe` and `contract.getSnapshot` (mirroring `investigation-room` R3.8's own hook requirement). Each file imports only selectors. Selector results that build new arrays are memoized on the state snapshot, as the Engine's own note in `src/engine/selectors.ts` says.

**Screens gated by progress.** Each panel shows an item when `progressOf(kind, ref).reached >= itemStep`. Examples: Beat 2 shows group message `k` when `reached >= k - 1`; the Beat 2 explanation and Continue appear when `reached >= explanation`. Beat 1 additionally requires `getTestDepositResult() !== null`; the explanation shows only when the Engine returned its key and the `explanation` step was reached. So the Engine says what exists, and the sequence says when it appears.

**Beat 4.** Items follow `progressOf('beat4', ref)`: officer message at `officer`, follow-ups at `follow1` and `follow2`, Minh's call at `call`. No explanation line is shown (R9.7). `PhoneActionButtons` renders the three entries of `getPhoneActions` in the order returned, with `captionKey`; `enabled: false` means disabled buttons. Focus lands on the message thread region (`tabIndex={-1}`), so no button holds default focus (R10.6).

**Phone button activation.** The handler calls `controller.choiceGate.attempt({...})` with `repeat` read from the keyboard event, and dispatches the returned Action. On a `keydown` of Enter or Space with `repeat` set, it calls `preventDefault()` so the browser does not synthesize more clicks. All three buttons are disabled when `enabled` is false, when `choiceGate.used(runId)` is true, or when `getFinalChoice()` is non-null. They are removed when `getFinalChoice()` is non-null (R10.5). Their disabled state comes from the gate's subscription, so the same input event disables all three.

**Multi-click guard.** `ContinueControl` and the Debrief restart buttons ignore a `click` whose `detail > 1` (the second click of a double click; keyboard activations have `detail 0`). Without this, a double click on the Consequence Continue could land its second click on a Debrief restart button in the same screen position. This goes slightly beyond R16.1/R16.3 and keeps "once per activation".

**Pause.** The HUD Pause button and `useAct3Keys` open the Shared_Pause_Component through the interface `investigation-room` exposes (see handoffs). `useAct3Keys` registers a capture-phase `keydown` listener on `window` that records whether the pause was open at the start of the event, and a bubble-phase listener that opens the pause on Esc only if it was not. That stops the same Esc that closes the Pause_Menu from reopening it. Tab, Q, H and E have no handler in ACT3; Tab keeps normal browser focus order.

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

`src/app/presentation.ts` builds the browser Clock (wrapping `setTimeout`, `clearTimeout`, `performance.now`) and the Web Audio port (M2), calls `createPresentationController`, and returns the controller and contract. `compose.ts` calls it once, after `createStore`, and the result `ok: true` carries `presentation` for both `world` and `ui`, next to the `investigation-room` Interaction_Channel. The Composition_Root also subscribes the contract to run changes (`resetForNewRun`). `App.tsx` routes ACT3 to `Act3Screens` and ACT4 to `DebriefScreen`; the scene children come from `src/world/flashback`. These are edits to files `investigation-room` also edits (`compose.ts`, `App.tsx`); each is small and listed in handoffs.

The Web Audio port starts only after the first Player gesture (matching `investigation-room` R4.6) and builds each cue from a short CC0 file or from oscillator and noise synthesis. The choice is made in the M2 audio task; the port hides it. Any file is recorded in the asset credits file per `tech.md` ("Assets").

### Dependencies and handoffs

What this design needs from `investigation-room`, and where each point is noted in that spec's requirements. `investigation-room` currently has only a requirements document; none of this is settled in a design yet, so each line is also carried into "Open items for the spec owners" below.

- The Interaction_Channel and Presentation_Contract store (`investigation-room` R2.2, R29.1). This design supplies `src/presentation/contract.ts`. `investigation-room`'s own design must point at the same module instead of building a second one, or the two specs end up with two different stores for the same three fields.
- A way to open the Shared_Pause_Component from an ACT3 screen: `channel.pause.open()` (`investigation-room` R1.8). The component sets `pauseOpen` (R29.3).
- An exported Desk anchor from the room layout module, and a `Room` that accepts a `RoomLook` for the Present-state props it already draws.
- The Effect_Layer, a `PressureBorder` that renders from `contract.getPressure`, and the layer stacking order (`investigation-room` R2.6).
- `lang` attribute handling (`investigation-room` R25.5), and the Language and Reduce effects Action wiring (`setLanguage`, `setReduceEffects`).
- A key-binding layer that stops handling Tab, Q, H and E as room controls outside ACT1/ACT2 (`investigation-room` R1.2, R11.5).
- Locale entries: the UI_Text_Keys of this spec (`ui.flashback.*`, `ui.debrief.*`, listed in `uiKeys.ts`), the C-7 trim of `beat.1.content`, `beat.2.content`, `beat.3.content`, and the C-6 button labels. `src/locales` is shared; the case-engine owner takes these edits (per `AGENTS.md`'s rule that a shared-file change is reported to that file's owner).

Until `investigation-room`'s design and M3 milestone exist, everything in `src/presentation` and the pure modules of `src/world/flashback` and `src/ui` is built and tested without it, from Engine states reached with the Engine's own test helpers (`src/engine/__fixtures__/`). Playwright journeys wait for `investigation-room` M3.

## Data Models

### Presentation state (display only, never in the Engine)

| Name | Shape | Writer | Reset |
|---|---|---|---|
| `pauseOpen` | `boolean` | `investigation-room` Shared_Pause_Component | false on new Run |
| `pressure` | `Tagged<PressureState>` | `investigation-room` (ACT1/2), controller (ACT3) | off on new Run, and when the tag differs from the current run |
| `presentationStep` | `Tagged<StepRef \| null>` | controller | null on new Run, and when the tag differs |
| `elapsedMs()` | `number`, read per frame | controller | 0 on new Run |
| `choiceLatch` | `{ runId } \| null` inside the controller | controller | cleared on new Run |
| `rewindState` | `'none' \| 'pending' \| 'playing' \| 'done' \| 'skipped'` inside the controller | controller | `none` on new Run |
| `playedEvents` | set of `EventId` inside the controller | controller | cleared on new Run |

Nothing here records a Beat, a deposit result, a Phone_Action enabled state, a choice, a Consequence or a Skill_Level (requirements R2.6). Those come from Selectors listed in "Engine surface used" above.

### Fixed data

- **Sequence table** (above), in `sequences.ts`.
- **Seat_View framings**, in `seatFraming.ts`: six entries keyed by `RoomLook.framing`.
- **Effect catalogue**, in `effects.ts`:

| Effect | Full | Reduced | Flash times (ms, within its sequence) |
|---|---|---|---|
| Rewind light cut | lights out at once | fade over at least 500 ms | 0 |
| VHS noise | animated noise | still dim overlay | none (noise is not a luminance flash) |
| Spin clock | 1 min per 20 ms | at most 3 changes per second | none |
| Beat 1 flash | one bright green flash, fireworks | one green tint over at least 500 ms, still highlight | 0 |
| Beat 3 shake | canvas shake | motionless highlight | none |
| Phone vibration | shake | motionless highlight | none |
| Red border | pulse | steady | none |

Each effect's timing and trigger step are the same in both variants (R18.1). The catalogue test checks that no one-second window holds more than three flash times (R18.7).

- **Audio cues**, listed in `CueId`, attached to steps in `sequences.ts`.

### UI_Text_Keys

New keys follow the existing dot-separated style in `src/locales`: `ui.flashback.pause`, `ui.flashback.continue`, `ui.flashback.beat1.confirm`, `ui.flashback.beat1.ad`, `ui.flashback.beat1.order`, `ui.flashback.beat2.group.1` to `.4`, `ui.flashback.beat3.lastSlot`, `ui.flashback.beat3.frozen`, `ui.flashback.beat3.gone`, `ui.flashback.beat4.followup.1` and `.2`, `ui.flashback.beat4.thread`, `ui.flashback.phone.transfer`, `ui.flashback.phone.decline`, `ui.flashback.phone.answer`, `ui.debrief.stamp`, `ui.debrief.heading`, `ui.debrief.alternatives`, `ui.debrief.download`, `ui.debrief.cardError`, `ui.debrief.playAgain`, `ui.debrief.backToBoard`, `ui.debrief.language`, `ui.debrief.unavailable`. VI and EN wording follows requirements R20.4 where the script fixes it. Follow-up officer messages add no plot fact absent from script §6 and §9 (R9.8). Phone labels are at most 24 characters in both Languages (R10.8); a locale test checks it. Rule Card text is **not** a new key: `debrief.rule.1`, `.2`, `.3` already exist in `src/locales/en.ts` / `vi.ts` and are exposed through `getDebrief().ruleCardKeys`.

## Correctness Properties

_A correctness property is a characteristic or behavior that should hold true across all valid executions of a system, stated formally. These statements bridge human-readable specifications and machine-verifiable correctness guarantees._

Reflection on the prework: the prework marked these as property-testable: sequencer replay and ordering (R3.6, R9.11, R9.14), pause equivalence (R5.3), stale-run discard (R9.15, R17.1 to R17.4), audio hold and resume (R9.12, R9.13), the Beat 4 report rules (R9.5, R9.6), the choice gate (R10.3, R10.4, R10.7), remount and router (R1.5, R9.10), Preference invariance (R18.1, R18.6, R20.2), the spin clock (R3.7, R18.2), the Room look (R4.2 to R4.5, R4.8, R11.3, R17.5), the Rule Card layout (R14.1, R14.4) and the contract tags (R2.5). Redundancy removed: R3.6 is folded into the no-replay property; R9.14 and R9.11 into the no-replay and pause properties; R9.15 and R17.2 to R17.4 into the stale-run property; R17.5 into the Room look property; R9.10 into the remount property. The remaining twelve each test a different module or a different failure.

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

For any sequence with cues and any interleaving of pauses and resumes, each cue is played exactly once, a handle's `positionMs` equals the running time since it started (it does not advance while paused), a pause pauses every live handle, a resume resumes the same handles, and after a run change every handle of the old run is stopped.

**Validates: Requirements 9.12, 9.13, 17.1**

### Property 5: Beat 4 is reported only at the right moments

For any interleaving of clock advances, pause open and close, restart confirmation open and cancel, UI remounts, Language changes and a restart, driven against the real Engine store at Beat 4: `reportBeat4Presented` is dispatched only when the sequence run equals `getRunIdentity`, `getBeat` is 4, the `settled` step has been reached, `getPhoneActions().enabled` is false and `getRestartConfirmation` is false; it is never dispatched before `settled`; it is never dispatched by a remount; the number of dispatches does not exceed one plus the number of pause-close and confirmation-cancel events that followed `settled` while the Engine had not recorded it; and once `getPhoneActions().enabled` is true no further dispatch happens.

**Validates: Requirements 9.5, 9.6, 9.14, 17.3**

### Property 6: At most one choice per run

For any sequence of activation attempts on the three Phone_Actions (clicks, key activations with and without `repeat`), changes of the enabled state, pause open and close, Language changes, remounts and run changes, the `ChoiceGate` returns a `choose` Action at most once per run, never when `enabled` is false, `paused` is true, `repeat` is true or a Final_Choice exists, and when the returned Actions are applied to the real Engine the recorded Final_Choice is the one that maps from the first returned Action, or none if no Action was returned.

**Validates: Requirements 10.2, 10.3, 10.4, 10.7, 12.2**

### Property 7: Screens depend on state and progress, not on history

For any Engine state reached by legal play in ACT3 and any contract progress, `act3ScreenFor` returns exactly one screen, the screen kind agrees with `getBeat` and `getConsequence`, a Beat panel never shows an item whose step has not been reached, and a controller created late over the same state and the same recorded progress (a remount, or adoption) yields the same screen and the same visible items as the original; for Beat 4 with `enabled` true every item is visible and no arrival step, sound or report occurs.

**Validates: Requirements 1.5, 1.1, 9.10**

### Property 8: Preferences change appearance, not progress

For any state in ACT3 or ACT4 and any `setLanguage` or `setReduceEffects` Action, the controller's progress (step reached, status, elapsed time, choice latch, report count, scheduled timers, audio cues) is identical before and after, and the effect catalogue returns the same trigger step and moment for `full` and `reduced`.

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

For any sequence of `setPressure`, `setStep` and run changes, `getPressure(currentRunId)` returns `off` and `getStep(currentRunId)` returns `null` unless the stored tag equals `currentRunId`; and after `resetForNewRun` both return those values for any run.

**Validates: Requirements 2.5, 17.1**

## Error Handling

| Situation | Behavior |
|---|---|
| Audio `play` throws, or the audio context is blocked | The sequencer catches it, skips the cue, keeps the step schedule. Steps, reveals and `reportBeat4Presented` never wait on audio. No error text. |
| A timer fires late (hidden tab) | The sequencer reaches every step with `atMs <= elapsed`. Steps stay in order; nothing is replayed. |
| A timer fires early (clock mismatch) | The sequencer sees `elapsed < atMs`, reschedules the remainder, reaches nothing. |
| A SCARE_05 event arrives with another `runId` | Dropped with no output and no log. |
| A SCARE_05 event arrives twice | The second is ignored by `EventId`. |
| UI mounts in ACT3 with no history | The controller adopts the state: earlier sequences become `done`, the screen for the current Beat or Consequence shows, no rewind, no arrival sounds, no report (except Beat 4 with `enabled` false, see Components). |
| Pause opens while a sequence runs | Timers cancelled, sounds paused, progress kept. Resume continues from the same step. |
| Restart confirmed while paused | The held sequence is discarded, not resumed (R17.4). |
| `reportBeat4Presented` is dropped by the Engine | Retried on pause close and on confirmation cancel while `enabled` is still false. If the Player can never get `enabled`, the Pause_Menu is the way out (D-5). |
| The Engine drops a `choose` the gate sent | The latch stays set, so no second `choose` is sent. The buttons stay disabled and the Player leaves through the Pause_Menu and Restart. The Engine path that could cause this (a visible Restart_Confirmation) is blocked because the pause is modal and the gate refuses while paused. |
| `getDebrief()` is `null` in ACT4 | The screen shows a localized notice and both restart buttons. Never an empty screen. |
| `getConsequence()` is `null` while `getFinalChoice()` is set (Case_Data mismatch) | The router shows the Beat 4 screen with the Phone_Action_Buttons removed and the Pause_Menu available. The Case_Data validation rejects this at load, so this is a last-resort guard. |
| Rule Card font load fails, canvas draw fails, `toBlob` returns `null` | An error message on the Debrief_Screen; every other control stays usable (R14.6). |
| The run changes during Rule Card generation | The result is discarded and nothing is downloaded (R17.1). |
| A store listener throws | The Engine store drops queued Actions and rethrows from the outermost `dispatch` (documented behavior of `src/engine/store.ts`). The controller keeps its own state valid because every listener step is idempotent. |
| Double click on a Continue or restart button | The second click (`detail > 1`) is ignored. |
| Held Enter on a focused button | `keydown` with `repeat` is prevented and ignored (R16.3, R10.4). |
| `pressure` written for an old run | Reads as `off` by the tag rule. |

Residual risks:

- **Shared files.** `compose.ts`, `App.tsx`, the Room layout export and the locale files are also edited by other specs. Each edit is small, listed above, and made by the owner or with the owner's sign-off.
- **R3F surface.** The version-specific R3F and Drei behavior (frame loop, camera control, canvas element access for the E2E marker) is unverified until the first world task checks Context7 for the installed versions.
- **Fake clock in the browser.** The E2E suite relies on Playwright's page clock replacing `setTimeout` and `performance.now`. The browser Clock port calls both through the global at call time, not at import time, so the fake takes effect. The first E2E task confirms it.
- **Audio assets and autoplay.** Sounds start only after a Player gesture. Some browsers may still suspend the context; the failure is silent by design.
- **Shake marker.** The E2E suite reads only the DOM and screenshots (`investigation-room` R27.1). The world sets `data-shake="on" | "off"` on the canvas element, and shake is a camera jitter, not a DOM transform, so Evidence_Text cannot move (R19.3).
- **Tab throttling.** A hidden tab slows timers. Steps stay in order, so only timing, not correctness, is affected.

## Testing Strategy

Two kinds of tests complement each other. Property tests (fast-check with Vitest, at least 100 runs each, `size: 'max'` for action-sequence arbitraries so runs get past the early phases) cover the twelve properties above. Example tests cover rendering, content, wiring and journeys.

**Property tests.** Each property is one test, tagged `Feature: rewind-and-debrief, Property N: <title>`. Files live in `src/presentation/props/` (Properties 1 to 6, 8, 9, 12), `src/world/flashback/` (10), `src/ui/` (7 router part, 11). Longer model-based properties get an explicit timeout as the third argument of `test.prop` (default 5 s is too short under the full suite). No property-based testing library is written from scratch; `fast-check` and `@fast-check/vitest`, already in `package.json`, are reused as `src/engine/props/` already does.

**Fakes.** `src/presentation/__fixtures__/` holds `FakeClock` (manual advance; timers fire in due-time order, ties in insertion order), `FakeAudio` (handles with a `positionMs` that advances with `FakeClock` only while resumed, and a call log), and a harness that builds a real Engine store at ACT3 or Beat 4 with the Engine's own fixtures (`src/engine/__fixtures__/reach.ts`, `arbitraries.ts`). Test files may import across folders; production code may not.

**Unit and component tests.**

- Controller with `FakeClock` and `FakeAudio`: rewind length is within 2 to 6 s and the clock label is `getClockLabel` at the end (R3.3, R3.5); Beat 4 order, report, retry, remount and single play (R9.2, R9.5, R9.6, R9.10, R9.11, R9.14); pause hold and resume (R5.3); stale-step discard after a restart (R9.15, R17.1 to R17.4) (R22.12).
- Fake audio: pause and resume keep each Beat 4 sound at its position; no sound of an earlier run plays after a restart (R9.12, R9.13, R17.6, R22.14).
- Component tests (jsdom): each panel shows what the Selectors return and only that (R2.2); no countdown element (R12.1); focus targets (R10.6, R13.7); Continue and restart buttons ignore `repeat` and `detail > 1`; `[Confirm]` dispatches once; news link attributes (R15.2); the Debrief shows five skill results in order and the two alternative consequences (R13.2, R13.4); Language switch keeps screen, step, enabled state and focus (R20.2).
- Locale tests: every UI_Text_Key has non-empty VI and EN text; phone labels are at most 24 characters; no sentence of a caption appears in Beat 4 narration (R10.10); beat content is free of text the panel items repeat (R19.6, after the C-7 trim).
- Effect catalogue test: no one-second window has more than three flash times (R18.7).
- Boundary test, in the style of `src/engine/boundary.test.ts`: `src/presentation` imports only `src/engine`, with no restricted globals.
- Seat_View and `roomLookFor` example tests for the framing table and the neutral phone prop.
- Rule Card: layout example for the shipped VI and EN rule text at 1080 × 1920; palette contrast at least 4.5:1; file name by Language.

**Playwright (`tests/e2e/rewind-and-debrief/`).** Chromium, 1280 × 720, keyboard and mouse, reading only the DOM, document title, downloads and canvas screenshots (`investigation-room` R27.1). Each journey starts at START_MENU and reaches the Reconstruct press through the shared investigation helper of `investigation-room` R27.5, then continues from its handoff marker. The suite never sleeps for an animation: it waits on an element, text, enabled state, download or URL, or moves the page clock with `page.clock` (R22.13). A request recorder fails any journey that contacts another origin (R22.11).

| Journey (R22) | Covers | Milestone |
|---|---|---|
| 22.1 start from handoff marker | Setup for all | M1 |
| 22.2 full path with `Answer` to the debrief and back to CASE_BRIEFING | R1, R3.2–3.6, R5, R6, R7, R8, R9.1–9.2, R10, R11, R13, R15, R16 | M1 |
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

**Milestone exit checks.** M1: R22.2, R22.6 to R22.9 and R22.11 pass, the fake-clock tests of R22.12 pass, and `npm run typecheck`, `npm run test` and `npm run lint` pass. M2: R22.3, R22.4, R22.5, R22.10 and R22.15 pass on top of M1, with the fake-audio tests of R17.6 and R22.14.

### Component split by milestone

Matches the requirements document's own "Delivery milestones" table verbatim; this table only adds the file-level breakdown.

| M1 (text-first, whole case playable) | M2 (Rule Card, animations, extended journeys) |
|---|---|
| `src/presentation`: ports, contract, sequencer, sequence table, controller, report, choice gate, progress, router, silent audio port | Web Audio port and cue assets, `PressureAudio` hold, `pressure` writes |
| `roomLook`, `seatFraming`, `FlashbackDirector`, `FlashbackProps`, step-based `FlashbackLights`, `CameraRig` framings | Reduce fades for lights, camera shake, `PhoneVibration` |
| `Act3Screens`, `Act3Hud`, `RewindScreen`, `BeatPanel`, Beat 1 to 4 panels, `PhoneActionButtons`, `ConsequenceScreen` (still scene), `ContinueControl`, keys, focus restore | `VhsNoise`, `SpinClock`, `GreenFlash`, `Fireworks`, message-arrival motion, `ConsequenceScene` (three scenes) |
| `DebriefScreen`, skills, alternatives, news, language, restart buttons | `RuleCardButton`, `ruleCard/*`, font asset |
| Boundary lint and test, UI_Text_Keys, locale tests | Effect catalogue test with real variants |
| E2E 22.1, 22.2, 22.6 to 22.9, 22.11 | E2E 22.3, 22.4, 22.5, 22.10, 22.15 and the fake-audio tests |

This matches the requirements' milestone table: the same step schedule runs in M1 and M2 so the timing never changes; M2 adds the effects that ride on those steps.

## Decisions made in this document

- **DD-1** The controller lives in a new plain-TypeScript folder, `src/presentation`, so World and UI can share it without importing each other and the whole timing layer is testable with no browser.
- **DD-2** The Presentation_Contract carries progress, including finished sequences (`status: 'done'`), so a remount rebuilds the screen from the contract alone. This extends `investigation-room` R29's wording; see "Open items for the spec owners".
- **DD-3** The rewind starts on the SCARE_05 event, guarded by a pending mark taken from the phase change, so there is no frame of Beat 1 before the rewind.
- **DD-4** The first Beat 4 report is sent at the `settled` step; retries fire on pause close and on confirmation cancel, only while the Engine has not recorded the report.
- **DD-5** The choice latch lives in the controller and is cleared only by a run change. Buttons are inert while paused.
- **DD-6** Continue and restart buttons ignore the second click of a multi-click (`detail > 1`).
- **DD-7** M1 and M2 share one step schedule. Only the effects change between milestones.
- **DD-8** The canvas shake is a camera jitter with a `data-shake` marker on the canvas element, never a DOM transform.
- **DD-9** The rewind lasts 4000 ms and each reveal uses the offsets in the sequence table; they are data and can be tuned without changing behavior.
- **DD-10** The spin clock counts down 1 minute per 20 ms (reduced: 17 minutes per 334 ms), ending at 3400 ms.
- **DD-11** The PNG Rule Card is drawn with the browser's built-in Canvas 2D API; no new npm dependency is added for it (see "`src/ui/debrief`" above).

## Open items for the spec owners

Per the task instructions, every point below is a mismatch or an unsettled dependency between this design and another spec or source; none is resolved silently here.

1. **`investigation-room` has no `design.md` yet.** This whole design's "Dependencies and handoffs" section rests on `investigation-room`'s *requirements* only (R1.6–R1.9, R2.2, R9, R22, R23, R29). Several of those requirements (R1.8 the Shared_Pause_Component's exact API, R2.6 the layer-mounting API, the Desk anchor export) are described at the requirement level, with no interface yet. This design proposes concrete shapes (`channel.pause.open()`, a `RoomLook`-accepting `Room`, a Desk anchor constant) that `investigation-room`'s design has not agreed to. **Owner action needed:** `investigation-room`'s design must confirm or amend these shapes before the first `rewind-and-debrief` world/UI task is implemented against them.
2. **`tech.md`'s dependency diagram has no `src/presentation` node.** `tech.md` draws `src/world ──► src/engine ◄── src/cases ──► src/locales` with `src/app` at the composition root; it does not mention a shared non-React module between `world` and `ui`. This design adds `src/presentation` and the edges `world → presentation`, `ui → presentation`, `presentation → engine`. **Owner action needed:** a steering edit to `tech.md` (and to `structure.md`'s "Target" tree, which also does not list `src/presentation`) is required before or alongside the first `rewind-and-debrief` task that creates the folder, since steering files are not edited by this design document itself.
3. **Where the Interaction_Channel/Presentation_Contract type lives is unsettled between the two specs.** `investigation-room` R29.1 says its own Composition_Root creates the Presentation_Contract; this design places the implementation in `src/presentation/contract.ts` and expects `investigation-room`'s design to import it rather than define a second one. If `investigation-room`'s design instead defines its own contract type, the two specs will each believe they own the single source of truth for `pauseOpen`/`pressure`/`presentationStep`. **Owner action needed:** the two spec owners must agree, in writing, on one module and one exported type before either spec's `app`/compose task lands.
4. **`presentationStep`'s "or none" wording versus the `done` status this design adds.** `investigation-room` requirements' Requirement 29 table describes `presentationStep` as "the ACT3_Presentation that is running and its current step, or none." This design's `StepRef.status: 'done'` keeps a value after a sequence ends (needed for remounts, R1.5/R9.10 of this spec's own requirements), which is not "none." **Owner action needed:** `investigation-room`'s requirements or design must either accept the `done` status as part of the field's contract, or this spec must change its remount strategy to not rely on a persisted contract value (for example, recomputing finished-sequence status purely from Engine state, which this design's `progressOf` helper already does for everything except knowing whether the *rewind itself* ever played in this Run — that one bit would then need another home). This is flagged as unresolved rather than decided here.
5. **Who plays the heartbeat sound is unsettled.** `investigation-room` R23.11 requires the red border and the heartbeat to render only from the shared `pressure` value so they start, pulse and stop together; this spec's R9.12/R9.13 requires the Beat 4 heartbeat to pause and resume with the Pause_Menu. If `investigation-room`'s own effect renderer plays the heartbeat sound independently of this spec's `AudioPort`/sequencer pause mechanism, the sound will not pause with the Pause_Menu, contradicting R9.12/R9.13 as read against `investigation-room`'s wording. This design proposes a single `PressureAudio` helper in `src/presentation` that both specs' renderers call, but `investigation-room`'s design has not adopted it (it does not exist yet). **Owner action needed.**
6. **Rule Card library choice was something the task asked to verify with Context7/web search if a library were proposed.** This design proposes using no library (native Canvas 2D), so no version check applies. Flagging this explicitly so a reviewer does not assume a lookup was skipped: if a future task finds Canvas 2D text shaping insufficient for Vietnamese diacritics on a target browser and proposes a library instead, that task must check Context7 or search the web for current versions before adding it, per `tech.md`.
7. **Locale edits are owned by `case-engine`, not by this spec, but are required for M1 to pass.** The requirements document's own C-6/C-7 handoffs (phone-action captions, beat-content trims) and the new `ui.*` keys this design adds all land in `src/locales`, which `AGENTS.md` says must go through the file's owner (the `case-engine` spec, per its own task table which already authored `src/locales/en.ts` / `vi.ts`). No task in this design document edits `src/locales` directly; that edit must be scheduled by/with the `case-engine` owner before the M1 exit checks (which include locale coverage tests) can pass. This mirrors the requirements document's own C-6/C-7 entries; it is restated here because this design's testing strategy depends on it.
8. **Script wording handoffs (C-8, C-9) stay open.** The requirements document already records these as handoffs to the script owner (the "half an hour ago" timing line and the "Officer calls" vs "Officer messages" wording). This design's `beat4` sequence and `PhoneVibration` (R4.9) assume the C-9 resolution (officer sends text only, Minh is the only caller). If C-9 is rejected, the `officer`/`follow1`/`follow2` steps' vibration cues and the `call` step's ringtone-vs-vibration split must be revisited; this design does not pre-empt that decision.
