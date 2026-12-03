// The decision of when the controller sends the Beat 4 report (design "Beat 4
// reporter", DD-4). The function is pure: the controller builds the context from
// the store and the contract, and does the bookkeeping around it. R9.5, R9.6.
import type { Beat } from '../engine';

export type ReportContext = {
  /** Run recorded when the beat4 sequence started. */
  sequenceRunId: number;
  /** `getRunIdentity` now. */
  currentRunId: number;
  /** `getBeat`. */
  beat: Beat | null;
  /** `getPhoneActions()?.enabled === true`: the Engine already recorded the report. */
  presented: boolean;
  /** Step `settled` reached, or Beat 4 adopted as done. */
  sequenceComplete: boolean;
  /** `getRestartConfirmation`: the Engine ignores everything but Confirm and Cancel then. */
  restartConfirmationVisible: boolean;
};

/**
 * What asks for a report. `settled` and `adopted` send the first report;
 * `pauseClosed` and `confirmationCancelled` retry one the Engine did not record.
 * The decision is the same for all four: the trigger names the event, not a rule.
 */
export type ReportTrigger = 'settled' | 'adopted' | 'pauseClosed' | 'confirmationCancelled';

export function shouldReport(_trigger: ReportTrigger, ctx: ReportContext): boolean {
  return (
    ctx.sequenceRunId === ctx.currentRunId &&
    ctx.beat === 4 &&
    ctx.sequenceComplete &&
    !ctx.presented &&
    !ctx.restartConfirmationVisible
  );
}
