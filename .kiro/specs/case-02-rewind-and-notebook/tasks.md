# Implementation Plan: Case #02 Rewind, Margaret POV & The Notebook (`case-02-rewind-and-notebook`)

## Overview

This plan implements `src/interaction/case02PresentationContract.ts`, `src/presentation/case02/**`, `src/app/case02Sound.ts`, `src/world/case02/{case02SeatFraming,case02FlashbackLook,Case02FlashbackScene,index}.ts(x)`, `src/ui/case02/{act3,debrief,ruleCard}/**`, their composition wiring in `src/app/{case02Presentation,compose,App}.ts(x)`, and the strictly headless Playwright acceptance suite in `tests/e2e/case-02-rewind-notebook.spec.ts`, following the approved `requirements.md` and `design.md`.

Work is organized into four incremental milestones (`C2N-M1` through `C2N-M4`), each ending playable and 100% green across `typecheck`, `test`, `lint`, and `build`:

- **`C2N-M1` — Plain-TS Presentation Core & Procedural WebAudio Synth** (Tasks `1`–`3`, Checkpoint `4`): Pure TypeScript `Case02Sequencer`, `Case02PresentationClock`, `Case02ChoiceGate`, `Case02ScreenRouter`, `Case02PresentationController`, `createCase02PresentationContract(backing?)`, procedural WebAudio synthesizer (`src/app/case02Sound.ts` — 11 cues + `createCase02WorldSound`), static boundary gate (`Property 12`), and `@fast-check/vitest` Properties `1`–`9`.
- **`C2N-M2` — `C2_SCARE_06` 3D Rewind, Seat Rig, & 4-Beat `ACT3` Margaret POV UI** (Tasks `5`–`6`, Checkpoint `7`): Frustum-verified `CASE02_SEAT_FRAMINGS` (`SEATED_EYE_HEIGHT = 1.18 m`), pre-call study look & monotonic `alertMix` ease-down, `Case02FlashbackScene` (with `Case02FlashbackDirector` alias) inside `<MargaretStudyRoom />` (zero `<Canvas>` remount), `Case02RewindScreen` (`20:45 → 19:12`), 4-beat zero-countdown Margaret POV screens, staged `Case02ChoiceGate` UI wiring, and Properties `10`–`11`.
- **`C2N-M3` — `ACT4` *The Notebook*, 4-Pillar Review, Inline `19:14` Simulator, Walnut-Brass PNG Card, & App Wiring** (Tasks `8`–`9`, Checkpoint `10`): Fountain-pen inscription under `"Daniel — Westbridge Support"`, 4-Pillar Epistemic Review (`Property 13`), inline `19:14` simulator (`Property 14`), WCAG-verified `1080 × 1920` Dark-Archival Walnut-and-Brass PNG Rule Card (`Property 15`), and `src/app/{case02Presentation,compose,App}.ts(x)` integration.
- **`C2N-M4` — Strictly Headless Playwright Acceptance Journeys & Full Sign-Off** (Task `11`, Checkpoint `12`): Complete E2E verification in `tests/e2e/case-02-rewind-notebook.spec.ts` using `tests/e2e/helpers/virtualPointerLock.ts` and `page.clock` with zero OS cursor capture and zero Case #01 regressions.

---

### Conventions for Every Task

- **Base:** `701ab88` plus merged prerequisites from companion Case #02 specs (`case-02-the-other-end`, `case-02-investigation-study`, `case-02-environment-art`) named in **Depends on**.
- **Branch and worktree (`AGENTS.md`):**
  ```sh
  git worktree add -b task/case-02-rewind-and-notebook-<id> ../kiroween-case-02-rewind-and-notebook-<id> <BASE>
  ```
  (Or executed sequentially on `task/case-02-the-other-end` in `D:/ntancode/Code/kiroween-case-02` under single-writer branch lock.) Edit **only** the paths listed in **Owns**; if another file must change, stop and report a blocking example to the spec owner.
- **PowerShell Command Note:** On Windows PowerShell where `.ps1` wrappers are blocked by execution policy, invoke `npm.cmd` and `npx.cmd` (e.g., `npm.cmd run typecheck`, `npm.cmd run test`, `npm.cmd run lint`, `npm.cmd run build`, `npx.cmd vitest --run <file>`).
- **Non-Negotiable Case #01 & Static Boundary Guards:**
  1. **Zero Case #01 edits:** Never touch `src/engine/*.ts`, `src/engine/handlers/**`, `src/presentation/*.ts`, `src/interaction/{channel,pointerLock,presentationContract,targetGeometry}.ts`, `src/world/room/**`, `src/world/flashback/**`, `src/ui/flashback/**`, `src/ui/debrief/**`, `src/app/{sound,cues,webAudioPort,presentation}.ts`, `docs/story/CASE_02_THE_OTHER_END.md`, or `.kiro/specs/{case-engine,investigation-room,rewind-and-debrief,case-01-environment-art}/**`.
  2. **`src/presentation/case02/` purity (`eslint.config.js` + `src/presentation/boundary.test.ts`):** Production files in `src/presentation/case02/` import **only** `./*` sibling files inside `src/presentation/case02/`, `../../engine/case02`, and `../../interaction/presentationContract`. Zero React, Three, DOM, timer, `Date`, `Math.random`, `globalThis`, `createPresentationContract`, or `resetForNewRun` references.
  3. **Selector-only & zero-`.run` rule (`src/ui/selectors-only.test.ts`):** Production files in `src/world/case02/` and `src/ui/case02/` read state strictly through `src/engine/case02` Selectors and never access `.run` or `['run']`.
  4. **Pointer Lock allowlist (`src/interaction/pointerLock.clickSites.test.ts`):** `ACT3` and `ACT4` never call `pointerLock.request(`.
  5. **Zero-OS-Mouse-Lock Playwright Rule (`R22.1`):** All E2E specs run strictly in headless Chromium (`chromium-headless`, `headless: true`) using `tests/e2e/helpers/virtualPointerLock.ts` (`page.addInitScript`) and `page.clock`. Passing `--headed`, setting `headless: false`, or naming a file `*.headed.spec.ts` is **strictly forbidden**. Zero `waitForTimeout` calls (`R22.3`).
- **Property tests:** Implemented with `test.prop` (`@fast-check/vitest`), `numRuns >= 100`, tagged `// Feature: case-02-rewind-and-notebook, Property N: <title>`.
- **Handoff note (`AGENTS.md`):** Carried on the task's final commit (`case-02-rewind-and-notebook/<id>: <behavior>`):
  ```text
  Task: case-02-rewind-and-notebook/<id>   Base: <sha>   Head: <sha>
  Files: <changed files, all inside Owns>
  Commands: <command> → <actual result>
  Try it: <steps to verify>
  Open: <one remaining risk or question>
  ```

---

## Tasks

### `C2N-M1` — Plain-TS Presentation Core & Procedural WebAudio Synth

