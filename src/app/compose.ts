// The Composition_Root (design "Engine_Store", R1.6, R18.11).
//
// Validates the Case_Data, creates the Engine state and creates exactly one
// Engine_Store and one Interaction_Channel, which World and UI then share.
// Nothing imports src/app. This file holds no React code, so it can be tested
// in the Vitest node environment.
import {
  createEngine,
  createStore as createEngineStore,
  getPreferences,
  setLanguage,
  setReduceEffects,
  type EngineState,
  type EngineStore,
  type ValidationIssue,
} from '../engine';
import {
  createCase02Engine,
  createCase02Store,
  getCase02Preferences,
  setCase02Language,
  setCase02ReduceEffects,
  type Case02Store,
} from '../engine/case02';
import { case01, case02, case02Locales, validateCase02Data, validateCaseData } from '../cases';
import { createInteractionChannel, type InteractionChannel } from '../interaction/channel';
import type { PressureWriter } from '../interaction/presentationContract';
import { locales as productionLocales, type Locales } from '../locales';
import type { PresentationController } from '../presentation/controller';
import type { HeartbeatAudio } from '../ui/effects/HeartbeatPlayer';
import type { UiSound } from '../ui/sound';
import type { WorldSound } from '../world/sound';
import { createCase02BridgeStore } from './case02Bridge';
import { createHeartbeatAudio } from './heartbeatAudio';
import { createPointerLockPort, type AppPointerLockPort } from './pointerLockPort';
import { createPresentation } from './presentation';
import { createAudioGate, createUiSound, createWorldSound, type AudioContextFactory, type AudioGate } from './sound';

export type ComposeDeps = {
  /** Store factory. Default: the Engine's `createStore`. A test injects a counting wrapper. */
  createStore?: (initial: EngineState) => EngineStore;
  /** Candidate Case_Data. Default: `case01`. */
  caseData?: unknown;
  /** Locale_Text handed to validation. Default: the production locales. */
  locales?: Locales;
  /** Candidate Case #02 data. Default: `case02`. */
  case02Data?: unknown;
  /** Locale_Text handed to Case #02 validation. Default: `case02Locales`. */
  case02Locales?: Locales;
  /** The native Pointer Lock port. Default: the real one. */
  port?: AppPointerLockPort;
  /** Creates the Session's AudioContext at the first gesture. Default: the browser's. A test injects a fake. */
  audioContext?: AudioContextFactory;
};

/** The audio the Composition_Root builds: the gate the first gesture opens, and the one heartbeat port. */
export type AppAudio = { gate: AudioGate; heartbeat: HeartbeatAudio };

export type ComposeResult =
  | {
      ok: true;
      store: EngineStore;
      channel: InteractionChannel;
      /** The ACT3 presentation controller (rewind-and-debrief/6.1); created once after the channel. */
      presentation: PresentationController;
      /** The native Pointer Lock port; App hands the Canvas node to it and DomPorts listens for its events. */
      port: AppPointerLockPort;
      /** The audio gate (opened by `DomPorts` at the first gesture) and the one heartbeat port (R4.6, R23.11). */
      audio: AppAudio;
      world: { store: EngineStore; channel: InteractionChannel; sound: WorldSound };
      /** `pressureWriter` goes only to this spec's FloodPressureSource (DD-14). */
      ui: { store: EngineStore; channel: InteractionChannel; pressureWriter: PressureWriter; sound: UiSound };
      case02: {
        store: Case02Store;
        bridgeStore: EngineStore;
        channel: InteractionChannel;
      };
    }
  | { ok: false; issues: ValidationIssue[] };

/**
 * Validates the Case_Data and creates the Engine. A rejection returns its
 * issues and creates no store and no channel (R1.6). Otherwise the store
 * factory is called exactly once, and World and UI receive that same instance
 * and that one channel (R18.11). The `writers` of the channel (pressure, step)
 * and the contract reset never leave this function except `pressureWriter`.
 * Every sound port stops its sounds in the same callback as a Run change (R3.10).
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

  const case02Input = deps.case02Data === undefined ? case02 : deps.case02Data;
  const case02Locs = deps.case02Locales ?? case02Locales;
  const case02Engine = createCase02Engine(validateCase02Data(case02Input, case02Locs));
  if (!case02Engine.ok) return { ok: false, issues: case02Engine.error.issues };

  const store = createStore(engine.state);
  const case02Store = createCase02Store(case02Engine.state);
  const case02BridgeStore = createCase02BridgeStore(store, case02Store);
  const port = deps.port ?? createPointerLockPort();
  const { channel, writers } = createInteractionChannel(store, port);
  const { channel: case02Channel } = createInteractionChannel(case02BridgeStore, port);
  const presentation = createPresentation({ store, channel, writers });
  const gate = createAudioGate(deps.audioContext);
  const uiSound = createUiSound(gate);
  const worldSound = createWorldSound(gate);
  const heartbeat = createHeartbeatAudio(gate);

  // The composition root lives as long as the page, so these subscriptions are never removed.
  const stopAllAudio = () => {
    uiSound.stopAll();
    worldSound.stopAll();
    heartbeat.stop();
  };
  channel.onRunReset(stopAllAudio);
  case02Channel.onRunReset(stopAllAudio);

  let syncingPrefs = false;
  store.subscribe(() => {
    if (syncingPrefs) return;
    const p1 = getPreferences(store.getState());
    const p2 = getCase02Preferences(case02Store.getState());
    if (p1.language === p2.language && p1.reduceEffects === p2.reduceEffects) return;
    syncingPrefs = true;
    try {
      if (p1.language !== p2.language) {
        case02Store.dispatch(setCase02Language(p1.language));
      }
      if (p1.reduceEffects !== p2.reduceEffects) {
        case02Store.dispatch(setCase02ReduceEffects(p1.reduceEffects));
      }
    } finally {
      syncingPrefs = false;
    }
  });
  case02Store.subscribe(() => {
    if (syncingPrefs) return;
    const p1 = getPreferences(store.getState());
    const p2 = getCase02Preferences(case02Store.getState());
    if (p1.language === p2.language && p1.reduceEffects === p2.reduceEffects) return;
    syncingPrefs = true;
    try {
      if (p2.language !== p1.language) {
        store.dispatch(setLanguage(p2.language));
      }
      if (p2.reduceEffects !== p1.reduceEffects) {
        store.dispatch(setReduceEffects(p2.reduceEffects));
      }
    } finally {
      syncingPrefs = false;
    }
  });

  return {
    ok: true,
    store,
    channel,
    presentation,
    port,
    audio: { gate, heartbeat },
    world: { store, channel, sound: worldSound },
    ui: { store, channel, pressureWriter: writers.pressure, sound: uiSound },
    case02: {
      store: case02Store,
      bridgeStore: case02BridgeStore,
      channel: case02Channel,
    },
  };
}

/**
 * Keeps `lang` of the document element equal to the Language Preference (R25.5):
 * set now and again on every change. Returns the function that stops following.
 */
export function syncDocumentLanguage(store: EngineStore, root: { lang: string }): () => void {
  const apply = (): void => {
    root.lang = getPreferences(store.getState()).language.toLowerCase();
  };
  apply();
  return store.subscribe(apply);
}
