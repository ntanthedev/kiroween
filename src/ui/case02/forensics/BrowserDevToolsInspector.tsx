// Tool 1 — BrowserDevToolsInspector inside MargaretComputer (OBJ_04, R12.2, R12.3, R12.4, R16.3, C2A/3.2).
// Hosts Tab 1 (Ohio Daily Digest + F12 HTML/DOM Source Inspector -> C2_SCARE_01 & E1)
// and Tab 2 (Bookmarked Official OS Support Guide -> E2 guide half).
import { useEffect, useState } from 'react';
import {
  CASE02_OBJ04_KEYS,
  CASE02_SIMULATED_BADGE_KEY,
  case02EvidenceTitleKey,
  checkOfficialSupportGuide,
  flagE1DomAnomaly,
  getCase02InspectionMarks,
  inspectSavedAlertTab,
  type Case02Store,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import { activateProps } from '../../hooks';
import { OhioDigestPhotoArt } from '../art';
import { useCase02Language, useCase02Selector } from '../hooks';

export type Case02BrowserTabId = 'digest' | 'guide';

/** Simulated web browser + F12 DOM Source Inspector for E1 and Bookmarked Official Guide for E2. */
export function BrowserDevToolsInspector({ case02Store }: { case02Store: Case02Store }) {
  const language = useCase02Language(case02Store);
  const marks = useCase02Selector(case02Store, getCase02InspectionMarks);
  const [activeTab, setActiveTab] = useState<Case02BrowserTabId>('digest');
  const [devToolsOpen, setDevToolsOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
      if (event.key === 'F12' || event.code === 'F12') {
        event.preventDefault();
        setActiveTab('digest');
        setDevToolsOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const badgeText = t(language, CASE02_SIMULATED_BADGE_KEY);
  const e1AlertTabOpened = marks?.e1AlertTabOpened === true;
  const domFlags = marks?.e1DomFlags ?? [];
  const originFlagged = domFlags.includes('NEWS_ARTICLE_ORIGIN');
  const trapFlagged = domFlags.includes('MODAL_ONMOUSELEAVE_TRAP');
  const e1Collected = marks?.e1Collected === true;
  const e2GuideChecked = marks?.e2GuideChecked === true;

  const digestTabLabel =
    language === 'VI' ? 'Ohio Daily Digest (Tab đã lưu)' : 'Ohio Daily Digest (Saved Tab)';
  const guideTabLabel =
    language === 'VI'
      ? 'Dấu trang: Hướng dẫn Hỗ trợ Chính thức'
      : 'Bookmark: Official OS Support Guide';
  const devToolsBtnLabel =
    language === 'VI' ? 'Soi mã nguồn / DevTools (F12)' : 'Inspect Source / DevTools (F12)';
  const checkGuideLabel =
    language === 'VI'
      ? 'Xác nhận hướng dẫn chính thức (không gọi số pop-up)'
      : 'Verify Bookmarked Official OS Support Guide';

  return (
    <div className="case02-browser-tool" data-testid="case02-browser-inspector">
      <div className="case02-browser-tabstrip" role="tablist" aria-label={t(language, CASE02_OBJ04_KEYS.tab1Title)}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'digest'}
          className={`case02-tab-btn${activeTab === 'digest' ? ' is-active' : ''}`}
          data-testid="case02-browser-tab-digest"
          {...activateProps(() => setActiveTab('digest'))}
        >
          {digestTabLabel}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'guide'}
          className={`case02-tab-btn${activeTab === 'guide' ? ' is-active' : ''}`}
          data-testid="case02-browser-tab-guide"
          {...activateProps(() => setActiveTab('guide'))}
        >
          {guideTabLabel}
        </button>
      </div>

      {activeTab === 'digest' ? (
        <div className="case02-tab-body" data-testid="case02-browser-panel-digest">
          <div className="case02-panel-meta">
            <span className="case02-simulated-badge" data-testid="simulated-dossier-badge">
              {badgeText}
            </span>
            <span className="case02-url-bar" data-evidence="obj04-tab1-url">
              {t(language, CASE02_OBJ04_KEYS.tab1Url)}
            </span>
            <button
              type="button"
              className={`case02-devtools-toggle-btn${devToolsOpen ? ' is-open' : ''}`}
              data-testid="case02-devtools-toggle"
              aria-expanded={devToolsOpen}
              {...activateProps(() => setDevToolsOpen((open) => !open))}
            >
              {devToolsBtnLabel}
            </button>
          </div>

          <div className="case02-browser-split">
            <div className="case02-digest-page">
              <figure className="case02-digest-banner" data-testid="case02-digest-photo">
                <OhioDigestPhotoArt
                  label={t(language, CASE02_OBJ04_KEYS.digestPhotoAlt)}
                  className="case02-digest-photo-svg"
                />
              </figure>

              <div className="case02-alert-frame" data-testid="case02-alert-modal">
                <p data-evidence="obj04-tab1-body">{t(language, CASE02_OBJ04_KEYS.tab1Body)}</p>
                <p className="case02-alert-phone" data-evidence="obj04-tab1-phone">
                  {t(language, CASE02_OBJ04_KEYS.tab1PopupPhone)}
                </p>
              </div>

              <div className="case02-tool-actions">
                <button
                  type="button"
                  className="case02-device-action-btn"
                  data-testid="case02-e1-inspect-tab"
                  aria-pressed={e1AlertTabOpened}
                  data-checked={e1AlertTabOpened ? 'true' : 'false'}
                  {...activateProps(() => {
                    case02Store.dispatch(inspectSavedAlertTab());
                    setDevToolsOpen(true);
                  })}
                >
                  {e1AlertTabOpened
                    ? `✓ ${t(language, CASE02_OBJ04_KEYS.tab1Action)}`
                    : t(language, CASE02_OBJ04_KEYS.tab1Action)}
                </button>
                {e1Collected ? (
                  <span
                    className="case02-verified-pill"
                    data-testid="case02-e1-collected-badge"
                    data-evidence="obj04-e1-badge"
                  >
                    {t(language, case02EvidenceTitleKey('E1'))}
                  </span>
                ) : null}
              </div>
            </div>

            {devToolsOpen ? (
              <aside
                className="case02-devtools-pane"
                data-testid="case02-devtools-pane"
                aria-label={devToolsBtnLabel}
              >
                <p className="case02-devtools-caption" data-evidence="obj04-devtools-findings">
                  {t(language, CASE02_OBJ04_KEYS.devtoolsDomFindings)}
                </p>

                <div className="case02-dom-tree" role="group" aria-label="DOM Elements">
                  <div className="case02-dom-inert" data-testid="case02-dom-inert-line">
                    {'<!DOCTYPE html>'}
                  </div>
                  <button
                    type="button"
                    className={`case02-dom-anomaly-btn${originFlagged ? ' is-flagged' : ''}`}
                    data-testid="case02-dom-flag-origin"
                    aria-pressed={originFlagged}
                    data-flagged={originFlagged ? 'true' : 'false'}
                    {...activateProps(() =>
                      case02Store.dispatch(flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN')),
                    )}
                  >
                    <code>
                      {originFlagged ? '✓ ' : '⚑ '}
                      {'<iframe src="https://ad-syndicate.example/frame" data-host="ohio-daily-digest.example">'}
                    </code>
                    <span className="case02-dom-tag">NEWS_ARTICLE_ORIGIN</span>
                  </button>
                  <div className="case02-dom-inert">
                    {'  <header class="maple-grove-masthead">Ohio Daily Digest — Local Council Budget</header>'}
                  </div>
                  <button
                    type="button"
                    className={`case02-dom-anomaly-btn${trapFlagged ? ' is-flagged' : ''}`}
                    data-testid="case02-dom-flag-trap"
                    aria-pressed={trapFlagged}
                    data-flagged={trapFlagged ? 'true' : 'false'}
                    {...activateProps(() =>
                      case02Store.dispatch(flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP')),
                    )}
                  >
                    <code>
                      {trapFlagged ? '✓ ' : '⚑ '}
                      {'<div class="fake-os-modal" onmouseleave="lockFullscreen()">CALL +1 (800) 555-0194</div>'}
                    </code>
                    <span className="case02-dom-tag">MODAL_ONMOUSELEAVE_TRAP</span>
                  </button>
                  <div className="case02-dom-inert">
                    {'  <article class="autumn-town-hall">...</article>'}
                  </div>
                </div>
              </aside>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="case02-tab-body" data-testid="case02-browser-panel-guide">
          <div className="case02-panel-meta">
            <span className="case02-simulated-badge" data-testid="simulated-dossier-badge">
              {badgeText}
            </span>
            <span className="case02-url-bar">
              https://support.os-vendor.example/security-popups
            </span>
          </div>

          <div className="case02-log-box">
            <p data-evidence="obj04-tab2-guide">
              {t(language, CASE02_OBJ04_KEYS.tab2OfficialGuide)}
            </p>
          </div>

          <button
            type="button"
            className="case02-device-action-btn"
            data-testid="case02-e2-check-guide"
            aria-pressed={e2GuideChecked}
            data-checked={e2GuideChecked ? 'true' : 'false'}
            {...activateProps(() => case02Store.dispatch(checkOfficialSupportGuide()))}
          >
            {e2GuideChecked ? `✓ ${checkGuideLabel}` : checkGuideLabel}
          </button>
        </div>
      )}
    </div>
  );
}
