// The Effect_Layer (z-index band 10, R24.2, R23.11). Film grain, vignette, the
// one red border and the one heartbeat player, mounted from ACT1 through ACT4.
// Every element is `pointer-events: none` and below the HUD and Overlay layers,
// so no effect covers Evidence_Text of an open Overlay. The laptop Glitch is not
// here: the Laptop screen mounts it (investigation-room/10.1).
import type { EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { FilmGrain } from './FilmGrain';
import { HeartbeatPlayer, type HeartbeatAudio } from './HeartbeatPlayer';
import { RedBorder } from './RedBorder';
import { Vignette } from './Vignette';

export function EffectLayer({
  store,
  channel,
  audio,
}: {
  store: EngineStore;
  channel: InteractionChannel;
  audio: HeartbeatAudio;
}) {
  return (
    <div
      className="effect-layer"
      data-testid="effect-layer"
      style={{ position: 'absolute', inset: 0, zIndex: 10, pointerEvents: 'none', overflow: 'hidden' }}
    >
      <FilmGrain store={store} />
      <Vignette />
      <RedBorder store={store} channel={channel} />
      <HeartbeatPlayer store={store} channel={channel} audio={audio} />
    </div>
  );
}
