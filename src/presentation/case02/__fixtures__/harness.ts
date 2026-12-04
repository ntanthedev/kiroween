// Full presentation test harness wiring a real `Case02Store`,
// `createCase02PresentationContract`, configurable run-reset subscription order,
// `FakeClock`, and `FakeCase02Audio` (case-02-rewind-and-notebook/1.7).
import {
  bootCase02Engine,
  reachCase02Act2Solved,
} from '../../../engine/case02/__fixtures__/reach';
import {
  createCase02Store,
  getCase02RunId,
  pressCase02Reconstruct,
  type Case02State,
  type Case02Store,
} from '../../../engine/case02';
import {
  createCase02PresentationContract,
  type Case02ContractBundle,
} from '../../../interaction/case02PresentationContract';
import {
  createCase02PresentationController,
  type Case02PresentationController,
} from '../controller';
import { createFakeCase02Audio, type FakeCase02Audio } from './FakeCase02Audio';
import { createFakeClock, type FakeClock } from './FakeClock';

export type ResetOrder = 'resetBeforeController' | 'controllerBeforeReset';

export type CreateCase02PresentationHarnessOptions = {
  readonly initialState?: Case02State;
  readonly resetOrder?: ResetOrder;
  readonly storeWrapper?: (inner: Case02Store) => Case02Store;
};

export type Case02PresentationHarness = {
  readonly store: Case02Store;
  readonly contractBundle: Case02ContractBundle;
  readonly controller: Case02PresentationController;
  readonly clock: FakeClock;
  readonly audio: FakeCase02Audio;
  /** Enters ACT3 via `pressCase02Reconstruct()` when in solved ACT2. */
  pressReconstruct(): void;
  dispose(): void;
};

export function createCase02PresentationHarness(
  options: CreateCase02PresentationHarnessOptions = {},
): Case02PresentationHarness {
  const baseState = options.initialState ?? reachCase02Act2Solved();
  const rawStore = createCase02Store(baseState);
  const store = options.storeWrapper ? options.storeWrapper(rawStore) : rawStore;
  const contractBundle = createCase02PresentationContract();
  const clock = createFakeClock();
  const audio = createFakeCase02Audio(clock);
  const resetOrder = options.resetOrder ?? 'resetBeforeController';

  let trackedRunId = getCase02RunId(store.getState());
  const attachResetWatcher = (): (() => void) =>
    store.subscribe(() => {
      const nextRunId = getCase02RunId(store.getState());
      if (nextRunId !== trackedRunId) {
        trackedRunId = nextRunId;
        contractBundle.reset.resetCase02ForNewRun(nextRunId);
      }
    });

  let unsubReset: () => void;
  let controller: Case02PresentationController;

  if (resetOrder === 'resetBeforeController') {
    unsubReset = attachResetWatcher();
    controller = createCase02PresentationController({
      store,
      contract: contractBundle.contract,
      pause: contractBundle.pause,
      pressure: contractBundle.pressure,
      step: contractBundle.step,
      clock,
      audio,
    });
  } else {
    controller = createCase02PresentationController({
      store,
      contract: contractBundle.contract,
      pause: contractBundle.pause,
      pressure: contractBundle.pressure,
      step: contractBundle.step,
      clock,
      audio,
    });
    unsubReset = attachResetWatcher();
  }

  return {
    store,
    contractBundle,
    controller,
    clock,
    audio,
    pressReconstruct() {
      store.dispatch(pressCase02Reconstruct());
    },
    dispose() {
      unsubReset();
      controller.dispose();
    },
  };
}

export { bootCase02Engine, reachCase02Act2Solved };
