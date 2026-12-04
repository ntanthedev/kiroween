// Shared fast-check arbitraries for Case #02 property tests (P1-P22).
import { fc } from '@fast-check/vitest';
import {
  CASE02_E1_DOM_ANOMALIES,
  CASE02_EVIDENCE_IDS,
  CASE02_HINT_OBJ_IDS,
  CASE02_HYPOTHESIS_IDS,
  CASE02_LANGUAGES,
  CASE02_POV_CHOICES,
  CASE02_VERDICTS,
  acceptCase02,
  advanceCase02Act3,
  cancelCase02Restart,
  checkNotebookEntry,
  checkOfficialSupportGuide,
  checkOsSecurityLog,
  checkOutgoingCall,
  checkSameNameBusiness,
  chooseCase02Pov,
  closeCase02Board,
  compareSecurityAndGuide,
  confirmCase02Restart,
  dismissH3Callout,
  exitCase02ToBoard,
  flagE1DomAnomaly,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  openCase02Board,
  pressCase02Reconstruct,
  previewCase02DebriefChoice,
  proceedToCase02Debrief,
  reportCase02DecisionPresented,
  requestCase02Hint,
  requestCase02Restart,
  restartCase02PlayAgain,
  selectCase02,
  setCase02Language,
  setCase02ReduceEffects,
  submitHypothesis,
  tracePublicArticles,
  type Case02Action,
  type Case02E1DomAnomaly,
  type Case02EvidenceId,
  type Case02HintObjId,
  type Case02HypothesisId,
  type Case02Language,
  type Case02PovChoice,
  type Case02Verdict,
} from '../index';

export const case02LanguageArb: fc.Arbitrary<Case02Language> = fc.constantFrom(
  ...CASE02_LANGUAGES,
);
export const case02EvidenceIdArb: fc.Arbitrary<Case02EvidenceId> = fc.constantFrom(
  ...CASE02_EVIDENCE_IDS,
);
export const case02DomAnomalyArb: fc.Arbitrary<Case02E1DomAnomaly> = fc.constantFrom(
  ...CASE02_E1_DOM_ANOMALIES,
);
export const case02HypothesisIdArb: fc.Arbitrary<Case02HypothesisId> = fc.constantFrom(
  ...CASE02_HYPOTHESIS_IDS,
);
export const case02VerdictArb: fc.Arbitrary<Case02Verdict> = fc.constantFrom(
  ...CASE02_VERDICTS,
);
export const case02PovChoiceArb: fc.Arbitrary<Case02PovChoice> = fc.constantFrom(
  ...CASE02_POV_CHOICES,
);
export const case02HintObjIdArb: fc.Arbitrary<Case02HintObjId> = fc.constantFrom(
  ...CASE02_HINT_OBJ_IDS,
);

export const unknownIdArb: fc.Arbitrary<string> = fc.constantFrom(
  'UNKNOWN',
  '',
  'E0',
  'E7',
  'H0',
  'H4',
  'OBJ_03',
  'OBJ_06',
  'PROVEN',
  'CALL_OTHER',
  'DOM_FAKE',
);

export const case02HypothesisPermutationArb: fc.Arbitrary<
  readonly [Case02HypothesisId, Case02HypothesisId, Case02HypothesisId]
> = fc.constantFrom(
  ['H1', 'H2', 'H3'] as const,
  ['H1', 'H3', 'H2'] as const,
  ['H2', 'H1', 'H3'] as const,
  ['H2', 'H3', 'H1'] as const,
  ['H3', 'H1', 'H2'] as const,
  ['H3', 'H2', 'H1'] as const,
);

const chronologySlotArb: fc.Arbitrary<Case02EvidenceId | null> = fc.oneof(
  case02EvidenceIdArb,
  fc.constant(null),
);

export const submitHypothesisValidIdsArb: fc.Arbitrary<Case02Action> = fc
  .record({
    hypothesisId: case02HypothesisIdArb,
    verdict: case02VerdictArb,
    evidenceIds: fc.array(case02EvidenceIdArb, { minLength: 0, maxLength: 4 }),
    chronology: fc.option(fc.tuple(chronologySlotArb, chronologySlotArb), { nil: undefined }),
  })
  .map((p) =>
    p.chronology === undefined
      ? submitHypothesis({
          hypothesisId: p.hypothesisId,
          verdict: p.verdict,
          evidenceIds: p.evidenceIds,
        })
      : submitHypothesis({
          hypothesisId: p.hypothesisId,
          verdict: p.verdict,
          evidenceIds: p.evidenceIds,
          chronology: p.chronology,
        }),
  );

