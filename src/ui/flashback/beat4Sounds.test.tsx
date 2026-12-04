// The Beat 4 state table, sound and pressure cells (task 9.3; design "Beat 4
// states" and "Testing Strategy", DD-14, DD-16; R9.3, R9.4, R9.10, R9.12,
// R9.13, R12.4, R17.6, R18.5, R20.2, R22.14).
//
// Runs in jsdom over the real Engine store, the real Interaction_Channel, the
// real PresentationController and the real `Act3Screens`, with `FakeClock` and
// `FakeAudio`. The border and the heartbeat under pause are covered by
// investigation-room's tests; this file checks only this spec's cues and that
// this spec writes no `pressure` on pause open or close.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  advanceBeat,
  confirmRestart,
  confirmTestDeposit,
  createStore,
  getFinalChoice,
  getPhase,
  getPhoneActions,
  getRunIdentity,
  proceedFromConsequence,
  requestRestart,
  setLanguage,
  setReduceEffects,
  type Action,
  type EngineState,
  type Phase,
} from '../../engine';
import { applyAll, reachAct3, reachBeat4 } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { PressureState } from '../../interaction/presentationContract';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { SEQUENCES } from '../../presentation/sequences';
import { Act3Screens } from './Act3Screens';
import { PresentationProvider } from './hooks';

type PressureWrite = {
  readonly runId: number;
  readonly value: PressureState;
  readonly phase: Phase;
  readonly atMs: number;
};

function setUp(from: EngineState) {
  const store = createStore(from);
  const { channel, writers } = createInteractionChannel(store);
  const clock = createFakeClock();
  const audio = createFakeAudio(clock);
  const pressureWrites: PressureWrite[] = [];
  const controller = createPresentationController({
    store,
    contract: channel.presentationContract,
    pause: channel.pause,
    pressure: {
      set(runId, value) {
        pressureWrites.push({
          runId,
          value,
          phase: getPhase(store.getState()),
          atMs: clock.now(),
        });
        writers.pressure.set(runId, value);
      },
    },
    step: writers.step,
    clock,
    audio,
  });
  store.dispatch(setLanguage('EN'));
  return { store, channel, controller, clock, audio, pressureWrites };
}
type Setup = ReturnType<typeof setUp>;

/** Beat 3 reached through the play path, so the next `advanceBeat()` starts Beat 4 at t = 0. */
const BEAT3: EngineState = applyAll(reachAct3(), [confirmTestDeposit(), advanceBeat(), advanceBeat()]).state;

function enterBeat4(): Setup {
  const setup = setUp(BEAT3);
  setup.store.dispatch(advanceBeat());
  return setup;
}

function mount(setup: Setup) {
  return render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <Act3Screens />
    </PresentationProvider>,
  );
}

function remount(setup: Setup, mounted: ReturnType<typeof mount>) {
  mounted.unmount();
  expect(screen.queryByTestId('act3-screen')).toBeNull();
  return mount(setup);
}

const stepAt = (id: string): number => {
  const step = SEQUENCES.beat4.steps.find((candidate) => candidate.id === id);
  if (step === undefined) throw new Error(`no beat4 step ${id}`);
  return step.atMs;
};
const OFFICER_AT = stepAt('officer');
const FOLLOW1_AT = stepAt('follow1');
const FOLLOW2_AT = stepAt('follow2');
const CALL_AT = stepAt('call');
const SETTLED_AT = stepAt('settled');

const advance = (setup: Setup, ms: number) => act(() => setup.clock.advance(ms));
const openPause = (setup: Setup) => act(() => setup.controller.pause.open());
const closePause = (setup: Setup) => act(() => setup.controller.pause.close());
const dispatch = (setup: Setup, action: Action) => act(() => setup.store.dispatch(action));
const runIdOf = (setup: Setup) => getRunIdentity(setup.store.getState());
const pressureOf = (setup: Setup) => setup.channel.presentationContract.getPressure(runIdOf(setup));
const ringtoneOf = (setup: Setup) => {
  const handle = setup.audio.handles.find((candidate) => candidate.cue === 'ringtone');
  if (handle === undefined) throw new Error('expected ringtone handle');
  return handle;
};
const buttons = () => screen.queryAllByTestId('phone-action') as HTMLButtonElement[];
const button = (phoneAction: string) => {
  const found = buttons().find((node) => node.getAttribute('data-phone-action') === phoneAction);
  if (found === undefined) throw new Error(`no ${phoneAction} button`);
  return found;
};
const click = { detail: 1 } as const;

