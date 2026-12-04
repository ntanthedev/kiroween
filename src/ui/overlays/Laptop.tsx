// The OBJ_04 laptop screen (script section 6, R17, R28). Tab 1 is the fake
// exchange: a simulated candlestick chart, the red "SYSTEM ERROR" dialog and the
// address, with `[Check Domain]` in the toolbar. Tab 2 is the "Master Quang"
// photo, inspected with the Image_Magnifier. What is "found" is read from the
// Engine on every render (`getCollectedClues` for CLUE_04 and `getEvidenceMarks`
// for the tab 2 anomalies, D-13), so closing and reopening the screen shows it
// again. Only the tab number lives in this component. Everything the Player has
// to read is DOM text (R24.1); the photo and chart are drawn shapes. X closes by
// click (and asks for the Pointer Lock back); Esc closes it through the key router.
import { useEffect, useRef, useState } from 'react';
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
import { useLanguage, useSelector } from '../hooks';
import { EXPERT_AREAS, PHOTO_HEIGHT, PHOTO_WIDTH, hitAt, type Tab2Anomaly } from '../magnifier/hitAreas';
import { ImageMagnifier, useMagnifier } from '../magnifier/ImageMagnifier';
import type { UiSound } from '../sound';
import '../theme/devices.css';
import { UI_KEYS } from '../uiKeys';
import { closeOverlay } from './closeOverlay';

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

/**
 * The "Master Quang" photo, drawn at PHOTO_WIDTH x PHOTO_HEIGHT (480 x 360).
 * The certificate fills the CERT_TEXT rectangle and the six-finger hand fills
 * the SIX_FINGER rectangle of `hitAreas.ts`. No DOM ids or <text> nodes are
 * used because ImageMagnifier renders this component twice (main + zoomed lens).
 */
