// Pure pre-call study look, `$48,500` receipt disappearance, monotonic `alertMix`
// ease-down, and 5-light (`1 AmbientLight + 4 PointLights + 0 SpotLights`) color-
// temperature interpolation for Case #02 ACT3/ACT4
// (case-02-rewind-and-notebook/5.2; design §3.2, §3.3, Property 11, R3.2, R3.4,
// R3.5, R4.2, R4.4, R10.2–R10.4, R18.2).
//
// Reads `Case02State` strictly through Selectors (`src/ui/selectors-only.test.ts`).
import {
  getCase02Act3View,
  getCase02LifecyclePhase,
  type Case02PovChoice,
  type Case02State,
} from '../../engine/case02';
import {
  effectiveCase02Step,
  type Case02StepRef,
} from '../../presentation/case02';
import type { Case02SeatFramingId, Point3 } from './case02SeatFraming';

export type Case02MonitorTextureId = 'desktop2045' | 'popupAlert1912' | 'calmGuide1914';

export type Case02LightingMode = 'aftermath' | 'blackout' | 'preCallAlert' | 'preCallCalm';

export type Case02StudyLook = {
  readonly variant: 'aftermath2045' | 'preCall1912';
  readonly lighting: Case02LightingMode;
  readonly receiptsVisible: boolean;
  readonly monitorTexture: Case02MonitorTextureId;
  readonly framing: Case02SeatFramingId;
  readonly targetAlertMix: 0 | 1;
};

export type LightSample = {
  readonly hex: string;
  readonly intensity: number;
};

export type PointLightSample = LightSample & {
  readonly position: Point3;
};

export type Case02InterpolatedStudyLights = {
  readonly ambient: LightSample;
  readonly bankersLamp: PointLightSample;
  readonly studyOverhead: PointLightSample;
  readonly monitorGlow: PointLightSample;
  readonly bayWindowRain: PointLightSample;
  readonly pointLightCount: 4;
  readonly spotLightCount: 0;
};

export const CASE02_LIGHT_POSITIONS = Object.freeze({
  bankersLamp: Object.freeze({ x: -1.42, y: 1.18, z: -2.18 }),
  studyOverhead: Object.freeze({ x: 0.0, y: 2.88, z: -0.35 }),
  monitorGlow: Object.freeze({ x: -0.15, y: 1.08, z: -1.92 }),
  bayWindowRain: Object.freeze({ x: 0.0, y: 1.75, z: -3.95 }),
});

type ModePreset = {
  readonly ambient: LightSample;
  readonly bankersLamp: LightSample;
  readonly studyOverhead: LightSample;
  readonly monitorGlow: LightSample;
  readonly bayWindowRain: LightSample;
};

/** Exact color-temperature presets from design §3.3. */
export const CASE02_LIGHTING_PRESETS: Readonly<Record<Case02LightingMode, ModePreset>> =
  Object.freeze({
    aftermath: {
      ambient: { hex: '#2a2420', intensity: 0.42 },
      bankersLamp: { hex: '#ffd28a', intensity: 1.15 },
      studyOverhead: { hex: '#e6c9a2', intensity: 0.72 },
      monitorGlow: { hex: '#5a7fa8', intensity: 0.48 },
      bayWindowRain: { hex: '#4c688a', intensity: 0.55 },
    },
    blackout: {
      ambient: { hex: '#060709', intensity: 0.05 },
      bankersLamp: { hex: '#000000', intensity: 0.0 },
      studyOverhead: { hex: '#000000', intensity: 0.0 },
      monitorGlow: { hex: '#180808', intensity: 0.08 },
      bayWindowRain: { hex: '#1a2636', intensity: 0.14 },
    },
    preCallAlert: {
      ambient: { hex: '#241718', intensity: 0.36 },
      bankersLamp: { hex: '#ffca7a', intensity: 0.92 },
      studyOverhead: { hex: '#c99b78', intensity: 0.44 },
      monitorGlow: { hex: '#ff3b2f', intensity: 1.35 },
      bayWindowRain: { hex: '#466384', intensity: 0.62 },
    },
    preCallCalm: {
      ambient: { hex: '#232b30', intensity: 0.46 },
      bankersLamp: { hex: '#ffd89a', intensity: 1.18 },
      studyOverhead: { hex: '#dfd0b8', intensity: 0.68 },
      monitorGlow: { hex: '#6ec4b8', intensity: 0.62 },
      bayWindowRain: { hex: '#58789c', intensity: 0.58 },
    },
  });

