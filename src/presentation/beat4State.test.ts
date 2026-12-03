import { describe, expect, it } from 'vitest';
import { requestRestart } from '../engine';
import {
  RESTART_PREFIX,
  applyAll,
  freshEngineForTest,
  reachAct1,
  reachAct3,
  reachAct4,
  reachBeat4,
  reachConsequence,
} from '../engine/__fixtures__/reach';
import type { SequenceKind, StepRef } from '../interaction/presentationContract';
import { beat4StateOf } from './beat4State';

function ref(kind: SequenceKind, status: StepRef['status'], index = 0): StepRef {
  return { kind, index, status };
}

describe('beat4StateOf', () => {
  describe('Beat 4 with no Final_Choice', () => {
    it.each([false, true])('is running for a running beat4 ref (presented %s)', (presented) => {
      expect(beat4StateOf(reachBeat4(presented), ref('beat4', 'running'))).toBe('running');
    });

    it.each([false, true])('is running for a held beat4 ref (presented %s)', (presented) => {
      expect(beat4StateOf(reachBeat4(presented), ref('beat4', 'held', 2))).toBe('running');
    });

    it.each([false, true])('is done for a done beat4 ref (presented %s)', (presented) => {
      expect(beat4StateOf(reachBeat4(presented), ref('beat4', 'done', 5))).toBe('done');
    });

    it.each([false, true])('is done when there is no ref (presented %s)', (presented) => {
      expect(beat4StateOf(reachBeat4(presented), null)).toBe('done');
    });

    it('is null for a ref of another sequence', () => {
      expect(beat4StateOf(reachBeat4(false), ref('beat3', 'done'))).toBeNull();
      expect(beat4StateOf(reachBeat4(false), ref('rewind', 'running'))).toBeNull();
    });
  });

  describe('ACT3 with a Final_Choice', () => {
    it.each(['CHOICE_A', 'CHOICE_B', 'CHOICE_C'] as const)('is chosen for %s, whatever the ref', (choice) => {
      const state = reachConsequence(choice);
      expect(beat4StateOf(state, null)).toBe('chosen');
      expect(beat4StateOf(state, ref('beat4', 'running'))).toBe('chosen');
      expect(beat4StateOf(state, ref('beat4', 'held'))).toBe('chosen');
      expect(beat4StateOf(state, ref('beat4', 'done'))).toBe('chosen');
      expect(beat4StateOf(state, ref('consequence', 'running'))).toBe('chosen');
    });
  });

  describe('outside Beat 4 and its Final_Choice', () => {
    it('is null in ACT3 before Beat 4, with any ref', () => {
      const state = reachAct3();
      expect(beat4StateOf(state, null)).toBeNull();
      expect(beat4StateOf(state, ref('beat1Result', 'done'))).toBeNull();
      expect(beat4StateOf(state, ref('beat4', 'running'))).toBeNull();
    });

    it('is null in ACT1', () => {
      expect(beat4StateOf(reachAct1(), null)).toBeNull();
      expect(beat4StateOf(reachAct1(), ref('beat4', 'done'))).toBeNull();
    });

    it('is null on a fresh engine', () => {
      expect(beat4StateOf(freshEngineForTest(), null)).toBeNull();
    });

    it('is null in ACT4 after the Consequence', () => {
      const state = reachAct4();
      expect(beat4StateOf(state, null)).toBeNull();
      expect(beat4StateOf(state, ref('beat4', 'done'))).toBeNull();
    });

    it('stays done while the restart confirmation is visible', () => {
      const { state } = applyAll(reachBeat4(true), [requestRestart()]);
      expect(beat4StateOf(state, null)).toBe('done');
    });

    it('is null after a confirmed Restart from Beat 4', () => {
      const { state } = applyAll(reachBeat4(true), RESTART_PREFIX);
      expect(beat4StateOf(state, null)).toBeNull();
      expect(beat4StateOf(state, ref('beat4', 'done'))).toBeNull();
    });
  });
});
