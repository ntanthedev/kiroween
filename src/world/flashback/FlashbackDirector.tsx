// The ACT3 scene slot (design "Present props and the switch", DD-17). From the
// ACT3_Handoff `src/app` puts this component in the Canvas's scene slot. It
// computes the Room look from the Engine state and the stored step, mounts the
// Present dressing until the rewind `switch` step and the Flashback props and
// lights from it on, and mounts the camera rig. In ACT4 it keeps the last
// framing and shows no interactive prop; no camera writer acts there. The Reduce
// fade of the Present lights is `PresentProps`' own: no clock or step is passed.
// Not rendered in jsdom (no WebGL); the rules are tested in the pure modules.
import { useMemo } from 'react';
import { getBeat, getConsequence, getPhase } from '../../engine';
import type { PresentationClock } from '../../presentation/controller';
import { adoptedStepFor, readStep } from '../../presentation/router';
import { useChannelValue, useEngineSelector, useWorld } from '../hooks';
import { PresentProps } from '../room/Room';
// cameraRig.ts and CameraRig.tsx differ only in case, so './CameraRig' resolves to the .ts file on a
// case-insensitive file system. The explicit extension names the component on every platform.
// @ts-expect-error TS5097: the project does not enable allowImportingTsExtensions.
import { CameraRig } from './CameraRig.tsx';
import { reachedSteps } from './cameraRig';
import { FlashbackLights } from './FlashbackLights';
import { FlashbackProps } from './FlashbackProps';
import { roomLookFor, scenePlanFor } from './roomLook';

export type FlashbackDirectorProps = {
  presentationClock: PresentationClock;
};

export function FlashbackDirector({ presentationClock }: FlashbackDirectorProps) {
  const { store, channel } = useWorld();
  const contract = channel.presentationContract;
  const phase = useEngineSelector(store, getPhase);
  const beat = useEngineSelector(store, getBeat);
  const outcome = useEngineSelector(store, (state) => getConsequence(state)?.outcome ?? null);
  // Re-render when the controller writes a step; the value itself is read below.
  const source = useMemo(() => ({ subscribe: contract.subscribe, get: contract.getSnapshot }), [contract]);
  useChannelValue(source);

  const state = store.getState();
  // A fresh mount in ACT3 with no stored step adopts the `done` step of the shown screen, as the router does.
  const ref = readStep(state, contract) ?? (phase === 'ACT3' ? adoptedStepFor(state) : null);
  const { rewindStep, beat3Step } = reachedSteps(ref);

  const look = useMemo(
    () => roomLookFor({ phase, beat, outcome, rewindStep, beat3Step }),
    [phase, beat, outcome, rewindStep, beat3Step],
  );
  const plan = scenePlanFor(look, rewindStep);

  return (
    <>
      {plan.present !== null && <PresentProps visible={plan.present.visible} lighting={plan.present.lighting} />}
      {plan.flashback && (
        <>
          <FlashbackProps look={look} />
          <FlashbackLights look={look} />
        </>
      )}
      <CameraRig look={look} presentationClock={presentationClock} />
    </>
  );
}
