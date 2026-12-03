// Feature: case-engine, Property 23: ACT4 is stable and shows the two non-chosen outcomes
// In every state with Phase ACT4, the Alternative_Consequences are exactly the two outcomes other than the Final_Choice's outcome, and no Action other than a Restart changes the Final_Choice or any Skill_Result.
//
// **Validates: Requirements 17.1, 17.2**
//
// How the test works:
//
// - Start states are `reachAct4(options)` for every combination of Final_Choice,
//   Mistaken_Transfer, Leaflet_Read and number of Officer_Findings. Each start is
//   checked: Phase ACT4, no Restart_Confirmation, the requested Final_Choice.
// - A generated sequence of Actions is appended one Action at a time. It comes
//   from `sequenceArb` with RESTART_PLAY_AGAIN and RESTART_TO_BOARD removed
//   (those two become real restarts in the debrief milestone, so they are the
//   "Restart" the property excludes).
// - After every Action the test checks: Phase is still ACT4, the Final_Choice and
//   the Skill_Results are the start ones, and the debrief exposes exactly the
//   Consequences of the two choices not made, written as literal Text_Keys, right
//   after the Skill_Results in the view. The rest of the debrief equals the start
//   debrief, except the news-link language notes, which follow the Language
//   Preference (the EN notes, none in VI).
// - The expected outcomes and keys are literals, not read from the Engine.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { sequenceArb } from '../__fixtures__/arbitraries';
import { reachAct4 } from '../__fixtures__/reach';
import {
  dispatch,
  getDebrief,
  getFinalChoice,
  getPhase,
  getPreferences,
  getSkillResults,
  restartPlayAgain,
  restartToBoard,
  setLanguage,
  type Action,
  type ChoiceId,
  type EngineState,
} from '../index';

type Options = {
  mistakenTransfer: boolean;
  leafletRead: boolean;
  officerFindings: 1 | 2 | 3;
  choice: ChoiceId;
};

const CHOICES: readonly ChoiceId[] = ['CHOICE_A', 'CHOICE_B', 'CHOICE_C'];
const OUTCOME_OF: Record<ChoiceId, 'bad' | 'neutral' | 'best'> = {
  CHOICE_A: 'bad',
  CHOICE_B: 'neutral',
  CHOICE_C: 'best',
};
const CONSEQUENCE_VIEW = {
  bad: {
    outcome: 'bad',
    titleKey: 'consequence.bad.title',
    textKey: 'consequence.bad.text',
    moneyKey: 'consequence.bad.money',
  },
  neutral: {
    outcome: 'neutral',
    titleKey: 'consequence.neutral.title',
    textKey: 'consequence.neutral.text',
    moneyKey: 'consequence.neutral.money',
  },
  best: {
    outcome: 'best',
    titleKey: 'consequence.best.title',
    textKey: 'consequence.best.text',
    moneyKey: 'consequence.best.money',
  },
} as const;
const NEWS_NOTE_KEYS = ['debrief.news.1.languageNote', 'debrief.news.2.languageNote'] as const;

/** The Consequences of the two choices that were not made, sorted by outcome name. */
const expectedAlternatives = (choice: ChoiceId) =>
  CHOICES.filter((other) => other !== choice)
    .map((other) => CONSEQUENCE_VIEW[OUTCOME_OF[other]])
    .sort((a, b) => a.outcome.localeCompare(b.outcome));

const optionsArb: fc.Arbitrary<Options> = fc.record({
  mistakenTransfer: fc.boolean(),
  leafletRead: fc.boolean(),
  officerFindings: fc.constantFrom<1 | 2 | 3>(1, 2, 3),
  choice: fc.constantFrom<ChoiceId>(...CHOICES),
});

const isRestartFromDebrief = (action: Action): boolean =>
  action.type === 'RESTART_PLAY_AGAIN' || action.type === 'RESTART_TO_BOARD';

/** `sequenceArb` without the two Restart Actions of the debrief; every other Action stays. */
const noRestartSequenceArb: fc.Arbitrary<Action[]> = sequenceArb.map((sequence) =>
  sequence.filter((action) => !isRestartFromDebrief(action)),
);

/** The debrief without the news-link language notes, which follow the Language. */
const withoutLanguageNotes = (state: EngineState) => {
  const debrief = getDebrief(state);
  if (debrief === null) throw new Error('getDebrief returned null in ACT4');
  return { ...debrief, newsLinks: debrief.newsLinks.map(({ url, titleKey, descriptionKey }) => ({ url, titleKey, descriptionKey })) };
};

