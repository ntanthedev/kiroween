# Design Document: Case #02 Rewind, Margaret POV & The Notebook (`case-02-rewind-and-notebook`)

## Overview

`case-02-rewind-and-notebook` turns the `PRESS_CASE02_RECONSTRUCT` transition (`ACT2 → ACT3`) into the emotional and epistemic climax of **Case #02: The Other End** (*Hồ sơ #02 — Đầu dây bên kia*): the `C2_SCARE_06` tape-seek blackout rewind (`20:45 → 19:12`), Margaret Wilson's study restored to its pre-call November dusk inside the same `<MargaretStudyRoom />` `<Canvas>`, four player-paced zero-countdown POV steps (`BEAT_1`, `BEAT_2`, `DECISION`, `OUTCOME`), procedural WebAudio horror and forensic synthesis (`src/app/case02Sound.ts`), and `ACT4` *The Notebook* debrief (fountain-pen investigator inscription, closing dialogue, 3 summary cards, 4-Pillar Epistemic Review, inline `19:14` read-only simulator, and `1080 × 1920` dark-archival walnut-and-brass PNG Rule Card).

All gameplay rules already reside in `src/engine/case02/` (`case-02-the-other-end`). This spec adds zero gameplay rules to World or UI; instead, it owns **timed presentation, audio-visual craft, input-gate safety, and archival debrief rendering**. Its architecture rests on seven design decisions:

1. **DD-1 (Plain-TS Presentation Engine Outside React/Three/DOM):** `src/presentation/case02/` (`Case02Sequencer`, `Case02PresentationClock`, `Case02PresentationController`, `Case02ChoiceGate`, `Case02ScreenRouter`) contains zero React, Three.js, DOM, `Date`, `Math.random`, or timer globals. Time and audio enter exclusively via injected `Clock` and `Case02AudioPort` ports, making every millisecond schedule deterministically testable in Node.
2. **DD-2 (Zero-Edit Compliance with Existing Repo Boundary Tests):** Case #01's `eslint.config.js`, `src/presentation/boundary.test.ts`, `src/ui/selectors-only.test.ts`, and `src/interaction/pointerLock.clickSites.test.ts` scan all subdirectories recursively. To pass every check with **zero edits** to Case #01 files:
   - `src/presentation/case02/*.ts` imports only `./*` sibling modules within `src/presentation/case02/`, `../../engine/case02`, and `../../interaction/presentationContract` (defining structural `Case02PresentationContract` interfaces locally in `./contract.ts` while `src/interaction/case02PresentationContract.ts` owns `createCase02PresentationContract(backing?)`, bridging `pauseOpen` and `pressure` directly onto `case02.channel` in production);
   - Neither `src/world/case02/` nor `src/ui/case02/` ever reads `.run` or `['run']` (`Case02State` uses `state.active` read strictly via exported Selectors);
   - Neither `ACT3` nor `ACT4` ever calls `pointerLock.request(`.
3. **DD-3 (Zero-Remount `C2_SCARE_06` Tape-Seek Blackout Rewind):** `<Scene room={<MargaretStudyRoom />} />` stays mounted from `ACT1` through `ACT4`. During the `4200 ms` `rewind` sequence (`cut` → `power_hum` → `dial_rewind` → `receipt_vanish` → `flashback_seat` → `done`), `$48,500` wire receipts disappear and the camera snaps to `SEATED_EYE_HEIGHT = 1.18 m` strictly while the study is in blackout (`receipt_vanish` at `1800 ms`).
4. **DD-4 (Staged `Case02ChoiceGate` & Zero Countdown):** `DECISION` (`19:14`) moves focus onto a neutral heading (`tabIndex={-1}`), waits a `450 ms` `choices_ready` step to block carryover clicks from `BEAT_2`, rejects `repeat` keys and `detail > 1` multi-clicks, holds a synchronous `inFlight` lock across `chooseCase02Pov(choice)`, and recovers cleanly if `chosenPov` remains `null`.
5. **DD-5 (Monotonic Attention Ease-Down & Epistemic Restraint):** Choosing `'BOOKMARKED_SUPPORT'` or `'CALL_EMILY'` monotonically eases `alertMix` from `1 → 0` over `850 ms` (`1000 ms` under `reduceEffects`), turning off `ACT3` `pressure` and switching `OBJ_04`'s glyph-free screen texture from `popupAlert1912` to `calmGuide1914`. Outcomes enact only the next verification step—never blaming Margaret and never promising `$48,500` recovery.
6. **DD-6 (100% Procedural WebAudio in `src/app/case02Sound.ts`):** All eleven Case #02 audio cues (`penlightClick`, `webcamRelayClick`, `privacyCurtainSeek`, `deadAirDisconnect`, `windowSashRattle`, `transformerArcChime`, `yarnSnap`, `tapeSeekSweep`, `dialToneRewind`, `popupSiren`, `fountainPenScratch`) are synthesized from `OscillatorNode`, `BiquadFilterNode`, `GainNode`, and deterministic xorshift32 / Paul Kellet pink-noise `AudioBuffer`s with `positionMs` pause/resume tracking, `createCase02WorldSound(port)` room/scare adapter, and zero external `.mp3`/`.wav` assets.
7. **DD-7 (`ACT4` *The Notebook*, 4-Pillar Review, Immutable `19:14` Simulator, & Walnut-Brass PNG Card):** `ACT4` combines the fountain-pen inscription under `"Daniel — Westbridge Support"`, 4-Pillar Epistemic Review, read-only inline `19:14` simulator behind an explicit archival divider, and a `1080 × 1920` Walnut-and-Brass Canvas 2D PNG Rule Card using the already-bundled SIL OFL `PlusJakartaSans-Variable.ttf`.

---

## Architecture

### Cross-Spec Ownership Seam

| Concern | Owner Spec | Paths |
|---|---|---|
| `Case02State` (`state.active`), `dispatchCase02`, `C2_SCARE_01`–`C2_SCARE_06` emission, `getCase02Act3View`, `getCase02DebriefView` (including 4-Pillar `pillarReviews`), `case02.{en,vi}.ts`, `result.case02.pressureWriter` | `case-02-the-other-end` (`C2E`) | `src/engine/case02/**`, `src/cases/*case02*`, `src/locales/case02.{en,vi}.ts`, `src/app/{case02Bridge,compose}.ts` |
| `<MargaretStudyRoom />` (`7.6 m × 8.4 m × 3.05 m`), `ACT1`/`ACT2` rigs, `InvestigatorPenlightRig`, `Case02Scares` (`01`–`05`), `Case02Board` (`pressCase02Reconstruct()`), `Case02RoomSession` `ACT2 → ACT3` handoff, `virtualPointerLock.ts`, `playCase02ToAct3Handoff` | `case-02-investigation-study` (`C2I`) | `src/world/case02/{MargaretStudyRoom,Case02PresentScene,Case02PlayerRig,Case02Targeting,Case02Scares,InvestigatorPenlightRig,sound}.ts(x)`, `src/ui/case02/{Case02Hud,Case02Board,overlays/**}`, `tests/e2e/helpers/{virtualPointerLock,case02Journey}.ts` |
| 18 deterministic Mulberry32 `DataTexture`s (`popupAlert1912`, `calmGuide1914`, `desktop2045`), articulated props (`GrandfatherClock3D`, `AllInOneMonitor3D`, `SpiralPlanner3D`, `BankersLamp3D`), 5 forensic/narrative SVGs (`OhioDigestPhotoArt`, `MargaretEmilyPortraitArt`) | `case-02-environment-art` (`C2A`) | `src/world/case02/{case02Textures.ts,art/**}`, `src/ui/case02/art/**` |
| `createCase02PresentationContract(backing?)` bridging `case02.channel` (`pauseOpen`, `pressure`) with `presentationStep` & private `resetCase02ForNewRun` | **this spec** (`C2N`) | `src/interaction/case02PresentationContract.ts` |
| Plain-TS `Case02Sequencer`, `Case02PresentationClock`, `Case02PresentationController`, `Case02ChoiceGate`, `Case02ScreenRouter`, `rewindClock`, `effects` | **this spec** (`C2N`) | `src/presentation/case02/**` |
| `ACT3`/`ACT4` 3D flashback scene (`Case02FlashbackScene` + `Case02FlashbackDirector` alias), `CASE02_SEAT_FRAMINGS`, monotonic `alertMix` lighting/screen transition, Grandfather Clock & desk clock rewind spin | **this spec** (`C2N`) | `src/world/case02/{case02SeatFraming.ts,case02FlashbackLook.ts,Case02FlashbackScene.tsx,index.ts}` |
| Procedural WebAudio synthesizer (`Case02SoundPort` + `createCase02WorldSound` + 11 cue recipes) | **this spec** (`C2N`) | `src/app/case02Sound.ts`, `src/app/case02Presentation.ts` |
| 4-Beat `ACT3` Margaret POV screens, `ACT4` *The Notebook* debrief, 4-Pillar Epistemic Review, inline `19:14` simulator, `1080 × 1920` Walnut-and-Brass PNG Rule Card | **this spec** (`C2N`) | `src/ui/case02/act3/**`, `src/ui/case02/debrief/**`, `src/ui/case02/ruleCard/**` |
| Headless Playwright E2E journeys for rewind, POV choices, pause/restart, locales, `reduceEffects`, and Rule Card PNG | **this spec** (`C2N`) | `tests/e2e/case-02-rewind-notebook.spec.ts` |

### Module Dependency Graph

