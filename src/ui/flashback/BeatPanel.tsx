// The common frame of a Beat panel (design "`src/ui/flashback`", R5.5, R19.1).
// It shows the narration of `getBeatContentKeys` as Evidence_Text, a body slot
// for the Beat's own items, the explanation once the panel says so, and a
// Continue slot. It has no back, close or skip control. The narration is the
// content of Beats 1 to 3; Beat 4's content keys are the officer message and
// Minh's call, which its panel shows by step (R9.2), so the frame leaves them
// out. When the panel shows the explanation is the panel's decision, taken from
// its sequence progress (R12.5); the Engine decides whether one exists.
import type { ReactNode } from 'react';
import { getBeatContentKeys } from '../../engine';
import { t } from '../../locales/ui';
import { usePresentationLanguage, usePresentationSelector } from './hooks';
export type BeatPanelProps = {
  /** The Beat's own items. */
  readonly children?: ReactNode;
  /** True once the panel's `explanation` step is reached. Default false. */
  readonly explanationVisible?: boolean;
  /** The Continue_Control, when the panel shows it. */
  readonly continueSlot?: ReactNode;
};
export function BeatPanel({ children, explanationVisible = false, continueSlot }: BeatPanelProps) {
  const language = usePresentationLanguage();
  const content = usePresentationSelector(getBeatContentKeys);
  if (content === null) return null;
  const showExplanation = explanationVisible && content.explanationKey !== null;
  return (
    <section className="beat-panel" data-testid="beat-panel" data-beat={content.beat}>
      {content.beat === 4
        ? null
        : content.contentKeys.map((key) => (
            <p key={key} className="beat-narration" data-testid="beat-narration" data-evidence={key}>
              {t(language, key)}
            </p>
          ))}
      {children === undefined ? null : (
        <div className="beat-body" data-testid="beat-body">
          {children}
        </div>
      )}
      {showExplanation && content.explanationKey !== null ? (
        <p className="beat-explanation" data-testid="beat-explanation" data-evidence={content.explanationKey}>
          {t(language, content.explanationKey)}
        </p>
      ) : null}
      {continueSlot === undefined || continueSlot === null ? null : (
        <div className="beat-continue" data-testid="beat-continue">
          {continueSlot}
        </div>
      )}
    </section>
  );
}
