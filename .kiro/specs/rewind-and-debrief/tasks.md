# Implementation Plan: rewind-and-debrief

## Overview

This plan builds `src/presentation`, `src/world/flashback`, `src/ui/flashback`, `src/ui/debrief`, their wiring in `src/app` and the Playwright journeys in `tests/e2e/rewind-and-debrief`, in TypeScript, following the approved `design.md`. Work is grouped into two milestones, taken from the "Delivery milestones" table of `requirements.md`. Each ends at a checkpoint that is playable from START_MENU in the Static_Build:

- **RD-M1, the whole case, text first** (checkpoint 8, the "MVP story demo (IR-M3 + RD-M1)"): Reconstruct press → rewind (Room goes dark, switches to the Flashback_State at the Seat_View, lights up in Beat 1) → four Beats → Final_Choice A, B or C → Consequence text → debrief without the Rule Card → restart. In RD-M1 no ACT3 or ACT4 sound plays, the controller writes no `pressure`, no ringtone starts and no dedicated arrival animation runs.
- **RD-M2, Rule Card, animations and extended journeys** (checkpoint 15): the Web Audio port and cues, the held ringtone and the ACT3 `pressure` writes, the dedicated animations and their Reduce replacements, the three Consequence_Scenes, the PNG Rule Card and the journeys R22.3, R22.4, R22.5, R22.10 and R22.15.

RD-M1 and RD-M2 use one step schedule (`sequences.ts`, DD-7). RD-M2 adds only what rides on those steps.

### Conventions for every task

