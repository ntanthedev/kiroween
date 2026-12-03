// The five Skill_Results of the Debrief_Screen (R13.2, R13.3, R19.1). They come
// in the order `getDebrief` returns them, each with its skill name, its
// Skill_Level label and its "what you did" line, and there is no total score.
// The non-blaming line sits beside "Evaluate" while `mistakenTransferLineKey`
// is set, and the share invitation beside "Share responsibly" while
// `shareInviteKey` is set. The component reads no Selector: the Debrief_Screen
// passes the matching part of the `getDebrief` result.
import type { SkillResultView, TextKey } from '../../engine';
import { t, type UiLanguage } from '../../locales/ui';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';

export type SkillResultsProps = {
  language: UiLanguage;
  results: readonly SkillResultView[];
  mistakenTransferLineKey: TextKey | null;
  shareInviteKey: TextKey | null;
};

export function SkillResults({ language, results, mistakenTransferLineKey, shareInviteKey }: SkillResultsProps) {
  return (
    <section className="debrief-skills" data-testid="debrief-skills" aria-labelledby="debrief-skills-heading">
      <h2 id="debrief-skills-heading" data-evidence="debrief-skills-heading">
        {t(language, FLASHBACK_UI_KEYS.debriefSkills)}
      </h2>
      <ul className="debrief-skill-list">
        {results.map((result) => {
          const extraKey =
            result.skill === 'evaluate'
              ? mistakenTransferLineKey
              : result.skill === 'shareResponsibly'
                ? shareInviteKey
                : null;
          return (
            <li
              key={result.skill}
              className="debrief-skill"
              data-testid="debrief-skill"
              data-skill={result.skill}
              data-level={result.level}
            >
              <h3 data-evidence={`debrief-skill-${result.skill}-name`}>{t(language, result.skillNameKey)}</h3>
              <p data-evidence={`debrief-skill-${result.skill}-level`}>{t(language, result.levelKey)}</p>
              <p data-evidence={`debrief-skill-${result.skill}-line`}>{t(language, result.lineKey)}</p>
              {extraKey !== null ? (
                <p data-testid="debrief-skill-extra" data-evidence={`debrief-skill-${result.skill}-extra`}>
                  {t(language, extraKey)}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
