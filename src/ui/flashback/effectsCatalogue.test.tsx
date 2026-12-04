// Effect catalogue integration test with real World and UI variants (rewind-and-debrief/12.5;
// R18.1, R18.2, R18.3, R18.4, R18.5, R18.7, R19.2).
// Exercises every effect in `src/presentation/effects.ts` against the real timing
// helpers and React components from tasks 11.1-11.3 and 12.1-12.4.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { createStore, pressReconstruct, setReduceEffects } from '../../engine';
import { reachAllSolved } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { SequenceKind } from '../../interaction/presentationContract';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import {
  EFFECTS,
  EFFECT_IDS,
  maxFlashesInAnyOneSecond,
  variantOf,
  type EffectId,
} from '../../presentation/effects';
import { spinClockLabel } from '../../presentation/rewindClock';
import { SEQUENCE_KIND_ORDER, SEQUENCES } from '../../presentation/sequences';
import {
  BEAT3_SHAKE_DURATION_MS,
  BEAT3_SHAKE_END_MS,
  BEAT3_SHAKE_START_MS,
  ZERO_SHAKE,
  beat3ShakeAt,
} from '../../world/flashback/cameraRigMath';
import {
  FROZEN_AT_MS,
  MIN_REDUCED_LIGHT_FADE_MS,
  RELIGHT_AT_MS,
  flashbackLightStateFor,
  lightFadeDurationMs,
} from '../../world/flashback/lightModes';
import {
  PHONE_VIBRATION_STARTS,
  PHONE_VIBRATION_WINDOW_MS,
  ZERO_PHONE_OFFSET,
  phoneOffsetAt,
} from '../../world/flashback/phoneVibrationMath';
import { Act3Screens } from './Act3Screens';
import { BEAT1_EFFECT_Z_INDEX, BEAT1_TEXT_Z_INDEX, GREEN_TINT_MIN_MS } from './GreenFlash';
import { PresentationProvider } from './hooks';
import { ARRIVAL_MOTION_MS } from './MessageArrival';

afterEach(() => {
  cleanup();
});

function stepAtMs(kind: SequenceKind, stepId: string): number {
  const step = SEQUENCES[kind].steps.find((entry) => entry.id === stepId);
  if (step === undefined) throw new Error(`Missing step ${kind}.${stepId}`);
  return step.atMs;
}

function mountAct3(reduceEffects: boolean) {
  const store = createStore(reachAllSolved());
  store.dispatch(setReduceEffects(reduceEffects));
  const { channel, writers } = createInteractionChannel(store);
  const clock = createFakeClock();
  const audio = createFakeAudio(clock);
  const controller = createPresentationController({
    store,
    contract: channel.presentationContract,
    pause: channel.pause,
    pressure: writers.pressure,
    step: writers.step,
    clock,
    audio,
  });
  const view = render(
    <PresentationProvider controller={controller} store={store} contract={channel.presentationContract}>
      <Act3Screens />
    </PresentationProvider>,
  );
  act(() => {
    store.dispatch(pressReconstruct());
  });
  return { store, channel, writers, clock, audio, controller, view };
}

