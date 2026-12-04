// The Debrief_Screen of ACT4 (R2.2, R13.2 to R13.8, R15.1, R19.1). It reads only
// `getDebrief` and `getPreferences` (through `useLanguage`) and shows, in this
// order: the heading, the DECODED stamp, the four timeline steps in the order
// `getDebrief` returns them, the Skill_Results, the Alternative_Consequences,
// the news links, the "you were scammed" line, the fiction note, the Language
// control and the two Restart_Actions. It shows no title of the chosen ending
// and no total score. On mount, keyboard focus moves onto the heading, so no
// Restart_Action, link or download control has default focus. When `getDebrief`
// is `null` in ACT4 the screen shows the unavailable notice and both
// Restart_Actions, never an empty screen.
import { useEffect, useRef } from 'react';
import { getDebrief, type EngineStore } from '../../engine';
import { t } from '../../locales/ui';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { useLanguage, useSelector } from '../hooks';
import { AlternativeConsequences } from './AlternativeConsequences';
import { DebriefLanguage } from './DebriefLanguage';
import { NewsLinks } from './NewsLinks';
import { RestartButtons } from './RestartButtons';
import { RuleCardButton } from './RuleCardButton';
import { SkillResults } from './SkillResults';
import './debrief.css';

export function DebriefScreen({ store }: { store: EngineStore }) {
  const language = useLanguage(store);
  const debrief = useSelector(store, getDebrief);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // One heading element serves both the Debrief and the `null` notice, so a
  // change between them does not remount it and move focus away again.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className="debrief-screen" data-testid="debrief-screen" aria-labelledby="debrief-heading">
      <div className="debrief-content">
        <h1 id="debrief-heading" ref={headingRef} tabIndex={-1} data-evidence="debrief-heading">
          {t(language, FLASHBACK_UI_KEYS.debriefHeading)}
        </h1>
        {debrief === null ? (
          <>
            <p className="debrief-unavailable" data-testid="debrief-unavailable" data-evidence="debrief-unavailable">
              {t(language, FLASHBACK_UI_KEYS.debriefUnavailable)}
            </p>
            <RestartButtons store={store} />
          </>
        ) : (
          <>
            <p className="debrief-stamp" data-testid="debrief-stamp" data-evidence="debrief-stamp">
              {t(language, FLASHBACK_UI_KEYS.debriefStamp)}
            </p>
            <section className="debrief-timeline" data-testid="debrief-timeline" aria-labelledby="debrief-timeline-heading">
              <h2 id="debrief-timeline-heading" data-evidence="debrief-timeline-heading">
                {t(language, FLASHBACK_UI_KEYS.debriefTimeline)}
              </h2>
              <ol className="debrief-timeline-list">
                {debrief.timelineKeys.map((key, index) => (
                  <li key={key} data-testid="debrief-timeline-step" data-evidence={`debrief-timeline-${index + 1}`}>
                    {t(language, key)}
                  </li>
                ))}
              </ol>
            </section>
            <SkillResults
              language={language}
              results={debrief.skillResults}
              mistakenTransferLineKey={debrief.mistakenTransferLineKey}
              shareInviteKey={debrief.shareInviteKey}
            />
            <AlternativeConsequences language={language} alternatives={debrief.alternativeConsequences} />
            <NewsLinks language={language} links={debrief.newsLinks} />
            <RuleCardButton store={store} ruleCardKeys={debrief.ruleCardKeys} />
            <p className="debrief-scammed" data-testid="debrief-scammed" data-evidence="debrief-scammed">
              {t(language, debrief.scammedLineKey)}
            </p>
            <p className="debrief-fiction-note" data-testid="debrief-fiction-note" data-evidence="debrief-fiction-note">
              {t(language, debrief.fictionNoteKey)}
            </p>
            <DebriefLanguage store={store} />
            <RestartButtons store={store} />
          </>
        )}
      </div>
    </section>
  );
}