- **Base.** No task starts before the docs PR is merged on `main`: both room designs, the steering edit that adds `src/interaction` and `src/presentation`, and the task lists. A task's base is a `main` commit that contains that PR, every task in its **Depends on** and the investigation-room tasks it names.
- **Branch and worktree** (AGENTS.md): `git worktree add -b task/rewind-and-debrief-<id> ../kiroween-rewind-and-debrief-<id> <BASE>`, then `npm ci` in the worktree. One writer per branch. Edit only the paths in **Owns**; if another file must change, stop and report to the spec owner.
- **Depends on.** A bare ID is a task of this spec (`2.1` means `rewind-and-debrief/2.1`). Tasks of other specs are written in full (`investigation-room/2.1`). The Notes give the earliest-start condition that each cross-spec dependency imposes.
- **Integration tasks.** These shared files change only in a task marked **Integration**: `package.json`, `package-lock.json`, `tsconfig.json`, `src/app/**`, `src/main.tsx`, `index.html`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js`, `.github/workflows/ci.yml`, `src/locales/ui.vi.ts`, `src/locales/ui.en.ts`, `src/locales/ui.ts` (the `t()` helper) and the Commands table of `.kiro/steering/structure.md`. The UI key-id constants (`src/ui/uiKeys.ts`, `src/ui/flashback/uiKeys.ts`) and the UI locale test `src/ui/locale.test.ts` travel with the locale files. This spec has three Integration tasks: 3.1 (foundation: UI_Text_Keys), 6.1 (wiring) and 10.1 (RD-M2 audio). Each wave has at most one Integration task. **Integration tasks of the two specs never run at the same time.** The investigation-room Integration tasks are 1.1, 2.6, 4.1, 8.1, 11.1, 14.1 and 16.1. Window for 3.1: it starts after `investigation-room/11.1` has merged and merges before `investigation-room/14.1` starts, because both tasks own the UI locale files; `investigation-room/14.1` lists 3.1 in its Depends on and starts from a base that contains it. 3.1 is scheduled right after `investigation-room/11.1`, while investigation-room runs 12.1–12.8 and checkpoint 13; no later window is planned (the same rule is in the investigation-room Notes). Window for 6.1: it starts after `investigation-room/16.1` has merged; no later investigation-room Integration task exists. A component task that finds a missing UI_Text_Key or a config change stops and sends the key with its VI and EN wording (or the change) to the integrator, who lands it through an Integration task. `package.json` changes need the case-engine spec owner's sign-off (AGENTS.md); this spec plans none.
- **Files that stay with other specs.** No task edits `src/engine/**`, `src/cases/**`, `src/interaction/**`, the investigation-room modules in `src/world` and `src/ui` (`src/world/room/**`, `src/world/hooks.ts`, `src/world/cameraOwner.ts`, `src/ui/hooks.ts`, `src/ui/pause/**`, `src/ui/effects/**` and the like), `docs/story/**`, `tests/e2e/helpers/**` or `.kiro/specs/**`. The only exceptions are 3.2 (values only in `src/locales/vi.ts` and `src/locales/en.ts`, key sets unchanged) and the credits entries that 10.1 and 13.3 append to `src/world/assets/CREDITS.md`. A needed change goes to the owning spec owner as a blocking example.
- **Green** means `npm run typecheck`, `npm run test`, `npm run lint` and `npm run build` all exit 0. A journey is run as `npm run build`, then the listed `npm run test:e2e -- <file>` command, in the project that `investigation-room/2.6` chose.
- **Handoff note** (AGENTS.md), carried by the last commit of the task branch:

  ```text
  Task: rewind-and-debrief/<id>   Base: <sha>   Head: <sha>
  Files: <changed files, all inside Owns>
  Commands: <command> → <actual result>
  Try it: <steps to play it yourself>
  Open: <one remaining risk or question>
  ```

  Commit messages use `rewind-and-debrief/<id>: <behavior>`. Push `task/rewind-and-debrief-<id>`; do not merge into `main`. The integrator merges, runs the shared checks and updates the checkboxes in this file. A task stopped midway commits its partial work with `Last green: <sha>`, `Failing: <test or step>`, `Next: <action>`.
- **Presentation boundary.** Production files in `src/presentation` (not `*.test.ts`, not `__fixtures__/`, not `props/`) import only `src/engine` and `src/interaction/presentationContract.ts`. They use no React, Three, DOM, timer or clock global; time and audio arrive through the `Clock` and `AudioPort` ports. They never call `createPresentationContract` or `resetForNewRun`. The ESLint override for this folder already exists from `investigation-room/1.1`; task 1.8 adds the Vitest boundary test. Test files and fixtures may import across folders.
- **Property tests**: one file per property under `src/presentation/props/` (Property 10 under `src/world/flashback/props/`, Property 11 under `src/ui/debrief/ruleCard/props/`), `test.prop` from `@fast-check/vitest`, `numRuns` ≥ 100, `size: 'max'` for Action-sequence arbitraries, an explicit timeout for heavy `fc.modelRun` properties, tagged `// Feature: rewind-and-debrief, Property N: <title>`. Engine states come from `src/engine/__fixtures__/reach.ts` and `arbitraries.ts`.
- **Component tests** are `.test.tsx` files run in jsdom with Testing Library, through a real Engine_Store reached with `src/engine/__fixtures__/reach.ts` and the presentation harness `src/presentation/__fixtures__/harness.ts` (real contract, `FakeClock`, `FakeAudio`). React Three Fiber components are not rendered in jsdom (no WebGL): their rules live in pure modules tested in node, and their rendering is proven by the journeys.
- **Text and markers.** Every player-facing string comes through `t(language, key, vars)` from a UI_Text_Key or a Selector Text_Key (R20.1); the only literal text is the `HH:MM` of the spin clock. DOM markers (`data-testid`, `data-*`) are observation-only: journeys read them and never set one to drive the Game. Evidence_Text elements carry `data-evidence`. The markers this spec adds: `data-testid="act3-screen"` with `data-screen` (`rewind`, `beat`, `consequence`), `data-beat` (`1`–`4`) and `data-step-kind`, `data-step-index`, `data-step-status` (task 4.5); `data-testid="phone-action"` with `data-phone-action` (4.3); `data-testid="continue"` (4.1); `data-testid="debrief-screen"` (5.3); `data-shake="on" | "off"` on the canvas element (11.2). Journeys use keyboard and mouse only and never touch the Engine_Store (R22.1).
- **No fixed waits.** Journeys wait on visible state (an element, a text, a control becoming enabled or disabled, a download, a page URL) or advance the page's fake clock with `page.clock` (R22.13).
- **Optional (`*`)** marks property tests that may be skipped to reach a checkpoint (1.16, 1.17, 2.4); do them before the spec closes. Every other task is required, including the journeys and the fake-clock and fake-audio tests that the requirements name as milestone exit checks.

## Tasks

### RD-M1 — The whole case, text first

Order inside RD-M1: the presentation core first (task 1); then the pure World modules and the text, which need only pure code (tasks 2 and 3); then the ACT3 screens and the debrief screens (tasks 4 and 5); then the wiring (6); then the journeys (7); then the checkpoint (8). In RD-M1 the controller runs with a silent `AudioPort`, writes no `pressure` and starts no ringtone.

- [ ] 1. Build the presentation core in `src/presentation`
  - Parallel: 1.1 runs first. After it, 1.2, 1.3, 1.4, 1.5 and 1.6 own disjoint files and run in parallel (wave 1). 1.7 needs 1.2, 1.3, 1.5 and 1.6. After 1.7, the boundary test 1.8 and the property tests 1.9–1.15 each own one file and run in parallel; 1.10 only needs 1.2 and runs earlier; 1.17 only needs 1.4.
  - [x] 1.1 Define the ports, the sequence table and the test fakes
    - ID: rewind-and-debrief/1.1
    - Covers: R3.3, R9.2, R12.3; design "Ports (`ports.ts`)", "Sequence data (`sequences.ts`)", "Fakes", DD-1, DD-7, DD-9
    - Depends on: investigation-room/1.1, investigation-room/2.1
    - Owns: `src/presentation/ports.ts`, `src/presentation/sequences.ts`, `src/presentation/sequences.test.ts`, `src/presentation/__fixtures__/FakeClock.ts`, `src/presentation/__fixtures__/FakeAudio.ts`, `src/presentation/__fixtures__/DroppingStore.ts`, `src/presentation/__fixtures__/fakes.test.ts`
    - Work:
      - `ports.ts` holds `TimerHandle`, `Clock`, `CueId` (the seven ids; no heartbeat), `SoundHandle` and `AudioPort` exactly as in the design, and `createSilentAudioPort()`: its handles do nothing and `positionMs` stays 0. `src/app` passes this port in RD-M1 (6.1).
      - `sequences.ts` imports `SequenceKind` from `src/interaction/presentationContract.ts` and exports the six sequences with the offsets of the design table (`rewind` 4000 ms: `cut` 0, `noise` 300, `breath` 1000, `switch` 1600, `relight` 2800, `done` 4000; `beat1Result`: `result` 0, `explanation` 900; `beat2`: `g1` 400, `g2` 1400, `g3` 2400, `g4` 3400, `explanation` 4400; `beat3`: `intro` 0, `frozen` 2200, `gone` 4000, `explanation` 5200; `beat4`: `enter` 0, `officer` 600, `follow1` 2200, `follow2` 3800, `call` 5400, `settled` 6000; `consequence`: `scene` 0, `settled` 1500). The cue attachments follow the "What it drives" column: `rewindCassette` at `cut`, `heavyBreathing` at `breath`, `ting` at `result`, `messagePing` and `phoneVibrate` at each group message and each officer message, `frozenThud` at `frozen`, `ringtone` with `loop: true` and `stopAt: 'never'` at `call`. It also exports `GROUP_MESSAGE_COUNT` (4), `FOLLOWUP_MESSAGE_COUNT` (2), `REWIND_MS` (4000) and the kind order `rewind < beat1Result < beat2 < beat3 < beat4 < consequence`. If the kinds in `SequenceKind` differ from these six names, stop and report to the spec owner.
      - Fixtures: `FakeClock` (manual `advance(ms)`; timers fire in due-time order, ties in insertion order; `now()`), `FakeAudio` (handles whose `positionMs` advances with the `FakeClock` only while resumed, and a call log of play, pause, resume and stop), `DroppingStore` (wraps a real `EngineStore` and drops `CHOOSE`).
    - Exit check: `npx vitest --run src/presentation/sequences.test.ts src/presentation/__fixtures__/fakes.test.ts` → pass (offsets non-decreasing in every sequence; `rewind` total within 2000–6000 ms; the count-sync test: the `g` steps number `GROUP_MESSAGE_COUNT` = 4 and the `follow` steps number `FOLLOWUP_MESSAGE_COUNT` = 2; Beat 4 item order `officer` < `follow1` < `follow2` < `call` < `settled`; `FakeClock` tie order and timer order; `FakeAudio` position advances only while resumed; `DroppingStore` drops `CHOOSE` and passes other Actions); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.1: ports, sequence table and test fakes`. Note fields: Task rewind-and-debrief/1.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: the cue-to-step assignment chosen where the design table is silent.
    - _Requirements: 3.3, 9.2, 12.3_

  - [x] 1.2 Build the sequencer
    - ID: rewind-and-debrief/1.2
    - Covers: R5.3, R9.11, R9.14, R17.2, R22.12; design "Sequencer (`sequencer.ts`)", "Time model", "Error Handling" (audio failure, late and early timers), DD-1
    - Depends on: 1.1
    - Owns: `src/presentation/sequencer.ts`, `src/presentation/sequencer.test.ts`
    - Work:
      - `createSequencer({ def, runId, isCurrentRun, clock, audio, onStep })` with the design's rules: a step is reached at most once and `reached` only increases; a timer callback first checks `isCurrentRun(runId)` and its own cancelled flag and returns with no output if either fails; one timer for the next due step; when it fires it reaches every step with `atMs <= elapsed`; an early fire reschedules the remainder; `pause()` cancels the timer, folds running time into `elapsed` and pauses every live `SoundHandle`; `resume()` reschedules the remaining time and resumes the same handles, starting no cue again; `cancel()` stops timers and every handle, loops included; a step's cues start exactly when it is reached; an error thrown by `audio.play` is caught, the cue is skipped and the schedule goes on; a duplicate `start()` does nothing; `elapsedMs()` is frozen while held.
      - Loops marked `stopAt: 'never'` outlive the sequence. The sequencer exposes their live handles after the sequence ends through a small accessor (the name is the implementer's choice, recorded in the handoff note) so that the controller can take them over in 9.1. RD-M1 never calls it.
    - Exit check: `npx vitest --run src/presentation/sequencer.test.ts` → pass with `FakeClock` and `FakeAudio` (steps in order and once; a late timer reaches every due step; an early timer reaches none; pause then resume continues with the remaining time; no step while held; a stale run produces no step, no cue and no `onStep`; `cancel` stops every handle including a loop; a throwing `play` does not block the step; a duplicate `start` is ignored); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.2: sequencer`. Note fields: Task rewind-and-debrief/1.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: the name of the loop-handle accessor.
    - _Requirements: 5.3, 9.11, 9.14, 17.2, 22.12_

  - [x] 1.3 Build the progress helper and the screen router
    - ID: rewind-and-debrief/1.3
    - Covers: R1.5, R2.2, R3.4, R3.5, R9.10; design "Pure helpers" (`progress.ts`), "Router", "Screens gated by progress", DD-2, DD-13
    - Depends on: 1.1
    - Owns: `src/presentation/progress.ts`, `src/presentation/progress.test.ts`, `src/presentation/router.ts`, `src/presentation/router.test.ts`
    - Work:
      - `progress.ts`: `progressOf(kind, ref)` returns `{ reached, done }` for the effective `StepRef` (`ref ?? adoptedStepFor(state)` is applied by the caller). A kind earlier than the ref's kind is complete, a later kind has not started, the same kind uses the ref.
      - `router.ts`: `readStep(state, contract)` returns `contract.getStep(getRunIdentity(state))` while `getPhase` is ACT3 and `null` otherwise. `act3ScreenFor(state, ref)` returns exactly one of `{ kind: 'rewind' }`, `{ kind: 'beat', beat: 1..4 }`, `{ kind: 'consequence' }`: the rewind screen only for a `rewind` ref that is running or held; otherwise `getConsequence` non-null gives the consequence, `getFinalChoice` non-null with `getConsequence` null gives Beat 4 (the Case_Data-mismatch guard), else `getBeat`. `adoptedStepFor(state)` returns the `done` ref of the shown screen's sequence (`rewind` for Beat 1 before Confirm, `beat1Result` after it, then `beat2`, `beat3`, `beat4`, `consequence`). `act3ScreenFor(state, null)` equals `act3ScreenFor(state, adoptedStepFor(state))` and is never the rewind screen.
    - Exit check: `npx vitest --run src/presentation/progress.test.ts src/presentation/router.test.ts` → pass with Engine states from `src/engine/__fixtures__/reach.ts` (every screen: Beat 1 before and after Confirm, Beats 2–4, Consequence; `null` ref never gives the rewind screen; `readStep` is `null` outside ACT3 and for a ref tagged with another Run; the mismatch guard; kind ordering in `progressOf`); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.3: progress helper and screen router`. Note fields: Task rewind-and-debrief/1.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: none expected.
    - _Requirements: 1.5, 2.2, 3.4, 3.5, 9.10_

  - [x] 1.4 Build the spin-clock helper and the effect catalogue
    - ID: rewind-and-debrief/1.4
    - Covers: R18.1, R18.5, R18.7; design "Pure helpers" (`rewindClock.ts`, `effects.ts`), "Fixed data" (effect catalogue), DD-9, DD-10
    - Depends on: 1.1
    - Owns: `src/presentation/rewindClock.ts`, `src/presentation/rewindClock.test.ts`, `src/presentation/effects.ts`, `src/presentation/effects.test.ts`
    - Work:
      - `rewindClock.ts`: `spinClockLabel(elapsedMs, reduce)` returns `HH:MM` for `0 <= elapsed < 3400` and `null` otherwise. Full: `minutes = 1420 - floor(e / 20)`. Reduced: `minutes = 1420 - floor(e / 334) * 17`. Time zero gives `23:40`. In RD-M1 the ACT3 HUD uses it only as `spinClockLabel(0, reduce)` while the rewind runs (4.1); the spin itself is 12.1.
      - `effects.ts`: the catalogue with a `full` and a `reduced` variant per effect and each effect's flash times in ms within its sequence: the design's six (rewind light cut, VHS noise, spin clock, Beat 1 flash, Beat 3 shake, phone vibration) plus `messageArrival` (Beats 2–4 item arrival motion) and `consequenceScene`, both with no flash times, so that every RD-M2 effect has one switch. `variantOf(effectId, reduceEffects)` returns the variant. A variant carries timing and look only: no sound field, so sounds never depend on Reduce effects (R18.5). Each effect's trigger step is one value shared by both variants (R18.1). A helper `maxFlashesInAnyOneSecond(times)` backs the flash-limit test.
    - Exit check: `npx vitest --run src/presentation/rewindClock.test.ts src/presentation/effects.test.ts` → pass (`23:40` at 0; every label valid `HH:MM`; `null` from 3400; no catalogue effect has more than three flash times in any one-second window; `full` and `reduced` share the trigger step; no variant has a sound field); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.4: spin-clock helper and effect catalogue`. Note fields: Task rewind-and-debrief/1.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: none expected.
    - _Requirements: 18.1, 18.5, 18.7_

  - [x] 1.5 Build the Beat 4 reporter and the Beat 4 state
    - ID: rewind-and-debrief/1.5
    - Covers: R9.5, R9.6, R9.14, R17.3; design "Beat 4 reporter (`beat4Reporter.ts`)", "Beat 4 states (`beat4State.ts`)", DD-4, DD-14
    - Depends on: 1.1
    - Owns: `src/presentation/beat4Reporter.ts`, `src/presentation/beat4Reporter.test.ts`, `src/presentation/beat4State.ts`, `src/presentation/beat4State.test.ts`
    - Work: `shouldReport(trigger, ctx)` with `ReportContext` and `ReportTrigger` (`settled`, `adopted`, `pauseClosed`, `confirmationCancelled`) as in the design: true only when `sequenceRunId === currentRunId`, `beat === 4`, `sequenceComplete`, `!presented` and `!restartConfirmationVisible`. `beat4StateOf(state, ref)` returns `'running'` (Beat 4 with a `beat4` ref that is running or held), `'done'` (Beat 4 with a `done` ref or no ref), `'chosen'` (ACT3 with `getFinalChoice` non-null) or `null`.
    - Exit check: `npx vitest --run src/presentation/beat4Reporter.test.ts src/presentation/beat4State.test.ts` → pass (a truth-table example per trigger and per failed condition; `presented` true always gives false; each `beat4StateOf` result with Engine states from `reach.ts`); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.5: beat 4 reporter and state`. Note fields: Task rewind-and-debrief/1.5, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: none expected.
    - _Requirements: 9.5, 9.6, 9.14, 17.3_

  - [x] 1.6 Build the choice gate
    - ID: rewind-and-debrief/1.6
    - Covers: R2.4, R10.2, R10.3, R10.4, R10.7, R10.11, R12.2; design "Choice gate (`choiceGate.ts`)", "Error Handling" (not-recorded choose), DD-5, DD-15
    - Depends on: 1.1
    - Owns: `src/presentation/choiceGate.ts`, `src/presentation/choiceGate.test.ts`
    - Work: `createChoiceGate({ store, contract, beat4RunId, syncRun })` returns the `ChoiceGate` of the design (`activate`, `subscribe`, `getSnapshot` with a stable object between changes). `beat4RunId` and `syncRun` are callbacks that the controller supplies in 1.7. `activate` runs `syncRun()`, applies the refusal order of the design (`repeat`, `multiClick`, `inFlight`, `notEnabled`, `alreadyChosen`, `paused`, `restartConfirmation`, `otherRun`, `unlisted`) with no dispatch, sets the in-flight lock and notifies, dispatches `choose(phoneAction)`, then reads `getFinalChoice`: recorded keeps the lock for the Run and returns `recorded`; not recorded releases it and returns `notRecorded`. The Engine owns which choice counts; the gate holds no mapping from `phoneAction` to a choice.
    - Exit check: `npx vitest --run src/presentation/choiceGate.test.ts` → pass (one example per refusal reason with nothing dispatched; a recorded choice through the real store; with `DroppingStore` an accepted activation returns `notRecorded`, exactly one `choose` reached the store, `inFlight` is false, a following `repeat` key and a `detail` 2 click dispatch nothing and a new single click dispatches exactly one more `choose`; `activate` called from inside the dispatch by a store listener is refused with `inFlight`); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.6: choice gate`. Note fields: Task rewind-and-debrief/1.6, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 2.4, 10.2, 10.3, 10.4, 10.7, 10.11, 12.2_

  - [x] 1.7 Build the presentation controller and the test harness (RD-M1 behavior)
    - ID: rewind-and-debrief/1.7
    - Covers: R1.2, R1.5, R2.5, R2.6, R3.3, R3.6, R5.3, R9.5, R9.6, R9.10, R9.11, R9.14, R9.15, R12.3, R17.1, R17.2, R17.3, R17.4, R22.12; design "Controller (`controller.ts`)" items 1–5 and 7–9, "Presentation_Contract (imported, not defined here)", "Time model", "Fakes" (harness), DD-2, DD-3, DD-12, DD-13
    - Depends on: 1.2, 1.3, 1.5, 1.6
    - Owns: `src/presentation/controller.ts`, `src/presentation/controller.test.ts`, `src/presentation/controllerBeat4.test.ts`, `src/presentation/__fixtures__/harness.ts`
    - Work:
      - `createPresentationController({ store, contract, pause, pressure, step, clock, audio })` with no `ContractReset` argument. It subscribes to the store (state and events) and to the contract (`pauseOpen`); every entry point first calls `syncRun()`. Items: (1) run change cancels sequencers, timers and sounds, clears the in-flight lock, the Beat 4 Run, the report bookkeeping and the played `EventId`s, sets `presentationClock` to none, writes nothing to the contract; (2) the rewind starts only on `SCARE_05` with `id.runId === getRunIdentity`, an `EventId` not yet played and `getPhase` ACT3; (3) `beat1Result`, `beat2`, `beat3`, `beat4` and `consequence` start on their Selector triggers and write `{ kind, index: -1, status: 'running' }` at once; starting `beat4` records the Beat 4 Run; (4) adoption only at creation over ACT3 with no `presentationStep`: write `adoptedStepFor(state)`, start no sequencer, play no sound, and in Beat 4 without a Final_Choice record the Beat 4 Run and send the one `reportBeat4Presented()` when `enabled` and `getRestartConfirmation` are false; (5) pause holds the running sequencer and `presentationClock` and resumes them from the held step; (7) every reached step, hold, resume and sequence end is mirrored to `step.set(runId, ref)` only while `getPhase` is ACT3; (8) the report decision of 1.5 with the four triggers; (9) `beat4StateOf` of 1.5. Expose `choiceGate`, `presentationClock`, `pause` (the handle passed in, unchanged) and `dispose()`.
      - Outside this task (9.1): item 6, that is, every `pressure` write, the ringtone, and taking over the loop handles. In RD-M1 the controller accepts `pressure` and never calls it.
      - `__fixtures__/harness.ts` builds a real Engine store at ACT2, ACT3 or Beat 4 with `reach.ts`, the real `createPresentationContract()` bundle from `src/interaction`, a test-only store listener that calls the bundle's `reset.resetForNewRun(newRunId)` on a Run change as the Interaction_Channel does (subscribed before or after the controller as the test chooses), `FakeClock`, `FakeAudio`, and helpers `advance(ms)`, `reconstruct()`, `remount()` (drop and recreate the screens' subscriptions over the same controller) and `restart()`.
    - Exit check: `npx vitest --run src/presentation/controller.test.ts src/presentation/controllerBeat4.test.ts` → pass with `FakeClock` and `FakeAudio` (the rewind starts once per newly delivered `SCARE_05` of the current Run, a duplicate id and another `runId` are dropped, it lasts within 2–6 s and ends `done`; no replay after a remount; each Beat sequence starts on its trigger; adoption writes the done ref, starts no sequencer and plays no sound; a Run change cancels everything in either listener order and a held sequence is discarded, not resumed; pause freezes `presentationClock` and resume continues from the held step; no `step` write outside ACT3; Beat 4 order, one report at `settled`, retry on pause close and on confirmation cancel while `enabled` is false, no report after a remount, a Language change or the Engine recording it; no step, report or cue after a Restart however far the clock advances); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.7: presentation controller and harness`. Note fields: Task rewind-and-debrief/1.7, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: how the harness exposes a remount.
    - _Requirements: 1.2, 1.5, 2.5, 2.6, 3.3, 3.6, 5.3, 9.5, 9.6, 9.10, 9.11, 9.14, 9.15, 12.3, 17.1, 17.2, 17.3, 17.4, 22.12_

  - [x] 1.8 Write the presentation boundary test
    - ID: rewind-and-debrief/1.8
    - Covers: R2.1; design "Layers and imports", "Testing Strategy" (boundary test), DD-12
    - Depends on: 1.7
    - Owns: `src/presentation/boundary.test.ts`
    - Work: a node test in the style of `src/engine/boundary.test.ts` that reads the production files of `src/presentation` (excluding `*.test.ts`, `__fixtures__/` and `props/`) and checks: imports only from `src/engine` and `src/interaction/presentationContract.ts` (no other file of `src/interaction`, no React or Three, none of `src/world`, `src/ui`, `src/app`, `src/cases`, `src/locales`); none of the restricted globals (`window`, `document`, `setTimeout`, `requestAnimationFrame`, `performance`, `Date.now`, `Math.random`); no call of `createPresentationContract` or `resetForNewRun`.
    - Exit check: `npx vitest --run src/presentation/boundary.test.ts` → pass; a temporary `import 'react'` or `setTimeout(` added to `controller.ts` makes it fail (then revert); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.8: presentation boundary test`. Note fields: Task rewind-and-debrief/1.8, Base/Head shas, Files = Owns, Commands → actual results, Try it: add a forbidden import locally and rerun (expect failure, then revert), Open: none expected.
    - _Requirements: 2.1_

  - [x] 1.9 Write Property 1: a sequence never replays a step
    - ID: rewind-and-debrief/1.9
    - Covers: R3.6, R9.11, R9.14; design "Property 1"
    - Depends on: 1.7
    - Owns: `src/presentation/props/p01-no-replay.test.ts`
    - Work: for any sequence, run and interleaving of clock advances, pauses, resumes, duplicate `start` calls and duplicate `SCARE_05` deliveries of the same `EventId`, each step is reached at most once, in index order, and `reached` never decreases. Tag `// Feature: rewind-and-debrief, Property 1: A sequence never replays a step`.
    - Exit check: `npx vitest --run src/presentation/props/p01-no-replay.test.ts` → pass with ≥ 100 runs; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.9: property 1 no replay`. Note fields: Task rewind-and-debrief/1.9, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 3.6, 9.11, 9.14_

  - [x] 1.10 Write Property 2: pause does not change what is reached
    - ID: rewind-and-debrief/1.10
    - Covers: R5.3, R9.11; design "Property 2"
    - Depends on: 1.2
    - Owns: `src/presentation/props/p02-pause-equivalence.test.ts`
    - Work: for any sequence definition and any total running time T, the steps reached after T ms of running time are the same whatever the number, position and length of the pauses inserted, and no step is reached while the sequence is held. Tag `// Feature: rewind-and-debrief, Property 2: Pause does not change what is reached`.
    - Exit check: `npx vitest --run src/presentation/props/p02-pause-equivalence.test.ts` → pass with ≥ 100 runs; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.10: property 2 pause equivalence`. Note fields: Task rewind-and-debrief/1.10, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 5.3, 9.11_

  - [x] 1.11 Write Property 3: nothing from a previous run fires
    - ID: rewind-and-debrief/1.11
    - Covers: R9.15, R17.1, R17.2, R17.3, R17.4; design "Property 3"
    - Depends on: 1.7
    - Owns: `src/presentation/props/p03-no-stale-run.test.ts`
    - Work: for any interleaving of clock advances, pauses, resumes and a restart that changes the Run_Identity, once the run has changed no step callback, `reportBeat4Presented` dispatch, contract write tagged with the old run or audio `play` call from a sequence of the old run occurs, however far the clock advances, whether the restart arrives while running or while held. Tag `// Feature: rewind-and-debrief, Property 3: Nothing from a previous run fires`.
    - Exit check: `npx vitest --run src/presentation/props/p03-no-stale-run.test.ts` → pass with ≥ 100 runs; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.11: property 3 no stale run`. Note fields: Task rewind-and-debrief/1.11, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 9.15, 17.1, 17.2, 17.3, 17.4_

  - [x] 1.12 Write Property 5: Beat 4 is reported only at the right moments
    - ID: rewind-and-debrief/1.12
    - Covers: R9.5, R9.6, R9.14, R17.3; design "Property 5"
    - Depends on: 1.7
    - Owns: `src/presentation/props/p05-beat4-report.test.ts`
    - Work: against the real Engine store at Beat 4, for any interleaving of clock advances, pause open and close, Restart_Confirmation open and cancel, remounts, Language changes and a restart, and for a controller created before Beat 4 or over a Beat 4 state with no `presentationStep`: `reportBeat4Presented` is dispatched only when the Beat 4 Run equals `getRunIdentity`, `getBeat` is 4, `settled` has been reached or Beat 4 was adopted as done, `getPhoneActions().enabled` is false and `getRestartConfirmation` is false; never before `settled` in a played sequence; never by a remount; at most one plus the number of pause-close and confirmation-cancel events after `settled` (or the adoption) while the Engine had not recorded it; none once `enabled` is true. Heavy `fc.modelRun` property with an explicit timeout. Tag `// Feature: rewind-and-debrief, Property 5: Beat 4 is reported only at the right moments`.
    - Exit check: `npx vitest --run src/presentation/props/p05-beat4-report.test.ts` → pass with ≥ 100 runs; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.12: property 5 beat 4 report`. Note fields: Task rewind-and-debrief/1.12, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: the timeout chosen.
    - _Requirements: 9.5, 9.6, 9.14, 17.3_

  - [x] 1.13 Write Property 6: at most one choice per run
    - ID: rewind-and-debrief/1.13
    - Covers: R10.2, R10.3, R10.4, R10.7, R10.11, R12.2; design "Property 6"
    - Depends on: 1.7
    - Owns: `src/presentation/props/p06-one-choice.test.ts`
    - Work: against the real Engine store, for any sequence of activation attempts on the three Phone_Actions (clicks with any `detail`, key activations with and without `repeat`), enabled-state changes, pause and confirmation open and close, Language changes, remounts, clock advances and Run changes: `activate` dispatches `choose` only when every R10.4 precondition holds and no lock is held; at most one `choose` per Run and per attempt; nothing but an attempt dispatches `choose`; the recorded Final_Choice maps from the first dispatched `choose`; whenever `activate` returns, the lock is held exactly when a Final_Choice is recorded in the current Run. Tag `// Feature: rewind-and-debrief, Property 6: At most one choice per run`.
    - Exit check: `npx vitest --run src/presentation/props/p06-one-choice.test.ts` → pass with ≥ 100 runs; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.13: property 6 one choice`. Note fields: Task rewind-and-debrief/1.13, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 10.2, 10.3, 10.4, 10.7, 10.11, 12.2_

  - [x] 1.14 Write Property 7: screens depend on state and progress, not on history
    - ID: rewind-and-debrief/1.14
    - Covers: R1.1, R1.5, R9.10; design "Property 7"
    - Depends on: 1.7
    - Owns: `src/presentation/props/p07-screen-from-state.test.ts`
    - Work: for any Engine state reached by legal play in ACT3 and any `StepRef` or none: `act3ScreenFor` returns exactly one screen; the rewind screen only for a running or held `rewind` ref; otherwise its kind agrees with `getBeat`, `getConsequence` and `getFinalChoice`; `act3ScreenFor(state, null)` equals `act3ScreenFor(state, adoptedStepFor(state))`, is never the rewind screen and shows every item; a Beat panel never shows an item whose step has not been reached; a remount over the same controller, or a controller created late over the same state, yields the same screen and items with no rewind, no arrival step, no sound and no report in Beat 4 with `enabled` true. Tag `// Feature: rewind-and-debrief, Property 7: Screens depend on state and progress, not on history`.
    - Exit check: `npx vitest --run src/presentation/props/p07-screen-from-state.test.ts` → pass with ≥ 100 runs; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.14: property 7 screen from state`. Note fields: Task rewind-and-debrief/1.14, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 1.1, 1.5, 9.10_

  - [x] 1.15 Write Property 12: stale contract values read as new-Run values (RD-M1 clauses)
    - ID: rewind-and-debrief/1.15
    - Covers: R2.5, R17.1; design "Property 12"
    - Depends on: 1.7
    - Owns: `src/presentation/props/p12-stale-contract.test.ts`
    - Work: against the real Engine store and the real contract from the harness, with Run changes at any point and the channel's reset listener subscribed before or after the controller: every `presentationStep` value the controller writes is tagged with the Run current at the write and is written only while `getPhase` is ACT3; none is written in the listener round of a Run change or of the Action that takes the Run out of ACT3; after each processed Action `getStep(getRunIdentity())` returns `null` unless the stored tag equals the current Run, whichever listener ran first; `readStep` returns `null` outside ACT3. The `pressure` clauses of the design's Property 12 are added in 9.2, because the RD-M1 controller writes no `pressure`. Tag `// Feature: rewind-and-debrief, Property 12: Stale contract values read as new-Run values`.
    - Exit check: `npx vitest --run src/presentation/props/p12-stale-contract.test.ts` → pass with ≥ 100 runs; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.15: property 12 stale contract values (step clauses)`. Note fields: Task rewind-and-debrief/1.15, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 2.5, 17.1_

  - [ ]* 1.16 Write Property 8: preferences change appearance, not progress
    - ID: rewind-and-debrief/1.16
    - Covers: R18.1, R18.5, R18.6, R20.2; design "Property 8"
    - Depends on: 1.4, 1.7
    - Owns: `src/presentation/props/p08-preferences.test.ts`
    - Work: for any state in ACT3 or ACT4 and any `setLanguage` or `setReduceEffects` Action, the controller's progress (step reached, status, `presentationClock` time, Beat 4 state, in-flight lock, report count, scheduled timers, audio calls) is identical before and after, and the catalogue returns the same trigger step and moment for `full` and `reduced`. Tag `// Feature: rewind-and-debrief, Property 8: Preferences change appearance, not progress`.
    - Exit check: `npx vitest --run src/presentation/props/p08-preferences.test.ts` → pass with ≥ 100 runs; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.16: property 8 preferences`. Note fields: Task rewind-and-debrief/1.16, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 18.1, 18.5, 18.6, 20.2_

  - [ ]* 1.17 Write Property 9: the spinning clock only counts down
    - ID: rewind-and-debrief/1.17
    - Covers: R18.1; design "Property 9"
    - Depends on: 1.4
    - Owns: `src/presentation/props/p09-spin-clock.test.ts`
    - Work: for any elapsed time in the spin interval `spinClockLabel` returns a valid `HH:MM`, the value at time zero is `23:40`, later times never give a later clock value, with Reduce effects on the label changes at most three times in any one-second window, and at and after 3400 ms it returns `null`. The design tags this property with R3.7 and R18.2, which are in the RD-M2 row of the requirements; this task tests only the pure function, and 12.1 delivers the player-visible spin and its Reduce variant. Tag `// Feature: rewind-and-debrief, Property 9: The spinning clock only counts down`.
    - Exit check: `npx vitest --run src/presentation/props/p09-spin-clock.test.ts` → pass with ≥ 100 runs; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/1.17: property 9 spin clock`. Note fields: Task rewind-and-debrief/1.17, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 18.1_

- [ ] 2. Build the Flashback_State in `src/world/flashback`
  - Parallel: 2.1 runs first (after 1.3). 2.2 and 2.4 own disjoint files and both need only 2.1, so they run in parallel. 2.3 needs 2.1, 2.2 and 1.7. Task 2 owns no file that task 1 or tasks 3–5 own.
  - [x] 2.1 Build the pure Room look and the Seat_View framings
    - ID: rewind-and-debrief/2.1
    - Covers: R1.5, R2.3, R3.2, R4.1, R4.2, R4.3, R4.4, R4.5, R4.6, R4.8, R17.5; design "`src/world/flashback`" (`roomLook.ts`, `seatFraming.ts`), "Present props and the switch", DD-17
    - Depends on: 1.3, investigation-room/2.3
    - Owns: `src/world/flashback/roomLook.ts`, `src/world/flashback/roomLook.test.ts`, `src/world/flashback/seatFraming.ts`, `src/world/flashback/seatFraming.test.ts`
    - Work:
      - `roomLook.ts`: the `RoomLook` type and `roomLookFor({ phase, beat, outcome, rewindStep, beat3Step })`, a pure total function with the rules of the design: ACT1 and ACT2 give the Present variant with `lights: 'present'`, `laptop: 'redText'`, `phone: 'faceDownShelf'`; ACT3 before the rewind `switch` step gives the Present variant with `lights: 'dark'` from `cut` on; from `switch` on the Flashback variant (passbook intact, chair in front of the Desk, no aftermath prop, `phone: 'onDeskIdle'`, `rain: 'heavy'`); lights `dark` from `cut` to `relight`, `warmDim` with `greenProfit` in Beats 1 and 2 and Beat 3 before `frozen`, `coldRed` with `redFrozen` from Beat 3 `frozen` through Beat 4 and the Consequence; the neutral outcome gives `phone: 'screenOff'`; ACT4 gives `framing: 'consequence'` and no interactive prop. It also exports `scenePlanFor(look, rewindStep)`, the pure table of "Present props and the switch": `{ present: { visible, lighting } | null, flashback: boolean }` (`visible: true, lighting: 'present'` until `cut`, `lighting: 'dark'` from `cut` until `switch`, `visible: false` and `flashback: true` from `switch`).
      - `seatFraming.ts`: six framings keyed by `RoomLook.framing` (`spawn`, `beat1`, `beat2`, `beat3`, `beat4`, `consequence`), as offsets from `DESK_ANCHOR` (`src/world/room/layout.ts`), eye height 1.2 m seated, looking at the laptop; `beat1` and `beat2` centre the laptop with the phone at the edge of view, `beat3` is tighter, `beat4` lower and turned toward the phone, `consequence` wider; `framingFor(look)`; the 800 ms easing constant.
    - Exit check: `npx vitest --run src/world/flashback/roomLook.test.ts src/world/flashback/seatFraming.test.ts` → pass (an example per phase, beat, rewind step and outcome; lights never go back from `coldRed` to `warmDim` along Beat 1 → Consequence; neutral gives `screenOff` and the others `onDeskIdle`; ACT1 and ACT2, including the first state of a new Run, give the Present variant; `scenePlanFor` per rewind step; every framing lies inside the Room bounds of `layout.ts`); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/2.1: room look and seat framings`. Note fields: Task rewind-and-debrief/2.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: the framing offsets chosen.
    - _Requirements: 1.5, 2.3, 3.2, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.8, 17.5_

  - [x] 2.2 Build the Flashback_State props and the step-based lights
    - ID: rewind-and-debrief/2.2
    - Covers: R2.3, R4.2, R4.3, R4.4, R4.5, R4.8, R4.9, R8.2; design "`src/world/flashback`" (`FlashbackProps.tsx`, `FlashbackLights.tsx`), DD-17
    - Depends on: 2.1, investigation-room/2.3
    - Owns: `src/world/flashback/flashbackBlocks.ts`, `src/world/flashback/flashbackBlocks.test.ts`, `src/world/flashback/lightModes.ts`, `src/world/flashback/lightModes.test.ts`, `src/world/flashback/FlashbackProps.tsx`, `src/world/flashback/FlashbackLights.tsx`
    - Work:
      - `flashbackBlocks.ts` is a pure block list derived from `layout.ts` anchors: the desk chair upright in front of the Desk, the savings passbook intact next to the keyboard, the phone on the Desk beside Ms. Lan's hand (dark when `look.phone` is `screenOff`), the laptop screen block per `look.laptop`, heavy rain parameters, the swaying curtain. It contains no Present-only prop: no pushed-over chair, no torn passbook pieces, no phone face down on the side shelf. The phone block does not move in RD-M1 (vibration is 11.3). `FlashbackProps.tsx` renders the list; the shared Room geometry stays in investigation-room's `Room`.
      - `lightModes.ts` holds the three modes `dark`, `warmDim` and `coldRed` (colour, intensity) and the mapping from `RoomLook.lights`. `FlashbackLights.tsx` applies the mode at the step that sets it (`cut` dark, `relight` to `warmDim`, Beat 3 `frozen` to `coldRed`), with no fade in RD-M1; the Reduce-effects fades are 11.1.
    - Exit check: `npx vitest --run src/world/flashback/flashbackBlocks.test.ts src/world/flashback/lightModes.test.ts` → pass (chair in front of the Desk and upright; passbook inside the Desk footprint; phone within reach of the seat; no block of the Present aftermath; one mode per light value; `coldRed` only from Beat 3 `frozen`); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0. The rendered props are checked by the journey in 7.1.
    - Handoff evidence: commit `rewind-and-debrief/2.2: flashback props and lights`. Note fields: Task rewind-and-debrief/2.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: none expected.
    - _Requirements: 2.3, 4.2, 4.3, 4.4, 4.5, 4.8, 4.9, 8.2_

  - [x] 2.3 Build the camera rig and the Flashback director
    - ID: rewind-and-debrief/2.3
    - Covers: R1.5, R3.2, R4.1, R4.6, R4.7, R5.3, R17.5, R19.3; design "One camera writer per frame", "Present props and the switch", `CameraRig.tsx`, `FlashbackDirector.tsx`, DD-17
    - Depends on: 2.1, 2.2, 1.7, investigation-room/3.1, investigation-room/3.2
    - Owns: `src/world/flashback/cameraRig.ts`, `src/world/flashback/cameraRig.test.ts`, `src/world/flashback/CameraRig.tsx`, `src/world/flashback/FlashbackDirector.tsx`
    - Work:
      - `cameraRig.ts`: the pure `cameraRigFrame(phase, look, elapsedMs, from)` returns a pose only when investigation-room's `cameraOwner(phase)` names the rig and `null` otherwise. From the ACT2 → ACT3 edge to the `switch` step it holds the pose that `PlayerRig` left; at `switch`, while the Room is dark, it places the `beat1` framing in one step; later framing changes ease over 800 ms of presentation time (`presentationClock`, so the easing freezes while paused). It has no Player control.
      - `CameraRig.tsx`: a `useFrame` component that reads `getPhase(store.getState())` inside the frame callback (not a value captured at render), writes the Three camera only when `cameraRigFrame` returns a pose, and touches no DOM style.
      - `FlashbackDirector.tsx` takes `{ presentationClock }`, reads the store and contract through investigation-room's `src/world/hooks.ts`, computes `roomLookFor` and `scenePlanFor`, and renders `PresentProps({ visible, lighting })` (from `investigation-room/3.1`) per the plan, `FlashbackProps` and `FlashbackLights` from `switch` on, and `CameraRig`. In ACT4 it keeps the last framing and shows no interactive prop, and no camera writer acts.
    - Exit check: `npx vitest --run src/world/flashback/cameraRig.test.ts` → pass (the pure pose per phase, look and elapsed time; a frame-loop test runs frames across the ACT2 → ACT3 edge and into ACT4, calling `cameraOwner(getPhase(store.getState()))` and `cameraRigFrame` on each frame from the same snapshot: exactly one owner in every ACT1–ACT3 frame, none in ACT4, and `cameraRigFrame` returns a pose only on frames it owns; the easing is frozen while the clock is held); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0. Rendering is checked by the journey in 7.1.
    - Handoff evidence: commit `rewind-and-debrief/2.3: camera rig and flashback director`. Note fields: Task rewind-and-debrief/2.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 1.5, 3.2, 4.1, 4.6, 4.7, 5.3, 17.5, 19.3_

  - [ ]* 2.4 Write Property 10: the Flashback Room look is consistent
    - ID: rewind-and-debrief/2.4
    - Covers: R4.2, R4.3, R4.4, R4.5, R4.8, R17.5; design "Property 10"
    - Depends on: 2.1
    - Owns: `src/world/flashback/props/p10-room-look.test.ts`
    - Work: for any ACT3 input (rewind step, Beat, Beat 3 step, outcome) from `switch` onward `roomLookFor` returns the Flashback variant with the passbook intact, no aftermath prop and heavy rain; along any legal progression the lights only move `warmDim` to `coldRed`; the phone is `screenOff` exactly for the neutral Consequence (the World half of R11.3, which 12.4 covers for the scene); for any Engine state in ACT1 or ACT2, including the first state of a new Run after a restart, it returns the Present variant. Tag `// Feature: rewind-and-debrief, Property 10: The Flashback Room look is consistent`.
    - Exit check: `npx vitest --run src/world/flashback/props/p10-room-look.test.ts` → pass with ≥ 100 runs; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/2.4: property 10 room look`. Note fields: Task rewind-and-debrief/2.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.8, 17.5_

- [x] 3. Add the text of this spec
  - Parallel: 3.1 and 3.2 own disjoint files and have no dependency on this spec's other tasks, so they run in wave 0 as soon as their investigation-room conditions hold (Notes). 3.3 needs both.
  - [x] 3.1 Add this spec's UI_Text_Keys, VI and EN (Integration, foundation)
    - ID: rewind-and-debrief/3.1
    - Covers: R9.8, R10.8, R20.1, R20.4; design "UI_Text_Keys", "Dependencies and handoffs" (UI locale values), DD-18, requirements C-6
    - Depends on: investigation-room/11.1 (window: start right after investigation-room/11.1 has merged, while investigation-room runs 12.1–12.8 and checkpoint 13, and merge before investigation-room/14.1 starts; investigation-room/14.1 depends on this task)
    - Owns: `src/locales/ui.vi.ts`, `src/locales/ui.en.ts`, `src/ui/flashback/uiKeys.ts`, `src/ui/locale.test.ts`
    - Work:
      - Add the keys in the style of the existing UI keys, VI from the VI script (`docs/story/case-01-dem-xe-so.vi.md` §9 and §10) and EN from the EN script, with own wording where the script is silent. The design's list: `ui.flashback.pause`, `ui.flashback.continue`, `ui.flashback.beat1.confirm`, `ui.flashback.beat1.ad`, `ui.flashback.beat1.order`, `ui.flashback.beat2.group.1` to `.4`, `ui.flashback.beat3.lastSlot`, `ui.flashback.beat3.frozen`, `ui.flashback.beat3.gone`, `ui.flashback.beat4.followup.1` and `.2`, `ui.flashback.beat4.thread`, `ui.flashback.phone.transfer`, `ui.flashback.phone.decline`, `ui.flashback.phone.answer`, `ui.debrief.stamp`, `ui.debrief.heading`, `ui.debrief.alternatives`, `ui.debrief.download`, `ui.debrief.cardError`, `ui.debrief.playAgain`, `ui.debrief.backToBoard`, `ui.debrief.language`, `ui.debrief.unavailable`. Add any further key the panels need and that the design implies: the Beat 2 deposit (10,000,000 VND) and withdrawal (12,500,000 VND) lines, the Beat 3 balance line, the "Lt. Col. Hung - Capital Recovery" chat title, and region labels. Add now the captions of the three Consequence_Scenes of RD-M2 (R11.2–R11.4: the 20,000,000 VND deducted and the account blocking; Minh's call declined and the phone turning off; telling Minh, saving the screenshots and going to the ward police with Minh), so that RD-M2 needs no second locale window. The follow-up officer messages add no plot fact absent from §6 and §9 (R9.8).
      - The fixed strings of R20.4: `Transfer 20,000,000 VND` / `Chuyển 20.000.000đ`, `Decline` / `Từ chối`, `Answer` / `Nghe`, `DECODED` / `ĐÃ GIẢI MÃ`, `[Download Family Rule Card]` / `[Tải Thẻ Quy Tắc Gửi Gia Đình]`. Each Phone_Action label is at most 24 characters in VI and in EN (R10.8).
      - `src/ui/flashback/uiKeys.ts` holds the key-id constants of this spec. Extend `src/ui/locale.test.ts` so that the union of `src/ui/uiKeys.ts` and `src/ui/flashback/uiKeys.ts` equals the VI key set and the EN key set (the existing equality check must cover the new key file), every value is non-empty and free of `TODO` and `lorem ipsum`, and the `{...}` placeholders of each key are equal between VI and EN and equal to the `vars` listed in the test's table. `src/cases/case-01.test.ts` stays unchanged and green. `src/locales/ui.ts` is not edited.
      - State the window in the handoff note: the base of this task contains `investigation-room/11.1`, and `investigation-room/14.1` starts only after this task has merged.
    - Exit check: `npx vitest --run src/ui/locale.test.ts src/cases/case-01.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/3.1: flashback and debrief UI text keys`. Note fields: Task rewind-and-debrief/3.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: any key the panels added beyond the design's list, and the merge window.
    - _Requirements: 9.8, 10.8, 20.1, 20.4_

  - [x] 3.2 Trim the Beat 1–3 narration (requirements C-7)
    - ID: rewind-and-debrief/3.2
    - Covers: R19.6; design "Dependencies and handoffs" (C-7 trims), DD-18, requirements C-7
    - Depends on: investigation-room/7.1
    - Owns: `src/locales/vi.ts`, `src/locales/en.ts`
    - Work: change the values only of `beat.1.content`, `beat.2.content` and `beat.3.content`, in both files, to narration that no on-screen item shows. Today they repeat the ad text and the 2 million order (Beat 1), the deposit and withdrawal amounts and both group messages (Beat 2), and the last-slot message, `ACCOUNT FROZEN — SYNTAX ERROR` and `User does not exist` (Beat 3). The remaining sentences keep the script's voice and stay VI-faithful to `case-01-dem-xe-so.vi.md` §9. Key sets stay unchanged; no other key changes; `docs/story/**` is untouched; `src/cases/case-01.test.ts` stays unmodified and green.
    - Exit check: `npx vitest --run src/cases/case-01.test.ts src/cases/crossref.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/3.2: trim beat 1-3 narration`. Note fields: Task rewind-and-debrief/3.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: read the three keys in VI and EN next to the on-screen item texts of 3.1, Open: none expected.
    - _Requirements: 19.6_

  - [x] 3.3 Write the flashback text rules test
    - ID: rewind-and-debrief/3.3
    - Covers: R9.8, R10.8, R10.10, R19.6, R20.4; design "Testing Strategy" (locale tests)
    - Depends on: 3.1, 3.2
    - Owns: `src/locales/flashback-text.test.ts`
    - Work: a node test over `src/locales/vi.ts`, `en.ts`, `ui.vi.ts` and `ui.en.ts` that checks: the three Phone_Action labels are non-empty and at most 24 characters in VI and in EN, and the fixed strings of R20.4 are present; no sentence of `choice.CHOICE_A.caption`, `_B` and `_C` (VI and EN, after case, whitespace and punctuation normalisation) appears in `beat.4.officerMessage`, `beat.4.incomingCall` or a follow-up officer message (R10.10); `beat.1.content`, `beat.2.content` and `beat.3.content` contain no sentence that an on-screen item text repeats (the ad, the order, the deposit and withdrawal lines, the four group messages, the last-slot message, the frozen line, the gone line, `beat.1.depositResult`) (R19.6); the follow-up officer messages contain no number, link, account number or name that `beat.4.officerMessage` and script §6 and §9 do not already carry (R9.8, as far as it can be tested); the number of `ui.flashback.beat2.group.<n>` keys equals `GROUP_MESSAGE_COUNT` and the number of `ui.flashback.beat4.followup.<n>` keys equals `FOLLOWUP_MESSAGE_COUNT` from `src/presentation/sequences.ts`.
    - Exit check: `npx vitest --run src/locales/flashback-text.test.ts` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/3.3: flashback text rules test`. Note fields: Task rewind-and-debrief/3.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: shorten a caption to repeat the officer message locally and rerun (expect failure, then revert), Open: none expected.
    - _Requirements: 9.8, 10.8, 10.10, 19.6, 20.4_

- [x] 4. Build the ACT3 screens in `src/ui/flashback`
  - Parallel: 4.1 runs first. 4.2, 4.3 and 4.4 own disjoint files and need only 4.1, so they run in parallel. 4.5 composes them; 4.6 needs 4.5 and runs beside 6.1. Task 5 (debrief) does not depend on task 4 and can run beside it.
  - [x] 4.1 Build the ACT3 hooks, HUD, keys, focus restore, Rewind screen and Beat frame
    - ID: rewind-and-debrief/4.1
    - Covers: R1.3, R1.4, R2.2, R2.6, R3.4, R5.1, R5.2, R5.4, R5.5, R12.1, R12.2, R16.3, R19.1, R20.1; design "`src/ui/flashback`" (`hooks.ts`, `ContinueControl.tsx`, `Act3Hud.tsx`, `useAct3Keys.ts`, `useFocusRestore.ts`, `RewindScreen.tsx`, `BeatPanel.tsx`), "Reading state", "Pause", "Focus", "Multi-click guard", DD-6
    - Depends on: 3.1, 1.7, investigation-room/2.7, investigation-room/9.6
    - Owns: `src/ui/flashback/hooks.ts`, `src/ui/flashback/hooks.test.tsx`, `src/ui/flashback/ContinueControl.tsx`, `src/ui/flashback/ContinueControl.test.tsx`, `src/ui/flashback/Act3Hud.tsx`, `src/ui/flashback/useAct3Keys.ts`, `src/ui/flashback/useFocusRestore.ts`, `src/ui/flashback/Act3Hud.test.tsx`, `src/ui/flashback/RewindScreen.tsx`, `src/ui/flashback/RewindScreen.test.tsx`, `src/ui/flashback/BeatPanel.tsx`, `src/ui/flashback/BeatPanel.test.tsx`
    - Work:
      - `hooks.ts`: a `PresentationProvider` context that gives the screens the `PresentationController`, and `useSyncExternalStore` hooks over the contract (`useStepRef()` through `readStep`, `usePauseOpen()`) and over `choiceGate.subscribe` and `getSnapshot`. Store and channel come from investigation-room's `src/ui/hooks.ts`. Selector results that build new arrays are memoized on the state snapshot.
      - `ContinueControl`: a button that dispatches the Action it is given (`advanceBeat()` or `proceedFromConsequence()`) once per activation; it ignores a click with `detail > 1` and a key event with `repeat`; carries `data-testid="continue"`; it is the only control of a Beat panel besides the Beat's own controls (R12.2: nothing dispatches on elapsed time).
      - `Act3Hud`: at top left the objective and open question of `getStage`; at top right the label of `getClockLabel` and the Pause button (`II`), which calls `controller.pause.open()`. While the rewind screen shows, the clock reads `spinClockLabel(0, reduce)` (`23:40`), static in RD-M1 (12.1 adds the spin). No countdown, timer or time-limit element in ACT3 (R12.1).
      - `useAct3Keys`: a capture-phase `keydown` listener on `window` records whether the pause was open at the start of the event; a bubble-phase listener opens the pause on Esc only if it was not, so the Esc that closes the Pause_Menu does not reopen it. Tab, Q, H and E have no handler. Nothing in this spec calls `channel.pointerLock.request()` (R1.3).
      - `useFocusRestore`: stores `document.activeElement` when `pauseOpen` goes true and restores it when it goes false; idempotent with the Pause_Menu's own restore.
      - `RewindScreen`: the only screen while the rewind runs; no Beat_Panel and no control that dispatches an ACT3 Action.
      - `BeatPanel`: the common frame (narration from `getBeatContentKeys` as Evidence_Text with `data-evidence`, a body slot, a Continue slot); no back, close or skip control (R5.5).
      - Styling follows the stylesheet of `src/ui/flashback/flashback.css`, which 4.5 owns; these components use semantic class names only.
    - Exit check: `npx vitest --run src/ui/flashback/hooks.test.tsx src/ui/flashback/ContinueControl.test.tsx src/ui/flashback/Act3Hud.test.tsx src/ui/flashback/RewindScreen.test.tsx src/ui/flashback/BeatPanel.test.tsx` → pass in jsdom with the real store and the harness (HUD text from `getStage` and `getClockLabel`; Pause button and Esc each open the pause once and the Esc that closes it does not reopen it; Tab, Q, H, E dispatch nothing; no `pointerLock.request` call; focus returns to the control that held it; Continue dispatches once for a click, a `detail` 2 click and a `repeat` key; the rewind screen shows no Beat_Panel and no Continue; no timer element); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/4.1: ACT3 hooks, HUD, keys and frame`. Note fields: Task rewind-and-debrief/4.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/flashback`, Open: any UI_Text_Key found missing and sent to the integrator.
    - _Requirements: 1.3, 1.4, 2.2, 2.6, 3.4, 5.1, 5.2, 5.4, 5.5, 12.1, 12.2, 16.3, 19.1, 20.1_

  - [x] 4.2 Build the Beat 1, Beat 2 and Beat 3 panels
    - ID: rewind-and-debrief/4.2
    - Covers: R2.2, R5.5, R6.1, R6.2, R6.4, R6.5, R6.6, R6.7, R7.1, R7.3, R7.4, R7.5, R8.1, R8.2, R8.3, R8.4, R8.5, R12.5, R19.1, R19.6; design "`src/ui/flashback`" (`Beat1Panel.tsx`, `Beat2Panel.tsx`, `Beat3Panel.tsx`), "Screens gated by progress", DD-2
    - Depends on: 4.1
    - Owns: `src/ui/flashback/Beat1Panel.tsx`, `src/ui/flashback/Beat1Panel.test.tsx`, `src/ui/flashback/Beat2Panel.tsx`, `src/ui/flashback/Beat2Panel.test.tsx`, `src/ui/flashback/Beat3Panel.tsx`, `src/ui/flashback/Beat3Panel.test.tsx`
    - Work:
      - Each panel shows an item when `progressOf(kind, ref).reached` has passed its step, with `ref ?? adoptedStepFor(state)` so a remount shows everything already revealed. RD-M1 shows items in order with no arrival animation, flash, shake or sound.
      - Beat 1: narration, then the laptop screen with the "Master Quang" ad ("Guaranteed 20% profit per day") and the 2,000,000 VND order with `[Confirm]`, which dispatches `confirmTestDeposit()` once for a click or for Enter or Space while it has focus. When `getTestDepositResult` returns a Text_Key, the laptop shows that text (`+2,400,000 VND RECEIVED`). The explanation of `getBeatContentKeys` shows only when the Engine returned it and the `explanation` step of `beat1Result` was reached; while the result is `null` there is no explanation and no Continue. Continue dispatches `advanceBeat()`.
      - Beat 2: narration; the laptop shows the 10,000,000 VND deposit followed by the 12,500,000 VND withdrawal; the phone shows the four group messages one after another by the `g1`–`g4` steps, including "Congrats sister Lan!" and "Get the 300M VIP package before the slots run out!"; the explanation and Continue follow the `explanation` step.
      - Beat 3: narration, then the "Master Quang" last-slot message; at `frozen` the laptop shows the `300,000,000 VND` balance bright red with `ACCOUNT FROZEN — SYNTAX ERROR`; at `gone` the "Master Quang" messages are replaced with `User does not exist`; then the explanation and Continue. The lighting shift at `frozen` is the World's (2.2).
      - A waiting panel adds no new effect (R12.5). Every text is Evidence_Text; no narration sentence or on-screen item appears twice on screen (R19.6).
    - Exit check: `npx vitest --run src/ui/flashback/Beat1Panel.test.tsx src/ui/flashback/Beat2Panel.test.tsx src/ui/flashback/Beat3Panel.test.tsx` → pass in jsdom with `FakeClock` (items appear at their steps and not before; with `ref` `null` every item shows; `[Confirm]` dispatches once; Continue hidden until the explanation; no duplicated text); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/4.2: beat 1-3 panels`. Note fields: Task rewind-and-debrief/4.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/flashback/Beat1Panel.test.tsx`, Open: any UI_Text_Key found missing.
    - _Requirements: 2.2, 5.5, 6.1, 6.2, 6.4, 6.5, 6.6, 6.7, 7.1, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 12.5, 19.1, 19.6_

  - [x] 4.3 Build the Beat 4 panel and the Phone_Action buttons
    - ID: rewind-and-debrief/4.3
    - Covers: R2.2, R2.4, R4.9, R9.1, R9.2, R9.7, R9.8, R9.9, R9.10, R10.1, R10.2, R10.3, R10.5, R10.6, R10.9, R12.4, R19.1, R19.4; design "Beat 4", "Phone button activation", "Beat 4 states", DD-5, DD-14, DD-15
    - Depends on: 4.1
    - Owns: `src/ui/flashback/Beat4Panel.tsx`, `src/ui/flashback/Beat4Panel.test.tsx`, `src/ui/flashback/PhoneActionButtons.tsx`, `src/ui/flashback/PhoneActionButtons.test.tsx`
    - Work:
      - `Beat4Panel`: the HUD clock reads `23:15` from `getClockLabel` and the Decision Stage from `getStage`; the "Lt. Col. Hung - Capital Recovery" chat shows the officer message of `getBeatContentKeys` at `officer`, then the follow-up messages at `follow1` and `follow2`, then Minh's incoming call (`beat.4.incomingCall`) in a corner at `call`, by `progressOf('beat4', ref)`; the officer appears only as text messages and Minh's call is the only call (R9.9, R4.9); no explanation line (R9.7); no later message covers an earlier item, the Phone_Action_Buttons or their captions (R19.4). On mount, keyboard focus moves onto the message thread region (`tabIndex={-1}`), so no button has default focus (R10.6). With `enabled` true at mount every item shows at once, with no arrival step, no sound and no report (R9.10).
      - `PhoneActionButtons`: renders the entries of `getPhoneActions` in the order returned, each with its UI label and the `captionKey` caption in full, as Evidence_Text with `data-evidence`, `data-testid="phone-action"` and `data-phone-action`. It follows `beat4StateOf` (disabled while `enabled` is false or the gate snapshot has `inFlight`; removed once `getFinalChoice` is non-null). `onClick` calls `choiceGate.activate(phoneAction, { kind: 'click', detail })`; `onKeyDown` for Enter and Space calls `preventDefault()` and `choiceGate.activate(phoneAction, { kind: 'key', repeat })`; `onKeyUp` for Space calls `preventDefault()`. The `phoneAction` passed is the value `getPhoneActions` returned; the component holds no mapping from it to a choice.
    - Exit check: `npx vitest --run src/ui/flashback/Beat4Panel.test.tsx src/ui/flashback/PhoneActionButtons.test.tsx` → pass in jsdom with `FakeClock` (items in order by step; buttons disabled until the Engine reports `enabled`; a click disables all three in the same event and dispatches one `choose`; a `detail` 2 click and a `repeat` key dispatch nothing; one Enter or Space press reaches the gate once; default focus is the thread region and Enter there dispatches nothing; buttons removed after a Final_Choice; a mount with `enabled` true shows everything at once and dispatches no report; with `DroppingStore` the buttons come back enabled); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/4.3: beat 4 panel and phone action buttons`. Note fields: Task rewind-and-debrief/4.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/flashback/PhoneActionButtons.test.tsx`, Open: none expected.
    - _Requirements: 2.2, 2.4, 4.9, 9.1, 9.2, 9.7, 9.8, 9.9, 9.10, 10.1, 10.2, 10.3, 10.5, 10.6, 10.9, 12.4, 19.1, 19.4_

  - [x] 4.4 Build the Consequence screen
    - ID: rewind-and-debrief/4.4
    - Covers: R2.2, R5.5, R11.1, R11.5, R11.6, R11.7, R11.8, R19.1; design "`src/ui/flashback`" (`ConsequenceScreen.tsx`), "Router"
    - Depends on: 4.1
    - Owns: `src/ui/flashback/ConsequenceScreen.tsx`, `src/ui/flashback/ConsequenceScreen.test.tsx`
    - Work: when `getConsequence` returns a value the screen shows its `titleKey`, `textKey` and `moneyKey` texts as Evidence_Text and a scene area. In RD-M1 the scene area is empty and the canvas below shows the still Seat_View of the Flashback_State; 12.4 adds the three scenes. The `moneyKey` text states that the 300,000,000 VND was lost before 23:15 and that the 20,000,000 VND is lost (Choice A) or kept (B and C); the screen adds no element that states or implies a return of the 300,000,000 VND and shows no text of the two other outcomes. The Continue control appears at the `settled` step of the `consequence` sequence (or at once when `ref` is `null`) and dispatches `proceedFromConsequence()` once per activation. No back or close control.
    - Exit check: `npx vitest --run src/ui/flashback/ConsequenceScreen.test.tsx` → pass in jsdom for each outcome (A, B, C: the three texts shown; nothing from the other two outcomes; Continue hidden before `settled` and dispatching once after, including for a `detail` 2 click and a `repeat` key); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/4.4: consequence screen`. Note fields: Task rewind-and-debrief/4.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 2.2, 5.5, 11.1, 11.5, 11.6, 11.7, 11.8, 19.1_

  - [x] 4.5 Compose the ACT3 screens from the router and style them
    - ID: rewind-and-debrief/4.5
    - Covers: R1.1, R1.2, R1.3, R1.4, R1.5, R3.5, R5.5, R12.1, R19.2, R19.5; design "`Act3Screens.tsx`", "Router", DD-3, DD-13
    - Depends on: 4.2, 4.3, 4.4
    - Owns: `src/ui/flashback/Act3Screens.tsx`, `src/ui/flashback/Act3Screens.test.tsx`, `src/ui/flashback/flashback.css`
    - Work: `Act3Screens` mounts `Act3Hud`, `useAct3Keys`, `useFocusRestore` and the one screen that `act3ScreenFor(state, useStepRef())` names (rewind, Beat 1–4 or consequence). The screen root carries `data-testid="act3-screen"`, `data-screen` (`rewind`, `beat`, `consequence`), `data-beat` and `data-step-kind`, `data-step-index`, `data-step-status` mirrored from the contract. When the rewind ends the Beat 1 panel shows (R3.5). `flashback.css` lays the panels out for 1280 × 720 with no clipping or truncation of the narration, the on-screen items or the Phone_Action captions, and gives every effect layer a lower stacking order than the Evidence_Text of an open panel (R19.2). When an effect ends, the text it covered shows at full contrast: in RD-M1 the only effect is the rewind, and the Beat 1 panel and the HUD text show with no overlay left behind (R19.5). The component never dispatches `pressReconstruct()` and never requests Pointer_Lock.
    - Exit check: `npx vitest --run src/ui/flashback/Act3Screens.test.tsx` → pass in jsdom: the first committed ACT3 render after a real `pressReconstruct()` through the store (reached at ACT2 with the fixtures) is the rewind screen, observed from a commit-time probe; after the rewind steps the Beat 1 panel shows with no overlay element left (R19.5); each router screen mounts exactly one root; a remount over the same controller shows the same screen with no rewind; a spy on `dispatch` sees no `pressReconstruct`; a spy on `channel.pointerLock.request` sees no call; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/4.5: act3 screens`. Note fields: Task rewind-and-debrief/4.5, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/flashback/Act3Screens.test.tsx`, Open: the z-index scale used for the effect layers.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 3.5, 5.5, 12.1, 19.2, 19.5_

  - [x] 4.6 Write the Beat 4 state-table tests that need no sound
    - ID: rewind-and-debrief/4.6
    - Covers: R5.3, R9.10, R9.11, R9.14, R9.15, R10.4, R10.5, R10.11, R17.1, R17.4, R18.6, R20.2, R22.12; design "Beat 4 states" (table), "Testing Strategy" (Beat 4 state table), DD-14
    - Depends on: 4.5
    - Owns: `src/ui/flashback/beat4States.test.tsx`
    - Work: one example test per cell of the Beat 4 states table (`running`, `done`, `chosen`) for the rows that need no sound, with `FakeClock` against the real store and the real screens: remount (an unmount and mount of the screens over the same controller: the same items, no arrival replayed, no report); Pause opens then closes (held at step *i*, no item shown again on close, the R9.6 retry when `enabled` is false); held Enter (`repeat` refused; a refused or unrecorded `choose` leaves the buttons enabled and the held key sends nothing more); Restart confirmed from the Pause_Menu (sequencer cancelled, no report, no later step however far the clock advances); Language change (text re-renders, step, enabled state, in-flight lock and keyboard focus unchanged); Reduce effects change (the exposed Beat and step unchanged, R18.6). The sound cells are 9.3.
    - Exit check: `npx vitest --run src/ui/flashback/beat4States.test.tsx` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/4.6: beat 4 state table tests`. Note fields: Task rewind-and-debrief/4.6, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 5.3, 9.10, 9.11, 9.14, 9.15, 10.4, 10.5, 10.11, 17.1, 17.4, 18.6, 20.2, 22.12_

- [x] 5. Build the debrief screen in `src/ui/debrief`
  - Parallel: 5.1 and 5.2 own disjoint files, need no task of this spec but 3.1 and run in parallel with each other and with tasks 1, 2 and 4; 5.3 composes them.
  - [x] 5.1 Build the Skill_Results, the alternative Consequences and the News_Links
    - ID: rewind-and-debrief/5.1
    - Covers: R2.2, R13.2, R13.3, R13.4, R15.1, R15.2, R15.3, R19.1, R20.1; design "`src/ui/debrief`" (`SkillResults.tsx`, `AlternativeConsequences.tsx`, `NewsLinks.tsx`)
    - Depends on: 3.1, investigation-room/2.7
    - Owns: `src/ui/debrief/SkillResults.tsx`, `src/ui/debrief/SkillResults.test.tsx`, `src/ui/debrief/AlternativeConsequences.tsx`, `src/ui/debrief/AlternativeConsequences.test.tsx`, `src/ui/debrief/NewsLinks.tsx`, `src/ui/debrief/NewsLinks.test.tsx`
    - Work: the components take the matching part of the `getDebrief` result as props and read no other Selector. `SkillResults` shows the five results in the returned order, each with its skill name, its Skill_Level label and its "what you did" line, and no total score; the `mistakenTransferLineKey` line beside "Evaluate" while it is not null and the `shareInviteKey` invitation beside "Share responsibly" while it is not null. `AlternativeConsequences` shows, under the heading `ui.debrief.alternatives`, the title, text and money result of each of the two alternatives as read-only content that dispatches nothing. `NewsLinks` renders each link as `<a href={url} target="_blank" rel="noopener noreferrer">` with its title and description and the `languageNoteKey` text while that key is not null; no other control leads to another origin. All text is Evidence_Text with `data-evidence`.
    - Exit check: `npx vitest --run src/ui/debrief/SkillResults.test.tsx src/ui/debrief/AlternativeConsequences.test.tsx src/ui/debrief/NewsLinks.test.tsx` → pass in jsdom with `DebriefView` values from real ACT4 states for A, B and C (order of the five results; the optional lines only when their keys are non-null; two alternatives, none the chosen one, no button; `href` equals `url` exactly with `target` and `rel`); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/5.1: skill results, alternatives and news links`. Note fields: Task rewind-and-debrief/5.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npx vitest --run src/ui/debrief`, Open: any UI_Text_Key found missing.
    - _Requirements: 2.2, 13.2, 13.3, 13.4, 15.1, 15.2, 15.3, 19.1, 20.1_

  - [x] 5.2 Build the debrief Language control and the Restart_Action buttons
    - ID: rewind-and-debrief/5.2
    - Covers: R13.5, R13.6, R16.1, R16.2, R16.3, R20.2; design "`src/ui/debrief`" (`DebriefLanguage.tsx`, `RestartButtons.tsx`), DD-6, requirements D-6
    - Depends on: 3.1, investigation-room/2.7
    - Owns: `src/ui/debrief/DebriefLanguage.tsx`, `src/ui/debrief/DebriefLanguage.test.tsx`, `src/ui/debrief/RestartButtons.tsx`, `src/ui/debrief/RestartButtons.test.tsx`
    - Work: `DebriefLanguage` is a VI / EN control that dispatches `setLanguage` and shows the current Language as selected. `RestartButtons` renders "Play Case #01 again" (dispatches `restartPlayAgain()`) and "Back to the case board" (dispatches `restartToBoard()`), each once per activation by click or by Enter or Space while it holds focus; both ignore a key event with `repeat` and a click with `detail > 1`. `data-testid` values are `restart-play-again` and `restart-to-board`.
    - Exit check: `npx vitest --run src/ui/debrief/DebriefLanguage.test.tsx src/ui/debrief/RestartButtons.test.tsx` → pass in jsdom with the real store at ACT4 (the Language Preference changes and keyboard focus stays; each Restart_Action dispatches once for a click, once for Enter, none for a `repeat` key or a `detail` 2 click); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/5.2: debrief language and restart buttons`. Note fields: Task rewind-and-debrief/5.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: none expected.
    - _Requirements: 13.5, 13.6, 16.1, 16.2, 16.3, 20.2_

  - [x] 5.3 Build the Debrief_Screen
    - ID: rewind-and-debrief/5.3
    - Covers: R2.2, R13.2, R13.3, R13.4, R13.5, R13.6, R13.7, R13.8, R15.1, R19.1; design "`src/ui/debrief`" (`DebriefScreen.tsx`), "Error Handling" (`getDebrief()` is `null`)
    - Depends on: 5.1, 5.2
    - Owns: `src/ui/debrief/DebriefScreen.tsx`, `src/ui/debrief/DebriefScreen.test.tsx`, `src/ui/debrief/debrief.css`
    - Work: `DebriefScreen` reads only `getDebrief` and `getPreferences`. While `getDebrief` returns a value it shows, in this order, the heading, the `DECODED` stamp (`ui.debrief.stamp`), the four steps of `timelineKeys` in the returned order, `SkillResults`, `AlternativeConsequences`, `NewsLinks`, the `scammedLineKey` line, the `fictionNoteKey` note, `DebriefLanguage` and `RestartButtons`; it shows no title of the chosen ending and no total score. On mount, keyboard focus moves onto the heading, so no Restart_Action, link or download control has default focus. If `getDebrief()` is `null` in ACT4 it shows `ui.debrief.unavailable` and both restart buttons, never an empty screen. The root carries `data-testid="debrief-screen"`. The `[Download Family Rule Card]` button is added by 13.3. `debrief.css` lays the screen out for 1280 × 720 on its own scrolling area, above the canvas layer.
    - Exit check: `npx vitest --run src/ui/debrief/DebriefScreen.test.tsx` → pass in jsdom with real ACT4 states for A, B and C (stamp, four timeline steps in order, five results, two alternatives, two links, the scammed line, the fiction note, no ending title; focus on the heading; the `null` notice with both restart buttons; Language switch keeps the screen and re-renders the text); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/5.3: debrief screen`. Note fields: Task rewind-and-debrief/5.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 2.2, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 15.1, 19.1_

- [ ] 6. Wire RD-M1 in the Composition_Root
  - Parallel: 6.1 runs alone among Integration tasks of its wave and is the only writer of `src/app` in it; 4.6 (a test file) can run beside it because their Owns are disjoint. It starts after `investigation-room/16.1` has merged.
  - [ ] 6.1 Wire the controller, the ACT3 and ACT4 screens and the Flashback director (Integration, wiring)
    - ID: rewind-and-debrief/6.1
    - Covers: R1.1, R1.3, R1.4, R2.5, R4.7, R5.6, R16.4, R16.5, R17.5, R20.5, R21.1, R21.2, R21.3; design "`src/app`", "Handoff and rewind flow", "Layers and imports", DD-12, DD-17, DD-19
    - Depends on: investigation-room/16.1, 1.7, 2.2, 2.3, 4.5, 5.3
    - Owns: `src/app/presentation.ts`, `src/app/presentation.test.ts`, `src/app/compose.ts`, `src/app/compose.test.ts`, `src/app/App.tsx`, `src/app/rewindDebrief.integration.test.tsx`
    - Work:
      - `src/app/presentation.ts`: a browser `Clock` whose `now`, `setTimer` and cancel call `performance.now`, `setTimeout` and `clearTimeout` through the global at call time, not at import time, so that the page's fake clock takes effect; `createPresentation({ store, channel, writers })` calls `createPresentationController` with `channel.presentationContract`, `channel.pause`, `writers.pressure`, `writers.step`, the browser `Clock` and `createSilentAudioPort()`. Nothing here resets the contract; the `ContractReset` stays inside `createInteractionChannel`.
      - `compose.ts`: after `const { channel, writers } = createInteractionChannel(store)` it creates the presentation once, so that the controller's store subscriptions come after the channel's (the design does not depend on the order); the `ok: true` result carries `presentation`; `writers` is not returned. Keep every line that investigation-room put in this file.
      - `App.tsx`: ACT3 renders `Act3Screens` inside `PresentationProvider` with investigation-room's Top_Layer (the Shared_Pause_Component) still available; ACT4 renders `DebriefScreen` above the canvas layer; from the ACT3_Handoff the one Canvas's scene slot holds `FlashbackDirector` (with `presentation.presentationClock`) in ACT3 and ACT4, replacing the empty ACT3 and ACT4 slot that `investigation-room/16.1` left. The Present-state Room, Camera and room HUD are investigation-room's and are not changed.
      - `rewindDebrief.integration.test.tsx` (jsdom; the `<Canvas>` is not rendered, so the scene slot is asserted as the element handed to `Scene`): the result of `composeApp()` carries `presentation`; a real `pressReconstruct()` leaves ACT3 showing the rewind screen first and none of investigation-room's HUD header, bottom bar, crosshair, Label_Bar or Click_To_Continue (R1.1, R1.4) and no `pointerLock.request` call in ACT3 or ACT4 (R1.3); the slot holds `FlashbackDirector` in ACT3 and ACT4 (R4.7); Esc and the Pause button open the Pause_Menu, its "Play this case again" dispatches `requestRestart()`, the Restart_Confirmation shows with `pauseOpen` still true (R5.6, R16.4); a confirmed Restart shows CASE_BRIEFING with the Preferences unchanged and the contract reads `null` for the step (R16.5, R2.5); a new Run's ACT1 shows the `23:40` clock label and the Present-state slot, no Flashback prop (R17.5); `setLanguage` in ACT4 sets `document.documentElement.lang` (R20.5); no `fetch` call and no request to another origin during a play from ACT3 to ACT4 (R21.1, R21.3).
    - Exit check: `npx vitest --run src/app/presentation.test.ts src/app/compose.test.ts src/app/rewindDebrief.integration.test.tsx` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0 and `dist/index.html` exists.
    - Handoff evidence: commit `rewind-and-debrief/6.1: wire presentation, act3, debrief and flashback director`. Note fields: Task rewind-and-debrief/6.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run preview`, open http://localhost:4173 and play to the Reconstruct press, Open: any line of `compose.ts` or `App.tsx` that investigation-room/16.1 owned and that changed shape.
    - _Requirements: 1.1, 1.3, 1.4, 2.5, 4.7, 5.6, 16.4, 16.5, 17.5, 20.5, 21.1, 21.2, 21.3_

- [ ] 7. Write the RD-M1 journeys
  - Parallel: 7.1 runs first. 7.2, 7.3, 7.4 and 7.5 each own one spec file, import only `helpers.ts` from 7.1 and run in parallel after it. All five need 6.1 and the investigation-room journey helpers.
  - [ ] 7.1 Write the journey helper and the acceptance journey (branch C)
    - ID: rewind-and-debrief/7.1
    - Covers: R1.1, R1.3, R1.4, R3.4, R3.5, R9.2, R10.2, R10.9, R11.5, R11.8, R13.2, R13.4, R13.5, R13.7, R13.8, R16.1, R16.5, R19.4, R21.1, R22.1, R22.2, R22.11, R22.13; design "Playwright (`tests/e2e/rewind-and-debrief/`)", DD-19
    - Depends on: 6.1, investigation-room/17.1, investigation-room/9.13, investigation-room/2.6
    - Owns: `tests/e2e/rewind-and-debrief/helpers.ts`, `tests/e2e/rewind-and-debrief/acceptance.spec.ts`
    - Work:
      - First read `tests/e2e/helpers/journey.ts` as merged by `investigation-room/17.1` and confirm that it offers the options `investigation-room/17.1` specifies, `playToAct3Handoff(page, { language, reduceEffects, pressTransferOnce })` and `restartToBriefing(page)` (starting in VI, Reduce effects on from START_MENU, one Transfer press during TRAP_01, re-entering from CASE_BRIEFING for a second Run), and record the result in the handoff note. Tasks 7.2, 7.3, 14.2 and 14.3 need them. For a missing option, stop and send a blocking request to the investigation-room spec owner; do not edit `tests/e2e/helpers/**`.
      - `helpers.ts`: `startJourney(page)` installs `page.clock`, starts `recordNetwork(page)` from `tests/e2e/helpers/network.ts`, calls `playToAct3Handoff(page)` and returns the recorder; `finishJourney(recorder)` calls `expectSameOrigin`; locators from the markers of 4.5, 4.3 and 5.3 (`act3-screen`, `phone-action`, `continue`, `debrief-screen`); `advanceClock(page, ms)` through `page.clock`, with one constant larger than the longest sequence (6 s); `confirmDeposit`, `continueBeat`, `waitForPhoneActionsEnabled`, `choosePhoneAction(page, 'transfer' | 'decline' | 'answer')`, `playToConsequence(page, action)` and `playToDebrief(page, action)`. Confirm that the browser `Clock` port follows `page.clock`; if it does not, stop and report to the spec owner (the port is in `src/app/presentation.ts`).
      - `acceptance.spec.ts` plays R22.2 with branch C: from the handoff marker (R22.1: the Deduction_Board, the Reconstruct_Action and the HUD bottom bar gone, no Pointer_Lock held, none of investigation-room's HUD in the DOM) the rewind screen shows with no Beat_Panel; advancing the page clock past the rewind shows Beat 1; `[Confirm]` shows the deposit result and the explanation; Continue → Beat 2 → Continue → Beat 3 → Continue → Beat 4; the three Phone_Action_Buttons are disabled until the Beat 4 sequence has ended and the call shows, then enabled; `Answer` shows the best Consequence with the 300,000,000 VND lost-before-23:15 line and the 20,000,000 VND kept line; Continue → the Debrief_Screen with `DECODED`, five Skill_Results, two alternative Consequences and two News_Links, focus on the heading; "Play Case #01 again" → the CASE_BRIEFING screen. At 1280 × 720 the Beat 4 captions and the Consequence texts lie inside the viewport with no clipped content (`scrollWidth <= clientWidth`, bounding box inside the page), and no later message covers an earlier item (R10.9, R19.4). The journey runs inside the network recorder and has no fixed wait.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/rewind-and-debrief/acceptance.spec.ts` → pass locally; the CI `e2e` job → pass on the pushed branch; `git grep -n waitForTimeout -- tests/e2e/rewind-and-debrief` → no output; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/7.1: journey helper and acceptance journey`. Note fields: Task rewind-and-debrief/7.1, Base/Head shas, Files = Owns, Commands → actual results with the CI run URL, Try it: `npm run build && npm run test:e2e -- tests/e2e/rewind-and-debrief/acceptance.spec.ts --headed`, Open: the entry options of `playToAct3Handoff` that are missing, if any.
    - _Requirements: 1.1, 1.3, 1.4, 3.4, 3.5, 9.2, 10.2, 10.9, 11.5, 11.8, 13.2, 13.4, 13.5, 13.7, 13.8, 16.1, 16.5, 19.4, 21.1, 22.1, 22.2, 22.11, 22.13_

  - [ ] 7.2 Write the language journey (R22.6)
    - ID: rewind-and-debrief/7.2
    - Covers: R10.5, R20.2, R20.5, R22.6, R22.11, R22.13; design "Playwright" (22.6)
    - Depends on: 7.1
    - Owns: `tests/e2e/rewind-and-debrief/language.spec.ts`
    - Work: start in VI (through the START_MENU Language control, using the entry option that 7.1 recorded), play to Beat 2, open the Pause_Menu, switch to EN, close it, and check the Beat 2 text and the `Oct 12` label in EN with Beat 2 still shown and the same group messages visible; continue to Beat 4, wait until the Phone_Action_Buttons are enabled, switch Language in the Pause_Menu and check the buttons stay enabled and focus is unchanged; choose, continue to the Debrief_Screen, switch to VI there and check the debrief text and `lang="vi"` on the document. Wrapped in the network recorder; no fixed wait.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/rewind-and-debrief/language.spec.ts` → pass; `git grep -n waitForTimeout -- tests/e2e/rewind-and-debrief` → no output; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/7.2: language journey`. Note fields: Task rewind-and-debrief/7.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run test:e2e -- tests/e2e/rewind-and-debrief/language.spec.ts --headed`, Open: none expected.
    - _Requirements: 10.5, 20.2, 20.5, 22.6, 22.11, 22.13_

  - [ ] 7.3 Write the choice-once journey (R22.7)
    - ID: rewind-and-debrief/7.3
    - Covers: R10.2, R10.3, R10.4, R10.5, R10.6, R10.7, R12.2, R22.7, R22.11, R22.13; design "Playwright" (22.7)
    - Depends on: 7.1
    - Owns: `tests/e2e/rewind-and-debrief/choice-once.spec.ts`
    - Work: with real clicks and key presses only: while the Phone_Action_Buttons are disabled, click `Transfer 20,000,000 VND` and check no Consequence appears; once they are enabled, press Enter with the default focus (the message thread) and check no Consequence appears; double-click `Answer`, then try to click `Decline`, and check the best Consequence shows; open and close the Pause_Menu and switch Language and check the same Consequence stays; continue to the debrief and check "Act correctly" is Good. Then start a second Run with "Play Case #01 again", play to Beat 4, focus `Decline` by keyboard and press Enter several times in quick succession, including a held key, and check the neutral Consequence shows and stays the same after reopening the Pause_Menu. Wrapped in the network recorder; no fixed wait.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/rewind-and-debrief/choice-once.spec.ts` → pass; `git grep -n waitForTimeout -- tests/e2e/rewind-and-debrief` → no output; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/7.3: choice-once journey`. Note fields: Task rewind-and-debrief/7.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run test:e2e -- tests/e2e/rewind-and-debrief/choice-once.spec.ts --headed`, Open: how the second Run reached Beat 4.
    - _Requirements: 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 12.2, 22.7, 22.11, 22.13_

  - [ ] 7.4 Write the restart journeys (R22.8)
    - ID: rewind-and-debrief/7.4
    - Covers: R5.6, R9.15, R16.4, R17.1, R17.2, R17.3, R17.4, R17.5, R22.8, R22.11, R22.13; design "Playwright" (22.8)
    - Depends on: 7.1
    - Owns: `tests/e2e/rewind-and-debrief/restart.spec.ts`
    - Work: two tests, each in a fresh page with the network recorder. (1) During the rewind, open the Pause_Menu, press "Play this case again" and confirm, advance the page clock past the rewind duration, and check that no rewind screen, Beat_Panel or Flashback_State appears in CASE_BRIEFING, and after accepting the case no rewind effect appears in the new ACT1, where the HUD clock reads `23:40` and the counter `0/7`. (2) In a later Run, restart during the Beat 4 message sequence (after the first officer message, before the call), advance the page clock past the sequence, and check that no Beat 4 message appears afterwards in CASE_BRIEFING or the new ACT1. No fixed wait.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/rewind-and-debrief/restart.spec.ts` → pass; `git grep -n waitForTimeout -- tests/e2e/rewind-and-debrief` → no output; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/7.4: restart journeys`. Note fields: Task rewind-and-debrief/7.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run test:e2e -- tests/e2e/rewind-and-debrief/restart.spec.ts --headed`, Open: none expected.
    - _Requirements: 5.6, 9.15, 16.4, 17.1, 17.2, 17.3, 17.4, 17.5, 22.8, 22.11, 22.13_

  - [ ] 7.5 Write the news links journey (R22.9)
    - ID: rewind-and-debrief/7.5
    - Covers: R15.1, R15.2, R15.3, R21.1, R22.9, R22.11, R22.13; design "Playwright" (22.9)
    - Depends on: 7.1
    - Owns: `tests/e2e/rewind-and-debrief/news-links.spec.ts`
    - Work: on the Debrief_Screen, for each of the two News_Links check that its `href` equals the `url` in the Case_Data (`newsLinks` read as plain data from `src/cases/case-01.ts`, with no Engine_Store access), that `target` is `_blank` and `rel` carries `noopener` and `noreferrer`, and that a click opens a new page at that URL; requests to other origins are blocked or fulfilled by the test with a stub page, and the recorder ignores the opened tab but still fails on any request from the Game's own page. No fixed wait.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/rewind-and-debrief/news-links.spec.ts` → pass; `git grep -n waitForTimeout -- tests/e2e/rewind-and-debrief` → no output; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/7.5: news links journey`. Note fields: Task rewind-and-debrief/7.5, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run test:e2e -- tests/e2e/rewind-and-debrief/news-links.spec.ts --headed`, Open: none expected.
    - _Requirements: 15.1, 15.2, 15.3, 21.1, 22.9, 22.11, 22.13_

- [ ] 8. Checkpoint RD-M1 — MVP story demo (IR-M3 + RD-M1)
  - ID: rewind-and-debrief/8 · Depends on: 1.1–1.15, 2.1–2.3, 3.1–3.3, 4.1–4.6, 5.1–5.3, 6.1, 7.1–7.5, investigation-room/18 · Owns: no files (empty commit carrying the handoff note). The optional tasks 1.16, 1.17 and 2.4 are not required here.
  - Exit check: on the merged head, `npm ci` → exit 0; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0; `npx vitest --run src/presentation src/world/flashback src/ui/flashback src/ui/debrief src/locales src/app` → pass (the fake-clock tests of R22.12 included); `npm run test:e2e` → pass locally and in the CI `e2e` job (run URL in the note), with every investigation-room journey and the journeys of 7.1–7.5.
  - Handoff evidence: commit `rewind-and-debrief/8: RD-M1 whole case, text first` (`git commit --allow-empty`). The note gives the exact commands `npm run build && npm run preview` (http://localhost:4173), the URL actually tried, Commands → actual results, Try it: the playtest steps below, Open: one remaining risk. It lists what RD-M2 still adds: the Web Audio port and every ACT3 and ACT4 sound, the ACT3 `pressure` writes and the held ringtone, the spinning clock and VHS noise, the Beat 1 flash, fireworks and "Ting!", message-arrival motion and phone vibration, the Beat 3 shake, the three Consequence_Scenes, the Reduce replacements of those effects, the PNG Rule Card and the journeys R22.3, R22.4, R22.5, R22.10 and R22.15. It also notes that deployment of `dist/` (CD) is not set up yet.
  - Review: required (playtest of branch C and of A and B text + VI/EN copy review). Someone other than the implementer plays the build in a desktop browser and records browser, OS and result in the PR: menu → Start → Case #01 → investigate to the Reconstruct press → the room goes dark, the Seat_View lights up in Beat 1 → `[Confirm]` shows `+2,400,000 VND RECEIVED` and the explanation → Continue through Beats 2 and 3 (the balance turns red) → Beat 4 messages arrive in order and the Phone_Action_Buttons enable only after Minh's call shows → `Answer` (branch C) → Consequence → Continue → the debrief with `DECODED`, five results, two alternatives and two links → "Play Case #01 again" → CASE_BRIEFING. The reviewer then plays `Transfer` (A: 20,000,000 VND lost) and `Decline` (B: kept) and reads their Consequence and debrief text, switches VI and EN in the Pause_Menu during Beat 2 and on the debrief, and reviews the VI and EN copy of the four Beats, the captions, the Consequences and the debrief.
  - Ensure all tests pass, ask the user if questions arise.

### RD-M2 — Rule Card, animations and extended journeys

Order inside RD-M2: the controller's `pressure` and sound additions (9) and the Web Audio port (10); the World and UI effects (11 and 12); the Rule Card (13); the extended journeys (14); the checkpoint (15). Every RD-M2 task starts from a base that contains checkpoint 8, so every RD-M1 check keeps passing. RD-M2 keeps the step schedule of RD-M1 and changes no step offset.

- [ ] 9. Add `pressure`, the held ringtone and sound hold to the controller
  - Parallel: 9.1 runs first. 9.2 and 9.3 own disjoint test files and need only 9.1, so they run in parallel. 9.1 can run beside 10.1 and tasks 11, 12 and 13 because their Owns are disjoint.
  - [ ] 9.1 Add the ACT3 `pressure` writes, the held ringtone and sound pause and resume to the controller
    - ID: rewind-and-debrief/9.1
    - Covers: R9.3, R9.4, R9.12, R9.13, R17.6, R22.14; design "Controller (`controller.ts`)" items 4–6, "Heartbeat and red border (investigation-room's single renderer and player)", "Beat 4 states" (sound cells), DD-16
    - Depends on: 8
    - Owns: `src/presentation/controller.ts`, `src/presentation/controllerPressure.test.ts`, `src/presentation/controllerAudio.test.ts`
    - Work:
      - `pressure`: write `{ on: true, periodMs: 450 }` through `writers.pressure`, tagged with the Beat 4 Run, at the `beat4.enter` step and at the adoption of Beat 4 with no Final_Choice (adoption plays no sound); write `{ on: false }` in the same Run, still in ACT3, in the state listener that sees `getFinalChoice` or `getConsequence` become non-null, which runs inside the `choose` dispatch, so that `pressure` is off no later than the first render of the Consequence_Screen. Write nothing when the Phase leaves ACT3, nothing on a Run change and nothing when the pause opens or closes: investigation-room's single `RedBorder` and `HeartbeatPlayer` hold and continue through `pressurePlayback`.
      - Ringtone: after the `beat4` sequence ends, take over its loop handles through the accessor of 1.2; pause them at their position while `pauseOpen` is true, resume them when it turns false, and stop them on a Final_Choice, on a Run change and on leaving ACT3. A Restart confirmed while paused stops them instead of resuming.
      - Sounds: a pause holds each sound of the running sequence at its position and a resume continues it; no cue is replayed; no cue of an earlier Run plays after a Restart however far the clock advances.
    - Exit check: `npx vitest --run src/presentation/controllerPressure.test.ts src/presentation/controllerAudio.test.ts src/presentation/controller.test.ts src/presentation/controllerBeat4.test.ts` → pass with the RD-M1 controller tests unchanged. `controllerPressure`: `pressure` on from `beat4.enter` and off in the `choose` dispatch, read off at the first render of the Consequence_Screen; every controller write happens while `getPhase` is ACT3; after `proceedFromConsequence()` it reads off in ACT4 and the controller wrote nothing in that dispatch; after a Restart confirmed from Beat 4 with `pressure` on (paused and unpaused), it reads off right after the `confirmRestart()` dispatch with the channel's reset subscribed before or after the controller, and the controller wrote nothing in that dispatch. `controllerAudio` with `FakeAudio`: each cue plays once; a vibration and a ping per officer message; the ringtone starts at `call`; a pause holds every live handle, the ringtone included, at its `positionMs` and a resume continues it; the ringtone stops on a Final_Choice; after a Restart every handle of the old Run is stopped and no `play` follows; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/9.1: controller pressure writes and sound hold`. Note fields: Task rewind-and-debrief/9.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two new test files, Open: none expected.
    - _Requirements: 9.3, 9.4, 9.12, 9.13, 17.6, 22.14_

  - [ ] 9.2 Write Property 4 and add the `pressure` clauses to Property 12
    - ID: rewind-and-debrief/9.2
    - Covers: R9.4, R9.12, R9.13, R17.6, R22.14; design "Property 4", "Property 12"
    - Depends on: 9.1
    - Owns: `src/presentation/props/p04-sounds.test.ts`, `src/presentation/props/p12-stale-contract.test.ts`
    - Work: Property 4: for any sequence with cues and any interleaving of pauses and resumes, each cue is played exactly once, a handle's `positionMs` equals the running time since it started and does not advance while paused, a pause pauses every live handle (the held ringtone included), a resume resumes the same handles, and after a Run change every handle of the old Run is stopped. Tag `// Feature: rewind-and-debrief, Property 4: Sounds play once and hold their position`. Property 12 (the file that 1.15 created): add the `pressure` clauses of the design: every `pressure` write is tagged with the Run current at the write and happens only while `getPhase` is ACT3; none in the listener round of a Run change or of the Action that takes the Run out of ACT3; after each processed Action `getPressure(getRunIdentity())` is off unless the stored tag equals the current Run, whichever listener ran first; it is off whenever `getPhase` is ACT4.
    - Exit check: `npx vitest --run src/presentation/props/p04-sounds.test.ts src/presentation/props/p12-stale-contract.test.ts` → pass with ≥ 100 runs each; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/9.2: property 4 and property 12 pressure clauses`. Note fields: Task rewind-and-debrief/9.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: none expected.
    - _Requirements: 9.4, 9.12, 9.13, 17.6, 22.14_

  - [ ] 9.3 Write the Beat 4 sound cells of the state table
    - ID: rewind-and-debrief/9.3
    - Covers: R9.12, R9.13, R17.6, R22.14; design "Beat 4 states" (sound cells), "Testing Strategy" (fake audio)
    - Depends on: 9.1
    - Owns: `src/ui/flashback/beat4Sounds.test.tsx`
    - Work: example tests for the sound parts of the Beat 4 states table with `FakeClock` and `FakeAudio` against the real store and the real screens: `running` (a vibration and a ping per officer message, the ringtone from `call`); `done` (the ringtone continues at a fixed rhythm and no new cue starts, R12.4); `chosen` (the ringtone stops and `pressure` reads off in the `choose` dispatch); Pause opens then closes (every Beat 4 sound held at its position and continued from it, no sound replayed); Restart confirmed (every handle stopped, no cue of the old Run afterwards); remount and Language change (no sound replayed). The border and the heartbeat under pause are investigation-room's tests; this file checks only that this spec writes no `pressure` on pause open or close.
    - Exit check: `npx vitest --run src/ui/flashback/beat4Sounds.test.tsx` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/9.3: beat 4 sound state cells`. Note fields: Task rewind-and-debrief/9.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 9.12, 9.13, 17.6, 22.14_

- [ ] 10. Add the Web Audio port
  - Parallel: 10.1 is the only Integration task of its wave and the only writer of `src/app` in it.
  - [ ] 10.1 Build the Web Audio port and the cues, and replace the silent port (Integration, RD-M2 audio)
    - ID: rewind-and-debrief/10.1
    - Covers: R3.1, R6.3, R9.3; design "`src/app`" (Web Audio port), "Ports (`ports.ts`)", "Dependencies and handoffs"
    - Depends on: 8
    - Owns: `src/app/webAudioPort.ts`, `src/app/webAudioPort.test.ts`, `src/app/cues.ts`, `src/app/presentation.ts`, `src/app/presentation.test.ts`, `src/world/assets/CREDITS.md`, `src/app/assets/audio/` (only if a recorded file is used)
    - Work:
      - `createWebAudioPort` implements `AudioPort`. The audio context is created and resumed only after the first Player gesture (matching `investigation-room` R4.6); before it, `play` returns a handle with the same position behavior and no output. Each handle keeps `positionMs` that advances only while resumed; `pause()` holds the position and `resume()` continues from it; `loop` repeats (the ringtone); `stop()` ends it. A blocked or failed context never throws out of `play`. The port takes no Reduce-effects input: the sounds are the same with Reduce effects on and off (R18.5).
      - `cues.ts` holds the recipe of each of the seven cues (`rewindCassette`, `heavyBreathing`, `ting`, `messagePing`, `phoneVibrate`, `ringtone`, `frozenThud`), synthesized with oscillators and filtered noise, or from a short CC0 recording. There is no heartbeat cue: `HeartbeatPlayer` of investigation-room is the only heartbeat. Any recorded file lives in `src/app/assets/audio/`, is bundled by Vite and has its URL and license appended to `src/world/assets/CREDITS.md`; no cue is fetched at play time (R21.2).
      - `src/app/presentation.ts` passes the Web Audio port to the controller in place of `createSilentAudioPort()`. `src/app/app.css` is not edited: the Rule Card font is loaded with the `FontFace` API (13.3), so no `@font-face` rule is needed.
    - Exit check: `npx vitest --run src/app/webAudioPort.test.ts src/app/presentation.test.ts` → pass with a fake audio-context factory (no output before the first gesture; position advances only while resumed; pause and resume hold and continue; a loop repeats; an error in the context is swallowed; `createPresentation` uses this port and the browser `Clock`); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/10.1: web audio port and cues`. Note fields: Task rewind-and-debrief/10.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run preview`, click once, play to the Reconstruct press and hear the cassette and the breathing, Open: whether any recorded file was used and its license.
    - _Requirements: 3.1, 6.3, 9.3_

- [ ] 11. Add the World effects
  - Parallel: 11.1, 11.2 and 11.3 own disjoint files and need only 8, so they run in parallel.
  - [ ] 11.1 Add the Reduce-effects fades to the Flashback lights
    - ID: rewind-and-debrief/11.1
    - Covers: R3.1, R18.2; design "`src/world/flashback`" (`FlashbackLights.tsx`, M2 Reduce fades), "Fixed data" (rewind light cut), DD-17
    - Depends on: 8
    - Owns: `src/world/flashback/lightModes.ts`, `src/world/flashback/lightModes.test.ts`, `src/world/flashback/FlashbackLights.tsx`
    - Work: add a pure `lightLevelAt(from, to, elapsedSinceStepMs, durationMs)` to `lightModes.ts` and use it in `FlashbackLights`. With Reduce effects off the lights go dark at the `cut` step and come up at `relight` as in the design; with Reduce effects on every light change of the Flashback lights (the `relight` and the Beat 3 `frozen` shift to cold red) is a gradual fade of at least 500 ms that starts at the same step as the full variant. Fades advance with `presentationClock`, so they freeze while paused. The Present lights of the rewind are faded by `PresentProps` (investigation-room); this task adds no fade to them. Durations come from `variantOf` of the effect catalogue.
    - Exit check: `npx vitest --run src/world/flashback/lightModes.test.ts` → pass (the level is monotone between the two modes; the reduced duration is ≥ 500 ms; both variants start at the same step; the level is frozen while the clock is held); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0. The rendered fade is checked by 14.3.
    - Handoff evidence: commit `rewind-and-debrief/11.1: flashback light fades`. Note fields: Task rewind-and-debrief/11.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: the full-variant fade durations chosen.
    - _Requirements: 3.1, 18.2_

  - [ ] 11.2 Add the Beat 3 shake and the `data-shake` marker to the camera rig
    - ID: rewind-and-debrief/11.2
    - Covers: R8.6, R18.4; design "`src/world/flashback`" (`CameraRig.tsx`, M2 shake), "Residual risks" (shake marker), DD-8
    - Depends on: 8
    - Owns: `src/world/flashback/cameraRig.ts`, `src/world/flashback/cameraRig.test.ts`, `src/world/flashback/CameraRig.tsx`
    - Work: `cameraRigFrame` adds a deterministic camera jitter (a fixed pattern of presentation time, no `Math.random`) during a short fixed window that starts at the Beat 3 `frozen` step, so the canvas shakes and DOM text never moves (R19.3). With Reduce effects on the jitter is zero; the motionless highlight that replaces it is the Beat 3 panel's (12.3). `CameraRig.tsx` sets `data-shake="on"` on the canvas element during the window and `"off"` otherwise. The pure frame test of 2.3 stays and gains these cases.
    - Exit check: `npx vitest --run src/world/flashback/cameraRig.test.ts` → pass (zero offset outside the window and under Reduce effects; the same offset for the same time; the window starts at `frozen`; the one-owner-per-frame test of 2.3 still passes); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/11.2: beat 3 camera shake`. Note fields: Task rewind-and-debrief/11.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: the amplitude and window chosen.
    - _Requirements: 8.6, 18.4_

  - [ ] 11.3 Add the phone vibration
    - ID: rewind-and-debrief/11.3
    - Covers: R7.2, R9.3, R18.4; design "`src/world/flashback`" (`PhoneVibration.tsx`), requirements C-9
    - Depends on: 8
    - Owns: `src/world/flashback/phoneVibration.ts`, `src/world/flashback/phoneVibration.test.ts`, `src/world/flashback/PhoneVibration.tsx`, `src/world/flashback/FlashbackProps.tsx`
    - Work: `phoneVibration.ts` is a pure `phoneOffsetAt(elapsedMs, kind, reduce)`: the phone prop shakes for a short fixed window at each text-message arrival step (`g1`–`g4` of `beat2`; `officer`, `follow1`, `follow2` of `beat4`, read from `sequences.ts`), and never for Minh's call, the only call. With Reduce effects on the offset is zero. `PhoneVibration.tsx` applies it to the phone block, and `FlashbackProps.tsx` wraps the phone block in it. The motionless highlight under Reduce effects is shown by the panels (12.3).
    - Exit check: `npx vitest --run src/world/flashback/phoneVibration.test.ts src/world/flashback/flashbackBlocks.test.ts` → pass (an offset only inside the windows of the text-message steps; none at `call`; zero under Reduce effects; the block list is unchanged); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/11.3: phone vibration`. Note fields: Task rewind-and-debrief/11.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 7.2, 9.3, 18.4_

- [ ] 12. Add the UI effects
  - Parallel: 12.1, 12.2, 12.3 and 12.4 own disjoint files and need only 8, so they run in parallel. 12.5 needs all four and 11.1–11.3. Every effect starts at the step that the same effect has in RD-M1 and sits below the Evidence_Text of an open panel (R19.2).
  - [ ] 12.1 Add the spinning clock and the VHS noise to the Rewind screen
    - ID: rewind-and-debrief/12.1
    - Covers: R3.1, R3.7, R18.2; design "`src/ui/flashback`" (`SpinClock.tsx`, `VhsNoise.tsx`), "Fixed data" (VHS noise, spin clock), "Pure helpers" (`rewindClock.ts`), DD-10
    - Depends on: 8
    - Owns: `src/ui/flashback/SpinClock.tsx`, `src/ui/flashback/SpinClock.test.tsx`, `src/ui/flashback/VhsNoise.tsx`, `src/ui/flashback/VhsNoise.test.tsx`, `src/ui/flashback/vhsNoise.css`, `src/ui/flashback/RewindScreen.tsx`, `src/ui/flashback/RewindScreen.test.tsx`, `src/ui/flashback/Act3Hud.tsx`, `src/ui/flashback/Act3Hud.test.tsx`
    - Work:
      - `SpinClock` runs a `requestAnimationFrame` loop started in an effect with cleanup, reads `presentationClock.elapsedMs()` and shows `spinClockLabel(elapsed, reduce)` while the rewind runs, counting down from `23:40`; when it returns `null` it shows the label of `getClockLabel`. It freezes while paused. `Act3Hud` uses it in place of the static label of 4.1.
      - `VhsNoise` is a non-interactive layer that `RewindScreen` mounts below the HUD text, from the `noise` step until `done`: animated noise in the full variant, a still dim overlay in the reduced variant, both from `variantOf`. When it ends the HUD text and the screen show at full contrast. Markers: `data-testid="vhs-noise"` with `data-variant` (`full` or `still`) and `data-testid="spin-clock"`.
    - Exit check: `npx vitest --run src/ui/flashback/SpinClock.test.tsx src/ui/flashback/VhsNoise.test.tsx src/ui/flashback/RewindScreen.test.tsx src/ui/flashback/Act3Hud.test.tsx` → pass in jsdom with `FakeClock` and a stubbed `requestAnimationFrame` (the label starts at `23:40`, never increases, ends on the `getClockLabel` text; with Reduce effects on it changes at most three times in any one-second window; frozen while paused; the noise element exists only between `noise` and `done` and carries the right variant; the 4.1 assertions still pass); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/12.1: spin clock and vhs noise`. Note fields: Task rewind-and-debrief/12.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run preview`, play to the Reconstruct press and watch the rewind, Open: whether the noise layer is portalled to the Effect_Layer or stacked inside the ACT3 overlay.
    - _Requirements: 3.1, 3.7, 18.2_

  - [ ] 12.2 Add the Beat 1 green flash and fireworks
    - ID: rewind-and-debrief/12.2
    - Covers: R6.3, R18.3; design "`src/ui/flashback`" (`GreenFlash.tsx`, `Fireworks.tsx`), "Fixed data" (Beat 1 flash)
    - Depends on: 8
    - Owns: `src/ui/flashback/GreenFlash.tsx`, `src/ui/flashback/GreenFlash.test.tsx`, `src/ui/flashback/Fireworks.tsx`, `src/ui/flashback/Fireworks.test.tsx`, `src/ui/flashback/greenFlash.css`, `src/ui/flashback/Beat1Panel.tsx`, `src/ui/flashback/Beat1Panel.test.tsx`
    - Work: at the `result` step of `beat1Result`, `Beat1Panel` flashes the laptop screen bright green once and shows small fireworks (the "Ting!" sound is the sequencer cue, played through the port of 10.1). In the reduced variant of `variantOf` it shows one gradual green tint of at least 500 ms and a still highlight instead. The effect layer is below the result text and the explanation, which keep their contrast, and no effect appears at a step other than `result`. No remount replays the effect (the effect shows only while the `result` step is the current step of the running sequence).
    - Exit check: `npx vitest --run src/ui/flashback/GreenFlash.test.tsx src/ui/flashback/Fireworks.test.tsx src/ui/flashback/Beat1Panel.test.tsx` → pass in jsdom with `FakeClock` (the flash starts at `result` in both variants; the reduced tint lasts ≥ 500 ms and shows no flash; a remount at `done` shows no effect; the result text is present and not covered; the 4.2 assertions still pass); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/12.2: beat 1 flash and fireworks`. Note fields: Task rewind-and-debrief/12.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: play to Beat 1 and press `[Confirm]`, Open: none expected.
    - _Requirements: 6.3, 18.3_

  - [ ] 12.3 Add the message-arrival motion to Beats 2–4
    - ID: rewind-and-debrief/12.3
    - Covers: R7.2, R18.4; design "`src/ui/flashback`" (message-arrival motion), "Component split by milestone" (RD-M2 UI effects), requirements C-9
    - Depends on: 8
    - Owns: `src/ui/flashback/MessageArrival.tsx`, `src/ui/flashback/MessageArrival.test.tsx`, `src/ui/flashback/arrivals.css`, `src/ui/flashback/Beat2Panel.tsx`, `src/ui/flashback/Beat2Panel.test.tsx`, `src/ui/flashback/Beat3Panel.tsx`, `src/ui/flashback/Beat3Panel.test.tsx`, `src/ui/flashback/Beat4Panel.tsx`, `src/ui/flashback/Beat4Panel.test.tsx`
    - Work: `MessageArrival` wraps an item that appears at a step (the Beat 2 group messages, the "Master Quang" messages, the officer messages, Minh's incoming call). In the full variant it plays a short arrival motion at the step; in the reduced variant (`variantOf('messageArrival')`) it shows a motionless highlight. An item already shown, or shown by a remount or an adoption, plays no arrival. In Beat 3 the reduced variant also shows a motionless highlight on the frozen balance line at the `frozen` step, in place of the canvas shake (11.2). Arrival motion never covers an earlier item, the Phone_Action_Buttons or their captions.
    - Exit check: `npx vitest --run src/ui/flashback/MessageArrival.test.tsx src/ui/flashback/Beat2Panel.test.tsx src/ui/flashback/Beat3Panel.test.tsx src/ui/flashback/Beat4Panel.test.tsx` → pass in jsdom with `FakeClock` (an arrival marker only at the item's own step; none after a remount; the reduced variant has a highlight and no motion class; the 4.2 and 4.3 assertions still pass); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/12.3: message arrival motion`. Note fields: Task rewind-and-debrief/12.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: play through Beats 2–4 and watch the messages arrive, Open: none expected.
    - _Requirements: 7.2, 18.4_

  - [ ] 12.4 Build the three Consequence_Scenes
    - ID: rewind-and-debrief/12.4
    - Covers: R11.2, R11.3, R11.4; design "`src/ui/flashback`" (`ConsequenceScene.tsx`), "Fixed data" (`consequenceScene`), `roomLookFor` (neutral phone)
    - Depends on: 8
    - Owns: `src/ui/flashback/ConsequenceScene.tsx`, `src/ui/flashback/ConsequenceScene.test.tsx`, `src/ui/flashback/consequenceScene.css`, `src/ui/flashback/ConsequenceScreen.tsx`, `src/ui/flashback/ConsequenceScreen.test.tsx`
    - Work: `ConsequenceScene` shows one scene by `getConsequence().outcome`, using the scene caption keys that 3.1 added, in the scene area of `ConsequenceScreen`, starting at the `scene` step of `consequence`: bad (the 20,000,000 VND deducted at once and the "Lt. Col. Hung" account blocking Ms. Lan), neutral (Minh's call declined and the phone turning off, Ms. Lan left alone in the room; the phone prop with its screen off is the World's `phone: 'screenOff'`, 2.1 and 2.2), best (Ms. Lan telling Minh the truth, saving screenshots of the domain, the account number and the chat, and going to the ward police with Minh). The reduced variant has no motion. A scene shows nothing of the two other outcomes and nothing that states or implies a return of the 300,000,000 VND; the Continue control still appears at `settled`. Marker: `data-testid="consequence-scene"` with `data-outcome` (`bad`, `neutral`, `best`).
    - Exit check: `npx vitest --run src/ui/flashback/ConsequenceScene.test.tsx src/ui/flashback/ConsequenceScreen.test.tsx` → pass in jsdom for each outcome (the matching scene and marker only; no text of another outcome; reduced variant without motion; the 4.4 assertions still pass); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/12.4: consequence scenes`. Note fields: Task rewind-and-debrief/12.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: play the three choices and watch each scene, Open: none expected.
    - _Requirements: 11.2, 11.3, 11.4_

  - [ ] 12.5 Write the effect catalogue test with the real variants
    - ID: rewind-and-debrief/12.5
    - Covers: R18.2, R18.3, R18.4; design "Fixed data" (effect catalogue), "Testing Strategy" (effect catalogue test)
    - Depends on: 11.1, 11.2, 11.3, 12.1, 12.2, 12.3, 12.4
    - Owns: `src/ui/flashback/effectsCatalogue.test.tsx`
    - Work: for every effect of the catalogue in `src/presentation/effects.ts`, read the real timing or variant that its component or module uses (light fades, shake window, phone vibration, spin clock, green tint, arrival motion, scene) and check: the `full` and `reduced` variants share one trigger step (R18.1 still holds); reduced fades and the green tint last at least 500 ms; the reduced spin clock changes at most three times per second; the reduced shake and vibration offsets are zero; with the real step offsets of `sequences.ts` no one-second window holds more than three flash times (R18.7 still holds); every effect layer has a lower stacking order than the Evidence_Text of an open panel.
    - Exit check: `npx vitest --run src/ui/flashback/effectsCatalogue.test.tsx` → pass; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/12.5: effect catalogue test with real variants`. Note fields: Task rewind-and-debrief/12.5, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the test file, Open: none expected.
    - _Requirements: 18.2, 18.3, 18.4_

- [ ] 13. Build the PNG Rule Card
  - Parallel: 13.1 runs first, then 13.2, then 13.3, in separate waves. Task 13 runs beside tasks 9–12 because its Owns are disjoint, except that 13.3 edits `DebriefScreen.tsx` (5.3) and appends to `CREDITS.md` after 10.1 has merged.
  - [ ] 13.1 Build the Rule Card layout and contrast, and write Property 11
    - ID: rewind-and-debrief/13.1
    - Covers: R14.1, R14.4; design "Rule Card" (`ruleCard/layout.ts`, `ruleCard/contrast.ts`), "Property 11", DD-7, DD-11
    - Depends on: 8
    - Owns: `src/ui/debrief/ruleCard/layout.ts`, `src/ui/debrief/ruleCard/layout.test.ts`, `src/ui/debrief/ruleCard/contrast.ts`, `src/ui/debrief/ruleCard/contrast.test.ts`, `src/ui/debrief/ruleCard/props/p11-rule-card-layout.test.ts`
    - Work: `layout.ts` is pure: `layoutCard({ title, rules, width: 1080, height: 1920, measure })` normalizes whitespace, wraps words so that no line is wider than the available width, keeps the rule text at 40 px or more, and splits a word only when that word alone is wider than a line (the pieces concatenate to the word). `contrast.ts` holds the contrast-ratio formula and the card palette, with ratio ≥ 4.5 between the rule text colour and its background. Property 11, tagged `// Feature: rewind-and-debrief, Property 11: Rule Card text fits and keeps its words`: for any title and rule strings (Vietnamese diacritics, very long words, extra whitespace) and any positive measure function, every line fits, the font size is ≥ 40 px and the lines joined with single spaces give the normalized input.
    - Exit check: `npx vitest --run src/ui/debrief/ruleCard/layout.test.ts src/ui/debrief/ruleCard/contrast.test.ts src/ui/debrief/ruleCard/props/p11-rule-card-layout.test.ts` → pass (the shipped VI and EN rule text, read from `debrief.rule.1` to `.3` in the engine locale files, fits 1080 × 1920 with an average-width measure; palette contrast ≥ 4.5; Property 11 with ≥ 100 runs); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/13.1: rule card layout, contrast and property 11`. Note fields: Task rewind-and-debrief/13.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the three test files, Open: the palette chosen.
    - _Requirements: 14.1, 14.4_

  - [ ] 13.2 Build the Rule Card drawing and export
    - ID: rewind-and-debrief/13.2
    - Covers: R14.1, R14.2, R14.3, R14.5, R14.6, R20.3; design "Rule Card" (`ruleCard/draw.ts`, `ruleCard/export.ts`), "Error Handling" (Rule Card), DD-11
    - Depends on: 13.1
    - Owns: `src/ui/debrief/ruleCard/draw.ts`, `src/ui/debrief/ruleCard/draw.test.ts`, `src/ui/debrief/ruleCard/export.ts`, `src/ui/debrief/ruleCard/export.test.ts`
    - Work: `drawCard(ctx, layout, palette)` draws the 1080 × 1920 card with the Canvas 2D API. `exportRuleCard` takes injected ports (font loader, canvas factory, download, `getRunIdentity`, language and rule texts) so that it is testable without a browser canvas. It captures the Language and the Run_Identity at the click (R20.3); waits for the shipped font to load, and on a rejection returns an error and draws nothing (R14.3, R14.6); draws and calls `toBlob('image/png')`, a `null` blob being an error; re-checks the Run_Identity and, if it changed, discards the blob and downloads nothing (R17.1 for the pending download); otherwise downloads `family-rule-card-vi.png` or `family-rule-card-en.png` through an object URL that is revoked afterwards (R14.2). It dispatches no Action and makes no network request (R14.5).
    - Exit check: `npx vitest --run src/ui/debrief/ruleCard/draw.test.ts src/ui/debrief/ruleCard/export.test.ts` → pass in jsdom with a fake canvas and context (call order font → draw → blob → run check → download; file name by Language; the Language captured at the click even if it changes during the font wait; a changed Run discards the card; font failure, draw failure and a `null` blob each return an error; no store dispatch and no `fetch`); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/13.2: rule card drawing and export`. Note fields: Task rewind-and-debrief/13.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: run the two test files, Open: none expected.
    - _Requirements: 14.1, 14.2, 14.3, 14.5, 14.6, 20.3_

  - [ ] 13.3 Add the Rule Card font, the download button and its place on the Debrief_Screen
    - ID: rewind-and-debrief/13.3
    - Covers: R13.9, R14.1, R14.3, R14.6; design "`src/ui/debrief`" (`RuleCardButton.tsx`, `assets/fonts/`), "Rule Card", DD-11
    - Depends on: 13.2
    - Owns: `src/ui/debrief/assets/fonts/` (the one font file and its license text), `src/ui/debrief/ruleCard/font.ts`, `src/ui/debrief/RuleCardButton.tsx`, `src/ui/debrief/RuleCardButton.test.tsx`, `src/ui/debrief/DebriefScreen.tsx`, `src/ui/debrief/DebriefScreen.test.tsx`, `src/world/assets/CREDITS.md`
    - Work: choose one font under the SIL Open Font License 1.1 or CC0 that covers the Vietnamese diacritics, ship its file and its license text in `src/ui/debrief/assets/fonts/`, and append its name, source URL and license to `src/world/assets/CREDITS.md`. `font.ts` imports the file with Vite's `?url` and exposes `{ family, load() }`, which builds a `FontFace`, loads it and adds it to `document.fonts`, so no `@font-face` rule and no edit of `src/app/app.css` is needed. `RuleCardButton` shows `[Download Family Rule Card]` (`ui.debrief.download`), calls `exportRuleCard` with the `ruleCardKeys` texts in the current Language once per activation, shows `ui.debrief.cardError` on failure and leaves every other Debrief_Screen control usable. `DebriefScreen` shows the button while `getDebrief` returns a value; the button is not the default focus.
    - Exit check: `npx vitest --run src/ui/debrief/RuleCardButton.test.tsx src/ui/debrief/DebriefScreen.test.tsx` → pass in jsdom (the button shows with a `getDebrief` value and not in the `null` notice; one export per activation; the error text shows and both Restart_Actions stay enabled; the 5.3 assertions still pass); `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0 and the font file is in `dist/assets`.
    - Handoff evidence: commit `rewind-and-debrief/13.3: rule card font, button and debrief placement`. Note fields: Task rewind-and-debrief/13.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run preview`, finish a run and download the card in VI and in EN, Open: the font chosen and its license.
    - _Requirements: 13.9, 14.1, 14.3, 14.6_

- [ ] 14. Write the RD-M2 journeys
  - Parallel: 14.1, 14.2, 14.3 and 14.4 own disjoint spec files and run in parallel. 14.5 imports the PNG header reader that 14.4 owns, so it follows 14.4. All journeys import `helpers.ts` from 7.1, run inside the network recorder and have no fixed wait.
  - [ ] 14.1 Write the one-journey-per-Phone_Action journeys (R22.3)
    - ID: rewind-and-debrief/14.1
    - Covers: R11.2, R11.3, R11.4, R22.3; design "Playwright" (22.3)
    - Depends on: 9.1, 10.1, 12.5
    - Owns: `tests/e2e/rewind-and-debrief/endings.spec.ts`
    - Work: three tests, one per Phone_Action (`Transfer 20,000,000 VND`, `Decline`, `Answer`), each in a fresh page started with `startJourney` and finished with `choosePhoneAction`. Each checks: the Consequence title, and the matching scene marker (`consequence-scene` with `data-outcome`); the 300,000,000 VND lost-before-23:15 line on all three; the 20,000,000 VND line (lost for `Transfer`, kept for `Decline` and `Answer`); on the debrief, "Act correctly" at Needs attention, Pass and Good, and "Share responsibly" at Needs attention, Needs attention and Good, with the share invitation on the first two; and that the two Alternative_Consequences are the other two outcomes. The expected strings are read as plain data from the EN locale file, not from the Engine_Store.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/rewind-and-debrief/endings.spec.ts` → pass; `git grep -n waitForTimeout -- tests/e2e/rewind-and-debrief` → no output; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/14.1: one journey per phone action`. Note fields: Task rewind-and-debrief/14.1, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run test:e2e -- tests/e2e/rewind-and-debrief/endings.spec.ts --headed`, Open: none expected.
    - _Requirements: 11.2, 11.3, 11.4, 22.3_

  - [ ] 14.2 Write the Transfer ending and Case #02 journey (R22.4)
    - ID: rewind-and-debrief/14.2
    - Covers: R22.4; design "Playwright" (22.4)
    - Depends on: 9.1, 10.1, 12.5
    - Owns: `tests/e2e/rewind-and-debrief/transfer-trap.spec.ts`
    - Work: in the `Transfer` ending journey press the Transfer_Button once during TRAP_01 (through the entry option that 7.1 recorded; if `playToAct3Handoff` offers none, stop and send a blocking request to the investigation-room spec owner), choose `Transfer 20,000,000 VND` in Beat 4, and on the debrief check the "Evaluate" level Needs attention and the mistaken-transfer line. Then press "Back to the case board", select Case #02 and check the Coming_Soon_Notice.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/rewind-and-debrief/transfer-trap.spec.ts` → pass; `git grep -n waitForTimeout -- tests/e2e/rewind-and-debrief` → no output; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/14.2: transfer trap and case 02 journey`. Note fields: Task rewind-and-debrief/14.2, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run test:e2e -- tests/e2e/rewind-and-debrief/transfer-trap.spec.ts --headed`, Open: how the TRAP_01 press was reached.
    - _Requirements: 22.4_

  - [ ] 14.3 Write the Reduce effects journey (R22.5)
    - ID: rewind-and-debrief/14.3
    - Covers: R18.2, R18.3, R18.4, R22.5; design "Playwright" (22.5)
    - Depends on: 9.1, 10.1, 12.5
    - Owns: `tests/e2e/rewind-and-debrief/reduce-effects.spec.ts`
    - Work: start with Reduce effects on from START_MENU (through the entry option that 7.1 recorded) and play to Beat 4, checking through the DOM, `data-*` markers and canvas screenshots: the rewind starts at the Reconstruct press with the still VHS variant (`vhs-noise` with `data-variant="still"`) and the spin clock changes at most three times in any one-second window of the page clock; the deposit result appears after `[Confirm]` with a green tint and no flash; in Beat 3 the Evidence_Text boxes keep their bounding boxes while the page clock passes `frozen`, the canvas carries `data-shake="off"` and two canvas screenshots taken across that window show no camera jitter; in Beat 4 the red border is steady (two screenshots of the border taken half a pulse period apart are equal; or investigation-room's steady marker, as merged in `investigation-room/9.4`); and the Phone_Action_Buttons become enabled.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/rewind-and-debrief/reduce-effects.spec.ts` → pass; `git grep -n waitForTimeout -- tests/e2e/rewind-and-debrief` → no output; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/14.3: reduce effects journey`. Note fields: Task rewind-and-debrief/14.3, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run test:e2e -- tests/e2e/rewind-and-debrief/reduce-effects.spec.ts --headed`, Open: how the steady border was observed.
    - _Requirements: 18.2, 18.3, 18.4, 22.5_

  - [ ] 14.4 Write the Rule Card size journey (R22.10)
    - ID: rewind-and-debrief/14.4
    - Covers: R14.1, R22.10; design "Playwright" (22.10)
    - Depends on: 13.3
    - Owns: `tests/e2e/rewind-and-debrief/rule-card-size.spec.ts`, `tests/e2e/rewind-and-debrief/pngHeader.ts`
    - Work: `pngHeader.ts` reads a PNG file's signature and the width and height from its IHDR bytes. The spec plays to the Debrief_Screen, activates `[Download Family Rule Card]`, waits for the download, and checks that the file is a PNG of 1080 × 1920 px.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/rewind-and-debrief/rule-card-size.spec.ts` → pass; `git grep -n waitForTimeout -- tests/e2e/rewind-and-debrief` → no output; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/14.4: rule card size journey`. Note fields: Task rewind-and-debrief/14.4, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run test:e2e -- tests/e2e/rewind-and-debrief/rule-card-size.spec.ts --headed`, Open: none expected.
    - _Requirements: 14.1, 22.10_

  - [ ] 14.5 Write the Rule Card VI and EN journey (R22.15)
    - ID: rewind-and-debrief/14.5
    - Covers: R20.3, R22.15; design "Playwright" (22.15)
    - Depends on: 14.4
    - Owns: `tests/e2e/rewind-and-debrief/rule-card-languages.spec.ts`
    - Work: on the Debrief_Screen, download the Rule_Card_PNG in VI and then, after switching the Language control to EN, in EN. Check each file with the reader of 14.4 (PNG, 1080 × 1920), that the two file names differ (`family-rule-card-vi.png` and `family-rule-card-en.png`) and that the two files' bytes differ.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/rewind-and-debrief/rule-card-languages.spec.ts` → pass; `git grep -n waitForTimeout -- tests/e2e/rewind-and-debrief` → no output; `npm run typecheck`, `npm run test`, `npm run lint` → exit 0.
    - Handoff evidence: commit `rewind-and-debrief/14.5: rule card vi and en journey`. Note fields: Task rewind-and-debrief/14.5, Base/Head shas, Files = Owns, Commands → actual results, Try it: `npm run build && npm run test:e2e -- tests/e2e/rewind-and-debrief/rule-card-languages.spec.ts --headed`, Open: none expected.
    - _Requirements: 20.3, 22.15_

- [ ] 15. Checkpoint RD-M2 — Rule Card, animations and extended journeys
  - ID: rewind-and-debrief/15 · Depends on: 9.1–9.3, 10.1, 11.1–11.3, 12.1–12.5, 13.1–13.3, 14.1–14.5 · Owns: no files (empty commit carrying the handoff note)
  - Exit check: on the merged head, `npm ci` → exit 0; `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` → exit 0; `npx vitest --run src/presentation src/world/flashback src/ui src/app src/locales` → pass (the fake-audio tests of R17.6 and R22.14 included); `npm run test:e2e` → pass locally and in the CI `e2e` job (run URL in the note), with every RD-M1 journey still passing.
  - Handoff evidence: commit `rewind-and-debrief/15: RD-M2 rule card, animations and extended journeys` (`git commit --allow-empty`). The note gives the exact commands `npm run build && npm run preview` (http://localhost:4173), the URL actually tried, Commands → actual results, Try it: the playtest steps below, Open: one remaining risk, plus the reminder that deployment of `dist/` (CD) is not set up yet.
  - Review: required (playtest with sound, Reduce effects comfort and Rule Card). Someone other than the implementer plays the build in a desktop browser with sound on and records browser, OS and result in the PR: the rewind (lights out, VHS noise, the clock spinning back from `23:40`, cassette and breathing); Beat 1 (green flash, fireworks, "Ting!"); Beat 2 (messages arrive with vibration); Beat 3 (the balance turns red and the canvas shakes while the text stays still); Beat 4 (vibration and pings, the ringtone, the heartbeat and the red border; opening the Pause_Menu holds every sound and the border, closing it continues them); the three Consequence_Scenes; the debrief with the Rule Card downloaded in VI and in EN and opened on a phone to check the diacritics and readability. The reviewer then plays again with Reduce effects on and confirms no flashing, no shake, a steady border and the same sounds.
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- **Start condition.** Every task starts only on a base that contains the merged docs PR (both room designs, the steering edit for `src/interaction` and `src/presentation`, and these task lists). Every RD-M2 task starts from a base that contains checkpoint 8.
- **Order with investigation-room.** If one implementer is free, finish IR-M1 (`investigation-room/6`) before starting 1.1. Once `investigation-room/2.1` has merged, 1.1 may run beside IR-M1 work: it owns only files under `src/presentation`.
- **Earliest-start conditions from investigation-room.** The graph below lists only this spec's tasks, so the cross-spec dependencies are written here. 1.1 needs `investigation-room/1.1` and `investigation-room/2.1`. 2.1 and 2.2 need `investigation-room/2.3`. 2.3 needs `investigation-room/3.1` and `investigation-room/3.2`. 3.1 needs `investigation-room/11.1` and must merge before `investigation-room/14.1` starts. 3.2 needs `investigation-room/7.1`. 4.1 needs `investigation-room/2.7` and `investigation-room/9.6`. 5.1 and 5.2 need `investigation-room/2.7`. 6.1 needs `investigation-room/16.1`. 7.1 needs `investigation-room/17.1`, `investigation-room/9.13` and `investigation-room/2.6`. Checkpoint 8 needs `investigation-room/18`. A task in an early wave can therefore start later than a task in a later wave: the wave number orders this spec's own dependencies only.
- **IDs that can start as soon as `investigation-room/2.1` has merged** (with `investigation-room/1.1`): 1.1 alone. After 1.1 has merged: 1.2, 1.3, 1.4, 1.5 and 1.6 (1.5 and 1.6 also need only 1.1). After those: 1.7 (needs 1.2, 1.3, 1.5 and 1.6), 1.10 (needs 1.2) and 1.17 (needs 1.4). After 1.7: 1.8, 1.9, 1.11–1.16. 2.1 can start once 1.3 and `investigation-room/2.3` have merged. None of these touches a file outside `src/presentation` and `src/world/flashback`.
- **Safe in parallel, per wave** (disjoint Owns, dependencies met inside this spec):
  - Wave 0: 1.1, 3.1 and 3.2. Task 3.1 is the wave's only Integration task.
  - Wave 1: 1.2, 1.3, 1.4, 1.5, 1.6, 3.3, 5.1, 5.2.
  - Wave 2: 1.7, 1.10, 1.17, 2.1, 5.3. Wave 3: 1.8, 1.9, 1.11–1.16, 2.2, 2.4, 4.1.
  - Wave 4: 2.3, 4.2, 4.3, 4.4. Wave 5: 4.5. Wave 6: 4.6 and 6.1 (6.1 is Integration, wiring). Wave 7: 7.1. Wave 8: 7.2–7.5. Wave 9: checkpoint 8.
  - Wave 10: 9.1, 10.1, 11.1, 11.2, 11.3, 12.1, 12.2, 12.3, 12.4, 13.1. Task 10.1 is the wave's only Integration task.
  - Wave 11: 9.2, 9.3, 12.5, 13.2. Wave 12: 13.3, 14.1, 14.2, 14.3. Wave 13: 14.4. Wave 14: 14.5. Wave 15: checkpoint 15.
- **One implementer writes a file at a time.** These files are owned by tasks in different waves: `src/presentation/controller.ts` (1.7, 9.1), `src/presentation/props/p12-stale-contract.test.ts` (1.15, 9.2), `src/world/flashback/lightModes.ts` and its test with `FlashbackLights.tsx` (2.2, 11.1), `src/world/flashback/cameraRig.ts`, its test and `CameraRig.tsx` (2.3, 11.2), `src/world/flashback/FlashbackProps.tsx` (2.2, 11.3), `src/ui/flashback/RewindScreen.tsx` and `Act3Hud.tsx` with their tests (4.1, 12.1), `Beat1Panel.tsx` (4.2, 12.2), `Beat2Panel.tsx`, `Beat3Panel.tsx` (4.2, 12.3), `Beat4Panel.tsx` (4.3, 12.3), `ConsequenceScreen.tsx` (4.4, 12.4), `src/ui/debrief/DebriefScreen.tsx` and its test (5.3, 13.3), `src/app/presentation.ts` and its test (6.1, 10.1), and `src/world/assets/CREDITS.md` (`investigation-room/3.1`, 10.1, 13.3). The later task starts from a base that already contains the earlier task's merge; two open branches never write the same file.
- **Integration tasks and windows.** This spec has three: 3.1 (wave 0), 6.1 (wave 6) and 10.1 (wave 10), one per wave. Integration tasks of the two specs never run at the same time. 3.1 owns the UI locale files that `investigation-room/14.1` also owns, so it is scheduled right after `investigation-room/11.1` has merged and merges before `investigation-room/14.1` starts, which lists it in its Depends on; the investigation-room tasks 12.1–12.8 and checkpoint 13 edit no locale file and run beside it. 6.1 follows `investigation-room/16.1`, and no later investigation-room Integration task exists, so the two cannot collide. 10.1 starts after checkpoint 8, which already waits for `investigation-room/18`. A missing UI_Text_Key or config change found by a component task is reported to the integrator, not added by the component task.
- **File choices that fill gaps in the design** (no behavior change): `createSilentAudioPort()` lives in `src/presentation/ports.ts` and `src/app/presentation.ts` uses it; the pure `scenePlanFor` (the table of "Present props and the switch"), `flashbackBlocks.ts` and `lightModes.ts` hold the rules of the World components so that they are tested in node; the effect catalogue has eight entries (the design's six plus `messageArrival` and `consequenceScene`); the RD-M1 HUD shows `spinClockLabel(0, reduce)` while the rewind runs; `VhsNoise` is mounted by `RewindScreen` below the HUD text (12.1 records whether it is portalled to the Effect_Layer); the Rule Card font is loaded with the `FontFace` API in `ruleCard/font.ts`, so no `@font-face` rule and no edit of `src/app/app.css` is needed; the RD-M1 stylesheets are `flashback.css` (4.5) and `debrief.css` (5.3), and each RD-M2 effect owns a small stylesheet; the effect catalogue test with the real variants is its own task, 12.5, because it needs 12.1–12.4 and 11.1–11.3; the `pressure` clauses of Property 12 are added in 9.2 because the RD-M1 controller writes no `pressure`; the App-level checks of 6.1 are in the new file `src/app/rewindDebrief.integration.test.tsx`; the E2E markers are listed in "Conventions for every task".
- **Journey helper options (resolved).** `investigation-room/17.1` now specifies `playToAct3Handoff(page, { language, reduceEffects, pressTransferOnce })` and `restartToBriefing(page)` in `tests/e2e/helpers/journey.ts`. They serve 7.2 (start in VI), 7.3 (second Run from CASE_BRIEFING), 14.2 (one Transfer press during TRAP_01) and 14.3 (Reduce effects on from START_MENU). Task 7.1 confirms they exist on its base; a missing one is a blocking request to the investigation-room spec owner, because this spec does not edit `tests/e2e/helpers/**`.
- **Optional tasks** (`*`): 1.16, 1.17 and 2.4. Every other task is required, including Properties 4, 11 and 12 and the journeys, because the requirements list them in the milestone exit checks.
- **Outside this plan** (not code): the independent playtest and the VI/EN copy review at checkpoint 8, the playtest with sound, the Reduce effects comfort check and the Rule Card check on a phone at checkpoint 15, and deployment of `dist/` (CD).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "3.1", "3.2"] },
    { "id": 1, "tasks": ["1.2", "1.3", "1.4", "1.5", "1.6", "3.3", "5.1", "5.2"] },
    { "id": 2, "tasks": ["1.7", "1.10", "1.17", "2.1", "5.3"] },
    { "id": 3, "tasks": ["1.8", "1.9", "1.11", "1.12", "1.13", "1.14", "1.15", "1.16", "2.2", "2.4", "4.1"] },
    { "id": 4, "tasks": ["2.3", "4.2", "4.3", "4.4"] },
    { "id": 5, "tasks": ["4.5"] },
    { "id": 6, "tasks": ["4.6", "6.1"] },
    { "id": 7, "tasks": ["7.1"] },
    { "id": 8, "tasks": ["7.2", "7.3", "7.4", "7.5"] },
    { "id": 9, "tasks": ["8"] },
    { "id": 10, "tasks": ["9.1", "10.1", "11.1", "11.2", "11.3", "12.1", "12.2", "12.3", "12.4", "13.1"] },
    { "id": 11, "tasks": ["9.2", "9.3", "12.5", "13.2"] },
    { "id": 12, "tasks": ["13.3", "14.1", "14.2", "14.3"] },
    { "id": 13, "tasks": ["14.4"] },
    { "id": 14, "tasks": ["14.5"] },
    { "id": 15, "tasks": ["15"] }
  ]
}
```
