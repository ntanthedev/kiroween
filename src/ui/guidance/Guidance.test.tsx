import { act, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { composeApp } from '../../app/compose';
import { case02, validateCase02Data } from '../../cases';
import {
  acceptCase,
  createStore,
  openDeductionBoard,
  selectCase,
  setLanguage,
  startGame,
  type EngineStore,
} from '../../engine';
import { ACT1_PREFIX, freshEngineForTest, reachAllClues } from '../../engine/__fixtures__/reach';
import {
  acceptCase02,
  createCase02Engine,
  createCase02Store,
  openCase02Board,
  selectCase02,
  setCase02Language,
} from '../../engine/case02';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { case02En } from '../../locales/case02.en';
import { case02Vi } from '../../locales/case02.vi';
import { en } from '../../locales/en';
import { vi as viText } from '../../locales/vi';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { Case02Briefing } from '../case02/Case02Briefing';
import { Case02Hud } from '../case02/Case02Hud';
import { Hud } from '../hud/Hud';
import { CaseBriefing } from '../screens/CaseBriefing';
import { StartMenu } from '../screens/StartMenu';
import { UI_KEYS } from '../uiKeys';

function createMainStore(language: 'EN' | 'VI'): EngineStore {
  const composed = composeApp();
  if (!composed.ok) throw new Error('compose failed');
  const store = composed.store;
  store.dispatch(setLanguage(language));
  return store;
}

function createBriefingStore(language: 'EN' | 'VI'): EngineStore {
  const store = createMainStore(language);
  store.dispatch(startGame());
  store.dispatch(selectCase('case_01_dem_xe_so'));
  store.dispatch(setLanguage(language));
  return store;
}

function createRoomHudSetup(language: 'EN' | 'VI') {
  const store = createStore(freshEngineForTest());
  const port = {
    request: vi.fn<() => void>(),
    exit: vi.fn<() => void>(),
  } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage(language));
  return { store, channel, port };
}

function createCase02Setup(phase: 'CASE_BRIEFING' | 'ACT1', language: 'EN' | 'VI') {
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  const engine = createCase02Engine(validation);
  if (!engine.ok) throw new Error('createCase02Engine failed');
  const case02Store = createCase02Store(engine.state);
  case02Store.dispatch(setCase02Language(language));
  case02Store.dispatch(selectCase02());
  if (phase === 'ACT1') case02Store.dispatch(acceptCase02());

  const bridgeStore = createStore(freshEngineForTest());
  bridgeStore.dispatch(startGame());
  bridgeStore.dispatch(selectCase('case_01_dem_xe_so'));
  bridgeStore.dispatch(acceptCase());
  bridgeStore.dispatch(setLanguage(language));

  const { channel } = createInteractionChannel(bridgeStore);
  return { case02Store, bridgeStore, channel };
}

describe('StartMenu pre-story guidance', () => {
  test('renders 2-column How-To-Play & Premise card between header and controls in EN and VI with zero buttons', () => {
    const store = createMainStore('EN');
    render(<StartMenu store={store} />);

    const card = screen.getByTestId('start-guidance-card');
    expect(card.tagName).toBe('SECTION');
    expect(within(card).queryAllByRole('button')).toHaveLength(0);

    const stage = card.parentElement!;
    const children = Array.from(stage.children);
    expect(children[0]?.className).toBe('start-menu-header');
    expect(children[1]).toBe(card);
    expect(children[2]?.className).toBe('start-menu-controls');

    expect(card.textContent).toContain(uiEn[UI_KEYS.startGuidancePlayHeading]);
    expect(card.textContent).toContain(uiEn[UI_KEYS.startGuidancePremiseHeading]);
    expect(card.textContent).toContain(uiEn[UI_KEYS.startGuidancePremise]);
    expect(card.textContent).toContain('WASD');
    expect(card.textContent).toContain(uiEn[UI_KEYS.startGuidanceMissionLabel]);

    act(() => store.dispatch(setLanguage('VI')));
    expect(card.textContent).toContain(uiVi[UI_KEYS.startGuidancePlayHeading]);
    expect(card.textContent).toContain(uiVi[UI_KEYS.startGuidancePremiseHeading]);
    expect(card.textContent).toContain(uiVi[UI_KEYS.startGuidancePremise]);
    expect(card.textContent).toContain(uiVi[UI_KEYS.startGuidanceMissionLabel]);
  });
});

