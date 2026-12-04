// The three ACT3 Consequence scenes (design "`src/ui/flashback`", R11.2 to
// R11.5, R11.7, R19.1, R20.1). Shows only the scene for the recorded outcome
// (`bad`, `neutral` or `best`), starting at the `scene` step of `consequence`,
// using the localized `FLASHBACK_UI_KEYS.scene*` caption keys. Under Reduce
// effects (`variantOf('consequenceScene', true)`), renders with no motion.
import type { Outcome } from '../../engine';
import { t } from '../../locales/ui';
import { variantOf } from '../../presentation/effects';
import { progressOf } from '../../presentation/progress';
import { adoptedStepFor } from '../../presentation/router';
import { SEQUENCES } from '../../presentation/sequences';
import { useEngineState } from '../hooks';
import { usePresentation, usePresentationLanguage, useReduceEffects, useStepRef } from './hooks';
import { FLASHBACK_UI_KEYS, type FlashbackUiKey } from './uiKeys';
import './consequenceScene.css';

const SCENE_STEP = SEQUENCES.consequence.steps.findIndex((step) => step.id === 'scene');

const SCENE_KEY: Readonly<Record<Outcome, FlashbackUiKey>> = {
  bad: FLASHBACK_UI_KEYS.sceneBad,
  neutral: FLASHBACK_UI_KEYS.sceneNeutral,
  best: FLASHBACK_UI_KEYS.sceneBest,
};

export type ConsequenceSceneProps = {
  readonly outcome: Outcome;
};

/** Purely decorative outcome emblem (no embedded text; R20.1, R24.1). */
function SceneIllustration({ outcome }: { readonly outcome: Outcome }) {
  if (outcome === 'bad') {
    return (
      <svg viewBox="0 0 64 64" width="48" height="48" focusable="false" aria-hidden="true">
        <rect x="10" y="10" width="24" height="44" rx="4" fill="#171214" stroke="#b84a40" strokeWidth="2.5" />
        <path d="M16 26 H28 M24 22 L28 26 L24 30" fill="none" stroke="#ff9c94" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="44" cy="36" r="12" fill="#2c1214" stroke="#d65e52" strokeWidth="2.5" />
        <line x1="36" y1="28" x2="52" y2="44" stroke="#ff9c94" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (outcome === 'neutral') {
    return (
      <svg viewBox="0 0 64 64" width="48" height="48" focusable="false" aria-hidden="true">
        <rect x="18" y="10" width="28" height="44" rx="5" fill="#090d0e" stroke="#a68b60" strokeWidth="2.5" />
        <rect x="23" y="16" width="18" height="30" rx="2" fill="#0f1516" stroke="#3c4d4d" strokeWidth="1.5" />
        <line x1="10" y1="16" x2="8" y2="26" stroke="#7d9096" strokeWidth="2" strokeLinecap="round" />
        <line x1="54" y1="20" x2="52" y2="30" stroke="#7d9096" strokeWidth="2" strokeLinecap="round" />
        <line x1="12" y1="38" x2="10" y2="48" stroke="#7d9096" strokeWidth="2" strokeLinecap="round" />
        <line x1="56" y1="40" x2="54" y2="50" stroke="#7d9096" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" width="48" height="48" focusable="false" aria-hidden="true">
      <rect x="10" y="16" width="22" height="30" rx="3" fill="#122620" stroke="#4f9470" strokeWidth="2.5" />
      <line x1="15" y1="24" x2="27" y2="24" stroke="#d4b47c" strokeWidth="2" strokeLinecap="round" />
      <line x1="15" y1="31" x2="25" y2="31" stroke="#88e6a3" strokeWidth="2" strokeLinecap="round" />
      <line x1="15" y1="38" x2="23" y2="38" stroke="#88e6a3" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M44 14 L55 19 V31 C55 40 49.5 46.5 44 50 C38.5 46.5 33 40 33 31 V19 Z"
        fill="#152b23"
        stroke="#d4b47c"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M39 32 L43 36 L50 27" fill="none" stroke="#88e6a3" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ConsequenceScene({ outcome }: ConsequenceSceneProps) {
  const { store } = usePresentation();
  const language = usePresentationLanguage();
  const reduce = useReduceEffects();
  const liveRef = useStepRef();
  const state = useEngineState(store);
  const effectiveRef = liveRef ?? adoptedStepFor(state);
  const { reached } = progressOf('consequence', effectiveRef);
  if (reached < SCENE_STEP) return null;

  const sceneKey = SCENE_KEY[outcome];
  const variant = variantOf('consequenceScene', reduce);
  const isStill = variant.look === 'stillScene';
  const paused = liveRef?.status === 'held';

  return (
    <div
      className={isStill ? 'consequence-scene consequence-scene--still' : 'consequence-scene consequence-scene--animated'}
      data-testid="consequence-scene"
      data-outcome={outcome}
      data-variant={isStill ? 'still' : 'full'}
      data-paused={paused ? 'true' : 'false'}
    >
      <div className="consequence-scene-visual" aria-hidden="true">
        <SceneIllustration outcome={outcome} />
      </div>
      <p
        className="consequence-scene-caption"
        data-testid="consequence-scene-caption"
        data-evidence={sceneKey}
      >
        {t(language, sceneKey)}
      </p>
    </div>
  );
}
