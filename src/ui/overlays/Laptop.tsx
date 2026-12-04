// The OBJ_04 laptop screen (script section 6, R17, R28). Opening the laptop lands
// on Ms. Lan's OS desktop (`DesktopWorkspace`) with a persistent bottom taskbar and
// an urgent Web Browser alert card. Opening Web Browser shows Tab 1 (the fake
// exchange: candlestick chart, red "SYSTEM ERROR" dialog, address bar and
// `[Check Domain]`) and Tab 2 (the "Master Quang" photo inspected with the
// Image_Magnifier). What is "found" is read from the Engine on every render
// (`getCollectedClues` for CLUE_04 and `getEvidenceMarks` for tab 2 anomalies, D-13),
// so closing and reopening shows it again. X closes by click (and asks for the
// Pointer Lock back); Esc closes it through the key router.
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  checkDomain,
  getCollectedClues,
  getEvidenceMarks,
  markTab2Anomaly,
  type EngineState,
  type EngineStore,
} from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { t } from '../../locales/ui';
import { Glitch, GLITCH_TEXT_Z_INDEX } from '../effects/Glitch';
import { activateProps, useLanguage, useSelector } from '../hooks';
import { hitAt, type Tab2Anomaly } from '../magnifier/hitAreas';
import { ImageMagnifier, useMagnifier } from '../magnifier/ImageMagnifier';
import type { UiSound } from '../sound';
import '../theme/devices.css';
import { UI_KEYS } from '../uiKeys';
import { closeOverlay } from './closeOverlay';
import {
  DesktopWorkspace,
  LaptopSecondaryWindow,
  LaptopTaskbar,
  type LaptopAppId,
  type LaptopView,
} from './laptop/DesktopWorkspace';
import { ExpertPhotoArt } from './photos/ExpertPhotoArt';

type Tab = 1 | 2;
const TABS: ReadonlyArray<{ tab: Tab; label: typeof UI_KEYS.laptopTab1 | typeof UI_KEYS.laptopTab2 }> = [
  { tab: 1, label: UI_KEYS.laptopTab1 },
  { tab: 2, label: UI_KEYS.laptopTab2 },
];
const ANOMALIES: ReadonlyArray<{
  anomaly: Tab2Anomaly;
  evidence: string;
  text: typeof UI_KEYS.laptopAnomalySixFinger | typeof UI_KEYS.laptopAnomalyCertText;
}> = [
  { anomaly: 'SIX_FINGER', evidence: 'anomaly-six-finger', text: UI_KEYS.laptopAnomalySixFinger },
  { anomaly: 'CERT_TEXT', evidence: 'anomaly-cert-text', text: UI_KEYS.laptopAnomalyCertText },
];
const NONE_FOUND: readonly Tab2Anomaly[] = [];
const selectDomainChecked = (state: EngineState): boolean => getCollectedClues(state).includes('CLUE_04');
const selectFound = (state: EngineState): readonly Tab2Anomaly[] =>
  getEvidenceMarks(state)?.tab2Anomalies ?? NONE_FOUND;

/** Open, high, low, close of the simulated candles: a steady climb that looks too good. */
const CANDLES: ReadonlyArray<readonly [number, number, number, number]> = [
  [40, 44, 36, 42],
  [42, 48, 40, 47],
  [47, 50, 44, 45],
  [45, 53, 44, 52],
  [52, 58, 50, 57],
  [57, 60, 53, 55],
  [55, 64, 54, 63],
  [63, 69, 61, 68],
  [68, 72, 64, 66],
  [66, 76, 65, 75],
  [75, 82, 73, 81],
  [81, 86, 78, 79],
  [79, 90, 78, 89],
  [89, 96, 86, 95],
];

const CHART_GRID_LEVELS = [20, 40, 60, 80, 96] as const;

