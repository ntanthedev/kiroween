// The ACT1/ACT2 `pressure` writer (DD-14, R23.4, R29.2). It is UI-side because the
// trigger needs the phone thread on screen, which the Engine does not record.
// While `active` it writes `pressure` on at `FLOOD_HEARTBEAT_MS`, tagged with the
// current Run; it writes off in the same commit when `active` turns false or the
// component unmounts (phone closed, thread switched, Close_Verify). It never
// reads `pauseOpen`: a pause holds the border and the heartbeat in the readers and
// leaves `pressure` unchanged, so this writer sends nothing when a pause opens or closes.
import { useLayoutEffect } from 'react';
import { getRunIdentity, type EngineStore } from '../../engine';
import type { PressureWriter } from '../../interaction/presentationContract';
import { useSelector } from '../hooks';
/** The pulse rhythm of the TRAP_01 flood, in milliseconds. Tunable. */
export const FLOOD_HEARTBEAT_MS = 600;
export function FloodPressureSource({
  store,
  pressureWriter,
  active,
}: {
  store: EngineStore;
  pressureWriter: PressureWriter;
  active: boolean;
}) {
  const runId = useSelector(store, getRunIdentity);
  useLayoutEffect(() => {
    if (!active) return undefined;
    pressureWriter.set(runId, { on: true, periodMs: FLOOD_HEARTBEAT_MS });
    return () => pressureWriter.set(runId, { on: false });
  }, [active, runId, pressureWriter]);
  return null;
}