function ExpertPhoto({ label, found }: { label: string; found: readonly Tab2Anomaly[] }) {
  const cert = EXPERT_AREAS.CERT_TEXT;
  const hand = EXPERT_AREAS.SIX_FINGER;
  return (
    <div role="img" aria-label={label} style={{ width: PHOTO_WIDTH, height: PHOTO_HEIGHT }}>
      <svg width={PHOTO_WIDTH} height={PHOTO_HEIGHT} viewBox={`0 0 ${PHOTO_WIDTH} ${PHOTO_HEIGHT}`}>
        {/* Studio backdrop with layered spotlight and subtle office paneling */}
        <rect width={PHOTO_WIDTH} height={PHOTO_HEIGHT} fill="#1b2630" />
        <rect x="0" y="0" width="96" height={PHOTO_HEIGHT} fill="#151f27" />
        <rect x="384" y="0" width="96" height={PHOTO_HEIGHT} fill="#151f27" />
        <line x1="96" y1="0" x2="96" y2={PHOTO_HEIGHT} stroke="#2a3946" strokeWidth="2" />
        <line x1="384" y1="0" x2="384" y2={PHOTO_HEIGHT} stroke="#2a3946" strokeWidth="2" />
        <ellipse cx="220" cy="140" rx="195" ry="155" fill="#2c3f50" opacity="0.72" />
        <ellipse cx="210" cy="110" rx="125" ry="95" fill="#3f576c" opacity="0.48" />
        {/* Soft studio bokeh dots */}
        <circle cx="56" cy="64" r="18" fill="#a68b60" opacity="0.16" />
        <circle cx="426" cy="86" r="24" fill="#d4b47c" opacity="0.13" />
        <circle cx="404" cy="142" r="11" fill="#89aec4" opacity="0.18" />
        <circle cx="72" cy="128" r="10" fill="#89aec4" opacity="0.14" />

        {/* Master Quang's tailored suit torso & lapels */}
        <path d="M72 360 L102 204 Q146 168 205 164 Q264 168 308 204 L336 360 Z" fill="#181e26" />
        {/* Subtle shoulder rim light */}
        <path d="M102 204 Q146 168 205 164 Q264 168 308 204" fill="none" stroke="#475c6e" strokeWidth="2.5" opacity="0.6" />
        {/* Crisp white dress shirt V-front */}
        <polygon points="184,162 226,162 205,274" fill="#eae5d8" />
        {/* Suit lapels */}
        <polygon points="184,162 152,188 176,222 166,232 205,280" fill="#232c37" stroke="#10151b" strokeWidth="1.5" />
        <polygon points="226,162 258,188 234,222 244,232 205,280" fill="#232c37" stroke="#10151b" strokeWidth="1.5" />
        {/* Silk crimson tie with knot and subtle highlight */}
        <polygon points="196,168 214,168 211,184 199,184" fill="#8a1824" />
        <polygon points="199,184 211,184 217,256 205,274 193,256" fill="#a8202e" />
        <polygon points="203,186 208,186 211,248 205,260" fill="#c73846" opacity="0.55" />
        {/* Pocket square */}
        <polygon points="124,238 144,232 148,244 126,246" fill="#e5decb" />
        <line x1="122" y1="246" x2="152" y2="244" stroke="#313e4c" strokeWidth="2" />

        {/* Neck & Head */}
        <rect x="187" y="136" width="36" height="32" rx="10" fill="#cfa27d" />
        <path d="M187 148 Q205 160 223 148 L223 138 L187 138 Z" fill="#b4835e" opacity="0.6" />
        {/* Ears */}
        <ellipse cx="160" cy="102" rx="8" ry="13" fill="#cfa27d" />
        <ellipse cx="250" cy="102" rx="8" ry="13" fill="#cfa27d" />
        {/* Face contour */}
        <ellipse cx="205" cy="98" rx="45" ry="51" fill="#ddb38f" />
        {/* Slight cheek & jaw studio shading */}
        <path d="M166 112 Q178 144 205 148 Q232 144 244 112 Q228 134 205 136 Q182 134 166 112 Z" fill="#c69672" opacity="0.45" />
        {/* Groomed dark hair */}
        <path
          d="M158 96 Q155 44 204 42 Q252 44 252 96 Q244 74 226 68 Q204 62 180 70 Q165 75 158 96 Z"
          fill="#1f1c18"
        />
        <path d="M174 56 Q204 46 236 58" fill="none" stroke="#47423b" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
        {/* Eyebrows, eyes & glasses */}
        <path d="M176 84 Q188 79 198 83" fill="none" stroke="#241e18" strokeWidth="3" strokeLinecap="round" />
        <path d="M212 83 Q222 79 234 84" fill="none" stroke="#241e18" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="187" cy="95" rx="6" ry="3.5" fill="#f7f4ee" />
        <ellipse cx="223" cy="95" rx="6" ry="3.5" fill="#f7f4ee" />
        <circle cx="187" cy="95" r="2.7" fill="#1d1a17" />
        <circle cx="223" cy="95" r="2.7" fill="#1d1a17" />
        <g fill="none" stroke="#2a2d33" strokeWidth="2">
          <rect x="174" y="88" width="25" height="15" rx="4" />
          <rect x="211" y="88" width="25" height="15" rx="4" />
          <line x1="199" y1="95" x2="211" y2="95" />
        </g>
        {/* Nose & overly polished smile */}
        <path d="M205 96 L202 112 L209 113" fill="none" stroke="#b3825f" strokeWidth="2" strokeLinecap="round" />
        <path d="M190 124 Q205 134 220 124" fill="#f4efe4" stroke="#9e6250" strokeWidth="2" />

        {/* Right suit sleeve coming in to hold the certificate */}
        <path d="M388 240 L480 266 L480 354 L374 304 Z" fill="#181e26" />
        <polygon points="376,246 394,250 384,300 368,294" fill="#eae5d8" />

        {/* Certificate inside EXPERT_AREAS.CERT_TEXT (150, 190, 138x100) */}
        <g>
          <rect
            x={cert.x}
            y={cert.y}
            width={cert.width}
            height={cert.height}
            rx="3"
            fill="#f4eed6"
            stroke="#8e7434"
            strokeWidth="3.5"
          />
          <rect
            x={cert.x + 6}
            y={cert.y + 6}
            width={cert.width - 12}
            height={cert.height - 12}
            fill="none"
            stroke="#c1a559"
            strokeWidth="1.2"
          />
          {/* Decorative crest emblem at top center of certificate */}
          <circle cx={cert.x + cert.width / 2} cy={cert.y + 15} r="5.5" fill="#b39242" />
          <circle cx={cert.x + cert.width / 2} cy={cert.y + 15} r="2.5" fill="#f4eed6" />
          {/* AI-distorted gibberish pseudo-script strokes (zero real <text>) */}
          <g fill="none" stroke="#36322b" strokeWidth="2.3" strokeLinecap="round">
            <path d={`M${cert.x + 15} ${cert.y + 30} q7 -7 13 1 t14 -3 t12 4 t16 -4 t14 3 t14 -2 t12 3`} />
            <path d={`M${cert.x + 15} ${cert.y + 44} q9 6 14 -3 t15 4 t11 -6 t18 5 t16 -4 t14 4`} />
            <path d={`M${cert.x + 15} ${cert.y + 58} q6 -6 14 2 t12 -5 t16 5 t12 -3 t16 4`} />
            <path d={`M${cert.x + 15} ${cert.y + 72} q8 5 16 -2 t11 4 t18 -4 t12 3`} />
            {/* Warped stray loops resembling garbled AI glyphs */}
            <path d={`M${cert.x + 36} ${cert.y + 41} c4 -8 9 7 2 8 c-5 1 -4 -6 4 -5`} strokeWidth="1.6" />
            <path d={`M${cert.x + 78} ${cert.y + 55} c5 -7 10 6 3 8 c-6 1 -3 -7 5 -4`} strokeWidth="1.6" />
          </g>
          {/* Red embossed seal + ribbon tails */}
          <polygon
            points={`${cert.x + cert.width - 31},${cert.y + cert.height - 18} ${cert.x + cert.width - 36},${cert.y + cert.height - 4} ${cert.x + cert.width - 25},${cert.y + cert.height - 10}`}
            fill="#8f1c26"
          />
          <polygon
            points={`${cert.x + cert.width - 19},${cert.y + cert.height - 18} ${cert.x + cert.width - 14},${cert.y + cert.height - 4} ${cert.x + cert.width - 25},${cert.y + cert.height - 10}`}
            fill="#8f1c26"
          />
          <circle cx={cert.x + cert.width - 25} cy={cert.y + cert.height - 23} r="11" fill="#b3202e" stroke="#e4c26b" strokeWidth="1.6" />
          <circle cx={cert.x + cert.width - 25} cy={cert.y + cert.height - 23} r="6.5" fill="none" stroke="#f0d791" strokeWidth="1" strokeDasharray="2 2" />
        </g>

        {/* Six-finger hand with fused joints inside EXPERT_AREAS.SIX_FINGER (300, 226, 96x80) */}
        <g>
          {/* Palm base */}
          <rect
            x={hand.x + 2}
            y={hand.y + 28}
            width="90"
            height="50"
            rx="16"
            fill="#d9ad87"
            stroke="#8a6244"
            strokeWidth="1.6"
          />
          {/* Palm shading */}
          <path
            d={`M${hand.x + 12} ${hand.y + 52} Q${hand.x + 48} ${hand.y + 66} ${hand.x + 84} ${hand.y + 56}`}
            fill="none"
            stroke="#b4845e"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Six clearly visible fingers with subtle fused webbing/knuckles */}
          {[0, 1, 2, 3, 4, 5].map((finger) => {
            const fx = hand.x + 3 + finger * 14.8;
            const fy = hand.y + (finger === 0 || finger === 5 ? 6 : 1);
            const fh = finger === 0 || finger === 5 ? 36 : 42;
            return (
              <g key={finger}>
                <rect
                  x={fx}
                  y={fy}
                  width="12.5"
                  height={fh}
                  rx="6"
                  fill="#deb48f"
                  stroke="#8a6244"
                  strokeWidth="1.4"
                />
                {/* Fingernail */}
                <rect x={fx + 2.8} y={fy + 2.5} width="6.9" height="7" rx="3" fill="#f2d9c2" opacity="0.88" />
                {/* Knuckle crease */}
                <line x1={fx + 2.5} x2={fx + 10} y1={fy + 20} y2={fy + 20} stroke="#9c704e" strokeWidth="1.2" />
              </g>
            );
          })}
          {/* Fused joint bridges between fingers 1-2 and 3-4 (uncanny AI artifact) */}
          <rect x={hand.x + 14} y={hand.y + 16} width="18" height="14" rx="4" fill="#d9ad87" stroke="#9d7150" strokeWidth="1" />
          <rect x={hand.x + 44} y={hand.y + 18} width="18" height="14" rx="4" fill="#d9ad87" stroke="#9d7150" strokeWidth="1" />
        </g>

        {/* Found anomaly dashed golden outlines */}
        {ANOMALIES.filter(({ anomaly }) => found.includes(anomaly)).map(({ anomaly }) => {
          const area = EXPERT_AREAS[anomaly];
          return (
            <rect
              key={anomaly}
              x={area.x - 4}
              y={area.y - 4}
              width={area.width + 8}
              height={area.height + 8}
              rx="4"
              fill="none"
              stroke="#ffd36b"
              strokeWidth="3"
              strokeDasharray="8 4"
            />
          );
        })}
      </svg>
    </div>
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
  const [tab, setTab] = useState<Tab>(1);
  const magnifier = useMagnifier(tab);
  const closeButton = useRef<HTMLButtonElement>(null);
  const domainChecked = useSelector(store, selectDomainChecked);
  const found = useSelector(store, selectFound);

  useEffect(() => {
    closeButton.current?.focus();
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
            <span className="laptop-window-dots" aria-hidden="true">
              <span className="dot-red" />
              <span className="dot-amber" />
              <span className="dot-green" />
            </span>
            <h2>{t(language, UI_KEYS.laptopHeading)}</h2>
          </div>
          <span className="laptop-camera-dot" aria-hidden="true" />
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
          role="tabpanel"
          id="laptop-panel"
          className="laptop-tabpanel"
          aria-labelledby={`laptop-tab-${tab}`}
          style={{ overflow: 'auto', minHeight: 0 }}
        >
          {tab === 1 ? (
            <div className="tab-fake-exchange" data-testid="laptop-tab1-panel">
              <div className="laptop-browser-bar">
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
                <ExpertPhoto label={t(language, UI_KEYS.laptopExpertPhoto)} found={found} />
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
      </div>
      <Glitch store={store} channel={channel} sound={sound} />
    </section>
  );
}
