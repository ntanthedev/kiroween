import { describe, expect, test } from 'vitest';
import {
  reachCase02Act1,
  reachCase02Act3Beat1,
  reachCase02Act3Outcome,
  reachCase02Act4,
} from '../../engine/case02/__fixtures__/reach';
import {
  case02InterpolateLights,
  case02StudyLookFor,
  stepCase02AlertMix,
} from './case02FlashbackLook';

describe('case02FlashbackLook (case-02-rewind-and-notebook/5.2)', () => {
  test('maps ACT1 aftermath -> rewind blackout -> preCallAlert -> calm outcome & ACT4', () => {
    const act1 = case02StudyLookFor(reachCase02Act1(), null);
    expect(act1.receiptsVisible).toBe(true);
    expect(act1.lighting).toBe('aftermath');
    expect(act1.monitorTexture).toBe('desktop2045');

    const beat1State = reachCase02Act3Beat1();
    const cutLook = case02StudyLookFor(beat1State, {
      kind: 'rewind',
      index: 0,
      status: 'running',
    });
    expect(cutLook.lighting).toBe('blackout');
    expect(cutLook.receiptsVisible).toBe(false);

    const vanishLook = case02StudyLookFor(beat1State, {
      kind: 'rewind',
      index: 3,
      status: 'running',
    });
    expect(vanishLook.variant).toBe('preCall1912');
    expect(vanishLook.monitorTexture).toBe('popupAlert1912');
    expect(vanishLook.receiptsVisible).toBe(false);

    const popupOut = case02StudyLookFor(reachCase02Act3Outcome('CALL_POPUP'), null);
    expect(popupOut.targetAlertMix).toBe(1);
    expect(popupOut.monitorTexture).toBe('popupAlert1912');
    expect(popupOut.framing).toBe('outcomePopup');

    const emilyOut = case02StudyLookFor(reachCase02Act3Outcome('CALL_EMILY'), null);
    expect(emilyOut.targetAlertMix).toBe(0);
    expect(emilyOut.lighting).toBe('preCallCalm');
    expect(emilyOut.monitorTexture).toBe('calmGuide1914');
    expect(emilyOut.framing).toBe('outcomeEmily');

    const act4Look = case02StudyLookFor(reachCase02Act4(), null);
    expect(act4Look.framing).toBe('notebookDebrief');
    expect(act4Look.targetAlertMix).toBe(0);
    expect(act4Look.receiptsVisible).toBe(false);
  });

  test('interpolates 1 AmbientLight + 4 PointLights (0 SpotLights) and freezes alertMix on pause', () => {
    const beat1Look = case02StudyLookFor(reachCase02Act3Beat1(), null);
    const alertLights = case02InterpolateLights(beat1Look, 1);
    expect(alertLights.pointLightCount).toBe(4);
    expect(alertLights.spotLightCount).toBe(0);
    expect(alertLights.monitorGlow.hex).toBe('#ff3b2f');

    const calmLights = case02InterpolateLights(beat1Look, 0);
    expect(calmLights.monitorGlow.hex).toBe('#6ec4b8');

    // Reduced blackout fade at 300 ms is midway between aftermath and blackout.
    const cutLook = case02StudyLookFor(reachCase02Act3Beat1(), {
      kind: 'rewind',
      index: 0,
      status: 'running',
    });
    const midFade = case02InterpolateLights(cutLook, 1, 300, true);
    expect(midFade.ambient.intensity).toBeGreaterThan(0.05);
    expect(midFade.ambient.intensity).toBeLessThan(0.42);

    expect(stepCase02AlertMix(0.8, 0, 0.5, false, true)).toBe(0.8);
    expect(stepCase02AlertMix(1, 0, 0.85, false, false)).toBe(0);
    expect(stepCase02AlertMix(1, 0, 1.0, true, false)).toBe(0);
  });
});