function outcomeFramingFor(choice: Case02PovChoice | null): Case02SeatFramingId {
  switch (choice) {
    case 'CALL_POPUP':
      return 'outcomePopup';
    case 'BOOKMARKED_SUPPORT':
      return 'outcomeBookmark';
    case 'CALL_EMILY':
      return 'outcomeEmily';
    case null:
      return 'decision';
  }
}

/**
 * Pure mapping from `(Case02State, Case02StepRef | null)` to the 3D study look.
 * Hides `$48,500` receipts immediately at `rewind.cut` (`0 ms`) and keeps them
 * hidden throughout ACT3 and ACT4 (`Property 11`).
 */
export function case02StudyLookFor(
  state: Case02State,
  stepRef: Case02StepRef | null,
): Case02StudyLook {
  const phase = getCase02LifecyclePhase(state);

  if (phase === 'ACT4') {
    return {
      variant: 'preCall1912',
      lighting: 'preCallCalm',
      receiptsVisible: false,
      monitorTexture: 'calmGuide1914',
      framing: 'notebookDebrief',
      targetAlertMix: 0,
    };
  }

  if (phase !== 'ACT3') {
    return {
      variant: 'aftermath2045',
      lighting: 'aftermath',
      receiptsVisible: true,
      monitorTexture: 'desktop2045',
      framing: 'beat1',
      targetAlertMix: 0,
    };
  }

  // Active `C2_SCARE_06` blackout rewind (`20:45 -> 19:12`)
  if (stepRef !== null && stepRef.kind === 'rewind' && stepRef.status !== 'done') {
    if (stepRef.index < 3) {
      // `cut @ 0`, `power_hum @ 350`, `dial_rewind @ 1050`: blackout, receipts vanished at `cut`.
      return {
        variant: 'aftermath2045',
        lighting: 'blackout',
        receiptsVisible: false,
        monitorTexture: 'desktop2045',
        framing: 'beat1',
        targetAlertMix: 1,
      };
    }
    if (stepRef.index === 3) {
      // `receipt_vanish @ 1800`: pre-call props swapped in darkness, camera at seated `beat1`.
      return {
        variant: 'preCall1912',
        lighting: 'blackout',
        receiptsVisible: false,
        monitorTexture: 'popupAlert1912',
        framing: 'beat1',
        targetAlertMix: 1,
      };
    }
    // `flashback_seat @ 2900`: pre-call rainstorm dusk + 19:12 hijack glow rises.
    return {
      variant: 'preCall1912',
      lighting: 'preCallAlert',
      receiptsVisible: false,
      monitorTexture: 'popupAlert1912',
      framing: 'beat1',
      targetAlertMix: 1,
    };
  }

  const effective = effectiveCase02Step(state, stepRef);
  void effective;

  const view = getCase02Act3View(state);
  if (view === null) {
    return {
      variant: 'preCall1912',
      lighting: 'preCallAlert',
      receiptsVisible: false,
      monitorTexture: 'popupAlert1912',
      framing: 'beat1',
      targetAlertMix: 1,
    };
  }

  switch (view.step) {
    case 'BEAT_1':
      return {
        variant: 'preCall1912',
        lighting: 'preCallAlert',
        receiptsVisible: false,
        monitorTexture: 'popupAlert1912',
        framing: 'beat1',
        targetAlertMix: 1,
      };
    case 'BEAT_2':
      return {
        variant: 'preCall1912',
        lighting: 'preCallAlert',
        receiptsVisible: false,
        monitorTexture: 'popupAlert1912',
        framing: 'beat2',
        targetAlertMix: 1,
      };
    case 'DECISION':
      return {
        variant: 'preCall1912',
        lighting: 'preCallAlert',
        receiptsVisible: false,
        monitorTexture: 'popupAlert1912',
        framing: 'decision',
        targetAlertMix: 1,
      };
    case 'OUTCOME': {
      const calm =
        view.chosenPov === 'BOOKMARKED_SUPPORT' || view.chosenPov === 'CALL_EMILY';
      return {
        variant: 'preCall1912',
        lighting: calm ? 'preCallCalm' : 'preCallAlert',
        receiptsVisible: false,
        monitorTexture: calm ? 'calmGuide1914' : 'popupAlert1912',
        framing: outcomeFramingFor(view.chosenPov),
        targetAlertMix: calm ? 0 : 1,
      };
    }
  }
}

