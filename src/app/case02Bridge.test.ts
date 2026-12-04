import { describe, expect, it } from 'vitest';
import { case01, case02, case02Locales, validateCase02Data, validateCaseData } from '../cases';
import {
  cancelRestart,
  closeDeductionBoard,
  confirmRestart,
  createEngine,
  createStore,
  openDeductionBoard,
  requestHint,
  requestRestart,
  setLanguage,
  setReduceEffects,
} from '../engine';
import {
  acceptCase02,
  createCase02Engine,
  createCase02Store,
  getCase02CurrentHint,
  getCase02LifecyclePhase,
  getCase02Preferences,
  getCase02RestartConfirmation,
  getCase02RunId,
  selectCase02,
} from '../engine/case02';
import { locales } from '../locales';
import { createCase02BridgeStore } from './case02Bridge';

function setupBridge() {
  const c1 = createEngine(validateCaseData(case01, locales));
  if (!c1.ok) throw new Error('Expected valid case01');
  const c2 = createCase02Engine(validateCase02Data(case02, case02Locales));
  if (!c2.ok) throw new Error('Expected valid case02');

  const case01Store = createStore(c1.state);
  const case02Store = createCase02Store(c2.state);
  const bridge = createCase02BridgeStore(case01Store, case02Store);
  return { case01Store, case02Store, bridge };
}

describe('createCase02BridgeStore (R15.3, R4.9)', () => {
  it('projects IDLE -> CASE_SELECT, runId, restartConfirmationVisible, and EN preferences cleanly', () => {
    const { case01Store, case02Store, bridge } = setupBridge();
    const snap0 = bridge.getState();

    expect(snap0.prefs.language).toBe('EN');
    expect(snap0.prefs.reduceEffects).toBe(false);
    expect(snap0.run.phase).toBe('CASE_SELECT');
    expect(snap0.run.runId).toBe(1000);
    expect(snap0.run.restartConfirmationVisible).toBe(false);

    const case01Before = case01Store.getState().run;
    case02Store.dispatch(selectCase02());
    case02Store.dispatch(acceptCase02());

    expect(bridge.getState().run.phase).toBe('ACT1');
    expect(case01Store.getState().run).toBe(case01Before);
  });

  it('routes shared board, hint, restart, and preference actions to case02Store without mutating Case #01 run', () => {
    const { case01Store, case02Store, bridge } = setupBridge();
    const case01RunBefore = case01Store.getState().run;

    case02Store.dispatch(selectCase02());
    case02Store.dispatch(acceptCase02());

    bridge.dispatch(requestHint());
    expect(getCase02CurrentHint(case02Store.getState())).toEqual({
      tier: 'AREA',
      object: 'OBJ_01',
      textKey: 'case02.hint.area.OBJ_01',
    });

    bridge.dispatch(openDeductionBoard());
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');

    bridge.dispatch(closeDeductionBoard());
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT1');

    bridge.dispatch(setLanguage('VI'));
    bridge.dispatch(setReduceEffects(true));
    expect(getCase02Preferences(case02Store.getState())).toEqual({
      language: 'VI',
      reduceEffects: true,
      case02Finished: false,
    });

    bridge.dispatch(requestRestart());
    expect(getCase02RestartConfirmation(case02Store.getState())).toBe(true);
    expect(bridge.getState().run.restartConfirmationVisible).toBe(true);

    bridge.dispatch(cancelRestart());
    expect(getCase02RestartConfirmation(case02Store.getState())).toBe(false);

    bridge.dispatch(requestRestart());
    bridge.dispatch(confirmRestart());
    expect(getCase02RunId(case02Store.getState())).toBe(1001);
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('CASE_BRIEFING');
    expect(case01Store.getState().run).toBe(case01RunBefore);
  });
});
