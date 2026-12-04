# Implementation Plan

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Q does not close the board
  - **CRITICAL**: This test MUST FAIL on unfixed code. Failure confirms the bug exists.
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior and validates the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that show `KeyQ` is dropped in the `'board'` branch
  - **Scoped PBT Approach**: The bug is deterministic, so scope the property to `KeyQ` keydown events with `repeat = false`, no Ctrl/Alt/Meta, and a non-editable target, while the board is open
  - Case #01, in `src/ui/useRoomKeys.test.tsx`: use the `openBoard()` helper, press `KeyQ`, assert `CLOSE_DEDUCTION_BOARD` is dispatched once, phase is ACT1, `channel.overlay` is null, and no Pointer Lock request is made
  - Case #02, in `src/ui/case02/Case02Room.test.tsx`: open the board, press `KeyQ` with the existing `pressKey` helper, assert `closeCase02Board()` is dispatched, the lifecycle phase is back in the room, and no Pointer Lock request is made
  - Round trip: `Q`, `Q`, `Q` from room mode ends open, closed, open (use fast-check over odd and even press counts)
  - Run the tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests FAIL (this proves the bug exists)
  - Document counterexamples (e.g. "no action dispatched, phase stays ACT2 after `KeyQ` on the board")
  - Mark the task complete when the tests are written, run, and the failure is documented
  - _Requirements: 1.1, 1.2, 2.1, 2.2_

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - All other input behaves as before
  - **IMPORTANT**: Follow observation-first methodology
  - Observe on UNFIXED code: `Esc` closes the board, `H` outside an editable element requests a hint, `E`/`Tab`/`W`/`A`/`S`/`D` dispatch nothing (and `Tab` is not prevented), `Q` in room mode opens the board
  - Observe on UNFIXED code: `Q` in overlay, pause, restart confirmation, transition, phase screens, ACT3 and ACT4 dispatches nothing
  - Observe on UNFIXED code: `Q` with `repeat: true`, with Ctrl/Alt/Meta, or from an `<input>`/`<textarea>` on the board dispatches nothing and does not close it
  - Write a fast-check property over generated key events (code from `KeyQ`, `KeyE`, `Tab`, `Escape`, `KeyH`, WASD; modifiers; repeat; editable target; mode) where `NOT isBugCondition(event)`: dispatched actions, overlay state and Pointer Lock requests equal the expected table observed from the unfixed router
  - Keep the existing suites (`useRoomKeys.test.tsx`, `Case02Room.test.tsx`, `PauseMenu.test.tsx`) as the baseline for observed behavior
  - Run the tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms the baseline behavior to preserve)
  - Mark the task complete when the tests are written, run, and passing on unfixed code
  - _Requirements: 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

- [x] 3. Fix for Q not closing the Deduction Board and Evidence Board

  - [x] 3.1 Implement the fix
    - In `src/ui/useRoomKeys.ts`, `'board'` branch: add a `KeyQ` case after `Escape` that, when `!event.defaultPrevented && !isEditableTarget(event.target)`, dispatches `closeDeductionBoard()` and returns
    - In `src/ui/case02/useCase02RoomKeys.ts`, `'board'` branch: add the same case dispatching `closeCase02Board()`
    - Keep `Escape` and `KeyQ` as separate cases so `Esc` keeps its `defaultPrevented` guard
    - Update the `'board'` branch comment: Esc and Q close the board, E, Tab and WASD are ignored
    - Change the existing test "all other room keys (E, Q, Tab, WASD) are ignored on the Deduction_Board" (`src/ui/useRoomKeys.test.tsx`, around line 489) to drop `KeyQ` from the ignored list
    - Do not edit `src/interaction`, `src/engine`, `src/app`, or the `investigation-room` and Case #02 specs; report the R11.3/R11.5 wording to the spec owner in the handoff note (AGENTS.md)
    - _Bug_Condition: isBugCondition(X) where X.mode = 'board' AND X.code = 'KeyQ' AND NOT X.repeat AND no Ctrl/Alt/Meta AND NOT isEditableTarget(X.target)_
    - _Expected_Behavior: boardClosed(result) AND pointerLockRequests(result) = 0, via closeDeductionBoard() / closeCase02Board()_
    - _Preservation: Esc, X button, H, ignored room keys, room-mode Q, Q in overlay/pause/restart/transition/phase screens, Q in editable targets, Q with modifiers or repeat all behave as before_
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

  - [x] 3.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Q closes the board
    - **IMPORTANT**: Re-run the SAME tests from task 1. Do NOT write new tests.
    - The tests from task 1 encode the expected behavior
    - **EXPECTED OUTCOME**: Tests PASS (confirms the bug is fixed)
    - _Requirements: 2.1, 2.2_

  - [x] 3.3 Verify preservation tests still pass
    - **Property 2: Preservation** - All other input behaves as before
    - **IMPORTANT**: Re-run the SAME tests from task 2. Do NOT write new tests.
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Confirm the existing `useRoomKeys.test.tsx`, `Case02Room.test.tsx` and `PauseMenu.test.tsx` suites still pass

  - [x] 3.4 Add unit and end-to-end coverage
    - Unit: `Q` with `repeat: true`, with Ctrl/Alt/Meta, or from an `<input>` does nothing on the board in both routers
    - Unit: held `Q` (keydown then `repeat: true` keydown) from room mode leaves the board open
    - E2E in `tests/e2e`: Case #01 reach the board, press `Q`, check the room and Click_To_Continue are shown, press `Q` again to reopen; repeat for Case #02
    - E2E: with the Pause_Menu open over the board, `Q` does nothing
    - Result: the Case #01 journey runs on `main`. The Case #02 journey is written but `test.skip` on `main`, because commit `f6178ce` locks Case #02 as COMING_SOON and the menu cannot start it. It passed once on a local build that passed `case02Store` back to `CaseSelect`. Until Case #02 is unlocked, `Q` on the Evidence_Board is covered by unit tests only. Unskip it together with `case-02-the-other-end.spec.ts`
    - _Requirements: 2.1, 2.2, 2.3, 3.5, 3.6, 3.7_

- [x] 4. Checkpoint - Ensure all tests pass
  - Run `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build`, then `npm run test:e2e`
  - Ensure all tests pass, ask the user if questions arise.
