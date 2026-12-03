import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { case01 } from '../cases';
import { acceptCase, getPhase, selectCase, setLanguage, startGame } from '../engine';
import { App } from './App';
import { composeApp, type ComposeResult } from './compose';

// jsdom has no WebGL: the Scene is replaced by a marker. Its rendering is proven by the browser journeys.
const sceneMounts = vi.hoisted(() => ({ count: 0 }));
vi.mock('../world/Scene', async () => {
  const React = await import('react');
  return {
    Scene: () => {
      React.useEffect(() => {
        sceneMounts.count += 1;
      }, []);
      return React.createElement('div', { 'data-testid': 'scene-mock' });
    },
  };
});

function composeOk(): Extract<ComposeResult, { ok: true }> {
  const result = composeApp();
  if (!result.ok) throw new Error('compose failed');
  return result;
}

describe('App', () => {
  test('the Phase_Screens render no Canvas', () => {
    const result = composeOk();
    const { store } = result;
    render(<App result={result} />);
    expect(screen.getByTestId('start-menu')).toBeTruthy();
    expect(screen.queryByTestId('scene-mock')).toBeNull();

    act(() => store.dispatch(startGame()));
    expect(screen.getByTestId('case-select')).toBeTruthy();
    expect(screen.queryByTestId('scene-mock')).toBeNull();

    act(() => store.dispatch(selectCase('case_01_dem_xe_so')));
    expect(screen.getByTestId('case-briefing')).toBeTruthy();
    expect(screen.queryByTestId('scene-mock')).toBeNull();
  });

  test('ACT1 renders the five layers in fixed order with one Scene', () => {
    const result = composeOk();
    const { store } = result;
    store.dispatch(startGame());
    store.dispatch(selectCase('case_01_dem_xe_so'));
    render(<App result={result} />);
    act(() => store.dispatch(acceptCase()));
    expect(getPhase(store.getState())).toBe('ACT1');

    const game = screen.getByTestId('game');
    const layers = [...game.children].map((el) => el.getAttribute('data-testid'));
    expect(layers.slice(0, 5)).toEqual(['layer-canvas', 'layer-effects', 'layer-hud', 'layer-overlay', 'layer-top']);
    expect(screen.getAllByTestId('scene-mock')).toHaveLength(1);
    expect(screen.getByTestId('layer-canvas').contains(screen.getByTestId('scene-mock'))).toBe(true);
    expect(screen.getByTestId('layer-hud').contains(screen.getByTestId('hud'))).toBe(true);
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('overlay-layer'))).toBe(true);
    expect(screen.getByTestId('layer-effects').children).toHaveLength(0);
    expect([...screen.getByTestId('layer-top').children]).toEqual([screen.getByTestId('top-layer')]);
    expect(screen.getByTestId('top-layer').children).toHaveLength(0);
    // The observation marker starts at the Spawn_Point.
    expect(JSON.parse(screen.getByTestId('layer-canvas').getAttribute('data-camera') ?? '{}')).toEqual({
      x: -1.1,
      z: 2.5,
      yawDeg: 180,
    });
  });

  test('the Scene mounts once for the whole of ACT1 (StrictMode adds only its own second effect run)', () => {
    sceneMounts.count = 0;
    const result = composeOk();
    const { store } = result;
    store.dispatch(startGame());
    store.dispatch(selectCase('case_01_dem_xe_so'));
    store.dispatch(acceptCase());
    render(
      <StrictMode>
        <App result={result} />
      </StrictMode>,
    );
    expect(screen.getAllByTestId('scene-mock')).toHaveLength(1);
  });

  test('the entry flag is set when the room is shown: no Click_To_Continue and no E until PlayerRig clears it', () => {
    const result = composeOk();
    const { store, channel } = result;
    store.dispatch(startGame());
    store.dispatch(selectCase('case_01_dem_xe_so'));
    store.dispatch(setLanguage('EN'));
    store.dispatch(acceptCase());
    render(<App result={result} />);
    // The Scene is mocked, so no PlayerRig has cleared the flag yet.
    expect(channel.transitionPlaying.get()).toBe(true);
    expect(screen.queryByTestId('click-to-continue')).toBeNull();
    channel.target.set('OBJ_01');
    act(() => {
      fireEvent.keyDown(window, { code: 'KeyE' });
    });
    expect(channel.overlay.get()).toBeNull();

    // PlayerRig clears it after the first frame at the Spawn_Point.
    act(() => channel.transitionPlaying.set(false));
    expect(screen.getByTestId('click-to-continue')).toBeTruthy();
    act(() => {
      fireEvent.keyDown(window, { code: 'KeyE' });
    });
    expect(channel.overlay.get()).toBe('OBJ_01');
  });

  test('rejected Case_Data shows the error screen and creates no channel (R2.7)', () => {
    const result = composeApp({ caseData: { ...case01, phonePin: '20O9' } });
    expect(result.ok).toBe(false);
    render(<App result={result} />);
    expect(screen.getByRole('heading').textContent).toBe('Case data failed validation');
    expect(screen.queryByTestId('game')).toBeNull();
  });
});
