import { describe, expect, it } from 'vitest';
import { case01 } from '../cases/case-01';
// The public API, as src/cases and src/app see it (task 5.1).
import {
  CASE_CATALOG,
  DEBRIEF_LINE_PAIRS,
  STAGE_IDS,
  beatContentKey,
  beatExplanationKey,
  caseTitleKey,
  choiceCaptionKey,
  clueSummaryKey,
  clueTitleKey,
  consequenceMoneyKey,
  consequenceTextKey,
  consequenceTitleKey,
  debriefLineKey,
  debriefRuleKey,
  debriefTimelineKey,
  dedHeadingKey,
  dedTextKey,
  hintAreaKey,
  hintQuestionKey,
  newsDescriptionKey,
  newsLanguageNoteKey,
  newsTitleKey,
  requiredTextKeys,
  skillLevelKey,
  skillNameKey,
  stageObjectiveKey,
  stageQuestionKey,
  type RequiredTextKey,
} from './index';

const keysOf = (entries: readonly RequiredTextKey[]): string[] => entries.map((e) => e.key);
const withPrefix = (entries: readonly RequiredTextKey[], prefix: string): string[] =>
  keysOf(entries).filter((key) => key.startsWith(prefix));

describe('requiredTextKeys(case01)', () => {
  const entries = requiredTextKeys(case01);

  it('returns exactly 120 distinct keys', () => {
    expect(entries).toHaveLength(120);
    expect(new Set(keysOf(entries)).size).toBe(120);
  });

  it('requires 118 keys in both Languages and the two language notes in EN only (R19.7)', () => {
    const viRequired = entries.filter((e) => e.languages.includes('VI'));
    expect(viRequired).toHaveLength(118);
    const enOnly = entries.filter((e) => !e.languages.includes('VI'));
    expect(keysOf(enOnly).sort()).toEqual(['debrief.news.1.languageNote', 'debrief.news.2.languageNote']);
    for (const e of enOnly) expect(e.languages).toEqual(['EN']);
    expect(entries.every((e) => e.languages.includes('EN'))).toBe(true);
  });

  it('has the group sizes of the design table', () => {
    const counts: Record<string, number> = {
      'case.': 3,
      'caseSelect.': 1,
      'hud.location': 1,
      'hud.clueCounter': 1,
      'hud.stage.': 16,
      'clock.': 5,
      'clue.': 14,
      'ded.': 6,
      'reconstruct.': 1,
      'phone.': 3,
      'hint.': 12,
      'beat.': 9,
      'choice.': 3,
      'consequence.': 9,
      'debrief.timeline.': 4,
      'debrief.skill.': 5,
      'debrief.level.': 3,
      'debrief.line.': 11,
      'debrief.mistakenTransferLine': 1,
      'debrief.shareInvite': 1,
      'debrief.scammedLine': 1,
      'debrief.fictionNote': 1,
      'debrief.rule.': 3,
      'debrief.news.': 6,
    };
    for (const [prefix, count] of Object.entries(counts)) {
      expect(withPrefix(entries, prefix), prefix).toHaveLength(count);
    }
    // Every key belongs to exactly one of the groups above.
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(120);
  });

  it('holds exactly the 11 "what you did" lines of R19.3', () => {
    const lines = withPrefix(entries, 'debrief.line.');
    expect(lines.sort()).toEqual(
      [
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
      ].sort(),
    );
    expect(DEBRIEF_LINE_PAIRS).toHaveLength(11);
  });

  it('holds the five clock keys (R19.4)', () => {
    expect(withPrefix(entries, 'clock.').sort()).toEqual([
      'clock.beat1Date',
      'clock.beat2Date',
      'clock.beat3Date',
      'clock.decision',
      'clock.present',
    ]);
  });

  it('holds the three catalog titles in catalog order, with the keys of CASE_CATALOG', () => {
    expect(keysOf(entries).slice(0, 3)).toEqual(CASE_CATALOG.map((c) => c.titleKey));
    expect(CASE_CATALOG.map((c) => caseTitleKey(c.caseId))).toEqual(CASE_CATALOG.map((c) => c.titleKey));
  });

  it('holds both keys of each of the eight Stages', () => {
    expect(STAGE_IDS).toHaveLength(8);
    const keys = new Set(keysOf(entries));
    for (const stage of STAGE_IDS) {
      expect(keys.has(stageObjectiveKey(stage)), stage).toBe(true);
      expect(keys.has(stageQuestionKey(stage)), stage).toBe(true);
    }
  });

  it('uses language-neutral keys: no Language segment, no non-ASCII wording (R19.2)', () => {
    for (const { key } of entries) {
      expect(key, key).toMatch(/^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)+$/);
      for (const segment of key.split('.')) {
        expect(['vi', 'en'], `${key} segment ${segment}`).not.toContain(segment.toLowerCase());
      }
    }
  });
});

