// Tool 4 — CrossMatchWidget inside MargaretPhone Recents app (OBJ_05, R13.2-R13.4).
// Pairs the 19:14 (26m 18s) outgoing call to +1 (800) 555-0194 with Margaret's
// handwritten "Daniel — Westbridge Support" planner note (OBJ_01) in either order -> E3 & C2_SCARE_03.
import {
  CASE02_OBJ01_KEYS,
  CASE02_OBJ05_KEYS,
  case02EvidenceSummaryKey,
  case02EvidenceTitleKey,
  case02StageObjectiveKey,
  checkOutgoingCall,
  getCase02CollectedEvidence,
  getCase02InspectionMarks,
  type Case02Store,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import { activateProps } from '../../hooks';
import { useCase02Language, useCase02Selector } from '../hooks';

/** Evidence-pairing widget inside MargaretPhone (OBJ_05) linking 19:14 call log <-> OBJ_01 planner. */
export function CrossMatchWidget({ case02Store }: { case02Store: Case02Store }) {
  const language = useCase02Language(case02Store);
  const marks = useCase02Selector(case02Store, getCase02InspectionMarks);
  const collected = useCase02Selector(case02Store, getCase02CollectedEvidence);

  const callLogChecked = marks?.callLogChecked === true;
  const notebookChecked = marks?.notebookChecked === true;
  const e3Matched = collected.includes('E3') || marks?.e3Collected === true;

  const statusValue = e3Matched
    ? 'matched'
    : callLogChecked
      ? 'pending'
      : notebookChecked
        ? 'planner-logged'
        : 'idle';

  return (
    <div
      className="case02-cross-match"
      data-testid="case02-cross-match-widget"
      data-status={statusValue}
    >
      <div className="case02-call-entry">
        <div className="case02-call-meta">
          <span className="case02-call-time" data-evidence="obj05-call-time">
            {t(language, CASE02_OBJ05_KEYS.callEntryTime)}
          </span>
          <span className="case02-call-dir" data-evidence="obj05-call-dir">
            {t(language, CASE02_OBJ05_KEYS.callEntryDirection)}
          </span>
          <span className="case02-call-duration" data-evidence="obj05-call-duration">
            {t(language, CASE02_OBJ05_KEYS.callEntryDuration)}
          </span>
        </div>
        <p className="case02-call-number" data-evidence="obj05-call-number">
          {t(language, CASE02_OBJ05_KEYS.callEntryNumber)}
        </p>
      </div>

      <div className="case02-call-entry is-secondary">
        <p data-evidence="obj05-emily-call">
          {t(language, CASE02_OBJ05_KEYS.emilyCallbackNote)}
        </p>
      </div>

      <button
        type="button"
        className="case02-device-action-btn"
        data-testid="case02-obj05-check-call"
        aria-pressed={callLogChecked}
        data-checked={callLogChecked ? 'true' : 'false'}
        {...activateProps(() => case02Store.dispatch(checkOutgoingCall()))}
      >
        {callLogChecked
          ? `✓ ${t(language, CASE02_OBJ05_KEYS.checkAction)}`
          : t(language, CASE02_OBJ05_KEYS.checkAction)}
      </button>

      {statusValue !== 'idle' ? (
        <div
          className={`case02-match-banner is-dark${e3Matched ? ' is-matched' : ' is-pending'}`}
          data-testid="case02-cross-match-status"
          data-status={statusValue}
          role="status"
        >
          {e3Matched ? (
            <>
              <strong data-evidence="obj05-match-title">
                {`${t(language, case02EvidenceTitleKey('E3'))} (${t(language, CASE02_OBJ01_KEYS.entryText)} ↔ ${t(language, CASE02_OBJ05_KEYS.callEntryTime)} · ${t(language, CASE02_OBJ05_KEYS.callEntryDuration)})`}
              </strong>
              <p data-evidence="obj05-match-summary">
                {t(language, case02EvidenceSummaryKey('E3'))}
              </p>
            </>
          ) : callLogChecked ? (
            <p data-evidence="obj05-match-pending">
              {`${t(language, case02StageObjectiveKey('matchCall'))} — ${t(language, CASE02_OBJ01_KEYS.heading)}`}
            </p>
          ) : (
            <p data-evidence="obj05-match-ready">
              {`${t(language, CASE02_OBJ01_KEYS.entryText)} — ${t(language, CASE02_OBJ05_KEYS.checkAction)}`}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
