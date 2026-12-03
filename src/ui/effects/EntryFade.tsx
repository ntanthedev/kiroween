// The section 4 entry transition, UI half (R6.4, R6.5): while the World plays
// the Scripted_Camera_Move into the Room (`channel.transitionPlaying` true in
// ACT1) a black cover fades out, the door lock clicks and then the rain starts.
// The cover is a gradual change, not a flash, so Reduce effects keeps it as is.
// It takes no input and hides no evidence: it is gone before any screen opens.
import { useEffect, useState } from 'react';
import { getPhase, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { useChannel, useSelector } from '../hooks';
import type { UiSound } from '../sound';

/** How long the cover takes to fade out; the camera move in `src/world/scriptedMove.ts` lasts as long. */
export const ENTRY_FADE_MS = 1500;
/** The rain starts this long after the door lock click. */
export const RAIN_AFTER_CLICK_MS = 500;
// Lets the browser paint the opaque cover once before its opacity starts to change.
const START_DELAY_MS = 30;

export function EntryFade({
  store,
  channel,
  sound,
}: {
  store: EngineStore;
  channel: InteractionChannel;
  sound: UiSound;
}) {
  const phase = useSelector(store, getPhase);
  const transitionPlaying = useChannel(channel.transitionPlaying);
  const active = transitionPlaying && phase === 'ACT1';
  const [fading, setFading] = useState(false);

  // Every start of a transition plays the click, then the rain, once each.
  useEffect(() => {
    if (!active) return;
    sound.play('doorLockClick');
    const rain = setTimeout(() => sound.play('rain'), RAIN_AFTER_CLICK_MS);
    return () => clearTimeout(rain);
  }, [active, sound]);

  useEffect(() => {
    if (!active) {
      setFading(false);
      return;
    }
    const start = setTimeout(() => setFading(true), START_DELAY_MS);
    return () => clearTimeout(start);
  }, [active]);

  if (!active) return null;
  return (
    <div
      data-testid="entry-fade"
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        background: '#000',
        pointerEvents: 'none',
        opacity: fading ? 0 : 1,
        transition: `opacity ${ENTRY_FADE_MS - START_DELAY_MS}ms ease-out`,
      }}
    />
  );
}
