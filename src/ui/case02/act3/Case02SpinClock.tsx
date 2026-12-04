// Rewinding HUD clock (`20:45 -> 19:12`) for Case #02 ACT3
// (case-02-rewind-and-notebook/6.1; design §2.4, §4, R3.2, R3.6, R5.3, R18.2).
//
// Reads `presentationClock.elapsedMs()` via `requestAnimationFrame` while `rewind`
// is running, freezes while `pauseOpen` is `true`, and switches to `t(language, clockKey)`
// once `case02SpinClockLabel` returns `null` or `rewind` completes.
import { useEffect, useState } from 'react';
import {
  getCase02ClockKey,
  getCase02Preferences,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import { case02SpinClockLabel } from '../../../presentation/case02';
import {
  useCase02PauseOpen,
  useCase02Presentation,
  useCase02StepRef,
  useCase02StoreSelector,
} from './context';

export function Case02SpinClock() {
  const { store, controller } = useCase02Presentation();
  const language = useCase02StoreSelector(store, (s) => getCase02Preferences(s).language);
  const reduceEffects = useCase02StoreSelector(
    store,
    (s) => getCase02Preferences(s).reduceEffects,
  );
  const clockKey = useCase02StoreSelector(store, getCase02ClockKey);
  const stepRef = useCase02StepRef();
  const pauseOpen = useCase02PauseOpen();

  const isRewinding =
    stepRef !== null && stepRef.kind === 'rewind' && stepRef.status !== 'done';

  const [, setTick] = useState(0);

  useEffect(() => {
    if (!isRewinding || pauseOpen) return undefined;
    let rafId = 0;
    const loop = () => {
      setTick((n) => (n + 1) % 1_000_000);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isRewinding, pauseOpen]);

  const spinText = isRewinding
    ? case02SpinClockLabel(controller.presentationClock.elapsedMs(), reduceEffects)
    : null;
  const display = spinText ?? (clockKey !== null ? t(language, clockKey) : '');

  return (
    <span
      className="case02-act3-clock"
      data-testid="case02-spin-clock"
      data-spinning={spinText !== null ? 'true' : 'false'}
    >
      {display}
    </span>
  );
}