- [x] 1. Build the plain-TypeScript presentation core in `src/presentation/case02/` and `src/interaction/`
  - Parallel: `1.1` and `1.2` run first (`1.2` depends on `1.1` types or runs right after `1.1`). Then `1.3`, `1.4`, `1.5`, and `1.6` own disjoint files and run in parallel. `1.7` integrates them into `Case02PresentationController`, followed by `1.8` (`case02Boundary.test.ts`).

  - [x] 1.1 Define ports, structural contract types, `CASE02_SEQUENCES` (`atMs` schedule), and test fakes
    - ID: case-02-rewind-and-notebook/1.1
    - Covers: R2.1, R3.1, R6.3, R7.2, R8.1, R9.1, R10.1, R12.2; design §2.1–§2.3, DD-1, DD-2
    - Depends on: case-02-the-other-end/1.7 (`src/engine/case02` types, actions, and selectors)
    - Owns: `src/presentation/case02/ports.ts`, `src/presentation/case02/contract.ts`, `src/presentation/case02/sequences.ts`, `src/presentation/case02/sequences.test.ts`, `src/presentation/case02/__fixtures__/FakeClock.ts`, `src/presentation/case02/__fixtures__/FakeCase02Audio.ts`, `src/presentation/case02/__fixtures__/DroppingCase02Store.ts`, `src/presentation/case02/__fixtures__/fakes.test.ts`
    - Work:
      - Implement `ports.ts`: `TimerHandle`, `Clock`, `Case02WorldSoundCue` (`'penlightClick' | 'webcamRelayClick' | 'privacyCurtainSeek' | 'deadAirDisconnect' | 'windowSashRattle' | 'transformerArcChime' | 'yarnSnap'`), `Case02CueId` (all 11 cues: `Case02WorldSoundCue` + `'tapeSeekSweep' | 'dialToneRewind' | 'popupSiren' | 'fountainPenScratch'`), `SoundHandle`, `Case02PlayOptions`, `Case02AudioPort`, and `createSilentCase02AudioPort()`.
      - Implement `contract.ts` importing **only** `PauseHandle`, `PressureState`, `PressureWriter`, and `Tagged` from `../../interaction/presentationContract`, defining `Case02SequenceKind` (`'rewind' | 'beat1' | 'beat2' | 'decision' | 'outcome' | 'notebookEntry'`), `Case02StepRef`, `Case02ContractSnapshot`, `Case02PresentationContract`, and `Case02StepWriter`.
      - Implement `sequences.ts` exporting `CASE02_SEQUENCES`, `CASE02_REWIND_MS = 4200`, `CASE02_CHOICES_READY_MS = 450`, and `CASE02_SEQUENCE_ORDER` with exact `atMs` steps:
        - `rewind` (`4200 ms`): `cut @ 0`, `power_hum @ 350` (`tapeSeekSweep`), `dial_rewind @ 1050` (`dialToneRewind`), `receipt_vanish @ 1800`, `flashback_seat @ 2900`, `done @ 4200`;
        - `beat1` (`1200 ms`): `article @ 0`, `hijack_lockup @ 550` (`popupSiren`), `ready @ 1200`;
        - `beat2` (`1250 ms`): `anchor_bookmark @ 0`, `anchor_emily @ 650`, `ready @ 1250`;
        - `decision` (`450 ms`): `prompt @ 0`, `choices_ready @ 450`;
        - `outcome` (`1500 ms`): `enactment @ 0`, `summary @ 900`, `ready @ 1500`;
        - `notebookEntry` (`1100 ms`): `ink_stroke @ 0` (`fountainPenScratch`), `settled @ 1100`.
      - Build deterministic test fakes: `FakeClock` (due-time + FIFO tie ordering), `FakeCase02Audio` (call log + `positionMs` advancing strictly while resumed), and `DroppingCase02Store` (wraps `Case02Store` and drops `CHOOSE_CASE02_POV`).
    - Exit check: `npx vitest --run src/presentation/case02/sequences.test.ts src/presentation/case02/__fixtures__/fakes.test.ts src/presentation/boundary.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/1.1: add case02 presentation ports, contract types, sequences and fakes`.
    - _Requirements: R2.1, R3.1, R6.3, R7.2, R8.1, R9.1, R10.1, R12.2_

  - [x] 1.2 Implement `createCase02PresentationContract(backing?)` in `src/interaction/case02PresentationContract.ts`
    - ID: case-02-rewind-and-notebook/1.2
    - Covers: R2.3, R17.3; design §2.2, DD-2
    - Depends on: 1.1
    - Owns: `src/interaction/case02PresentationContract.ts`, `src/interaction/case02PresentationContract.test.ts`
    - Work:
      - Implement `createCase02PresentationContract(backing?: { contract: PresentationContract; pause: PauseHandle; pressure: PressureWriter })` importing only `./presentationContract` (`createPresentationContract`, `PRESSURE_OFF`, `PauseHandle`, `PresentationContract`, `PressureState`, `PressureWriter`, `Tagged`) so `eslint.config.js` `interactionBoundary` passes cleanly.
      - When `backing` is supplied (production `9.1`, wrapping `case02.channel.presentationContract` + `case02.channel.pause` + `case02.pressureWriter`), forward `getPauseOpen()`, `getPressure(currentRunId)`, `pause`, `pressure`, and `backing.contract.subscribe(...)` while managing `presentationStep: Tagged<Case02StepRef | null>` and `resetCase02ForNewRun(newRunId)`; when `backing` is omitted (standalone unit tests), default internally to `createPresentationContract()`.
      - Expose `{ contract, pause, pressure, step, reset: { resetCase02ForNewRun(newRunId) } }` with frozen snapshots, `Object.is` snapshot stability for `useSyncExternalStore`, and `runId` tag filtering in both standalone and `backing`-bridged modes.
    - Exit check: `npx vitest --run src/interaction/case02PresentationContract.test.ts src/app/boundaries.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/1.2: add channel-bridged case02 presentation contract`.
    - _Requirements: R2.3, R17.3_

  - [x] 1.3 Build `Case02Sequencer` (`src/presentation/case02/sequencer.ts`)
    - ID: case-02-rewind-and-notebook/1.3
    - Covers: R3.1, R5.3, R6.3, R17.3, R17.4; design §2.7, Error Handling
    - Depends on: 1.1
    - Owns: `src/presentation/case02/sequencer.ts`, `src/presentation/case02/sequencer.test.ts`
    - Work:
      - Implement `createCase02Sequencer({ def, runId, isCurrentRun, getReduceEffects, clock, audio, onStep })`:
        - Reaches each step in ascending order at most once (`reached` strictly monotonic);
        - Schedules one timer for the next due step; catches up all steps with `atMs <= elapsedMs()` on late timer fire and reschedules remaining delay on early fire;
        - Checks `isCurrentRun(runId)` and `cancelled` before every step and cue;
        - Passes `{ loop, reduceEffects: getReduceEffects() }` to `audio.play(cue, opts)` and catches any thrown audio error without halting step progression;
        - `pause()` cancels the timer, folds running ms into `elapsed`, and pauses live `SoundHandle`s; `resume()` reschedules remaining ms with `0 ms` drift and resumes `SoundHandle`s; `cancel()` stops all timers and `SoundHandle`s.
    - Exit check: `npx vitest --run src/presentation/case02/sequencer.test.ts src/presentation/boundary.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/1.3: implement pause-safe case02 sequencer`.
    - _Requirements: R3.1, R5.3, R6.3, R17.3, R17.4_

  - [x] 1.4 Build `rewindClock.ts` (`20:45 → 19:12` & clock angles) and `effects.ts` (`CASE02_EFFECT_CATALOG`)
    - ID: case-02-rewind-and-notebook/1.4
    - Covers: R3.2, R3.3, R3.6, R18.1, R18.2; design §2.4, §2.7
    - Depends on: 1.1
    - Owns: `src/presentation/case02/rewindClock.ts`, `src/presentation/case02/rewindClock.test.ts`, `src/presentation/case02/effects.ts`, `src/presentation/case02/effects.test.ts`
    - Work:
      - Implement `case02SpinClockLabel(elapsedMs, reduceEffects)`: spins `20:45` (`1245` min) backwards to `19:12` (`1152` min) across `[0, 3600) ms`, returning `null` for `elapsedMs >= 3600` or `< 0`; full mode steps continuously (`93` min / `3600 ms`), reduced mode steps every `400 ms` (`2.5 Hz <= 3 Hz`).
      - Implement `case02ClockAnglesAt(elapsedMs, reduceEffects)` returning `{ minuteHandRad, hourHandRad, pendulumRad }` for `GrandfatherClock3D` (`pendulumRad === 0` when `reduceEffects === true`).
      - Implement `CASE02_EFFECT_CATALOG`, `case02VariantOf(effectId, reduceEffects)`, and `maxFlashesInAnyOneSecond(timesMs)` enforcing `0` flashes in every reduced variant and `<= 3` flashes/s in every full variant.
    - Exit check: `npx vitest --run src/presentation/case02/rewindClock.test.ts src/presentation/case02/effects.test.ts src/presentation/boundary.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/1.4: add 20:45-to-19:12 rewind clock math and effects catalog`.
    - _Requirements: R3.2, R3.3, R3.6, R18.1, R18.2_

  - [x] 1.5 Build `Case02ScreenRouter` and step progress helpers (`router.ts`, `progress.ts`)
    - ID: case-02-rewind-and-notebook/1.5
    - Covers: R1.5, R2.2, R3.6, R3.7, R9.2; design §2.6
    - Depends on: 1.1
    - Owns: `src/presentation/case02/router.ts`, `src/presentation/case02/router.test.ts`, `src/presentation/case02/progress.ts`, `src/presentation/case02/progress.test.ts`
    - Work:
      - Implement `readCase02Step(state, contract)` returning `contract.getStep(getCase02RunId(state))` in `'ACT3'`/`'ACT4'` and `null` otherwise.
      - Implement `adoptedCase02StepFor(state)` returning the `'done'` `Case02StepRef` matching `getCase02Act3View(state)` (`beat1`, `beat2`, `decision`, `outcome`) or `notebookEntry` in `'ACT4'`.
      - Implement `case02ScreenFor(state, ref)` returning `'rewind'` iff `ref?.kind === 'rewind' && ref.status !== 'done'`, and otherwise mapping `getCase02Act3View(state)` deterministically to `beat1`, `beat2`, `decision`, or `{ kind: 'outcome', choice }`.
      - Implement `case02ProgressOf(kind, effectiveRef)` returning `{ reached, done, stepId }` by `CASE02_SEQUENCE_ORDER`.
    - Exit check: `npx vitest --run src/presentation/case02/router.test.ts src/presentation/case02/progress.test.ts src/presentation/boundary.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/1.5: implement case02 screen router and progress helpers`.
    - _Requirements: R1.5, R2.2, R3.6, R3.7, R9.2_

  - [x] 1.6 Build staged `Case02ChoiceGate` (`src/presentation/case02/choiceGate.ts`)
    - ID: case-02-rewind-and-notebook/1.6
    - Covers: R2.4, R6.2, R9.2, R9.3, R9.4; design §2.5, DD-4
    - Depends on: 1.1
    - Owns: `src/presentation/case02/choiceGate.ts`, `src/presentation/case02/choiceGate.test.ts`
    - Work:
      - Implement `createCase02ChoiceGate({ store, contract, act3RunId, isChoicesReady, syncRun })` enforcing the exact 9-precondition refusal order (`repeat`, `multiClick`, `inFlight`, `notReady`, `alreadyChosen`, `paused`, `restartConfirmation`, `otherRun`, `unlisted`).
      - Set `lockRunId = runId` and notify subscribers before calling `store.dispatch(chooseCase02Pov(choice))`; keep lock if `getCase02Act3View(store.getState())?.chosenPov !== null` (`'recorded'`), else release lock and notify (`'notRecorded'`).
      - Maintain `Object.is`-stable `getSnapshot()` (`{ runId, inFlight, choicesReady }`) for `useSyncExternalStore`.
    - Exit check: `npx vitest --run src/presentation/case02/choiceGate.test.ts src/presentation/boundary.test.ts` → pass (all 9 refusal reasons + real store record + `DroppingCase02Store` recovery); `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/1.6: implement staged case02 choice gate`.
    - _Requirements: R2.4, R6.2, R9.2, R9.3, R9.4_

  - [x] 1.7 Build `Case02PresentationController` and presentation test harness (`controller.ts`, `harness.ts`)
    - ID: case-02-rewind-and-notebook/1.7
    - Covers: R1.2, R1.5, R2.3, R3.1, R3.8, R5.3, R10.2–R10.4, R12.2, R17.3, R17.4, R18.1; design §2.6
    - Depends on: 1.2, 1.3, 1.5, 1.6
    - Owns: `src/presentation/case02/controller.ts`, `src/presentation/case02/controller.test.ts`, `src/presentation/case02/index.ts`, `src/presentation/case02/__fixtures__/harness.ts`
    - Work:
      - Implement `createCase02PresentationController({ store, contract, pause, pressure, step, clock, audio })`:
        - Calls `syncRun()` first on every state, event, contract, timer, and `choiceGate` entry; cancels all sequencers and `SoundHandle`s synchronously on `getCase02RunId` change;
        - Starts `rewind` once per `C2_SCARE_06` `EventId` in `'ACT3'`, chaining automatically into `beat1` when `rewind` reaches `done @ 4200 ms`;
        - Starts `beat2` on `step === 'BEAT_2'`, `decision` on `step === 'DECISION'`, `outcome` on `step === 'OUTCOME'`, and `notebookEntry` on entering `'ACT4'`;
        - Writes `pressure.set(runId, { on: true, periodMs: 620 })` in `'ACT3'` while `attentionActive` is `true`, and `pressure.set(runId, { on: false })` synchronously when `chosenPov` becomes `'BOOKMARKED_SUPPORT'` or `'CALL_EMILY'`;
        - Holds/resumes active sequences and `SoundHandle`s on `pauseOpen` transitions (`0 ms` drift) and discards held sequences on mid-pause restart (`R17.4`);
        - Supports clean late adoption over existing `'ACT3'`/`'ACT4'` states without replaying `C2_SCARE_06`.
      - Build `__fixtures__/harness.ts` wiring a real `Case02Store`, `createCase02PresentationContract()`, configurable reset-listener order, `FakeClock`, and `FakeCase02Audio`.
    - Exit check: `npx vitest --run src/presentation/case02/controller.test.ts src/presentation/boundary.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/1.7: implement case02 presentation controller and test harness`.
    - _Requirements: R1.2, R1.5, R2.3, R3.1, R3.8, R5.3, R10.2, R10.3, R10.4, R12.2, R17.3, R17.4, R18.1_

  - [x] 1.8 Write `case02Boundary.test.ts` (`Property 12` AST & import guard)
    - ID: case-02-rewind-and-notebook/1.8
    - Covers: R2.1, R2.4, R2.5; design Property 12
    - Depends on: 1.7
    - Owns: `src/presentation/case02/case02Boundary.test.ts`
    - Work:
      - Verify AST/import purity across `src/presentation/case02/` (zero React/Three/DOM/timer/`Date`/`Math.random`/`.run` property accesses, zero `createPresentationContract`/`resetForNewRun` identifiers, imports strictly limited to `./*`, `../../engine/case02`, and `../../interaction/presentationContract`).
    - Exit check: `npx vitest --run src/presentation/case02/case02Boundary.test.ts src/presentation/boundary.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/1.8: add case02 presentation boundary test`.
    - _Requirements: R2.1, R2.4, R2.5_

