// The pure input gate, every row (design "One pure input gate", R6.5, R8.7,
// R11.5).
import { describe, expect, test } from 'vitest';
import { PHASES, type Phase } from '../engine';
import type { OverlayKind } from './channel';
import { inputGate, type InputMode } from './inputGate';

const OVERLAYS: readonly (OverlayKind | null)[] = [
  null,
  'OBJ_01',
  'WASTEBASKET',
  'CABINET',
  'LAPTOP',
  'PHONE',
  'NOTEBOOK',
];

type Row = [
  phase: Phase,
  overlay: OverlayKind | null,
  pauseOpen: boolean,
  restartConfirmation: boolean,
  transitionPlaying: boolean,
  expected: InputMode,
];

const rows: Row[] = [
  // Room_Mode.
  ['ACT1', null, false, false, false, 'room'],
  // An Overlay blocks room controls (R11.5).
  ...OVERLAYS.filter((o) => o !== null).map(
    (o): Row => ['ACT1', o, false, false, false, 'overlay'],
  ),
  // The Deduction_Board.
  ['ACT2', null, false, false, false, 'board'],
  // Pause, Restart_Confirmation and a transition turn everything off.
  ['ACT1', null, true, false, false, 'none'],
  ['ACT1', null, false, true, false, 'none'],
  ['ACT1', null, false, false, true, 'none'],
  ['ACT1', 'PHONE', true, false, false, 'none'],
  ['ACT1', 'PHONE', false, true, false, 'none'],
  ['ACT1', 'PHONE', false, false, true, 'none'],
  ['ACT2', null, true, false, false, 'none'],
  ['ACT2', null, false, true, false, 'none'],
  ['ACT2', null, false, false, true, 'none'],
  // Every other Phase.
  ['START_MENU', null, false, false, false, 'none'],
  ['CASE_SELECT', null, false, false, false, 'none'],
  ['CASE_BRIEFING', null, false, false, false, 'none'],
  ['CASE_BRIEFING', null, false, false, true, 'none'],
  ['ACT3', null, false, false, false, 'none'],
  ['ACT3', null, true, false, false, 'none'],
  ['ACT4', null, false, false, false, 'none'],
];

describe('inputGate', () => {
  test.each(rows)('%s overlay=%s pause=%s restart=%s transition=%s -> %s', (p, o, pause, restart, tr, expected) => {
    expect(inputGate(p, o, pause, restart, tr)).toBe(expected);
  });

  // Every combination, so no input slips through a row the table missed.
  const flags = [false, true];
  const all: Row[] = [];
  for (const phase of PHASES)
    for (const overlay of OVERLAYS)
      for (const pause of flags)
        for (const restart of flags)
          for (const transition of flags) {
            const blocked = pause || restart || transition;
            const expected: InputMode = blocked
              ? 'none'
              : phase === 'ACT1'
                ? overlay === null
                  ? 'room'
                  : 'overlay'
                : phase === 'ACT2'
                  ? 'board'
                  : 'none';
            all.push([phase, overlay, pause, restart, transition, expected]);
          }

  test('room controls are live only in ACT1 with no Overlay and nothing paused or playing', () => {
    for (const [p, o, pause, restart, tr, expected] of all) {
      expect(inputGate(p, o, pause, restart, tr), JSON.stringify([p, o, pause, restart, tr])).toBe(
        expected,
      );
    }
    expect(all).toHaveLength(PHASES.length * OVERLAYS.length * 8);
  });
});
