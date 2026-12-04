// Schema, cross-reference, and locale mutation generators for Case #02 (Property 22).
import { fc } from '@fast-check/vitest';
import { case02, case02Locales } from '../index';
import type { Locales } from '../../locales';

export type Case02MutationCase = {
  readonly kind: string;
  readonly data: unknown;
  readonly locales: Locales;
  readonly expectedPathSegment: string;
};

function cloneLocales(base: Locales = case02Locales): {
  vi: Record<string, string>;
  en: Record<string, string>;
} {
  return {
    vi: { ...base.vi },
    en: { ...base.en },
  };
}

export const CASE02_MUTATION_CASES: readonly Case02MutationCase[] = [
  {
    kind: 'badCaseId',
    data: { ...case02, caseId: 'case_01_dem_xe_so' },
    locales: case02Locales,
    expectedPathSegment: 'caseId',
  },
  {
    kind: 'badLossAmount',
    data: { ...case02, lossAmountUsd: 20000 },
    locales: case02Locales,
    expectedPathSegment: 'lossAmountUsd',
  },
  {
    kind: 'wireSumMismatch',
    data: {
      ...case02,
      wireTransfers: [
        { id: 'WIRE_01', time: '19:31', amountUsd: 24000 },
        { id: 'WIRE_02', time: '19:39', amountUsd: 24000 },
      ],
    },
    locales: case02Locales,
    expectedPathSegment: 'wireTransfers',
  },
  {
    kind: 'misorderedPreCall',
    data: { ...case02, preCallStartTime: '19:15' },
    locales: case02Locales,
    expectedPathSegment: 'outgoingCallTime',
  },
  {
    kind: 'misorderedWireTimes',
    data: {
      ...case02,
      wireTransfers: [
        { id: 'WIRE_01', time: '19:40', amountUsd: 24000 },
        { id: 'WIRE_02', time: '19:39', amountUsd: 24500 },
      ],
    },
    locales: case02Locales,
    expectedPathSegment: 'wireTransfers',
  },
  {
    kind: 'misorderedPresentTime',
    data: { ...case02, presentTime: '19:50' },
    locales: case02Locales,
    expectedPathSegment: 'presentTime',
  },
  {
    kind: 'badCallDuration',
    data: { ...case02, outgoingCallDuration: '05m 00s' },
    locales: case02Locales,
    expectedPathSegment: 'outgoingCallDuration',
  },
  {
    kind: 'duplicateEvidenceId',
    data: {
      ...case02,
      evidences: case02.evidences.map((e, idx) => (idx === 5 ? { ...e, id: 'E1' } : e)),
    },
    locales: case02Locales,
    expectedPathSegment: 'evidences',
  },
  {
    kind: 'forbiddenObj03Source',
    data: {
      ...case02,
      evidences: case02.evidences.map((e) =>
        e.id === 'E1' ? { ...e, sourceObjects: ['OBJ_03'] } : e,
      ),
    },
    locales: case02Locales,
    expectedPathSegment: 'evidences',
  },
  {
    kind: 'sharedHypothesisEvidenceSet',
    data: {
      ...case02,
      hypotheses: case02.hypotheses.map((h) =>
        h.id === 'H3' ? { ...h, requiredEvidence: ['E1', 'E2'] as const } : h,
      ),
    },
    locales: case02Locales,
    expectedPathSegment: 'hypotheses',
  },
  {
    kind: 'reversedH2Chronology',
    data: {
      ...case02,
      hypotheses: case02.hypotheses.map((h) =>
        h.id === 'H2' ? { ...h, expectedChronology: ['E4', 'E3'] as const } : h,
      ),
    },
    locales: case02Locales,
    expectedPathSegment: 'expectedChronology',
  },
  {
    kind: 'badFtcProtocol',
    data: {
      ...case02,
      ftcResourceUrl:
        'http://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams',
    },
    locales: case02Locales,
    expectedPathSegment: 'ftcResourceUrl',
  },
  {
    kind: 'badFtcUrl',
    data: {
      ...case02,
      ftcResourceUrl: 'https://example.com/tech-support',
    },
    locales: case02Locales,
    expectedPathSegment: 'ftcResourceUrl',
  },
  {
    kind: 'missingLocaleKey',
    data: case02,
    locales: (() => {
      const copy = cloneLocales();
      delete copy.en['case02.case.title'];
      return copy;
    })(),
    expectedPathSegment: 'en:case02.case.title',
  },
  {
    kind: 'emptyLocaleKey',
    data: case02,
    locales: (() => {
      const copy = cloneLocales();
      copy.vi['case02.simulatedBadge'] = '   ';
      return copy;
    })(),
    expectedPathSegment: 'vi:case02.simulatedBadge',
  },
  {
    kind: 'nonNfcLocaleKey',
    data: case02,
    locales: (() => {
      const copy = cloneLocales();
      copy.vi['case02.case.title'] = 'Ho\u0302\u0300 so\u01A1 #02'.normalize('NFD');
      return copy;
    })(),
    expectedPathSegment: 'vi:case02.case.title',
  },
  {
    kind: 'placeholderLocaleKey',
    data: case02,
    locales: (() => {
      const copy = cloneLocales();
      copy.en['case02.debrief.notebookNote'] = 'TODO: write final note';
      return copy;
    })(),
    expectedPathSegment: 'en:case02.debrief.notebookNote',
  },
  {
    kind: 'tokenMismatchLocaleKey',
    data: case02,
    locales: (() => {
      const copy = cloneLocales();
      copy.vi['case02.hud.evidenceCounter'] = 'Đã thu thập {found}';
      return copy;
    })(),
    expectedPathSegment: 'vi:case02.hud.evidenceCounter',
  },
];

export const case02MutationArb: fc.Arbitrary<Case02MutationCase> = fc.constantFrom(
  ...CASE02_MUTATION_CASES,
);
