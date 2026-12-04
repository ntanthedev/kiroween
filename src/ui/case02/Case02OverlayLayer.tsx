// Case #02 Overlay layer (z-index band 30): mounts the active ACT1 prop
// screen or Journal from `channel.overlay` and passes pointer events through
// to the Canvas when closed (R7.9, R15.2, DD-8).
import type { EngineStore } from '../../engine';
import type { Case02Store } from '../../engine/case02';
import type { InteractionChannel } from '../../interaction/channel';
import { useChannel } from '../hooks';
import { Case02Journal } from './overlays/Case02Journal';
import { InvoicesOverlay } from './overlays/InvoicesOverlay';
import { MantelKeepsakeOverlay } from './overlays/MantelKeepsakeOverlay';
import { MargaretComputer } from './overlays/MargaretComputer';
import { MargaretPhone } from './overlays/MargaretPhone';
import { NotebookCloseup } from './overlays/NotebookCloseup';

/** Renders the open Case #02 prop overlay or Journal when `channel.overlay` is set. */
export function Case02OverlayLayer({
  case02Store,
  bridgeStore,
  channel,
}: {
  case02Store: Case02Store;
  bridgeStore: EngineStore;
  channel: InteractionChannel;
}) {
  const overlay = useChannel(channel.overlay);

  return (
    <div
      className="overlay-layer"
      data-testid="overlay-layer"
      style={{ pointerEvents: overlay === null ? 'none' : 'auto' }}
    >
      {overlay === 'OBJ_01' ? (
        <NotebookCloseup
          case02Store={case02Store}
          bridgeStore={bridgeStore}
          channel={channel}
        />
      ) : null}
      {overlay === 'WASTEBASKET' ? (
        <InvoicesOverlay
          case02Store={case02Store}
          bridgeStore={bridgeStore}
          channel={channel}
        />
      ) : null}
      {overlay === 'CABINET' ? (
        <MantelKeepsakeOverlay
          case02Store={case02Store}
          bridgeStore={bridgeStore}
          channel={channel}
        />
      ) : null}
      {overlay === 'LAPTOP' ? (
        <MargaretComputer
          case02Store={case02Store}
          bridgeStore={bridgeStore}
          channel={channel}
        />
      ) : null}
      {overlay === 'PHONE' ? (
        <MargaretPhone
          case02Store={case02Store}
          bridgeStore={bridgeStore}
          channel={channel}
        />
      ) : null}
      {overlay === 'NOTEBOOK' ? (
        <Case02Journal
          case02Store={case02Store}
          bridgeStore={bridgeStore}
          channel={channel}
        />
      ) : null}
    </div>
  );
}
