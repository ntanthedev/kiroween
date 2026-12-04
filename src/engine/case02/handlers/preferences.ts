// Preference handlers (`SET_CASE02_LANGUAGE`, `SET_CASE02_REDUCE_EFFECTS`) (R3.2-R3.4).
import type { Case02Action } from '../actions';
import { CASE02_LANGUAGES, type Case02Language } from '../ids';
import type { Case02State } from '../state';

function isValidLanguage(value: unknown): value is Case02Language {
  return typeof value === 'string' && (CASE02_LANGUAGES as readonly string[]).includes(value);
}

export function handleCase02Preferences(
  state: Case02State,
  action: Case02Action,
): Case02State | null {
  switch (action.type) {
    case 'SET_CASE02_LANGUAGE': {
      if (!isValidLanguage(action.language) || state.prefs.language === action.language) {
        return state;
      }
      return {
        ...state,
        prefs: { ...state.prefs, language: action.language },
      };
    }

    case 'SET_CASE02_REDUCE_EFFECTS': {
      if (typeof action.on !== 'boolean' || state.prefs.reduceEffects === action.on) {
        return state;
      }
      return {
        ...state,
        prefs: { ...state.prefs, reduceEffects: action.on },
      };
    }

    default:
      return null;
  }
}
