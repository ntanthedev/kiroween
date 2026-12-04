// Beat 1 green flash and Reduce-effects gradual green tint (design
// "`src/ui/flashback`", R6.3, R18.3, R18.7, R19.2, R19.5). Renders only while
// the `result` step of `beat1Result` is active (`index === 0` and not `done`),
// below `.beat1-laptop-content`, so Evidence_Text keeps its contrast and a
// remount at `done` never replays the effect.
import { variantOf } from '../../presentation/effects';
import { SEQUENCES } from '../../presentation/sequences';
import { useReduceEffects, useStepRef } from './hooks';
import './greenFlash.css';

const RESULT_STEP = SEQUENCES.beat1Result.steps.findIndex((step) => step.id === 'result');

/** Stacking order inside `.beat1-laptop`: effects below Evidence_Text (R19.2). */
export const BEAT1_EFFECT_Z_INDEX = 0;
export const BEAT1_TEXT_Z_INDEX = 1;
/** Single flash duration in ms (iteration count 1: never exceeds R18.7). */
export const GREEN_FLASH_DURATION_MS = 380;
/** Minimum duration in ms of the gradual green tint under Reduce effects (R18.3). */
export const GREEN_TINT_MIN_MS = 500;

export function GreenFlash() {
  const reduce = useReduceEffects();
  const ref = useStepRef();
  if (ref === null || ref.kind !== 'beat1Result' || ref.index !== RESULT_STEP || ref.status === 'done') {
    return null;
  }
  const variant = variantOf('beat1Flash', reduce);
  const isTint = variant.look === 'greenTintStillHighlight';
  const durationMs = isTint ? Math.max(variant.fadeMs ?? GREEN_TINT_MIN_MS, GREEN_TINT_MIN_MS) : GREEN_FLASH_DURATION_MS;
  const paused = ref.status === 'held';
  return (
    <div
      className={isTint ? 'green-flash green-flash--tint' : 'green-flash green-flash--flash'}
      data-testid="green-flash"
      data-variant={isTint ? 'tint' : 'flash'}
      data-duration-ms={durationMs}
      data-paused={paused ? 'true' : 'false'}
      aria-hidden="true"
      style={{
        zIndex: BEAT1_EFFECT_Z_INDEX,
        animationDuration: `${durationMs}ms`,
        animationPlayState: paused ? 'paused' : 'running',
      }}
    />
  );
}
