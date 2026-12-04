// Tool 3 — SourceDiffTracer & Corporate Registry Lookup inside MargaretComputer (OBJ_04, R12.6, R16.3, R16.4).
// Highlights the verbatim shared press-release clause ("According to the announcement…" / "Theo thông báo…")
// across both syndicated articles and checks the unlinked dissolved "Westbridge Support LLC" record -> E6.
import {
  CASE02_OBJ04_KEYS,
  CASE02_SIMULATED_BADGE_KEY,
  case02EvidenceTitleKey,
  checkSameNameBusiness,
  getCase02InspectionMarks,
  tracePublicArticles,
  type Case02Store,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import { activateProps } from '../../hooks';
import { useCase02Language, useCase02Selector } from '../hooks';

/** Side-by-side syndicated article clause tracer and corporate registry verifier for E6. */
export function SourceDiffTracer({ case02Store }: { case02Store: Case02Store }) {
  const language = useCase02Language(case02Store);
  const marks = useCase02Selector(case02Store, getCase02InspectionMarks);

  const badgeText = t(language, CASE02_SIMULATED_BADGE_KEY);
  const articleSourceTraced = marks?.articleSourceTraced === true;
  const sameNameChecked = marks?.sameNameChecked === true;
  const e6Collected = marks?.e6Collected === true;
  const sharedClause =
    language === 'VI' ? '“Theo thông báo…”' : '"According to the announcement…"';

  return (
    <div className="case02-tracer-tool" data-testid="case02-source-diff-tracer">
      <div className="case02-panel-meta">
        <span className="case02-simulated-badge" data-testid="simulated-dossier-badge">
          {badgeText}
        </span>
        {articleSourceTraced ? (
          <span
            className="case02-shared-clause-pill"
            data-testid="case02-e6-shared-clause"
            data-evidence="obj04-e6-shared-clause"
          >
            {sharedClause}
          </span>
        ) : null}
      </div>

      <h3>{t(language, CASE02_OBJ04_KEYS.tab3Title)}</h3>

      <div className="case02-tracer-articles">
        <article
          className={`case02-log-box case02-diff-card${articleSourceTraced ? ' is-highlighted' : ''}`}
          data-testid="case02-e6-article-1"
          data-highlighted={articleSourceTraced ? 'true' : 'false'}
        >
          <p data-evidence="obj04-tab3-article1">{t(language, CASE02_OBJ04_KEYS.tab3Article1)}</p>
        </article>

        <article
          className={`case02-log-box case02-diff-card${articleSourceTraced ? ' is-highlighted' : ''}`}
          data-testid="case02-e6-article-2"
          data-highlighted={articleSourceTraced ? 'true' : 'false'}
        >
          <p data-evidence="obj04-tab3-article2">{t(language, CASE02_OBJ04_KEYS.tab3Article2)}</p>
        </article>
      </div>

      <div className="case02-tool-actions">
        <button
          type="button"
          className="case02-device-action-btn"
          data-testid="case02-e6-trace-articles"
          aria-pressed={articleSourceTraced}
          data-checked={articleSourceTraced ? 'true' : 'false'}
          {...activateProps(() => case02Store.dispatch(tracePublicArticles()))}
        >
          {articleSourceTraced
            ? `✓ ${t(language, CASE02_OBJ04_KEYS.tab3TraceAction)}`
            : t(language, CASE02_OBJ04_KEYS.tab3TraceAction)}
        </button>
      </div>

      <div className="case02-log-box case02-registry-card" data-testid="case02-e6-registry-card">
        <p data-evidence="obj04-tab3-business">
          {t(language, CASE02_OBJ04_KEYS.tab3BusinessResult)}
        </p>
      </div>

      <div className="case02-tool-actions">
        <button
          type="button"
          className="case02-device-action-btn"
          data-testid="case02-e6-check-business"
          aria-pressed={sameNameChecked}
          data-checked={sameNameChecked ? 'true' : 'false'}
          {...activateProps(() => case02Store.dispatch(checkSameNameBusiness()))}
        >
          {sameNameChecked
            ? `✓ ${t(language, CASE02_OBJ04_KEYS.tab3BusinessAction)}`
            : t(language, CASE02_OBJ04_KEYS.tab3BusinessAction)}
        </button>
        {e6Collected ? (
          <span
            className="case02-verified-pill"
            data-testid="case02-e6-collected-badge"
            data-evidence="obj04-e6-badge"
          >
            {t(language, case02EvidenceTitleKey('E6'))}
          </span>
        ) : null}
      </div>
    </div>
  );
}
