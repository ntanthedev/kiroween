// The one text helper for src/ui and src/app (DD-16). It resolves a key from
// the UI dictionaries (ui.vi.ts / ui.en.ts) first, then from the engine
// Locale_Text (index.ts, read-only), then from Case #02 dictionaries
// (case02.vi.ts / case02.en.ts), and fills `{name}` placeholders.
//
// It does not import src/engine: the caller passes the language value from
// `getPreferences(state).language`.
import { case02En } from './case02.en';
import { case02Vi } from './case02.vi';
import { locales } from './index';
import { uiEn } from './ui.en';
import { uiVi } from './ui.vi';

/** The two Languages, as the Engine's preference value spells them. */
export type UiLanguage = 'VI' | 'EN';

const PLACEHOLDER = /\{([A-Za-z0-9_]+)\}/g;

const uiDictionaries: Record<UiLanguage, Readonly<Record<string, string>>> = {
  VI: uiVi,
  EN: uiEn,
};

const engineDictionaries: Record<UiLanguage, Readonly<Record<string, string>>> = {
  VI: locales.vi,
  EN: locales.en,
};

const case02Dictionaries: Record<UiLanguage, Readonly<Record<string, string>>> = {
  VI: case02Vi,
  EN: case02En,
};

/** The `{name}` placeholders of a template, in order of first appearance. */
export function placeholdersOf(template: string): string[] {
  const names: string[] = [];
  for (const match of template.matchAll(PLACEHOLDER)) {
    const name = match[1];
    if (name !== undefined && !names.includes(name)) names.push(name);
  }
  return names;
}

/**
 * The text of `key` in `language` with every `{name}` replaced from `vars`.
 * An unknown key or a placeholder with no value throws, so a missing string
 * fails loudly in tests instead of reaching a player as `undefined`.
 */
export function t(
  language: UiLanguage,
  key: string,
  vars: Readonly<Record<string, string | number>> = {},
): string {
  const ui = uiDictionaries[language];
  const engine = engineDictionaries[language];
  const case02 = case02Dictionaries[language];
  const template = Object.hasOwn(ui, key)
    ? ui[key]
    : Object.hasOwn(engine, key)
      ? engine[key]
      : Object.hasOwn(case02, key)
        ? case02[key]
        : undefined;
  if (template === undefined) throw new Error(`Unknown text key "${key}" (${language}).`);
  return template.replace(PLACEHOLDER, (_whole, name: string) => {
    if (!Object.hasOwn(vars, name)) {
      throw new Error(`Text key "${key}" (${language}) needs a value for {${name}}.`);
    }
    return String(vars[name]);
  });
}