- [x] 2. Build the procedural WebAudio synthesizer in `src/app/case02Sound.ts`
  - [x] 2.1 Implement all 11 `Case02CueId` WebAudio synthesis recipes, `createCase02SoundPort`, and `createCase02WorldSound`
    - ID: case-02-rewind-and-notebook/2.1
    - Covers: R7.3, R11.1, R11.2, R11.3, R11.4, R18.2, R21.1; design §5, DD-6
    - Depends on: 1.1
    - Owns: `src/app/case02Sound.ts`, `src/app/case02Sound.test.ts`
    - Work:
      - Implement deterministic xorshift32 white-noise and Paul Kellet 7-pole pink-noise `AudioBuffer` generators cached per `AudioContext` (`WeakMap`).
      - Implement `CASE02_CUE_RECIPES` for all 11 cues matching design §5: `penlightClick` (`25 ms` brass micro-switch click), `webcamRelayClick`, `privacyCurtainSeek`, `deadAirDisconnect`, `windowSashRattle` (`180 ms` wooden storm-sash shudder), `transformerArcChime` (`F2 = 87.31 Hz` + `C2 = 65.41 Hz` Grandfather Clock chime), `yarnSnap`, `tapeSeekSweep`, `dialToneRewind`, `popupSiren` (dual-tone `880/1320 Hz` full vs gentle `440 Hz` `peak 0.038` when `opts?.reduceEffects === true`), and `fountainPenScratch`.
      - Implement `createCase02SoundPort({ gate, clock })` (respects first-gesture `AudioGate` in `src/app/sound.ts`, tracks `positionMs` strictly while resumed, disconnects nodes on `pause()`, reschedules remaining segments from `positionMs` on `resume()`, stops all live handles on `stopAll()`, and swallows WebAudio exceptions safely) and `createCase02WorldSound(port): Case02WorldSound` adapting the 7 `Case02WorldSoundCue`s for `C2I`.
    - Exit check: `npx vitest --run src/app/case02Sound.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/2.1: synthesize 11 procedural case02 webaudio cues and world sound adapter`.
    - _Requirements: R7.3, R11.1, R11.2, R11.3, R11.4, R18.2, R21.1_

