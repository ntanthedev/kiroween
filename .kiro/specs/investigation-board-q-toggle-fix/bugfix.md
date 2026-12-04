# Bugfix Requirements Document

## Introduction

In the investigation room, pressing `Q` opens the Deduction Board (Case #01) or the Evidence Board (Case #02), but pressing `Q` again does nothing. The board closes only with `Esc` or the on-screen X button. The bottom HUD advertises `Q: Deduction board` as a shortcut, so players expect `Q` to toggle the board. The approved script (section 6) names `Esc` and `X` as the close methods, so this fix adds `Q` as a third, equivalent way out of the board and removes no existing one.

Root cause: the single key router handles `KeyQ` only in the `'room'` input mode. When the board is open, `inputGate` returns `'board'`, and the `'board'` branch handles only `Escape` and `KeyH`. `KeyQ` falls through and is ignored. This is deliberate in the current code (comment "all other room keys (E, Q, Tab, WASD) are ignored (R11.5)"). The same gap exists in both routers:

- `src/ui/useRoomKeys.ts` (Case #01), `'board'` branch at lines 111-124.
- `src/ui/case02/useCase02RoomKeys.ts` (Case #02), `'board'` branch at lines 107-120.

No change is needed in `src/interaction` or in the Pointer Lock listener pair in `src/app`: closing the board by key already requests no Pointer Lock (R9.10, D-8), and this fix reuses the existing close path.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the Deduction Board is open in Case #01 (ACT2) and the player presses `Q` THEN the system ignores the key and the board stays open.

1.2 WHEN the Evidence Board is open in Case #02 and the player presses `Q` THEN the system ignores the key and the board stays open.

### Expected Behavior (Correct)

2.1 WHEN the Deduction Board is open in Case #01 (ACT2), the focused element is not editable, and the player presses `Q` (without Ctrl, Alt or Meta, not as an auto-repeat event, and without another handler already having called `preventDefault`) THEN the system SHALL close the board exactly as `Esc` does: dispatch `closeDeductionBoard()`, return to the room, and request no Pointer Lock, so Click_To_Continue is shown.

2.2 WHEN the Evidence Board is open in Case #02, the focused element is not editable, and the player presses `Q` (without Ctrl, Alt or Meta, not as an auto-repeat event, and without another handler already having called `preventDefault`) THEN the system SHALL close the board exactly as `Esc` does: dispatch `closeCase02Board()` and return to the room without requesting Pointer Lock.

2.3 WHEN a single `Q` press that opened the board produces auto-repeat events THEN the system SHALL treat them as part of the opening press, so the board does not close and reopen from one held key.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the game is in room mode and the player presses `Q` THEN the system SHALL CONTINUE TO open the board.

3.2 WHEN the board is open and the player presses `Esc`, or clicks the X button THEN the system SHALL CONTINUE TO close it, with Pointer Lock requested only by the X click that returns the game to room mode (R9.5, D-8).

3.3 WHEN the board is open and the player presses `H` outside an editable element THEN the system SHALL CONTINUE TO request a hint.

3.4 WHEN the board is open and the player presses `E`, `Tab`, `W`, `A`, `S` or `D` THEN the system SHALL CONTINUE TO ignore the key.

3.5 WHEN an Object_Screen overlay, the Pause_Menu, the Restart_Confirmation, a transition, or a Phase_Screen is shown and the player presses `Q` THEN the system SHALL CONTINUE TO ignore it, and it SHALL NOT open or close any board.

3.6 WHEN the player types `q` or `Q` in an editable element (input, textarea, select, contenteditable) on the board THEN the system SHALL CONTINUE TO insert the character and SHALL NOT close the board.

3.7 WHEN `Q` is pressed together with Ctrl, Alt or Meta THEN the system SHALL CONTINUE TO ignore it.

## Bug Condition

```pascal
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

```pascal
// Property: Fix Checking
FOR ALL X WHERE isBugCondition(X) DO
  result <- routeKey'(X)
  ASSERT boardClosed(result) AND pointerLockRequests(result) = 0
END FOR

// Property: Preservation Checking
FOR ALL X WHERE NOT isBugCondition(X) DO
  ASSERT routeKey(X) = routeKey'(X)
END FOR
```