/**
 * Advances `alertMix` in `[0, 1]` toward `targetAlertMix` (`850 ms` full, `1000 ms`
 * reduced). Holds `prevMix` unchanged when `pauseOpen` is `true`, and decreases
 * monotonically (`next <= prev`) to `0` within `1000 ms` when `targetAlertMix === 0`.
 */
export function stepCase02AlertMix(
  prevMix: number,
  targetAlertMix: 0 | 1,
  deltaS: number,
  reduceEffects: boolean,
  pauseOpen: boolean,
): number {
  const clampedPrev = !Number.isFinite(prevMix)
    ? targetAlertMix
    : Math.min(1, Math.max(0, prevMix));

  if (pauseOpen || !Number.isFinite(deltaS) || deltaS <= 0) {
    return clampedPrev;
  }

  const durationS = reduceEffects ? 1.0 : 0.85;
  const stepAmount = deltaS / durationS;

  if (targetAlertMix === 0) {
    return Math.max(0, clampedPrev - stepAmount);
  }
  return Math.min(1, clampedPrev + stepAmount);
}

function parseHex6(hex: string): readonly [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function toHex2(channel: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(channel)));
  return clamped < 16 ? `0${clamped.toString(16)}` : clamped.toString(16);
}

function lerpLight(a: LightSample, b: LightSample, t: number): LightSample {
  const u = Math.min(1, Math.max(0, t));
  const [ar, ag, ab] = parseHex6(a.hex);
  const [br, bg, bb] = parseHex6(b.hex);
  const hex = `#${toHex2(ar + (br - ar) * u)}${toHex2(ag + (bg - ag) * u)}${toHex2(ab + (bb - ab) * u)}`;
  const intensity = a.intensity + (b.intensity - a.intensity) * u;
  return { hex, intensity };
}

function blendPresets(a: ModePreset, b: ModePreset, t: number): ModePreset {
  return {
    ambient: lerpLight(a.ambient, b.ambient, t),
    bankersLamp: lerpLight(a.bankersLamp, b.bankersLamp, t),
    studyOverhead: lerpLight(a.studyOverhead, b.studyOverhead, t),
    monitorGlow: lerpLight(a.monitorGlow, b.monitorGlow, t),
    bayWindowRain: lerpLight(a.bayWindowRain, b.bayWindowRain, t),
  };
}

/**
 * Computes the exact 5-light (`1 AmbientLight + 4 PointLights + 0 SpotLights`) study
 * lighting rig state for `Case02FlashbackScene`, honoring the `600 ms` `reduceEffects`
 * fade at `rewind.cut` and blending `preCallCalm <-> preCallAlert` by `alertMix`.
 */
export function case02InterpolateLights(
  look: Case02StudyLook,
  alertMix: number,
  rewindElapsedMs = 0,
  reduceEffects = false,
): Case02InterpolatedStudyLights {
  let preset: ModePreset;

  if (look.lighting === 'aftermath') {
    preset = CASE02_LIGHTING_PRESETS.aftermath;
  } else if (look.lighting === 'blackout') {
    if (reduceEffects && Number.isFinite(rewindElapsedMs) && rewindElapsedMs >= 0 && rewindElapsedMs < 600) {
      preset = blendPresets(
        CASE02_LIGHTING_PRESETS.aftermath,
        CASE02_LIGHTING_PRESETS.blackout,
        rewindElapsedMs / 600,
      );
    } else {
      preset = CASE02_LIGHTING_PRESETS.blackout;
    }
  } else {
    const clampedMix = Number.isFinite(alertMix) ? Math.min(1, Math.max(0, alertMix)) : 0;
    preset = blendPresets(
      CASE02_LIGHTING_PRESETS.preCallCalm,
      CASE02_LIGHTING_PRESETS.preCallAlert,
      clampedMix,
    );
  }

  return {
    ambient: preset.ambient,
    bankersLamp: { ...preset.bankersLamp, position: CASE02_LIGHT_POSITIONS.bankersLamp },
    studyOverhead: { ...preset.studyOverhead, position: CASE02_LIGHT_POSITIONS.studyOverhead },
    monitorGlow: { ...preset.monitorGlow, position: CASE02_LIGHT_POSITIONS.monitorGlow },
    bayWindowRain: { ...preset.bayWindowRain, position: CASE02_LIGHT_POSITIONS.bayWindowRain },
    pointLightCount: 4,
    spotLightCount: 0,
  };
}
