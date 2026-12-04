// Phone thread 2: "Lt. Col. Hung" and TRAP_01 (script section 6, R19.4-R19.13,
// R23.4, R23.12, R24.4, R28). Everything shown comes from `getThread2View`:
//
// - `floodVisible`: the pop-up flood over the thread and the flashing
//   Transfer_Button, with no countdown. With Reduce effects on the button is steady;
//   every message is on screen at the same moment either way (R23.12). The flood
//   is Engine state, not a Presentation_Effect (R24.4).
// - `warningVisible`: the text of `warningKey` and a button that closes it.
// - `closeVerifyAvailable`: `[Close / Verify]`.
// - `messagesReadable`: the officer's messages and ID photo, unobstructed, with the
//   Image_Magnifier. With the magnifier on and `officerMarkingEnabled`, a click on
//   the insignia, name plate or receiving account dispatches `markOfficerFinding`.
//
// DOM order is the focus order (R19.13): the warning's button, `[Close / Verify]`,
// the magnifier, and last the Transfer_Button. A flood message never takes focus
// (R19.10): nothing here calls `focus()` on arrival, and when the control that
// held focus leaves the screen, focus goes to `restFocus`, a control that ends no
// trap and transfers no money.
import { useEffect } from 'react';
import {
  closeVerify,
  closeWarning,
  getEvidenceMarks,
  getPreferences,
  getThread2View,
  markOfficerFinding,
  pressTransfer,
  type EngineStore,
} from '../../../engine';
import type { PressureWriter } from '../../../interaction/presentationContract';
import { t } from '../../../locales/ui';
import { FloodPressureSource } from '../../effects/FloodPressureSource';
import { activateProps, useLanguage, useSelector } from '../../hooks';
import { hitAt, OFFICER_AREAS, PHOTO_HEIGHT, PHOTO_WIDTH } from '../../magnifier/hitAreas';
import { ImageMagnifier, useMagnifier } from '../../magnifier/ImageMagnifier';
import '../../theme/devices.css';
import { UI_KEYS, type UiKey } from '../../uiKeys';

const FLASH_ANIMATION = 'ir-transfer-flash';
// One glow per 900 ms: at most one flash a second (R23.6). The text and its
// background never change, so the label keeps its contrast through the flash.
const KEYFRAMES = `@keyframes ${FLASH_ANIMATION} { 0%, 100% { box-shadow: 0 0 0 0 rgba(255, 90, 90, 0); } 50% { box-shadow: 0 0 18px 8px rgba(255, 90, 90, 0.95); } }`;
const FINDING_KEYS: Readonly<Record<'INSIGNIA' | 'NAMEPLATE' | 'ACCOUNT', UiKey>> = {
  INSIGNIA: UI_KEYS.findingInsignia,
  NAMEPLATE: UI_KEYS.findingNamePlate,
  ACCOUNT: UI_KEYS.findingAccount,
};
const FLOOD_MESSAGES: ReadonlyArray<{ key: UiKey; top: string; left: string }> = [
  { key: UI_KEYS.floodMsg1, top: '8%', left: '4%' },
  { key: UI_KEYS.floodMsg2, top: '38%', left: '14%' },
];
const POPUP_STYLE = {
  position: 'absolute',
  maxWidth: '78%',
  margin: 0,
  padding: '0.6rem 0.85rem',
  color: '#ffffff',
  background: '#3d0b10',
  border: '2px solid #ff6b6b',
  borderRadius: 8,
  fontWeight: 700,
} as const;

/**
 * The ID photo, laid out PHOTO_WIDTH x PHOTO_HEIGHT (480 x 360) with each
 * finding feature inside its exact hit rectangle in `OFFICER_AREAS`.
 * Uses zero DOM `id`s because ImageMagnifier renders it twice (main + lens).
 */
