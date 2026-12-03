import { describe, expect, it } from 'vitest';
import { shouldReport, type ReportContext, type ReportTrigger } from './beat4Reporter';

const TRIGGERS: readonly ReportTrigger[] = ['settled', 'adopted', 'pauseClosed', 'confirmationCancelled'];

/** The one context that must report: every condition met. */
const READY: ReportContext = {
  sequenceRunId: 3,
  currentRunId: 3,
  beat: 4,
  presented: false,
  sequenceComplete: true,
  restartConfirmationVisible: false,
};

describe('shouldReport', () => {
  describe.each(TRIGGERS)('trigger %s', (trigger) => {
    it('is true when every condition holds', () => {
      expect(shouldReport(trigger, READY)).toBe(true);
    });

    it('is false when the sequence ran in another Run', () => {
      expect(shouldReport(trigger, { ...READY, sequenceRunId: 2 })).toBe(false);
      expect(shouldReport(trigger, { ...READY, currentRunId: 4 })).toBe(false);
    });

    it.each([1, 2, 3, null] as const)('is false when the Beat is %s', (beat) => {
      expect(shouldReport(trigger, { ...READY, beat })).toBe(false);
    });

    it('is false before the sequence is complete', () => {
      expect(shouldReport(trigger, { ...READY, sequenceComplete: false })).toBe(false);
    });

    it('is false once the Engine recorded the report (presented)', () => {
      expect(shouldReport(trigger, { ...READY, presented: true })).toBe(false);
    });

    it('is false while the restart confirmation is visible', () => {
      expect(shouldReport(trigger, { ...READY, restartConfirmationVisible: true })).toBe(false);
    });
  });

  it('gives false whenever presented is true, whatever else holds', () => {
    for (const trigger of TRIGGERS) {
      for (const sequenceComplete of [true, false]) {
        for (const restartConfirmationVisible of [true, false]) {
          for (const beat of [1, 2, 3, 4, null] as const) {
            for (const currentRunId of [3, 4]) {
              const ctx: ReportContext = {
                ...READY,
                presented: true,
                sequenceComplete,
                restartConfirmationVisible,
                beat,
                currentRunId,
              };
              expect(shouldReport(trigger, ctx)).toBe(false);
            }
          }
        }
      }
    }
  });

  it('reports again for a retry trigger when the first report was not recorded', () => {
    expect(shouldReport('settled', READY)).toBe(true);
    // The Engine dropped it: presented is still false, so a retry fires.
    expect(shouldReport('pauseClosed', READY)).toBe(true);
    expect(shouldReport('confirmationCancelled', READY)).toBe(true);
    // After the Engine accepted it, no retry fires.
    expect(shouldReport('pauseClosed', { ...READY, presented: true })).toBe(false);
    expect(shouldReport('confirmationCancelled', { ...READY, presented: true })).toBe(false);
  });

  it('reports at adoption of a Beat 4 shown at once', () => {
    expect(shouldReport('adopted', { ...READY, sequenceRunId: 1, currentRunId: 1 })).toBe(true);
  });
});
