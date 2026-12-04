// Immutable step schedules for Case #02 `C2_SCARE_06` rewind, 4-beat Margaret POV,
// and ACT4 *The Notebook* entry (case-02-rewind-and-notebook/1.1; design §2.3,
// R3.1, R6.3, R7.2, R8.1, R9.1, R10.1, R12.2).
import type { Case02SequenceKind } from './contract';
import type { Case02CueId } from './ports';

export type Case02StepCue = {
  readonly cue: Case02CueId;
  readonly loop?: boolean;
  readonly stopAt?: 'sequenceEnd' | 'never';
};

export type Case02StepDef = {
  readonly id: string;
  readonly atMs: number;
  readonly cues?: readonly Case02StepCue[];
};

export type Case02SequenceDef = {
  readonly kind: Case02SequenceKind;
  readonly steps: readonly Case02StepDef[];
};

/** Total duration of `C2_SCARE_06` (`20:45 -> 19:12`) blackout tape-seek rewind. */
export const CASE02_REWIND_MS = 4200;

/** Input-readiness guard delay before `19:14` `DECISION` choice buttons unlock (R9.2). */
export const CASE02_CHOICES_READY_MS = 450;

function freezeSequence(def: Case02SequenceDef): Case02SequenceDef {
  return Object.freeze({
    kind: def.kind,
    steps: Object.freeze(
      def.steps.map((step) =>
        Object.freeze({
          ...step,
          ...(step.cues
            ? { cues: Object.freeze(step.cues.map((c) => Object.freeze({ ...c }))) }
            : {}),
        }),
      ),
    ),
  });
}

export const CASE02_REWIND_SEQUENCE: Case02SequenceDef = freezeSequence({
  kind: 'rewind',
  steps: [
    { id: 'cut', atMs: 0 },
    { id: 'power_hum', atMs: 350, cues: [{ cue: 'tapeSeekSweep' }] },
    { id: 'dial_rewind', atMs: 1050, cues: [{ cue: 'dialToneRewind' }] },
    { id: 'receipt_vanish', atMs: 1800 },
    { id: 'flashback_seat', atMs: 2900 },
    { id: 'done', atMs: CASE02_REWIND_MS },
  ],
});

export const CASE02_BEAT1_SEQUENCE: Case02SequenceDef = freezeSequence({
  kind: 'beat1',
  steps: [
    { id: 'article', atMs: 0 },
    { id: 'hijack_lockup', atMs: 550, cues: [{ cue: 'popupSiren' }] },
    { id: 'ready', atMs: 1200 },
  ],
});

export const CASE02_BEAT2_SEQUENCE: Case02SequenceDef = freezeSequence({
  kind: 'beat2',
  steps: [
    { id: 'anchor_bookmark', atMs: 0 },
    { id: 'anchor_emily', atMs: 650 },
    { id: 'ready', atMs: 1250 },
  ],
});

export const CASE02_DECISION_SEQUENCE: Case02SequenceDef = freezeSequence({
  kind: 'decision',
  steps: [
    { id: 'prompt', atMs: 0 },
    { id: 'choices_ready', atMs: CASE02_CHOICES_READY_MS },
  ],
});

export const CASE02_OUTCOME_SEQUENCE: Case02SequenceDef = freezeSequence({
  kind: 'outcome',
  steps: [
    { id: 'enactment', atMs: 0 },
    { id: 'summary', atMs: 900 },
    { id: 'ready', atMs: 1500 },
  ],
});

export const CASE02_NOTEBOOK_ENTRY_SEQUENCE: Case02SequenceDef = freezeSequence({
  kind: 'notebookEntry',
  steps: [
    { id: 'ink_stroke', atMs: 0, cues: [{ cue: 'fountainPenScratch' }] },
    { id: 'settled', atMs: 1100 },
  ],
});

export const CASE02_SEQUENCE_ORDER: readonly Case02SequenceKind[] = Object.freeze([
  'rewind',
  'beat1',
  'beat2',
  'decision',
  'outcome',
  'notebookEntry',
]);

export const CASE02_SEQUENCES: Readonly<Record<Case02SequenceKind, Case02SequenceDef>> =
  Object.freeze({
    rewind: CASE02_REWIND_SEQUENCE,
    beat1: CASE02_BEAT1_SEQUENCE,
    beat2: CASE02_BEAT2_SEQUENCE,
    decision: CASE02_DECISION_SEQUENCE,
    outcome: CASE02_OUTCOME_SEQUENCE,
    notebookEntry: CASE02_NOTEBOOK_ENTRY_SEQUENCE,
  });
