// Case #02: The Other End ("Hồ sơ #02 — Đầu dây bên kia") structural data.
// Player-facing wording lives in src/locales/case02.{vi,en}.ts.
import { CASE02_ID, type Case02Data } from '../engine/case02';
import { CASE02_FTC_URL } from './case02Schema';

export const case02: Case02Data = {
  caseId: CASE02_ID,
  devTitle: 'Case #02: The Other End',
  lossAmountUsd: 48500,
  outgoingCallTime: '19:14',
  remoteSessionTime: '19:22',
  evidences: [
    { id: 'E1', sourceObjects: ['OBJ_04'] },
    { id: 'E2', sourceObjects: ['OBJ_04'] },
    { id: 'E3', sourceObjects: ['OBJ_01', 'OBJ_05'] },
    { id: 'E4', sourceObjects: ['OBJ_04'] },
    { id: 'E5', sourceObjects: ['OBJ_02'] },
    { id: 'E6', sourceObjects: ['OBJ_04'] },
  ],
  hypotheses: [
    {
      id: 'H1',
      expectedVerdict: 'REFUTED',
      requiredEvidence: ['E1', 'E2'],
      requiresChronology: false,
    },
    {
      id: 'H2',
      expectedVerdict: 'SUPPORTED',
      requiredEvidence: ['E3', 'E4'],
      requiresChronology: true,
      expectedChronology: ['E3', 'E4'],
    },
    {
      id: 'H3',
      expectedVerdict: 'INSUFFICIENT',
      requiredEvidence: ['E5', 'E6'],
      requiresChronology: false,
    },
  ],
  povChoices: [
    { id: 'CALL_POPUP', easesAttention: false },
    { id: 'BOOKMARKED_SUPPORT', easesAttention: true },
    { id: 'CALL_EMILY', easesAttention: true },
  ],
  ftcResourceUrl: CASE02_FTC_URL,
};
