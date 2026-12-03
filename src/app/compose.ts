// The Composition_Root (design "Engine_Store", R1.6, R18.11).
//
// Validates the Case_Data, creates the Engine state and creates exactly one
// Engine_Store and one Interaction_Channel, which World and UI then share.
// Nothing imports src/app. This file holds no React code, so it can be tested
// in the Vitest node environment.
import {
  createEngine,
  createStore as createEngineStore,
  type EngineState,
  type EngineStore,
  type ValidationIssue,
} from '../engine';
import { case01, validateCaseData } from '../cases';
import { createInteractionChannel, type InteractionChannel } from '../interaction/channel';
import type { PressureWriter } from '../interaction/presentationContract';
import { locales as productionLocales, type Locales } from '../locales';
import { createPointerLockPort, type AppPointerLockPort } from './pointerLockPort';

export type ComposeDeps = {
  /** Store factory. Default: the Engine's `createStore`. A test injects a counting wrapper. */
  createStore?: (initial: EngineState) => EngineStore;
  /** Candidate Case_Data. Default: `case01`. */
  caseData?: unknown;
  /** Locale_Text handed to validation. Default: the production locales. */
  locales?: Locales;
  /** The native Pointer Lock port. Default: the real one. */
  port?: AppPointerLockPort;
};

export type ComposeResult =
  | {
      ok: true;
      store: EngineStore;
      channel: InteractionChannel;
      /** The native Pointer Lock port; App hands the Canvas node to it and DomPorts listens for its events. */
      port: AppPointerLockPort;
      world: { store: EngineStore; channel: InteractionChannel };
      /** `pressureWriter` goes only to this spec's FloodPressureSource (DD-14). */
      ui: { store: EngineStore; channel: InteractionChannel; pressureWriter: PressureWriter };
    }
  | { ok: false; issues: ValidationIssue[] };

/**
 * Validates the Case_Data and creates the Engine. A rejection returns its
 * issues and creates no store and no channel (R1.6). Otherwise the store
 * factory is called exactly once, and World and UI receive that same instance
 * and that one channel (R18.11). The `writers` of the channel (pressure, step)
 * and the contract reset never leave this function except `pressureWriter`.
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
  const port = deps.port ?? createPointerLockPort();
  const { channel, writers } = createInteractionChannel(store, port);
  return {
    ok: true,
    store,
    channel,
    port,
    world: { store, channel },
    ui: { store, channel, pressureWriter: writers.pressure },
  };
}
