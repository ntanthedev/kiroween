import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { case02, validateCase02Data } from '../../cases';
import {
  createCase02Engine,
  createCase02Store,
  getCase02LifecyclePhase,
  selectCase02,
  setCase02Language,
  setCase02ReduceEffects,
  type Case02Store,
} from '../../engine/case02';
import { case02En } from '../../locales/case02.en';
import { case02Vi } from '../../locales/case02.vi';
import type { UiSound } from '../sound';
import { Case02Briefing } from './Case02Briefing';

function createBriefingStore(language: 'EN' | 'VI' = 'EN'): Case02Store {
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  const engine = createCase02Engine(validation);
  if (!engine.ok) throw new Error('createCase02Engine failed');
  const store = createCase02Store(engine.state);
  store.dispatch(setCase02Language(language));
  store.dispatch(selectCase02());
  return store;
}

describe('Case02Briefing (R4.3-R4.6, C2A/3.2)', () => {
  test('focuses Accept on mount, mounts OhioHouseMapArt, plays/stops callRingWithRain, and supports EN/VI + reduceEffects', () => {
    const store = createBriefingStore('EN');
    const sound: UiSound = {
      play: vi.fn<UiSound['play']>(),
      stopAll: vi.fn<UiSound['stopAll']>(),
    };

    const { unmount } = render(<Case02Briefing case02Store={store} sound={sound} />);
    const briefing = screen.getByTestId('case02-briefing');
    const acceptBtn = screen.getByTestId('case02-briefing-accept');
    expect(document.activeElement).toBe(acceptBtn);

    expect(briefing.textContent).toContain('20:45');
    expect(briefing.textContent).toContain('Margaret Wilson');
    expect(briefing.textContent).toContain('$48,500');
    expect(briefing.textContent).toContain('Daniel — Westbridge Support');

    const mapFig = screen.getByTestId('case02-briefing-map');
    const svg = within(mapFig).getByRole('img');
    expect(svg.getAttribute('aria-label')).toBe(case02En['case02.briefing.houseMapAlt']);

    expect(sound.play).toHaveBeenCalledWith('callRingWithRain');
    expect(sound.stopAll).not.toHaveBeenCalled();

    act(() => {
      store.dispatch(setCase02ReduceEffects(true));
      store.dispatch(setCase02Language('VI'));
    });
    expect(briefing.getAttribute('data-reduce-effects')).toBe('true');
    expect(svg.getAttribute('aria-label')).toBe(case02Vi['case02.briefing.houseMapAlt']);
    expect(briefing.textContent).toContain('48.500 USD');

    fireEvent.click(acceptBtn);
    expect(getCase02LifecyclePhase(store.getState())).toBe('ACT1');

    unmount();
    expect(sound.stopAll).toHaveBeenCalledTimes(1);
  });

  test('returns to IDLE (CASE_SELECT) via Back to Case Board click or Escape key', () => {
    const storeA = createBriefingStore('EN');
    const { unmount } = render(<Case02Briefing case02Store={storeA} />);
    fireEvent.click(screen.getByTestId('case02-briefing-back'));
    expect(getCase02LifecyclePhase(storeA.getState())).toBe('IDLE');
    unmount();

    const storeB = createBriefingStore('EN');
    render(<Case02Briefing case02Store={storeB} />);
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    expect(getCase02LifecyclePhase(storeB.getState())).toBe('IDLE');
  });
});