```mermaid
flowchart LR
  subgraph eng["src/engine/case02 (Pure TS - C2E)"]
    E2["Case02Store + Selectors + Actions + C2_SCARE_06"]
  end
  subgraph inter["src/interaction"]
    PC1["presentationContract.ts (Tagged, PressureState, PauseHandle)"]
    PC2["case02PresentationContract.ts (createCase02PresentationContract)"]
  end
  subgraph pres["src/presentation/case02 (Pure TS - zero DOM/React/Three/timers)"]
    P2["ports, contract, sequences, sequencer, rewindClock, choiceGate, router, effects, controller"]
  end
  subgraph world["src/world/case02 (R3F - zero UI/locales imports)"]
    W2["case02SeatFraming, case02FlashbackLook, Case02FlashbackScene"]
  end
  subgraph ui["src/ui/case02 (React - zero world/app imports)"]
    U2["act3/*, debrief/*, ruleCard/*"]
  end
  subgraph loc["src/locales"]
    L2["ui.ts t() + case02.{en,vi}.ts"]
  end
  subgraph app["src/app (Composition Root)"]
    A2["case02Sound.ts + case02Presentation.ts + compose.ts + App.tsx"]
  end

  PC2 --> PC1
  P2 --> E2
  P2 --> PC1
  W2 --> E2
  W2 --> PC1
  W2 --> P2
  U2 --> E2
  U2 --> PC1
  U2 --> P2
  U2 --> L2
  A2 --> E2
  A2 --> PC2
  A2 --> P2
  A2 --> W2
  A2 --> U2
  A2 --> L2
```

### `ACT2 → ACT3` Handoff & `C2_SCARE_06` Rewind Sequence Diagram

```mermaid
sequenceDiagram
  participant Player
  participant Board as Case02Board (ACT2)
  participant Store as Case02Store
  participant RoomSess as Case02RoomSession (C2I)
  participant Ctrl as Case02PresentationController
  participant Contract as Case02PresentationContract
  participant Audio as Case02SoundPort
  participant Render as Case02FlashbackScene & Case02Act3Screens

  Player->>Board: Click "Reconstruct"
  Board->>Store: dispatch(pressCase02Reconstruct())
  Store-->>RoomSess: state listener (ACT2 -> ACT3)
  Note over RoomSess: Releases PointerLock, clears target/overlay,<br/>stops ACT1/ACT2 sounds; MargaretStudyRoom stays mounted
  Store-->>Ctrl: state listener (ACT2 -> ACT3, step = BEAT_1)
  Store-->>Ctrl: event listener (SCARE: C2_SCARE_06, {runId, seq})
  Ctrl->>Contract: step.set(runId, {kind: 'rewind', index: 0, status: 'running'})
  Ctrl->>Contract: pressure.set(runId, {on: true, periodMs: 620})
  Note over Store,Render: dispatch returns -> first ACT3 React commit
  Contract-->>Render: 0 ms (cut): blackout, SpinClock @ 20:45, Case02RewindScreen
  Ctrl->>Audio: 350 ms (power_hum): play('tapeSeekSweep')
  Ctrl->>Audio: 1050 ms (dial_rewind): play('dialToneRewind')
  Note over Render: GrandfatherClock3D & SpinClock spin 20:45 -> 19:12
  Ctrl->>Contract: 1800 ms (receipt_vanish): hide $48,500 receipts, snap camera to beat1 (y=1.18)
  Ctrl->>Contract: 2900 ms (flashback_seat): pre-call dusk + popupAlert1912 glow
  Ctrl->>Contract: 4200 ms (done) -> starts 'beat1' sequence (19:12)
  Contract-->>Render: Mounts Case02Beat1HijackPanel + Historical_Record_Disclaimer
```

### `ACT3` Step & `Case02ChoiceGate` State Machine

```mermaid
stateDiagram-v2
  [*] --> RewindRunning: C2_SCARE_06 delivered
  RewindRunning --> RewindHeld: pauseOpen = true
  RewindHeld --> RewindRunning: pauseOpen = false
  RewindRunning --> Beat1Reveal: rewind done (4200 ms)
  [*] --> AdoptedReady: Mount in ACT3 without running rewind

  Beat1Reveal --> Beat1Ready: ready (1200 ms)
  Beat1Ready --> Beat2Reveal: advanceCase02Act3()
  Beat2Reveal --> Beat2Ready: ready (1250 ms)
  Beat2Ready --> DecisionPrompt: advanceCase02Act3()

  DecisionPrompt --> ChoicesReady: choices_ready (450 ms)
  ChoicesReady --> GateInFlight: single click / Enter / Space (all R9.3 guards pass)
  GateInFlight --> OutcomeReveal: chosenPov !== null ('recorded')
  GateInFlight --> ChoicesReady: chosenPov === null ('notRecorded')

  OutcomeReveal --> OutcomeReady: ready (1500 ms)
  OutcomeReady --> Act4Notebook: proceedToCase02Debrief()
```

---

## Components and Interfaces

### 1. Case #02 Engine Surface Used (`src/engine/case02/index.ts`)

| Kind | Identifier | Purpose in `C2N` |
|---|---|---|
| Selector | `getCase02LifecyclePhase(state)` | Phase routing (`'ACT3'`, `'ACT4'`), run/handoff watch |
| Selector | `getCase02RunId(state)` | `syncRun()` stale-callback guard, contract tag reads/writes, PNG export guard |
| Selector | `getCase02Preferences(state)` | `language` (`'EN' \| 'VI'`), `reduceEffects` (`boolean`) |
| Selector | `getCase02RestartConfirmation(state)` | `Case02ChoiceGate` refusal check, `Escape` key guard |
| Selector | `getCase02Stage(state)` | `ACT3` HUD top-left objective and open question |
| Selector | `getCase02ClockKey(state)` | `ACT3` clock key (`19:12`, `19:13`, `19:14`) once `rewind` completes |
| Selector | `getCase02Act3View(state)` | `step`, `attentionActive`, `disclaimerKey`, `beatContentKey`, `canAdvance`, `choices`, `chosenPov`, `outcomeReactionKey`, `outcomeExplanationKey`, `canProceedToDebrief` |
| Selector | `getCase02DebriefView(state)` | `primaryChoice`, `notebookNoteKey`, `margaretLineKey`, `emilyLineKey`, `summaryKeys`, `pillarReviews` (4-Pillar Epistemic Review), `historicalDisclaimerKey`, `alternativeChoices`, `previewChoice`, `previewView`, `ruleCardKeys`, `ruleCardTakeawayKey`, `ftcResource`, `fictionNoteKey` |
| Action | `advanceCase02Act3()` | `BEAT_1 → BEAT_2` and `BEAT_2 → DECISION` `Continue` controls |
| Action | `chooseCase02Pov(choice)` | Dispatched solely through `Case02ChoiceGate.activate` in `DECISION` |
| Action | `proceedToCase02Debrief()` | `OUTCOME → ACT4` `Continue to The Notebook` control |
| Action | `previewCase02DebriefChoice(choice)` | Inline `19:14` simulator toggle (`choice` or `null`) on `ACT4` |
| Action | `setCase02Language(language)` | Live `VI` / `EN` toggle on `ACT4` |
| Action | `restartCase02PlayAgain()` | `ACT4 → CASE_BRIEFING` (`runId` increments) |
| Action | `exitCase02ToBoard()` | `ACT4 → IDLE` (`CASE_SELECT`, `runId` increments) |
| Event | `C2_SCARE_06` | Starts `rewind` (`20:45 → 19:12`) once per `{ runId, seq }` |

---

### 2. Plain-TS Timed Engine (`src/presentation/case02/`)

#### 2.1 Ports (`src/presentation/case02/ports.ts`)

```ts
export type TimerHandle = { cancel(): void };

export interface Clock {
  /** Monotonic milliseconds. */
  now(): number;
  setTimer(delayMs: number, cb: () => void): TimerHandle;
}

export type Case02WorldSoundCue =
  | 'penlightClick'         // F Investigator Penlight toggle
  | 'webcamRelayClick'      // C2_SCARE_01
  | 'privacyCurtainSeek'    // C2_SCARE_02
  | 'deadAirDisconnect'     // C2_SCARE_03
  | 'windowSashRattle'      // C2_SCARE_03
  | 'transformerArcChime'   // C2_SCARE_04
  | 'yarnSnap';             // C2_SCARE_05

export type Case02CueId =
  | Case02WorldSoundCue
  | 'tapeSeekSweep'         // C2_SCARE_06 @ power_hum (350 ms)
  | 'dialToneRewind'        // C2_SCARE_06 @ dial_rewind (1050 ms)
  | 'popupSiren'            // ACT3 BEAT_1 @ hijack_lockup (550 ms)
  | 'fountainPenScratch';   // ACT4 entry @ ink_stroke (0 ms)

export interface SoundHandle {
  pause(): void;
  resume(): void;
  stop(): void;
  /** Advances strictly while resumed. */
  readonly positionMs: number;
}

export type Case02PlayOptions = {
  readonly loop?: boolean;
  readonly reduceEffects?: boolean;
};

export interface Case02AudioPort {
  play(cue: Case02CueId, opts?: Case02PlayOptions): SoundHandle;
}

export function createSilentCase02AudioPort(): Case02AudioPort;
```

#### 2.2 Structural Contract (`src/presentation/case02/contract.ts` & `src/interaction/case02PresentationContract.ts`)

