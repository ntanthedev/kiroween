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
import { hitAt } from '../../magnifier/hitAreas';
import { ImageMagnifier, useMagnifier } from '../../magnifier/ImageMagnifier';
import '../../theme/devices.css';
import { UI_KEYS, type UiKey } from '../../uiKeys';
import { OfficerPhotoArt } from '../photos/OfficerPhotoArt';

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
              <OfficerPhotoArt
                label={t(language, UI_KEYS.thread2IdPhoto)}
                accountText={t(language, UI_KEYS.thread2Account)}
                marked={marked}
              />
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
