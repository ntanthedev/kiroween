// Verifies R18.5: every key in requiredCase02TextKeys(case02) (202 keys) is exposed by
// at least one reachable Case #02 Selector output or exported CASE02_*_KEYS prop map.
import { describe, expect, it } from 'vitest';
import { case02 } from '../../cases';
import {
  bootCase02Engine,
  reachCase02Act1,
  reachCase02Act2AllEvidence,
  reachCase02Act2Solved,
  reachCase02Act3Beat1,
  reachCase02Act3Decision,
  reachCase02Act3Outcome,
  reachCase02Act4,
  runCase02Actions,
} from './__fixtures__/reach';
import {
  CASE02_ACT3_KEYS,
  CASE02_BOARD_KEYS,
  CASE02_BOARD_LABEL_ACTION_KEY,
  CASE02_BOARD_LABEL_NAME_KEY,
  CASE02_BRIEFING_KEYS,
  CASE02_DEBRIEF_KEYS,
  CASE02_H2_CHRONOLOGY_LABEL_KEY,
  CASE02_HUD_KEYS,
  CASE02_OBJ01_KEYS,
  CASE02_OBJ02_KEYS,
  CASE02_OBJ03_KEYS,
  CASE02_OBJ04_KEYS,
  CASE02_OBJ05_KEYS,
  CASE02_OBJ_IDS,
  CASE02_POV_CHOICES,
  CASE02_SIMULATED_BADGE_KEY,
  CASE03_COMING_SOON_NOTICE_KEY,
  advanceCase02Act3,
  case02ObjActionKey,
  case02ObjNameKey,
  checkNotebookEntry,
  dispatchCase02,
  getCase02Act3View,
  getCase02BoardView,
  getCase02ClockKey,
  getCase02CurrentHint,
  getCase02DebriefView,
  getCase02HudHeader,
  getCase02Journal,
  getCase02PillarReview,
  getCase02Stage,
  inspectInvoices,
  openCase02Board,
  previewCase02DebriefChoice,
  requestCase02Hint,
  requiredCase02TextKeys,
  submitHypothesis,
  type Case02State,
} from './index';

function collectKeysFromValue(value: unknown, bucket: Set<string>): void {
  if (typeof value === 'string') {
    if (value.startsWith('case02.') || value === 'caseSelect.case03ComingSoonNotice') {
      bucket.add(value);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectKeysFromValue(item, bucket);
    return;
  }
  if (typeof value === 'object' && value !== null) {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectKeysFromValue(v, bucket);
    }
  }
}

function collectSelectorKeys(state: Case02State, bucket: Set<string>): void {
  collectKeysFromValue(getCase02HudHeader(state), bucket);
  collectKeysFromValue(getCase02Stage(state), bucket);
  collectKeysFromValue(getCase02ClockKey(state), bucket);
  collectKeysFromValue(getCase02Journal(state), bucket);
  collectKeysFromValue(getCase02CurrentHint(state), bucket);
  collectKeysFromValue(getCase02BoardView(state), bucket);
  collectKeysFromValue(getCase02Act3View(state), bucket);
  collectKeysFromValue(getCase02PillarReview(state), bucket);
  collectKeysFromValue(getCase02DebriefView(state), bucket);
}