`src/presentation/case02/contract.ts` imports only `Tagged`, `PressureState`, `PauseHandle`, and `PressureWriter` from `../../interaction/presentationContract` (satisfying `src/presentation/boundary.test.ts` line 72):

```ts
import type {
  PauseHandle,
  PressureState,
  PressureWriter,
  Tagged,
} from '../../interaction/presentationContract';

export type Case02SequenceKind =
  | 'rewind'
  | 'beat1'
  | 'beat2'
  | 'decision'
  | 'outcome'
  | 'notebookEntry';

export type Case02StepRef = {
  readonly kind: Case02SequenceKind;
  readonly index: number;
  readonly status: 'running' | 'held' | 'done';
};

export type Case02ContractSnapshot = {
  readonly pauseOpen: boolean;
  readonly pressure: Tagged<PressureState>;
  readonly presentationStep: Tagged<Case02StepRef | null>;
};

export interface Case02PresentationContract {
  subscribe(listener: () => void): () => void;
  getSnapshot(): Case02ContractSnapshot;
  getPauseOpen(): boolean;
  getPressure(currentRunId: number): PressureState;
  getStep(currentRunId: number): Case02StepRef | null;
}

export interface Case02StepWriter {
  set(runId: number, value: Case02StepRef | null): void;
}

export type { PauseHandle, PressureState, PressureWriter, Tagged };
```

`src/interaction/case02PresentationContract.ts` (importing only `./presentationContract`) implements `createCase02PresentationContract(backing?)` so that in production (`9.1`) it bridges directly onto `case02.channel`—ensuring `<TopLayer>` (`PauseMenu`) `pauseOpen` toggles reach `Case02PresentationController` and `ACT3` `pressure` writes reach `<EffectLayer store={bridgeStore} channel={channel}>`—while defaulting to a standalone `createPresentationContract()` when `backing` is omitted in isolated unit tests:

```ts
import {
  createPresentationContract,
  type PauseHandle,
  type PresentationContract,
  type PressureWriter,
} from './presentationContract';

export type Case02ContractBacking = {
  readonly contract: PresentationContract;
  readonly pause: PauseHandle;
  readonly pressure: PressureWriter;
};

export type Case02ContractBundle = {
  readonly contract: Case02PresentationContract;
  readonly pause: PauseHandle;
  readonly pressure: PressureWriter;
  readonly step: Case02StepWriter;
  readonly reset: { resetCase02ForNewRun(newRunId: number): void };
};

export function createCase02PresentationContract(
  backing?: Case02ContractBacking,
): Case02ContractBundle;
```

#### 2.3 Sequence Timing Table (`src/presentation/case02/sequences.ts`)

All Case #02 `ACT3` and `ACT4` step schedules live as immutable data in `CASE02_SEQUENCES`:

| `Case02SequenceKind` | Total `ms` | Ordered Steps (`id @ atMs`) | Cues & Visual / State Effects |
|---|---|---|---|
| `rewind` (`C2_SCARE_06`) | `4200` | `cut @ 0` → `power_hum @ 350` → `dial_rewind @ 1050` → `receipt_vanish @ 1800` → `flashback_seat @ 2900` → `done @ 4200` | `cut`: `20:45` lights cut (600 ms fade if `reduceEffects`), `SpinClock` starts at `20:45`. `power_hum`: `tapeSeekSweep` cue, magnetic scanlines on. `dial_rewind`: `dialToneRewind` cue, `GrandfatherClock3D` & desk clock spin backwards. `receipt_vanish`: `$48,500` receipts & folders hidden in darkness, camera snaps to `CASE02_SEAT_FRAMINGS.beat1` (`y = 1.18`). `flashback_seat`: pre-call rainstorm dusk + `popupAlert1912` screen glow fade up. `done`: `Case02RewindScreen` clears, `beat1` starts (`19:12`). |
| `beat1` (`19:12`) | `1200` | `article @ 0` → `hijack_lockup @ 550` → `ready @ 1200` | `article`: *Ohio Daily Digest* Maple Grove page visible. `hijack_lockup`: crimson Westbridge modal locks viewport + `popupSiren` cue (soft notice tone if `reduceEffects`). `ready`: `Continue` button enables; waits indefinitely. |
| `beat2` (`19:13`) | `1250` | `anchor_bookmark @ 0` → `anchor_emily @ 650` → `ready @ 1250` | Camera glides (`800 ms`) to `beat2`. `anchor_bookmark`: Official OS Support Bookmark card highlights. `anchor_emily`: Emily's Portrait Phone Favorite card highlights. `ready`: `Continue` enables; waits indefinitely. |
| `decision` (`19:14`) | `450` | `prompt @ 0` → `choices_ready @ 450` | Camera glides to `decision`; focus lands on neutral heading (`tabIndex={-1}`). `choices_ready`: unlocks `Case02ChoiceGate` readiness (`notReady` cleared), preventing carryover clicks from `BEAT_2`. |
| `outcome` (`19:14`) | `1500` | `enactment @ 0` → `summary @ 900` → `ready @ 1500` | `enactment`: mounts branch-specific enactment (`CALL_POPUP` speakerphone vs `BOOKMARKED_SUPPORT` tab close + official guide vs `CALL_EMILY` Emily verification call); if `'BOOKMARKED_SUPPORT'` or `'CALL_EMILY'`, turns `pressure` off and eases `alertMix` `1 → 0`. `summary`: reveals 1-sentence grounded `outcomeExplanationKey`. `ready`: enables `Continue to The Notebook`. |
| `notebookEntry` (`ACT4`) | `1100` | `ink_stroke @ 0` → `settled @ 1100` | `ink_stroke`: plays `fountainPenScratch` once and reveals `"Name given on the call. Identity unverified."` beneath `"Daniel — Westbridge Support"` (instant static text under `reduceEffects`). `settled`: sequence marked `done`. |

#### 2.4 Rewind Clock & Grandfather Clock Spin Math (`src/presentation/case02/rewindClock.ts`)

- `REWIND_START_MINUTES = 20 * 60 + 45 = 1245` (`20:45`); `REWIND_END_MINUTES = 19 * 60 + 12 = 1152` (`19:12`); total delta = `93` minutes across `CASE02_SPIN_END_MS = 3600 ms` (finishing `600 ms` before `done @ 4200 ms` so `19:12` settles legibly).
- **Full variant (`reduceEffects === false`):**
  `minutes = Math.max(1152, 1245 - Math.floor((elapsedMs / 3600) * 93))` (1 minute every `~38.71 ms`).
- **Reduced variant (`reduceEffects === true`):**
  Updates at most **3 times per second** (`stepIndex = Math.floor(elapsedMs / 400)` -> `2.5 Hz <= 3 Hz`), stepping `Math.min(93, stepIndex * 11)` minutes so `20:45 → 19:12` completes smoothly with zero rapid digit flicker.
- At `elapsedMs >= 3600` (or outside `rewind`), `case02SpinClockLabel` returns `null` and the HUD renders `t(language, getCase02ClockKey(state))`.
- `case02ClockAnglesAt(elapsedMs, reduceEffects)` returns `{ minuteHandRad, hourHandRad, pendulumRad }` for `GrandfatherClock3D`: smooth reverse angular sweep in full mode, stepped `2.5 Hz` hands with `pendulumRad = 0` when `reduceEffects === true` or `pauseOpen === true`.

#### 2.5 Choice Gate (`src/presentation/case02/choiceGate.ts`)

```ts
import type { Case02PovChoice, Case02Store } from '../../engine/case02';
import type { Case02PresentationContract } from './contract';

export type ActivationInput =
  | { readonly kind: 'click'; readonly detail: number }
  | { readonly kind: 'key'; readonly repeat: boolean };

export type Case02ChoiceRefusal =
  | 'repeat'
  | 'multiClick'
  | 'inFlight'
  | 'notReady'
  | 'alreadyChosen'
  | 'paused'
  | 'restartConfirmation'
  | 'otherRun'
  | 'unlisted';

export type Case02ChoiceResult =
  | { readonly kind: 'refused'; readonly reason: Case02ChoiceRefusal }
  | { readonly kind: 'recorded'; readonly choice: Case02PovChoice }
  | { readonly kind: 'notRecorded' };

export type Case02ChoiceGateSnapshot = {
  readonly runId: number;
  readonly inFlight: boolean;
  readonly choicesReady: boolean;
};

export interface Case02ChoiceGate {
  activate(choice: Case02PovChoice, input: ActivationInput): Case02ChoiceResult;
  subscribe(listener: () => void): () => void;
  getSnapshot(): Case02ChoiceGateSnapshot;
}
```

#### 2.6 Presentation Controller & Router (`src/presentation/case02/controller.ts`, `router.ts`)

```ts
export type Case02Act3Screen =
  | { readonly kind: 'rewind' }
  | { readonly kind: 'beat1' }
  | { readonly kind: 'beat2' }
  | { readonly kind: 'decision' }
  | { readonly kind: 'outcome'; readonly choice: Case02PovChoice };

export interface Case02PresentationClock {
  elapsedMs(): number;
  current(): { readonly runId: number; readonly kind: Case02SequenceKind } | null;
}

export interface Case02PresentationController {
  readonly choiceGate: Case02ChoiceGate;
  readonly presentationClock: Case02PresentationClock;
  readonly pause: PauseHandle;
  dispose(): void;
}

export type CreateCase02PresentationControllerArgs = {
  readonly store: Case02Store;
  readonly contract: Case02PresentationContract;
  readonly pause: PauseHandle;
  readonly pressure: PressureWriter;
  readonly step: Case02StepWriter;
  readonly clock: Clock;
  readonly audio: Case02AudioPort;
};

export function createCase02PresentationController(
  args: CreateCase02PresentationControllerArgs,
): Case02PresentationController;
```

