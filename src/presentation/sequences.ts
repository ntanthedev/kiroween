// The step schedule of every ACT3 sequence (design "Sequence data", DD-7, DD-9).
// All durations live here as data, so they can be tuned without changing
// behavior. RD-M1 and RD-M2 use this one table; RD-M2 adds only what rides on
// these steps.
import type { SequenceKind } from '../interaction/presentationContract';
import type { CueId } from './ports';

/** One cue that a step starts when it is reached. */
export type StepCue = {
  readonly cue: CueId;
  readonly loop?: boolean;
  /** `'never'`: the loop outlives its sequence and the controller takes it over. */
  readonly stopAt?: 'sequenceEnd' | 'never';
};

/** `atMs` is the absolute offset from the sequence start. */
export type StepDef = {
  readonly id: string;
  readonly atMs: number;
  readonly cues?: readonly StepCue[];
};

export type SequenceDef = { readonly kind: SequenceKind; readonly steps: readonly StepDef[] };

/** Group messages of Beat 2 (steps `g1` to `g4`). The UI maps them to UI_Text_Keys. */
export const GROUP_MESSAGE_COUNT = 4;
/** Follow-up officer messages of Beat 4 (steps `follow1` and `follow2`). */
export const FOLLOWUP_MESSAGE_COUNT = 2;
/** Length of the rewind: within 2 to 6 s (R3.3). */
export const REWIND_MS = 4000;

const MESSAGE_ARRIVAL: readonly StepCue[] = [{ cue: 'messagePing' }, { cue: 'phoneVibrate' }];

export const REWIND_SEQUENCE: SequenceDef = {
  kind: 'rewind',
  steps: [
    { id: 'cut', atMs: 0, cues: [{ cue: 'rewindCassette' }] },
    { id: 'noise', atMs: 300 },
    { id: 'breath', atMs: 1000, cues: [{ cue: 'heavyBreathing' }] },
    { id: 'switch', atMs: 1600 },
    { id: 'relight', atMs: 2800 },
    { id: 'done', atMs: REWIND_MS },
  ],
};

export const BEAT1_RESULT_SEQUENCE: SequenceDef = {
  kind: 'beat1Result',
  steps: [
    { id: 'result', atMs: 0, cues: [{ cue: 'ting' }] },
    { id: 'explanation', atMs: 900 },
  ],
};

export const BEAT2_SEQUENCE: SequenceDef = {
  kind: 'beat2',
  steps: [
    { id: 'g1', atMs: 400, cues: MESSAGE_ARRIVAL },
    { id: 'g2', atMs: 1400, cues: MESSAGE_ARRIVAL },
    { id: 'g3', atMs: 2400, cues: MESSAGE_ARRIVAL },
    { id: 'g4', atMs: 3400, cues: MESSAGE_ARRIVAL },
    { id: 'explanation', atMs: 4400 },
  ],
};

export const BEAT3_SEQUENCE: SequenceDef = {
  kind: 'beat3',
  steps: [
    { id: 'intro', atMs: 0 },
    { id: 'frozen', atMs: 2200, cues: [{ cue: 'frozenThud' }] },
    { id: 'gone', atMs: 4000 },
    { id: 'explanation', atMs: 5200 },
  ],
};

export const BEAT4_SEQUENCE: SequenceDef = {
  kind: 'beat4',
  steps: [
    { id: 'enter', atMs: 0 },
    { id: 'officer', atMs: 600, cues: MESSAGE_ARRIVAL },
    { id: 'follow1', atMs: 2200, cues: MESSAGE_ARRIVAL },
    { id: 'follow2', atMs: 3800, cues: MESSAGE_ARRIVAL },
    { id: 'call', atMs: 5400, cues: [{ cue: 'ringtone', loop: true, stopAt: 'never' }] },
    { id: 'settled', atMs: 6000 },
  ],
};

export const CONSEQUENCE_SEQUENCE: SequenceDef = {
  kind: 'consequence',
  steps: [
    { id: 'scene', atMs: 0 },
    { id: 'settled', atMs: 1500 },
  ],
};

/** The kinds in the order ACT3 shows them: `rewind < beat1Result < ... < consequence`. */
export const SEQUENCE_KIND_ORDER: readonly SequenceKind[] = [
  'rewind',
  'beat1Result',
  'beat2',
  'beat3',
  'beat4',
  'consequence',
];

export const SEQUENCES: Readonly<Record<SequenceKind, SequenceDef>> = {
  rewind: REWIND_SEQUENCE,
  beat1Result: BEAT1_RESULT_SEQUENCE,
  beat2: BEAT2_SEQUENCE,
  beat3: BEAT3_SEQUENCE,
  beat4: BEAT4_SEQUENCE,
  consequence: CONSEQUENCE_SEQUENCE,
};
