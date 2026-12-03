// The Overlay layer (z-index band 30, R11.*). It renders the Object_Screen named
// by `channel.overlay`: the OBJ_01 close-up, the wastebasket, the cabinet, the
// laptop, the phone and the Notebook. When nothing is open the layer passes
// pointer events through to the Canvas below.
//
// `sound` and `pressureWriter` come from the Composition_Root. Without `sound` the
// laptop is silent. The phone needs `pressureWriter` (its thread 2 flood writes the
// pressure), so it is drawn only when one is given.
import type { EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import type { PressureWriter } from '../../interaction/presentationContract';
import { useChannel } from '../hooks';
import type { UiSound } from '../sound';
import { Cabinet } from './Cabinet';
import { Laptop } from './Laptop';
import { Notebook } from './Notebook';
import { Obj01Closeup } from './Obj01Closeup';
import { Phone } from './Phone';
import { Wastebasket } from './Wastebasket';

const SILENT: UiSound = { play: () => undefined, stopAll: () => undefined };

export function OverlayLayer({
  store,
  channel,
  sound = SILENT,
  pressureWriter,
}: {
  store: EngineStore;
  channel: InteractionChannel;
  sound?: UiSound;
  pressureWriter?: PressureWriter;
}) {
  const overlay = useChannel(channel.overlay);
  return (
    <div
      className="overlay-layer"
      data-testid="overlay-layer"
      style={{ pointerEvents: overlay === null ? 'none' : 'auto' }}
    >
      {overlay === 'OBJ_01' ? <Obj01Closeup store={store} channel={channel} /> : null}
      {overlay === 'WASTEBASKET' ? <Wastebasket store={store} channel={channel} /> : null}
      {overlay === 'CABINET' ? <Cabinet store={store} channel={channel} /> : null}
      {overlay === 'LAPTOP' ? <Laptop store={store} channel={channel} sound={sound} /> : null}
      {overlay === 'PHONE' && pressureWriter !== undefined ? (
        <Phone store={store} channel={channel} pressureWriter={pressureWriter} />
      ) : null}
      {overlay === 'NOTEBOOK' ? <Notebook store={store} channel={channel} /> : null}
    </div>
  );
}