describe('Briefing pre-story Step 1 & Step 2 guidance', () => {
  test('CaseBriefing places Step 1 aside above Step 2 story panel without extra buttons, headings, or data-evidence', () => {
    const store = createBriefingStore('EN');
    render(<CaseBriefing store={store} />);

    const guidance = screen.getByTestId('briefing-guidance');
    expect(guidance.tagName).toBe('ASIDE');
    expect(within(guidance).queryAllByRole('button')).toHaveLength(0);
    expect(guidance.querySelector('h1')).toBeNull();
    expect(guidance.querySelector('[data-evidence]')).toBeNull();

    const shell = guidance.parentElement!;
    expect(shell.children[0]).toBe(guidance);
    expect(shell.children[1]?.tagName).toBe('SECTION');

    expect(guidance.textContent).toContain(uiEn[UI_KEYS.briefingStep1Tag]);
    expect(guidance.textContent).toContain(uiEn[UI_KEYS.briefingGuideStep1Key]);
    expect(guidance.textContent).toContain(uiEn[UI_KEYS.briefingGuideStep3Key]);
    expect(screen.getByTestId('briefing-step-tag').textContent).toBe(uiEn[UI_KEYS.briefingStep2Tag]);

    act(() => store.dispatch(setLanguage('VI')));
    expect(guidance.textContent).toContain(uiVi[UI_KEYS.briefingStep1Tag]);
    expect(guidance.textContent).toContain(uiVi[UI_KEYS.briefingGuideStep1Key]);
    expect(guidance.textContent).toContain(uiVi[UI_KEYS.briefingGuideStep3Key]);
    expect(screen.getByTestId('briefing-step-tag').textContent).toBe(uiVi[UI_KEYS.briefingStep2Tag]);
  });

  test('Case02Briefing renders Step 1 guidance aside and Step 2 tag in EN and VI', () => {
    const { case02Store } = createCase02Setup('CASE_BRIEFING', 'EN');
    render(<Case02Briefing case02Store={case02Store} />);

    const guidance = screen.getByTestId('briefing-guidance');
    expect(guidance.tagName).toBe('ASIDE');
    expect(guidance.textContent).toContain(uiEn[UI_KEYS.briefingStep1Tag]);
    expect(screen.getByTestId('briefing-step-tag').textContent).toBe(uiEn[UI_KEYS.briefingStep2Tag]);

    act(() => case02Store.dispatch(setCase02Language('VI')));
    expect(guidance.textContent).toContain(uiVi[UI_KEYS.briefingStep1Tag]);
    expect(screen.getByTestId('briefing-step-tag').textContent).toBe(uiVi[UI_KEYS.briefingStep2Tag]);
  });
});