/** Every check the property makes about one ACT4 state, against the start state. */
function expectStable(start: EngineState, state: EngineState, options: Options): void {
  expect(getPhase(state)).toBe('ACT4');
  expect(getFinalChoice(state)).toBe(options.choice);
  expect(getSkillResults(state)).toHaveLength(5);
  expect(getSkillResults(state)).toEqual(getSkillResults(start));
  const debrief = getDebrief(state);
  if (debrief === null) throw new Error('getDebrief returned null in ACT4');
  expect(debrief.finalChoice).toBe(options.choice);
  expect(debrief.outcome).toBe(OUTCOME_OF[options.choice]);
  expect(debrief.skillResults).toEqual(getSkillResults(start));
  const alternatives = [...debrief.alternativeConsequences].sort((a, b) => a.outcome.localeCompare(b.outcome));
  expect(alternatives).toEqual(expectedAlternatives(options.choice));
  expect(debrief.alternativeConsequences).toHaveLength(2);
  // Placed right after the Skill_Results in the view.
  const keys = Object.keys(debrief);
  expect(keys.indexOf('alternativeConsequences')).toBe(keys.indexOf('skillResults') + 1);
  // Nothing else in the debrief moves, except the language notes.
  expect(withoutLanguageNotes(state)).toEqual(withoutLanguageNotes(start));
  const notes = debrief.newsLinks.map((link) => link.languageNoteKey);
  expect(notes).toEqual(getPreferences(state).language === 'EN' ? [...NEWS_NOTE_KEYS] : [null, null]);
}

describe('Property 23: ACT4 is stable and shows the two non-chosen outcomes', () => {
  const startOptions: Options[] = [false, true].flatMap((mistakenTransfer) =>
    [false, true].flatMap((leafletRead) =>
      ([1, 2, 3] as const).flatMap((officerFindings) =>
        CHOICES.map((choice) => ({ mistakenTransfer, leafletRead, officerFindings, choice })),
      ),
    ),
  );

  it.each(startOptions)('the start state %j is stable in ACT4 with the literal alternatives', (options) => {
    const start = reachAct4({ ...options });
    expect(start.run.phase).toBe('ACT4');
    expect(start.run.restartConfirmationVisible).toBe(false);
    expect(start.run.finalChoice).toBe(options.choice);
    expectStable(start, start, options);
  });

  it('the alternatives of each choice are the two other outcomes (literals)', () => {
    expect(expectedAlternatives('CHOICE_A').map((view) => view.outcome)).toEqual(['best', 'neutral']);
    expect(expectedAlternatives('CHOICE_B').map((view) => view.outcome)).toEqual(['bad', 'best']);
    expect(expectedAlternatives('CHOICE_C').map((view) => view.outcome)).toEqual(['bad', 'neutral']);
  });

  test.prop([optionsArb, noRestartSequenceArb], { numRuns: 300 })(
    'after every Action of a sequence without the debrief Restarts, ACT4 and its results stay the same',
    (options, sequence) => {
      const start = reachAct4({ ...options });
      let state = start;
      for (const action of sequence) {
        state = dispatch(state, action).state;
        expectStable(start, state, options);
      }
    },
    30_000,
  );

  test.prop(
    [optionsArb, fc.array(fc.constantFrom<'VI' | 'EN'>('VI', 'EN'), { minLength: 1, maxLength: 8 })],
    { numRuns: 100 },
  )(
    'a Language change alters only the news-link language notes',
    (options, languages) => {
      const start = reachAct4({ ...options });
      let state = start;
      for (const language of languages) {
        state = dispatch(state, setLanguage(language)).state;
        expectStable(start, state, options);
        expect(getPreferences(state).language).toBe(language);
      }
      const last = languages[languages.length - 1];
      expect(getDebrief(state)?.newsLinks.map((link) => link.languageNoteKey)).toEqual(
        last === 'EN' ? [...NEWS_NOTE_KEYS] : [null, null],
      );
    },
  );

  it('the generator never produces the two debrief Restarts and keeps the other Actions', () => {
    const sequences = fc.sample(noRestartSequenceArb, { numRuns: 200, seed: 23 });
    const types = new Set(sequences.flat().map((action) => action.type));
    expect(types.has(restartPlayAgain().type)).toBe(false);
    expect(types.has(restartToBoard().type)).toBe(false);
    for (const type of ['CONFIRM_RESTART', 'REQUEST_RESTART', 'SET_LANGUAGE', 'REQUEST_HINT', 'CHOOSE', 'PRESS_RECONSTRUCT', 'OPEN_DEDUCTION_BOARD']) {
      expect(types.has(type as Action['type'])).toBe(true);
    }
    expect(sequences.filter((sequence) => sequence.length >= 30).length).toBeGreaterThanOrEqual(60);
  });

  it('the generated Runs cover every choice, the Mistaken_Transfer both ways and both Languages at the end', () => {
    const samples = fc
      .sample(fc.tuple(optionsArb, noRestartSequenceArb), { numRuns: 200, seed: 23 })
      .map(([options, sequence]) => {
        const end = sequence.reduce((state, action) => dispatch(state, action).state, reachAct4({ ...options }));
        return { options, end };
      });
    expect(new Set(samples.map((sample) => sample.options.choice)).size).toBe(3);
    expect(samples.filter((sample) => sample.options.mistakenTransfer).length).toBeGreaterThanOrEqual(60);
    expect(samples.filter((sample) => !sample.options.mistakenTransfer).length).toBeGreaterThanOrEqual(60);
    expect(samples.filter((sample) => getPreferences(sample.end).language === 'EN').length).toBeGreaterThanOrEqual(40);
    expect(samples.filter((sample) => getPreferences(sample.end).language === 'VI').length).toBeGreaterThanOrEqual(40);
    expect(samples.every((sample) => getPhase(sample.end) === 'ACT4')).toBe(true);
  });
});