- [x] 3. Write `@fast-check/vitest` Property Tests `P1`–`P9` (one file per task for zero-conflict parallel execution)
  - Parallel: `3.1`–`3.9` each own a single `src/presentation/case02/props/p0N-*.test.ts` file and run in parallel (`3.2` only needs `1.3`; `3.4` only needs `2.1`; `3.7` only needs `1.4`).

  - [x] 3.1 Write Property 1: `Case02Sequencer` monotonic step ordering and zero step replay
    - ID: case-02-rewind-and-notebook/3.1
    - Covers: R3.1, R3.8, R5.3, R6.3; design Property 1
    - Depends on: 1.7
    - Owns: `src/presentation/case02/props/p01-no-replay.test.ts`
    - Work: Tag `// Feature: case-02-rewind-and-notebook, Property 1: Case02Sequencer monotonic step ordering and zero step replay`. Verify across `numRuns >= 100` arbitrary `Case02SequenceKind`s, `clock.advance(ms)` steps, `pause`/`resume` toggles, duplicate `start()` calls, and duplicate `C2_SCARE_06` `EventId` deliveries that every step fires at most once in ascending `0..N-1` order and `reached` never decreases.
    - Exit check: `npx vitest --run src/presentation/case02/props/p01-no-replay.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/3.1: property 1 no step replay`.
    - _Requirements: R3.1, R3.8, R5.3, R6.3_

  - [x] 3.2 Write Property 2: Pause-freeze timing equivalence (`0 ms` drift)
    - ID: case-02-rewind-and-notebook/3.2
    - Covers: R5.3; design Property 2
    - Depends on: 1.3
    - Owns: `src/presentation/case02/props/p02-pause-equivalence.test.ts`
    - Work: Tag `// Feature: case-02-rewind-and-notebook, Property 2: Pause-freeze timing equivalence`. Verify across `numRuns >= 100` sequence definitions and unpaused totals `T` that inserting arbitrary pause intervals produces identical `reached` indices and `elapsedMs() === T`, with zero progress while `held`.
    - Exit check: `npx vitest --run src/presentation/case02/props/p02-pause-equivalence.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/3.2: property 2 pause-freeze equivalence`.
    - _Requirements: R5.3_

  - [x] 3.3 Write Property 3: Synchronous stale-run cancellation across `ACT3`, `ACT4`, and held pauses
    - ID: case-02-rewind-and-notebook/3.3
    - Covers: R17.1–R17.4; design Property 3
    - Depends on: 1.7
    - Owns: `src/presentation/case02/props/p03-no-stale-run.test.ts`
    - Work: Tag `// Feature: case-02-rewind-and-notebook, Property 3: Synchronous stale-run cancellation`. Verify across `numRuns >= 100` command sequences (running or held, with reset listener subscribed before or after controller) that once `getCase02RunId` increments, zero callbacks, contract writes, or audio calls from the old `runId` ever fire no matter how far `FakeClock` advances.
    - Exit check: `npx vitest --run src/presentation/case02/props/p03-no-stale-run.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/3.3: property 3 stale-run cancellation`.
    - _Requirements: R17.1, R17.2, R17.3, R17.4_

  - [x] 3.4 Write Property 4: `Case02SoundPort` pre-gesture gate & `positionMs` pause/resume fidelity
    - ID: case-02-rewind-and-notebook/3.4
    - Covers: R5.3, R11.1–R11.4; design Property 4
    - Depends on: 2.1
    - Owns: `src/presentation/case02/props/p04-case02-sound.test.ts`
    - Work: Tag `// Feature: case-02-rewind-and-notebook, Property 4: Case02SoundPort pre-gesture gate and positionMs fidelity`. Verify across arbitrary `Case02CueId`s, `reduceEffects` flags, and `advance`/`pause`/`resume`/`stop` sequences (`numRuns >= 100`) that pre-unlock creates zero `AudioContext`s, `positionMs` equals unpaused running time, `resume()` schedules only unplayed segments, and throwing nodes never crash playback.
    - Exit check: `npx vitest --run src/presentation/case02/props/p04-case02-sound.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/3.4: property 4 case02 sound port`.
    - _Requirements: R5.3, R11.1, R11.2, R11.3, R11.4_

  - [x] 3.5 Write Property 5: Staged `Case02ChoiceGate` readiness, refusal completeness, and single recorded choice
    - ID: case-02-rewind-and-notebook/3.5
    - Covers: R6.2, R9.1–R9.4; design Property 5
    - Depends on: 1.7
    - Owns: `src/presentation/case02/props/p05-choice-gate.test.ts`
    - Work: Tag `// Feature: case-02-rewind-and-notebook, Property 5: Staged Case02ChoiceGate readiness and single choice`. Verify across `numRuns >= 100` model runs against both real `Case02Store` and `DroppingCase02Store` that `chooseCase02Pov` dispatches iff all 9 `R9.3` preconditions hold, at most once per run on the real store, and recovers `inFlight = false` if dropped.
    - Exit check: `npx vitest --run src/presentation/case02/props/p05-choice-gate.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/3.5: property 5 staged choice gate`.
    - _Requirements: R6.2, R9.1, R9.2, R9.3, R9.4_

  - [x] 3.6 Write Property 6: History-independent `Case02ScreenRouter` and remount/adoption idempotency
    - ID: case-02-rewind-and-notebook/3.6
    - Covers: R1.5, R3.6, R3.7, R9.2; design Property 6
    - Depends on: 1.7
    - Owns: `src/presentation/case02/props/p06-router-adoption.test.ts`
    - Work: Tag `// Feature: case-02-rewind-and-notebook, Property 6: History-independent Case02ScreenRouter`. Verify across `numRuns >= 100` reachable `ACT3` states and `Case02StepRef | null` values that `case02ScreenFor(state, null)` equals `case02ScreenFor(state, adoptedCase02StepFor(state))`, never replays `rewind`, and immediately enables `DECISION` on late adoption.
    - Exit check: `npx vitest --run src/presentation/case02/props/p06-router-adoption.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/3.6: property 6 screen router and adoption`.
    - _Requirements: R1.5, R3.6, R3.7, R9.2_

  - [x] 3.7 Write Property 7: `SpinClock` (`20:45 → 19:12`) monotonicity and `<= 3 Hz` `reduceEffects` rate bound
    - ID: case-02-rewind-and-notebook/3.7
    - Covers: R3.2, R3.3, R3.6, R18.2; design Property 7
    - Depends on: 1.4
    - Owns: `src/presentation/case02/props/p07-spin-clock.test.ts`
    - Work: Tag `// Feature: case-02-rewind-and-notebook, Property 7: SpinClock monotonicity and reduceEffects rate bound`. Verify `20:45 → 19:12` non-increasing minute labels across `[0, 3600)`, `null` at `>= 3600`, `<= 3` changes in any `1000 ms` window when `reduceEffects === true`, and `pendulumRad === 0`.
    - Exit check: `npx vitest --run src/presentation/case02/props/p07-spin-clock.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/3.7: property 7 spin clock monotonicity`.
    - _Requirements: R3.2, R3.3, R3.6, R18.2_

  - [x] 3.8 Write Property 8: Live `Language` and `reduceEffects` invariance over sequence progress and choice locks
    - ID: case-02-rewind-and-notebook/3.8
    - Covers: R7.3, R18.1–R18.3, R20.2; design Property 8
    - Depends on: 1.4, 1.7
    - Owns: `src/presentation/case02/props/p08-preferences-invariance.test.ts`
    - Work: Tag `// Feature: case-02-rewind-and-notebook, Property 8: Live Language and reduceEffects invariance`. Verify arbitrary `setCase02Language` and `setCase02ReduceEffects` dispatches leave step progress, `presentationClock`, `choiceGate` lock, `primaryPovChoice`, and `debriefPreviewChoice` invariant, while `CASE02_EFFECT_CATALOG` has `0` reduced flashes.
    - Exit check: `npx vitest --run src/presentation/case02/props/p08-preferences-invariance.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/3.8: property 8 preferences invariance`.
    - _Requirements: R7.3, R18.1, R18.2, R18.3, R20.2_

  - [x] 3.9 Write Property 9: Tagged `Case02PresentationContract` isolation and `ACT3`-scoped `pressure`
    - ID: case-02-rewind-and-notebook/3.9
    - Covers: R2.3, R10.2–R10.4, R17.3; design Property 9
    - Depends on: 1.7
    - Owns: `src/presentation/case02/props/p09-contract-tags.test.ts`
    - Work: Tag `// Feature: case-02-rewind-and-notebook, Property 9: Tagged Case02PresentationContract isolation`. Verify across arbitrary `ACT3`/`ACT4` progressions and restarts in either listener order that every contract write carries the current `runId`, `pressure` turns off synchronously on `'BOOKMARKED_SUPPORT'` or `'CALL_EMILY'`, and stale tags always read `PRESSURE_OFF` / `null`.
    - Exit check: `npx vitest --run src/presentation/case02/props/p09-contract-tags.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/3.9: property 9 tagged contract isolation`.
    - _Requirements: R2.3, R10.2, R10.3, R10.4, R17.3_

- [x] 4. Checkpoint `C2N-M1` — Plain-TS Presentation Core & Audio Synth Verified
  - ID: case-02-rewind-and-notebook/4 · Depends on: 1.1–1.8, 2.1, 3.1–3.9 · Owns: no files.
  - Exit check: `npm run typecheck`, `npx vitest --run src/interaction/case02PresentationContract.test.ts src/presentation/case02 src/app/case02Sound.test.ts src/presentation/boundary.test.ts src/app/boundaries.test.ts` (scoped if run before `C2I/9.1`–`9.2` and `C2N/9.1` migrate legacy v1 tests; full `npm run test` once `9.1` lands), `npm run lint`, and `npm run build` all exit `0`.

---

### `C2N-M2` — `C2_SCARE_06` 3D Rewind, Seat Rig, & 4-Beat `ACT3` Margaret POV UI

