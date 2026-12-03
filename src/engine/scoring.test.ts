// Example tests for the debrief (Requirements 14.1, 14.9, 14.11, 14.12, 14.13, 17.3-17.8).
//
// One ACT4 Run per outcome, with and without a Mistaken_Transfer, each reached by
// Actions through `reachAct4`. The Runs differ in the Leaflet and in the number of
// Officer_Findings, so across the six of them every reachable "what you did" line
// is exposed. All expected levels and Text_Keys are written out here as literals;
// nothing is taken from `scoring.ts` or from the key builders in `textkeys.ts`.
import { describe, expect, it } from 'vitest';
import {
  applyAll,
  freshEngineForTest,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllClues,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
  restartTo,
} from './__fixtures__/reach';
import {
  dispatch,
  getDebrief,
  getSkillResults,
  openDeductionBoard,
  proceedFromConsequence,
  selectCase,
  setLanguage,
  startGame,
  type ChoiceId,
  type EngineState,
} from './index';

type Level = 'needsAttention' | 'pass' | 'good';
type Skill = 'findSource' | 'analyze' | 'evaluate' | 'actCorrectly' | 'shareResponsibly';
type Outcome = 'bad' | 'neutral' | 'best';

/** The five Skill_Results of a Run as the debrief shows them, from the levels alone. */
function results(levels: readonly [Level, Level, Level, Level, Level]) {
  const skills: readonly Skill[] = ['findSource', 'analyze', 'evaluate', 'actCorrectly', 'shareResponsibly'];
  return skills.map((skill, index) => ({
    skill,
    skillNameKey: `debrief.skill.${skill}.name`,
    level: levels[index],
    levelKey: `debrief.level.${levels[index]}`,
    lineKey: `debrief.line.${skill}.${levels[index]}`,
  }));
}

const consequence = (outcome: Outcome) => ({
  outcome,
  titleKey: `consequence.${outcome}.title`,
  textKey: `consequence.${outcome}.text`,
  moneyKey: `consequence.${outcome}.money`,
});

type Row = {
  name: string;
  choice: ChoiceId;
  mistakenTransfer: boolean;
  leafletRead: boolean;
  officerFindings: 1 | 2 | 3;
  outcome: Outcome;
  levels: readonly [Level, Level, Level, Level, Level];
  alternatives: readonly Outcome[];
  shareInvite: boolean;
};

const ROWS: readonly Row[] = [
  {
    name: 'CHOICE_A (bad), no Mistaken_Transfer',
    choice: 'CHOICE_A',
    mistakenTransfer: false,
    leafletRead: false,
    officerFindings: 1,
    outcome: 'bad',
    levels: ['pass', 'pass', 'good', 'needsAttention', 'needsAttention'],
    alternatives: ['neutral', 'best'],
    shareInvite: true,
  },
  {
    name: 'CHOICE_A (bad), after a Mistaken_Transfer',
    choice: 'CHOICE_A',
    mistakenTransfer: true,
    leafletRead: true,
    officerFindings: 3,
    outcome: 'bad',
    levels: ['good', 'good', 'needsAttention', 'needsAttention', 'needsAttention'],
    alternatives: ['neutral', 'best'],
    shareInvite: true,
  },
  {
    name: 'CHOICE_B (neutral), no Mistaken_Transfer',
    choice: 'CHOICE_B',
    mistakenTransfer: false,
    leafletRead: true,
    officerFindings: 2,
    outcome: 'neutral',
    levels: ['good', 'pass', 'good', 'pass', 'needsAttention'],
    alternatives: ['bad', 'best'],
    shareInvite: true,
  },
  {
    name: 'CHOICE_B (neutral), after a Mistaken_Transfer',
    choice: 'CHOICE_B',
    mistakenTransfer: true,
    leafletRead: false,
    officerFindings: 3,
    outcome: 'neutral',
    levels: ['pass', 'good', 'needsAttention', 'pass', 'needsAttention'],
    alternatives: ['bad', 'best'],
    shareInvite: true,
  },
  {
    name: 'CHOICE_C (best), no Mistaken_Transfer',
    choice: 'CHOICE_C',
    mistakenTransfer: false,
    leafletRead: false,
    officerFindings: 2,
    outcome: 'best',
    levels: ['pass', 'pass', 'good', 'good', 'good'],
    alternatives: ['bad', 'neutral'],
    shareInvite: false,
  },
  {
    name: 'CHOICE_C (best), after a Mistaken_Transfer',
    choice: 'CHOICE_C',
    mistakenTransfer: true,
    leafletRead: true,
    officerFindings: 1,
    outcome: 'best',
    levels: ['good', 'pass', 'needsAttention', 'good', 'good'],
    alternatives: ['bad', 'neutral'],
    shareInvite: false,
  },
];

