// The browser presentation ports and controller factory (rewind-and-debrief/6.1,
// rewind-and-debrief/10.1; design "`src/app`", "Ports (`ports.ts`)",
// "Residual risks" — Fake clock in the browser).
//
// `createBrowserClock()` reads `performance.now`, `setTimeout` and
// `clearTimeout` from `globalThis` at call time, never at module import time, so
// Playwright's `page.clock` and Vitest fake timers intercept every read and
// timer.
//
// `createPresentation()` passes the four Presentation_Contract handles and the
// Web Audio `AudioPort` (defaulting to `createWebAudioPort({ clock })`) to
// `createPresentationController`. Nothing here holds or calls `ContractReset`,
// which stays inside `createInteractionChannel`.
import type { EngineStore } from '../engine';
import type { ContractWriters, InteractionChannel } from '../interaction/channel';
import { createPresentationController, type PresentationController } from '../presentation/controller';
import type { AudioPort, Clock, TimerHandle } from '../presentation/ports';
import { createWebAudioPort, type WebAudioPort } from './webAudioPort';

/**
 * Browser `Clock` port for `src/presentation`. Resolves `performance.now`,
 * `setTimeout` and `clearTimeout` on `globalThis` at every call so runtime
 * clock fakes (Playwright `page.clock`, Vitest fake timers) take effect.
 */
export function createBrowserClock(): Clock {
  return {
    now(): number {
      return globalThis.performance.now();
    },
    setTimer(delayMs: number, cb: () => void): TimerHandle {
      let active = true;
      const id = globalThis.setTimeout(() => {
        if (!active) return;
        active = false;
        cb();
      }, delayMs);
      return {
        cancel(): void {
          if (!active) return;
          active = false;
          globalThis.clearTimeout(id);
        },
      };
    },
  };
}

export type CreatePresentationArgs = {
  readonly store: EngineStore;
  readonly channel: InteractionChannel;
  readonly writers: ContractWriters;
  /** Optional clock override; defaults to `createBrowserClock()`. */
  readonly clock?: Clock;
  /** Optional audio override; defaults to `createWebAudioPort({ clock })`. */
  readonly audio?: AudioPort;
};

/**
 * Builds the single `PresentationController` for the Composition_Root.
 * Receives the channel's read contract, shared `pause` handle, and `writers`
 * (`pressure`, `step`); never touches `ContractReset`.
 */
export function createPresentation({
  store,
  channel,
  writers,
  clock = createBrowserClock(),
  audio,
}: CreatePresentationArgs): PresentationController {
  let ownedAudio: WebAudioPort | null = null;
  let resolvedAudio: AudioPort;
  if (audio === undefined) {
    ownedAudio = createWebAudioPort({ clock });
    resolvedAudio = ownedAudio;
  } else {
    resolvedAudio = audio;
  }

  const controller = createPresentationController({
    store,
    contract: channel.presentationContract,
    pause: channel.pause,
    pressure: writers.pressure,
    step: writers.step,
    clock,
    audio: resolvedAudio,
  });

  if (ownedAudio === null) return controller;
  const webAudio = ownedAudio;
  return {
    choiceGate: controller.choiceGate,
    presentationClock: controller.presentationClock,
    pause: controller.pause,
    dispose() {
      controller.dispose();
      webAudio.dispose();
    },
  };
}