- [x] 5. Build `CASE02_SEAT_FRAMINGS`, pre-call study look, and `Case02FlashbackScene` in `src/world/case02/`
  - Parallel: `5.1` and `5.2` run in parallel after `C2N-M1`; `5.3` integrates them with `<MargaretStudyRoom />` and `C2A` study props/textures.

  - [x] 5.1 Build `case02SeatFraming.ts` and Property 10 (`16:9` frustum & room-bounds proof)
    - ID: case-02-rewind-and-notebook/5.1
    - Covers: R4.2, R4.3, R4.5, R5.3; design §3.1, Property 10
    - Depends on: 4, case-02-investigation-study/1.1 (`case02Layout.ts` room bounds & desk AABBs)
    - Owns: `src/world/case02/case02SeatFraming.ts`, `src/world/case02/case02SeatFraming.test.ts`, `src/world/case02/props/p10-seat-framings.test.ts`
    - Work:
      - Implement `SEATED_EYE_HEIGHT = 1.18`, `CASE02_FRAMING_EASE_MS = 800`, `CASE02_SEAT_FRAMINGS` (`beat1`, `beat2`, `decision`, `outcomePopup`, `outcomeBookmark`, `outcomeEmily`, `notebookDebrief`), `case02PoseFromFraming`, and pause-safe `stepCase02CameraGlide`.
      - Prove in `p10-seat-framings.test.ts` that every eye pose sits inside `x ∈ [-3.50, 3.50]`, `z ∈ [-3.90, 3.90]`, `y === 1.18`, outside every `CASE02_COLLISION_SET` AABB, and projects `OBJ_04` `(-0.15, 1.05, -2.10)`, `OBJ_01` `(-1.10, 0.80, -2.05)`, `PHONE` `(0.26, 0.79, -1.90)`, and `CLOCK` `(-0.64, 0.82, -2.12)` inside `[-0.85, 0.85]` NDC in `beat1`, `beat2`, and `decision`.
    - Exit check: `npx vitest --run src/world/case02/case02SeatFraming.test.ts src/world/case02/props/p10-seat-framings.test.ts src/ui/selectors-only.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/5.1: add frustum-verified case02 seat framings and property 10`.
    - _Requirements: R4.2, R4.3, R4.5, R5.3_

  - [x] 5.2 Build `case02FlashbackLook.ts` and Property 11 (receipt disappearance & monotonic `alertMix` ease)
    - ID: case-02-rewind-and-notebook/5.2
    - Covers: R3.2, R3.4, R3.5, R4.2, R4.4, R10.2–R10.4, R18.2; design §3.2, §3.3, Property 11
    - Depends on: 4
    - Owns: `src/world/case02/case02FlashbackLook.ts`, `src/world/case02/case02FlashbackLook.test.ts`, `src/world/case02/props/p11-flashback-look.test.ts`
    - Work:
      - Implement pure `case02StudyLookFor(state, stepRef)`, `stepCase02AlertMix(prevMix, targetAlertMix, deltaS, reduceEffects, pauseOpen)` (`850 ms` full / `1000 ms` reduced, frozen when `pauseOpen`), and `case02InterpolateLights(look, alertMix, rewindElapsedMs, reduceEffects)` matching design §3.3 (`aftermath` → `blackout` → `preCallAlert` → `preCallCalm`, `<= 4` `PointLight`s + `1` `AmbientLight`, `0` `SpotLight`s).
      - Verify in `p11-flashback-look.test.ts` that `receiptsVisible === false` from `cut` (`0 ms`) onward and `alertMix` decreases monotonically (`next <= prev`) to `0` with `monitorTexture === 'calmGuide1914'` when `'BOOKMARKED_SUPPORT'` or `'CALL_EMILY'` is selected.
    - Exit check: `npx vitest --run src/world/case02/case02FlashbackLook.test.ts src/world/case02/props/p11-flashback-look.test.ts src/ui/selectors-only.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/5.2: add pre-call study look, lighting interpolation and property 11`.
    - _Requirements: R3.2, R3.4, R3.5, R4.2, R4.4, R10.2, R10.3, R10.4, R18.2_

  - [x] 5.3 Implement `Case02FlashbackScene.tsx` (and `Case02FlashbackDirector` alias) inside `<MargaretStudyRoom />`
    - ID: case-02-rewind-and-notebook/5.3
    - Covers: R1.1, R1.5, R3.2–R3.5, R4.1–R4.5, R5.3, R18.2; design §3.1–§3.3, DD-3
    - Depends on: 5.1, 5.2, case-02-environment-art/2.4 (`case02Textures.ts`, `GrandfatherClock3D`, `AllInOneMonitor3D`, `SpiralPlanner3D`)
    - Owns: `src/world/case02/Case02FlashbackScene.tsx`, `src/world/case02/index.ts`
    - Work:
      - Upgrade `src/world/case02/Case02FlashbackScene.tsx` in place (and re-export `Case02FlashbackScene` + `export const Case02FlashbackDirector = Case02FlashbackScene` from `Case02FlashbackScene.tsx` and `src/world/case02/index.ts` so zero orphaned v1 world file remains and `C2I` + `C2A/3.1` wire cleanly).
      - Render pre-call study props (upright study chair, open `SpiralPlanner3D` at `OBJ_01`, `AllInOneMonitor3D` swapping glyph-free `popupAlert1912` / `calmGuide1914` `DataTexture`s, desk-side smartphone at `(0.26, 0.79, -1.90)`, `GrandfatherClock3D` driven by `case02ClockAnglesAt`, `$48,500` receipts hidden from `cut` onward, and bay-window rain frozen when `pauseOpen || reduceEffects`).
      - Drive the single R3F camera via `useFrame` from `presentationClock.elapsedMs()` with zero `<Canvas>` remount and zero `.run` property accesses.
    - Exit check: `npx vitest --run src/ui/selectors-only.test.ts src/app/boundaries.test.ts` → pass; `npm run typecheck`, `npm run lint`, `npm run build` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/5.3: upgrade Case02FlashbackScene for ACT3 rewind and ACT4 debrief`.
    - _Requirements: R1.1, R1.5, R3.2, R3.3, R3.4, R3.5, R4.1, R4.2, R4.3, R4.4, R4.5, R5.3, R18.2_

- [x] 6. Build the `ACT3` Rewind & 4-Beat Margaret POV UI in `src/ui/case02/act3/`
  - Parallel: `6.1`, `6.2`, and `6.3` own disjoint files and run in parallel; `6.4` composes `Case02Act3Screens.tsx` and runs the full jsdom `ACT3` suite.

  - [x] 6.1 Build `Case02Act3Hud`, `Case02SpinClock`, `Case02RewindScreen`, `useCase02Act3Keys`, and `useCase02FocusRestore`
    - ID: case-02-rewind-and-notebook/6.1
    - Covers: R1.3, R1.4, R3.6, R3.7, R5.1–R5.5, R18.2; design §4, §6.3
    - Depends on: 4
    - Owns: `src/ui/case02/act3/context.tsx`, `src/ui/case02/act3/Case02Act3Hud.tsx`, `src/ui/case02/act3/Case02SpinClock.tsx`, `src/ui/case02/act3/Case02RewindScreen.tsx`, `src/ui/case02/act3/useCase02Act3Keys.ts`, `src/ui/case02/act3/useCase02FocusRestore.ts`, `src/ui/case02/act3/case02-act3.css`
    - Work:
      - Implement `Case02PresentationProvider` hooks over `Case02Store`, `Case02PresentationContract`, and `Case02ChoiceGate` via `useSyncExternalStore`.
      - Implement `Case02SpinClock` (`requestAnimationFrame` reading `presentationClock.elapsedMs()`, freezing on `pauseOpen`, switching to `t(language, clockKey)` at `done`), `Case02RewindScreen` (`data-testid="case02-rewind-screen"`, magnetic tape scanlines vs `still` dim overlay under `reduceEffects`), capture/bubble `Escape` pause handler (never re-opening on the same `Escape` that closed `PauseMenu`), and focus restoration without Pointer Lock.
    - Exit check: `npx vitest --run src/ui/selectors-only.test.ts src/interaction/pointerLock.clickSites.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/6.1: add ACT3 HUD, spin clock, rewind screen and pause hooks`.
    - _Requirements: R1.3, R1.4, R3.6, R3.7, R5.1, R5.2, R5.3, R5.4, R5.5, R18.2_

  - [x] 6.2 Build `Case02Beat1HijackPanel` (`19:12`) and `Case02Beat2AnchorsPanel` (`19:13`)
    - ID: case-02-rewind-and-notebook/6.2
    - Covers: R6.1–R6.3, R7.1–R7.4, R8.1–R8.3, R19.1–R19.3, R20.1; design §4, §6.3
    - Depends on: 6.1, case-02-environment-art/1.6 (`OhioDigestPhotoArt.tsx`)
    - Owns: `src/ui/case02/act3/HistoricalDisclaimerBanner.tsx`, `src/ui/case02/act3/Case02Beat1HijackPanel.tsx`, `src/ui/case02/act3/Case02Beat2AnchorsPanel.tsx`
    - Work:
      - Render the persistent `HistoricalDisclaimerBanner` (`data-testid="case02-act3-disclaimer"`, `role="note"`) and `"Simulated dossier material"` / `"Tư liệu mô phỏng"` badges.
      - `Case02Beat1HijackPanel`: *Ohio Daily Digest* article (`OhioDigestPhotoArt`) overtaken at `hijack_lockup @ 550 ms` by the crimson fake modal (`+1 (800) 555-0194`), enabling `Continue` at `ready @ 1200 ms` (zero countdown!).
      - `Case02Beat2AnchorsPanel`: side-by-side calm cards for **Bookmarked Official OS Support Guide** (`0 ms`) and **Emily — Daughter (Favorites)** (`650 ms`), enabling `Continue` at `1250 ms`.
    - Exit check: `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/6.2: implement BEAT_1 hijack and BEAT_2 quiet anchor panels`.
    - _Requirements: R6.1, R6.2, R6.3, R7.1, R7.2, R7.3, R7.4, R8.1, R8.2, R8.3, R19.1, R19.2, R19.3, R20.1_

  - [x] 6.3 Build `Case02DecisionPanel` (`19:14`) and `Case02OutcomePanel` (3 interactive enactments)
    - ID: case-02-rewind-and-notebook/6.3
    - Covers: R9.1–R9.4, R10.1–R10.6, R18.2, R19.1–R19.3; design §4, §6.3, DD-4, DD-5
    - Depends on: 6.1
    - Owns: `src/ui/case02/act3/Case02DecisionPanel.tsx`, `src/ui/case02/act3/Case02OutcomePanel.tsx`
    - Work:
      - `Case02DecisionPanel`: focuses `#case02-decision-heading` (`tabIndex={-1}`) on mount; renders `CALL_POPUP`, `BOOKMARKED_SUPPORT`, and `CALL_EMILY` buttons (`data-testid="case02-pov-<CHOICE>"`), disabled until `choices_ready` (`450 ms`) or while `inFlight`, dispatching strictly via `choiceGate.activate(choice, input)` (`preventDefault` on `Enter`/`Space` keydown/keyup).
      - `Case02OutcomePanel`: renders the branch-specific enactment (`CALL_POPUP` speakerphone halting before remote grant vs `BOOKMARKED_SUPPORT` tab close + official guide vs `CALL_EMILY` Emily verification call), reveals 1-sentence grounded `outcomeExplanationKey` at `900 ms`, and enables `Continue to The Notebook` (`data-testid="case02-act3-proceed"`) at `1500 ms`.
    - Exit check: `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/6.3: implement staged 19:14 decision panel and 3 outcome enactments`.
    - _Requirements: R9.1, R9.2, R9.3, R9.4, R10.1, R10.2, R10.3, R10.4, R10.5, R10.6, R18.2, R19.1, R19.2, R19.3_

  - [x] 6.4 Assemble `Case02Act3Screens.tsx` and jsdom fake-clock/fake-audio component tests
    - ID: case-02-rewind-and-notebook/6.4
    - Covers: R1.1–R1.5, R3.6, R3.7, R5.1–R5.5, R6–R10, R18.1–R18.3, R20.2; design §4, Testing Strategy §3
    - Depends on: 6.1, 6.2, 6.3
    - Owns: `src/ui/case02/act3/Case02Act3Screens.tsx`, `src/ui/case02/act3/Case02Act3Screens.test.tsx`
    - Work:
      - Route `rewind`, `beat1`, `beat2`, `decision`, and `outcome` inside `Case02Act3Screens` (`data-testid="case02-act3"`, `data-step`, `data-attention`, `data-reduce-effects`).
      - Write exhaustive jsdom tests with `FakeClock` and `FakeCase02Audio` verifying first-frame `Case02RewindScreen` on `pressCase02Reconstruct()`, `20:45 → 19:12` spin, pause/resume hold & focus restore, `450 ms` `choices_ready` carryover block, `detail > 1` & `repeat` rejection, all 3 outcome enactments, `attentionActive` easing, and live `EN ↔ VI` / `reduceEffects` toggling.
    - Exit check: `npx vitest --run src/ui/case02/act3/Case02Act3Screens.test.tsx src/ui/selectors-only.test.ts` → pass; `npm run typecheck`, `npm run lint`, `npm run build` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/6.4: assemble Case02Act3Screens and fake-clock component tests`.
    - _Requirements: R1.1, R1.2, R1.3, R1.4, R1.5, R3.6, R3.7, R5.1, R5.2, R5.3, R5.4, R5.5, R6.1, R7.1, R8.1, R9.1, R10.1, R18.1, R18.2, R18.3, R20.2_

- [x] 7. Checkpoint `C2N-M2` — `C2_SCARE_06` Rewind & 4-Beat Margaret POV Complete
  - ID: case-02-rewind-and-notebook/7 · Depends on: 4, 5.1–5.3, 6.1–6.4 · Owns: no files.
  - Exit check: `npm run typecheck`, `npx vitest --run src/interaction/case02PresentationContract.test.ts src/presentation/case02 src/app/case02Sound.test.ts src/world/case02 src/ui/case02/act3 src/presentation/boundary.test.ts src/ui/selectors-only.test.ts src/interaction/pointerLock.clickSites.test.ts` (scoped if run before `C2I/9.1`–`9.2` and `C2N/9.1` migrate legacy v1 tests; full `npm run test` once `9.1` lands), `npm run lint`, and `npm run build` all exit `0`.

---

### `C2N-M3` — `ACT4` *The Notebook*, 4-Pillar Review, Simulator, Walnut-Brass PNG Card, & App Wiring

- [x] 8. Build `ACT4` *The Notebook* debrief, 4-Pillar Epistemic Review, Inline `19:14` Simulator, & `1080 × 1920` Rule Card
  - Parallel: `8.1`, `8.2`, and `8.3` own disjoint files and run in parallel; `8.4` integrates them into `Case02NotebookDebrief.tsx` / `Case02Debrief.tsx`.

  - [x] 8.1 Build `FountainPenInscription`, `Case02EpistemicReview`, and Property 13
    - ID: case-02-rewind-and-notebook/8.1
    - Covers: R12.2, R13.1, R13.2, R17.5, R18.2; design §6.1, Property 13
    - Depends on: 7, case-02-the-other-end/2.4 (`pillarReviews` on `getCase02DebriefView` + `case02.{en,vi}.ts` locales)
    - Owns: `src/ui/case02/debrief/FountainPenInscription.tsx`, `src/ui/case02/debrief/Case02EpistemicReview.tsx`, `src/ui/case02/debrief/props/p13-epistemic-review.test.ts`
    - Work:
      - `FountainPenInscription`: renders `"Daniel — Westbridge Support"` with the dark-indigo fountain-pen inscription `"Name given on the call. Identity unverified."` / `"Tên được cung cấp trong cuộc gọi. Danh tính chưa xác minh."` directly beneath it (`clip-path` stroke reveal synced to `notebookEntry`, static when `reduceEffects === true`).
      - `Case02EpistemicReview`: renders the 4 canonical pillars (`originVerification`, `sequenceReconstruction`, `sourceIndependence`, `epistemicRestraint`) with tier badges (`EXEMPLARY`, `VERIFIED`, `NEEDS_ATTENTION`), zero numeric point total, and zero Case #01 scoring imports.
      - Write `p13-epistemic-review.test.ts` proving determinism, complete `EN`/`VI` resolution, zero total score, and zero Case #01 imports/side-effects.
    - Exit check: `npx vitest --run src/ui/case02/debrief/props/p13-epistemic-review.test.ts src/ui/selectors-only.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/8.1: add fountain-pen inscription, 4-pillar epistemic review and property 13`.
    - _Requirements: R12.2, R13.1, R13.2, R17.5, R18.2_

  - [x] 8.2 Build `Case02Inline1914Simulator`, `Case02FtcResource`, and Property 14
    - ID: case-02-rewind-and-notebook/8.2
    - Covers: R14.1–R14.3, R16.1, R16.2; design §6.1, Property 14
    - Depends on: 7
    - Owns: `src/ui/case02/debrief/Case02Inline1914Simulator.tsx`, `src/ui/case02/debrief/Case02FtcResource.tsx`, `src/ui/case02/debrief/props/p14-inline-simulator.test.ts`
    - Work:
      - `Case02Inline1914Simulator`: renders the double-brass Archival vs. Hypothetical visual divider (`debrief.historicalDisclaimerKey`), toggle buttons for the two `alternativeChoices` + `Clear preview` (`previewCase02DebriefChoice(null)`), and the badged `"HYPOTHETICAL PREVIEW — DOSSIER UNCHANGED"` card.
      - `Case02FtcResource`: renders `https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams` (`target="_blank"`, `rel="noopener noreferrer"`) separated from `debrief.fictionNoteKey`.
      - Write `p14-inline-simulator.test.ts` proving arbitrary simulator preview sequences never mutate `primaryChoice`, `$48,500` summary keys, `pillarReviews`, or `runId`.
    - Exit check: `npx vitest --run src/ui/case02/debrief/props/p14-inline-simulator.test.ts src/ui/selectors-only.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/8.2: add inline 19:14 simulator, FTC resource card and property 14`.
    - _Requirements: R14.1, R14.2, R14.3, R16.1, R16.2_

  - [x] 8.3 Build `1080 × 1920` Walnut-and-Brass PNG Rule Card (`exportCase02RuleCard`) and Property 15
    - ID: case-02-rewind-and-notebook/8.3
    - Covers: R15.1–R15.5, R17.3, R20.1, R21.1; design §6.2, Property 15, DD-7
    - Depends on: 7
    - Owns: `src/ui/case02/ruleCard/palette.ts`, `src/ui/case02/ruleCard/drawCase02Card.ts`, `src/ui/case02/ruleCard/exportCase02RuleCard.ts`, `src/ui/case02/ruleCard/contrast.test.ts`, `src/ui/case02/ruleCard/props/p15-case02-rule-card.test.ts`
    - Work:
      - Define `CASE02_RULE_CARD_PALETTE` (`#120d0a`, `#1b1410`, `#241b15`, `#b08a52`, `#d9b574`, `#f7efe0`, `#f5ecdc`, `#e6d7be`) and verify every text/surface pair achieves WCAG 2.1 contrast `>= 4.5:1` (`9.37:1–15.92:1`) in `contrast.test.ts`.
      - Implement `drawCase02Card` and `exportCase02RuleCard` reusing `layoutCard` (`>= 40 px` rule text) and bundled `ruleCardFont` (`PlusJakartaSans-Variable.ttf`), checking `getRunId() === capturedRunId` before draw and after `toBlob('image/png')`, and downloading `case-02-rule-card-en.png` / `case-02-rule-card-vi.png`.
      - Write `p15-case02-rule-card.test.ts` covering Vietnamese diacritics, grapheme-safe overlong word wrapping, `>= 40 px` font floor, and mid-flight `runId` discard.
    - Exit check: `npx vitest --run src/ui/case02/ruleCard/contrast.test.ts src/ui/case02/ruleCard/props/p15-case02-rule-card.test.ts` → pass; `npm run typecheck`, `npm run lint` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/8.3: implement 1080x1920 walnut-and-brass PNG rule card and property 15`.
    - _Requirements: R15.1, R15.2, R15.3, R15.4, R15.5, R17.3, R20.1, R21.1_

  - [x] 8.4 Assemble `Case02NotebookDebrief` (`src/ui/case02/Case02Debrief.tsx`) and component tests
    - ID: case-02-rewind-and-notebook/8.4
    - Covers: R12.1–R12.5, R13–R17, R19.1, R20.1, R20.2; design §6.1, §6.3
    - Depends on: 8.1, 8.2, 8.3, case-02-environment-art/1.6 (`MargaretEmilyPortraitArt.tsx`)
    - Owns: `src/ui/case02/debrief/Case02NotebookDebrief.tsx`, `src/ui/case02/debrief/Case02NotebookDebrief.test.tsx`, `src/ui/case02/debrief/case02-notebook-debrief.css`, `src/ui/case02/Case02Debrief.tsx`
    - Work:
      - Assemble `Case02NotebookDebrief` (focusing `#case02-debrief-heading` on mount, rendering `FountainPenInscription`, Margaret & Emily dialogue + `MargaretEmilyPortraitArt`, 3 summary rows, recorded `primaryChoice`, `Case02EpistemicReview`, `Case02Inline1914Simulator`, Walnut-and-Brass Rule Card download + `role="alert"` error fallback, `Case02FtcResource`, live `VI`/`EN` toggle, `Play Case #02 Again`, `Back to Case Board`, and `debrief === null` fallback).
      - Re-export/delegate from `src/ui/case02/Case02Debrief.tsx` so existing imports remain seamless.
    - Exit check: `npx vitest --run src/ui/case02/debrief/Case02NotebookDebrief.test.tsx src/ui/case02/Case02BoardDebrief.test.tsx src/ui/selectors-only.test.ts` → pass; `npm run typecheck`, `npm run lint`, `npm run build` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/8.4: assemble ACT4 The Notebook debrief screen`.
    - _Requirements: R12.1, R12.2, R12.3, R12.4, R12.5, R13.1, R14.1, R15.1, R16.1, R17.1, R17.2, R19.1, R20.1, R20.2_

- [x] 9. Wire Dual-Case Presentation & Audio in `src/app/` and Clean Up Legacy v1 `ACT3` Files (Integration)
  - [x] 9.1 Wire `case02Presentation.ts`, `compose.ts`, `App.tsx`, clean up v1 `Case02Act3.tsx`, and update integration tests
    - ID: case-02-rewind-and-notebook/9.1
    - Covers: R1.1–R1.5, R2.3, R2.5, R4.1, R11.2, R17.1–R17.5, R20.2, R21.1; design §7, H-4
    - Depends on: 5.3, 6.4, 8.4, case-02-the-other-end/3.1 (`case02.pressureWriter`), case-02-investigation-study/9.2 (`Case02GameLayers` with `<MargaretStudyRoom />`)
    - Owns: `src/app/case02Presentation.ts`, `src/app/case02Presentation.test.ts`, `src/app/compose.ts`, `src/app/App.tsx`, `src/ui/case02/Case02Act3.tsx` *(delete superseded v1 file)*, `src/app/case02.integration.test.tsx`, `src/app/case02RewindNotebook.integration.test.tsx`
    - Work:
      - Implement `src/app/case02Presentation.ts`: call-time browser `Clock` (`globalThis.performance.now`, `setTimeout`, `clearTimeout`), `case02Sound = createCase02SoundPort({ gate, clock })`, `worldSound = createCase02WorldSound(case02Sound)`, `case02ContractBundle = createCase02PresentationContract({ contract: case02Channel.presentationContract, pause: case02Channel.pause, pressure: case02PressureWriter })`, `case02Channel.onRunReset` cleanup hooks, and `createCase02PresentationController(...)`.
      - Extend `result.case02` in `src/app/compose.ts` with `{ contract, presentation, sound, worldSound }` (alongside `store`, `bridgeStore`, `channel`, `pressureWriter`) while keeping Case #01 `store`, `channel`, and `presentation` untouched.
      - Update `Case02GameLayers` in `src/app/App.tsx`: mount `Case02FlashbackScene` in `<Scene room={<MargaretStudyRoom />} />` during `ACT3`/`ACT4` (zero `<Canvas>` remount), keep `<EffectLayer store={bridgeStore} channel={channel} audio={result.audio.heartbeat} />`, mount `Case02Act3Screens` inside `Case02PresentationProvider` in `ACT3` (deleting superseded v1 `src/ui/case02/Case02Act3.tsx`), and mount `Case02NotebookDebrief` in `ACT4`.
      - Update `src/app/case02.integration.test.tsx` (`ACT3` steps using `vi.useFakeTimers()` across `4200 ms` `rewind`, `450 ms` `choices_ready`, and `1500 ms` `outcome.ready`) and write `src/app/case02RewindNotebook.integration.test.tsx` proving synchronous `ACT2 → ACT3` handoff, `PauseMenu` `pauseOpen` + `EffectLayer` `pressure` bridge, mid-rewind restart cancellation, `<html lang>` sync, zero `fetch` calls, and 100% Case #01 `store` non-interference.
    - Exit check: `npx vitest --run src/app/case02Presentation.test.ts src/app/case02.integration.test.tsx src/app/case02RewindNotebook.integration.test.tsx src/app/compose.test.ts src/app/App.test.tsx` → pass; unfiltered `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit `0`.
    - Handoff evidence: commit `case-02-rewind-and-notebook/9.1: wire case02 presentation, channel-backed contract, worldSound, flashback scene and notebook debrief`.
    - _Requirements: R1.1, R1.2, R1.3, R1.4, R1.5, R2.3, R2.5, R4.1, R11.2, R17.1, R17.2, R17.3, R17.4, R17.5, R20.2, R21.1_

