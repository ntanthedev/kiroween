// 4-Pillar Epistemic Review panel for Case #02 ACT4 *The Notebook*
// (case-02-rewind-and-notebook/8.1; design §6.1, Property 13, R13.1, R13.2, R17.5).
//
// Strictly isolated from Case #01 scoring: renders qualitative tier badges
// (`EXEMPLARY`, `VERIFIED`, `NEEDS_ATTENTION`) and run-specific explanations with
// zero numeric point total and zero Case #01 scoring imports.
import type {
  Case02Language,
  Case02PillarReview,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import { FLASHBACK_UI_KEYS } from '../../flashback/uiKeys';

export type Case02EpistemicReviewProps = {
  readonly language: Case02Language;
  readonly pillarReviews: readonly Case02PillarReview[];
};

export function Case02EpistemicReview({
  language,
  pillarReviews,
}: Case02EpistemicReviewProps) {
  return (
    <section
      className="case02-epistemic-review"
      data-testid="case02-epistemic-review"
      aria-labelledby="case02-epistemic-heading"
    >
      <h2 id="case02-epistemic-heading">
        {t(language, FLASHBACK_UI_KEYS.debriefSkills)}
      </h2>

      <div className="case02-pillars-grid">
        {pillarReviews.map((pillar) => (
          <article
            key={pillar.pillarId}
            className="case02-pillar-card"
            data-testid={`case02-pillar-${pillar.pillarId}`}
            data-tier={pillar.tier}
          >
            <div className="case02-pillar-header">
              <h3 className="case02-pillar-title">
                {t(language, pillar.titleKey)}
              </h3>
              <span
                className="case02-pillar-tier"
                data-testid={`case02-pillar-tier-${pillar.pillarId}`}
                data-tier={pillar.tier}
              >
                {t(language, pillar.tierKey)}
              </span>
            </div>
            <p
              className="case02-pillar-summary"
              data-testid={`case02-pillar-summary-${pillar.pillarId}`}
            >
              {t(language, pillar.summaryKey)}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
