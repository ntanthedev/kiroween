// The Engine's public API (design "Module layout"). World, UI, src/cases and
// src/app import the Engine from this file, not from its inner modules.
//
// A module whose exports are all public is re-exported with `export *`, so what
// a later task adds to it, such as new Selectors in selectors.ts or
// `requiredTextKeys` in textkeys.ts (task 5.1), becomes public without an edit
// here. state.ts and reducer.ts also hold Engine-internal code (`freshRun`,
// `freshEngine`, `addToIdSet` and the Phase handler types `EventDraft`, `Emit`,
// `HandlerContext`, `PhaseHandler`), so only their public names are listed.
// `freshEngine` skips validation, which is why `createEngine` is the only way in.

// Validated Case_Data -> Engine state -> the shared Engine_Store.
export { createEngine } from './state';
export type {
  CaseData,
  CreateEngineResult,
  EngineLoadError,
  EngineState,
  Hint,
  IdSet,
  Preferences,
  RunState,
  ValidationIssue,
  ValidationResult,
} from './state';
export * from './store';

// The pure reducer: `dispatch(state, action)` returns the next state and the
// events, without notifying anyone. World and UI dispatch through the store.
export { dispatch } from './reducer';
export type { DispatchResult } from './reducer';

// Selectors and the view types they return.
export * from './selectors';

// The Action union and one constructor per Action.
export * from './actions';

// IDs, Phases and transitions, Engine_Events, the Case_Catalog, Text_Keys.
export * from './ids';
export * from './phase';
export * from './events';
export * from './catalog';
export * from './textkeys';

/**
 * A fixed label for this module. `src/engine/smoke.test.ts` (task 1.1) imports
 * it to show that the toolchain loads the public API. No game code uses it.
 */
export const ENGINE_MODULE = 'case-engine/engine' as const;