#### 2.7 Sequencer & Effects Catalog Contracts (`sequencer.ts`, `effects.ts`)

```ts
export type Case02StepCue = {
  readonly cue: Case02CueId;
  readonly loop?: boolean;
  readonly stopAt?: 'sequenceEnd' | 'never';
};

export type Case02StepDef = {
  readonly id: string;
  readonly atMs: number;
  readonly cues?: readonly Case02StepCue[];
};

export type Case02SequenceDef = {
  readonly kind: Case02SequenceKind;
  readonly steps: readonly Case02StepDef[];
};

export interface Case02Sequencer {
  start(): void;
  pause(): void;
  resume(): void;
  cancel(): void;
  readonly reached: number;
  readonly status: 'idle' | 'running' | 'held' | 'done' | 'cancelled';
  elapsedMs(): number;
  outlivingLoops(): readonly SoundHandle[];
}

export type Case02EffectId =
  | 'rewindBlackoutCut'
  | 'tapeScanlines'
  | 'rewindClockSpin'
  | 'hijackModalLockup'
  | 'attentionVignette'
  | 'tabCloseTransition'
  | 'fountainPenInkReveal';

export type Case02EffectVariant = {
  readonly triggerStepId: string;
  readonly look: string;
  readonly durationMs: number;
  readonly flashTimesMs: readonly number[];
};

export function case02VariantOf(
  effectId: Case02EffectId,
  reduceEffects: boolean,
): Case02EffectVariant;

export function maxFlashesInAnyOneSecond(timesMs: readonly number[]): number;
```

Controller invariants:
1. **`syncRun()` first on every callback:** Reads `getCase02RunId(store.getState())`. On mismatch with `lastRunId`, synchronously cancels all sequencers and `SoundHandle`s, clears `inFlight`, `act3RunId`, and `playedScareSeqs`, and resets `presentationClock` to `0`—independent of store-listener subscription order.
2. **Pause freeze (`pauseOpen = true`):** Calls `sequencer.pause()` (folding elapsed ms and pausing every live `SoundHandle` at `positionMs`) and writes `{ kind, index, status: 'held' }`. On `pauseOpen = false` (same `runId`), resumes remaining delay and `SoundHandle`s with `0 ms` drift. If a restart occurred while paused, `syncRun()` discards the held sequence instead of resuming it (`R17.4`).
3. **`ACT3` Pressure writes:** Sets `pressure.set(runId, { on: true, periodMs: 620 })` during `ACT3` while `attentionActive` is `true` (`BEAT_1`, `BEAT_2`, `DECISION`, and `OUTCOME` when `chosenPov === 'CALL_POPUP'`), and sets `pressure.set(runId, { on: false })` synchronously inside the state listener when `chosenPov` becomes `'BOOKMARKED_SUPPORT'` or `'CALL_EMILY'`.

---

### 3. Pre-Call Study State & `CASE02_SEAT_FRAMINGS` (`src/world/case02/`)

#### 3.1 Mathematically Verified `CASE02_SEAT_FRAMINGS` (`src/world/case02/case02SeatFraming.ts`)

All poses sit inside Margaret's `7.6 m × 8.4 m × 3.05 m` study (`x ∈ [-3.80, 3.80]`, `z ∈ [-4.20, 4.20]`) on the seated `+Z` side of the North Study Desk at `SEATED_EYE_HEIGHT = 1.18 m`, verified against `16:9` `60°` vertical FOV (`ASPECT_16_9 = 16 / 9`) for anchors `OBJ_04` `(-0.15, 1.05, -2.10)`, `OBJ_01` `(-1.10, 0.80, -2.05)`, `PHONE` `(0.26, 0.79, -1.90)`, and `CLOCK` `(-0.64, 0.82, -2.12)`:

| Framing ID | Eye `(x, y, z)` | Look-At `(x, y, z)` | `yawDeg` | `pitchDeg` | `OBJ_04` NDC `(x, y)` | `OBJ_01` NDC `(x, y)` | `PHONE` NDC `(x, y)` |
|---|---|---|---|---|---|---|---|
| `beat1` (`19:12`) | `(-0.45, 1.18, -1.04)` | `(-0.35, 0.98, -2.08)` | `174.51°` | `-10.84°` | `(+0.176, +0.121)` | `(-0.726, -0.340)` | `(+0.620, -0.370)` |
| `beat2` (`19:13`) | `(-0.46, 1.18, -0.98)` | `(-0.42, 0.92, -2.05)` | `177.86°` | `-13.65°` | `(+0.231, +0.215)` | `(-0.599, -0.192)` | `(+0.660, -0.267)` |
| `decision` (`19:14`) | `(-0.42, 1.18, -1.00)` | `(-0.36, 0.92, -2.04)` | `176.70°` | `-14.01°` | `(+0.181, +0.223)` | `(-0.672, -0.201)` | `(+0.608, -0.261)` |
| `outcomePopup` | `(-0.28, 1.18, -1.18)` | `(-0.15, 1.04, -2.10)` | `171.96°` | `-8.57°` | `(0.000, +0.018)` | *(tight on PC)* | `(+0.505, -0.554)` |
| `outcomeBookmark` | `(-0.38, 1.18, -1.08)` | `(-0.28, 0.98, -2.08)` | `174.29°` | `-11.26°` | `(+0.119, +0.125)` | `(-0.833, -0.361)` | `(+0.576, -0.389)` |
| `outcomeEmily` | `(-0.26, 1.18, -1.06)` | `(+0.08, 0.86, -1.94)` | `158.88°` | `-18.74°` | `(-0.266, +0.349)` | *(turned to phone)* | `(+0.170, -0.095)` |
| `notebookDebrief` (`ACT4`) | `(-0.58, 1.18, -0.96)` | `(-0.68, 0.88, -2.06)` | `185.19°` | `-15.20°` | `(+0.474, +0.257)` | `(-0.343, -0.101)` | `(+0.963, -0.280)` |

#### 3.2 Pre-Call Study Look & Monotonic Attention Ease (`src/world/case02/case02FlashbackLook.ts`)

```ts
export type Case02MonitorTextureId = 'desktop2045' | 'popupAlert1912' | 'calmGuide1914';

export type Case02StudyLook = {
  readonly variant: 'aftermath2045' | 'preCall1912';
  readonly lighting: 'aftermath' | 'blackout' | 'preCallAlert' | 'preCallCalm';
  readonly receiptsVisible: boolean;
  readonly monitorTexture: Case02MonitorTextureId;
  readonly framing: keyof typeof CASE02_SEAT_FRAMINGS;
  readonly targetAlertMix: 0 | 1;
};
```

- Before `rewind.receipt_vanish` (`0..1800 ms`): `variant: 'aftermath2045'`, `lighting: 'blackout'` from `cut`, `receiptsVisible: false` from `cut` (`0 ms`) so `$48,500` receipts disappear immediately in the blackout cut.
- From `receipt_vanish` (`1800 ms`) through `DECISION`: `variant: 'preCall1912'`, `receiptsVisible: false`, `monitorTexture: 'popupAlert1912'`, `targetAlertMix: 1`.
- In `OUTCOME`:
  - `'CALL_POPUP'` keeps `targetAlertMix: 1`, `lighting: 'preCallAlert'`, `monitorTexture: 'popupAlert1912'`, `framing: 'outcomePopup'`.
  - `'BOOKMARKED_SUPPORT'` and `'CALL_EMILY'` set `targetAlertMix: 0`, `lighting: 'preCallCalm'`, `monitorTexture: 'calmGuide1914'`, and monotonically step `alertMix` from `1 → 0` via `stepCase02AlertMix(prevMix, targetAlertMix, deltaS, reduceEffects, pauseOpen)` (`850 ms` full, `1000 ms` reduced, `0` change while `pauseOpen === true`, strictly non-increasing once `targetAlertMix === 0`).
- Light budget inside `Case02FlashbackScene.tsx` (which also exports `Case02FlashbackDirector = Case02FlashbackScene` in `src/world/case02/Case02FlashbackScene.tsx` and `src/world/case02/index.ts` for seamless `C2I` and `C2A/3.1` alignment): `1` `AmbientLight` + `4` `PointLight`s (`bankersLamp`, `studyOverhead`, `monitorGlow`, `bayWindowRain`) + `0` `SpotLight`s.

#### 3.3 Study Lighting & Color-Temperature Interpolation Table

| Lighting Mode | `AmbientLight` `(hex, intensity)` | `bankersLamp` `(-1.42, 1.18, -2.18)` | `studyOverhead` `(0.0, 2.88, -0.35)` | `monitorGlow` `(-0.15, 1.08, -1.92)` | `bayWindowRain` `(0.0, 1.75, -3.95)` |
|---|---|---|---|---|---|
| `aftermath` (`20:45` pre-`cut`) | `(#2a2420, 0.42)` | `(#ffd28a, 1.15)` | `(#e6c9a2, 0.72)` | `(#5a7fa8, 0.48)` | `(#4c688a, 0.55)` |
| `blackout` (`cut..flashback_seat`) | `(#060709, 0.05)` | `(#000000, 0.00)` | `(#000000, 0.00)` | `(#180808, 0.08)` | `(#1a2636, 0.14)` |
| `preCallAlert` (`alertMix = 1`) | `(#241718, 0.36)` | `(#ffca7a, 0.92)` | `(#c99b78, 0.44)` | `(#ff3b2f, 1.35)` | `(#466384, 0.62)` |
| `preCallCalm` (`alertMix = 0`, eased / `ACT4`) | `(#232b30, 0.46)` | `(#ffd89a, 1.18)` | `(#dfd0b8, 0.68)` | `(#6ec4b8, 0.62)` | `(#58789c, 0.58)` |

