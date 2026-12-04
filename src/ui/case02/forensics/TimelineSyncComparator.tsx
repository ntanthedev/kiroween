// Tool 2 — TimelineSyncComparator inside MargaretComputer (OBJ_04, R9.3, R12.4, R12.5, R15.6, R16.3, C2A/3.2).
// Left pane: OS Event Viewer (19:00–19:30: 0 threats) + Official Guide sync (E2).
// Right pane: 19:22:08 Remote Session Audit + RemotePrivacyDiagramArt + C2_SCARE_02 Privacy Curtain Replay (E4).
import { useEffect, useState } from 'react';
import {
  CASE02_OBJ04_KEYS,
  CASE02_SIMULATED_BADGE_KEY,
  case02EvidenceTitleKey,
  checkOsSecurityLog,
  compareSecurityAndGuide,
  getCase02InspectionMarks,
  getCase02Preferences,
  getCase02RunId,
  inspectSessionLog,
  type Case02Store,
} from '../../../engine/case02';
import type { InteractionChannel } from '../../../interaction/channel';
import { t } from '../../../locales/ui';
import { activateProps } from '../../hooks';
import { RemotePrivacyDiagramArt } from '../art';
import { useCase02Language, useCase02Selector } from '../hooks';

export const CASE02_PRIVACY_CURTAIN_FULL_MS = 650;
export const CASE02_PRIVACY_CURTAIN_REDUCED_MS = 600;

