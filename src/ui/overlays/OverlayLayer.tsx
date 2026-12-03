// The Overlay layer (z-index band 30, R11.*). It renders the Object_Screen named
// by `channel.overlay`; IR-M1 has the OBJ_01 close-up only. When nothing is open
// the layer passes pointer events through to the Canvas below.
import type { EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { useChannel } from '../hooks';
import { Obj01Closeup } from './Obj01Closeup';

export function OverlayLayer({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const overlay = useChannel(channel.overlay);
  return (
    <div
      className="overlay-layer"
      data-testid="overlay-layer"
      style={{ pointerEvents: overlay === null ? 'none' : 'auto' }}
    >
      {overlay === 'OBJ_01' ? <Obj01Closeup store={store} channel={channel} /> : null}
    </div>
  );
}
