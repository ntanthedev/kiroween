// Preference actions (design "Reducer routing" step 1, R16.2, P25).
import type { Action } from '../actions';
import { LANGUAGES } from '../ids';
import type { EngineState } from '../state';

/**
 * Handles SET_LANGUAGE and SET_REDUCE_EFFECTS in any Phase. They change
 * `state.prefs` only, never `state.run`, and emit no event, so the events of a
 * sequence are the same with and without them (R16.2, R16.6).
 *
 * Returns `null` for any other Action. For a Preference action it returns the
 * next state, or `state` itself when nothing changes: the value is already set
 * or it is outside the values the Action accepts (R2.6).
 */
export function routePreferences(state: EngineState, action: Action): EngineState | null {
  switch (action.type) {
    case 'SET_LANGUAGE': {
      if (!LANGUAGES.includes(action.language)) return state;
      if (action.language === state.prefs.language) return state;
      return { ...state, prefs: { ...state.prefs, language: action.language } };
    }
    case 'SET_REDUCE_EFFECTS': {
      if (typeof action.on !== 'boolean') return state;
      if (action.on === state.prefs.reduceEffects) return state;
      return { ...state, prefs: { ...state.prefs, reduceEffects: action.on } };
    }
    default:
      return null;
  }
}
