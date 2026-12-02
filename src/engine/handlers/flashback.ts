// ACT3: the flashback beats and the final choice (design "Flashback beats and the
// final choice"; R3.9, R10.1-R10.9, R11.1-R11.8, R11.11, R11.13, R16.4).
//
// `run.beat` is 1..4 while a Beat is exposed and `null` while the Consequence is
// exposed, which is exactly `finalChoice !== null` in ACT3. The Engine never
// moves a Beat or ends Beat 4 on its own: every step is an Action (R10.6, R10.8),
// and none of the Beat 1-3 Actions touches a Scored_Fact (R10.7).
import type { ChoiceId } from '../ids';
import type { PhaseHandler } from '../reducer';
import type { CaseData, RunState } from '../state';

/** The Final_Choice a Phone_Action maps to (R11.6); `undefined` for any other value. */
function choiceOfPhoneAction(phoneAction: unknown): ChoiceId | undefined {
  switch (phoneAction) {
    case 'TRANSFER':
      return 'CHOICE_A';
    case 'DECLINE':
      return 'CHOICE_B';
    case 'ANSWER':
      return 'CHOICE_C';
    default:
      return undefined;
  }
}

/**
 * Confirm on the 2,000,000 VND test deposit: only in Beat 1 and only once
 * (R10.2, R10.9). It exposes the deposit result and the Beat 1 explanation.
 */
function confirmTestDeposit(run: RunState): RunState {
  if (run.beat !== 1 || run.beat1Confirmed) return run;
  return { ...run, beat1Confirmed: true };
}

/**
 * The next Beat: 2 to 3, 3 to 4, and 1 to 2 only after Confirm (R10.3). Beat 1
 * before Confirm, Beat 4 and the Consequence (`beat === null`) change nothing
 * (R10.4).
 */
function advanceBeat(run: RunState): RunState {
  switch (run.beat) {
    case 1:
      return run.beat1Confirmed ? { ...run, beat: 2 } : run;
    case 2:
      return { ...run, beat: 3 };
    case 3:
      return { ...run, beat: 4 };
    default:
      return run;
  }
}

/**
 * The UI reports that the officer's messages and Minh's call are fully shown.
 * It is recorded only while Beat 4 is the exposed Beat and no Final_Choice is
 * recorded (R11.7); anywhere else, and a second time, it changes nothing (R11.11).
 */
function reportBeat4Presented(run: RunState): RunState {
  if (run.beat !== 4 || run.finalChoice !== null || run.beat4Presented) return run;
  return { ...run, beat4Presented: true };
}

/**
 * A choice Action records its Final_Choice, ends Beat 4 and exposes the
 * Consequence, with the Phase kept at ACT3 (R11.1). It needs Beat 4 with
 * Beat4_Presented recorded and no Final_Choice yet (R11.2-R11.4, R11.8), and a
 * Phone_Action the Engine knows (R2.6).
 */
function choose(run: RunState, phoneAction: unknown, caseData: CaseData): RunState {
  if (run.beat !== 4 || !run.beat4Presented || run.finalChoice !== null) return run;
  const choice = choiceOfPhoneAction(phoneAction);
  if (choice === undefined || !caseData.flashbackChoices.some((entry) => entry.id === choice)) return run;
  return { ...run, finalChoice: choice, beat: null };
}

/**
 * Leaving the Consequence moves to ACT4 (R11.5). While no Consequence is
 * exposed it changes nothing (R11.13). The reducer sets Case_01_Finished when
 * the Phase becomes ACT4 (R16.4).
 */
function proceedFromConsequence(run: RunState): RunState {
  if (run.finalChoice === null) return run;
  return { ...run, phase: 'ACT4' };
}

/** The handler for ACT3. */
export const handleFlashback: PhaseHandler = (run, action, context) => {
  switch (action.type) {
    case 'CONFIRM_TEST_DEPOSIT':
      return confirmTestDeposit(run);
    case 'ADVANCE_BEAT':
      return advanceBeat(run);
    case 'REPORT_BEAT4_PRESENTED':
      return reportBeat4Presented(run);
    case 'CHOOSE':
      return choose(run, action.phoneAction, context.caseData);
    case 'PROCEED_FROM_CONSEQUENCE':
      return proceedFromConsequence(run);
    default:
      return run;
  }
};