/** Split-pane OS Security Log & 19:22:08 Remote Support Session Audit comparator. */
export function TimelineSyncComparator({
  case02Store,
  channel,
}: {
  case02Store: Case02Store;
  channel?: InteractionChannel;
}) {
  const language = useCase02Language(case02Store);
  const marks = useCase02Selector(case02Store, getCase02InspectionMarks);
  const reduceEffects = useCase02Selector(
    case02Store,
    (state) => getCase02Preferences(state).reduceEffects,
  );
  const [curtainReplayActive, setCurtainReplayActive] = useState(false);

  useEffect(() => {
    const played = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const clearReplay = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      setCurtainReplayActive(false);
    };

    const unsubscribe = case02Store.subscribeEvents((event) => {
      if (event.kind !== 'C2_SCARE' || event.scare !== 'C2_SCARE_02') return;
      const expectedRunId = event.id.runId;
      if (expectedRunId !== getCase02RunId(case02Store.getState())) return;
      const key = `${expectedRunId}:${event.id.seq}`;
      if (played.has(key)) return;
      played.add(key);

      if (timer !== undefined) clearTimeout(timer);
      setCurtainReplayActive(true);
      const isReduced = getCase02Preferences(case02Store.getState()).reduceEffects;
      const durationMs = isReduced
        ? CASE02_PRIVACY_CURTAIN_REDUCED_MS
        : CASE02_PRIVACY_CURTAIN_FULL_MS;
      timer = setTimeout(() => {
        timer = undefined;
        if (expectedRunId !== getCase02RunId(case02Store.getState())) return;
        setCurtainReplayActive(false);
      }, durationMs);
    });

    const unregisterReset = channel?.onRunReset(() => {
      played.clear();
      clearReplay();
    });

    return () => {
      unsubscribe();
      unregisterReset?.();
      played.clear();
      clearReplay();
    };
  }, [case02Store, channel]);

  const badgeText = t(language, CASE02_SIMULATED_BADGE_KEY);
  const e2SecurityCompared = marks?.e2SecurityCompared === true;
  const e2Collected = marks?.e2Collected === true;
  const e4SessionInspected = marks?.e4SessionInspected === true;
  const e4Collected = marks?.e4Collected === true;

  const checkSecurityLabel =
    language === 'VI'
      ? 'Ghi nhận nhật ký bảo mật 19:00–19:30 (0 mối đe dọa)'
      : 'Check 19:00–19:30 OS Event Viewer (0 Threats)';

  return (
    <div className="case02-comparator-tool" data-testid="case02-timeline-comparator">
      <div className="case02-panel-meta">
        <span className="case02-simulated-badge" data-testid="simulated-dossier-badge">
          {badgeText}
        </span>
      </div>

      {curtainReplayActive ? (
        <div
          className="case02-privacy-curtain-replay"
          data-testid="case02-privacy-curtain-replay"
          data-reduce-effects={reduceEffects ? 'true' : 'false'}
          aria-hidden="true"
          style={{ pointerEvents: 'none' }}
        >
          <span>[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]</span>
          <span>Retirement_403b.pdf · CountyBank_Wire.pdf</span>
        </div>
      ) : null}

      <div className="case02-comparator-grid">
        <section className="case02-comparator-pane" data-testid="case02-comparator-security">
          <h3>{t(language, CASE02_OBJ04_KEYS.tab2Title)}</h3>
          <div className="case02-log-box">
            <p data-evidence="obj04-tab2-log">{t(language, CASE02_OBJ04_KEYS.tab2SecurityLog)}</p>
            <p data-evidence="obj04-tab2-guide-ref">
              {t(language, CASE02_OBJ04_KEYS.tab2OfficialGuide)}
            </p>
          </div>

          <div className="case02-tool-actions">
            <button
              type="button"
              className="case02-device-action-btn"
              data-testid="case02-e2-check-security"
              aria-pressed={e2SecurityCompared}
              data-checked={e2SecurityCompared ? 'true' : 'false'}
              {...activateProps(() => case02Store.dispatch(checkOsSecurityLog()))}
            >
              {e2SecurityCompared ? `✓ ${checkSecurityLabel}` : checkSecurityLabel}
            </button>
            <button
              type="button"
              className="case02-device-action-btn is-secondary"
              data-testid="case02-e2-sync-both"
              aria-pressed={e2Collected}
              data-checked={e2Collected ? 'true' : 'false'}
              {...activateProps(() => case02Store.dispatch(compareSecurityAndGuide()))}
            >
              {e2Collected
                ? `✓ ${t(language, CASE02_OBJ04_KEYS.tab2Action)}`
                : t(language, CASE02_OBJ04_KEYS.tab2Action)}
            </button>
            {e2Collected ? (
              <span
                className="case02-verified-pill"
                data-testid="case02-e2-collected-badge"
                data-evidence="obj04-e2-badge"
              >
                {t(language, case02EvidenceTitleKey('E2'))}
              </span>
            ) : null}
          </div>
        </section>

        <section className="case02-comparator-pane" data-testid="case02-comparator-session">
          <h3>{t(language, CASE02_OBJ04_KEYS.sessionLogTitle)}</h3>
          <div className="case02-log-box">
            <p data-evidence="obj04-session-body">
              {t(language, CASE02_OBJ04_KEYS.sessionLogBody)}
            </p>
          </div>

          <figure className="case02-privacy-diagram" data-testid="case02-privacy-diagram">
            <RemotePrivacyDiagramArt
              label={t(language, CASE02_OBJ04_KEYS.privacyDiagramAlt)}
              stepLabels={{
                localScreen: t(language, CASE02_OBJ04_KEYS.privacyStepLocalScreen),
                curtainMask: t(language, CASE02_OBJ04_KEYS.privacyStepCurtainMask),
                backgroundTransfer: t(language, CASE02_OBJ04_KEYS.privacyStepBackgroundTransfer),
              }}
              className="case02-privacy-diagram-svg"
            />
          </figure>

          <div className="case02-tool-actions">
            <button
              type="button"
              className="case02-device-action-btn"
              data-testid="case02-e4-inspect-session"
              aria-pressed={e4SessionInspected}
              data-checked={e4SessionInspected ? 'true' : 'false'}
              {...activateProps(() => case02Store.dispatch(inspectSessionLog()))}
            >
              {e4SessionInspected
                ? `✓ ${t(language, CASE02_OBJ04_KEYS.sessionLogAction)}`
                : t(language, CASE02_OBJ04_KEYS.sessionLogAction)}
            </button>
            {e4Collected ? (
              <span
                className="case02-verified-pill"
                data-testid="case02-e4-collected-badge"
                data-evidence="obj04-e4-badge"
              >
                {t(language, case02EvidenceTitleKey('E4'))}
              </span>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
