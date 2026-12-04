// The Consequences of the two choices the player did not make (R15.1 to R15.3,
// R19.1), under the heading `ui.debrief.alternatives`. Each shows its title,
// text and money result. The content is read-only: it has no button and
// dispatches nothing. The Debrief_Screen passes `alternativeConsequences` from
// the `getDebrief` result.
import type { ConsequenceView } from '../../engine';
import { t, type UiLanguage } from '../../locales/ui';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';

export type AlternativeConsequencesProps = {
  language: UiLanguage;
  alternatives: readonly ConsequenceView[];
};

export function AlternativeConsequences({ language, alternatives }: AlternativeConsequencesProps) {
  return (
    <section
      className="debrief-alternatives"
      data-testid="debrief-alternatives"
      aria-labelledby="debrief-alternatives-heading"
    >
      <h2 id="debrief-alternatives-heading" data-evidence="debrief-alternatives-heading">
        {t(language, FLASHBACK_UI_KEYS.debriefAlternatives)}
      </h2>
      {alternatives.map((alternative) => (
        <article
          key={alternative.outcome}
          className="debrief-alternative"
          data-testid="debrief-alternative"
          data-outcome={alternative.outcome}
        >
          <h3 data-evidence={`debrief-alternative-${alternative.outcome}-title`}>{t(language, alternative.titleKey)}</h3>
          <p data-evidence={`debrief-alternative-${alternative.outcome}-text`}>{t(language, alternative.textKey)}</p>
          <p data-evidence={`debrief-alternative-${alternative.outcome}-money`}>{t(language, alternative.moneyKey)}</p>
        </article>
      ))}
    </section>
  );
}