describe('HUD mission badge, controls hint, and room-entry guidance card', () => {
  test('Case #01 Hud renders mission badge, controls hint, and room guidance card in EN and VI', () => {
    const { store, channel } = createRoomHudSetup('EN');
    render(<Hud store={store} channel={channel} />);

    expect(screen.getByTestId('hud-mission-badge').textContent).toBe(uiEn[UI_KEYS.hudMissionBadge]);
    expect(screen.getByTestId('hud-objective').textContent).toBe(en['hud.stage.arrival.objective']);
    expect(screen.getByTestId('hud-stage').contains(screen.getByTestId('hud-mission-badge'))).toBe(true);
    expect(screen.getByTestId('hud-top-left').getAttribute('data-compact')).toBe('false');
    expect(screen.getByTestId('hud-stage-tip').textContent).toBe(uiEn[UI_KEYS.hudStageTip]);

    const hint = screen.getByTestId('hud-controls-hint');
    expect(hint.textContent).toContain('WASD');
    expect(hint.textContent).toContain(uiEn[UI_KEYS.hudControlsMove]);
    expect(hint.textContent).toContain(uiEn[UI_KEYS.hudControlsInspect]);

    const roomCard = screen.getByTestId('room-guidance-card');
    expect(roomCard.textContent).toContain(en['hud.stage.arrival.objective']);
    expect(roomCard.textContent).toContain(en['hud.stage.arrival.question']);
    expect(roomCard.textContent).toContain('WASD');
    expect(roomCard.textContent).toContain('Tab');
    expect(roomCard.textContent).toContain('Q');
    expect(roomCard.textContent).toContain('H');
    expect(screen.getByTestId('click-to-continue').textContent).toBe(uiEn[UI_KEYS.clickToContinue]);

    act(() => store.dispatch(setLanguage('VI')));
    expect(screen.getByTestId('hud-mission-badge').textContent).toBe(uiVi[UI_KEYS.hudMissionBadge]);
    expect(screen.getByTestId('hud-objective').textContent).toBe(viText['hud.stage.arrival.objective']);
    expect(screen.getByTestId('hud-stage-tip').textContent).toBe(uiVi[UI_KEYS.hudStageTip]);
    expect(hint.textContent).toContain(uiVi[UI_KEYS.hudControlsMove]);
    expect(roomCard.textContent).toContain(viText['hud.stage.arrival.objective']);
    expect(screen.getByTestId('click-to-continue').textContent).toBe(uiVi[UI_KEYS.clickToContinue]);

    act(() => {
      channel.pointerLock.request();
      channel.pointerLock.onLockChange(true);
    });
    expect(screen.queryByTestId('room-guidance-card')).toBeNull();
    expect(screen.getByTestId('hud-mission-badge')).toBeTruthy();
    expect(screen.getByTestId('hud-controls-hint')).toBeTruthy();

    act(() => channel.overlay.set('OBJ_01'));
    expect(screen.getByTestId('hud-top-left').getAttribute('data-compact')).toBe('true');
    act(() => channel.overlay.set(null));
    expect(screen.getByTestId('hud-top-left').getAttribute('data-compact')).toBe('false');
  });

  test('Case #01 Hud uses compact mode in ACT2 Deduction Board', () => {
    const store = createStore(reachAllClues());
    const { channel } = createInteractionChannel(store);
    store.dispatch(openDeductionBoard());
    store.dispatch(setLanguage('EN'));
    render(<Hud store={store} channel={channel} />);
    expect(screen.getByTestId('hud-top-left').getAttribute('data-compact')).toBe('true');
  });

  test('Case02Hud renders mission badge, stage tip, compact mode, controls hint, and room guidance card in EN and VI', () => {
    const { case02Store, bridgeStore, channel } = createCase02Setup('ACT1', 'EN');
    render(<Case02Hud case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />);

    expect(screen.getByTestId('hud-top-left').getAttribute('data-compact')).toBe('false');
    expect(screen.getByTestId('hud-mission-badge').textContent).toBe(uiEn[UI_KEYS.hudMissionBadge]);
    expect(screen.getByTestId('hud-stage-tip').textContent).toBe(uiEn[UI_KEYS.hudStageTip]);
    expect(screen.getByTestId('hud-controls-hint').textContent).toContain(uiEn[UI_KEYS.hudControlsInspect]);
    expect(screen.getByTestId('room-guidance-card').textContent).toContain(
      case02En['case02.hud.stage.investigate.objective'],
    );

    act(() => case02Store.dispatch(setCase02Language('VI')));
    expect(screen.getByTestId('hud-mission-badge').textContent).toBe(uiVi[UI_KEYS.hudMissionBadge]);
    expect(screen.getByTestId('hud-stage-tip').textContent).toBe(uiVi[UI_KEYS.hudStageTip]);
    expect(screen.getByTestId('hud-controls-hint').textContent).toContain(uiVi[UI_KEYS.hudControlsInspect]);
    expect(screen.getByTestId('room-guidance-card').textContent).toContain(
      case02Vi['case02.hud.stage.investigate.objective'],
    );
    expect(screen.getByTestId('click-to-continue').textContent).toBe(uiVi[UI_KEYS.clickToContinue]);

    act(() => channel.overlay.set('OBJ_01'));
    expect(screen.getByTestId('hud-top-left').getAttribute('data-compact')).toBe('true');
    act(() => channel.overlay.set(null));
    expect(screen.getByTestId('hud-top-left').getAttribute('data-compact')).toBe('false');

    act(() => case02Store.dispatch(openCase02Board()));
    expect(screen.getByTestId('hud-top-left').getAttribute('data-compact')).toBe('true');
  });
});
