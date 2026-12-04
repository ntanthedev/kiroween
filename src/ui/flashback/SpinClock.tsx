// The spinning HUD clock of the rewind (design "`src/ui/flashback`", DD-10,
// R3.7, R18.2). While the rewind screen shows it runs a requestAnimationFrame
// loop reading `presentationClock.elapsedMs()` and rendering `spinClockLabel`,
// counting down from `23:40`. Once `spinClockLabel` returns `null` (at 3400 ms)
// or outside the rewind, it falls back to `getClockLabel`. Because presentation
// time freezes while held, the clock freezes on pause and resumes cleanly.
import { useEffect, useState } from 'react';
import { getClockLabel } from '../../engine';
import { t } from '../../locales/ui';
import { variantOf } from '../../presentation/effects';
import { spinClockLabel } from '../../presentation/rewindClock';
import { act3ScreenFor } from '../../presentation/router';
import { useEngineState } from '../hooks';
import {
  usePresentation,
  usePresentationLanguage,
  usePresentationSelector,
  useReduceEffects,
  useStepRef,
} from './hooks';

export function SpinClock() {
  const { controller, store } = usePresentation();
  const language = usePresentationLanguage();
  const reduce = useReduceEffects();
  const clockKey = usePresentationSelector(getClockLabel);
  const ref = useStepRef();
  const state = useEngineState(store);
  const rewinding = act3ScreenFor(state, ref).kind === 'rewind';
  const paused = ref?.status === 'held';
  const variant = variantOf('spinClock', reduce);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!rewinding || paused) return;
    let active = true;
    let frameId = 0;
    let lastLabel = spinClockLabel(controller.presentationClock.elapsedMs(), reduce);
    if (lastLabel === null) return;
    const tick = () => {
      if (!active) return;
      const next = spinClockLabel(controller.presentationClock.elapsedMs(), reduce);
      if (next !== lastLabel) {
        lastLabel = next;
        setTick((count) => count + 1);
      }
      if (next !== null) {
        frameId = window.requestAnimationFrame(tick);
      }
    };
    frameId = window.requestAnimationFrame(tick);
    return () => {
      active = false;
      window.cancelAnimationFrame(frameId);
    };
  }, [controller, rewinding, paused, reduce]);

  const spinText = rewinding ? spinClockLabel(controller.presentationClock.elapsedMs(), reduce) : null;
  const fallbackText = clockKey === null ? '' : t(language, clockKey);

  return (
    <span
      className="spin-clock"
      data-testid="spin-clock"
      data-variant={reduce ? 'reduced' : 'full'}
      data-step-ms={variant.stepMs}
    >
      {spinText ?? fallbackText}
    </span>
  );
}