const act4 = (row: Row, language: 'VI' | 'EN'): EngineState => {
  const state = reachAct4({
    choice: row.choice,
    mistakenTransfer: row.mistakenTransfer,
    leafletRead: row.leafletRead,
    officerFindings: row.officerFindings,
  });
  return dispatch(state, setLanguage(language)).state;
};

const TIMELINE = ['debrief.timeline.1', 'debrief.timeline.2', 'debrief.timeline.3', 'debrief.timeline.4'];
const RULES = ['debrief.rule.1', 'debrief.rule.2', 'debrief.rule.3'];
const NEWS_URLS = [
  'https://www.bocongan.gov.vn/bai-viet/catp-hai-phong-boc-go-triet-pha-o-nhom-toi-pham-su-dung-cong-nghe-cao-loi-dung-khong-gian-mang-lua-dao-chiem-doat-hon-44-5-ty-dong-1788697801',
  'https://nhandan.vn/canh-bao-thu-doan-mao-danh-bo-cong-an-ho-tro-lay-lai-tien-bi-lua-post804831.html',
];
const ELEVEN_LINES = [
  'debrief.line.findSource.pass',
  'debrief.line.findSource.good',
  'debrief.line.analyze.pass',
  'debrief.line.analyze.good',
  'debrief.line.evaluate.needsAttention',
  'debrief.line.evaluate.good',
  'debrief.line.actCorrectly.needsAttention',
  'debrief.line.actCorrectly.pass',
  'debrief.line.actCorrectly.good',
  'debrief.line.shareResponsibly.needsAttention',
  'debrief.line.shareResponsibly.good',
];

describe('debrief examples, one ACT4 Run per outcome (R14.1, R14.9, R17.1)', () => {
  it('the CHOICE_A Run without a Mistaken_Transfer shows these five Skill_Results, written out in full', () => {
    const state = act4(ROWS[0], 'VI');
    expect(getSkillResults(state)).toEqual([
      {
        skill: 'findSource',
        skillNameKey: 'debrief.skill.findSource.name',
        level: 'pass',
        levelKey: 'debrief.level.pass',
        lineKey: 'debrief.line.findSource.pass',
      },
      {
        skill: 'analyze',
        skillNameKey: 'debrief.skill.analyze.name',
        level: 'pass',
        levelKey: 'debrief.level.pass',
        lineKey: 'debrief.line.analyze.pass',
      },
      {
        skill: 'evaluate',
        skillNameKey: 'debrief.skill.evaluate.name',
        level: 'good',
        levelKey: 'debrief.level.good',
        lineKey: 'debrief.line.evaluate.good',
      },
      {
        skill: 'actCorrectly',
        skillNameKey: 'debrief.skill.actCorrectly.name',
        level: 'needsAttention',
        levelKey: 'debrief.level.needsAttention',
        lineKey: 'debrief.line.actCorrectly.needsAttention',
      },
      {
        skill: 'shareResponsibly',
        skillNameKey: 'debrief.skill.shareResponsibly.name',
        level: 'needsAttention',
        levelKey: 'debrief.level.needsAttention',
        lineKey: 'debrief.line.shareResponsibly.needsAttention',
      },
    ]);
  });

  for (const row of ROWS) {
    for (const language of ['VI', 'EN'] as const) {
      describe(`${row.name}, ${language}`, () => {
        const state = act4(row, language);

        it('exposes the five Skill_Results in order with their level and line keys (R14.2-R14.6, R14.9)', () => {
          expect(getSkillResults(state)).toEqual(results(row.levels));
          expect(getDebrief(state)?.skillResults).toEqual(results(row.levels));
        });

        it('exposes the outcome and the Alternative_Consequences of the two other choices (R17.1)', () => {
          const debrief = getDebrief(state);
          expect(debrief?.finalChoice).toBe(row.choice);
          expect(debrief?.outcome).toBe(row.outcome);
          expect(debrief?.alternativeConsequences).toEqual(row.alternatives.map(consequence));
        });

        it('exposes the four timeline keys and the three Rule Card rules (R14.13, R17.6)', () => {
          const debrief = getDebrief(state);
          expect(debrief?.timelineKeys).toEqual(TIMELINE);
          expect(debrief?.ruleCardKeys).toEqual(RULES);
        });

        it('exposes the "If you have been scammed" line and the fiction note (R17.3, R17.4)', () => {
          const debrief = getDebrief(state);
          expect(debrief?.scammedLineKey).toBe('debrief.scammedLine');
          expect(debrief?.fictionNoteKey).toBe('debrief.fictionNote');
        });

        it('exposes the two news links with title and description, and a language note in EN only (R17.5, R17.7, R17.8)', () => {
          const note = (n: 1 | 2) => (language === 'EN' ? `debrief.news.${n}.languageNote` : null);
          expect(getDebrief(state)?.newsLinks).toEqual([
            {
              url: NEWS_URLS[0],
              titleKey: 'debrief.news.1.title',
              descriptionKey: 'debrief.news.1.description',
              languageNoteKey: note(1),
            },
            {
              url: NEWS_URLS[1],
              titleKey: 'debrief.news.2.title',
              descriptionKey: 'debrief.news.2.description',
              languageNoteKey: note(2),
            },
          ]);
        });

        it(`exposes the non-blaming line ${row.mistakenTransfer ? 'after' : 'only after'} a Mistaken_Transfer (R14.11)`, () => {
          expect(getDebrief(state)?.mistakenTransferLineKey).toBe(
            row.mistakenTransfer ? 'debrief.mistakenTransferLine' : null,
          );
        });

        it(`${row.shareInvite ? 'invites' : 'does not invite'} the player to send the Rule Card to family (R14.12)`, () => {
          expect(getDebrief(state)?.shareInviteKey).toBe(row.shareInvite ? 'debrief.shareInvite' : null);
        });
      });
    }
  }
});

