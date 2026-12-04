import { describe, expect, it } from 'vitest';
import { case02 } from '../../cases/case-02';
import {
  addCase02DomFlag,
  addCase02Evidence,
  addCase02PlayedScare,
  addCase02SolvedHypothesis,
  createCase02Engine,
  freshCase02Active,
} from './index';

describe('Case #02 state model and createCase02Engine', () => {
  it('initializes with EN default, runId 1000, deep-frozen caseData, and zero .run properties', () => {
    const result = createCase02Engine({ ok: true, data: case02 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const { state } = result;
    expect(Object.keys(state).sort()).toEqual(['active', 'caseData', 'nextRunId', 'prefs']);
    expect('run' in state).toBe(false);
    expect('run' in state.active).toBe(false);

    expect(state.prefs).toEqual({
      language: 'EN',
      reduceEffects: false,
      case02Finished: false,
    });
    expect(state.nextRunId).toBe(1001);
    expect(state.active).toEqual(freshCase02Active('IDLE', 1000));

    expect(Object.isFrozen(state.caseData)).toBe(true);
    expect(Object.isFrozen(state.caseData.wireTransfers)).toBe(true);
    expect(Object.isFrozen(state.caseData.wireTransfers[0])).toBe(true);
    expect(Object.isFrozen(state.caseData.evidences)).toBe(true);
    expect(Object.isFrozen(state.caseData.evidences[0])).toBe(true);
    expect(Object.isFrozen(state.caseData.evidences[0]?.sourceObjects)).toBe(true);
    expect(Object.isFrozen(state.caseData.hypotheses)).toBe(true);
    expect(Object.isFrozen(state.caseData.hypotheses[1]?.expectedChronology)).toBe(true);
    expect(Object.isFrozen(state.caseData.povChoices)).toBe(true);
  });

  it('returns INVALID_CASE_DATA with defensive issue copies when validation fails', () => {
    const originalIssues = [{ path: ['wireTransfers'], message: 'bad sum' }];
    const result = createCase02Engine({ ok: false, issues: originalIssues });
    originalIssues[0]?.path.push('mutated');

    expect(result).toEqual({
      ok: false,
      error: {
        kind: 'INVALID_CASE_DATA',
        issues: [{ path: ['wireTransfers'], message: 'bad sum' }],
      },
    });
  });

  it('maintains canonical ordering and reference identity on duplicate additions', () => {
    const ev1 = addCase02Evidence([], 'E5');
    const ev2 = addCase02Evidence(ev1, 'E1');
    expect(ev2).toEqual(['E1', 'E5']);
    expect(addCase02Evidence(ev2, 'E1')).toBe(ev2);

    const dom1 = addCase02DomFlag([], 'MODAL_ONMOUSELEAVE_TRAP');
    const dom2 = addCase02DomFlag(dom1, 'NEWS_ARTICLE_ORIGIN');
    expect(dom2).toEqual(['NEWS_ARTICLE_ORIGIN', 'MODAL_ONMOUSELEAVE_TRAP']);
    expect(addCase02DomFlag(dom2, 'NEWS_ARTICLE_ORIGIN')).toBe(dom2);

    const hyp = addCase02SolvedHypothesis(addCase02SolvedHypothesis([], 'H3'), 'H1');
    expect(hyp).toEqual(['H1', 'H3']);

    const scares = addCase02PlayedScare(addCase02PlayedScare([], 'C2_SCARE_06'), 'C2_SCARE_01');
    expect(scares).toEqual(['C2_SCARE_01', 'C2_SCARE_06']);
  });
});