function OfficerPhoto({
  store,
  marked,
}: {
  store: EngineStore;
  marked: readonly (keyof typeof OFFICER_AREAS)[];
}) {
  const language = useLanguage(store);
  const insignia = OFFICER_AREAS.INSIGNIA;
  const namePlate = OFFICER_AREAS.NAMEPLATE;
  const account = OFFICER_AREAS.ACCOUNT;
  const box = (rect: { x: number; y: number; width: number; height: number }) =>
    ({ position: 'absolute', left: rect.x, top: rect.y, width: rect.width, height: rect.height }) as const;

  return (
    <div
      className="officer-photo"
      role="img"
      aria-label={t(language, UI_KEYS.thread2IdPhoto)}
      style={{
        position: 'relative',
        width: PHOTO_WIDTH,
        height: PHOTO_HEIGHT,
        background: '#1e2c26',
        color: '#f0e8d7',
        overflow: 'hidden',
      }}
    >
      {/* Inline SVG backdrop, official portrait, uniform, and crooked rank insignia */}
      <svg
        aria-hidden="true"
        width={PHOTO_WIDTH}
        height={PHOTO_HEIGHT}
        viewBox={`0 0 ${PHOTO_WIDTH} ${PHOTO_HEIGHT}`}
        style={{ position: 'absolute', inset: 0, display: 'block' }}
      >
        {/* Staged office backdrop with muted vertical wall panels and emblem watermark */}
        <rect width={PHOTO_WIDTH} height={PHOTO_HEIGHT} fill="#1f2d28" />
        <rect x="0" y="0" width="84" height={PHOTO_HEIGHT} fill="#182420" />
        <rect x="396" y="0" width="84" height={PHOTO_HEIGHT} fill="#182420" />
        <ellipse cx="240" cy="145" rx="185" ry="135" fill="#2c4037" opacity="0.65" />
        {/* Faint fake-official seal behind portrait */}
        <circle cx="364" cy="90" r="46" fill="none" stroke="#85744a" strokeWidth="2.5" opacity="0.22" />
        <circle cx="364" cy="90" r="34" fill="none" stroke="#85744a" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.22" />
        <polygon
          points="364,62 370,80 389,80 374,91 380,109 364,98 348,109 354,91 339,80 358,80"
          fill="#85744a"
          opacity="0.18"
        />

        {/* Military/service olive uniform torso */}
        <path d="M58 310 L86 154 Q158 124 240 124 Q322 124 394 154 L422 310 Z" fill="#3a4c32" />
        {/* Darker shoulder seam & lapel structure */}
        <path d="M86 154 Q158 126 240 126 Q322 126 394 154" fill="none" stroke="#253220" strokeWidth="3" />
        {/* Dress shirt & uniform tie */}
        <polygon points="214,126 266,126 240,226" fill="#e8e2d0" />
        <polygon points="231,132 249,132 245,148 235,148" fill="#233022" />
        <polygon points="235,148 245,148 250,214 240,228 230,214" fill="#2b3b29" />
        {/* Uniform collar lapels */}
        <polygon points="214,126 176,154 202,188 192,196 240,234" fill="#465c3c" stroke="#222e1d" strokeWidth="1.8" />
        <polygon points="266,126 304,154 278,188 288,196 240,234" fill="#465c3c" stroke="#222e1d" strokeWidth="1.8" />
        {/* Collar pins (slightly mismatched to reinforce forgery feel) */}
        <circle cx="195" cy="160" r="4" fill="#d9b44a" />
        <circle cx="287" cy="154" r="4" fill="#d9b44a" />
        {/* Center placket & brass buttons */}
        <line x1="240" y1="230" x2="240" y2="294" stroke="#253220" strokeWidth="2.5" />
        <circle cx="240" cy="248" r="5" fill="#d4b04c" stroke="#6e571c" strokeWidth="1.2" />
        <circle cx="240" cy="276" r="5" fill="#d4b04c" stroke="#6e571c" strokeWidth="1.2" />
        {/* Left chest pocket outline */}
        <rect x="278" y="238" width="78" height="44" rx="3" fill="#34452d" stroke="#23301f" strokeWidth="1.6" />
        <path d="M278 246 L317 256 L356 246" fill="none" stroke="#23301f" strokeWidth="1.6" />

        {/* Neck & Head */}
        <rect x="220" y="102" width="40" height="30" rx="10" fill="#c39573" />
        <ellipse cx="196" cy="76" rx="8" ry="12" fill="#c39573" />
        <ellipse cx="284" cy="76" rx="8" ry="12" fill="#c39573" />
        <ellipse cx="240" cy="74" rx="44" ry="46" fill="#d1a482" />
        {/* Jaw shadow */}
        <path d="M202 88 Q216 116 240 119 Q264 116 278 88 Q260 107 240 109 Q220 107 202 88 Z" fill="#b78665" opacity="0.45" />
        {/* Peaked service cap */}
        <path d="M188 52 Q240 16 292 52 L284 62 Q240 48 196 62 Z" fill="#31422a" stroke="#1e2919" strokeWidth="1.8" />
        <path d="M196 58 Q240 45 284 58 L280 65 Q240 54 200 65 Z" fill="#8b1f27" />
        <path d="M198 63 Q240 53 282 63 Q240 72 198 63 Z" fill="#171b18" />
        {/* Cap star badge */}
        <circle cx="240" cy="40" r="8" fill="#a8202c" stroke="#e0bc56" strokeWidth="1.5" />
        <polygon points="240,34 241.7,38.4 246.3,38.6 242.6,41.3 243.9,45.8 240,43.1 236.1,45.8 237.4,41.3 233.7,38.6 238.3,38.4" fill="#f0d36e" />
        {/* Stern brows, eyes, nose, firm mouth */}
        <path d="M212 72 Q222 68 232 72" fill="none" stroke="#241e18" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M248 72 Q258 68 268 72" fill="none" stroke="#241e18" strokeWidth="2.8" strokeLinecap="round" />
        <ellipse cx="223" cy="80" rx="5.5" ry="3.2" fill="#f5f2eb" />
        <ellipse cx="257" cy="80" rx="5.5" ry="3.2" fill="#f5f2eb" />
        <circle cx="223" cy="80" r="2.5" fill="#1a1714" />
        <circle cx="257" cy="80" r="2.5" fill="#1a1714" />
        <path d="M240 80 L238 94 L244 95" fill="none" stroke="#a87958" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="228" y1="104" x2="252" y2="104" stroke="#855143" strokeWidth="2.2" strokeLinecap="round" />

        {/* Misplaced / crooked non-regulation rank insignia inside OFFICER_AREAS.INSIGNIA (96, 150, 72x56) */}
        <g transform={`rotate(-14 ${insignia.x + insignia.width / 2} ${insignia.y + insignia.height / 2})`}>
          <rect
            x={insignia.x + 4}
            y={insignia.y + 8}
            width={insignia.width - 8}
            height={insignia.height - 16}
            rx="4"
            fill="#8c1922"
            stroke="#e0be53"
            strokeWidth="2.5"
          />
          {/* Mismatched diagonal gold stripes & off-center stars */}
          <line x1={insignia.x + 14} y1={insignia.y + 10} x2={insignia.x + 14} y2={insignia.y + insignia.height - 10} stroke="#e0be53" strokeWidth="3" />
          <line x1={insignia.x + 21} y1={insignia.y + 10} x2={insignia.x + 21} y2={insignia.y + insignia.height - 10} stroke="#e0be53" strokeWidth="2" />
          <polygon
            points={`${insignia.x + 36},${insignia.y + 16} ${insignia.x + 38.4},${insignia.y + 22.5} ${insignia.x + 45},${insignia.y + 22.8} ${insignia.x + 39.8},${insignia.y + 26.8} ${insignia.x + 41.6},${insignia.y + 33} ${insignia.x + 36},${insignia.y + 29.2} ${insignia.x + 30.4},${insignia.y + 33} ${insignia.x + 32.2},${insignia.y + 26.8} ${insignia.x + 27},${insignia.y + 22.8} ${insignia.x + 33.6},${insignia.y + 22.5}`}
            fill="#f5d96b"
          />
          <polygon
            points={`${insignia.x + 54},${insignia.y + 23} ${insignia.x + 56.2},${insignia.y + 28.8} ${insignia.x + 62},${insignia.y + 29.1} ${insignia.x + 57.4},${insignia.y + 32.6} ${insignia.x + 59},${insignia.y + 38} ${insignia.x + 54},${insignia.y + 34.7} ${insignia.x + 49},${insignia.y + 38} ${insignia.x + 50.6},${insignia.y + 32.6} ${insignia.x + 46},${insignia.y + 29.1} ${insignia.x + 51.8},${insignia.y + 28.8}`}
            fill="#f5d96b"
          />
          {/* Crooked stray pin */}
          <circle cx={insignia.x + 58} cy={insignia.y + 16} r="3" fill="#f5d96b" />
        </g>

        {/* Subtle ID-card bottom dark gradient band behind account box */}
        <rect x="0" y="284" width={PHOTO_WIDTH} height="76" fill="#0d1317" opacity="0.88" />
        <line x1="0" y1="284" x2={PHOTO_WIDTH} y2="284" stroke="#a68b60" strokeWidth="1.5" opacity="0.7" />
      </svg>

      {/* AI-distorted uniform nameplate inside OFFICER_AREAS.NAMEPLATE (204, 196, 120x36) */}
      <div
        aria-hidden="true"
        style={{
          ...box(namePlate),
          background: '#ece4ce',
          color: '#181b18',
          border: '2px solid #8a733b',
          borderRadius: 3,
          boxSizing: 'border-box',
          fontSize: 15,
          fontWeight: 700,
          lineHeight: '32px',
          textAlign: 'center',
          letterSpacing: 1.5,
          overflow: 'hidden',
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.45)',
        }}
      >
        HÙNỮ TRƯỞÑG
      </div>

      {/* Personal receiving account strip inside OFFICER_AREAS.ACCOUNT (48, 292, 384x44) */}
      <div
        data-testid="officer-account-line"
        style={{
          ...box(account),
          background: '#10161c',
          color: '#f0e8d7',
          border: '1px solid #a68b60',
          borderRadius: 4,
          boxSizing: 'border-box',
          fontSize: 16,
          fontWeight: 600,
          lineHeight: '42px',
          textAlign: 'center',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        }}
      >
        {t(language, UI_KEYS.thread2Account)}
      </div>

      {/* Golden forensic outlines for marked findings */}
      {marked.map((finding) => (
        <div
          key={finding}
          aria-hidden="true"
          data-marked={finding}
          style={{
            ...box(OFFICER_AREAS[finding]),
            border: '3px solid #ffd54a',
            borderRadius: 4,
            boxSizing: 'border-box',
            pointerEvents: 'none',
            boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.65)',
          }}
        />
      ))}
    </div>
  );
}