describe('coverage across the six Runs', () => {
  it('between them they expose all 11 "what you did" line keys and no other', () => {
    const exposed = new Set(
      ROWS.flatMap((row) => getSkillResults(act4(row, 'VI')).map((result) => result.lineKey)),
    );
    expect([...exposed].sort()).toEqual([...ELEVEN_LINES].sort());
  });

  it('the line keys are the same in VI and in EN; only the news language notes differ', () => {
    for (const row of ROWS) {
      const vi = getDebrief(act4(row, 'VI'));
      const en = getDebrief(act4(row, 'EN'));
      expect(vi).not.toBeNull();
      expect(en).not.toBeNull();
      expect(vi?.newsLinks.map((link) => link.languageNoteKey)).toEqual([null, null]);
      expect(en?.newsLinks.map((link) => link.languageNoteKey)).toEqual([
        'debrief.news.1.languageNote',
        'debrief.news.2.languageNote',
      ]);
      const withoutNotes = (debrief: typeof vi) => ({
        ...debrief,
        newsLinks: debrief?.newsLinks.map((link) => ({ ...link, languageNoteKey: null })),
      });
      expect(withoutNotes(en)).toEqual(withoutNotes(vi));
    }
  });

  it('reading the debrief twice, or changing the Language, leaves the Skill_Results and the choice unchanged (R17.2)', () => {
    const state = act4(ROWS[2], 'VI');
    const before = getSkillResults(state);
    expect(getSkillResults(state)).toEqual(before);
    const english = dispatch(state, setLanguage('EN')).state;
    expect(getSkillResults(english)).toEqual(before);
    expect(english.run.finalChoice).toBe('CHOICE_B');
  });
});

