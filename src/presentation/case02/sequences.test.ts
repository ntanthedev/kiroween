import { describe, expect, test } from 'vitest';
import {
  CASE02_CUE_IDS,
  CASE02_WORLD_SOUND_CUES,
  createSilentCase02AudioPort,
} from './ports';
import {
  CASE02_CHOICES_READY_MS,
  CASE02_REWIND_MS,
  CASE02_SEQUENCE_ORDER,
  CASE02_SEQUENCES,
} from './sequences';

describe('Case #02 presentation sequences & ports (case-02-rewind-and-notebook/1.1)', () => {
  test('declares all 11 Case02CueIds (7 world cues + 4 ACT3/ACT4 cues) with unique names', () => {
    expect(CASE02_WORLD_SOUND_CUES).toHaveLength(7);
    expect(CASE02_CUE_IDS).toHaveLength(11);
    expect(new Set(CASE02_CUE_IDS).size).toBe(11);
  });

  test('silent audio port returns inert SoundHandles pinned at 0 ms', () => {
    const port = createSilentCase02AudioPort();
    const handle = port.play('tapeSeekSweep', { loop: false, reduceEffects: true });
    expect(handle.positionMs).toBe(0);
    handle.pause();
    handle.resume();
    handle.stop();
    expect(handle.positionMs).toBe(0);
  });

  test('every sequence in CASE02_SEQUENCES has non-decreasing atMs, unique step IDs, and valid cues', () => {
    expect(CASE02_REWIND_MS).toBe(4200);
    expect(CASE02_CHOICES_READY_MS).toBe(450);
    expect(CASE02_SEQUENCE_ORDER).toEqual([
      'rewind',
      'beat1',
      'beat2',
      'decision',
      'outcome',
      'notebookEntry',
    ]);

    for (const kind of CASE02_SEQUENCE_ORDER) {
      const seq = CASE02_SEQUENCES[kind];
      expect(seq.kind).toBe(kind);
      expect(seq.steps.length).toBeGreaterThanOrEqual(2);
      expect(Object.isFrozen(seq)).toBe(true);
      expect(Object.isFrozen(seq.steps)).toBe(true);

      const ids = new Set<string>();
      let prevAt = -1;
      for (const step of seq.steps) {
        expect(ids.has(step.id)).toBe(false);
        ids.add(step.id);
        expect(step.atMs).toBeGreaterThanOrEqual(0);
        expect(step.atMs).toBeGreaterThan(prevAt);
        prevAt = step.atMs;
        for (const cue of step.cues ?? []) {
          expect(CASE02_CUE_IDS).toContain(cue.cue);
        }
      }
    }
  });

  test('pins exact step offsets and cues from design §2.3', () => {
    expect(CASE02_SEQUENCES.rewind.steps.map((s) => [s.id, s.atMs])).toEqual([
      ['cut', 0],
      ['power_hum', 350],
      ['dial_rewind', 1050],
      ['receipt_vanish', 1800],
      ['flashback_seat', 2900],
      ['done', 4200],
    ]);
    expect(CASE02_SEQUENCES.rewind.steps[1]?.cues).toEqual([{ cue: 'tapeSeekSweep' }]);
    expect(CASE02_SEQUENCES.rewind.steps[2]?.cues).toEqual([{ cue: 'dialToneRewind' }]);

    expect(CASE02_SEQUENCES.beat1.steps.map((s) => [s.id, s.atMs])).toEqual([
      ['article', 0],
      ['hijack_lockup', 550],
      ['ready', 1200],
    ]);
    expect(CASE02_SEQUENCES.beat1.steps[1]?.cues).toEqual([{ cue: 'popupSiren' }]);

    expect(CASE02_SEQUENCES.beat2.steps.map((s) => [s.id, s.atMs])).toEqual([
      ['anchor_bookmark', 0],
      ['anchor_emily', 650],
      ['ready', 1250],
    ]);

    expect(CASE02_SEQUENCES.decision.steps.map((s) => [s.id, s.atMs])).toEqual([
      ['prompt', 0],
      ['choices_ready', 450],
    ]);

    expect(CASE02_SEQUENCES.outcome.steps.map((s) => [s.id, s.atMs])).toEqual([
      ['enactment', 0],
      ['summary', 900],
      ['ready', 1500],
    ]);

    expect(CASE02_SEQUENCES.notebookEntry.steps.map((s) => [s.id, s.atMs])).toEqual([
      ['ink_stroke', 0],
      ['settled', 1100],
    ]);
    expect(CASE02_SEQUENCES.notebookEntry.steps[0]?.cues).toEqual([{ cue: 'fountainPenScratch' }]);
  });
});
