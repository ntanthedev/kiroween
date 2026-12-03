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
  padding: '0.5rem 0.75rem',
  color: '#ffffff',
  background: '#3d0b10',
  border: '2px solid #ff6b6b',
  borderRadius: 6,
  fontWeight: 700,
} as const;
/** The ID photo, laid out PHOTO_WIDTH x PHOTO_HEIGHT with each feature inside its hit rectangle. */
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
      style={{ position: 'relative', width: PHOTO_WIDTH, height: PHOTO_HEIGHT, background: '#2c3a2a', color: '#f4f1e6' }}
    >
      <div
        aria-hidden="true"
        style={{ position: 'absolute', left: 190, top: 24, width: 100, height: 110, borderRadius: '50%', background: '#c79a7a' }}
      />
      <div
        aria-hidden="true"
        style={{ position: 'absolute', left: 70, top: 130, width: 340, height: 150, background: '#4b5d3f' }}
      />
      <div
        aria-hidden="true"
        style={{ ...box(insignia), background: '#d8b43a', border: '2px solid #7a5d08', boxSizing: 'border-box' }}
      />
      <div
        aria-hidden="true"
        style={{
          ...box(namePlate),
          background: '#e9e4d2',
          color: '#1d1d1d',
          boxSizing: 'border-box',
          fontSize: 16,
          lineHeight: '36px',
          textAlign: 'center',
          letterSpacing: 2,
          overflow: 'hidden',
        }}
      >
        HÙNỮ TRƯỞÑG
      </div>
      <div
        data-testid="officer-account-line"
        style={{
          ...box(account),
          background: '#10141c',
          boxSizing: 'border-box',
          fontSize: 16,
          lineHeight: '44px',
          textAlign: 'center',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        }}
      >
        {t(language, UI_KEYS.thread2Account)}
      </div>
      {marked.map((finding) => (
        <div
          key={finding}
          aria-hidden="true"
          data-marked={finding}
          style={{ ...box(OFFICER_AREAS[finding]), border: '3px solid #ffd54a', boxSizing: 'border-box', pointerEvents: 'none' }}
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
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'rgba(20, 0, 0, 0.88)' }}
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
            marginTop: '0.75rem',
            padding: '0.6rem 1rem',
            color: '#ffffff',
            background: '#b3001b',
            border: '2px solid #ffffff',
            borderRadius: 6,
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