function Candlesticks({ label }: { label: string }) {
  const width = 460;
  const height = 164;
  const padX = 16;
  const plotWidth = width - padX * 2;
  const step = plotWidth / CANDLES.length;
  const y = (value: number) => height - 22 - value * 1.32;
  const trendPoints = CANDLES.map(([, , , close], index) => `${(padX + index * step + step / 2).toFixed(1)},${y(close).toFixed(1)}`).join(' ');
  const areaPath = `M ${padX + step / 2} ${height - 22} L ${CANDLES.map(([, , , close], index) => `${(padX + index * step + step / 2).toFixed(1)} ${y(close).toFixed(1)}`).join(' L ')} L ${padX + (CANDLES.length - 0.5) * step} ${height - 22} Z`;

  return (
    <svg
      role="img"
      aria-label={label}
      className="laptop-chart-svg"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
    >
      <rect width={width} height={height} fill="#091014" />
      {/* Subtle horizontal and vertical market grid */}
      <g stroke="#1b2b31" strokeWidth="1">
        {CHART_GRID_LEVELS.map((level) => (
          <line key={level} x1={padX} x2={width - padX} y1={y(level)} y2={y(level)} strokeDasharray="3 4" />
        ))}
        {[2, 5, 8, 11].map((col) => {
          const x = padX + col * step + step / 2;
          return <line key={col} x1={x} x2={x} y1={10} y2={height - 22} opacity="0.55" />;
        })}
      </g>
      {/* Translucent green rise backdrop under the manipulated curve */}
      <path d={areaPath} fill="#2fa866" opacity="0.12" />
      <polyline fill="none" stroke="#62d992" strokeWidth="1.6" strokeOpacity="0.55" points={trendPoints} />
      {/* Simulated bottom volume bars */}
      {CANDLES.map(([open, high, low, close], index) => {
        const x = padX + index * step + step / 2;
        const rising = close >= open;
        const volHeight = 5 + ((high - low) * 1.15);
        return (
          <rect
            key={`vol-${index}`}
            x={x - step * 0.28}
            y={height - 6 - volHeight}
            width={step * 0.56}
            height={volHeight}
            fill={rising ? '#235e40' : '#6e2629'}
            opacity="0.7"
          />
        );
      })}
      {/* Candlesticks */}
      {CANDLES.map(([open, high, low, close], index) => {
        const x = padX + index * step + step / 2;
        const rising = close >= open;
        const color = rising ? '#3ccf7d' : '#e05252';
        return (
          <g key={index} stroke={color} fill={color}>
            <line x1={x} x2={x} y1={y(high)} y2={y(low)} strokeWidth={2} />
            <rect
              x={x - step * 0.28}
              y={y(Math.max(open, close))}
              width={step * 0.56}
              height={Math.max(3, Math.abs(y(open) - y(close)))}
              rx={1}
            />
          </g>
        );
      })}
      {/* Bottom axis hairline */}
      <line x1={padX} x2={width - padX} y1={height - 22} y2={height - 22} stroke="#2f464f" strokeWidth="1" />
    </svg>
  );
}

