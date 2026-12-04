# Investigation Board Q Toggle Bugfix Design

## Overview

Pressing `Q` in room mode opens the Deduction Board (Case #01) or the Evidence Board (Case #02). Pressing `Q` again does nothing, although the HUD advertises `Q: Deduction board`. Each key router has one keydown listener. In `'board'` mode it handles only `Escape` and `KeyH`, so `KeyQ` falls through.

The fix adds a `KeyQ` case to the `'board'` branch of both routers. It reuses the close path that `Escape` already uses (`closeDeductionBoard()` / `closeCase02Board()`), and applies the same guards as `H` (not an auto-repeat, not an editable target). Modifier keys are already filtered at the top of the listener. No change is needed in `src/interaction`, `src/engine`, or the Pointer Lock listener pair in `src/app`.

One existing test, "all other room keys (E, Q, Tab, WASD) are ignored on the Deduction_Board", asserts the old behavior for `Q` and must be changed as part of the fix.

## Glossary

- **Bug_Condition (C)**: A `keydown` for `KeyQ` that reaches the router in `'board'` mode, is not an auto-repeat, has no Ctrl/Alt/Meta, and has a non-editable target.
- **Property (P)**: The board closes exactly as it does for `Esc`, and no Pointer Lock request is made.
- **Preservation**: All other key and mouse behavior, in every mode, stays as it is.
- **`useRoomKeys`**: `src/ui/useRoomKeys.ts`, the Case #01 key router. `'board'` branch at lines 111-124.
- **`useCase02RoomKeys`**: `src/ui/case02/useCase02RoomKeys.ts`, the Case #02 key router. `'board'` branch at lines 107-120.
- **`inputGate`**: `src/interaction/inputGate.ts`. Returns `'room' | 'overlay' | 'board' | 'none'` from phase, overlay, pause, restart confirmation and transition state.
- **`isEditableTarget`**: Local helper in both files. True for input, textarea, select and contenteditable elements.

## Bug Details

### Bug Condition

The bug manifests when the board is open and the player presses `Q`. `inputGate` returns `'board'`, and the `'board'` branch has no `KeyQ` case, so the event is dropped. The code comment in `useRoomKeys.ts` ("all other room keys (E, Q, Tab, WASD) are ignored (R11.5)") shows this was intended before the bug report. The `Q` toggle is new behavior.

**Formal Specification:**
```
FUNCTION isBugCondition(X)
  INPUT: X of type KeyDownEvent with router mode
  OUTPUT: boolean

  RETURN X.mode = 'board'
         AND X.code = 'KeyQ'
         AND NOT X.repeat
         AND NOT X.defaultPrevented
         AND NOT X.ctrlKey AND NOT X.altKey AND NOT X.metaKey
         AND NOT isEditableTarget(X.target)
END FUNCTION
```

### Examples

- Case #01, ACT2, focus on the page body, press `Q`. Expected: phase returns to ACT1 and `CLOSE_DEDUCTION_BOARD` is dispatched once. Actual: nothing happens.
- Case #02, board open, press `Q`. Expected: `closeCase02Board()` is dispatched and the room shows. Actual: nothing happens.
- Press and hold `Q` in the room. The first keydown opens the board. Auto-repeat keydowns then arrive in `'board'` mode. Expected: the board stays open (R2.3). The existing `event.repeat` guard at the top of the branch already gives this.
- Board open, focus in a text input, type `q`. Expected: the character is inserted and the board stays open (R3.6).
- Board open, `Ctrl+Q`. Expected: ignored (R3.7).

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- `Q` in room mode opens the board.
- `Esc` and the X button close the board. Pointer Lock is requested only by the X click.
- `H` outside an editable element requests a hint on the board.
- `E`, `Tab`, `W`, `A`, `S`, `D` are ignored on the board, and `Tab` is not prevented.
- `Q` is ignored in overlay, pause, restart confirmation, transition, phase screens, ACT3 and ACT4.

**Scope:**
All inputs that are not a plain, non-repeat, non-editable `KeyQ` in `'board'` mode are unaffected. This includes every key in `'room'`, `'overlay'` and `'none'` modes, mouse clicks, and `KeyQ` with a modifier, as a repeat, or in an editable target.

## Hypothesized Root Cause

1. **Missing branch (confirmed by reading both files)**: The `'board'` branch lists `Escape` and `KeyH` only. `KeyQ` is handled in `'room'` mode only.
2. **Deliberate omission**: R11.5 and the comment say room keys are ignored on the board. The HUD hint `Q: Deduction board` was never matched by a close handler.
3. **Duplicate routers**: Case #02 copied the Case #01 router, so it has the same gap.

No timing, selector or listener-attachment cause applies. The `Q` that opens the board is handled in `'room'` mode, and the next `Q` takes the `'board'` branch.

## Correctness Properties

Property 1: Bug Condition - Q closes the board

_For any_ keydown where the bug condition holds (isBugCondition returns true), the fixed router SHALL dispatch the board's close action once (`closeDeductionBoard()` in Case #01, `closeCase02Board()` in Case #02), return to the room, and make no Pointer Lock request.

**Validates: Requirements 2.1, 2.2**

Property 2: Preservation - All other input behaves as before

_For any_ keydown where the bug condition does NOT hold (isBugCondition returns false), the fixed router SHALL produce the same dispatched actions, overlay state and Pointer Lock requests as the original router, preserving `Esc`, `H`, ignored room keys, room-mode `Q`, and `Q` in overlay, pause, restart, transition and editable-target cases.

**Validates: Requirements 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7**

## Fix Implementation

### Changes Required

**File**: `src/ui/useRoomKeys.ts`, function `useRoomKeys`, `'board'` branch.

1. Add a `KeyQ` case after the `Escape` case, sharing its guards:
   ```ts
   if (event.code === 'KeyQ' && !event.defaultPrevented && !isEditableTarget(event.target)) {
     store.dispatch(closeDeductionBoard());
     return;
   }
   ```
   The branch already returns on `event.repeat`, and the listener already returns on Ctrl/Alt/Meta.
2. Update the branch comment: Esc and Q close the board; E, Tab, WASD are ignored.

**File**: `src/ui/case02/useCase02RoomKeys.ts`, function `useCase02RoomKeys`, `'board'` branch.

3. Add the same case with `case02Store.dispatch(closeCase02Board())`.

**Not changed**: neither `Escape` nor `Q` closes when `event.defaultPrevented`, so a board child that consumes the key keeps the board open. Keep the two cases separate rather than merging them, since the key codes differ even though both check the same guards.

**Tests**: Change the existing test "all other room keys (E, Q, Tab, WASD) are ignored on the Deduction_Board" in `src/ui/useRoomKeys.test.tsx` (line 489) to drop `KeyQ` from the ignored list. Add the tests below.

**Docs**: Case #01 `investigation-room` R11.3/R11.5 and the matching Case #02 requirement describe `Q` as ignored on the board. Report to the spec owner. Do not edit those specs from this task (AGENTS.md).

## Testing Strategy

### Validation Approach

First write tests that fail on the unfixed code to confirm the root cause, then confirm they pass after the fix and that preservation tests pass before and after.

### Exploratory Bug Condition Checking

**Goal**: Show that `Q` is ignored on the board in both routers before the fix.

**Test Plan**: In `src/ui/useRoomKeys.test.tsx`, use the `openBoard()` helper, press `KeyQ`, and assert `CLOSE_DEDUCTION_BOARD` is dispatched. In `src/ui/case02/Case02Room.test.tsx`, use the existing `pressKey` helper after opening the board.

**Test Cases**:
1. **Case #01 Q closes**: ACT2, press `KeyQ`, expect phase ACT1 (fails on unfixed code).
2. **Case #02 Q closes**: board open, press `KeyQ`, expect lifecycle phase back to the room (fails on unfixed code).
3. **Round trip**: `Q`, `Q`, `Q` ends open, closed, open (fails on unfixed code).
4. **Held key**: `Q` keydown then `Q` with `repeat: true` leaves the board open (passes before and after).

**Expected Counterexamples**:
- No action is dispatched and the phase stays ACT2.
- Cause: missing `KeyQ` case in the `'board'` branch.

### Fix Checking

**Goal**: For all inputs where the bug condition holds, the fixed router closes the board.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := routeKey_fixed(input)
  ASSERT boardClosed(result) AND pointerLockRequests(result) = 0
END FOR
```

### Preservation Checking

**Goal**: For all inputs where the bug condition does not hold, the fixed router matches the original.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT routeKey_original(input) = routeKey_fixed(input)
END FOR
```

**Testing Approach**: Property-based testing with fast-check (already used for the engine) over generated key events (code from a set including `KeyQ`, `KeyE`, `Tab`, `Escape`, `KeyH`, WASD; modifiers; repeat; mode) gives wide coverage of the input space. Compare the dispatched action list and Pointer Lock requests against the expected table for the unfixed router.

**Test Plan**: Observe the existing suites on unfixed code first (`useRoomKeys.test.tsx`, `Case02Room.test.tsx`, `PauseMenu.test.tsx`), then keep them green.

**Test Cases**:
1. **Esc, H, other keys on the board**: unchanged actions.
2. **Q in room mode**: still opens the board.
3. **Q in overlay, pause, restart, transition, ACT3, ACT4**: still no action (existing "silent" suites).
4. **Q in an editable target, with Ctrl/Alt/Meta, or with repeat**: no close.

### Unit Tests

- Case #01 `Q` on the board dispatches `closeDeductionBoard()` once, ACT1, no Pointer Lock request, `channel.overlay` null.
- Case #02 `Q` on the board dispatches `closeCase02Board()` once and requests no Pointer Lock.
- `Q` with `repeat: true`, with Ctrl/Alt/Meta, or from an `<input>` does nothing on the board.
- Updated "ignored keys" test no longer lists `KeyQ`.

### Property-Based Tests

- For any key event in `'board'` mode, the close action is dispatched if and only if `isBugCondition` holds or the key is a non-prevented, non-repeat `Escape`.
- For any key event outside `'board'` mode, the actions are identical to the pre-fix router.
- For any sequence of non-repeat `Q` presses from room mode, the board is open after an odd count and closed after an even count.

### Integration Tests

- `tests/e2e`: in Case #01, reach the board, press `Q`, and check the room and Click_To_Continue are shown. Press `Q` again to reopen. Repeat for Case #02.
- Pause over the board: `Q` does nothing while the Pause_Menu is open.
- Run `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build`, then `npm run test:e2e`.