describe('Beat 4 state running: sounds and pressure (R9.3, R9.4)', () => {
  test('turns pressure on at enter, plays ping+vibrate per officer message and starts ringtone at call', () => {
    const setup = enterBeat4();
    mount(setup);

    // At `enter` (0 ms): pressure is on, no sound has started yet.
    expect(pressureOf(setup)).toEqual({ on: true, periodMs: 450 });
    expect(setup.audio.calls).toEqual([]);

    // Officer message 1 -> ping + vibrate.
    advance(setup, OFFICER_AT);
    expect(screen.getAllByTestId('beat4-message')).toHaveLength(1);
    expect(setup.audio.calls.map((c) => `${c.op}:${c.cue}@${c.atMs}`)).toEqual([
      `play:messagePing@${OFFICER_AT}`,
      `play:phoneVibrate@${OFFICER_AT}`,
    ]);

    // Follow-up 1 -> ping + vibrate.
    advance(setup, FOLLOW1_AT - OFFICER_AT);
    expect(screen.getAllByTestId('beat4-message')).toHaveLength(2);
    expect(setup.audio.handles.map((h) => h.cue)).toEqual([
      'messagePing',
      'phoneVibrate',
      'messagePing',
      'phoneVibrate',
    ]);

    // Follow-up 2 -> ping + vibrate.
    advance(setup, FOLLOW2_AT - FOLLOW1_AT);
    expect(screen.getAllByTestId('beat4-message')).toHaveLength(3);
    expect(screen.queryByTestId('beat4-call')).toBeNull();
    expect(setup.audio.handles.map((h) => h.cue)).toEqual([
      'messagePing',
      'phoneVibrate',
      'messagePing',
      'phoneVibrate',
      'messagePing',
      'phoneVibrate',
    ]);

    // Minh's incoming call -> ringtone loop starts.
    advance(setup, CALL_AT - FOLLOW2_AT);
    expect(screen.getByTestId('beat4-call')).toBeTruthy();
    const ringtone = ringtoneOf(setup);
    expect(ringtone.loop).toBe(true);
    expect(ringtone.state).toBe('playing');
    expect(ringtone.positionMs).toBe(0);
    expect(setup.audio.calls.filter((c) => c.op === 'play')).toHaveLength(7);
    expect(pressureOf(setup)).toEqual({ on: true, periodMs: 450 });
    expect(setup.pressureWrites).toHaveLength(1);
    setup.controller.dispose();
  });

  test('Pause opens then closes while running: holds all Beat 4 sounds including ringtone, writes no pressure', () => {
    const setup = enterBeat4();
    mount(setup);
    // Advance past `call` (5400 ms) so pings, vibrations and ringtone are all live.
    advance(setup, CALL_AT + 300);
    const ringtone = ringtoneOf(setup);
    expect(ringtone.state).toBe('playing');
    expect(ringtone.positionMs).toBe(300);
    const positions = setup.audio.handles.map((h) => h.positionMs);
    const pressureWritesBefore = setup.pressureWrites.length;
    const playsBefore = setup.audio.calls.filter((c) => c.op === 'play').length;

    openPause(setup);
    expect(setup.audio.handles.every((h) => h.state === 'paused')).toBe(true);
    expect(setup.pressureWrites).toHaveLength(pressureWritesBefore);
    expect(pressureOf(setup)).toEqual({ on: true, periodMs: 450 });

    advance(setup, 20_000);
    expect(setup.audio.handles.map((h) => h.positionMs)).toEqual(positions);
    expect(setup.audio.calls.filter((c) => c.op === 'play')).toHaveLength(playsBefore);

    closePause(setup);
    expect(setup.audio.handles.every((h) => h.state === 'playing')).toBe(true);
    expect(setup.audio.calls.filter((c) => c.op === 'play')).toHaveLength(playsBefore);
    expect(setup.pressureWrites).toHaveLength(pressureWritesBefore);
    expect(pressureOf(setup)).toEqual({ on: true, periodMs: 450 });

    advance(setup, SETTLED_AT - (CALL_AT + 300));
    expect(ringtone.positionMs).toBe(SETTLED_AT - CALL_AT);
    expect(getPhoneActions(setup.store.getState())?.enabled).toBe(true);
    setup.controller.dispose();
  });

  test('remount, Language change and Reduce effects while running replay no sound and write no pressure', () => {
    const setup = enterBeat4();
    const first = mount(setup);
    advance(setup, FOLLOW1_AT + 300);
    const callsBefore = setup.audio.calls.length;
    const pressureWritesBefore = setup.pressureWrites.length;

    const second = remount(setup, first);
    dispatch(setup, setLanguage('VI'));
    dispatch(setup, setReduceEffects(true));
    dispatch(setup, setLanguage('EN'));
    dispatch(setup, setReduceEffects(false));

    expect(setup.audio.calls).toHaveLength(callsBefore);
    expect(setup.pressureWrites).toHaveLength(pressureWritesBefore);
    expect(setup.audio.handles.every((h) => h.state === 'playing')).toBe(true);
    second.unmount();
    setup.controller.dispose();
  });

  test('Restart confirmed from Pause_Menu while running stops every handle and writes no pressure', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, CALL_AT + 200);
    openPause(setup);
    expect(ringtoneOf(setup).state).toBe('paused');
    const pressureWritesBefore = setup.pressureWrites.length;
    const resumesBefore = setup.audio.calls.filter((c) => c.op === 'resume').length;

    dispatch(setup, requestRestart());
    dispatch(setup, confirmRestart());

    expect(setup.audio.handles.every((h) => h.state === 'stopped')).toBe(true);
    expect(setup.audio.calls.filter((c) => c.op === 'resume')).toHaveLength(resumesBefore);
    expect(pressureOf(setup)).toEqual({ on: false });
    expect(setup.pressureWrites).toHaveLength(pressureWritesBefore);

    const callsAfterRestart = setup.audio.calls.length;
    closePause(setup);
    advance(setup, 600_000);
    expect(setup.audio.calls).toHaveLength(callsAfterRestart);
    expect(setup.pressureWrites).toHaveLength(pressureWritesBefore);
    setup.controller.dispose();
  });
});

