// The Composition_Root (design "Engine_Store", R1.6, R18.11).
//
// Validates the Case_Data, creates the Engine state and creates exactly one
// Engine_Store, which World and UI then share. Nothing imports src/app. This
// file holds no React code, so it can be tested in the Vitest node environment.
import {
  createEngine,
  createStore as createEngineStore,
  type EngineState,
  type EngineStore,
  type ValidationIssue,
} from '../engine';
import { case01, validateCaseData } from '../cases';
import { locales as productionLocales, type Locales } from '../locales';

export type ComposeDeps = {
  /** Store factory. Default: the Engine's `createStore`. A test injects a counting wrapper. */
  createStore?: (initial: EngineState) => EngineStore;
  /** Candidate Case_Data. Default: `case01`. */
  caseData?: unknown;
  /** Locale_Text handed to validation. Default: the production locales. */
  locales?: Locales;
};

export type ComposeResult =
  | { ok: true; store: EngineStore; world: { store: EngineStore }; ui: { store: EngineStore } }
  | { ok: false; issues: ValidationIssue[] };

/**
 * Validates the Case_Data and creates the Engine. A rejection returns its
 * issues and creates no store (R1.6). Otherwise the store factory is called
 * exactly once, and World and UI receive that same instance (R18.11).
 *
 * Call it once per page load, outside any React component: a component body
 * may run more than once (StrictMode), which would create a second store.
 */
export function composeApp(deps: ComposeDeps = {}): ComposeResult {
  const createStore = deps.createStore ?? createEngineStore;
  const caseData = deps.caseData === undefined ? case01 : deps.caseData;
  const locales = deps.locales ?? productionLocales;

  const engine = createEngine(validateCaseData(caseData, locales));
  if (!engine.ok) return { ok: false, issues: engine.error.issues };

  const store = createStore(engine.state);
  return { ok: true, store, world: { store }, ui: { store } };
}
