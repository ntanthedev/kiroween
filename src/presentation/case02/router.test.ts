import { describe, expect, test } from 'vitest';
import {
  reachCase02Act1,
  reachCase02Act3Beat1,
  reachCase02Act3Decision,
  reachCase02Act3Outcome,
  reachCase02Act4,
} from '../../engine/case02/__fixtures__/reach';
import { advanceCase02Act3, dispatchCase02, getCase02RunId } from '../../engine/case02';
import { createCase02PresentationContract } from '../../interaction/case02PresentationContract';
import {
  adoptedCase02StepFor,
  case02ScreenFor,
  effectiveCase02Step,
  readCase02Step,
} from './router';

describe('Case02ScreenRouter & adoption helpers (case-02-rewind-and-notebook/1.5)', () => {
  test('routes rewind when running/held and maps ACT3 steps deterministically when done or null', () => {
    const beat1State = reachCase02Act3Beat1();
    const beat2State = dispatchCase02(beat1State, advanceCase02Act3()).state;
    const decState = reachCase02Act3Decision(true);
    const outState = reachCase02Act3Outcome('CALL_EMILY');
    const act4State = reachCase02Act4({ choice: 'CALL_EMILY' });
    const act1State = reachCase02Act1();

    expect(case02ScreenFor(act1State, null)).toBeNull();
    expect(case02ScreenFor(act4State, null)).toBeNull();

    expect(
      case02ScreenFor(beat1State, { kind: 'rewind', index: 0, status: 'running' }),
    ).toEqual({ kind: 'rewind' });
    expect(
      case02ScreenFor(beat1State, { kind: 'rewind', index: 2, status: 'held' }),
    ).toEqual({ kind: 'rewind' });
    expect(
      case02ScreenFor(beat1State, { kind: 'rewind', index: 5, status: 'done' }),
    ).toEqual({ kind: 'beat1' });

    expect(case02ScreenFor(beat1State, null)).toEqual({ kind: 'beat1' });
    expect(case02ScreenFor(beat2State, null)).toEqual({ kind: 'beat2' });
    expect(case02ScreenFor(decState, null)).toEqual({ kind: 'decision' });
    expect(case02ScreenFor(outState, null)).toEqual({
      kind: 'outcome',
      choice: 'CALL_EMILY',
    });
  });

  test('adoptedCase02StepFor and readCase02Step isolate by phase and runId without replaying rewind', () => {
    const beat1State = reachCase02Act3Beat1();
    const act4State = reachCase02Act4();
    const bundle = createCase02PresentationContract();
    const runId = getCase02RunId(beat1State);

    expect(adoptedCase02StepFor(beat1State)).toEqual({
      kind: 'beat1',
      index: 2,
      status: 'done',
    });
    expect(adoptedCase02StepFor(act4State)).toEqual({
      kind: 'notebookEntry',
      index: 1,
      status: 'done',
    });
    expect(effectiveCase02Step(beat1State, null)).toEqual(
      adoptedCase02StepFor(beat1State),
    );

    bundle.step.set(runId, { kind: 'rewind', index: 1, status: 'running' });
    expect(readCase02Step(beat1State, bundle.contract)).toEqual({
      kind: 'rewind',
      index: 1,
      status: 'running',
    });
    expect(readCase02Step(reachCase02Act1(), bundle.contract)).toBeNull();
  });
});