describe('outside ACT4 (R14.1)', () => {
  const states: readonly (readonly [string, () => EngineState])[] = [
    ['START_MENU', freshEngineForTest],
    ['CASE_SELECT', () => applyAll(freshEngineForTest(), [startGame()]).state],
    ['CASE_BRIEFING', () => applyAll(freshEngineForTest(), [startGame(), selectCase('case_01_dem_xe_so')]).state],
    ['ACT1', reachAct1],
    ['ACT1 with every clue', reachAllClues],
    ['ACT2', () => applyAll(reachAllClues(), [openDeductionBoard()]).state],
    ['ACT2 with all Conclusions solved', reachAllSolved],
    ['ACT3 at Beat 1', reachAct3],
    ['ACT3 at Beat 4', () => reachBeat4(true)],
    ['ACT3 at the Consequence', () => reachConsequence('CHOICE_C')],
  ];

  it.each(states)('%s: no Skill_Results and no debrief', (phase, build) => {
    const state = build();
    expect(state.run.phase).toBe(phase.split(' ')[0]);
    expect(getSkillResults(state)).toEqual([]);
    expect(getDebrief(state)).toBeNull();
  });

  it('the debrief appears once the Run proceeds from the Consequence', () => {
    const atConsequence = reachConsequence('CHOICE_C');
    expect(getDebrief(atConsequence)).toBeNull();
    expect(getDebrief(reachAct4({ choice: 'CHOICE_C' }))).not.toBeNull();
  });
});

describe('review gaps (R14.5, R14.1 and R20, R16.4)', () => {
  /** The same Run with the scoreDelta of each choice replaced, so only the ranking can explain a level. */
  const withDeltas = (state: EngineState, deltas: Record<ChoiceId, number>): EngineState => ({
    ...state,
    caseData: {
      ...state.caseData,
      flashbackChoices: state.caseData.flashbackChoices.map((choice) => ({
        ...choice,
        scoreDelta: deltas[choice.id],
      })),
    },
  });
  const actCorrectlyOf = (state: EngineState) =>
    getSkillResults(state).find((result) => result.skill === 'actCorrectly')?.level;
  const shareResponsiblyOf = (state: EngineState) =>
    getSkillResults(state).find((result) => result.skill === 'shareResponsibly')?.level;

  it('"Act correctly" ranks the recorded choice by its scoreDelta in the Case_Data, not by its ID (R14.5)', () => {
    const chosenA = reachAct4({ choice: 'CHOICE_A' });
    expect(actCorrectlyOf(chosenA)).toBe('needsAttention'); // -30 is the lowest of -30, 10, 50
    expect(actCorrectlyOf(withDeltas(chosenA, { CHOICE_A: 90, CHOICE_B: 10, CHOICE_C: -5 }))).toBe('good');
    expect(actCorrectlyOf(withDeltas(chosenA, { CHOICE_A: 20, CHOICE_B: 90, CHOICE_C: -5 }))).toBe('pass');
    expect(actCorrectlyOf(withDeltas(chosenA, { CHOICE_A: -50, CHOICE_B: 10, CHOICE_C: 5 }))).toBe('needsAttention');
    const chosenC = reachAct4({ choice: 'CHOICE_C' });
    expect(actCorrectlyOf(withDeltas(chosenC, { CHOICE_A: 50, CHOICE_B: 10, CHOICE_C: -30 }))).toBe('needsAttention');
    // "Share responsibly" follows the choice, not the scoreDelta (R14.6).
    expect(shareResponsiblyOf(withDeltas(chosenA, { CHOICE_A: 90, CHOICE_B: 10, CHOICE_C: -5 }))).toBe('needsAttention');
    expect(shareResponsiblyOf(withDeltas(chosenC, { CHOICE_A: 50, CHOICE_B: 10, CHOICE_C: -30 }))).toBe('good');
  });

  it('after a Restart from ACT4 nothing of the finished Run is left in the debrief Selectors (R14.1, R20.2)', () => {
    const finished = reachAct4({ mistakenTransfer: true, choice: 'CHOICE_A' });
    expect(getDebrief(finished)).not.toBeNull();
    for (const target of ['CASE_BRIEFING', 'CASE_SELECT'] as const) {
      const restarted = restartTo(finished, target);
      expect(getSkillResults(restarted)).toEqual([]);
      expect(getDebrief(restarted)).toBeNull();
    }
  });

  it('Case_01_Finished is set when the Phase becomes ACT4 and not before (R16.4)', () => {
    for (const before of [reachAllSolved(), reachAct3(), reachBeat4(true), reachConsequence('CHOICE_B')]) {
      expect(before.prefs.case01Finished).toBe(false);
    }
    const consequence = reachConsequence('CHOICE_B');
    const proceeded = dispatch(consequence, proceedFromConsequence()).state;
    expect(proceeded.run.phase).toBe('ACT4');
    expect(proceeded.prefs.case01Finished).toBe(true);
  });
});