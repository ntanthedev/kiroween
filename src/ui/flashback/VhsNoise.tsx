// Non-interactive VHS noise layer for the SCARE_05 rewind (design
// "`src/ui/flashback`", R3.1, R18.2, R19.2, R19.5). Renders only from the
// `noise` step of `rewind` until the sequence finishes (`status !== 'done'`),
// stacked inside RewindScreen below the ACT3 HUD text. Under Reduce effects
// (`variantOf('vhsNoise', true)`) it renders a still dim overlay with no motion.
import { variantOf } from '../../presentation/effects';
import { SEQUENCES } from '../../presentation/sequences';
import { useReduceEffects, useStepRef } from './hooks';
import './vhsNoise.css';

const NOISE_STEP = SEQUENCES.rewind.steps.findIndex((step) => step.id === 'noise');

export function VhsNoise() {
  const reduce = useReduceEffects();
  const ref = useStepRef();
  if (ref === null || ref.kind !== 'rewind' || ref.status === 'done' || ref.index < NOISE_STEP) {
    return null;
  }
  const variant = variantOf('vhsNoise', reduce);
  const dataVariant = variant.look === 'stillDimOverlay' ? 'still' : 'full';
  return (
    <div
      className="act3-effect vhs-noise"
      data-testid="vhs-noise"
      data-variant={dataVariant}
      data-paused={ref.status === 'held' ? 'true' : 'false'}
      aria-hidden="true"
    />
  );
}
