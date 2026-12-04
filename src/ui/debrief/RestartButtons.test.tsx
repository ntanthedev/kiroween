import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  createStore,
  getPhase,
  restartPlayAgain,
  restartToBoard,
  setLanguage,
  type Action,
  type EngineStore,
} from '../../engine';
import { reachAct4 } from '../../engine/__fixtures__/reach';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { RestartButtons } from './RestartButtons';

/** A real store at ACT4 whose dispatches are recorded (the Language dispatch is not). */
function act4Store(): { store: EngineStore; actions: Action[] } {
  const real = createStore(reachAct4());
  const actions: Action[] = [];
  const store: EngineStore = {
    ...real,
    dispatch: (action) => {
      actions.push(action);
      real.dispatch(action);
    },
  };
  return { store, actions };
}

const BUTTONS = [
  { testId: 'restart-play-again', action: restartPlayAgain(), type: 'RESTART_PLAY_AGAIN', key: FLASHBACK_UI_KEYS.debriefPlayAgain },
  { testId: 'restart-to-board', action: restartToBoard(), type: 'RESTART_TO_BOARD', key: FLASHBACK_UI_KEYS.debriefBackToBoard },
] as const;

describe('RestartButtons', () => {
  test('renders both buttons with the EN and VI labels', () => {
    const { store } = act4Store();
    render(<RestartButtons store={store} />);
    expect(getPhase(store.getState())).toBe('ACT4');
    expect(screen.getByTestId('restart-play-again').textContent).toBe(uiEn[FLASHBACK_UI_KEYS.debriefPlayAgain]);
    expect(screen.getByTestId('restart-to-board').textContent).toBe(uiEn[FLASHBACK_UI_KEYS.debriefBackToBoard]);
    act(() => store.dispatch(setLanguage('VI')));
    expect(screen.getByTestId('restart-play-again').textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefPlayAgain]);
    expect(screen.getByTestId('restart-to-board').textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefBackToBoard]);
  });

  describe.each(BUTTONS)('$testId', ({ testId, action, type }) => {
    test('a click dispatches its Restart_Action once and no other', () => {
      const { store, actions } = act4Store();
      render(<RestartButtons store={store} />);
      fireEvent.click(screen.getByTestId(testId), { detail: 1 });
      expect(actions).toEqual([action]);
      expect(actions[0]?.type).toBe(type);
    });

    test('Enter on the focused button dispatches once, and the browser click for it is cancelled', () => {
      const { store, actions } = act4Store();
      render(<RestartButtons store={store} />);
      const button = screen.getByTestId(testId);
      button.focus();
      const notCancelled = fireEvent.keyDown(button, { key: 'Enter', code: 'Enter' });
      expect(notCancelled).toBe(false);
      expect(actions).toEqual([action]);
    });

    test('Space on the focused button dispatches once on keydown and none on keyup', () => {
      const { store, actions } = act4Store();
      render(<RestartButtons store={store} />);
      const button = screen.getByTestId(testId);
      button.focus();
      expect(fireEvent.keyDown(button, { key: ' ', code: 'Space' })).toBe(false);
      expect(fireEvent.keyUp(button, { key: ' ', code: 'Space' })).toBe(false);
      expect(actions).toEqual([action]);
    });

    test('a repeated key event dispatches nothing', () => {
      const { store, actions } = act4Store();
      render(<RestartButtons store={store} />);
      const button = screen.getByTestId(testId);
      button.focus();
      fireEvent.keyDown(button, { key: 'Enter', code: 'Enter', repeat: true });
      fireEvent.keyDown(button, { key: ' ', code: 'Space', repeat: true });
      expect(actions).toEqual([]);
    });

    test('the second click of a double click (detail 2) dispatches nothing', () => {
      const { store, actions } = act4Store();
      render(<RestartButtons store={store} />);
      const button = screen.getByTestId(testId);
      fireEvent.click(button, { detail: 2 });
      fireEvent.click(button, { detail: 3 });
      expect(actions).toEqual([]);
    });

    test('other keys dispatch nothing', () => {
      const { store, actions } = act4Store();
      render(<RestartButtons store={store} />);
      const button = screen.getByTestId(testId);
      button.focus();
      fireEvent.keyDown(button, { key: 'a', code: 'KeyA' });
      fireEvent.keyDown(button, { key: 'Tab', code: 'Tab' });
      fireEvent.keyDown(button, { key: 'Escape', code: 'Escape' });
      expect(actions).toEqual([]);
    });
  });

  test('Play again leaves ACT4 for the briefing and Back to the board for the case board', () => {
    const again = act4Store();
    const first = render(<RestartButtons store={again.store} />);
    fireEvent.click(screen.getByTestId('restart-play-again'), { detail: 1 });
    expect(getPhase(again.store.getState())).toBe('CASE_BRIEFING');
    first.unmount();

    const board = act4Store();
    render(<RestartButtons store={board.store} />);
    fireEvent.click(screen.getByTestId('restart-to-board'), { detail: 1 });
    expect(getPhase(board.store.getState())).toBe('CASE_SELECT');
  });
});