describe('Beat 4 state done: sounds and pressure (R9.10, R9.12, R9.13, R12.4)', () => {
  test('ringtone continues at a fixed rhythm after settled and no new cue starts', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED_AT);
    for (const node of buttons()) expect(node.disabled).toBe(false);

    const ringtone = ringtoneOf(setup);
    const playsAtSettled = setup.audio.calls.filter((c) => c.op === 'play').length;
    expect(playsAtSettled).toBe(7);
    expect(ringtone.state).toBe('playing');
    expect(ringtone.positionMs).toBe(SETTLED_AT - CALL_AT);
    expect(pressureOf(setup)).toEqual({ on: true, periodMs: 450 });

    advance(setup, 60_000);
    expect(ringtone.state).toBe('playing');
    expect(ringtone.positionMs).toBe(SETTLED_AT - CALL_AT + 60_000);
    expect(setup.audio.calls.filter((c) => c.op === 'play')).toHaveLength(playsAtSettled);
    expect(setup.pressureWrites).toHaveLength(1);
    setup.controller.dispose();
  });

  test('Pause opens then closes while done: holds the ringtone at its positionMs, resumes it, writes no pressure', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED_AT + 500);
    const ringtone = ringtoneOf(setup);
    expect(ringtone.positionMs).toBe(SETTLED_AT - CALL_AT + 500);
    const pressureWritesBefore = setup.pressureWrites.length;
    const playsBefore = setup.audio.calls.filter((c) => c.op === 'play').length;

    openPause(setup);
    expect(ringtone.state).toBe('paused');
    expect(ringtone.positionMs).toBe(SETTLED_AT - CALL_AT + 500);
    expect(setup.pressureWrites).toHaveLength(pressureWritesBefore);
    expect(pressureOf(setup)).toEqual({ on: true, periodMs: 450 });

    advance(setup, 30_000);
    expect(ringtone.positionMs).toBe(SETTLED_AT - CALL_AT + 500);

    closePause(setup);
    expect(ringtone.state).toBe('playing');
    expect(ringtone.positionMs).toBe(SETTLED_AT - CALL_AT + 500);
    expect(setup.audio.calls.filter((c) => c.op === 'play')).toHaveLength(playsBefore);
    expect(setup.pressureWrites).toHaveLength(pressureWritesBefore);
    expect(pressureOf(setup)).toEqual({ on: true, periodMs: 450 });

    advance(setup, 400);
    expect(ringtone.positionMs).toBe(SETTLED_AT - CALL_AT + 900);
    setup.controller.dispose();
  });

  test('remount, Language change and Reduce effects while done replay no sound and keep ringtone running', () => {
    const setup = enterBeat4();
    const first = mount(setup);
    advance(setup, SETTLED_AT + 200);
    const ringtone = ringtoneOf(setup);
    const callsBefore = setup.audio.calls.length;
    const pressureWritesBefore = setup.pressureWrites.length;

    const second = remount(setup, first);
    dispatch(setup, setLanguage('VI'));
    dispatch(setup, setReduceEffects(true));
    dispatch(setup, setLanguage('EN'));
    dispatch(setup, setReduceEffects(false));

    expect(setup.audio.calls).toHaveLength(callsBefore);
    expect(setup.pressureWrites).toHaveLength(pressureWritesBefore);
    expect(ringtone.state).toBe('playing');
    advance(setup, 300);
    expect(ringtone.positionMs).toBe(SETTLED_AT - CALL_AT + 500);
    second.unmount();
    setup.controller.dispose();
  });

  test('mounted over an already-presented Beat 4 plays no sound and holds pressure on', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    expect(setup.audio.calls).toEqual([]);
    expect(pressureOf(setup)).toEqual({ on: true, periodMs: 450 });
    expect(setup.pressureWrites).toHaveLength(1);

    openPause(setup);
    advance(setup, 5000);
    closePause(setup);
    expect(setup.audio.calls).toEqual([]);
    expect(setup.pressureWrites).toHaveLength(1);
    setup.controller.dispose();
  });

  test('Restart confirmed from Pause_Menu while done stops the held ringtone instead of resuming it', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED_AT + 1000);
    const ringtone = ringtoneOf(setup);
    openPause(setup);
    expect(ringtone.state).toBe('paused');
    const resumesBefore = setup.audio.calls.filter((c) => c.op === 'resume').length;
    const pressureWritesBefore = setup.pressureWrites.length;

    dispatch(setup, requestRestart());
    dispatch(setup, confirmRestart());

    expect(setup.audio.handles.every((h) => h.state === 'stopped')).toBe(true);
    expect(setup.audio.calls.filter((c) => c.op === 'resume')).toHaveLength(resumesBefore);
    expect(pressureOf(setup)).toEqual({ on: false });
    expect(setup.pressureWrites).toHaveLength(pressureWritesBefore);

    const callsAfterRestart = setup.audio.calls.length;
    closePause(setup);
    advance(setup, 600_000);
    expect(setup.audio.calls).toHaveLength(callsAfterRestart);
    expect(setup.pressureWrites).toHaveLength(pressureWritesBefore);
    setup.controller.dispose();
  });
});

