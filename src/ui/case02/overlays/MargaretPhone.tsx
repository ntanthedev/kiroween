// OBJ_05 Margaret's Unlocked Portrait 5-App Smartphone (R13.1-R13.4, R16.4, C2A/3.2 J-C2-6).
// Opens unlocked with zero PIN pad and zero TRAP_01 flood onto a 5-app Home Grid
// (`recents`, `messages`, `voicemail`, `contacts`, `photos`) with focus restoration on Back.
import { useEffect, useRef, useState } from 'react';
import type { EngineStore } from '../../../engine';
import {
  CASE02_CLOCK_KEYS,
  CASE02_OBJ03_KEYS,
  CASE02_OBJ05_KEYS,
  getCase02CollectedEvidence,
  getCase02InspectionMarks,
  type Case02Store,
} from '../../../engine/case02';
import type { InteractionChannel } from '../../../interaction/channel';
import { t } from '../../../locales/ui';
import { activateProps } from '../../hooks';
import { closeOverlay } from '../../overlays/closeOverlay';
import '../../theme/devices.css';
import { UI_KEYS } from '../../uiKeys';
import { MargaretEmilyPortraitArt } from '../art';
import '../case02-room.css';
import { CrossMatchWidget } from '../forensics/CrossMatchWidget';
import { useCase02Language, useCase02Selector } from '../hooks';

export type Case02PhoneAppId = 'recents' | 'messages' | 'voicemail' | 'contacts' | 'photos';
export type Case02PhoneView = 'home' | Case02PhoneAppId;

const PHONE_APPS: readonly Case02PhoneAppId[] = [
  'recents',
  'messages',
  'voicemail',
  'contacts',
  'photos',
];

function phoneAppTitle(app: Case02PhoneAppId, language: 'EN' | 'VI'): string {
  switch (app) {
    case 'recents':
      return language === 'VI' ? 'Cuộc gọi gần đây' : 'Recents';
    case 'messages':
      return language === 'VI' ? 'Tin nhắn SMS' : 'Messages';
    case 'voicemail':
      return language === 'VI' ? 'Thư thoại' : 'Voicemail';
    case 'contacts':
      return language === 'VI' ? 'Danh bạ' : 'Contacts';
    case 'photos':
      return language === 'VI' ? 'Ảnh gia đình' : 'Photos';
  }
}