export const submitHypothesisInvalidIdsArb: fc.Arbitrary<Case02Action> = fc.oneof(
  fc
    .tuple(unknownIdArb, case02VerdictArb, fc.array(case02EvidenceIdArb, { maxLength: 3 }))
    .map(([hypothesisId, verdict, evidenceIds]) =>
      submitHypothesis({ hypothesisId, verdict, evidenceIds }),
    ),
  fc
    .tuple(case02HypothesisIdArb, unknownIdArb, fc.array(case02EvidenceIdArb, { maxLength: 3 }))
    .map(([hypothesisId, verdict, evidenceIds]) =>
      submitHypothesis({ hypothesisId, verdict, evidenceIds }),
    ),
  fc
    .tuple(
      case02HypothesisIdArb,
      case02VerdictArb,
      fc.array(case02EvidenceIdArb, { maxLength: 2 }),
      unknownIdArb,
    )
    .map(([hypothesisId, verdict, prefix, badId]) =>
      submitHypothesis({ hypothesisId, verdict, evidenceIds: [...prefix, badId] }),
    ),
  fc
    .tuple(case02HypothesisIdArb, case02VerdictArb, unknownIdArb)
    .map(([hypothesisId, verdict, badChrono]) =>
      submitHypothesis({
        hypothesisId,
        verdict,
        evidenceIds: ['E3', 'E4'],
        chronology: [badChrono, 'E4'],
      }),
    ),
);

export const case02PreferenceActionArb: fc.Arbitrary<Case02Action> = fc.oneof(
  case02LanguageArb.map(setCase02Language),
  fc.boolean().map(setCase02ReduceEffects),
);

export const case02InvestigationActionArb: fc.Arbitrary<Case02Action> = fc.oneof(
  fc.constant(inspectSavedAlertTab()),
  case02DomAnomalyArb.map(flagE1DomAnomaly),
  unknownIdArb.map(flagE1DomAnomaly),
  fc.constant(checkOsSecurityLog()),
  fc.constant(checkOfficialSupportGuide()),
  fc.constant(compareSecurityAndGuide()),
  fc.constant(checkNotebookEntry()),
  fc.constant(checkOutgoingCall()),
  fc.constant(inspectSessionLog()),
  fc.constant(inspectInvoices()),
  fc.constant(tracePublicArticles()),
  fc.constant(checkSameNameBusiness()),
);

export const case02GameplayActionArb: fc.Arbitrary<Case02Action> = fc.oneof(
  fc.constant(selectCase02()),
  fc.constant(acceptCase02()),
  fc.constant(openCase02Board()),
  fc.constant(closeCase02Board()),
  case02InvestigationActionArb,
  submitHypothesisValidIdsArb,
  submitHypothesisInvalidIdsArb,
  fc.constant(dismissH3Callout()),
  fc.constant(pressCase02Reconstruct()),
  fc.constant(advanceCase02Act3()),
  fc.constant(reportCase02DecisionPresented()),
  case02PovChoiceArb.map(chooseCase02Pov),
  unknownIdArb.map(chooseCase02Pov),
  fc.constant(proceedToCase02Debrief()),
  fc.option(case02PovChoiceArb, { nil: null }).map(previewCase02DebriefChoice),
  unknownIdArb.map(previewCase02DebriefChoice),
  fc.constant(requestCase02Hint()),
);

export const case02ActionArb: fc.Arbitrary<Case02Action> = fc.oneof(
  { weight: 8, arbitrary: case02GameplayActionArb },
  { weight: 2, arbitrary: case02PreferenceActionArb },
  {
    weight: 2,
    arbitrary: fc.constantFrom(
      exitCase02ToBoard(),
      restartCase02PlayAgain(),
      requestCase02Restart(),
      confirmCase02Restart(),
      cancelCase02Restart(),
    ),
  },
);

export function case02SequenceArb(maxLength = 40): fc.Arbitrary<Case02Action[]> {
  return fc.array(case02ActionArb, { minLength: 1, maxLength });
}

export type Case02StoreCommand =
  | { readonly kind: 'dispatch'; readonly action: Case02Action }
  | { readonly kind: 'subscribeState'; readonly reentrantAction: Case02Action | null }
  | { readonly kind: 'subscribeEvents' }
  | { readonly kind: 'unsubscribeState'; readonly index: number }
  | { readonly kind: 'unsubscribeEvents'; readonly index: number };

export const case02StoreCommandArb: fc.Arbitrary<Case02StoreCommand> = fc.oneof(
  {
    weight: 6,
    arbitrary: case02ActionArb.map(
      (action): Case02StoreCommand => ({ kind: 'dispatch', action }),
    ),
  },
  {
    weight: 2,
    arbitrary: fc
      .option(case02GameplayActionArb, { nil: null })
      .map(
        (reentrantAction): Case02StoreCommand => ({ kind: 'subscribeState', reentrantAction }),
      ),
  },
  {
    weight: 2,
    arbitrary: fc.constant<Case02StoreCommand>({ kind: 'subscribeEvents' }),
  },
  {
    weight: 1,
    arbitrary: fc
      .nat({ max: 5 })
      .map((index): Case02StoreCommand => ({ kind: 'unsubscribeState', index })),
  },
  {
    weight: 1,
    arbitrary: fc
      .nat({ max: 5 })
      .map((index): Case02StoreCommand => ({ kind: 'unsubscribeEvents', index })),
  },
);

export const case02StoreScenarioArb: fc.Arbitrary<Case02StoreCommand[]> = fc.array(
  case02StoreCommandArb,
  { minLength: 1, maxLength: 35 },
);