---

### 4. 4-Beat Margaret POV UI (`src/ui/case02/act3/`)

| Component | Responsibility & Accessibility / Horror Details |
|---|---|
| `Case02Act3Screens.tsx` | Reads `case02ScreenFor(state, stepRef)` via `useSyncExternalStore`; mounts `Case02Act3Hud`, `useCase02Act3Keys` (capture/bubble `Escape` handler matching `useAct3Keys`), `useCase02FocusRestore`, and the active screen (`data-testid="case02-act3"`, `data-step`, `data-attention`, `data-choices-ready`). |
| `Case02RewindScreen.tsx` & `Case02SpinClock.tsx` | Shown only while `rewind` is `'running'` or `'held'`; renders `case02SpinClockLabel` (`20:45 → 19:12`), subtle magnetic tape-tracking scanlines (`still` dim tint when `reduceEffects` is `true`), and `Pause` (`II`), with zero action buttons. |
| `Case02Beat1HijackPanel.tsx` | Renders the persistent `Historical_Record_Disclaimer`, `"Simulated dossier material"` badge, *Ohio Daily Digest* (`OhioDigestPhotoArt`) overtaken at `550 ms` by the crimson fake modal (`"WESTBRIDGE SECURITY LOCKUP — CALL +1 (800) 555-0194"`), `beatContentKey`, and player-paced `Continue` (`enabled` at `1200 ms`). |
| `Case02Beat2AnchorsPanel.tsx` | Contrasts the locked browser header against two calm side-by-side anchor cards: (1) **Bookmarked Official OS Support Guide** (`anchor_bookmark @ 0 ms`) and (2) **Emily — Daughter (Favorites)** (`anchor_emily @ 650 ms`), plus `Continue` (`enabled` at `1250 ms`). |
| `Case02DecisionPanel.tsx` | Focuses `#case02-decision-heading` (`tabIndex={-1}`) on mount; displays the three `POV_Choice` cards (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`), disabled until `choices_ready` (`450 ms`) and wired exclusively through `choiceGate.activate(choice, input)`. |
| `Case02OutcomePanel.tsx` | Renders the distinct interactive enactment per `chosenPov`: (a) **`CALL_POPUP`** — simulated speakerphone timer `00:04` displaying `"Daniel — Westbridge Support"` halting at `[Before Remote Session Grant]`; (b) **`BOOKMARKED_SUPPORT`** — hijacked tab closing animation (`instant` under `reduceEffects`) revealing the calm Official OS Support verification checklist; (c) **`CALL_EMILY`** — Portrait Phone call card with Emily's calm verification dialogue. Reveals `outcomeReactionKey` + 1-sentence `outcomeExplanationKey` at `900 ms` and `Continue to The Notebook` at `1500 ms`. |

---

### 5. Procedural WebAudio Synthesizer (`src/app/case02Sound.ts`)

`createCase02SoundPort({ gate, clock }): Case02AudioPort & { stopAll(): void }` shares the session `AudioGate` from `src/app/sound.ts` (zero `AudioContext` creation before the player's first gesture), synthesizes all 11 `Case02CueId`s deterministically from `CueRecipe` segment tables (reusing xorshift32 white noise + Paul Kellet 7-pole pink noise), and exports `createCase02WorldSound(port): Case02WorldSound` (`{ play(cue: Case02WorldSoundCue): void; stopAll(): void }`) for `C2I`'s penlight and `C2_SCARE_01`–`05` controller:

| `Case02CueId` | Nominal `ms` | Exact WebAudio Synthesis Recipe |
|---|---|---|
| `penlightClick` | `25` | Crisp brass micro-switch click (`square` `2200 → 1150 Hz`, `12 ms`, `peak 0.08` + `bandpass` transient `3600 Hz`, `Q = 3.5`, `25 ms`, `peak 0.14`). |
| `webcamRelayClick` | `220` | `2 ms` attack `square` click (`1850 → 920 Hz`, `peak 0.07`) + `bandpass` transient (`3200 Hz`, `Q = 3.2`, `35 ms`, `peak 0.16`) + faint `60 ms` reed-release click at `140 ms` (`1120 Hz`, `peak 0.05`). |
| `privacyCurtainSeek` | `1450` | Screen-blank sub-bass drop (`sine` `96 → 38 Hz`, `280 ms`, `peak 0.20`) + 6 rapid HDD voice-coil actuator seek bursts (`bandpass` pink noise `1650–2900 Hz`, `Q = 4.0`, `28 ms` each at `180, 290, 360, 520, 690, 840 ms`) + 5 phantom remote keystroke micro-clicks (`highpass` `3800 Hz`, `18 ms` at `420, 610, 780, 980, 1190 ms`). |
| `deadAirDisconnect` | `2300` | Narrow-band PSTN telephone line hiss (`bandpass` pink noise `300–3400 Hz`, center `1150 Hz`, `Q = 0.85`, `0..1150 ms`, `peak 0.075`) followed by 3 North American SIT/disconnect tones: `950 Hz` (`1180..1510 ms`), `1400 Hz` (`1540..1870 ms`), `1800 Hz` (`1900..2230 ms`), `sine`, `peak 0.11`. |
| `windowSashRattle` | `180` | 4 damped wooden storm-sash shudder bursts (`bandpass` pink noise `820–1240 Hz`, `Q = 4.2`, `32 ms` each at `0, 42, 88, 136 ms`, `peak 0.13` + `lowpass` `180 Hz` frame thump `peak 0.07`). |
| `transformerArcChime` | `2600` | Distant utility pole arc (`sawtooth` `60 Hz` + `120 Hz` + `bandpass` `2400 Hz` crackle `0..580 ms`, `peak 0.12`) followed at `420 ms` by the 1920s Grandfather Clock tubular strike: `F2 = 87.31 Hz` (`sine`, `2100 ms` exponential decay, `peak 0.19`) + `C2 = 65.41 Hz` (`triangle`, `2150 ms`, `peak 0.14`) + `261.63 Hz` warm brass overtone (`peak 0.05`). |
| `yarnSnap` | `340` | Taut twine snap (`bandpass` noise `2100 Hz`, `Q = 2.8`, `26 ms`, `peak 0.18` + pitch-dropping `triangle` `420 → 155 Hz`, `95 ms`, `peak 0.12`) + cork pushpin rattle at `130 ms` (`bandpass` `1450 Hz`, `40 ms`, `peak 0.09`). |
| `tapeSeekSweep` | `1550` | Relay clack (`0..40 ms`) + dual detuned `sawtooth`/`triangle` capstan sweep (`220 → 1480 Hz` over `920 ms`, then `1480 → 410 Hz` over `560 ms`, `peak 0.065`) + `bandpass` magnetic-oxide hiss (`1300 → 3600 → 1500 Hz`, `Q = 1.5`, `peak 0.08`). |
| `dialToneRewind` | `1400` | North American `350 Hz + 440 Hz` `sine` dial-tone pair (`0..450 ms`, `peak 0.08`) pitch-warping downward (`350 → 195 Hz`, `440 → 245 Hz` across `450..1360 ms`) with `bandpass` `900 Hz` echo tail. |
| `popupSiren` | `960` | **Full (`reduceEffects: false`):** 2 alternating browser lockup pulses (`880 Hz` `0..210 ms`, `1320 Hz` `220..430 ms`, `880 Hz` `480..690 ms`, `1320 Hz` `700..910 ms`, `triangle`, `peak 0.095`). **Reduced (`reduceEffects: true`):** single gentle `440 Hz` `sine` notice chime (`0..320 ms`, `peak 0.038`, zero high-frequency alternation). |
| `fountainPenScratch` | `980` | 4 organic nib-on-cotton-paper strokes (`0..210 ms`, `250..430 ms`, `490..720 ms`, `760..960 ms`) using `bandpass` pink noise (`2400 → 3300 Hz`, `Q = 2.4`, `peak 0.065`) + subtle `lowpass` desk-blotter resonance (`320 Hz`, `peak 0.025`). |

---

### 6. `ACT4` *The Notebook* Debrief, 4-Pillar Review, Simulator, & Walnut-Brass PNG Card

#### 6.1 `Case02NotebookDebrief` Structure (`src/ui/case02/debrief/`)

Rendered in fixed vertical flow inside a `1280 × 720`-friendly scrolling archival container (`data-testid="case02-debrief"`):
1. **Header & Case Stamp:** `<h1 id="case02-debrief-heading" tabIndex={-1}>` (focused on mount per `R12.1`) + `"CASE #02 · ARCHIVAL NOTEBOOK RECORD"`.
2. **Spiral Planner & Fountain-Pen Inscription (`FountainPenInscription.tsx`):** Displays Margaret's handwritten `"Daniel — Westbridge Support"` entry and directly beneath it the investigator's dark-indigo fountain-pen annotation `debrief.notebookNoteKey` (*"Name given on the call. Identity unverified."* / *"Tên được cung cấp trong cuộc gọi. Danh tính chưa xác minh."*), animated via CSS `clip-path` ink reveal synced to `notebookEntry` (`0..1100 ms`, static `clip-path: none` when `reduceEffects === true`).
3. **Margaret & Emily Closing Dialogue:** `debrief.margaretLineKey` and `debrief.emilyLineKey` paired with `MargaretEmilyPortraitArt` (`C2A`).
4. **Three Structured Summary Cards:** *What happened* (`whatHappenedKey`), *Decisive evidence* (`decisiveEvidenceKey`), and *What remains unknown* (`whatRemainsUnknownKey`), followed by the recorded `19:14` `primaryChoice` card (`data-testid="case02-debrief-primary-choice"`).
5. **4-Pillar Epistemic Review (`Case02EpistemicReview.tsx`):** Renders `debrief.pillarReviews` (`originVerification`, `sequenceReconstruction`, `sourceIndependence`, `epistemicRestraint`) with qualitative tier badges (`EXEMPLARY`, `VERIFIED`, `NEEDS_ATTENTION`) and run-specific explanations—zero numeric score and zero Case #01 imports (`R13`).
6. **Archival vs. Hypothetical Divider & Inline `19:14` Simulator (`Case02Inline1914Simulator.tsx`):** Prominent double-brass divider displaying `debrief.historicalDisclaimerKey` (`$48,500 USD` dossier unchanged), toggle buttons for the two `alternativeChoices` + `Clear preview`, and the `"HYPOTHETICAL PREVIEW — DOSSIER UNCHANGED"` card when `previewView !== null` (`R14`).
7. **Verification Rule Card & PNG Export (`Case02RuleCardSection.tsx`):** Displays `ruleCardTakeawayKey`, the 3 numbered rules (`ruleCardKeys`), `[Download Verification Rule Card]`, and accessible `role="alert"` error banner on failure (`R15`).
8. **Verified Official FTC Source & Fiction Note:** `<a href="https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams" target="_blank" rel="noopener noreferrer">` + `debrief.fictionNoteKey` (`R16`).
9. **Footer Controls:** Live `VI` / `EN` toggle (`setCase02Language`), `Play Case #02 Again` (`restartCase02PlayAgain`), and `Back to Case Board` (`exitCase02ToBoard`) (`R17`, `R20`).

#### 6.2 `1080 × 1920` Dark-Archival Walnut-and-Brass PNG Rule Card (`src/ui/case02/ruleCard/`)

`exportCase02RuleCard` reuses the pure word-wrap engine (`layoutCard`, `MIN_RULE_FONT_SIZE = 40`) and the bundled SIL OFL `ruleCardFont` (`PlusJakartaSans-Variable.ttf`) from `src/ui/debrief/ruleCard/{layout,font,contrast}.ts` (valid `src/ui → src/ui` import under `eslint.config.js`), paired with Case #02's bespoke **Walnut-and-Brass Palette** (`CASE02_RULE_CARD_PALETTE`):

| Token | Hex | Paired Against | Verified WCAG 2.1 Contrast Ratio | Requirement |
|---|---|---|---|---|
| `background` (outer dark walnut) | `#120d0a` | — | — | Frame margin |
| `cardBackground` (parchment-ebony) | `#1b1410` | `titleText` (`#f7efe0`) | **`15.92 : 1`** | `>= 4.5 : 1` (AAA) |
| `ruleBackground` (warm espresso) | `#241b15` | `ruleText` (`#f5ecdc`) | **`14.42 : 1`** | `>= 4.5 : 1` (AAA) |
| `badgeBackground` (burnished brass) | `#d9b574` | `badgeText` (`#120d0a`) | **`9.94 : 1`** | `>= 4.5 : 1` (AAA) |
| `accent` (burnished brass header/stripe) | `#d9b574` | `cardBackground` (`#1b1410`) | **`9.37 : 1`** | `>= 3.0 : 1` |
| `footerText` (warm archival cream) | `#e6d7be` | `cardBackground` (`#1b1410`) | **`12.85 : 1`** | `>= 4.5 : 1` (AAA) |
| `border` (antique brass hairline) | `#b08a52` | `cardBackground` (`#1b1410`) | **`5.84 : 1`** | `>= 3.0 : 1` |

Download filenames: `case-02-rule-card-en.png` (`language === 'EN'`) and `case-02-rule-card-vi.png` (`language === 'VI'`). Both pre-draw and post-`toBlob` steps verify `getCase02RunId(store.getState()) === capturedRunId`, returning `{ status: 'discarded' }` with zero download if a restart intervened.

```ts
export type Case02RuleCardPalette = RuleCardPalette & {
  readonly stampText: string;
  readonly footerText: string;
};

export type ExportCase02RuleCardDeps = {
  readonly font: RuleCardFontLoader;
  readonly getRunId: () => number;
  readonly getLanguage: () => Case02Language;
  readonly getContent: (language: Case02Language) => {
    readonly stamp: string;
    readonly title: string;
    readonly takeaway: string;
    readonly rules: readonly string[];
  };
  readonly createCanvas?: () => RuleCardCanvas;
  readonly download?: RuleCardDownload;
  readonly palette?: Case02RuleCardPalette;
};

export function case02RuleCardFileName(language: Case02Language): string;
export function exportCase02RuleCard(
  deps: ExportCase02RuleCardDeps,
): Promise<ExportRuleCardResult>;
```

#### 6.3 Canonical `ACT3` & `ACT4` DOM Observation Markers (`data-testid` Contract)

| `data-testid` | Phase / Screen | `data-*` Attributes & Meaning (Observation-Only) |
|---|---|---|
| `case02-rewind-screen` | `ACT3` (`rewind` running/held) | `data-step-id="cut\|power_hum\|dial_rewind\|receipt_vanish\|flashback_seat"`, `data-status="running\|held"` |
| `case02-spin-clock` | `ACT3` HUD | Displays rewinding `HH:MM` (`20:45 → 19:12`) or `t(language, clockKey)` |
| `case02-act3` | `ACT3` (`BEAT_1`..`OUTCOME`) | `data-step="BEAT_1\|BEAT_2\|DECISION\|OUTCOME"`, `data-attention="active\|eased"`, `data-reduce-effects="true\|false"` |
| `case02-act3-disclaimer` | `ACT3` all steps | Persistent `role="note"` `$48,500 USD` historical dossier disclaimer |
| `case02-act3-continue` | `ACT3` `BEAT_1`, `BEAT_2` | Enabled once `ready` step reached (`1200 ms` / `1250 ms`); dispatches `advanceCase02Act3()` |
| `case02-pov-<CHOICE>` | `ACT3` `DECISION` | `CHOICE ∈ {CALL_POPUP, BOOKMARKED_SUPPORT, CALL_EMILY}`; `disabled` until `choices_ready` (`450 ms`) or while `inFlight` |
| `case02-outcome-enactment` | `ACT3` `OUTCOME` | `data-choice="CALL_POPUP\|BOOKMARKED_SUPPORT\|CALL_EMILY"` |
| `case02-act3-proceed` | `ACT3` `OUTCOME` | Enabled at `ready` (`1500 ms`); dispatches `proceedToCase02Debrief()` |
| `case02-debrief` | `ACT4` *The Notebook* | `data-reduce-effects="true\|false"`; focuses `#case02-debrief-heading` on mount |
| `case02-debrief-notebook-note` | `ACT4` *The Notebook* | Fountain-pen inscription (`"Name given on the call. Identity unverified."`) |
| `case02-epistemic-review` | `ACT4` *The Notebook* | Contains `case02-pillar-originVerification`, `-sequenceReconstruction`, `-sourceIndependence`, `-epistemicRestraint` (`data-tier`) |
| `case02-debrief-alternatives` | `ACT4` *The Notebook* | Inline `19:14` simulator behind archival divider; `case02-debrief-alt-<CHOICE>`, `case02-debrief-preview` (`data-choice`) |
| `case02-download-rule-card` | `ACT4` *The Notebook* | Triggers `exportCase02RuleCard`; error alert at `case02-rule-card-error` |
| `case02-ftc-link` | `ACT4` *The Notebook* | Verified `https://consumer.ftc.gov/...` (`target="_blank"`, `rel="noopener noreferrer"`) |
| `case02-play-again` / `case02-back-to-board` | `ACT4` *The Notebook* | Dispatches `restartCase02PlayAgain()` / `exitCase02ToBoard()` |

---

### 7. Dual-Case Composition Seam (`src/app/case02Presentation.ts`, `compose.ts`, `App.tsx`)

- `src/app/case02Presentation.ts` constructs the call-time browser `Clock` (`globalThis.performance.now`, `globalThis.setTimeout`, `globalThis.clearTimeout` evaluated at invocation so Playwright `page.clock` intercepts every timer), creates `case02Sound = createCase02SoundPort({ gate, clock })` and `worldSound = createCase02WorldSound(case02Sound)`, creates `case02ContractBundle = createCase02PresentationContract({ contract: case02Channel.presentationContract, pause: case02Channel.pause, pressure: case02PressureWriter })`, subscribes `case02Channel.onRunReset` to `case02ContractBundle.reset.resetCase02ForNewRun` and `case02Sound.stopAll()`, and returns `createCase02PresentationController(...)`.
- `result.case02` exposes `{ store, bridgeStore, channel, pressureWriter, contract, presentation, sound, worldSound }`, while `App.tsx` keeps `<EffectLayer store={bridgeStore} channel={channel} audio={result.audio.heartbeat} />` and mounts `<Case02FlashbackScene ... />` in `ACT3`/`ACT4`, leaving `result.store`, `result.channel`, and `result.presentation` (Case #01) 100% untouched.

---

## Data Models

### Presentation State Summary (Display-Only, Zero Gameplay Duplication)

| State Slice | Type | Owner / Writer | Reset Behavior on `getCase02RunId` Change |
|---|---|---|---|
| `pauseOpen` | `boolean` | `case02.channel.pause` (`PauseMenu` + `Case02Act3Hud` / `Escape`) | Reset to `false` by `case02Channel` |
| `pressure` | `Tagged<PressureState>` | `Case02PresentationController` (`ACT3`, forwarded via `case02.pressureWriter`) | Tag mismatch reads `PRESSURE_OFF` immediately; reset on new `runId` |
| `presentationStep` | `Tagged<Case02StepRef \| null>` | `Case02PresentationController` (`ACT3` / `ACT4` entry) | Tag mismatch reads `null` immediately; reset on new `runId` |
| `presentationClock` | `elapsedMs(): number` | `Case02PresentationController` | Synchronous reset to `0` (`current() === null`) |
| `choiceGate` | `{ runId, inFlight, choicesReady }` | `Case02ChoiceGate` | `inFlight = false`, `choicesReady = false` synchronously |
| `playedScareSeqs` | `Set<number>` | `Case02PresentationController` | Cleared synchronously |
| `alertMix` | `number` in `[0, 1]` | `Case02FlashbackScene` (`useFrame` ref) | Re-initialized from `isCase02AttentionAlertActive` |

---

## Correctness Properties

*Each property is tested via `@fast-check/vitest` (`numRuns >= 100`) alongside deterministic `FakeClock`, `FakeCase02Audio`, and real `Case02Store` instances.*

### Property 1: `Case02Sequencer` monotonic step ordering and zero step replay
For any `Case02SequenceKind` definition, any `runId`, and any arbitrary interleaving of `clock.advance(ms)`, `pause()`, `resume()`, duplicate `start()` calls, and duplicate `C2_SCARE_06` event deliveries with the same `EventId`, every step is reached at most once, in strictly increasing `0 .. steps.length - 1` order, and `reached` never decreases.
**Validates: Requirements R3.1, R3.8, R5.3, R6.3**

### Property 2: Pause-freeze timing equivalence (`0 ms` drift)
For any `Case02SequenceKind` definition and any total unpaused running duration `T >= 0`, the set of reached steps and `presentationClock.elapsedMs()` after `T ms` of unpaused time are identical regardless of how many `pauseOpen = true / false` intervals of arbitrary duration are inserted, and zero steps or clock milliseconds advance while `status === 'held'`.
**Validates: Requirements R5.3**

### Property 3: Synchronous stale-run cancellation across `ACT3`, `ACT4`, and held pauses
For any interleaving of `ACT3` sequences, `SoundHandle`s, `pauseOpen` states, and a run-changing action (`CONFIRM_CASE02_RESTART`, `RESTART_CASE02_PLAY_AGAIN`, or `EXIT_CASE_02_TO_BOARD`), regardless of store-listener registration order, once `getCase02RunId` increments: zero callbacks, contract writes, or audio `play`/`resume` calls from the prior `runId` ever fire no matter how far `Clock` advances, and every prior `SoundHandle` is stopped synchronously.
**Validates: Requirements R17.1, R17.2, R17.3, R17.4**

### Property 4: `Case02SoundPort` first-gesture gate and `positionMs` pause/resume fidelity
For every `Case02CueId` in `CASE02_CUE_IDS` and any sequence of `advance(ms)`, `pause()`, `resume()`, and `stop()`: before `AudioGate.unlock()` zero `AudioContext` instances are constructed while `positionMs` still tracks unpaused running time; after `unlock()`, `positionMs` advances strictly while playing, freezes on `pause()`, resumes remaining synthesis segments from `positionMs` without replaying elapsed segments on `resume()`, and never throws even if WebAudio nodes throw.
**Validates: Requirements R5.3, R11.1, R11.2, R11.3, R11.4**

### Property 5: Staged `Case02ChoiceGate` readiness, refusal completeness, and single recorded choice
For any sequence of `activate(choice, input)` attempts across all `Case02PovChoice` values, `detail` counts (`1, 2, 3`), `repeat` flags (`true, false`), pre/post-`choices_ready` clock times (`< 450 ms` vs `>= 450 ms`), `pauseOpen` toggles, `restartConfirmationVisible` states, language switches, and `DroppingCase02Store` vs real `Case02Store`: `chooseCase02Pov` is dispatched iff all nine `R9.3` preconditions hold; at most one `chooseCase02Pov` is dispatched per run on the real store; `inFlight` remains `true` iff `chosenPov !== null` in the current run; and if a mock store drops the action (`chosenPov === null`), `inFlight` resets to `false` so buttons recover cleanly.
**Validates: Requirements R6.2, R9.1, R9.2, R9.3, R9.4**

### Property 6: History-independent `Case02ScreenRouter` and remount/adoption idempotency
For any reachable `Case02State` in `'ACT3'` and any `Case02StepRef | null`: `case02ScreenFor(state, ref)` returns `'rewind'` iff `ref` is a `'running'` or `'held'` `'rewind'` step of the current `runId`; `case02ScreenFor(state, null)` equals `case02ScreenFor(state, adoptedCase02StepFor(state))` and is never `'rewind'`; and remounting React or adopting a late controller in `'ACT3'` shows the exact current beat/outcome without replaying `C2_SCARE_06` or blocking `DECISION` behind a second delay.
**Validates: Requirements R1.5, R3.6, R3.7, R9.2**

### Property 7: `SpinClock` (`20:45 → 19:12`) monotonicity and `<= 3 Hz` `reduceEffects` rate bound
For any `0 <= e1 <= e2 < 3600` and either `reduceEffects` boolean, `case02SpinClockLabel` returns valid `HH:MM` strings starting at `'20:45'` (`e = 0`), parsed minutes at `e2` never exceed parsed minutes at `e1`, parsed minutes stay in `[1152, 1245]`, at `e >= 3600` it returns `null`, and when `reduceEffects === true` the label changes at most `3` times within any `1000 ms` sliding window while `pendulumRad === 0`.
**Validates: Requirements R3.2, R3.3, R3.6, R18.2**

### Property 8: Live `Language` and `reduceEffects` invariance over sequence progress and choice locks
For any `ACT3` or `ACT4` state and any sequence of `setCase02Language` and `setCase02ReduceEffects` dispatches, `Case02PresentationController` step index, status, `presentationClock.elapsedMs()`, `Case02ChoiceGateSnapshot`, `primaryPovChoice`, and `debriefPreviewChoice` remain identical before and after, and every `CASE02_EFFECT_CATALOG` entry yields `0` flashes under `reduceEffects === true` and `<= 3` flashes in any `1000 ms` window under `reduceEffects === false`.
**Validates: Requirements R7.3, R18.1, R18.2, R18.3, R20.2**

### Property 9: Tagged `Case02PresentationContract` isolation and `ACT3`-scoped `pressure`
Across any legal play sequence with arbitrary restarts/exits and either store-listener order, every `step` and `pressure` write carries the active `getCase02RunId`, `pressure.on` is `true` only in `'ACT3'` while `attentionActive` is `true` (turning `false` synchronously upon choosing `'BOOKMARKED_SUPPORT'` or `'CALL_EMILY'`), and `getPressure(getCase02RunId())` / `getStep(getCase02RunId())` always read `PRESSURE_OFF` / `null` outside `'ACT3'` or after a `runId` increment.
**Validates: Requirements R2.3, R10.2, R10.3, R10.4, R17.3**

### Property 10: `CASE02_SEAT_FRAMINGS` room-bounds, seated eye-height, and `16:9` frustum visibility
For every framing in `CASE02_SEAT_FRAMINGS`, `eye` lies strictly inside Margaret's walkable study bounds (`x ∈ [-3.50, 3.50]`, `z ∈ [-3.90, 3.90]`, `y === 1.18`), clear of every `CASE02_COLLISION_SET` desk/credenza AABB, and in `beat1`, `beat2`, and `decision` both `OBJ_04` `(-0.15, 1.05, -2.10)` and `OBJ_01` `(-1.10, 0.80, -2.05)` plus `PHONE` `(0.26, 0.79, -1.90)` and `CLOCK` `(-0.64, 0.82, -2.12)` project inside normalized device coordinates `ndcX ∈ [-0.85, 0.85]`, `ndcY ∈ [-0.85, 0.85]` with positive depth `cz > 0.7 m`.
**Validates: Requirements R4.2, R4.3, R4.5**

### Property 11: Pre-call study look consistency, `$48,500` receipt disappearance, and monotonic `alertMix` ease-down
For any `ACT3`/`ACT4` state from `cut` onward, `receiptsVisible` is `false`; WebGL light count never exceeds `4` `PointLight`s + `1` `AmbientLight` (`0` `SpotLight`s); and once `chosenPov` is `'BOOKMARKED_SUPPORT'` or `'CALL_EMILY'` (or in `'ACT4'`), `stepCase02AlertMix` is monotonically non-increasing (`next <= prev`), frozen (`next === prev`) while `pauseOpen === true`, and reaches `0` within `1000 ms` with `monitorTexture === 'calmGuide1914'`.
**Validates: Requirements R3.2, R3.4, R4.2, R4.4, R10.2, R10.3, R10.4**

### Property 12: Static AST & module-boundary enforcement (`eslint`, `boundary.test.ts`, `selectors-only`, `pointerLock.clickSites`)
Every production file added or updated in `src/presentation/case02/`, `src/world/case02/`, `src/ui/case02/`, `src/interaction/`, and `src/app/` passes `eslint.config.js`, `src/presentation/boundary.test.ts`, `src/ui/selectors-only.test.ts` (zero `.run` property accesses), and `src/interaction/pointerLock.clickSites.test.ts`, while zero Case #01 source/spec files are modified.
**Validates: Requirements R1.3, R2.1, R2.2, R2.4, R2.5**

### Property 13: 4-Pillar Epistemic Review determinism and Case #01 scoring isolation
For any completed Case #02 run reaching `'ACT4'`, `getCase02DebriefView(state).pillarReviews` contains exactly the four canonical pillars (`originVerification`, `sequenceReconstruction`, `sourceIndependence`, `epistemicRestraint`) with valid `'EXEMPLARY' | 'VERIFIED' | 'NEEDS_ATTENTION'` tiers and resolved `EN`/`VI` keys, renders zero numeric total score, and never imports or invokes Case #01 scoring modules.
**Validates: Requirements R13.1, R13.2, R17.5**

### Property 14: Inline `19:14` simulator immutability over `primaryPovChoice` and `$48,500` dossier
For any `'ACT4'` state and any sequence of `previewCase02DebriefChoice` toggles (`'CALL_POPUP'`, `'BOOKMARKED_SUPPORT'`, `'CALL_EMILY'`, `null`), `debrief.primaryChoice`, `debrief.summaryKeys`, `debrief.pillarReviews`, `debrief.historicalDisclaimerKey`, and `getCase02RunId(state)` remain bit-for-bit identical while `debrief.previewView` reflects only the active preview choice (and never lists `primaryChoice` among `alternativeChoices`).
**Validates: Requirements R14.1, R14.2, R14.3**

### Property 15: `1080 × 1920` Dark-Archival Walnut-and-Brass PNG Rule Card WCAG contrast, word integrity, and stale-run discard
Every text/surface pair in `CASE02_RULE_CARD_PALETTE` has WCAG 2.1 contrast ratio `>= 4.5:1`; for arbitrary `EN` and `VI` strings with Vietnamese diacritics and any positive `TextMeasure`, `layoutCard` produces `1080 × 1920` geometry with `rule.fontSize >= 40 px`, every line width `<= maxWidth`, and lossless grapheme-safe word reconstruction; and `exportCase02RuleCard` downloads `case-02-rule-card-{en,vi}.png` iff `getCase02RunId()` still matches the click-time `runId`, returning `{ status: 'discarded' }` with zero download otherwise.
**Validates: Requirements R15.1, R15.2, R15.3, R15.4, R15.5**

---

## Error Handling

| Condition | Deterministic Recovery Behavior |
|---|---|
| Browser blocks `AudioContext` or a WebAudio node throws during `play`/`pause`/`resume`/`stop` | Caught inside `Case02SoundPort` and `Case02Sequencer`; cue degrades silently while `positionMs` and `atMs` step progression continue uninterrupted (`R11.2`, `R11.4`). |
| Background tab throttles `setTimeout` (late timer) or clock skews early | `reachDue()` advances all steps with `atMs <= elapsedMs()` in index order once each; early fire reschedules `Math.max(0, next.atMs - elapsedMs())`. |
| Duplicate or stale-`runId` `C2_SCARE_06` event delivered | Ignored via `event.id.runId === getCase02RunId` and `playedScareSeqs.has(event.id.seq)` (`R3.8`). |
| React subtree remounts in `ACT3` or controller is created over an existing `ACT3` state | `Case02PresentationController` and `Case02PresentationContract` outlive React; late creation adopts `adoptedCase02StepFor(state)` (`status: 'done'`) with zero `rewind` replay (`R1.5`). |
| Player clicks a `19:14` choice before `choices_ready` (`450 ms`), double-clicks (`detail > 1`), holds `Enter` (`repeat`), or clicks while `pauseOpen` / `restartConfirmationVisible` | `Case02ChoiceGate.activate` synchronously returns `{ kind: 'refused', reason }` and dispatches zero actions (`R9.3`). |
| Dispatched `chooseCase02Pov` leaves `chosenPov === null` (defensive store mismatch) | `Case02ChoiceGate` releases `inFlight` and notifies subscribers so buttons re-enable instead of stranding the player (`R9.4`). |
| Restart confirmed while `pauseOpen` is `true` holding a paused `rewind` or beat sequence | `syncRun()` cancels the held sequencer and stops held audio handles before `onContract` sees `pauseOpen = false`, preventing stale resume (`R17.4`). |
| `getCase02DebriefView(state)` returns `null` in `'ACT4'` | `Case02NotebookDebrief` renders a localized fallback notice plus `Play Case #02 Again` and `Back to Case Board` (`R12.5`). |
| `PlusJakartaSans` font load fails, `getContext('2d')` returns `null`, or `canvas.toBlob` yields `null` | `exportCase02RuleCard` resolves `{ status: 'error', reason }`; UI renders `role="alert"` (`data-testid="case02-rule-card-error"`) while keeping all `ACT4` controls usable (`R15.5`). |
| `getCase02RunId` changes while `exportCase02RuleCard` awaits font load or `toBlob` | Pre-draw and post-encode `runId` checks return `{ status: 'discarded' }` and invoke zero `downloadBlob` calls (`R15.4`, `R17.3`). |

---

## Testing Strategy

### 1. Node Pure Unit & Property Suite (`Vitest` + `@fast-check/vitest`, `numRuns >= 100`)
- `src/presentation/case02/*.test.ts` & `src/presentation/case02/props/p01..p09.test.ts`: Exercises `Case02Sequencer`, `Case02PresentationController`, `Case02ChoiceGate`, `Case02ScreenRouter`, `rewindClock`, and `effects` in `node` using `FakeClock`, `FakeCase02Audio`, `DroppingCase02Store`, and real `Case02Store` instances (**Properties 1–3, 5–9**).
- `src/app/case02Sound.test.ts` & `p04-case02-sound.test.ts`: Tests all 11 `Case02CueId` synthesis recipes and `createCase02WorldSound` against a deterministic stub `AudioContext`, verifying node creation, frequency/filter sweeps, `reduceEffects` `popupSiren` softening, `AudioGate` pre-gesture silence, and `positionMs` pause/resume (**Property 4**).
- `src/world/case02/case02SeatFraming.test.ts` & `case02FlashbackLook.test.ts`: Verifies room bounds, `SEATED_EYE_HEIGHT = 1.18`, `16:9` frustum NDC visibility of `OBJ_04`/`OBJ_01`/`PHONE`/`CLOCK`, `$48,500` receipt hiding, `<= 4` `PointLight`s budget, and monotonic `stepCase02AlertMix` (**Properties 10–11**).
- `src/ui/case02/ruleCard/case02RuleCard.test.ts`: Verifies `CASE02_RULE_CARD_PALETTE` WCAG contrast ratios (`>= 4.5:1`, actual `9.37:1–15.92:1`), `>= 40 px` `Plus Jakarta Sans` wrapping across Vietnamese diacritics, `case-02-rule-card-{en,vi}.png` naming, and mid-flight `runId` discard (**Property 15**).

### 2. Static AST & Boundary Suite
- Runs existing `src/presentation/boundary.test.ts`, `src/ui/selectors-only.test.ts`, `src/interaction/pointerLock.clickSites.test.ts`, `src/app/boundaries.test.ts`, plus `src/presentation/case02/case02Boundary.test.ts` (**Property 12**).

### 3. Component Suite (`jsdom` + Testing Library)
- `src/ui/case02/act3/Case02Act3Screens.test.tsx`: Verifies first-frame `Case02RewindScreen` on `PRESS_CASE02_RECONSTRUCT`, `SpinClock`, `Historical_Record_Disclaimer`, `BEAT_1` → `BEAT_2` → `DECISION` (`450 ms` `choices_ready` guard + neutral heading focus) → all 3 `OUTCOME` enactments, `Escape` pause/resume focus restoration, and live `VI`/`EN` + `reduceEffects` switching.
- `src/ui/case02/debrief/Case02NotebookDebrief.test.tsx`: Verifies fountain-pen inscription under `"Daniel — Westbridge Support"`, Margaret & Emily lines, 3 summary rows, 4-Pillar Epistemic Review (**Property 13**), inline `19:14` simulator immutability (**Property 14**), FTC `noopener noreferrer` link, and Rule Card export/error states.

### 4. Strictly Headless Playwright E2E Suite (`tests/e2e/case-02-rewind-notebook.spec.ts`)
- **Mandatory Zero-OS-Mouse-Lock Rule (`R22.1`):** Runs exclusively in Playwright's `chromium-headless` project (`headless: true`). Room traversal in `ACT1`/`ACT2` uses `installVirtualPointerLock(page)` from `tests/e2e/helpers/virtualPointerLock.ts` (`page.addInitScript` shimming `Element.prototype.requestPointerLock` and `Document.prototype.exitPointerLock` to dispatch genuine `pointerlockchange` events without touching Win32 OS cursor state). `--headed`, `headless: false`, and `*.headed.spec.ts` are strictly banned.
- Uses `page.clock` (`install` + `fastForward` / `runFor`) for deterministic `4200 ms` `C2_SCARE_06` rewind and beat transitions—zero `waitForTimeout` calls—and inspects downloaded `case-02-rule-card-en.png` and `case-02-rule-card-vi.png` IHDR headers for exact `1080 × 1920` dimensions while recording network traffic via `recordNetwork(page)` (`expectSameOrigin`).
