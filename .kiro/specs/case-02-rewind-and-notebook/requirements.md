# Requirements Document: Case #02 Rewind, Margaret POV & The Notebook (`case-02-rewind-and-notebook`)

## Introduction

`case-02-rewind-and-notebook` specifies the second half of **Case #02: The Other End** (*Hồ sơ #02 — Đầu dây bên kia*) starting from the `PRESS_CASE02_RECONSTRUCT` handoff (`ACT2 → ACT3`): the `C2_SCARE_06` tape-seek blackout rewind (`20:45 → 19:12`), the same 1920s Ohio Study-Parlor (`MargaretStudyRoom`) in its pre-call dusk state (`19:12–19:14`) with zero `<Canvas>` remount, the four player-paced zero-countdown Margaret Wilson POV steps (`BEAT_1`, `BEAT_2`, `DECISION`, `OUTCOME`), the staged `Case02ChoiceGate` single-choice lock, the procedural WebAudio synthesizer cues in `src/app/case02Sound.ts`, the `ACT4` *The Notebook* debrief (fountain-pen investigator inscription, closing dialogue, three summary rows, 4-Pillar Epistemic Review, inline `19:14` read-only simulator, WCAG-verified `1080 × 1920` dark-archival walnut-and-brass PNG Rule Card, verified official FTC resource, live `VI`/`EN` toggle, and replay/board navigation), and the strictly headless Playwright acceptance suite in `tests/e2e/case-02-rewind-notebook.spec.ts`.

**Sources of truth:**
1. Canonical plot, evidence, POV reactions, and debrief brief: [`docs/story/CASE_02_THE_OTHER_END.md`](../../../docs/story/CASE_02_THE_OTHER_END.md) and expanded bilingual scripts [`docs/story/case-02-the-other-end.md`](../../../docs/story/case-02-the-other-end.md) (EN) / [`docs/story/case-02-the-other-end.vi.md`](../../../docs/story/case-02-the-other-end.vi.md) (VI).
2. Steering rules and repo boundaries: [`.kiro/steering/product.md`](../../steering/product.md), [`.kiro/steering/tech.md`](../../steering/tech.md), [`.kiro/steering/structure.md`](../../steering/structure.md), `AGENTS.md`, `eslint.config.js`, `src/presentation/boundary.test.ts`, `src/ui/selectors-only.test.ts`, and `src/interaction/pointerLock.clickSites.test.ts`.
3. Companion Case #02 specs:
   - [`case-02-the-other-end`](../case-02-the-other-end/requirements.md) (`C2E`): owns `src/engine/case02/**`, `src/cases/{case02Schema,validateCase02,case-02}.ts`, `src/locales/case02.{en,vi}.ts`, and `src/app/case02Bridge.ts`.
   - [`case-02-investigation-study`](../case-02-investigation-study/requirements.md) (`C2I`): owns `ACT1`/`ACT2` room navigation, `MargaretStudyRoom` geometry, `Case02PresentScene`, `InvestigatorPenlightRig`, `Case02Scares` (`C2_SCARE_01`–`C2_SCARE_05`), the five forensic tools, `Case02Board`, and `tests/e2e/helpers/virtualPointerLock.ts`.
   - [`case-02-environment-art`](../case-02-environment-art/requirements.md) (`C2A`): owns the 18 procedural Mulberry32 `THREE.DataTexture` materials (`src/world/case02/case02Textures.ts`), parametric study props (`GrandfatherClock3D`, `AllInOneMonitor3D`, `SpiralPlanner3D`, `BankersLamp3D`, `BayWindowAlcove`), and 5 narrative vector SVG illustrations (`src/ui/case02/art/`).
