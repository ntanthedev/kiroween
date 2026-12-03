import { describe, expect, it } from 'vitest';
import type { Beat, Outcome, Phase } from '../../engine';
import { SEQUENCES } from '../../presentation/sequences';
import {
  BEAT3_STEP_IDS,
  REWIND_STEP_IDS,
  roomLookFor,
  scenePlanFor,
  type Beat3StepId,
  type RewindStepId,
  type RoomLook,
  type RoomLookInput,
} from './roomLook';

const input = (over: Partial<RoomLookInput>): RoomLookInput => ({
  phase: 'ACT3',
  beat: 1,
  outcome: null,
  rewindStep: 'done',
  beat3Step: null,
  ...over,
});

// Literal oracles, written from design "roomLookFor rules".
const PRESENT: RoomLook = {
  variant: 'present',
  lights: 'present',
  laptop: 'redText',
  phone: 'faceDownShelf',
  rain: 'present',
  framing: 'spawn',
};

describe('step ids', () => {
  it('match the step tables of sequences.ts', () => {
    expect(REWIND_STEP_IDS).toEqual(SEQUENCES.rewind.steps.map((s) => s.id));
    expect(BEAT3_STEP_IDS).toEqual(SEQUENCES.beat3.steps.map((s) => s.id));
  });
});

describe('roomLookFor: before ACT3', () => {
  it.each(['START_MENU', 'CASE_SELECT', 'CASE_BRIEFING', 'ACT1', 'ACT2'] as const satisfies readonly Phase[])(
    'gives the Present state in %s',
    (phase) => {
      expect(roomLookFor(input({ phase, beat: null, rewindStep: null }))).toEqual(PRESENT);
    },
  );

  it('gives the Present state on the first state of a new Run, whatever a stale ref says', () => {
    expect(roomLookFor(input({ phase: 'ACT1', beat: null, outcome: null, rewindStep: null, beat3Step: null }))).toEqual(
      PRESENT,
    );
    expect(roomLookFor(input({ phase: 'CASE_BRIEFING', beat: null, outcome: null }))).toEqual(PRESENT);
  });
});

describe('roomLookFor: the rewind', () => {
  it('keeps the Present state until the cut step', () => {
    expect(roomLookFor(input({ rewindStep: null }))).toEqual(PRESENT);
  });

  it.each(['cut', 'noise', 'breath'] as const satisfies readonly RewindStepId[])(
    'shows the Present variant in the dark at %s',
    (rewindStep) => {
      expect(roomLookFor(input({ rewindStep }))).toEqual({ ...PRESENT, lights: 'dark' });
    },
  );

  it('switches to the Flashback variant, still dark, at the switch step', () => {
    expect(roomLookFor(input({ rewindStep: 'switch' }))).toEqual({
      variant: 'flashback',
      lights: 'dark',
      laptop: 'greenProfit',
      phone: 'onDeskIdle',
      rain: 'heavy',
      framing: 'beat1',
    });
  });

  it.each(['relight', 'done'] as const satisfies readonly RewindStepId[])('lights the Room warm dim at %s', (rewindStep) => {
    expect(roomLookFor(input({ rewindStep }))).toEqual({
      variant: 'flashback',
      lights: 'warmDim',
      laptop: 'greenProfit',
      phone: 'onDeskIdle',
      rain: 'heavy',
      framing: 'beat1',
    });
  });
});

describe('roomLookFor: the Beats', () => {
  it('shows Beat 2 warm dim with the green laptop and the beat2 framing', () => {
    expect(roomLookFor(input({ beat: 2 }))).toEqual({
      variant: 'flashback',
      lights: 'warmDim',
      laptop: 'greenProfit',
      phone: 'onDeskIdle',
      rain: 'heavy',
      framing: 'beat2',
    });
  });

  it.each(['intro', null] as const satisfies readonly (Beat3StepId | null)[])(
    'keeps Beat 3 warm dim before frozen (%s)',
    (beat3Step) => {
      const look = roomLookFor(input({ beat: 3, beat3Step }));
      expect(look.lights).toBe('warmDim');
      expect(look.laptop).toBe('greenProfit');
      expect(look.framing).toBe('beat3');
    },
  );

  it.each(['frozen', 'gone', 'explanation'] as const satisfies readonly Beat3StepId[])(
    'turns Beat 3 cold red with the frozen laptop at %s',
    (beat3Step) => {
      expect(roomLookFor(input({ beat: 3, beat3Step }))).toEqual({
        variant: 'flashback',
        lights: 'coldRed',
        laptop: 'redFrozen',
        phone: 'onDeskIdle',
        rain: 'heavy',
        framing: 'beat3',
      });
    },
  );

  it('keeps Beat 4 cold red with the beat4 framing', () => {
    expect(roomLookFor(input({ beat: 4 }))).toEqual({
      variant: 'flashback',
      lights: 'coldRed',
      laptop: 'redFrozen',
      phone: 'onDeskIdle',
      rain: 'heavy',
      framing: 'beat4',
    });
  });

  it('reads the rewind as over once the Beat is 2 or more, even without a rewind step', () => {
    expect(roomLookFor(input({ beat: 2, rewindStep: null })).variant).toBe('flashback');
  });

  it('treats a missing Beat in ACT3 as Beat 1', () => {
    expect(roomLookFor(input({ beat: null }))).toEqual(roomLookFor(input({ beat: 1 })));
  });
});