/** Unlocked 5-app portrait smartphone overlay for Margaret Wilson (OBJ_05). */
export function MargaretPhone({
  case02Store,
  bridgeStore,
  channel,
}: {
  case02Store: Case02Store;
  bridgeStore: EngineStore;
  channel: InteractionChannel;
}) {
  const language = useCase02Language(case02Store);
  const marks = useCase02Selector(case02Store, getCase02InspectionMarks);
  const collected = useCase02Selector(case02Store, getCase02CollectedEvidence);
  const [view, setView] = useState<Case02PhoneView>('home');

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const appTileRefs = useRef<Partial<Record<Case02PhoneAppId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  const callLogChecked = marks?.callLogChecked === true;
  const e3Matched = collected.includes('E3') || marks?.e3Collected === true;
  const clockText = t(language, CASE02_CLOCK_KEYS.present);

  const returnHomeFrom = (app: Case02PhoneAppId) => {
    setView('home');
    queueMicrotask(() => {
      appTileRefs.current[app]?.focus();
    });
  };

  return (
    <section
      className="object-screen phone case02-overlay case02-obj05-screen"
      data-testid="case02-phone"
      data-call-checked={callLogChecked ? 'true' : 'false'}
      data-e3-matched={e3Matched ? 'true' : 'false'}
      role="dialog"
      aria-label={t(language, CASE02_OBJ05_KEYS.heading)}
      style={{ position: 'absolute', top: '6.9rem', left: '50%', transform: 'translateX(-50%)' }}
    >
      <div className="phone-notch-bar" aria-hidden="true">
        <span className="phone-status-left">
          <span className="phone-status-time">{clockText}</span>
        </span>
        <span className="phone-speaker-notch">
          <span className="phone-speaker-slot" />
          <span className="phone-front-cam" />
        </span>
        <span className="phone-status-icons">
          <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor" focusable="false">
            <rect x="1" y="8" width="2.4" height="3" rx="0.6" />
            <rect x="5" y="5.5" width="2.4" height="5.5" rx="0.6" />
            <rect x="9" y="3" width="2.4" height="8" rx="0.6" />
            <rect x="13" y="1" width="2.4" height="10" rx="0.6" opacity="0.35" />
          </svg>
          <svg width="20" height="11" viewBox="0 0 20 11" fill="none" stroke="currentColor" strokeWidth="1.2" focusable="false">
            <rect x="1" y="1.5" width="15" height="8" rx="1.8" />
            <rect x="3" y="3.3" width="9.5" height="4.4" rx="0.8" fill="#63d98a" stroke="none" />
            <path d="M17.8 3.8 V7.2" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </span>
      </div>

      <header className="case02-phone-header">
        <h2>{t(language, CASE02_OBJ05_KEYS.heading)}</h2>
        <button
          ref={closeButtonRef}
          type="button"
          className="close"
          data-testid="case02-phone-close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(bridgeStore, channel, 'PHONE', { byClick: true })}
        >
          X
        </button>
      </header>

      <div className="phone-screen-body case02-phone-body">
        {view === 'home' ? (
          <div className="case02-phone-home" data-testid="case02-phone-home">
            <button
              type="button"
              className="case02-phone-notif-banner"
              data-testid="case02-phone-notif-recents"
              {...activateProps(() => setView('recents'))}
            >
              <strong>
                {`${t(language, CASE02_OBJ05_KEYS.callEntryTime)} · ${t(language, CASE02_OBJ05_KEYS.callEntryDirection)} (${t(language, CASE02_OBJ05_KEYS.callEntryDuration)})`}
              </strong>
              <span>{t(language, CASE02_OBJ05_KEYS.callEntryNumber)}</span>
            </button>

            <div className="case02-phone-grid" role="group" aria-label={t(language, CASE02_OBJ05_KEYS.heading)}>
              {PHONE_APPS.map((app) => (
                <button
                  key={app}
                  ref={(el) => {
                    appTileRefs.current[app] = el;
                  }}
                  type="button"
                  className="case02-phone-tile"
                  data-testid={`case02-phone-app-${app}`}
                  data-checked={app === 'recents' && callLogChecked ? 'true' : undefined}
                  {...activateProps(() => setView(app))}
                >
                  <span className="case02-phone-tile-title">{phoneAppTitle(app, language)}</span>
                  {app === 'recents' && callLogChecked ? (
                    <span className="case02-phone-tile-badge" data-testid="case02-phone-recents-checked">
                      {e3Matched ? '✓ E3' : '✓ 19:14'}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="case02-phone-app-screen" data-testid={`case02-phone-app-view-${view}`}>
            <div className="case02-phone-subbar">
              <button
                type="button"
                className="case02-phone-back-btn"
                data-testid="case02-phone-back"
                {...activateProps(() => returnHomeFrom(view))}
              >
                ← {t(language, UI_KEYS.phoneBackHome)}
              </button>
              <strong>{phoneAppTitle(view, language)}</strong>
            </div>

            {view === 'recents' ? <CrossMatchWidget case02Store={case02Store} /> : null}

            {view === 'messages' ? (
              <div className="case02-phone-thread-list">
                <article className="case02-call-entry">
                  <p data-evidence="obj05-bank-sms">{t(language, CASE02_OBJ05_KEYS.bankFraudSms)}</p>
                </article>
                <article className="case02-call-entry is-secondary">
                  <p data-evidence="obj05-emily-sms">
                    {t(language, CASE02_OBJ05_KEYS.emilyCallbackNote)}
                  </p>
                </article>
              </div>
            ) : null}

            {view === 'voicemail' ? (
              <div className="case02-phone-thread-list">
                <article className="case02-call-entry">
                  <p data-evidence="obj05-voicemail">
                    {t(language, CASE02_OBJ05_KEYS.emilyCallbackNote)}
                  </p>
                </article>
                <p className="case02-phone-safe-note">
                  {language === 'VI'
                    ? 'Không có bản ghi âm giọng nói nào của người gọi tự xưng “Daniel” — giọng nói hay ngữ điệu không bao giờ là bằng chứng xác minh danh tính.'
                    : 'No audio clip of the caller using the name "Daniel" exists — voice or accent is never proof of identity.'}
                </p>
              </div>
            ) : null}

            {view === 'contacts' ? (
              <div className="case02-phone-thread-list">
                <article className="case02-call-entry">
                  <p data-evidence="obj05-contacts">
                    {t(language, CASE02_OBJ05_KEYS.contactsSummary)}
                  </p>
                </article>
              </div>
            ) : null}

            {view === 'photos' ? (
              <figure className="case02-phone-photo-view" data-testid="case02-phone-portrait">
                <MargaretEmilyPortraitArt
                  variant="phone"
                  label={t(language, CASE02_OBJ03_KEYS.portraitAlt)}
                  className="case02-phone-portrait-svg"
                />
                <figcaption data-evidence="obj05-photo-caption">
                  {t(language, CASE02_OBJ03_KEYS.portraitAlt)}
                </figcaption>
              </figure>
            ) : null}
          </div>
        )}
      </div>

      <div className="phone-home-indicator" aria-hidden="true">
        <span className="phone-home-pill" />
      </div>
    </section>
  );
}
