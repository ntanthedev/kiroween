import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  confirmRestart,
  createStore,
  getRunIdentity,
  requestRestart,
  setLanguage,
  setReduceEffects,
  type EngineStore,
} from '../../engine';
import { reachPhoneUnlocked } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { PressureWriter } from '../../interaction/presentationContract';
import { uiEn } from '../../locales/ui.en';
import { Phone } from '../overlays/Phone';
import { UI_KEYS } from '../uiKeys';
import { EffectLayer } from './EffectLayer';
import { FLOOD_HEARTBEAT_MS, FloodPressureSource } from './FloodPressureSource';
function setUp() {
  const store: EngineStore = createStore(reachPhoneUnlocked());
  store.dispatch(setLanguage('EN'));
  const { channel, writers } = createInteractionChannel(store);
  const runId = () => getRunIdentity(store.getState());
  const pressure = () => channel.presentationContract.getPressure(runId());
  // A writer that records each call on its way to the real handle.
  const calls: string[] = [];
  const recording: PressureWriter = {
    set(id, value) {
      calls.push(`${id}:${value.on ? `on@${value.periodMs}` : 'off'}`);
      writers.pressure.set(id, value);
    },
  };
  return { store, channel, writers, recording, calls, runId, pressure };
}
describe('FloodPressureSource (the component alone)', () => {
  test('writes nothing and renders nothing while it is not active', () => {
    const { store, recording, calls, pressure } = setUp();
    const { container } = render(<FloodPressureSource store={store} pressureWriter={recording} active={false} />);
    expect(container.innerHTML).toBe('');
    expect(calls).toEqual([]);
    expect(pressure()).toEqual({ on: false });
  });
  test('writes pressure on at the flood rhythm, tagged with the current Run, while active', () => {
    const { store, recording, calls, channel, runId, pressure } = setUp();
    render(<FloodPressureSource store={store} pressureWriter={recording} active />);
    expect(FLOOD_HEARTBEAT_MS).toBe(600);
    expect(calls).toEqual([`${runId()}:on@600`]);
    expect(pressure()).toEqual({ on: true, periodMs: 600 });
    expect(channel.presentationContract.getPressure(runId() + 1)).toEqual({ on: false });
  });
  test('writes off in the same commit when it stops being active', () => {
    const { store, recording, pressure } = setUp();
    const { rerender } = render(<FloodPressureSource store={store} pressureWriter={recording} active />);
    expect(pressure().on).toBe(true);
    rerender(<FloodPressureSource store={store} pressureWriter={recording} active={false} />);
    expect(pressure()).toEqual({ on: false });
  });
  test('writes off when it unmounts while active', () => {
    const { store, recording, pressure } = setUp();
    const { unmount } = render(<FloodPressureSource store={store} pressureWriter={recording} active />);
    unmount();
    expect(pressure()).toEqual({ on: false });
  });
  test('writes nothing when the pause opens or closes, and pressure stays on', () => {
    const { store, recording, calls, channel, pressure } = setUp();
    render(<FloodPressureSource store={store} pressureWriter={recording} active />);
    const written = calls.length;
    const before = channel.presentationContract.getSnapshot().pressure;
    act(() => channel.pause.open());
    expect(pressure().on).toBe(true);
    act(() => channel.pause.close());
    expect(pressure().on).toBe(true);
    expect(calls.length).toBe(written);
    expect(channel.presentationContract.getSnapshot().pressure).toBe(before);
  });
  test('a Reduce effects change writes nothing', () => {
    const { store, recording, calls } = setUp();
    render(<FloodPressureSource store={store} pressureWriter={recording} active />);
    const written = calls.length;
    act(() => {
      store.dispatch(setReduceEffects(true));
    });
    expect(calls.length).toBe(written);
  });
});
describe('FloodPressureSource through the phone', () => {
  const mount = () => {
    const context = setUp();
    const { store, channel, recording } = context;
    act(() => channel.overlay.set('PHONE'));
    const view = render(<Phone store={store} channel={channel} pressureWriter={recording} />);
    const row = (key: 'phoneThread1Name' | 'phoneThread2Name') => {
      if (screen.queryByTestId('phone-home') !== null) {
        fireEvent.click(screen.getByTestId('phone-app-messages'));
      }
      fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS[key]] }));
    };
    return { ...context, view, row };
  };
  test('pressure is off in the message list and in thread 1', () => {
    const { pressure, row } = mount();
    expect(pressure()).toEqual({ on: false });
    row('phoneThread1Name');
    expect(pressure()).toEqual({ on: false });
  });
  test('pressure turns on when thread 2 shows the flood and off when the thread is left', () => {
    const { pressure, row } = mount();
    row('phoneThread2Name');
    expect(pressure()).toEqual({ on: true, periodMs: 600 });
    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneBack] }));
    expect(pressure()).toEqual({ on: false });
  });
  test('pressure is off when the phone closes during the flood, and on again when thread 2 is reopened', () => {
    const { pressure, row, view, store, channel, recording } = mount();
    row('phoneThread2Name');
    expect(pressure().on).toBe(true);
    view.unmount();
    expect(pressure()).toEqual({ on: false });
    render(<Phone store={store} channel={channel} pressureWriter={recording} />);
    expect(pressure()).toEqual({ on: false });
    row('phoneThread2Name');
    expect(pressure().on).toBe(true);
  });
  test('pressure is off in the same render when Close_Verify ends the flood', () => {
    const { pressure, row } = mount();
    row('phoneThread2Name');
    fireEvent.click(screen.getByTestId('close-verify'));
    expect(pressure()).toEqual({ on: false });
  });
  test('pressure is off when the Transfer_Button ends the flood with the warning, and on when the flood returns', () => {
    const { pressure, row, store } = mount();
    row('phoneThread2Name');
    fireEvent.click(screen.getByTestId('transfer-button'));
    expect(pressure()).toEqual({ on: false });
    expect(store.getState().run.mistakenTransfer).toBe(true);
    // Back to the list and thread 2 again: the Engine floods again until the trap is resolved (R7.9).
    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneBack] }));
    row('phoneThread2Name');
    expect(pressure().on).toBe(true);
  });
  test('opening the pause over the flood changes nothing the writer wrote', () => {
    const { pressure, row, channel, calls } = mount();
    row('phoneThread2Name');
    const written = calls.length;
    act(() => channel.pause.open());
    expect(pressure()).toEqual({ on: true, periodMs: 600 });
    act(() => channel.pause.close());
    expect(pressure()).toEqual({ on: true, periodMs: 600 });
    expect(calls.length).toBe(written);
  });
  test('the red border follows the flood together with the writer', () => {
    const { store, channel, row } = mount();
    render(
      <EffectLayer
        store={store}
        channel={channel}
        audio={{ start: vi.fn(), pause: vi.fn(), resume: vi.fn(), stop: vi.fn() }}
      />,
    );
    expect(screen.queryByTestId('red-border')).toBeNull();
    row('phoneThread2Name');
    expect(screen.getByTestId('red-border')).toBeTruthy();
    fireEvent.click(screen.getByTestId('close-verify'));
    expect(screen.queryByTestId('red-border')).toBeNull();
  });
  test('a Restart confirmed during the flood leaves pressure off for the new Run', () => {
    const { pressure, row, store, runId } = mount();
    row('phoneThread2Name');
    const oldRun = runId();
    act(() => {
      store.dispatch(requestRestart());
      store.dispatch(confirmRestart());
    });
    expect(runId()).not.toBe(oldRun);
    expect(pressure()).toEqual({ on: false });
  });
});
