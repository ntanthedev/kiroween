// Structural presentation contract types for Case #02 ACT3/ACT4
// (case-02-rewind-and-notebook/1.1; design §2.2, R2.1, R2.3).
//
// Imports ONLY type primitives from `../../interaction/presentationContract` so
// `src/presentation/boundary.test.ts` and `eslint.config.js` pass cleanly.
import type {
  PauseHandle,
  PressureState,
  PressureWriter,
  Tagged,
} from '../../interaction/presentationContract';

export type Case02SequenceKind =
  | 'rewind'
  | 'beat1'
  | 'beat2'
  | 'decision'
  | 'outcome'
  | 'notebookEntry';

export type Case02StepRef = {
  readonly kind: Case02SequenceKind;
  readonly index: number;
  readonly status: 'running' | 'held' | 'done';
};

export type Case02ContractSnapshot = {
  readonly pauseOpen: boolean;
  readonly pressure: Tagged<PressureState>;
  readonly presentationStep: Tagged<Case02StepRef | null>;
};

export interface Case02PresentationContract {
  subscribe(listener: () => void): () => void;
  getSnapshot(): Case02ContractSnapshot;
  getPauseOpen(): boolean;
  getPressure(currentRunId: number): PressureState;
  getStep(currentRunId: number): Case02StepRef | null;
}

export interface Case02StepWriter {
  set(runId: number, value: Case02StepRef | null): void;
}

export type { PauseHandle, PressureState, PressureWriter, Tagged };
