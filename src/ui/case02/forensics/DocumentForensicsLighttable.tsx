// Backlit forensic document comparison surface for OBJ_02 (R11.3, R11.4, R16.3).
// Aligns the generic unauthenticated "Westbridge Support" $48,500 invoice against
// County Bank Outgoing Wire #1 (19:31, $24,000) and Wire #2 (19:39, $24,500) -> E5.
import { useState } from 'react';
import {
  CASE02_OBJ02_KEYS,
  CASE02_SIMULATED_BADGE_KEY,
  case02EvidenceTitleKey,
  getCase02InspectionMarks,
  inspectInvoices,
  type Case02Store,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import { activateProps } from '../../hooks';
import { useCase02Language, useCase02Selector } from '../hooks';

export type LighttableFocus = 'all' | 'invoice' | 'wires';

/** Backlit DocumentForensicsLighttable inside InvoicesOverlay (OBJ_02). */
export function DocumentForensicsLighttable({ case02Store }: { case02Store: Case02Store }) {
  const language = useCase02Language(case02Store);
  const marks = useCase02Selector(case02Store, getCase02InspectionMarks);
  const [focusDoc, setFocusDoc] = useState<LighttableFocus>('all');

  const verified = marks?.e5InvoicesMatched === true;
  const badgeText = t(language, CASE02_SIMULATED_BADGE_KEY);
  const docALabel = language === 'VI' ? 'Tài liệu A · Hóa đơn in tên' : 'Document A · Printed Invoice';
  const docBLabel = language === 'VI' ? 'Tài liệu B · Lệnh chuyển #1 (19:31)' : 'Document B · Wire Confirmation #1 (19:31)';
  const docCLabel = language === 'VI' ? 'Tài liệu C · Lệnh chuyển #2 (19:39)' : 'Document C · Wire Confirmation #2 (19:39)';
  const viewAllLabel = language === 'VI' ? 'Soi cả 3 chứng từ' : 'Align All 3 Sheets';
  const viewInvoiceLabel = language === 'VI' ? 'Soi tiêu đề hóa đơn' : 'Focus Invoice Header';
  const viewWiresLabel = language === 'VI' ? 'Cộng gộp 2 lệnh chuyển' : 'Sum Split Bank Wires';

  return (
    <div
      className="case02-lighttable"
      data-testid="case02-obj02-lighttable"
      data-focus={focusDoc}
      data-verified={verified ? 'true' : 'false'}
    >
      <div className="case02-lighttable-toolbar">
        <span className="case02-simulated-badge" data-testid="simulated-dossier-badge">
          {badgeText}
        </span>
        <div className="case02-lighttable-modes" role="group" aria-label={t(language, CASE02_OBJ02_KEYS.heading)}>
          <button
            type="button"
            className={`case02-lighttable-mode-btn${focusDoc === 'all' ? ' is-active' : ''}`}
            data-testid="case02-lighttable-mode-all"
            aria-pressed={focusDoc === 'all'}
            {...activateProps(() => setFocusDoc('all'))}
          >
            {viewAllLabel}
          </button>
          <button
            type="button"
            className={`case02-lighttable-mode-btn${focusDoc === 'invoice' ? ' is-active' : ''}`}
            data-testid="case02-lighttable-mode-invoice"
            aria-pressed={focusDoc === 'invoice'}
            {...activateProps(() => setFocusDoc('invoice'))}
          >
            {viewInvoiceLabel}
          </button>
          <button
            type="button"
            className={`case02-lighttable-mode-btn${focusDoc === 'wires' ? ' is-active' : ''}`}
            data-testid="case02-lighttable-mode-wires"
            aria-pressed={focusDoc === 'wires'}
            {...activateProps(() => setFocusDoc('wires'))}
          >
            {viewWiresLabel}
          </button>
        </div>
      </div>

      <div className="case02-lighttable-surface">
        <article
          className={`case02-paper-sheet case02-lighttable-doc${focusDoc === 'wires' ? ' is-dimmed' : ''}`}
          data-testid="case02-obj02-doc-invoice"
        >
          <span className="case02-paper-label">{docALabel}</span>
          <p className="case02-invoice-summary" data-evidence="obj02-summary">
            {t(language, CASE02_OBJ02_KEYS.summary)}
          </p>
          <p className="case02-paper-note" data-evidence="obj02-note">
            {t(language, CASE02_OBJ02_KEYS.note)}
          </p>
        </article>

        <div className={`case02-lighttable-wires${focusDoc === 'invoice' ? ' is-dimmed' : ''}`}>
          <article
            className="case02-paper-sheet case02-lighttable-doc"
            data-testid="case02-obj02-doc-wire1"
          >
            <span className="case02-paper-label">{docBLabel}</span>
            <p data-evidence="obj02-wire01">{t(language, CASE02_OBJ02_KEYS.wire01)}</p>
          </article>

          <article
            className="case02-paper-sheet case02-lighttable-doc"
            data-testid="case02-obj02-doc-wire2"
          >
            <span className="case02-paper-label">{docCLabel}</span>
            <p data-evidence="obj02-wire02">{t(language, CASE02_OBJ02_KEYS.wire02)}</p>
          </article>
        </div>

        <div className="case02-lighttable-ledger">
          <p data-evidence="obj02-total-ledger">{t(language, CASE02_OBJ02_KEYS.totalLedger)}</p>
        </div>
      </div>

      <div className="case02-lighttable-footer">
        <button
          type="button"
          className="paper-action-btn case02-action-btn"
          data-testid="case02-obj02-verify"
          aria-pressed={verified}
          data-verified={verified ? 'true' : 'false'}
          {...activateProps(() => case02Store.dispatch(inspectInvoices()))}
        >
          {verified
            ? `✓ ${t(language, CASE02_OBJ02_KEYS.inspectAction)}`
            : t(language, CASE02_OBJ02_KEYS.inspectAction)}
        </button>
        {verified ? (
          <span
            className="case02-verified-pill"
            data-testid="case02-obj02-verified-badge"
            data-evidence="obj02-verified-badge"
          >
            {t(language, case02EvidenceTitleKey('E5'))}
          </span>
        ) : null}
      </div>
    </div>
  );
}