describe('key builders', () => {
  it('build the keys of the design table', () => {
    expect(clueTitleKey('CLUE_03')).toBe('clue.CLUE_03.title');
    expect(clueSummaryKey('CLUE_03')).toBe('clue.CLUE_03.summary');
    expect(dedHeadingKey('DED_02')).toBe('ded.DED_02.heading');
    expect(dedTextKey('DED_02')).toBe('ded.DED_02.text');
    expect(hintAreaKey('OBJ_05')).toBe('hint.area.OBJ_05');
    expect(hintQuestionKey('DED_01')).toBe('hint.question.DED_01');
    expect(beatContentKey(2)).toBe('beat.2.content');
    expect(beatExplanationKey(3)).toBe('beat.3.explanation');
    expect(choiceCaptionKey('CHOICE_C')).toBe('choice.CHOICE_C.caption');
    expect(consequenceTitleKey('best')).toBe('consequence.best.title');
    expect(consequenceTextKey('neutral')).toBe('consequence.neutral.text');
    expect(consequenceMoneyKey('bad')).toBe('consequence.bad.money');
    expect(debriefTimelineKey(4)).toBe('debrief.timeline.4');
    expect(skillNameKey('shareResponsibly')).toBe('debrief.skill.shareResponsibly.name');
    expect(skillLevelKey('needsAttention')).toBe('debrief.level.needsAttention');
    expect(debriefLineKey('actCorrectly', 'pass')).toBe('debrief.line.actCorrectly.pass');
    expect(debriefRuleKey(2)).toBe('debrief.rule.2');
    expect(newsTitleKey(1)).toBe('debrief.news.1.title');
    expect(newsDescriptionKey(2)).toBe('debrief.news.2.description');
    expect(newsLanguageNoteKey(2)).toBe('debrief.news.2.languageNote');
    expect(stageObjectiveKey('phoneLocked')).toBe('hud.stage.phoneLocked.objective');
    expect(stageQuestionKey('decision')).toBe('hud.stage.decision.question');
  });
});

describe('requiredTextKeys is derived from the IDs in the data', () => {
  it('drops the per-ID keys of a clue, a Conclusion and a choice the data does not hold', () => {
    const smaller = requiredTextKeys({
      clues: case01.clues.filter((c) => c.id !== 'CLUE_07'),
      deductions: case01.deductions.filter((d) => d.id !== 'DED_03'),
      flashbackChoices: case01.flashbackChoices.filter((c) => c.id !== 'CHOICE_B'),
    });
    const keys = new Set(keysOf(smaller));
    for (const gone of [
      'clue.CLUE_07.title',
      'clue.CLUE_07.summary',
      'ded.DED_03.heading',
      'ded.DED_03.text',
      'hint.question.DED_03',
      'choice.CHOICE_B.caption',
    ]) {
      expect(keys.has(gone), gone).toBe(false);
    }
    expect(smaller).toHaveLength(120 - 2 - 2 - 1 - 1);
  });

  it('lists a key once even when the data repeats an ID', () => {
    const repeated = requiredTextKeys({
      clues: [...case01.clues, case01.clues[0]!],
      deductions: case01.deductions,
      flashbackChoices: case01.flashbackChoices,
    });
    expect(repeated).toHaveLength(120);
  });
});
