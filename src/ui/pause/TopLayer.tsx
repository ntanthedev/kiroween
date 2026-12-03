// The Top_Layer (z-index band 40, R11.10): the Pause_Menu while `pauseOpen` is
// true and the Restart_Confirmation while `getRestartConfirmation` is true,
// above every Overlay and the Effect_Layer. When neither is shown the layer
// passes pointer events through.
import { useSyncExternalStore } from 'react';
import { getRestartConfirmation, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { useSelector } from '../hooks';
import { PauseMenu } from './PauseMenu';
import { RestartConfirmation } from './RestartConfirmation';

export function TopLayer({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const contract = channel.presentationContract;
  const pauseOpen = useSyncExternalStore(contract.subscribe, contract.getPauseOpen);
  const restartConfirmation = useSelector(store, getRestartConfirmation);
  return (
    <div
      className="top-layer"
      data-testid="top-layer"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 40,
        pointerEvents: pauseOpen || restartConfirmation ? 'auto' : 'none',
      }}
    >
      {pauseOpen ? <PauseMenu store={store} channel={channel} /> : null}
      {restartConfirmation ? <RestartConfirmation store={store} /> : null}
    </div>
  );
}
