// Message-arrival motion and Reduce-effects motionless highlight (design
// "`src/ui/flashback`", R7.2, R18.4, R19.3, R19.4). Wraps an item that appears
// at a step in Beats 2-4, rendering the requested semantic element (`li`, `p`,
// `div`) so list and grid structure and node identity remain stable across steps.
// Animates `translateY` only (opacity stays 1, scale stays 1) in full mode, and
// shows a motionless highlight (`data-variant="still"`) under Reduce effects.
// Items already shown, adopted (`ref === null` or `status === 'done'`), or
// rendered after a remount play no arrival.
import { useEffect, useState, type ReactNode } from 'react';
import { getRunIdentity } from '../../engine';
import type { SequenceKind } from '../../interaction/presentationContract';
import type { PresentationController } from '../../presentation/controller';
import { variantOf } from '../../presentation/effects';
import { usePresentation, usePresentationSelector, useReduceEffects, useStepRef } from './hooks';
import './arrivals.css';

export type MessageArrivalTag = 'div' | 'li' | 'p';
export type ArrivalEffectId = 'messageArrival' | 'beat3Shake';

/** Duration in ms of the full-mode translateY arrival animation. */
export const ARRIVAL_MOTION_MS = 220;

/**
 * Tracks `(runId, kind, step, itemId)` arrivals already claimed per controller,
 * keyed to the mounting component instance's unique token. Live re-renders of
 * the same instance (Language switch, Reduce effects toggle, Pause open/close,
 * StrictMode effect replay) keep their token; a remount gets a new token and
 * therefore plays no arrival.
 */
const claimedByController = new WeakMap<PresentationController, Map<string, symbol>>();

function claimMapFor(controller: PresentationController): Map<string, symbol> {
  let map = claimedByController.get(controller);
  if (map === undefined) {
    map = new Map();
    claimedByController.set(controller, map);
  }
  return map;
}

export type MessageArrivalProps = {
  readonly kind: SequenceKind;
  readonly step: number;
  /** Disambiguates items that share the same `(kind, step)`. */
  readonly itemId?: string;
  /** Catalogue effect driving this item. Default `'messageArrival'`. */
  readonly effect?: ArrivalEffectId;
  /** Semantic HTML tag so lists and grids keep direct children. Default `'div'`. */
  readonly as?: MessageArrivalTag;
  readonly className?: string;
  readonly children: ReactNode;
  readonly 'data-testid'?: string;
  readonly 'data-evidence'?: string;
  readonly 'data-index'?: number;
};

export function MessageArrival({
  kind,
  step,
  itemId = '',
  effect = 'messageArrival',
  as = 'div',
  className,
  children,
  'data-testid': dataTestId,
  'data-evidence': dataEvidence,
  'data-index': dataIndex,
}: MessageArrivalProps) {
  const { controller } = usePresentation();
  const runId = usePresentationSelector(getRunIdentity);
  const reduce = useReduceEffects();
  const ref = useStepRef();
  const [instanceToken] = useState(() => Symbol('message-arrival'));

  const atStep = ref !== null && ref.kind === kind && ref.index === step && ref.status !== 'done';
  const key = `${runId}:${kind}:${step}:${itemId}`;
  const claims = claimMapFor(controller);
  const owner = claims.get(key);
  const isRemountedStep = owner !== undefined && owner !== instanceToken;
  const active = atStep && !isRemountedStep;

  useEffect(() => {
    if (atStep && !claims.has(key)) {
      claims.set(key, instanceToken);
    }
  }, [atStep, claims, instanceToken, key]);

  let mode: 'none' | 'full' | 'still' = 'none';
  if (active) {
    const variant = variantOf(effect, reduce);
    if (effect === 'beat3Shake') {
      if (variant.look === 'motionlessHighlight') mode = 'still';
    } else {
      mode = variant.look === 'appear' ? 'still' : 'full';
    }
  }

  const classes = [
    className,
    'message-arrival',
    mode === 'full' ? 'message-arrival--motion' : undefined,
    mode === 'still' ? 'message-arrival--highlight' : undefined,
  ]
    .filter((part): part is string => part !== undefined && part !== '')
    .join(' ');

  const paused = ref?.status === 'held';
  const commonProps = {
    className: classes,
    'data-testid': dataTestId ?? 'message-arrival',
    'data-evidence': dataEvidence,
    'data-index': dataIndex,
    'data-arrival': mode === 'none' ? undefined : 'active',
    'data-variant': mode === 'none' ? undefined : mode,
    'data-paused': mode === 'none' ? undefined : paused ? 'true' : 'false',
  };

  if (as === 'li') return <li {...commonProps}>{children}</li>;
  if (as === 'p') return <p {...commonProps}>{children}</p>;
  return <div {...commonProps}>{children}</div>;
}