export function Laptop({
  store,
  channel,
  sound,
}: {
  store: EngineStore;
  channel: InteractionChannel;
  sound: UiSound;
}) {
  const language = useLanguage(store);
  const [view, setView] = useState<LaptopView>('desktop');
  const [returnFocusApp, setReturnFocusApp] = useState<LaptopAppId | null>(null);
  const [tab, setTab] = useState<Tab>(1);
  const magnifier = useMagnifier(view === 'browser' ? tab : 'desktop');
  const closeButton = useRef<HTMLButtonElement>(null);
  const showDesktopButton = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<LaptopView>('desktop');
  const domainChecked = useSelector(store, selectDomainChecked);
  const found = useSelector(store, selectFound);

  // Initial open focus stays on header > button.close (`X`, R11.6).
  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  // When opening any app window from Desktop, move focus to the window's minimize
  // button so focus never drops to `document.body` when the desktop tile unmounts.
  useEffect(() => {
    if (view !== 'desktop') {
      showDesktopButton.current?.focus();
    }
  }, [view]);

  // Reset browser tabpanel scroll position when switching tabs so Tab 1 scroll
  // never hides `[Image Magnifier]` above the fold on Tab 2.
  useEffect(() => {
    if (panelRef.current !== null) {
      panelRef.current.scrollTop = 0;
    }
  }, [tab]);

  const openApp = useCallback((app: LaptopAppId) => {
    viewRef.current = app;
    setReturnFocusApp(null);
    setView(app);
  }, []);

  const showDesktop = useCallback(() => {
    const previous = viewRef.current;
    viewRef.current = 'desktop';
    setReturnFocusApp(previous === 'desktop' ? null : previous);
    setView('desktop');
  }, []);

  const checkDomainButton = (
    <button
      type="button"
      className="check-domain"
      data-testid="check-domain"
      disabled={tab !== 1}
      onClick={() => store.dispatch(checkDomain())}
    >
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M8 1.5 L13.5 3.8 V7.7 C13.5 11.1 11.2 13.7 8 14.7 C4.8 13.7 2.5 11.1 2.5 7.7 V3.8 Z" />
        <path d="M6 8.1 L7.4 9.5 L10.3 6.5" />
      </svg>
      {t(language, UI_KEYS.laptopCheckDomain)}
    </button>
  );

  return (
    <section
      className="object-screen laptop"
      data-testid="laptop"
      data-view={view}
      role="dialog"
      aria-label={t(language, UI_KEYS.laptopHeading)}
      style={{
        position: 'absolute',
        top: '7.5rem',
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        className="laptop-content"
        style={{
          position: 'relative',
          zIndex: GLITCH_TEXT_Z_INDEX,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          flex: 1,
        }}
      >
        <header className="laptop-bezel-top">
          <div className="laptop-bezel-left">
            <span className="win-title-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="1.5" y="1.5" width="6" height="6" rx="0.8" fill="#4cc2ff" />
                <rect x="8.5" y="1.5" width="6" height="6" rx="0.8" fill="#269fe5" />
                <rect x="1.5" y="8.5" width="6" height="6" rx="0.8" fill="#1a88d8" />
                <rect x="8.5" y="8.5" width="6" height="6" rx="0.8" fill="#0f6cbd" />
              </svg>
            </span>
            <h2>{t(language, UI_KEYS.laptopHeading)}</h2>
          </div>
          <span className="laptop-camera-dot" aria-hidden="true" />
          {view !== 'desktop' ? (
            <button
              ref={showDesktopButton}
              type="button"
              className="laptop-show-desktop"
              data-testid="laptop-show-desktop"
              {...activateProps(showDesktop)}
            >
              <span className="win-caption-min-glyph" aria-hidden="true" />
              {t(language, UI_KEYS.laptopShowDesktop)}
            </button>
          ) : null}
          <span
            className={view === 'desktop' ? 'win-caption-max win-caption-lead' : 'win-caption-max'}
            aria-hidden="true"
          >
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.2">
              <rect x="1.5" y="1.5" width="8" height="8" rx="1" />
            </svg>
          </span>
          <button
            ref={closeButton}
            type="button"
            className="close"
            aria-label={t(language, UI_KEYS.close)}
            onClick={() => closeOverlay(store, channel, 'LAPTOP', { byClick: true })}
          >
            X
          </button>
        </header>

        <div className="laptop-workspace-shell">
          {view === 'desktop' ? (
            <DesktopWorkspace store={store} onOpenApp={openApp} focusApp={returnFocusApp} />
          ) : view === 'browser' ? (
            <>
              <div role="tablist" className="browser-tabs">
                {TABS.map(({ tab: value, label }) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    id={`laptop-tab-${value}`}
                    aria-selected={tab === value}
                    aria-controls="laptop-panel"
                    data-testid={`laptop-tab-${value}`}
                    onClick={() => setTab(value)}
                  >
                    <span
                      aria-hidden="true"
                      className={`browser-tab-dot ${value === 1 ? 'tab-alert' : 'tab-profile'}`}
                    />
                    {t(language, label)}
                  </button>
                ))}
              </div>
              <div
                ref={panelRef}
                role="tabpanel"
                id="laptop-panel"
                className="laptop-tabpanel"
                tabIndex={0}
                aria-labelledby={`laptop-tab-${tab}`}
                style={{ overflow: 'auto', minHeight: 0, flex: 1 }}
              >
                {tab === 1 ? (
                  <div className="tab-fake-exchange" data-testid="laptop-tab1-panel">
                    <div className="laptop-browser-bar">
                      <div className="laptop-nav-btns" aria-hidden="true">
                        <span className="laptop-nav-btn">
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11 7 H3 M6.5 3.5 L3 7 L6.5 10.5" />
                          </svg>
                        </span>
                        <span className="laptop-nav-btn is-muted">
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 7 H11 M7.5 3.5 L11 7 L7.5 10.5" />
                          </svg>
                        </span>
                        <span className="laptop-nav-btn">
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11.2 5.4 A4.5 4.5 0 1 0 11.4 8.2" />
                            <polyline points="8.6,5.4 11.4,5.4 11.4,2.6" />
                          </svg>
                        </span>
                      </div>
                      <div className="laptop-url-shell">
                        <span className="laptop-url-icon" aria-hidden="true">
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M8 2 L14.2 13 H1.8 Z" />
                            <line x1="8" y1="6.2" x2="8" y2="9.4" />
                            <circle cx="8" cy="11.4" r="0.7" fill="currentColor" stroke="none" />
                          </svg>
                        </span>
                        <p className="address-bar" data-evidence="address">
                          {t(language, UI_KEYS.laptopAddress)}
                        </p>
                      </div>
                      <div className="toolbar">{checkDomainButton}</div>
                    </div>
                    <div className="laptop-exchange-card">
                      <figure className="laptop-chart-figure">
                        <Candlesticks label={t(language, UI_KEYS.laptopChart)} />
                        <figcaption>{t(language, UI_KEYS.laptopChart)}</figcaption>
                      </figure>
                      <div className="laptop-error-modal">
                        <span className="laptop-error-icon" aria-hidden="true">
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <circle cx="10" cy="10" r="8" />
                            <line x1="10" y1="6" x2="10" y2="10.8" />
                            <circle cx="10" cy="13.8" r="1" fill="currentColor" stroke="none" />
                          </svg>
                        </span>
                        <div className="system-error" data-evidence="system-error">
                          {t(language, UI_KEYS.laptopSystemError)}
                        </div>
                      </div>
                    </div>
                    {domainChecked ? (
                      <div className="laptop-domain-card">
                        <span className="laptop-domain-icon" aria-hidden="true">
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <circle cx="10" cy="10" r="7.5" />
                            <line x1="2.5" y1="10" x2="17.5" y2="10" />
                            <path d="M10 2.5 C12.4 5 12.4 15 10 17.5 C7.6 15 7.6 5 10 2.5 Z" />
                          </svg>
                        </span>
                        <p className="domain-result" data-evidence="domain-result">
                          {t(language, UI_KEYS.laptopDomainResult)}
                        </p>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="tab-expert" data-testid="laptop-tab2-panel">
                    <ImageMagnifier
                      store={store}
                      magnifier={magnifier}
                      toolbarStart={checkDomainButton}
                      onPhotoClick={(point) => {
                        const anomaly = hitAt('EXPERT', point.x, point.y);
                        if (anomaly !== null) store.dispatch(markTab2Anomaly(anomaly));
                      }}
                    >
                      <ExpertPhotoArt label={t(language, UI_KEYS.laptopExpertPhoto)} found={found} />
                    </ImageMagnifier>
                    <div className="laptop-expert-meta">
                      <h3 data-evidence="expert-name">{t(language, UI_KEYS.laptopExpertName)}</h3>
                      <p data-evidence="expert-ad">{t(language, UI_KEYS.laptopExpertAd)}</p>
                    </div>
                    <ul className="anomalies" data-testid="laptop-anomalies">
                      {ANOMALIES.filter(({ anomaly }) => found.includes(anomaly)).map(({ anomaly, evidence, text }) => (
                        <li key={anomaly} data-evidence={evidence}>
                          {t(language, text)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </>
          ) : (
            <LaptopSecondaryWindow store={store} app={view} onOpenBrowser={() => openApp('browser')} />
          )}
        </div>

        <LaptopTaskbar store={store} activeView={view} onOpenApp={openApp} />
      </div>
      <Glitch store={store} channel={channel} sound={sound} />
    </section>
  );
}
