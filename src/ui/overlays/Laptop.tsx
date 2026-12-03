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
  [40, 44, 36, 42], [42, 48, 40, 47], [47, 50, 44, 45], [45, 53, 44, 52], [52, 58, 50, 57],
  [57, 60, 53, 55], [55, 64, 54, 63], [63, 69, 61, 68], [68, 72, 64, 66], [66, 76, 65, 75],
  [75, 82, 73, 81], [81, 86, 78, 79], [79, 90, 78, 89], [89, 96, 86, 95],
];
function Candlesticks({ label }: { label: string }) {
  const width = 420;
  const height = 150;
  const step = width / CANDLES.length;
  const y = (value: number) => height - 8 - value * 1.3;
  return (
    <svg
      role="img"
      aria-label={label}
      width="100%"
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ maxWidth: width, background: '#0b1018', border: '1px solid #33425e' }}
    >
      {CANDLES.map(([open, high, low, close], index) => {
        const x = index * step + step / 2;
        const rising = close >= open;
        const color = rising ? '#38b36b' : '#d94c4c';
        return (
          <g key={index} stroke={color} fill={color}>
            <line x1={x} x2={x} y1={y(high)} y2={y(low)} strokeWidth={2} />
            <rect
              x={x - step * 0.3}
              y={y(Math.max(open, close))}
              width={step * 0.6}
              height={Math.max(2, Math.abs(y(open) - y(close)))}
            />
          </g>
        );
      })}
    </svg>
  );
}
/**
 * The "Master Quang" photo, drawn at PHOTO_WIDTH x PHOTO_HEIGHT. The certificate
 * fills the CERT_TEXT rectangle and the six-finger hand the SIX_FINGER rectangle
 * of `hitAreas.ts`. The gibberish on the certificate is drawn as strokes, so the
 * photo carries no text. A found anomaly gets an outline.
 */
function ExpertPhoto({ label, found }: { label: string; found: readonly Tab2Anomaly[] }) {
  const cert = EXPERT_AREAS.CERT_TEXT;
  const hand = EXPERT_AREAS.SIX_FINGER;
  return (
    <div role="img" aria-label={label} style={{ width: PHOTO_WIDTH, height: PHOTO_HEIGHT }}>
      <svg width={PHOTO_WIDTH} height={PHOTO_HEIGHT} viewBox={`0 0 ${PHOTO_WIDTH} ${PHOTO_HEIGHT}`}>
        <rect width={PHOTO_WIDTH} height={PHOTO_HEIGHT} fill="#46566e" />
        <path d="M90 360 L112 196 Q200 150 288 196 L310 360 Z" fill="#1d2129" />
        <path d="M200 168 L184 200 L200 300 L216 200 Z" fill="#a31d2a" />
        <rect x="184" y="136" width="32" height="34" fill="#d9b08c" />
        <circle cx="200" cy="96" r="46" fill="#d9b08c" />
        <path d="M154 90 Q156 44 202 46 Q246 46 246 90 Q226 66 200 68 Q176 68 154 90 Z" fill="#232018" />
        <rect
          x={cert.x}
          y={cert.y}
          width={cert.width}
          height={cert.height}
          fill="#f2ecd2"
          stroke="#8a7a3a"
          strokeWidth="3"
        />
        <g fill="none" stroke="#3b3a33" strokeWidth="2.5" strokeLinecap="round">
          <path d={`M${cert.x + 14} ${cert.y + 20} q10 -9 18 0 t18 0 t18 0 t18 0 t18 0`} />
          <path d={`M${cert.x + 14} ${cert.y + 36} q8 8 14 -2 t16 3 t12 -6 t20 4 t22 -3`} />
          <path d={`M${cert.x + 14} ${cert.y + 52} q12 -8 16 2 t14 -5 t20 6 t18 -2`} />
          <path d={`M${cert.x + 14} ${cert.y + 68} q6 7 20 -1 t12 4 t24 -3 t20 2`} />
        </g>
        <circle cx={cert.x + cert.width - 26} cy={cert.y + cert.height - 22} r="12" fill="#b3202e" />
        <g fill="#d9b08c" stroke="#8c6a4c" strokeWidth="1.5">
          <rect x={hand.x} y={hand.y + 24} width="96" height="56" rx="14" />
          {[0, 1, 2, 3, 4, 5].map((finger) => (
            <rect key={finger} x={hand.x + 2 + finger * 15.5} y={hand.y} width="12" height="40" rx="6" />
          ))}
          <rect x={hand.x + 18} y={hand.y + 8} width="26" height="10" rx="4" />
        </g>
        {ANOMALIES.filter(({ anomaly }) => found.includes(anomaly)).map(({ anomaly }) => {
          const area = EXPERT_AREAS[anomaly];
          return (
            <rect
              key={anomaly}
              x={area.x - 4}
              y={area.y - 4}
              width={area.width + 8}
              height={area.height + 8}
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
        <header>
          <h2>{t(language, UI_KEYS.laptopHeading)}</h2>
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
        <div role="tablist" className="browser-tabs" style={{ display: 'flex', gap: '0.5rem', margin: '0.5rem 0' }}>
          {TABS.map(({ tab: value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              id={`laptop-tab-${value}`}
              aria-selected={tab === value}
              aria-controls="laptop-panel"
              data-testid={`laptop-tab-${value}`}
              style={{ fontWeight: tab === value ? 700 : 400, textDecoration: tab === value ? 'underline' : 'none' }}
              onClick={() => setTab(value)}
            >
              {t(language, label)}
            </button>
          ))}
        </div>
        <div
          role="tabpanel"
          id="laptop-panel"
          aria-labelledby={`laptop-tab-${tab}`}
          style={{ overflow: 'auto', minHeight: 0 }}
        >
          {tab === 1 ? (
            <div className="tab-fake-exchange" data-testid="laptop-tab1-panel">
              <div className="toolbar" style={{ margin: '0.25rem 0' }}>
                {checkDomainButton}
              </div>
              <p className="address-bar" data-evidence="address" style={{ margin: '0.5rem 0' }}>
                {t(language, UI_KEYS.laptopAddress)}
              </p>
              <figure style={{ margin: '0.5rem 0' }}>
                <Candlesticks label={t(language, UI_KEYS.laptopChart)} />
                <figcaption>{t(language, UI_KEYS.laptopChart)}</figcaption>
              </figure>
              <div
                className="system-error"
                data-evidence="system-error"
                style={{
                  margin: '0.5rem 0',
                  padding: '0.6rem 0.9rem',
                  color: '#ffffff',
                  background: '#8a0b12',
                  border: '2px solid #ff5a5a',
                  fontWeight: 700,
                }}
              >
                {t(language, UI_KEYS.laptopSystemError)}
              </div>
              {domainChecked ? (
                <p className="domain-result" data-evidence="domain-result" style={{ margin: '0.5rem 0' }}>
                  {t(language, UI_KEYS.laptopDomainResult)}
                </p>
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
              <h3 data-evidence="expert-name">{t(language, UI_KEYS.laptopExpertName)}</h3>
              <p data-evidence="expert-ad" style={{ margin: '0.25rem 0' }}>
                {t(language, UI_KEYS.laptopExpertAd)}
              </p>
              <ul className="anomalies" data-testid="laptop-anomalies" style={{ margin: '0.5rem 0' }}>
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