describe('Case #02 202-key reachable exposure walk (R18.5)', () => {
  it('exposes every requiredCase02TextKeys entry via reachable Selectors or exported prop key maps', () => {
    const exposed = new Set<string>();

    // 1. Exported static UI / prop / badge key maps
    exposed.add(CASE03_COMING_SOON_NOTICE_KEY);
    exposed.add(CASE02_SIMULATED_BADGE_KEY);
    exposed.add(CASE02_BOARD_LABEL_NAME_KEY);
    exposed.add(CASE02_BOARD_LABEL_ACTION_KEY);
    exposed.add(CASE02_H2_CHRONOLOGY_LABEL_KEY);
    for (const obj of CASE02_OBJ_IDS) {
      exposed.add(case02ObjNameKey(obj));
      exposed.add(case02ObjActionKey(obj));
    }
    for (const map of [
      CASE02_BRIEFING_KEYS,
      CASE02_HUD_KEYS,
      CASE02_OBJ01_KEYS,
      CASE02_OBJ02_KEYS,
      CASE02_OBJ03_KEYS,
      CASE02_OBJ04_KEYS,
      CASE02_OBJ05_KEYS,
      CASE02_BOARD_KEYS,
      CASE02_ACT3_KEYS,
      CASE02_DEBRIEF_KEYS,
    ]) {
      collectKeysFromValue(map, exposed);
    }

    // 2. Walk reachable states for stage, hint, board feedback, ACT3, and all 12 pillar (id, tier) pairs
    collectSelectorKeys(bootCase02Engine(), exposed);

    // ACT1 stages + AREA hints (OBJ_01, OBJ_02, OBJ_04, OBJ_05)
    let act1 = reachCase02Act1();
    collectSelectorKeys(act1, exposed);
    act1 = dispatchCase02(act1, requestCase02Hint()).state; // OBJ_01
    collectSelectorKeys(act1, exposed);
    act1 = dispatchCase02(act1, checkNotebookEntry()).state; // matchCall stage
    collectSelectorKeys(act1, exposed);
    act1 = dispatchCase02(act1, requestCase02Hint()).state; // OBJ_02
    collectSelectorKeys(act1, exposed);
    act1 = dispatchCase02(act1, inspectInvoices()).state;
    act1 = dispatchCase02(act1, requestCase02Hint()).state; // OBJ_04
    collectSelectorKeys(act1, exposed);

    // Walk ACT2 hints across all 3 hypotheses & all 3 deduction tiers + RECONSTRUCT_POINTER
    for (const firstTarget of ['H1', 'H2', 'H3'] as const) {
      let board = reachCase02Act2AllEvidence();
      if (firstTarget === 'H2') {
        board = dispatchCase02(
          board,
          submitHypothesis({ hypothesisId: 'H1', verdict: 'REFUTED', evidenceIds: ['E1', 'E2'] }),
        ).state;
      } else if (firstTarget === 'H3') {
        board = runCase02Actions(board, [
          submitHypothesis({ hypothesisId: 'H1', verdict: 'REFUTED', evidenceIds: ['E1', 'E2'] }),
          submitHypothesis({
            hypothesisId: 'H2',
            verdict: 'SUPPORTED',
            evidenceIds: ['E3', 'E4'],
            chronology: ['E3', 'E4'],
          }),
        ]).state;
      }

      // Tier 1 (< 2 wrong)
      board = dispatchCase02(board, requestCase02Hint()).state;
      collectSelectorKeys(board, exposed);

      // Wrong evidence & wrong verdict & wrong order
      board = dispatchCase02(
        board,
        submitHypothesis({ hypothesisId: firstTarget, verdict: 'REFUTED', evidenceIds: ['E1'] }),
      ).state;
      collectSelectorKeys(board, exposed);
      board = dispatchCase02(
        board,
        submitHypothesis({ hypothesisId: firstTarget, verdict: 'REFUTED', evidenceIds: ['E1'] }),
      ).state;
      // Tier 2 (2..3 wrong)
      board = dispatchCase02(board, requestCase02Hint()).state;
      collectSelectorKeys(board, exposed);

      // Push wrongAttempts >= 4 -> Tier 3
      board = dispatchCase02(
        board,
        submitHypothesis({ hypothesisId: firstTarget, verdict: 'REFUTED', evidenceIds: ['E1'] }),
      ).state;
      board = dispatchCase02(
        board,
        submitHypothesis({ hypothesisId: firstTarget, verdict: 'REFUTED', evidenceIds: ['E1'] }),
      ).state;
      board = dispatchCase02(board, requestCase02Hint()).state;
      collectSelectorKeys(board, exposed);
    }

    // H2 wrong verdict + wrong chronology + H3 single-source feedback
    const boardChecks = reachCase02Act2AllEvidence();
    collectSelectorKeys(
      dispatchCase02(
        boardChecks,
        submitHypothesis({ hypothesisId: 'H2', verdict: 'REFUTED', evidenceIds: ['E3', 'E4'] }),
      ).state,
      exposed,
    );
    collectSelectorKeys(
      dispatchCase02(
        boardChecks,
        submitHypothesis({
          hypothesisId: 'H2',
          verdict: 'SUPPORTED',
          evidenceIds: ['E3', 'E4'],
          chronology: ['E4', 'E3'],
        }),
      ).state,
      exposed,
    );
    collectSelectorKeys(
      dispatchCase02(
        boardChecks,
        submitHypothesis({ hypothesisId: 'H3', verdict: 'SUPPORTED', evidenceIds: ['E5', 'E6'] }),
      ).state,
      exposed,
    );

    // Solved board + RECONSTRUCT_POINTER
    let solvedBoard = reachCase02Act2Solved();
    collectSelectorKeys(solvedBoard, exposed);
    solvedBoard = dispatchCase02(solvedBoard, requestCase02Hint()).state;
    collectSelectorKeys(solvedBoard, exposed);

    // OBJ_05 area hint: complete OBJ_01, OBJ_02, OBJ_04 in ACT1, leaving only OBJ_05
    const act1OnlyPhoneLeft = runCase02Actions(reachCase02Act1(), [
      checkNotebookEntry(),
      inspectInvoices(),
      ...ALL_OBJ04_CHECKS,
      requestCase02Hint(),
    ]).state;
    collectSelectorKeys(act1OnlyPhoneLeft, exposed);

    // ACT3 BEAT_1, BEAT_2, DECISION, and all 3 OUTCOMEs
    const beat1 = reachCase02Act3Beat1();
    collectSelectorKeys(beat1, exposed);
    collectSelectorKeys(dispatchCase02(beat1, advanceCase02Act3()).state, exposed);
    collectSelectorKeys(reachCase02Act3Decision(true), exposed);
    for (const choice of CASE02_POV_CHOICES) {
      collectSelectorKeys(reachCase02Act3Outcome(choice), exposed);
    }

    // ACT4 runs spanning all 12 (pillarId, tier) combinations + simulator previews
    const act4Configs = [
      { choice: 'BOOKMARKED_SUPPORT' as const },
      { choice: 'CALL_EMILY' as const, h1Wrong: 1, h2Wrong: 1, h3Wrong: 1 },
      { choice: 'BOOKMARKED_SUPPORT' as const, h2Reversed: true, h3SupportedTrap: true },
      { choice: 'CALL_POPUP' as const },
    ];
    for (const cfg of act4Configs) {
      const act4 = reachCase02Act4(cfg);
      collectSelectorKeys(act4, exposed);
      for (const alt of CASE02_POV_CHOICES) {
        collectSelectorKeys(dispatchCase02(act4, previewCase02DebriefChoice(alt)).state, exposed);
      }
    }
    void openCase02Board;

    const required = requiredCase02TextKeys(case02).map((e) => e.key);
    const missing = required.filter((k) => !exposed.has(k));
    expect(missing).toEqual([]);
    expect(exposed.size).toBe(202);
  });
});

import {
  checkOfficialSupportGuide,
  checkOsSecurityLog,
  checkSameNameBusiness,
  flagE1DomAnomaly,
  inspectSavedAlertTab,
  inspectSessionLog,
  tracePublicArticles,
  type Case02Action,
} from './index';

const ALL_OBJ04_CHECKS: readonly Case02Action[] = [
  inspectSavedAlertTab(),
  flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN'),
  flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP'),
  checkOsSecurityLog(),
  checkOfficialSupportGuide(),
  inspectSessionLog(),
  tracePublicArticles(),
  checkSameNameBusiness(),
];