describe('effect catalogue with real World and UI variants (12.5)', () => {
  test('every catalogue effect has a real consumer and shares one trigger schedule across full and reduced variants (R18.1)', () => {
    const coveredEffects: readonly EffectId[] = [
      'rewindLightCut',
      'vhsNoise',
      'spinClock',
      'beat1Flash',
      'beat3Shake',
      'phoneVibration',
      'messageArrival',
      'consequenceScene',
    ];
    expect([...EFFECT_IDS].sort()).toEqual([...coveredEffects].sort());

    // World triggers read from SEQUENCES match the catalogue triggers for both variants.
    expect(RELIGHT_AT_MS).toBe(stepAtMs('rewind', 'relight'));
    expect(FROZEN_AT_MS).toBe(stepAtMs('beat3', 'frozen'));
    expect(BEAT3_SHAKE_START_MS).toBe(stepAtMs('beat3', 'frozen'));
    for (const trigger of EFFECTS.phoneVibration.triggers) {
      expect(PHONE_VIBRATION_STARTS[trigger.kind]).toContain(stepAtMs(trigger.kind, trigger.step));
    }

    // UI triggers: play an entire ACT3 run with Reduce effects off and on, checking each effect's start step.
    for (const reduce of [false, true]) {
      const h = mountAct3(reduce);

      // spinClock starts at rewind.cut (0 ms); vhsNoise starts at rewind.noise (300 ms), not before.
      expect(screen.getByTestId('spin-clock').textContent).toBe('23:40');
      expect(screen.getByTestId('spin-clock').getAttribute('data-variant')).toBe(reduce ? 'reduced' : 'full');
      expect(screen.queryByTestId('vhs-noise')).toBeNull();

      act(() => h.clock.advance(stepAtMs('rewind', 'noise') - 1));
      expect(screen.queryByTestId('vhs-noise')).toBeNull();
      act(() => h.clock.advance(1));
      expect(screen.getByTestId('vhs-noise').getAttribute('data-variant')).toBe(reduce ? 'still' : 'full');

      // Finish rewind -> Beat 1; beat1Flash starts at beat1Result.result (0 ms after Confirm).
      act(() => h.clock.advance(4000));
      expect(screen.queryByTestId('vhs-noise')).toBeNull();
      expect(screen.queryByTestId('green-flash')).toBeNull();
      act(() => {
        fireEvent.click(screen.getByTestId('beat1-confirm'), { detail: 1 });
      });
      expect(screen.getByTestId('green-flash').getAttribute('data-variant')).toBe(reduce ? 'tint' : 'flash');
      expect(screen.getByTestId('fireworks').getAttribute('data-variant')).toBe(reduce ? 'still' : 'burst');

      // Advance to Beat 2: messageArrival triggers at g1..g4 (400, 1400, 2400, 3400 ms).
      act(() => h.clock.advance(stepAtMs('beat1Result', 'explanation')));
      act(() => {
        fireEvent.click(screen.getByTestId('continue'), { detail: 1 });
      });
      expect(screen.queryAllByTestId('beat2-message')).toHaveLength(0);
      const beat2Offsets = [400, 1000, 1000, 1000];
      for (let i = 0; i < beat2Offsets.length; i += 1) {
        act(() => h.clock.advance(beat2Offsets[i]));
        const items = screen.getAllByTestId('beat2-message');
        expect(items).toHaveLength(i + 1);
        expect(items[i].getAttribute('data-arrival')).toBe('active');
        expect(items[i].getAttribute('data-variant')).toBe(reduce ? 'still' : 'full');
      }

      // Advance to Beat 3: beat3Shake triggers at beat3.frozen (2200 ms).
      act(() => h.clock.advance(1000));
      act(() => {
        fireEvent.click(screen.getByTestId('continue'), { detail: 1 });
      });
      act(() => h.clock.advance(stepAtMs('beat3', 'frozen') - 1));
      expect(screen.queryByTestId('beat3-balance')).toBeNull();
      act(() => h.clock.advance(1));
      const balance = screen.getByTestId('beat3-balance');
      if (reduce) {
        expect(balance.getAttribute('data-arrival')).toBe('active');
        expect(balance.getAttribute('data-variant')).toBe('still');
      } else {
        expect(beat3ShakeAt('beat3', stepAtMs('beat3', 'frozen'), false).active).toBe(true);
      }

      // Advance to Beat 4: messageArrival triggers at officer (600), follow1 (2200), follow2 (3800).
      act(() => h.clock.advance(3000));
      act(() => {
        fireEvent.click(screen.getByTestId('continue'), { detail: 1 });
      });
      const beat4Deltas = [600, 1600, 1600];
      for (let i = 0; i < beat4Deltas.length; i += 1) {
        act(() => h.clock.advance(beat4Deltas[i]));
        const msgs = screen.getAllByTestId('beat4-message');
        expect(msgs).toHaveLength(i + 1);
        expect(msgs[i].getAttribute('data-arrival')).toBe('active');
        expect(msgs[i].getAttribute('data-variant')).toBe(reduce ? 'still' : 'full');
      }

      // Settle Beat 4 and choose ANSWER -> consequenceScene starts at consequence.scene (0 ms).
      act(() => h.clock.advance(2200));
      const answerBtn = screen
        .getAllByTestId('phone-action')
        .find((el) => el.getAttribute('data-phone-action') === 'ANSWER')!;
      act(() => {
        fireEvent.click(answerBtn, { detail: 1 });
      });
      const scene = screen.getByTestId('consequence-scene');
      expect(scene.getAttribute('data-outcome')).toBe('best');
      expect(scene.getAttribute('data-variant')).toBe(reduce ? 'still' : 'full');

      h.controller.dispose();
      cleanup();
    }
  });

  test('reduced light fades and Beat 1 green tint last at least 500 ms (R18.2, R18.3)', () => {
    const fullLightMs = lightFadeDurationMs(false);
    const reducedLightMs = lightFadeDurationMs(true);
    expect(fullLightMs).toBe(0);
    expect(reducedLightMs).toBe(variantOf('rewindLightCut', true).fadeMs);
    expect(reducedLightMs).toBeGreaterThanOrEqual(MIN_REDUCED_LIGHT_FADE_MS);
    expect(reducedLightMs).toBeGreaterThanOrEqual(500);

    // Both Flashback transitions (`rewind.relight` and `beat3.frozen`) are still mid-fade at 250 ms and finish at `reducedLightMs`.
    expect(flashbackLightStateFor('warmDim', 'rewind', RELIGHT_AT_MS, true).progress).toBe(0);
    expect(flashbackLightStateFor('warmDim', 'rewind', RELIGHT_AT_MS + 250, true).progress).toBeGreaterThan(0);
    expect(flashbackLightStateFor('warmDim', 'rewind', RELIGHT_AT_MS + 250, true).progress).toBeLessThan(1);
    expect(flashbackLightStateFor('warmDim', 'rewind', RELIGHT_AT_MS + reducedLightMs, true).progress).toBe(1);

    expect(flashbackLightStateFor('coldRed', 'beat3', FROZEN_AT_MS, true).progress).toBe(0);
    expect(flashbackLightStateFor('coldRed', 'beat3', FROZEN_AT_MS + 250, true).progress).toBeGreaterThan(0);
    expect(flashbackLightStateFor('coldRed', 'beat3', FROZEN_AT_MS + 250, true).progress).toBeLessThan(1);
    expect(flashbackLightStateFor('coldRed', 'beat3', FROZEN_AT_MS + reducedLightMs, true).progress).toBe(1);

    // Beat 1 green tint duration in catalogue, constant, and live rendered DOM element >= 500 ms.
    expect(GREEN_TINT_MIN_MS).toBeGreaterThanOrEqual(500);
    expect(variantOf('beat1Flash', true).fadeMs ?? 0).toBeGreaterThanOrEqual(500);
    expect(ARRIVAL_MOTION_MS).toBeGreaterThan(0);

    const h = mountAct3(true);
    act(() => h.clock.advance(4000));
    act(() => {
      fireEvent.click(screen.getByTestId('beat1-confirm'), { detail: 1 });
    });
    const tint = screen.getByTestId('green-flash');
    expect(tint.getAttribute('data-variant')).toBe('tint');
    expect(Number(tint.getAttribute('data-duration-ms'))).toBeGreaterThanOrEqual(500);
    expect(Number.parseFloat(tint.style.animationDuration)).toBeGreaterThanOrEqual(500);
    h.controller.dispose();
  });

  test('reduced spin clock changes at most three times in any one-second window (R18.2)', () => {
    const reducedStepMs = variantOf('spinClock', true).stepMs ?? 0;
    expect(reducedStepMs).toBeGreaterThanOrEqual(334);
    expect(1000 / reducedStepMs).toBeLessThanOrEqual(3);

    // Check every millisecond across the entire 4000 ms rewind sequence.
    const changeTimes: number[] = [];
    let prev = spinClockLabel(0, true);
    expect(prev).toBe('23:40');
    for (let ms = 1; ms < 3400; ms += 1) {
      const next = spinClockLabel(ms, true);
      expect(next).not.toBeNull();
      if (next !== prev) {
        changeTimes.push(ms);
        prev = next;
      }
    }
    expect(spinClockLabel(3400, true)).toBeNull();
    expect(maxFlashesInAnyOneSecond(changeTimes)).toBeLessThanOrEqual(3);

    // Verify rendered SpinClock exposes the real reduced stepMs from the catalogue.
    const h = mountAct3(true);
    const clockNode = screen.getByTestId('spin-clock');
    expect(clockNode.getAttribute('data-variant')).toBe('reduced');
    expect(Number(clockNode.getAttribute('data-step-ms'))).toBe(reducedStepMs);
    h.controller.dispose();
  });

  test('reduced camera shake and phone vibration offsets are strictly zero everywhere (R18.4)', () => {
    expect(BEAT3_SHAKE_DURATION_MS).toBeGreaterThan(0);
    expect(BEAT3_SHAKE_END_MS).toBe(BEAT3_SHAKE_START_MS + BEAT3_SHAKE_DURATION_MS);

    // Full mode shakes inside [BEAT3_SHAKE_START_MS, BEAT3_SHAKE_END_MS); reduced mode is always ZERO_SHAKE.
    expect(beat3ShakeAt('beat3', BEAT3_SHAKE_START_MS + 50, false).active).toBe(true);
    for (let ms = 0; ms <= 6000; ms += 25) {
      expect(beat3ShakeAt('beat3', ms, true)).toEqual(ZERO_SHAKE);
    }

    // Phone vibration: full mode shakes at every text-message arrival (and never at Minh's call);
    // reduced mode is always ZERO_PHONE_OFFSET.
    expect(PHONE_VIBRATION_WINDOW_MS).toBeGreaterThan(0);
    const callAtMs = stepAtMs('beat4', 'call');
    expect(phoneOffsetAt(callAtMs + 20, 'beat4', false)).toEqual(ZERO_PHONE_OFFSET);

    for (const kind of SEQUENCE_KIND_ORDER) {
      for (const start of PHONE_VIBRATION_STARTS[kind]) {
        expect(phoneOffsetAt(start + 20, kind, false).active).toBe(true);
      }
      for (let ms = 0; ms <= 6500; ms += 25) {
        expect(phoneOffsetAt(ms, kind, true)).toEqual(ZERO_PHONE_OFFSET);
      }
    }
  });

  test('with the real step offsets of sequences.ts, no one-second window holds more than three flash times (R18.7)', () => {
    // 1. Within each sequence kind, combining every effect triggered in that sequence.
    for (const kind of SEQUENCE_KIND_ORDER) {
      const sequenceFlashes: number[] = [];
      for (const id of EFFECT_IDS) {
        const effect = EFFECTS[id];
        for (const trigger of effect.triggers) {
          if (trigger.kind !== kind) continue;
          const baseMs = stepAtMs(trigger.kind, trigger.step);
          for (const offset of effect.flashTimesMs) {
            sequenceFlashes.push(baseMs + offset);
          }
        }
      }
      expect(maxFlashesInAnyOneSecond(sequenceFlashes)).toBeLessThanOrEqual(3);
    }

    // 2. Across a back-to-back ACT3 run (immediate Confirm, Continue, and Choose with zero extra delay).
    let cursorMs = 0;
    const timelineFlashes: number[] = [];
    for (const kind of SEQUENCE_KIND_ORDER) {
      const steps = SEQUENCES[kind].steps;
      for (const id of EFFECT_IDS) {
        const effect = EFFECTS[id];
        for (const trigger of effect.triggers) {
          if (trigger.kind !== kind) continue;
          const baseMs = stepAtMs(trigger.kind, trigger.step);
          for (const offset of effect.flashTimesMs) {
            timelineFlashes.push(cursorMs + baseMs + offset);
          }
        }
      }
      const endMs = steps[steps.length - 1]?.atMs ?? 0;
      cursorMs += endMs;
    }
    expect(timelineFlashes.length).toBe(2);
    expect(maxFlashesInAnyOneSecond(timelineFlashes)).toBeLessThanOrEqual(3);
  });

  test('every effect layer has a lower stacking order than the Evidence_Text of an open panel (R19.2)', () => {
    const flashbackCss = readFileSync(resolve(__dirname, 'flashback.css'), 'utf8');
    const vhsNoiseCss = readFileSync(resolve(__dirname, 'vhsNoise.css'), 'utf8');
    const greenFlashCss = readFileSync(resolve(__dirname, 'greenFlash.css'), 'utf8');

    // Global ACT3 stacking contract in flashback.css: .act3-effect (1) < .act3-screen (2) < .act3-hud (3).
    expect(flashbackCss).toMatch(/\.act3-effect\s*\{[^}]*z-index:\s*1\b/);
    expect(flashbackCss).toMatch(/\.act3-screen\s*\{[^}]*z-index:\s*2\b/);
    expect(flashbackCss).toMatch(/\.act3-hud\s*\{[^}]*z-index:\s*3\b/);
    expect(vhsNoiseCss).toMatch(/\.vhs-noise\s*\{[^}]*z-index:\s*1\b[^}]*pointer-events:\s*none/);

    // Beat 1 stacking contract in greenFlash.css & GreenFlash.tsx: effects (0) < laptop content (1).
    expect(BEAT1_EFFECT_Z_INDEX).toBeLessThan(BEAT1_TEXT_Z_INDEX);
    expect(greenFlashCss).toMatch(/\.beat1-laptop-content\s*\{[^}]*z-index:\s*1\b/);
    expect(greenFlashCss).toMatch(/\.green-flash\s*\{[^}]*z-index:\s*0\b[^}]*pointer-events:\s*none/);
    expect(greenFlashCss).toMatch(/\.fireworks\s*\{[^}]*z-index:\s*0\b[^}]*pointer-events:\s*none/);

    // Live DOM verification across Rewind (VHS noise), Beat 1 (flash + fireworks), and Consequence (scene).
    const h = mountAct3(false);
    act(() => h.clock.advance(stepAtMs('rewind', 'noise')));
    const vhs = screen.getByTestId('vhs-noise');
    expect(vhs.classList.contains('act3-effect')).toBe(true);
    expect(vhs.getAttribute('aria-hidden')).toBe('true');
    // RewindScreen mounts no Beat panel / Evidence_Text while VHS noise runs.
    expect(screen.getByTestId('act3-root').querySelectorAll('[data-evidence]')).toHaveLength(0);

    // Beat 1 result: green-flash and fireworks sit inside isolated `.beat1-laptop` at zIndex 0 < content zIndex 1.
    act(() => h.clock.advance(4000));
    act(() => {
      fireEvent.click(screen.getByTestId('beat1-confirm'), { detail: 1 });
    });
    const flash = screen.getByTestId('green-flash');
    const fireworks = screen.getByTestId('fireworks');
    const content = screen.getByTestId('beat1-laptop-content');
    const evidenceInBeat1 = screen.getByTestId('beat-panel').querySelectorAll('[data-evidence]');
    expect(evidenceInBeat1.length).toBeGreaterThanOrEqual(4);
    expect(Number(flash.style.zIndex)).toBe(BEAT1_EFFECT_Z_INDEX);
    expect(Number(fireworks.style.zIndex)).toBe(BEAT1_EFFECT_Z_INDEX);
    expect(Number(content.style.zIndex)).toBe(BEAT1_TEXT_Z_INDEX);
    expect(Number(flash.style.zIndex)).toBeLessThan(Number(content.style.zIndex));
    expect(Number(fireworks.style.zIndex)).toBeLessThan(Number(content.style.zIndex));
    for (const ev of evidenceInBeat1) {
      expect(flash.contains(ev)).toBe(false);
      expect(fireworks.contains(ev)).toBe(false);
    }

    // Consequence scene: decorative illustration sits alongside caption in flow, never overlaying Evidence_Text.
    act(() => h.clock.advance(900));
    act(() => fireEvent.click(screen.getByTestId('continue'), { detail: 1 }));
    act(() => h.clock.advance(4400));
    act(() => fireEvent.click(screen.getByTestId('continue'), { detail: 1 }));
    act(() => h.clock.advance(5200));
    act(() => fireEvent.click(screen.getByTestId('continue'), { detail: 1 }));
    act(() => h.clock.advance(6000));
    const answerBtn = screen
      .getAllByTestId('phone-action')
      .find((el) => el.getAttribute('data-phone-action') === 'ANSWER')!;
    act(() => fireEvent.click(answerBtn, { detail: 1 }));
    const scene = screen.getByTestId('consequence-scene');
    const caption = screen.getByTestId('consequence-scene-caption');
    expect(caption.hasAttribute('data-evidence')).toBe(true);
    expect(scene.querySelector('.consequence-scene-visual')?.contains(caption)).toBe(false);

    h.controller.dispose();
  });
});