describe('Beat 4 state chosen: sounds and pressure (R9.3, R9.4, R17.1)', () => {
  test.each(['TRANSFER', 'DECLINE', 'ANSWER'] as const)(
    'clicking %s stops the ringtone and sets pressure off synchronously inside the choose dispatch',
    (phoneAction) => {
      const setup = enterBeat4();
      mount(setup);
      advance(setup, SETTLED_AT + 1000);
      const ringtone = ringtoneOf(setup);
      expect(ringtone.state).toBe('playing');
      expect(pressureOf(setup)).toEqual({ on: true, periodMs: 450 });

      const observedInDispatch: { ringtoneState: string; pressureOn: boolean }[] = [];
      const unsub = setup.store.subscribe(() => {
        if (getFinalChoice(setup.store.getState()) !== null) {
          observedInDispatch.push({
            ringtoneState: ringtone.state,
            pressureOn: pressureOf(setup).on,
          });
        }
      });

      fireEvent.click(button(phoneAction), click);
      unsub();

      expect(observedInDispatch).toEqual([{ ringtoneState: 'stopped', pressureOn: false }]);
      expect(screen.getByTestId('consequence-screen')).toBeTruthy();
      expect(ringtone.state).toBe('stopped');
      expect(pressureOf(setup)).toEqual({ on: false });
      expect(setup.pressureWrites.map((w) => w.value)).toEqual([
        { on: true, periodMs: 450 },
        { on: false },
      ]);
      expect(setup.pressureWrites.every((w) => w.phase === 'ACT3')).toBe(true);
      setup.controller.dispose();
    },
  );

  test('Pause, remount, Language change, proceedFromConsequence and Restart after choosing replay no Beat 4 sound', () => {
    const setup = enterBeat4();
    const first = mount(setup);
    advance(setup, SETTLED_AT + 500);
    const ringtone = ringtoneOf(setup);
    fireEvent.click(button('ANSWER'), click);
    expect(ringtone.state).toBe('stopped');
    const ringtoneCallsAtChoose = setup.audio.calls.filter((c) => c.handleId === ringtone.id).length;
    const pressureWritesAtChoose = setup.pressureWrites.length;

    // Pause/resume during Consequence touches neither ringtone nor pressure.
    openPause(setup);
    advance(setup, 5000);
    closePause(setup);

    // Remount and Language change replay nothing.
    const second = remount(setup, first);
    dispatch(setup, setLanguage('VI'));
    expect(setup.audio.calls.filter((c) => c.handleId === ringtone.id)).toHaveLength(ringtoneCallsAtChoose);
    expect(setup.pressureWrites).toHaveLength(pressureWritesAtChoose);

    // Proceeding to ACT4 writes no pressure and leaves it off.
    advance(setup, 2000);
    dispatch(setup, proceedFromConsequence());
    expect(getPhase(setup.store.getState())).toBe('ACT4');
    expect(pressureOf(setup)).toEqual({ on: false });
    expect(setup.pressureWrites).toHaveLength(pressureWritesAtChoose);
    expect(setup.audio.calls.filter((c) => c.handleId === ringtone.id)).toHaveLength(ringtoneCallsAtChoose);

    second.unmount();
    setup.controller.dispose();
  });

  test('Restart confirmed from Pause_Menu while chosen stops every handle once and plays nothing afterwards', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED_AT + 500);
    fireEvent.click(button('DECLINE'), click);
    const pressureWritesBefore = setup.pressureWrites.length;

    openPause(setup);
    dispatch(setup, requestRestart());
    dispatch(setup, confirmRestart());

    expect(setup.audio.handles.every((h) => h.state === 'stopped')).toBe(true);
    for (const handle of setup.audio.handles) {
      expect(setup.audio.calls.filter((c) => c.handleId === handle.id && c.op === 'stop')).toHaveLength(1);
    }
    expect(setup.pressureWrites).toHaveLength(pressureWritesBefore);
    const callsAfterRestart = setup.audio.calls.length;
    advance(setup, 600_000);
    expect(setup.audio.calls).toHaveLength(callsAfterRestart);
    setup.controller.dispose();
  });
});