4. Architectural baseline: [`.kiro/specs/rewind-and-debrief/requirements.md`](../rewind-and-debrief/requirements.md) (Case #01), kept 100% unmodified.

**IDs.** Criteria use stable `R<requirement>.<item>` IDs. Architectural decisions are `D-<n>`; cross-spec handoffs are `H-<n>`.

**Transition owner split (`ACT2 → ACT3 → ACT4`).** Exactly one spec owns each step of the `PRESS_CASE02_RECONSTRUCT` transition so no two layers contend over Pointer Lock, the `<Canvas>`, or audio:

| Step | Owner |
|---|---|
| Rendering `Case02Board` and dispatching `pressCase02Reconstruct()` once when all 3 hypotheses (`H1`, `H2`, `H3`) are solved | `case-02-investigation-study` (`C2I`) |
| Emitting `C2_SCARE_06` (`Tape-Seek Blackout Rewind`), setting `phase: 'ACT3'`, `act3Step: 'BEAT_1'`, `attentionActive: true`, and `rewindHappened: true` | `case-02-the-other-end` (`C2E`) |
| Synchronously inside the `ACT2 → ACT3` store notification: releasing Pointer Lock, clearing `target`, `overlay`, and `transitionPlaying`, unmounting `Case02Hud`, `Case02Board`, `Case02PlayerRig`, `Case02Targeting`, `Case02InteractionMarkers`, `Case02Scares`, and `InvestigatorPenlightRig`, and stopping `ACT1`/`ACT2` room loops while keeping `<Scene room={<MargaretStudyRoom />} />` mounted | `case-02-investigation-study` (`C2I`), relied on by `R1.1`–`R1.4` |
| Shared `TopLayer` (`PauseMenu` + `RestartConfirmation`) wired through `case02.bridgeStore` and `case02.channel.pause` (`pauseOpen`) | `investigation-room` + `case-02-the-other-end`; opened in `ACT3` and read by this spec (`R5`) |
| Plain-TS `src/presentation/case02/` timed engine (`Case02Sequencer`, `Case02PresentationClock`, `Case02PresentationController`, `Case02ChoiceGate`, `Case02ScreenRouter`) | **this spec** (`R2`, `R3`, `R5`, `R9`, `R17`) |
| `C2_SCARE_06` rewind presentation (`20:45 → 19:12`), pre-call study lighting/dressing (`Case02FlashbackScene`), Grandfather Clock & desk clock spin-back, `$48,500` receipt disappearance, and `CASE02_SEAT_FRAMINGS` camera rig | **this spec** (`R3`, `R4`, `R10`, `R18`), consuming `C2A` meshes/textures |
| Procedural WebAudio synthesizer recipes (`11` cues), `Case02SoundPort`, and `createCase02WorldSound` in `src/app/case02Sound.ts` | **this spec** (`R11`), consumed by both `C2I` (`F` penlight + `C2_SCARE_01`–`05`) and `C2N` (`C2_SCARE_06`, `ACT3`, `ACT4`) |
| Every `ACT3` Margaret POV screen (`BEAT_1`, `BEAT_2`, `DECISION`, `OUTCOME`) and `ACT4` *The Notebook* debrief screen (inscription, 4-Pillar Epistemic Review, inline `19:14` simulator, `1080 × 1920` Rule Card PNG, FTC link, `VI`/`EN` toggle, replay/board exits) | **this spec** (`R6`–`R10`, `R12`–`R17`, `R19`, `R20`) |

**Delivery intent.** Implementation proceeds through four incremental milestones (`C2N-M1` through `C2N-M4`), each ending green on `npm run typecheck`, `npm run test`, `npm run lint`, and `npm run build`, with full headless Playwright proof in `C2N-M4`.

**Out of scope.** Modifying any Case #01 engine, schema, locale, world, UI, presentation, or spec file; modifying `docs/story/CASE_02_THE_OTHER_END.md`; Case #02 engine reducer/schema/dictionary definitions (`C2E`); `ACT1`/`ACT2` room walking, penlight, forensic overlays, and `Case02Board` (`C2I`); parametric study prop geometry and procedural PBR `DataTexture` generators (`C2A`); external `.mp3`/`.wav`/`.glb` assets; countdown choice timers; promising recovery of the `$48,500` loss; recorded voice acting; touch controls; backend APIs or online AI; native OS Win32 cursor capture (`--headed` Playwright).

---

## Glossary

- **Case02_Engine / Case02_Store**: The pure deterministic state machine and single-store container in `src/engine/case02/`, storing active playthrough state under `state.active` (never `.run`, per `src/ui/selectors-only.test.ts`).
- **Case02_Run_Id**: The monotonically increasing integer returned by `getCase02RunId(state)` (starting at `1000` and incrementing on every restart or exit to board).
- **Case02_Presentation_Contract**: The display-only external-store snapshot interface read by `src/world/case02` and `src/ui/case02` and written in `ACT3` by `Case02PresentationController`, carrying `pauseOpen`, `Tagged<PressureState>`, `Tagged<Case02StepRef | null>`, and `Tagged<Case02AttentionCueState>` without storing gameplay facts or `.run` properties.
- **Case02_Sequencer**: The plain-TypeScript `atMs` step scheduler in `src/presentation/case02/sequencer.ts` that advances strictly on running presentation time, freezes on `pauseOpen = true`, and invokes injected `Clock` and `Case02AudioPort` handles.
- **Case02_Presentation_Clock**: The read-only clock view exposed by `Case02PresentationController` (`elapsedMs()`, `current()`) that freezes at its exact millisecond offset while `pauseOpen` is `true` and resets to `0` on `Case02_Run_Id` change.
- **Case02_Choice_Gate**: The synchronous input-readiness and in-flight lock guard in `src/presentation/case02/choiceGate.ts` standing between `DECISION` choice buttons and `chooseCase02Pov(choice)`.
- **Tape_Seek_Rewind (`C2_SCARE_06`)**: The `4200 ms` 6-step (`cut`, `power_hum`, `dial_rewind`, `receipt_vanish`, `flashback_seat`, `done`) transition triggered once per `C2_SCARE_06` `EventId` on `ACT2 → ACT3`, rewinding Margaret's study from `20:45` aftermath to `19:12` pre-call dusk.
- **Pre_Call_Study_State**: The same `MargaretStudyRoom` (`7.6 m × 8.4 m × 3.05 m`) rendered in `ACT3`/`ACT4` with `$48,500` wire receipts removed, upright study chair at the North Desk, smartphone resting beside Margaret's right hand (`(0.26, 0.79, -1.90)`), `OBJ_01` planner open (`(-1.10, 0.80, -2.05)`), `OBJ_04` 24" All-in-One PC (`(-0.15, 1.05, -2.10)`), and pre-call November rainstorm dusk lighting.
- **Case02_Seat_View**: Fixed seated camera framings (`CASE02_SEAT_FRAMINGS`) at `SEATED_EYE_HEIGHT = 1.18 m` in front of the North Study Desk with smooth `800 ms` presentation-time glides and zero player camera control.
- **Historical_Record_Disclaimer**: The persistent `ACT3` and `ACT4` archival notice reminding the player that testing an alternative choice at `19:14` is a hypothetical reconstruction while the original dossier still records the `$48,500 USD` loss.
- **POV_Choice**: One of the three player-selectable `19:14` actions in `DECISION`: `'CALL_POPUP'` (dial `+1 (800) 555-0194` on the fake lockup), `'BOOKMARKED_SUPPORT'` (close the hijacked browser tab and open Margaret's bookmarked official support guide), or `'CALL_EMILY'` (pause and call daughter Emily from Margaret's phone contacts).
- **Fountain_Pen_Inscription**: The investigator's handwritten archival note placed directly beneath `"Daniel — Westbridge Support"` in `ACT4` *The Notebook*: *"Name given on the call. Identity unverified."* / *"Tên được cung cấp trong cuộc gọi. Danh tính chưa xác minh."*
- **Epistemic_Pillar_Review**: Case #02's 4-pillar qualitative debrief review (*Origin Verification*, *Sequence Reconstruction*, *Source Independence*, *Epistemic Restraint*), strictly separate from Case #01's 5-skill `scoreDelta` rubric.
- **Inline_1914_Simulator**: The read-only interactive preview widget inside `ACT4` (*"Try another choice at 19:14"* / *"Thử một lựa chọn khác lúc 19:14"*) dispatching `previewCase02DebriefChoice(choice)` behind an explicit historical-vs-hypothetical visual divider without mutating `primaryPovChoice` or the `$48,500` dossier.
- **Case02_Rule_Card_PNG**: The `1080 × 1920 px` portrait dark-archival walnut-and-brass PNG image rendered offline via Canvas 2D with `Plus Jakarta Sans` and WCAG AA contrast (`>= 4.5:1`), carrying Case #02's three takeaway rules.
- **Virtual_Pointer_Lock**: The `page.addInitScript` headless Chromium shim in `tests/e2e/helpers/virtualPointerLock.ts` (`C2I`) that exercises real `pointerlockchange` and `mousemove` `movementX`/`movementY` listeners without invoking OS-level Win32 cursor capture.

---

## Requirements

### Requirement 1: Synchronous `ACT2 → ACT3` Reconstruct Handoff & Single Transition Owner

**User Story:** As an architect integrating `case-02-investigation-study` and `case-02-rewind-and-notebook`, I want one clean synchronous boundary at `PRESS_CASE02_RECONSTRUCT`, so that `<MargaretStudyRoom />` never remounts its WebGL `<Canvas>`, Pointer Lock releases cleanly, and no `ACT1`/`ACT2` HUD or scare bleeds into `ACT3`.

#### Acceptance Criteria

1. WHEN `getCase02LifecyclePhase` transitions from `'ACT2'` to `'ACT3'`, THE UI SHALL mount `Case02Act3Screens` and THE World SHALL mount `Case02FlashbackScene` (in `src/world/case02/Case02FlashbackScene.tsx`, with `Case02FlashbackDirector` exported as an alias) inside the existing `<Scene room={<MargaretStudyRoom />} />` slot in the exact render in which `Case02Board`, `Case02Hud`, `Case02PlayerRig`, `Case02Targeting`, `Case02InteractionMarkers`, `Case02Scares`, and `InvestigatorPenlightRig` unmount, with zero `<Canvas>` or `<MargaretStudyRoom />` unmount/remount.
2. THE World and THE UI of this spec SHALL start the `Tape_Seek_Rewind` sequence strictly on delivery of a `C2_SCARE_06` event from `Case02_Store`, and SHALL dispatch zero `pressCase02Reconstruct()` actions.
3. WHILE `getCase02LifecyclePhase` returns `'ACT3'` or `'ACT4'`, THE Game SHALL request zero Pointer Lock (including when closing `PauseMenu`), SHALL keep the system mouse cursor visible, and SHALL ignore `WASD`/Arrow movement, mouse-look deltas, `KeyE`, `KeyF` (penlight), `Tab`, `KeyQ`, and `KeyH`.
4. WHILE `getCase02LifecyclePhase` returns `'ACT3'` or `'ACT4'`, THE UI SHALL render none of the `ACT1`/`ACT2` mission HUD (`Case02Hud`), `F: Penlight` pill, crosshair, `Case02LabelBar`, `Case02ClueNotice`, `Case02HintPanel`, or `ClickToContinue` overlay.
5. IF `getCase02LifecyclePhase` returns `'ACT3'` while no `rewind` sequence of the current `Case02_Run_Id` is running or held (for example after a React subtree remount or late controller adoption), THEN THE World SHALL render `Pre_Call_Study_State` at the matching `Case02_Seat_View` framing and THE UI SHALL render the current `getCase02Act3View` step immediately without replaying `C2_SCARE_06`.

### Requirement 2: Plain-TS `src/presentation/case02/` Boundary & Selector-Only Discipline

**User Story:** As a maintainer of the multi-case codebase, I want Case #02's timed presentation engine to obey the exact plain-TypeScript and selector-only boundaries enforced by `eslint.config.js`, `src/presentation/boundary.test.ts`, and `src/ui/selectors-only.test.ts`, so that deterministic fake-clock testing works in Node and zero Case #01 tests regress.

#### Acceptance Criteria

1. THE production files in `src/presentation/case02/` SHALL be plain TypeScript importing only `./*` sibling modules within `src/presentation/case02/`, `../../engine/case02`, and `../../interaction/presentationContract`, with zero imports of `react`, `react-dom`, `three`, `@react-three/*`, `src/world`, `src/ui`, `src/app`, `src/cases`, `src/locales`, or any other `src/interaction/*` file, and zero references to `window`, `document`, `globalThis`, `self`, `setTimeout`, `setInterval`, `requestAnimationFrame`, `performance`, `Date.now`, `Math.random`, `createPresentationContract`, or `resetForNewRun`.
2. THE production files in `src/world/case02/` and `src/ui/case02/` SHALL read Case #02 gameplay facts exclusively through exported `src/engine/case02` Selectors (`getCase02LifecyclePhase`, `getCase02RunId`, `getCase02Preferences`, `getCase02RestartConfirmation`, `getCase02Stage`, `getCase02ClockKey`, `getCase02Act3View`, `getCase02DebriefView`) and SHALL contain zero `.run` or `['run']` property accesses (`src/ui/selectors-only.test.ts`).
3. THE `Case02PresentationController` SHALL share timed step progress, `pauseOpen`, and `ACT3` pressure/attention state with `src/world/case02` and `src/ui/case02` exclusively through the injected `PresentationContract` read/write handles, tagging every written value with the `Case02_Run_Id` current at the write and keeping elapsed presentation milliseconds inside `Case02PresentationClock`.
4. THE `src/presentation/case02/`, `src/world/case02/`, and `src/ui/case02/` modules SHALL duplicate zero engine rules: they SHALL hold no copy of hypothesis verdicts, evidence lists, `POV_Choice`-to-`attentionActive` rules, or 4-Pillar Epistemic Review formulas.
5. ZERO Case #01 files (`src/presentation/*.ts`, `src/world/room/**`, `src/world/flashback/**`, `src/ui/flashback/**`, `src/ui/debrief/**`, `src/app/sound.ts`, `src/app/cues.ts`, or Case #01 specs) SHALL be modified by any task of this spec.

### Requirement 3: `C2_SCARE_06` Tape-Seek Blackout Rewind (`20:45 → 19:12`)

**User Story:** As a player pressing `Reconstruct` after solving `H1`–`H3`, I want Margaret's study to cut to black at `20:45`, hear magnetic tape/hard-drive seek sweeps and dial-tone echoes spin the Grandfather Clock and desk clock back to `19:12` while the `$48,500` receipts vanish, and emerge seated at Margaret's desk before the call began.

#### Acceptance Criteria

1. WHEN `Case02_Store` delivers a `C2_SCARE_06` event whose `id.runId` equals `getCase02RunId` while `getCase02LifecyclePhase` is `'ACT3'`, THE `Case02PresentationController` SHALL start the `rewind` sequence (`4200 ms` total) executing six ordered `atMs` steps: `cut` (`0 ms`), `power_hum` (`350 ms`), `dial_rewind` (`1050 ms`), `receipt_vanish` (`1800 ms`), `flashback_seat` (`2900 ms`), and `done` (`4200 ms`).
2. WHEN step `cut` (`0 ms`) is reached, THE World SHALL cut (or fade over `600 ms` when `reduceEffects` is `true`) the `20:45` study lamps to blackout, hide the `$48,500` wire receipts and aftermath folder cluster in darkness, and start the HUD/desk rewind clock spin from `20:45` (`1245` minutes).
3. WHEN steps `power_hum` (`350 ms`) and `dial_rewind` (`1050 ms`) are reached, THE Game SHALL trigger `tapeSeekSweep` and `dialToneRewind` on `Case02AudioPort`, and THE World SHALL spin the Grandfather Clock hands/pendulum (`GrandfatherClock3D`) and desk clock backwards from `20:45` toward `19:12`.
4. WHEN step `receipt_vanish` (`1800 ms`) is reached while the study is dark, THE World SHALL switch room dressing from `20:45` aftermath props to `Pre_Call_Study_State` (`$48,500` receipts absent, chair upright before North Desk, smartphone placed beside Margaret's right hand) and snap the camera to `CASE02_SEAT_FRAMINGS.beat1` (`SEATED_EYE_HEIGHT = 1.18 m`).
5. WHEN step `flashback_seat` (`2900 ms`) is reached, THE World SHALL raise pre-call rainstorm dusk lighting with the crimson popup glow on `OBJ_04` (`popupAlert1912` texture).
6. WHILE `rewind` has status `'running'` or `'held'`, THE UI SHALL render `Case02RewindScreen` showing the rewinding `HH:MM` clock (`20:45 → 19:12`), subtle magnetic-scanline overlay (still dim overlay under `reduceEffects`), and the `Pause` (`II`) button, with zero `POV_Beat_Panel` or `ACT3` action buttons visible.
7. WHEN step `done` (`4200 ms`) is reached, THE UI SHALL replace `Case02RewindScreen` with the `BEAT_1` panel and render `getCase02ClockKey` (`19:12`).
8. THE `Case02PresentationController` SHALL play `rewind` at most once per `C2_SCARE_06` `EventId` (`{ runId, seq }`) within a run, silently ignoring duplicate deliveries or stale `runId` events.

### Requirement 4: Pre-Call Study State (`19:12–19:14`) & `CASE02_SEAT_FRAMINGS`

**User Story:** As a player inhabiting Margaret's seat at `19:12`, I want to recognize the exact `7.6 m × 8.4 m × 3.05 m` Ohio study I just investigated—now before the `$48,500` wires existed—framed naturally toward her 24" All-in-One PC, open spiral planner, and desk-side phone.

#### Acceptance Criteria

1. WHILE `getCase02LifecyclePhase` returns `'ACT3'` or `'ACT4'`, THE World SHALL keep `<MargaretStudyRoom />` (`x ∈ [-3.80, 3.80]`, `z ∈ [-4.20, 4.20]`, height `3.05 m`) mounted at identical architectural coordinates as in `ACT1`/`ACT2`.
2. WHILE `getCase02LifecyclePhase` returns `'ACT3'` from `receipt_vanish` onward (or on adoption), THE World SHALL render `Pre_Call_Study_State`: `$48,500` wire receipts and `Westbridge` invoice hidden (`visible={false}`), study chair upright at the North Desk, `OBJ_01` spiral planner open at `(-1.10, 0.80, -2.05)`, `OBJ_04` 24" All-in-One PC at `(-0.15, 1.05, -2.10)`, smartphone resting beside Margaret's right hand at `(0.26, 0.79, -1.90)` (absent from SE end-table dock), desk clock at `(-0.64, 0.82, -2.12)`, and November rain streaking outside the North Bay Alcove (`z = -4.20`).
3. WHILE `getCase02LifecyclePhase` returns `'ACT3'`, THE World SHALL position the camera exclusively from `CASE02_SEAT_FRAMINGS` at `SEATED_EYE_HEIGHT = 1.18 m`, gliding smoothly over `800 ms` of presentation time between `beat1`, `beat2`, `decision`, `outcomePopup`, `outcomeBookmark`, and `outcomeEmily`, keeping `OBJ_04` `(-0.15, 1.05, -2.10)` and `OBJ_01` `(-1.10, 0.80, -2.05)` inside the `16:9` `60°` vFOV frustum in `beat1`, `beat2`, and `decision`.
4. THE World SHALL keep active scene lighting in `ACT3` and `ACT4` strictly within the WebGL budget of at most `4` `PointLight`s plus `1` `AmbientLight` (`0` `SpotLight`s), and SHALL render zero 3D text, digits, or glyphs on any 3D mesh or `DataTexture` (`C2A` glyph-free rule).
5. WHILE `getCase02LifecyclePhase` returns `'ACT4'`, THE World SHALL hold the calm `notebookDebrief` framing (`eye: (-0.58, 1.18, -0.96)`, `target: (-0.68, 0.88, -2.06)`) with `attentionActive` off beneath the scrolling `Case02NotebookDebrief` overlay.

### Requirement 5: `ACT3` HUD, Shared Pause Freezing (`pauseOpen`), & Focus Restoration

**User Story:** As a player in Margaret's `19:12–19:14` reconstruction, I want clear stage/clock orientation and a `Pause` menu (`II` or `Esc`) that freezes every timer, clock spin, camera glide, and audio cue with zero drift.

#### Acceptance Criteria

1. WHILE `getCase02LifecyclePhase` returns `'ACT3'`, THE UI SHALL render the `ACT3` header showing at top-left the objective and open question of `getCase02Stage`, and at top-right the clock display (`SpinClock` during `rewind`, `getCase02ClockKey` thereafter) and the `Pause` (`II`) button.
2. WHEN the player clicks `Pause` (`II`) or presses `Escape` while `pauseOpen` is `false` and `getCase02RestartConfirmation` is `false` in `'ACT3'`, THE UI SHALL open the shared `PauseMenu` via `channel.pause.open()` exposing `Language`, `Reduce effects`, `Play this case again`, and `Resume`.
3. WHILE `pauseOpen` is `true` in `'ACT3'`, THE `Case02PresentationController`, THE World, and THE UI SHALL freeze every `atMs` step timer, `Case02PresentationClock.elapsedMs()`, rewind clock spin, Grandfather Clock pendulum, camera framing glide, rain/lighting interpolation, and active `Case02AudioPort` `SoundHandle` at its exact playback millisecond, resuming from that exact offset with zero drift when `pauseOpen` becomes `false`.
4. WHEN `PauseMenu` closes in `'ACT3'` without confirming a restart, THE UI SHALL keep the exact `ACT3` screen and reveal progress held before pausing, restore keyboard focus to the element focused prior to opening `PauseMenu`, and request zero Pointer Lock.
5. THE `ACT3` screens SHALL provide no back, close, or skip-to-debrief button, leaving `PauseMenu` (`II` / `Esc`) as the sole exit prior to `ACT4`.

### Requirement 6: Persistent Historical-Record Disclaimer & Zero-Countdown Pacing

**User Story:** As a player testing Margaret's `19:14` moment, I want an unmistakable archival disclaimer and zero countdown timers, so that I never mistake counterfactual exploration for erasing the real `$48,500` dossier or feel coerced by a fake clock.

#### Acceptance Criteria

1. WHILE `getCase02Act3View` returns a non-null view (`BEAT_1`, `BEAT_2`, `DECISION`, or `OUTCOME`), THE UI SHALL display a persistent `role="note"` **Historical-Record Disclaimer** banner reading `t(language, act3.disclaimerKey)` (*"You are testing a different choice from the same moment. The original dossier still records the $48,500 loss."* / *"Bạn đang thử một lựa chọn khác tại cùng thời điểm. Hồ sơ gốc vẫn ghi khoản mất 48.500 USD."*).
2. WHILE `getCase02LifecyclePhase` returns `'ACT3'` or `'ACT4'`, THE Game SHALL render zero countdown clocks, progress-bar timers, or expiring choice deadlines, and SHALL never dispatch `advanceCase02Act3()`, `chooseCase02Pov(...)`, or `proceedToCase02Debrief()` on elapsed time, blur, or focus change.
3. WHEN any `ACT3` beat reveal (`beat1`, `beat2`, `decision`, or `outcome`) finishes its bounded `atMs` reveal steps (`<= 2.4 s`), THE World and THE UI SHALL wait indefinitely in a steady state until the player explicitly activates a control.

### Requirement 7: `BEAT_1` (`19:12`) — *Ohio Daily Digest* Hijacked by Crimson Fake Lockup

**User Story:** As a player in Margaret's seat at `19:12`, I want to experience the quiet evening reading of *Ohio Daily Digest* abruptly overtaken by the full-screen crimson security lockup demanding she call `+1 (800) 555-0194`, so I feel how manufactured urgency colonizes a familiar domestic screen.

#### Acceptance Criteria

1. WHILE `getCase02Act3View` has `step === 'BEAT_1'`, THE UI SHALL render the `19:12` clock label, the simulated *Ohio Daily Digest* suburban Maple Grove article (`OhioDigestPhotoArt`) overtaken by the crimson fake `"CRITICAL SYSTEM THREAT — CALL WESTBRIDGE SUPPORT +1 (800) 555-0194"` modal card badged `"Simulated dossier material"` / `"Tư liệu mô phỏng"`, and the narration text of `beatContentKey`.
2. WHEN the `beat1` sequence starts on entering `BEAT_1` (after `rewind` completes), THE `Case02Sequencer` SHALL reveal `article` (`0 ms`), `hijack_lockup` (`550 ms`, triggering `popupSiren` on `Case02AudioPort`), and `ready` (`1200 ms`, enabling focus/activation of `Continue`).
3. WHERE `reduceEffects` is `true`, THE Game SHALL suppress harsh high-frequency alarm modulation on `popupSiren` (rendering a soft single low-gain notice tone or silent visual alert badge, `0` luminance flashes) while keeping identical `atMs` step offsets.
4. WHEN the player activates `Continue` (via single click or `Enter`/`Space` without `repeat` while `canAdvance` is `true` and `pauseOpen` is `false`), THE UI SHALL dispatch `advanceCase02Act3()` once.

### Requirement 8: `BEAT_2` (`19:13`) — Two Quiet Verification Anchors vs Urgent Siren Framing

**User Story:** As a player at `19:13`, I want to notice the two quiet, independent verification channels sitting right beside Margaret—her bookmarked official support guide and Emily's contact card on her phone—contrasted against the urgent popup framing, before making the `19:14` choice.

#### Acceptance Criteria

1. WHEN `getCase02Act3View.step` transitions from `'BEAT_1'` to `'BEAT_2'`, THE UI SHALL update the HUD clock to `19:13`, THE World SHALL glide the camera over `800 ms` to `CASE02_SEAT_FRAMINGS.beat2`, and THE `Case02PresentationController` SHALL run the `beat2` sequence (`anchor_bookmark` at `0 ms`, `anchor_emily` at `650 ms`, `ready` at `1250 ms`).
2. WHILE `getCase02Act3View` has `step === 'BEAT_2'`, THE UI SHALL display side-by-side visual callouts for the two quiet verification anchors—(a) Margaret's **Bookmarked Official OS Support Guide** in the browser bookmarks bar and (b) **Emily (Daughter)** in her Portrait Phone Favorites—alongside `beatContentKey` and the `"Simulated dossier material"` badge.
3. WHEN the player activates `Continue` while `canAdvance` is `true` and `pauseOpen` is `false`, THE UI SHALL dispatch `advanceCase02Act3()` once to enter `'DECISION'` (`19:14`).

### Requirement 9: `DECISION` (`19:14`) — Staged `Case02ChoiceGate` & Single-Choice Lock

**User Story:** As a player facing Margaret's `19:14` decision, I want all three choices presented clearly with a staged input-readiness guard, so that a carryover click from `BEAT_2`, an accidental double-click, or a held `Enter` key can never choose on my behalf or fire twice.

#### Acceptance Criteria

1. WHEN `getCase02Act3View.step` becomes `'DECISION'`, THE UI SHALL show `19:14` on the clock, move keyboard focus onto the neutral decision prompt heading (`tabIndex={-1}`, so pressing `Enter` or `Space` on default focus dispatches nothing), and start the `decision` sequence (`prompt` at `0 ms`, `choices_ready` at `450 ms`).
2. WHILE `getCase02Act3View` has `step === 'DECISION'`, THE UI SHALL render the three `POV_Choice` buttons from `getCase02Act3View(state).choices` in canonical order (`'CALL_POPUP'`, `'BOOKMARKED_SUPPORT'`, `'CALL_EMILY'`), disabled until `decision` reaches `choices_ready` (`450 ms`, preventing carryover clicks from `BEAT_2` `Continue`) unless `DECISION` was adopted on remount (in which case `choices_ready` is immediately `done`).
3. THE `Case02ChoiceGate.activate(choice, input)` SHALL synchronously refuse and dispatch zero actions whenever: (a) `input.kind === 'key' && input.repeat` (`'repeat'`), (b) `input.kind === 'click' && input.detail > 1` (`'multiClick'`), (c) the in-flight lock is held for the current `Case02_Run_Id` (`'inFlight'`), (d) `decision` has not reached `choices_ready` (`'notReady'`), (e) `getCase02Act3View(state)?.step !== 'DECISION'` or `chosenPov !== null` (`'alreadyChosen'`), (f) `pauseOpen` is `true` (`'paused'`), (g) `getCase02RestartConfirmation(state)` is `true` (`'restartConfirmation'`), (h) `getCase02RunId(state)` differs from the recorded `ACT3` `runId` (`'otherRun'`), or (i) `choice` is not listed in `getCase02Act3View(state).choices` (`'unlisted'`).
4. WHEN all preconditions of `R9.3` pass, THE `Case02ChoiceGate` SHALL set `inFlight = true` for the current `Case02_Run_Id`, notify subscribers so all three buttons disable in the same input tick, dispatch `chooseCase02Pov(choice)` once, and inspect `getCase02Act3View(store.getState())?.chosenPov`: if non-null, keep the lock for the rest of the run (`'recorded'`); if still `null`, release `inFlight` and re-enable the buttons (`'notRecorded'`).

### Requirement 10: `OUTCOME` — Distinct UI Enactments, Grounded Explanations, & Monotonic Attention Ease-Down

**User Story:** As a player who chose an action at `19:14`, I want to watch a concrete, respectful interactive enactment of that next verification step—with study tension easing away when Margaret steps outside the popup's frame—without preachy blame or false promises about the `$48,500`.

#### Acceptance Criteria

1. WHEN `getCase02Act3View` enters `'OUTCOME'` with `chosenPov !== null`, THE UI SHALL remove the three `DECISION` choice buttons permanently for the remainder of the run and start the `outcome` sequence (`enactment` at `0 ms`, `summary` at `900 ms`, `ready` at `1500 ms`).
2. WHILE `chosenPov === 'CALL_POPUP'`, THE UI SHALL render the simulated outgoing speakerphone call screen displaying `"Daniel — Westbridge Support (+1 800-555-0194)"` halting right before any remote-access grant, keep `attentionActive === true` (holding the crimson/amber study alert vignette and `popupAlert1912` monitor texture), and glide the camera to `CASE02_SEAT_FRAMINGS.outcomePopup`.
3. WHILE `chosenPov === 'BOOKMARKED_SUPPORT'`, THE UI SHALL render the hijacked *Ohio Daily Digest* tab closing and Margaret's authentic **Bookmarked Official OS Support Guide** opening cleanly (`"Simulated dossier material"` badge), and THE World and THE UI SHALL monotonically ease `alertMix` from `1 → 0` over `850 ms` (`1000 ms` under `reduceEffects`), fading out the red/amber study vignette, turning off `ACT3` `pressure`, switching `OBJ_04`'s glyph-free screen texture from `popupAlert1912` to `calmGuide1914`, and gliding the camera to `CASE02_SEAT_FRAMINGS.outcomeBookmark`.
4. WHILE `chosenPov === 'CALL_EMILY'`, THE UI SHALL render Margaret's Portrait Phone outgoing call card with Emily's calm verification prompt (*"Where did you see this number, Mom? Let's open the support page you usually use together."* / *"Mẹ thấy số này ở đâu? Mình cùng mở trang hỗ trợ mẹ vẫn dùng nhé."*), monotonically ease `alertMix` from `1 → 0`, switch `OBJ_04` away from active alarm pulse, and glide the camera to `CASE02_SEAT_FRAMINGS.outcomeEmily`.
5. AT step `summary` (`900 ms`), THE UI SHALL reveal `outcomeReactionKey` and the single grounded sentence `outcomeExplanationKey` for `chosenPov` ONLY (never displaying the other two choices' texts, never blaming Margaret, and never stating or implying that a single click guarantees losing or recovering the `$48,500 USD`).
6. AT step `ready` (`1500 ms`), THE UI SHALL enable the `Continue to The Notebook` button, which dispatches `proceedToCase02Debrief()` once per single activation.

### Requirement 11: Procedural WebAudio Synthesizer Cues (`src/app/case02Sound.ts`)

**User Story:** As a player immersed in Margaret's storm-lashed study, I want tactile, realistic procedural audio—from relay clicks and phantom hard-drive chatter to Grandfather Clock chimes, tape-seek rewind sweeps, and fountain-pen ink—synthesized 100% in WebAudio with zero external audio downloads.

#### Acceptance Criteria

1. THE `src/app/case02Sound.ts` module SHALL synthesize all Case #02 audio cues procedurally via WebAudio `OscillatorNode`, `BiquadFilterNode`, `GainNode`, and deterministic PRNG / Paul Kellet pink-noise `AudioBuffer`s (matching `src/app/sound.ts` rigor), bundling zero `.mp3`, `.wav`, or `.ogg` files and issuing zero network requests.
2. THE `Case02SoundPort` SHALL respect the session's first-gesture `AudioGate`: before `gate.unlocked` is `true`, cue requests SHALL return a tracking `SoundHandle` whose `positionMs` advances with `Clock` while producing zero `AudioContext` creation or audible output.
3. THE `src/app/case02Sound.ts` catalog SHALL implement exact deterministic recipes for all eleven Case #02 cues (and export `createCase02WorldSound(port)` adapting the seven `ACT1`/`ACT2` room/scare cues for `case-02-investigation-study`):
   - `penlightClick` (`F` Investigator Penlight toggle): crisp `25 ms` brass micro-switch transient;
   - `webcamRelayClick` (`C2_SCARE_01`): micro-mechanical reed-relay transient + high-pass static tick;
   - `privacyCurtainSeek` (`C2_SCARE_02`): muted screen-blank thud + rapid HDD actuator seek bursts + phantom remote keystroke clicks;
   - `deadAirDisconnect` (`C2_SCARE_03`): narrow-band PSTN `300–3400 Hz` hold static + 3 SIT/disconnect tones (`950 Hz`, `1400 Hz`, `1800 Hz`);
   - `windowSashRattle` (`C2_SCARE_03` bay window gust): `180 ms` damped wooden storm-sash shudder;
   - `transformerArcChime` (`C2_SCARE_04`): `60 Hz`/`120 Hz` outdoor utility arc buzz + resonant Grandfather Clock low strike (`F2 = 87.31 Hz` + `C2 = 65.41 Hz` beating partials);
   - `yarnSnap` (`C2_SCARE_05`): taut fibrous twine pluck + dry cork pin tap;
   - `tapeSeekSweep` & `dialToneRewind` (`C2_SCARE_06`): rising/falling magnetic tape & spindle whirr (`220 Hz → 1480 Hz → 410 Hz`) layered over pitch-bent `350 Hz + 440 Hz` dial-tone echo;
   - `popupSiren` (`ACT3` `BEAT_1`): urgent dual-tone browser lockup alert (`880 Hz / 1320 Hz`), replaced when `reduceEffects` is `true` by a single soft `440 Hz` notice tone (`peak <= 0.04`);
   - `fountainPenScratch` (`ACT4` *The Notebook* entry): filtered paper-fiber friction micro-strokes (`1800–4200 Hz` bandpass pink-noise bursts) matching the investigator's handwritten line.
4. EVERY `SoundHandle` returned by `Case02SoundPort` SHALL track `positionMs` strictly while playing, freeze and disconnect live nodes on `pause()`, resume remaining segments from `positionMs` on `resume()`, and terminate immediately on `stop()` or `Case02_Run_Id` change.

### Requirement 12: `ACT4` *The Notebook* Debrief, Fountain-Pen Inscription, & 3 Summary Rows

**User Story:** As a player entering `ACT4`, I want to return to Margaret's spiral notebook, see the investigator write *"Name given on the call. Identity unverified."* beneath `"Daniel — Westbridge Support"`, hear Margaret and Emily's closing exchange, and read what happened, what proved it, and where the evidence stops.

#### Acceptance Criteria

1. WHEN `getCase02LifecyclePhase` becomes `'ACT4'` and `getCase02DebriefView` returns a view, THE UI SHALL render `Case02NotebookDebrief` (`data-testid="case02-debrief"`) above the canvas layer and move keyboard focus onto its main `<h1>` heading (`tabIndex={-1}`) so no restart, link, or download button holds default focus.
2. THE `Case02NotebookDebrief` SHALL render the archival spiral-planner card displaying `"Daniel — Westbridge Support"` (`CASE02_ROOM_PROP_KEYS.obj01EntryText`) and, directly beneath it, the investigator's **Fountain-Pen Inscription** (`debrief.notebookNoteKey`: *"Name given on the call. Identity unverified."* / *"Tên được cung cấp trong cuộc gọi. Danh tính chưa xác minh."*) styled with a stroke-reveal ink animation (`fountainPenScratch` cue once on `ACT4` entry; instant static render with zero motion under `reduceEffects`).
3. THE `Case02NotebookDebrief` SHALL render Margaret's closing line (`debrief.margaretLineKey`: *"I thought I was supposed to handle it myself."*) and Emily's warm reply (`debrief.emilyLineKey`: *"Calling me was all you needed to do, Mom. We'll go through it one step at a time."*).
4. THE `Case02NotebookDebrief` SHALL render the three structured summary cards in fixed order: (a) **What happened** (`whatHappenedKey`), (b) **Decisive evidence** (`decisiveEvidenceKey`), and (c) **What remains unknown** (`whatRemainsUnknownKey`), followed by the primary `19:14` choice record (`primaryLabelKey`, `primaryReactionKey`, `primaryExplanationKey`).
5. IF `getCase02DebriefView` returns `null` while `getCase02LifecyclePhase` is `'ACT4'`, THEN THE UI SHALL render a localized unavailable notice alongside both `Play Case #02 Again` and `Back to Case Board` controls so the player is never stranded.

### Requirement 13: 4-Pillar Epistemic Review Display (Strictly Isolated from Case #01 Scoring)

**User Story:** As a player completing Case #02, I want qualitative feedback on how rigorously I verified the alert's origin, reconstructed the `19:14 → 19:22` sequence, traced single-source circularity, and respected where the evidence stops—without a gamified point total or Case #01 skill bleed.

#### Acceptance Criteria

1. WHILE `getCase02DebriefView` returns a value, THE UI SHALL render the **4-Pillar Epistemic Review** section (`data-testid="case02-epistemic-review"`) displaying Case #02's four pillars in canonical order:
   - `originVerification` (*Origin Verification* — webpage modal vs OS telemetry & official guide);
   - `sequenceReconstruction` (*Sequence Reconstruction* — `19:14` outgoing call before `19:22:08` remote session & `$48,500` Privacy-Curtain wires);
   - `sourceIndependence` (*Source Independence* — detecting `"According to the announcement..."` circular reporting & unlinked same-name LLC);
   - `epistemicRestraint` (*Epistemic Restraint: Where the Evidence Stops* — leaving `"Daniel"` unverified rather than over-claiming identity or location).
2. EACH pillar card SHALL display its localized title, qualitative tier badge (`'EXEMPLARY' | 'VERIFIED' | 'NEEDS_ATTENTION'`), and run-specific reflection note returned by `Case02_Engine` Selectors, with **zero numeric point total** and zero imports from Case #01's `src/engine/scoring.ts` or `src/ui/debrief/SkillResults.tsx`.

### Requirement 14: Inline Read-Only *"Try another choice at 19:14"* Simulator

**User Story:** As a player reflecting on `ACT4`, I want to preview the other two `19:14` choices inline on *The Notebook* screen while seeing clearly that my recorded `primaryPovChoice` and the historical `$48,500 USD` dossier never change.

#### Acceptance Criteria

1. WHILE `getCase02DebriefView` returns a value, THE UI SHALL render an explicit **Archival vs. Hypothetical Visual Divider** containing `debrief.historicalDisclaimerKey` between the recorded `primaryChoice` card and the inline *"Try another choice at 19:14"* simulator (`data-testid="case02-debrief-alternatives"`).
2. THE simulator SHALL offer toggle buttons for the two `alternativeChoices` (and a `Clear preview` / toggle-off action dispatching `previewCase02DebriefChoice(null)`), dispatching `previewCase02DebriefChoice(alt.choice)` on click or `Enter`/`Space`.
3. WHEN `debrief.previewView` is non-null, THE simulator SHALL render a clearly badged `"HYPOTHETICAL PREVIEW — DOSSIER UNCHANGED"` / `"XEM THỬ GIẢ ĐỊNH — HỒ SƠ GỐC KHÔNG ĐỔI"` card showing `previewView.labelKey`, `previewView.reactionKey`, and `previewView.explanationKey`, while `primaryChoice`, the `$48,500` loss summary, `Epistemic_Pillar_Review`, and `getCase02RunId` remain completely invariant.

### Requirement 15: WCAG-Verified `1080 × 1920` Dark-Archival Walnut-and-Brass PNG Rule Card

**User Story:** As a player, I want to download a handsome, high-contrast `1080 × 1920` portrait Rule Card summarizing Case #02's three verification habits in English or Vietnamese so I can share it with family offline.

#### Acceptance Criteria

1. WHEN the player activates `[Download Verification Rule Card]` (`data-testid="case02-download-rule-card"`), THE UI SHALL invoke `exportCase02RuleCard` to render in-browser via Canvas 2D a `1080 × 1920 px` PNG containing the Case #02 title, archival case stamp (`CASE #02 · THE OTHER END`), takeaway header (`ruleCardTakeawayKey`), and the three numbered rules of `debrief.ruleCardKeys` (*"Close the alert. Find the support channel yourself. Check the original source before trusting two retellings."*) in the `Language` captured at click time.
2. THE `exportCase02RuleCard` pipeline SHALL use the **Dark-Archival Walnut-and-Brass Palette** (`CASE02_RULE_CARD_PALETTE`: outer walnut `#120d0a`, card parchment-ebony `#1b1410`, rule panel `#241b15`, antique brass border `#b08a52`, burnished brass accent/badge `#d9b574`, cream-ivory typography `#f7efe0` / `#f5ecdc`), with every foreground/background text pair achieving a WCAG 2.1 contrast ratio of **at least `4.5:1`** (verified ≥ `9.3:1` in unit tests) and rule body font size **at least `40 px`**.
3. THE exporter SHALL await loading of the bundled SIL OFL `Plus Jakarta Sans` variable font (`PlusJakartaSans-Variable.ttf`) before measuring or drawing so all Vietnamese diacritics render accurately, and SHALL name the downloaded file `case-02-rule-card-en.png` (EN) or `case-02-rule-card-vi.png` (VI).
4. IF `getCase02RunId` changes while font loading or `canvas.toBlob` is in flight, THEN `exportCase02RuleCard` SHALL return `{ status: 'discarded' }` and trigger zero file download.
5. IF font loading, Canvas 2D context creation, drawing, or PNG encoding fails, THEN THE UI SHALL render `role="alert"` (`data-testid="case02-rule-card-error"`) while keeping all other `ACT4` controls interactive.

### Requirement 16: Verified Official FTC Resource & Simulated-Dossier Separation

**User Story:** As a player, I want a verified public consumer-protection guide separated clearly from the fictional Westbridge story, so I leave with actionable real-world guidance.

#### Acceptance Criteria

1. WHILE `getCase02DebriefView` returns a value, THE UI SHALL render the verified official FTC resource link (`https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams`) as `<a href={url} target="_blank" rel="noopener noreferrer">` with its localized title and description, clearly separated from the fictional story disclaimer (`debrief.fictionNoteKey`).
2. THE FTC link SHALL be the sole control in Case #02 pointing to an external origin; clicking it opens a new browser tab without triggering any `fetch`, `XMLHttpRequest`, or background network call from the game page itself.

### Requirement 17: Replay, Case Board Return, & Run-Identity Stale-Callback Cancellation

**User Story:** As a player restarting mid-flashback from `PauseMenu` or finishing on `ACT4`, I want every timer, audio handle, and pending download of the old run cancelled synchronously so the next run starts 100% clean and Case #01 remains untouched.

#### Acceptance Criteria

1. WHEN the player activates `Play Case #02 Again` (`data-testid="case02-play-again"`) on `ACT4`, THE UI SHALL dispatch `restartCase02PlayAgain()` once (ignoring `repeat` keys and `detail > 1` clicks), transitioning to `CASE_BRIEFING` with a strictly greater `Case02_Run_Id` and preserved `Preferences`.
2. WHEN the player activates `Back to Case Board` (`data-testid="case02-back-to-board"`) on `ACT4`, THE UI SHALL dispatch `exitCase02ToBoard()` once, returning `Case02_Store` to `'IDLE'` (`CASE_SELECT`) where `case_03` displays `'COMING_SOON'` (`case02Finished === true`).
3. WHEN `getCase02RunId` changes (via `confirmCase02Restart` in `ACT3`, `restartCase02PlayAgain`, or `exitCase02ToBoard`), THE `Case02PresentationController` and `Case02SoundPort` SHALL synchronously cancel every pending `atMs` timer, stop every active or paused `SoundHandle`, clear `Case02ChoiceGate.inFlight`, reset `Case02PresentationClock` to `0`, and discard any in-flight `exportCase02RuleCard` download.
4. WHEN `confirmCase02Restart` executes while `pauseOpen` is `true` holding a paused `ACT3` sequence, THE `Case02PresentationController` SHALL cancel and discard the held sequence rather than resuming it when `pauseOpen` resets to `false`.
5. NO action or presentation side-effect in `ACT3` or `ACT4` of Case #02 SHALL mutate Case #01's `EngineStore` active run state.

### Requirement 18: Strict `reduceEffects` Accessibility Compliance

**User Story:** As a player sensitive to motion, flashes, or shrill alarms, I want `Reduce effects` to eliminate every flash, camera jitter, pendulum/rain motion, and harsh siren modulation while preserving identical narrative beats and timing.

#### Acceptance Criteria

1. WHERE `reduceEffects` is `true`, THE `Case02PresentationController` SHALL reach every `atMs` step of `rewind`, `beat1`, `beat2`, `decision`, and `outcome` at the exact same millisecond offsets as when `reduceEffects` is `false`.
2. WHERE `reduceEffects` is `true`, THE World and THE UI SHALL enforce **zero luminance flashes (`0` flashes/second)**, zero camera shake/oscillation, smooth `>= 600 ms` lighting fades during `rewind`, static scanline/notebook ink presentation, frozen rain/curtain/pendulum/steam motion, steady (non-pulsing) attention borders, and the softened `popupSiren` notice tone (`R11.3`).
3. WHEN `reduceEffects` is toggled inside `PauseMenu` during `'ACT3'`, THE World and THE UI SHALL apply the updated visual/audio variant on the very next frame with zero reset of `act3Step` or `Case02PresentationClock`.

### Requirement 19: Evidence Readability, Non-Stereotyping Framing, & Layer Ordering

**User Story:** As a player reading forensic details at `1280 × 720`, I want crisp typography uncovered by visual effects and grounded, non-stereotyping writing throughout `ACT3` and `ACT4`.

#### Acceptance Criteria

1. AT `1280 × 720`, EVERY `ACT3` narration block, `Historical_Record_Disclaimer`, `POV_Choice` button, `OUTCOME` explanation, and `ACT4` *The Notebook* section SHALL render with zero horizontal overflow (`scrollWidth <= clientWidth`), body font size `>= 16 px`, and contrast `>= 4.5:1`.
2. ALL ambient vignettes, scanlines, and lighting overlays SHALL stack strictly beneath interactive controls and `data-evidence` text layers (`pointer-events: none`).
3. ALL `ACT3` and `ACT4` copy SHALL uphold `CASE_02_THE_OTHER_END.md`'s non-stereotyping and epistemic-restraint rules: zero use of voice accent, nationality, or facial photographs as proof of guilt, and explicit `"Simulated dossier material"` / `"Tư liệu mô phỏng"` badges on every simulated browser/call surface.

### Requirement 20: Live Bilingual `EN` / `VI` Parity & `lang` Synchronization

**User Story:** As an English or Vietnamese player, I want fresh sessions to start in `EN` and live `VI`/`EN` switching in both `ACT3` and `ACT4` to translate every visible label immediately without losing my place.

#### Acceptance Criteria

1. EVERY player-facing string in `ACT3`, `ACT4`, and `Case02_Rule_Card_PNG` (except numeric `HH:MM` frames of `SpinClock` during `rewind`) SHALL resolve through `t(language, key, vars)` with complete, non-empty, NFC-normalized `EN` and `VI` entries.
2. WHEN `Language` changes via `PauseMenu` in `'ACT3'` or the inline toggle on `'ACT4'`, THE UI SHALL re-render all visible copy in the new `Language` on the next commit, synchronize `<html lang="en|vi">`, and preserve `act3Step`, `Case02PresentationClock`, `Case02ChoiceGate` readiness/lock, `primaryPovChoice`, and `debriefPreviewChoice`.

### Requirement 21: Offline Static Build & Zero Runtime Network Calls

**User Story:** As a player running the static build offline, I want `ACT3`, `ACT4`, WebAudio synthesis, and PNG Rule Card export to make zero external network requests.

#### Acceptance Criteria

1. FROM `START_MENU` through Case #02 `ACT4`, Rule Card PNG export, and any restart, THE Game page SHALL issue zero `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, or external asset requests outside the static origin serving `dist/`.

### Requirement 22: Strictly Headless Playwright Journeys & `virtualPointerLock.ts` Protocol

**User Story:** As an integrator running automated verification on Windows and Linux CI, I want complete E2E journeys for Case #02's rewind, all three `19:14` choices, pause/restart guards, bilingual switching, and PNG Rule Card export that NEVER hijack the developer's OS mouse cursor.

#### Acceptance Criteria

1. ALL Playwright specs for this feature (`tests/e2e/case-02-rewind-notebook.spec.ts`) SHALL run strictly in headless Chromium (`headless: true`, project `chromium-headless`), using `tests/e2e/helpers/virtualPointerLock.ts` (`page.addInitScript`) when traversing `ACT1`/`ACT2` room navigation; `--headed`, `headless: false`, `*.headed.spec.ts`, and native Win32 cursor lock ARE STRICTLY FORBIDDEN.
2. THE `tests/e2e/case-02-rewind-notebook.spec.ts` suite SHALL verify:
   - Full investigation → `Reconstruct` → `C2_SCARE_06` `rewind` (`20:45 → 19:12`) → `BEAT_1` → `BEAT_2` → `DECISION` → each of `'CALL_POPUP'`, `'BOOKMARKED_SUPPORT'`, and `'CALL_EMILY'` → `OUTCOME` (`attentionActive` held for `'CALL_POPUP'`, eased for `'BOOKMARKED_SUPPORT'` and `'CALL_EMILY'`) → `ACT4` *The Notebook* (fountain-pen inscription, 4-Pillar Epistemic Review, inline `19:14` simulator preserving `primaryPovChoice` and `$48,500` disclaimer, FTC `noopener noreferrer` link);
   - Choice-once & carryover guard (`detail > 1` double-click, `repeat` `Enter`, default-focus `Enter`, and premature click before `choices_ready`);
   - Pause-freeze & mid-rewind / mid-`ACT3` restart cancellation with `page.clock` advanced past `4200 ms` proving zero stale callback bleed into the new run;
   - Live `EN ↔ VI` switching in `ACT3` and `ACT4`, `reduceEffects` compliance, `1080 × 1920` PNG header/dimension verification for both `case-02-rule-card-en.png` and `case-02-rule-card-vi.png`, `case_03` `'COMING_SOON'` unlock on returning to the Case Board, and zero cross-origin network requests.
3. ALL E2E journeys SHALL synchronize via observable DOM state or `page.clock` advances and SHALL contain zero `waitForTimeout` calls.

---

## Delivery Milestones

| Milestone | Scope | Requirements | Exit Checks |
|---|---|---|---|
| **C2N-M1 — Plain-TS Presentation Core & Audio Synth** | `src/presentation/case02/` (`ports`, `contract`, `sequences`, `sequencer`, `rewindClock`, `choiceGate`, `router`, `effects`, `controller`) + `src/app/case02Sound.ts` procedural WebAudio synthesizer + Vitest unit & fast-check properties `P1`–`P9`, `P12` | `R2`, `R3.1`, `R3.8`, `R5.3`, `R9.3`, `R9.4`, `R11`, `R17.3`, `R17.4`, `R18.1` | Node Vitest + `boundary.test.ts` + `eslint` + `tsc --noEmit` exit `0` |
| **C2N-M2 — `C2_SCARE_06` 3D Rewind, Seat Rig, & 4-Beat `ACT3` UI** | `src/world/case02/` (`case02SeatFraming.ts`, `case02FlashbackLook.ts`, `Case02FlashbackScene.tsx`) + `src/ui/case02/act3/` (`Case02RewindScreen`, `Case02SpinClock`, `Case02Act3Screens`, 4 beat/outcome enactments, `Case02ChoiceGate` wiring, `reduceEffects` & pause focus restore) + `P10`, `P11`, `P13` | `R1`, `R3.2`–`R3.7`, `R4`, `R5.1`, `R5.2`, `R5.4`, `R5.5`, `R6`–`R10`, `R18.2`, `R18.3`, `R19`, `R20` | Scoped Vitest jsdom + node geometry/frustum/look tests (`P10`, `P11`, `P13`) + `selectors-only.test.ts` exit `0` |
| **C2N-M3 — `ACT4` *The Notebook*, 4-Pillar Review, Simulator, & Walnut-Brass PNG Card** | Upgraded `Case02Debrief` / `Case02NotebookDebrief`, fountain-pen inscription, `Case02EpistemicReview`, inline `19:14` simulator divider, `src/ui/case02/ruleCard/` (`CASE02_RULE_CARD_PALETTE`, `exportCase02RuleCard`, contrast & layout properties `P14`, `P15`), `src/app/{case02Presentation,compose,App}.ts(x)` wiring + v1 cleanup | `R12`–`R17`, `R20`, `R21` | Full `npm run test` + WCAG contrast & layout property tests (`P14`, `P15`) + `npm run build` exit `0` |
| **C2N-M4 — Headless Playwright E2E Suite & Full Regression** | `tests/e2e/case-02-rewind-notebook.spec.ts` using `virtualPointerLock.ts` + `playCase02ToAct3Handoff` + `page.clock` + PNG header/dimension verifier + Case #01 non-regression check | `R22`, full end-to-end validation of `R1`–`R21` | `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build`, and headless `npx playwright test tests/e2e/case-02-rewind-notebook.spec.ts` all exit `0` |

---

## Decisions Made in This Document

- **D-1 (Fixed `Case02_Seat_View` in `ACT3`/`ACT4`):** Free walking and mouse-look are disabled in `ACT3` and `ACT4`; the camera glides deterministically between `CASE02_SEAT_FRAMINGS` at `SEATED_EYE_HEIGHT = 1.18 m`.
- **D-2 (Single `<MargaretStudyRoom />` `<Canvas>` across `ACT1`–`ACT4`):** `C2_SCARE_06` hides `$48,500` receipts and switches study props during the dark `cut`/`receipt_vanish` window inside the already-mounted `<MargaretStudyRoom />`, avoiding WebGL context churn.
- **D-3 (Boundary-clean structural contract bridged to `case02.channel`):** `src/presentation/case02/` imports only `../../interaction/presentationContract`, `../../engine/case02`, and `./*` sibling files, while `createCase02PresentationContract(backing)` in `src/interaction/case02PresentationContract.ts` bridges `pauseOpen` and `pressure` directly onto `case02.channel` so `<TopLayer>` (`PauseMenu`) and `<EffectLayer>` share one source of truth.
- **D-4 (`450 ms` `choices_ready` gate in `DECISION`):** A bounded `450 ms` reveal step (`0 ms` on adoption) plus neutral heading focus prevents carryover clicks or held keys from `BEAT_2`'s `Continue` button from accidentally triggering a `19:14` choice.
- **D-5 (Zero countdown, rhythmic easing):** No timer ever chooses for Margaret; tension eases monotonically (`alertMix: 1 → 0`) when the player chooses `'BOOKMARKED_SUPPORT'` or `'CALL_EMILY'` and stays active for `'CALL_POPUP'`.
- **D-6 (Grounded epistemic restraint):** Neither `OUTCOME` nor `ACT4` ever claims that one choice guarantees saving or recovering the `$48,500 USD`, and `"Daniel"` remains explicitly `"Identity unverified"`.
- **D-7 (4-Pillar Epistemic Review replaces numeric scoring):** Case #02 renders four qualitative epistemic pillars rather than Case #01's 5-skill `scoreDelta` rubric.
- **D-8 (Inline `19:14` simulator immutability):** Previewing alternative choices in `ACT4` updates only `debriefPreviewChoice` behind a prominent historical-vs-hypothetical divider.
- **D-9 (Walnut-and-Brass `1080 × 1920` Canvas 2D Rule Card):** Reuses the zero-dependency Canvas 2D + bundled SIL OFL `Plus Jakarta Sans` architecture with a bespoke Case #02 walnut-and-brass palette (`case-02-rule-card-{en,vi}.png`).
- **D-10 (100% Procedural WebAudio in `src/app/case02Sound.ts`):** All 11 penlight, horror, forensic, rewind, and fountain-pen cues are synthesized from oscillators and filtered noise buffers with zero external audio files.
- **D-11 (`EN` fresh-session default, live `VI`/`EN` parity):** Matches `701ab88` baseline (`language: 'EN'`, `reduceEffects: false`).
- **D-12 (Zero-OS-Mouse-Lock E2E):** All browser journeys run strictly in headless Chromium using `virtualPointerLock.ts` and `page.clock`.

---

## Cross-Spec Handoffs & Boundaries

- **H-1 (`case-02-the-other-end` — `C2_SCARE_06`, `pressureWriter`, & 4-Pillar Selectors):** `dispatchCase02` emits `C2_SCARE_06` on `PRESS_CASE02_RECONSTRUCT` (`ACT2 → ACT3`), exposes `20:45` as `CASE02_CLOCK_KEYS.present` (`19:12` / `19:13` / `19:14` for `ACT3`), exposes `pillarReviews: readonly Case02PillarReview[]` on `getCase02DebriefView(state)`, and exposes `pressureWriter` on `result.case02` (`C2E/3.1`).
- **H-2 (`case-02-investigation-study` — `ACT2 → ACT3` Room Handoff & `virtualPointerLock.ts`):** `Case02RoomSession` synchronously releases Pointer Lock, clears `target`/`overlay`/`transitionPlaying`, writes `pressureWriter` off at `ACT2 → ACT3`, and stops `ACT1`/`ACT2` room loops when `getCase02LifecyclePhase` enters `'ACT3'`, while `tests/e2e/helpers/{virtualPointerLock,case02Journey}.ts` provide the shared headless pointer-lock shim and `playCase02ToAct3Handoff`.
- **H-3 (`case-02-environment-art` — Pre-Call Monitor Textures & Articulated Clock/Desk Props):** `src/world/case02/case02Textures.ts` exports glyph-free `popupAlert1912` and `calmGuide1914` monitor screen `DataTexture`s, and `GrandfatherClock3D` exposes rewind/pendulum angles driven by `Case02FlashbackScene` during `C2_SCARE_06`.
- **H-4 (`src/app/compose.ts` & `src/app/App.tsx` — Dual-Case Composition Seam):** Owned by dedicated integration task `C2N-M3` Task `9.1`, which wraps `case02.channel` via `createCase02PresentationContract(backing)`, wires `createCase02SoundPort` + `createCase02WorldSound` + `createCase02Presentation` into `result.case02`, deletes superseded v1 `Case02Act3.tsx`, and updates `case02.integration.test.tsx` without altering Case #01's `GameLayers`.
- **H-5 (`src/ui/debrief/assets/fonts/PlusJakartaSans-Variable.ttf`):** Read-only reuse of the already-bundled SIL OFL 1.1 variable font via `ruleCardFont` loader — zero duplicate font binaries added to `dist/`.
- **H-6 (`src/interaction/pointerLock.clickSites.test.ts`):** Neither `ACT3` nor `ACT4` ever calls `pointerLock.request(`, keeping the existing click-sites allowlist 100% intact.