describe('roomLookFor: the Consequence and ACT4', () => {
  it.each([
    ['bad', 'onDeskIdle'],
    ['best', 'onDeskIdle'],
    ['neutral', 'screenOff'],
  ] as const satisfies readonly (readonly [Outcome, RoomLook['phone']])[])(
    'gives the %s Consequence the phone state %s',
    (outcome, phone) => {
      expect(roomLookFor(input({ beat: 4, outcome }))).toEqual({
        variant: 'flashback',
        lights: 'coldRed',
        laptop: 'redFrozen',
        phone,
        rain: 'heavy',
        framing: 'consequence',
      });
    },
  );

  it.each([
    ['bad', 'onDeskIdle'],
    ['best', 'onDeskIdle'],
    ['neutral', 'screenOff'],
  ] as const satisfies readonly (readonly [Outcome, RoomLook['phone']])[])(
    'keeps the %s Consequence look in ACT4 (phone %s)',
    (outcome, phone) => {
      expect(roomLookFor(input({ phase: 'ACT4', beat: null, outcome, rewindStep: null }))).toEqual({
        variant: 'flashback',
        lights: 'coldRed',
        laptop: 'redFrozen',
        phone,
        rain: 'heavy',
        framing: 'consequence',
      });
    },
  );

  it('keeps the consequence framing in ACT4 when no outcome is given', () => {
    const look = roomLookFor(input({ phase: 'ACT4', beat: null, outcome: null }));
    expect(look.framing).toBe('consequence');
    expect(look.phone).toBe('onDeskIdle');
  });
});

describe('roomLookFor: legal progression', () => {
  // Every state of one Run, from the first ACT3 frame to the Consequence, in order.
  const progression = (outcome: Outcome): RoomLookInput[] => [
    ...REWIND_STEP_IDS.map((rewindStep) => input({ beat: 1, rewindStep })),
    input({ beat: 1, rewindStep: 'done' }),
    input({ beat: 2 }),
    ...[null, ...BEAT3_STEP_IDS].map((beat3Step) => input({ beat: 3, beat3Step })),
    input({ beat: 4 }),
    input({ beat: 4, outcome }),
    input({ phase: 'ACT4', beat: null, outcome }),
  ];

  it.each(['bad', 'neutral', 'best'] as const)('never goes from coldRed back to warmDim (%s)', (outcome) => {
    const lights = progression(outcome).map((i) => roomLookFor(i).lights);
    const firstCold = lights.indexOf('coldRed');
    expect(firstCold).toBeGreaterThan(0);
    expect(lights.slice(firstCold).every((l) => l === 'coldRed')).toBe(true);
    // warmDim never returns after the cold start, and dark never returns after warmDim.
    expect(lights.slice(firstCold)).not.toContain('warmDim');
    const firstWarm = lights.indexOf('warmDim');
    expect(lights.slice(firstWarm)).not.toContain('dark');
  });

  it.each(['bad', 'neutral', 'best'] as const)('keeps the Flashback variant from switch on (%s)', (outcome) => {
    const looks = progression(outcome).map((i) => roomLookFor(i));
    const firstFlashback = looks.findIndex((l) => l.variant === 'flashback');
    expect(firstFlashback).toBe(3);
    for (const look of looks.slice(firstFlashback)) {
      expect(look).toMatchObject({ variant: 'flashback', rain: 'heavy' });
      expect(look.phone === 'faceDownShelf').toBe(false);
      expect(look.laptop === 'redText').toBe(false);
    }
  });

  it('gives screenOff only for the neutral Consequence', () => {
    for (const outcome of ['bad', 'neutral', 'best'] as const) {
      const phones = progression(outcome).map((i) => roomLookFor(i).phone);
      expect(phones.includes('screenOff')).toBe(outcome === 'neutral');
    }
  });

  it('gives onDeskIdle for the Flashback phone before any Consequence', () => {
    const beats: Beat[] = [1, 2, 3, 4];
    for (const beat of beats) expect(roomLookFor(input({ beat })).phone).toBe('onDeskIdle');
  });
});

describe('scenePlanFor', () => {
  const planAt = (rewindStep: RewindStepId | null) =>
    scenePlanFor(roomLookFor(input({ rewindStep })), rewindStep);

  it('shows the lit Present props until cut', () => {
    expect(planAt(null)).toEqual({ present: { visible: true, lighting: 'present' }, flashback: false });
  });

  it.each(['cut', 'noise', 'breath'] as const satisfies readonly RewindStepId[])(
    'shows the dark Present props at %s',
    (step) => {
      expect(planAt(step)).toEqual({ present: { visible: true, lighting: 'dark' }, flashback: false });
    },
  );

  it.each(['switch', 'relight', 'done'] as const satisfies readonly RewindStepId[])(
    'hides the Present props and mounts the Flashback props at %s',
    (step) => {
      expect(planAt(step)).toEqual({ present: null, flashback: true });
    },
  );

  it('mounts the Flashback props for every later look', () => {
    expect(scenePlanFor(roomLookFor(input({ beat: 3, beat3Step: 'frozen' })), 'done')).toEqual({
      present: null,
      flashback: true,
    });
    expect(scenePlanFor(roomLookFor(input({ phase: 'ACT4', beat: null, outcome: 'best' })), null)).toEqual({
      present: null,
      flashback: true,
    });
  });

  it('shows the lit Present props in ACT1 and ACT2', () => {
    for (const phase of ['ACT1', 'ACT2'] as const) {
      const look = roomLookFor(input({ phase, beat: null, rewindStep: null }));
      expect(scenePlanFor(look, null)).toEqual({ present: { visible: true, lighting: 'present' }, flashback: false });
    }
  });
});
