// Beat 1 small fireworks and Reduce-effects still highlight (design
// "`src/ui/flashback`", R6.3, R18.3, R19.2, R19.5). Renders only while the
// `result` step of `beat1Result` is active (`index === 0` and not `done`),
// stacked at `BEAT1_EFFECT_Z_INDEX` below `.beat1-laptop-content`.
import { variantOf } from '../../presentation/effects';
import { SEQUENCES } from '../../presentation/sequences';
import { BEAT1_EFFECT_Z_INDEX } from './GreenFlash';
import { useReduceEffects, useStepRef } from './hooks';
import './greenFlash.css';

const RESULT_STEP = SEQUENCES.beat1Result.steps.findIndex((step) => step.id === 'result');

export function Fireworks() {
  const reduce = useReduceEffects();
  const ref = useStepRef();
  if (ref === null || ref.kind !== 'beat1Result' || ref.index !== RESULT_STEP || ref.status === 'done') {
    return null;
  }
  const variant = variantOf('beat1Flash', reduce);
  const isStill = variant.look === 'greenTintStillHighlight';
  const paused = ref.status === 'held';
  return (
    <div
      className={isStill ? 'fireworks fireworks--still' : 'fireworks fireworks--burst'}
      data-testid="fireworks"
      data-variant={isStill ? 'still' : 'burst'}
      data-paused={paused ? 'true' : 'false'}
      aria-hidden="true"
      style={{
        zIndex: BEAT1_EFFECT_Z_INDEX,
        animationPlayState: paused ? 'paused' : 'running',
      }}
    >
      {isStill ? null : (
        <>
          <span className="fireworks-burst fireworks-burst--left" />
          <span className="fireworks-burst fireworks-burst--right" />
          <span className="fireworks-burst fireworks-burst--top" />
        </>
      )}
    </div>
  );
}