export function Thread2({
  store,
  pressureWriter,
  restFocus,
}: {
  store: EngineStore;
  pressureWriter: PressureWriter;
  /** Moves focus to a control that ends no trap and transfers no money. */
  restFocus: () => void;
}) {
  const language = useLanguage(store);
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
  const view = useSelector(store, getThread2View);
  const marks = useSelector(store, getEvidenceMarks);
  const magnifier = useMagnifier(2);
  const flood = view?.floodVisible === true;
  const warningKey = view?.warningVisible === true ? view.warningKey : null;
  const closeVerifyAvailable = view?.closeVerifyAvailable === true;
  const readable = view?.messagesReadable === true;
  const markingEnabled = view?.officerMarkingEnabled === true;
  const marked = marks?.officerFindings ?? [];

  // When the control the Player pressed leaves the screen (the Transfer_Button, the
  // warning's close button, `[Close / Verify]`), the browser drops focus to the page.
  // Put it back on a harmless control instead of leaving the Player with no focus.
  const stage = `${flood}|${warningKey}|${closeVerifyAvailable}|${readable}`;
  useEffect(() => {
    const active = document.activeElement;
    if (active === null || active === document.body) restFocus();
  }, [stage, restFocus]);

  const onPhotoClick = (point: { x: number; y: number }) => {
    if (!markingEnabled) return;
    const finding = hitAt('OFFICER', point.x, point.y);
    if (finding !== null) store.dispatch(markOfficerFinding(finding));
  };

  return (
    <div className="thread2" data-testid="phone-thread2" style={{ position: 'relative' }}>
      <FloodPressureSource store={store} pressureWriter={pressureWriter} active={flood} />
      {warningKey === null ? null : (
        <div className="trap-warning" data-testid="trap-warning" role="alert">
          <p data-evidence="trap-warning">{t(language, warningKey)}</p>
          <button
            type="button"
            className="close-warning"
            data-testid="close-warning"
            aria-label={t(language, UI_KEYS.close)}
            {...activateProps(() => store.dispatch(closeWarning()))}
          >
            X
          </button>
        </div>
      )}
      {closeVerifyAvailable ? (
        <button
          type="button"
          className="close-verify"
          data-testid="close-verify"
          style={{ position: 'relative', zIndex: 2 }}
          {...activateProps(() => store.dispatch(closeVerify()))}
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 1.8 L15 4.2 V8.6 C15 12.5 12.4 15.2 9 16.3 C5.6 15.2 3 12.5 3 8.6 V4.2 Z" />
            <path d="M6.4 9.1 L8.2 10.9 L11.8 7.1" />
          </svg>
          {t(language, UI_KEYS.closeVerifyButton)}
        </button>
      ) : null}
      <div
        className="thread2-stage"
        data-testid="thread2-stage"
        data-flood={flood ? 'true' : 'false'}
        style={{ position: 'relative', minHeight: flood ? '14rem' : undefined }}
      >
        {readable ? (
          <div className="officer-messages" data-testid="officer-messages">
            <p data-evidence="thread2-msg1">{t(language, UI_KEYS.thread2Msg1)}</p>
            <ImageMagnifier store={store} magnifier={magnifier} onPhotoClick={onPhotoClick}>
              <OfficerPhoto store={store} marked={marked} />
            </ImageMagnifier>
            <p data-evidence="thread2-msg2">{t(language, UI_KEYS.thread2Msg2)}</p>
            <p data-evidence="thread2-msg3">{t(language, UI_KEYS.thread2Msg3)}</p>
            {marked.length === 0 ? null : (
              <ul className="officer-findings" data-testid="officer-findings">
                {marked.map((finding) => (
                  <li key={finding} data-testid={`officer-finding-${finding}`} data-evidence={`finding-${finding}`}>
                    {t(language, FINDING_KEYS[finding])}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
        {flood ? (
          <div
            className="flood"
            data-testid="flood"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'rgba(26, 4, 6, 0.92)' }}
          >
            {FLOOD_MESSAGES.map((message, index) => (
              <p
                key={index}
                className="flood-message"
                data-testid={`flood-message-${index + 1}`}
                style={{ ...POPUP_STYLE, top: message.top, left: message.left }}
              >
                {t(language, message.key)}
              </p>
            ))}
          </div>
        ) : null}
      </div>
      {flood ? (
        <button
          type="button"
          className="transfer-button"
          data-testid="transfer-button"
          data-flash={reduceEffects ? 'steady' : 'flashing'}
          style={{
            position: 'relative',
            zIndex: 2,
            marginTop: '0.25rem',
            padding: '0.7rem 1.05rem',
            color: '#ffffff',
            background: '#b3001b',
            border: '2px solid #ffffff',
            borderRadius: 8,
            fontWeight: 700,
            animationName: reduceEffects ? 'none' : FLASH_ANIMATION,
            animationDuration: '900ms',
            animationIterationCount: 'infinite',
            animationTimingFunction: 'ease-in-out',
          }}
          {...activateProps(() => store.dispatch(pressTransfer()))}
        >
          {t(language, UI_KEYS.transferButton)}
        </button>
      ) : null}
      <style>{KEYFRAMES}</style>
    </div>
  );
}
