import { describe, expect, it } from 'vitest';
import { case02 } from '../../cases/case-02';
import {
  CASE02_BRIEFING_KEYS,
  CASE02_DEBRIEF_KEYS,
  CASE02_OBJ03_KEYS,
  CASE02_OBJ04_KEYS,
  CASE02_PILLAR_GRADES,
  CASE02_PILLAR_IDS,
  case02PillarFeedbackKey,
  requiredCase02TextKeys,
} from './index';

describe('Case #02 202-key language-neutral TextKey contract', () => {
  it('returns exactly 202 unique language-neutral keys required in both VI and EN', () => {
    const required = requiredCase02TextKeys(case02);
    expect(required).toHaveLength(202);

    const keys = required.map((entry) => entry.key);
    expect(new Set(keys).size).toBe(202);

    for (const entry of required) {
      expect(entry.languages).toEqual(['VI', 'EN']);
      expect(
        entry.key === 'caseSelect.case03ComingSoonNotice' || entry.key.startsWith('case02.'),
      ).toBe(true);
      expect(entry.key).not.toMatch(/\.(?:vi|en)(?:\.|$)/i);
    }
  });

  it('excludes decorative OBJ_03 from AREA hints and includes all SVG, 4-pillar, and Rule Card keys', () => {
    const keySet = new Set(requiredCase02TextKeys(case02).map((e) => e.key));

    expect(keySet.has('case02.hint.area.OBJ_03')).toBe(false);
    expect(keySet.has('case02.hint.area.OBJ_01')).toBe(true);
    expect(keySet.has('case02.hint.pairHighlight.H2')).toBe(true);

    // SVG alt/step keys & Rule Card stamp/title/footer keys (E-3)
    expect(keySet.has(CASE02_BRIEFING_KEYS.houseMapAlt)).toBe(true);
    expect(keySet.has(CASE02_OBJ03_KEYS.portraitAlt)).toBe(true);
    expect(keySet.has(CASE02_OBJ03_KEYS.plaqueAlt)).toBe(true);
    expect(keySet.has(CASE02_OBJ04_KEYS.digestPhotoAlt)).toBe(true);
    expect(keySet.has(CASE02_OBJ04_KEYS.privacyDiagramAlt)).toBe(true);
    expect(keySet.has(CASE02_DEBRIEF_KEYS.ruleCardStamp)).toBe(true);
    expect(keySet.has(CASE02_DEBRIEF_KEYS.ruleCardTitle)).toBe(true);
    expect(keySet.has(CASE02_DEBRIEF_KEYS.ruleCardFooter)).toBe(true);

    for (const pillarId of CASE02_PILLAR_IDS) {
      for (const grade of CASE02_PILLAR_GRADES) {
        expect(keySet.has(case02PillarFeedbackKey(pillarId, grade))).toBe(true);
      }
    }
  });
});
