// Browser composition seam for Case #02 ACT3/ACT4 presentation & 11-cue WebAudio
// (case-02-rewind-and-notebook/9.1; design §7, R1.2, R2.3, R11.2, R17.3, R17.4).
//
// Evaluates `globalThis.performance.now`, `globalThis.setTimeout`, and
// `globalThis.clearTimeout` at call time (`createBrowserClock` from `./presentation`)
// so Playwright `page.clock` and Vitest fake timers intercept every timer, bridges
// `Case02PresentationContract` onto `case02Channel` + `case02PressureWriter`, and
// hooks `case02Channel.onRunReset` to reset contract step tags and stop all live
// Case #02 audio handles synchronously.
import {
  getCase02RunId,
  type Case02Store,
} from '../engine/case02';
import {
  createCase02PresentationContract,
  type Case02PresentationContract,
} from '../interaction/case02PresentationContract';
import type { InteractionChannel } from '../interaction/channel';
import type { PressureWriter } from '../interaction/presentationContract';
import {
  createCase02PresentationController,
  type Case02PresentationController,
  type Clock,
} from '../presentation/case02';
import {
  createCase02SoundPort,
  createCase02WorldSound,
  type Case02SoundPort,
  type Case02WorldSound,
} from './case02Sound';
import { createBrowserClock } from './presentation';
import type { AudioGate } from './sound';

export { createBrowserClock };

export type CreateCase02PresentationArgs = {
  readonly store: Case02Store;
  readonly channel: InteractionChannel;
  readonly pressureWriter: PressureWriter;
  readonly gate: AudioGate;
  /** Optional clock override; defaults to call-time `createBrowserClock()`. */
  readonly clock?: Clock;
  /** Optional sound port override; defaults to `createCase02SoundPort({ gate, clock })`. */
  readonly sound?: Case02SoundPort;
};

export type Case02PresentationWiring = {
  readonly contract: Case02PresentationContract;
  readonly presentation: Case02PresentationController;
  readonly sound: Case02SoundPort;
  readonly worldSound: Case02WorldSound;
  dispose(): void;
};

export function createCase02Presentation({
  store,
  channel,
  pressureWriter,
  gate,
  clock = createBrowserClock(),
  sound: soundOverride,
}: CreateCase02PresentationArgs): Case02PresentationWiring {
  const sound = soundOverride ?? createCase02SoundPort({ gate, clock });
  const worldSound = createCase02WorldSound(sound);

  const contractBundle = createCase02PresentationContract({
    contract: channel.presentationContract,
    pause: channel.pause,
    pressure: pressureWriter,
  });

  contractBundle.reset.resetCase02ForNewRun(getCase02RunId(store.getState()));

  const unsubReset = channel.onRunReset(() => {
    const nextRunId = getCase02RunId(store.getState());
    contractBundle.reset.resetCase02ForNewRun(nextRunId);
    sound.stopAll();
    worldSound.stopAll();
  });

  const controller = createCase02PresentationController({
    store,
    contract: contractBundle.contract,
    pause: contractBundle.pause,
    pressure: contractBundle.pressure,
    step: contractBundle.step,
    clock,
    audio: sound,
  });

  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    unsubReset();
    controller.dispose();
    sound.stopAll();
    worldSound.stopAll();
  };

  const presentation: Case02PresentationController = {
    choiceGate: controller.choiceGate,
    presentationClock: controller.presentationClock,
    pause: controller.pause,
    dispose,
  };

  return {
    contract: contractBundle.contract,
    presentation,
    sound,
    worldSound,
    dispose,
  };
}
