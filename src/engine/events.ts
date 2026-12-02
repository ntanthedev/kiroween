// Engine_Events (design "Engine_Events", R13.5, R15.10).
import type { ClueId, ScareId } from './ids';

/**
 * Identity of one Engine_Event: the Run_Identity of the Run that emitted it and
 * a `seq` that increases per event within that Run. World and UI play each
 * event once by this identity (R13.5, R15.10).
 */
export type EventId = { runId: number; seq: number };

export type EngineEvent =
  | { kind: 'SCARE'; scare: ScareId; id: EventId }
  | { kind: 'CLUE_COLLECTED'; clueId: ClueId; id: EventId };
