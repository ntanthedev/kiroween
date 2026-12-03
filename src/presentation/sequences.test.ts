import { describe, expect, it } from 'vitest';
import type { SequenceKind } from '../interaction/presentationContract';
import {
  BEAT1_RESULT_SEQUENCE,
  BEAT2_SEQUENCE,
  BEAT3_SEQUENCE,
  BEAT4_SEQUENCE,
  CONSEQUENCE_SEQUENCE,
  FOLLOWUP_MESSAGE_COUNT,
  GROUP_MESSAGE_COUNT,
  REWIND_MS,
  REWIND_SEQUENCE,
  SEQUENCES,
  SEQUENCE_KIND_ORDER,
  type SequenceDef,
  type StepCue,
} from './sequences';

const KINDS: readonly SequenceKind[] = ['rewind', 'beat1Result', 'beat2', 'beat3', 'beat4', 'consequence'];

/** `id@atMs` for every step, so one literal states a whole table row. */
function offsets(def: SequenceDef): string[] {
  return def.steps.map((step) => `${step.id}@${step.atMs}`);
}

describe('sequence table', () => {
  it('has exactly the six kinds of the Presentation_Contract, each under its own key', () => {
    expect(Object.keys(SEQUENCES).sort()).toEqual([...KINDS].sort());
    for (const kind of KINDS) expect(SEQUENCES[kind].kind).toBe(kind);
  });

  it('orders the kinds rewind < beat1Result < beat2 < beat3 < beat4 < consequence', () => {
    expect(SEQUENCE_KIND_ORDER).toEqual(['rewind', 'beat1Result', 'beat2', 'beat3', 'beat4', 'consequence']);
  });

  it('uses the offsets of the design table', () => {
    expect(offsets(REWIND_SEQUENCE)).toEqual([
      'cut@0',
      'noise@300',
      'breath@1000',
      'switch@1600',
      'relight@2800',
      'done@4000',
    ]);
    expect(offsets(BEAT1_RESULT_SEQUENCE)).toEqual(['result@0', 'explanation@900']);
    expect(offsets(BEAT2_SEQUENCE)).toEqual([
      'g1@400',
      'g2@1400',
      'g3@2400',
      'g4@3400',
      'explanation@4400',
    ]);
    expect(offsets(BEAT3_SEQUENCE)).toEqual(['intro@0', 'frozen@2200', 'gone@4000', 'explanation@5200']);
    expect(offsets(BEAT4_SEQUENCE)).toEqual([
      'enter@0',
      'officer@600',
      'follow1@2200',
      'follow2@3800',
      'call@5400',
      'settled@6000',
    ]);
    expect(offsets(CONSEQUENCE_SEQUENCE)).toEqual(['scene@0', 'settled@1500']);
  });

  it.each(KINDS)('%s: offsets never decrease, step ids are unique, offsets are whole ms >= 0', (kind) => {
    const { steps } = SEQUENCES[kind];
    expect(steps.length).toBeGreaterThan(0);
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i]!;
      expect(Number.isInteger(step.atMs)).toBe(true);
      expect(step.atMs).toBeGreaterThanOrEqual(0);
      if (i > 0) expect(step.atMs).toBeGreaterThanOrEqual(steps[i - 1]!.atMs);
    }
    expect(new Set(steps.map((step) => step.id)).size).toBe(steps.length);
  });

  it('keeps the rewind total at REWIND_MS = 4000, within 2000 to 6000 ms (R3.3)', () => {
    expect(REWIND_MS).toBe(4000);
    const last = REWIND_SEQUENCE.steps[REWIND_SEQUENCE.steps.length - 1]!;
    expect(last.id).toBe('done');
    expect(last.atMs).toBe(REWIND_MS);
    expect(REWIND_MS).toBeGreaterThanOrEqual(2000);
    expect(REWIND_MS).toBeLessThanOrEqual(6000);
  });

  it('keeps the message counts in step with the keys the UI maps them to', () => {
    expect(GROUP_MESSAGE_COUNT).toBe(4);
    expect(FOLLOWUP_MESSAGE_COUNT).toBe(2);
    const groupSteps = BEAT2_SEQUENCE.steps.filter((step) => /^g\d+$/.test(step.id));
    expect(groupSteps).toHaveLength(GROUP_MESSAGE_COUNT);
    expect(groupSteps.map((step) => step.id)).toEqual(['g1', 'g2', 'g3', 'g4']);
    const followSteps = BEAT4_SEQUENCE.steps.filter((step) => /^follow\d+$/.test(step.id));
    expect(followSteps).toHaveLength(FOLLOWUP_MESSAGE_COUNT);
    expect(followSteps.map((step) => step.id)).toEqual(['follow1', 'follow2']);
  });

  it('orders the Beat 4 items officer < follow1 < follow2 < call < settled, strictly in time', () => {
    const ids = BEAT4_SEQUENCE.steps.map((step) => step.id);
    expect(ids).toEqual(['enter', 'officer', 'follow1', 'follow2', 'call', 'settled']);
    const at = (id: string): number => BEAT4_SEQUENCE.steps.find((step) => step.id === id)!.atMs;
    expect(at('officer')).toBeLessThan(at('follow1'));
    expect(at('follow1')).toBeLessThan(at('follow2'));
    expect(at('follow2')).toBeLessThan(at('call'));
    expect(at('call')).toBeLessThan(at('settled'));
  });
});

describe('cue attachments', () => {
  const cuesByStep = (def: SequenceDef): Record<string, readonly StepCue[]> =>
    Object.fromEntries(def.steps.flatMap((step) => (step.cues ? [[step.id, step.cues] as const] : [])));

  it('attaches the cassette at cut, breathing at breath and nothing else in the rewind', () => {
    expect(cuesByStep(REWIND_SEQUENCE)).toEqual({
      cut: [{ cue: 'rewindCassette' }],
      breath: [{ cue: 'heavyBreathing' }],
    });
  });

  it('attaches ting at result and nothing else in beat1Result', () => {
    expect(cuesByStep(BEAT1_RESULT_SEQUENCE)).toEqual({ result: [{ cue: 'ting' }] });
  });

  it('attaches a ping and a vibration to each group message', () => {
    const arrival = [{ cue: 'messagePing' }, { cue: 'phoneVibrate' }];
    expect(cuesByStep(BEAT2_SEQUENCE)).toEqual({ g1: arrival, g2: arrival, g3: arrival, g4: arrival });
  });

  it('attaches the thud to frozen and nothing else in beat3', () => {
    expect(cuesByStep(BEAT3_SEQUENCE)).toEqual({ frozen: [{ cue: 'frozenThud' }] });
  });

  it('attaches a ping and a vibration to each officer message, and a held ringtone loop to call', () => {
    const arrival = [{ cue: 'messagePing' }, { cue: 'phoneVibrate' }];
    expect(cuesByStep(BEAT4_SEQUENCE)).toEqual({
      officer: arrival,
      follow1: arrival,
      follow2: arrival,
      call: [{ cue: 'ringtone', loop: true, stopAt: 'never' }],
    });
  });

  it('attaches no cue in the consequence sequence', () => {
    expect(cuesByStep(CONSEQUENCE_SEQUENCE)).toEqual({});
  });

  it('marks only the ringtone as a loop that outlives its sequence', () => {
    const looping = KINDS.flatMap((kind) =>
      SEQUENCES[kind].steps.flatMap((step) =>
        (step.cues ?? []).filter((c) => c.loop === true || c.stopAt === 'never').map((c) => c.cue),
      ),
    );
    expect(looping).toEqual(['ringtone']);
  });
});