- [x] 10. Checkpoint `C2N-M3` — Full Playable Case #02 Rewind & *The Notebook* Static Build
  - ID: case-02-rewind-and-notebook/10 · Depends on: 7, 8.1–8.4, 9.1 · Owns: no files.
  - Exit check: `npm run typecheck`, `npm run test`, `npm run lint`, and `npm run build` all exit `0` (`dist/index.html` emitted cleanly).

---

### `C2N-M4` — Strictly Headless Playwright E2E Journeys & Full Regression

- [x] 11. Build the headless Playwright acceptance suite in `tests/e2e/case-02-rewind-notebook.spec.ts`
  - [x] 11.1 Author full 3-branch POV (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`), *The Notebook*, simulator, and FTC E2E journeys
    - ID: case-02-rewind-and-notebook/11.1
    - Covers: R1, R3, R4, R6–R10, R12–R14, R16, R19, R21, R22.1–R22.3; design Testing Strategy §4
    - Depends on: 10, case-02-investigation-study/12.1 (`tests/e2e/helpers/virtualPointerLock.ts` & `playCase02ToAct3Handoff` in `tests/e2e/helpers/case02Journey.ts`)
    - Owns: `tests/e2e/case-02-rewind-notebook.spec.ts`
    - Work:
      - Use `installVirtualPointerLock(page)` (`page.addInitScript`) + `playCase02ToAct3Handoff(page)` + `page.clock.install()` + `recordNetwork(page)` strictly in `chromium-headless` (`headless: true` — zero `--headed` or OS cursor lock!).
      - Verify `Reconstruct` → `case02-rewind-screen` (`20:45 → 19:12`) → `BEAT_1` (`19:12` hijack + `$48,500` disclaimer) → `BEAT_2` (`19:13` two anchors) → `DECISION` (`19:14`) → all 3 `OUTCOME` branches (`data-attention="active"` for `CALL_POPUP`, `"eased"` for `BOOKMARKED_SUPPORT` and `CALL_EMILY`) → `ACT4` *The Notebook* (fountain-pen inscription, 3 summary rows, 4-Pillar Epistemic Review, inline `19:14` simulator preserving `primaryPovChoice`, FTC `target="_blank"` `noopener noreferrer`, zero `1280 × 720` horizontal overflow, zero cross-origin requests).
    - Exit check: `npm run build && npx playwright test tests/e2e/case-02-rewind-notebook.spec.ts` → pass in `chromium-headless`; `git grep -n waitForTimeout -- tests/e2e/case-02-rewind-notebook.spec.ts` → empty.
    - Handoff evidence: commit `case-02-rewind-and-notebook/11.1: add headless e2e journeys for rewind, 3 pov outcomes and notebook debrief`.
    - _Requirements: R1.1, R3.6, R3.7, R6.1, R7.1, R8.1, R9.1, R10.1, R12.1, R13.1, R14.1, R16.1, R19.1, R21.1, R22.1, R22.2, R22.3_

  - [x] 11.2 Extend `case-02-rewind-notebook.spec.ts` with choice-once, pause/restart cancellation, `EN ↔ VI`, `reduceEffects`, and `1080 × 1920` Rule Card PNG checks
    - ID: case-02-rewind-and-notebook/11.2
    - Covers: R5.2–R5.4, R9.2–R9.4, R15.1–R15.4, R17.1–R17.4, R18.1–R18.3, R20.1, R20.2, R22.1–R22.3; design Testing Strategy §4
    - Depends on: 11.1
    - Owns: `tests/e2e/case-02-rewind-notebook.spec.ts`
    - Work:
      - Add deterministic headless journeys verifying:
        1. **Choice-once & carryover guard:** clicking before `450 ms` `choices_ready` dispatches nothing; `Enter` on default heading focus dispatches nothing; double-clicking `CALL_EMILY` followed by clicking `CALL_POPUP` records `CALL_EMILY` once;
        2. **Pause-freeze & mid-rewind / mid-`ACT3` restart cancellation:** opening `PauseMenu` freezes `SpinClock` across `page.clock.runFor(2000)`; confirming `Play this case again` during `rewind` and advancing `page.clock` by `5000 ms` produces zero stale `ACT3` screens in `CASE_BRIEFING` or the fresh `ACT1` run;
        3. **Live `EN ↔ VI`, `reduceEffects`, PNG Rule Card, & `case_03` unlock:** switching `EN → VI` in `ACT3` `PauseMenu` and `VI → EN` on `ACT4` updates `<html lang>` and copy in place; downloading both `case-02-rule-card-en.png` and `case-02-rule-card-vi.png` yields valid `1080 × 1920` PNG binaries (verified via `pngHeader.ts`) with distinct bytes; `Back to Case Board` shows `case_03` as `'COMING_SOON'`.
    - Exit check: `npm run build && npx playwright test tests/e2e/case-02-rewind-notebook.spec.ts` → pass in `chromium-headless`; `git grep -n waitForTimeout -- tests/e2e/case-02-rewind-notebook.spec.ts` → empty.
    - Handoff evidence: commit `case-02-rewind-and-notebook/11.2: add choice-once, pause-restart, locale, reduce-effects and PNG rule card e2e checks`.
    - _Requirements: R5.2, R5.3, R5.4, R9.2, R9.3, R9.4, R15.1, R15.2, R15.3, R15.4, R17.1, R17.2, R17.3, R17.4, R18.1, R18.2, R18.3, R20.1, R20.2, R22.1, R22.2, R22.3_

- [x] 12. Final Checkpoint `C2N-M4` — Complete Case #02 Rewind & *The Notebook* Sign-Off
  - ID: case-02-rewind-and-notebook/12 · Depends on: 10, 11.1, 11.2 · Owns: no files.
  - Exit check:
    - `npm run typecheck` → exit `0`
    - `npm run test` → exit `0` (all Case #01 + Case #02 unit, boundary, contrast, and `@fast-check/vitest` property suites green)
    - `npm run lint` → exit `0`
    - `npm run build` → exit `0`
    - `npm run test:e2e` → exit `0` in `chromium-headless` (both Case #01 and Case #02 journeys green with zero OS mouse capture)

---

## Requirements & Properties Traceability Matrix

| Requirement / Property | Primary Implementation Tasks | Automated Verification Tasks |
|---|---|---|
| `R1` (`ACT2 → ACT3` synchronous handoff, zero `<Canvas>` remount) | `1.5`, `1.7`, `5.3`, `6.1`, `6.4`, `9.1` | `3.6`, `6.4`, `9.1`, `11.1` |
| `R2` (Plain-TS `src/presentation/case02/` & zero-`.run` selector discipline) | `1.1`, `1.2`, `1.5`, `1.6`, `1.7`, `9.1` | `1.8` (`P12`), `3.9` (`P9`), `9.1` |
| `R3` (`C2_SCARE_06` `20:45 → 19:12` tape-seek blackout rewind) | `1.1`, `1.3`, `1.4`, `1.7`, `5.2`, `5.3`, `6.1` | `3.1` (`P1`), `3.6` (`P6`), `3.7` (`P7`), `6.4`, `11.1` |
| `R4` (Pre-call study state & `CASE02_SEAT_FRAMINGS` `SEATED_EYE_HEIGHT = 1.18`) | `5.1`, `5.2`, `5.3` | `5.1` (`P10`), `5.2` (`P11`), `11.1` |
| `R5` (`ACT3` HUD, `pauseOpen` zero-drift freeze, focus restoration) | `1.3`, `1.7`, `5.1`, `5.3`, `6.1`, `6.4` | `3.2` (`P2`), `3.4` (`P4`), `6.4`, `11.2` |
| `R6` (Persistent `$48,500` disclaimer & zero-countdown pacing) | `1.1`, `1.3`, `1.6`, `6.2` | `3.1` (`P1`), `3.5` (`P5`), `6.4`, `11.1` |
| `R7` (`BEAT_1` `19:12` *Ohio Daily Digest* crimson fake lockup) | `1.1`, `2.1`, `6.2` | `3.8` (`P8`), `6.4`, `11.1` |
| `R8` (`BEAT_2` `19:13` Official Bookmark & Emily Contact anchors) | `1.1`, `6.2` | `6.4`, `11.1` |
| `R9` (`DECISION` `19:14` staged `Case02ChoiceGate` & `450 ms` `choices_ready`) | `1.1`, `1.6`, `6.3` | `3.5` (`P5`), `3.6` (`P6`), `6.4`, `11.2` |
| `R10` (`OUTCOME` 3 enactments & monotonic `alertMix` ease-down) | `1.7`, `5.2`, `6.3` | `3.9` (`P9`), `5.2` (`P11`), `6.4`, `11.1` |
| `R11` (Procedural WebAudio synthesizer in `src/app/case02Sound.ts`) | `1.1`, `2.1`, `9.1` | `2.1`, `3.4` (`P4`) |
| `R12` (`ACT4` *The Notebook*, fountain-pen inscription, 3 summary rows) | `1.1`, `1.7`, `8.1`, `8.4` | `8.4`, `11.1` |
| `R13` (4-Pillar Epistemic Review isolated from Case #01 scoring) | `8.1`, `8.4` | `8.1` (`P13`), `8.4`, `11.1` |
| `R14` (Inline read-only `19:14` simulator & archival divider) | `8.2`, `8.4` | `8.2` (`P14`), `8.4`, `11.1` |
| `R15` (`1080 × 1920` Walnut-and-Brass PNG Rule Card & WCAG contrast) | `8.3`, `8.4` | `8.3` (`P15` + `contrast.test.ts`), `11.2` |
| `R16` (Verified official FTC link & simulated-dossier separation) | `8.2`, `8.4` | `8.4`, `11.1` |
| `R17` (Replay, Case Board exit, synchronous `runId` stale cancellation) | `1.2`, `1.3`, `1.7`, `8.3`, `8.4`, `9.1` | `3.3` (`P3`), `8.3` (`P15`), `9.1`, `11.2` |
| `R18` (Strict `reduceEffects` compliance: `0` flashes, softened siren) | `1.4`, `2.1`, `5.2`, `5.3`, `6.1`, `8.1` | `3.7` (`P7`), `3.8` (`P8`), `6.4`, `11.2` |
| `R19` (`1280 × 720` readability, layer order, non-stereotyping copy) | `6.2`, `6.3`, `8.4` | `6.4`, `8.4`, `11.1` |
| `R20` (Live bilingual `EN`/`VI` parity & `<html lang>` sync) | `6.2`, `6.4`, `8.4`, `9.1` | `3.8` (`P8`), `8.4`, `9.1`, `11.2` |
| `R21` (Offline static build & zero runtime network calls) | `2.1`, `8.3`, `9.1` | `9.1`, `11.1`, `11.2` |
| `R22` (Headless Playwright E2E with `virtualPointerLock.ts` & `page.clock`) | `11.1`, `11.2` | `11.1`, `11.2`, `12` |
| `Property 1`–`Property 15` | `1.1`–`9.1` | `3.1`–`3.9` (`P1`–`P9`), `5.1` (`P10`), `5.2` (`P11`), `1.8` (`P12`), `8.1` (`P13`), `8.2` (`P14`), `8.3` (`P15`) |

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3", "1.4", "1.5", "1.6", "2.1"] },
    { "id": 2, "tasks": ["1.7", "3.2", "3.4", "3.7"] },
    { "id": 3, "tasks": ["1.8", "3.1", "3.3", "3.5", "3.6", "3.8", "3.9"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5.1", "5.2", "6.1"] },
    { "id": 6, "tasks": ["5.3", "6.2", "6.3"] },
    { "id": 7, "tasks": ["6.4"] },
    { "id": 8, "tasks": ["7"] },
    { "id": 9, "tasks": ["8.1", "8.2", "8.3"] },
    { "id": 10, "tasks": ["8.4"] },
    { "id": 11, "tasks": ["9.1"] },
    { "id": 12, "tasks": ["10"] },
    { "id": 13, "tasks": ["11.1"] },
    { "id": 14, "tasks": ["11.2"] },
    { "id": 15, "tasks": ["12"] }
  ]
}
```
