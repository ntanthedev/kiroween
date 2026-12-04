// The unlocked OBJ_05 smartphone HomeScreen and its read-only secondary mini-apps.
// Landing here after PIN unlock makes Ms. Lan's phone feel like a real consumer device
// while urgent badges and the top push notification draw the player straight into Messages.
// None of the secondary apps mutate Engine state or carry `data-evidence` attributes.
import { useEffect, useRef, type ReactNode } from 'react';
import { getPreferences, type EngineStore } from '../../../engine';
import { t, type UiLanguage } from '../../../locales/ui';
import { activateProps, useLanguage, useSelector } from '../../hooks';
import '../../theme/devices.css';
import { UI_KEYS, type UiKey } from '../../uiKeys';
import { FamilyPhotoArt } from '../photos/FamilyPhotoArt';

export type PhoneAppId = 'messages' | 'calls' | 'bank' | 'photos' | 'notes' | 'settings';

type AppTileSpec = {
  id: PhoneAppId;
  labelKey: UiKey;
  badgeKey?: UiKey;
  tone: 'messages' | 'calls' | 'bank' | 'photos' | 'notes' | 'settings';
  icon: ReactNode;
};

function MessagesIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6.5 C4 5.1 5.1 4 6.5 4 H19.5 C20.9 4 22 5.1 22 6.5 V15.5 C22 16.9 20.9 18 19.5 18 H10.5 L6 22 V18 H6.5 C5.1 18 4 16.9 4 15.5 Z" />
      <line x1="8.5" y1="9.5" x2="17.5" y2="9.5" />
      <line x1="8.5" y1="13" x2="14.5" y2="13" />
    </svg>
  );
}

function CallsIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7.2 4.5 H10.4 L11.8 9 L9.8 10.6 C10.8 12.9 12.6 14.7 14.9 15.7 L16.5 13.7 L21 15.1 V18.3 C21 19.7 19.8 20.9 18.4 20.8 C10.8 20.3 5.2 14.7 4.7 7.1 C4.6 5.7 5.8 4.5 7.2 4.5 Z" />
    </svg>
  );
}

function BankIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13,4 22,8.8 4,8.8" />
      <line x1="6.5" y1="11.5" x2="6.5" y2="18.5" />
      <line x1="10.8" y1="11.5" x2="10.8" y2="18.5" />
      <line x1="15.2" y1="11.5" x2="15.2" y2="18.5" />
      <line x1="19.5" y1="11.5" x2="19.5" y2="18.5" />
      <line x1="4" y1="21" x2="22" y2="21" />
    </svg>
  );
}

function PhotosIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="5" width="18" height="16" rx="2.5" />
      <circle cx="9.5" cy="10.2" r="1.8" />
      <polyline points="5.5,19 10.8,13.6 14.4,17 17.2,14.2 21,18.4" />
    </svg>
  );
}

function NotesIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 4 H16.5 L20.5 8 V20.5 C20.5 21.3 19.8 22 19 22 H6.5 C5.7 22 5 21.3 5 20.5 V5.5 C5 4.7 5.7 4 6.5 4 Z" />
      <polyline points="16,4 16,8.5 20.5,8.5" />
      <line x1="8.5" y1="12.5" x2="17" y2="12.5" />
      <line x1="8.5" y1="16.2" x2="15" y2="16.2" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="13" cy="13" r="3.4" />
      <path d="M13 4.2 V6.4 M13 19.6 V21.8 M4.2 13 H6.4 M19.6 13 H21.8 M6.8 6.8 L8.4 8.4 M17.6 17.6 L19.2 19.2 M19.2 6.8 L17.6 8.4 M8.4 17.6 L6.8 19.2" />
    </svg>
  );
}

const APP_TILES: ReadonlyArray<AppTileSpec> = [
  { id: 'messages', labelKey: UI_KEYS.phoneAppMessages, badgeKey: UI_KEYS.phoneBadgeMessages, tone: 'messages', icon: <MessagesIcon /> },
  { id: 'calls', labelKey: UI_KEYS.phoneAppCalls, badgeKey: UI_KEYS.phoneBadgeCalls, tone: 'calls', icon: <CallsIcon /> },
  { id: 'bank', labelKey: UI_KEYS.phoneAppBank, badgeKey: UI_KEYS.phoneBadgeBank, tone: 'bank', icon: <BankIcon /> },
  { id: 'photos', labelKey: UI_KEYS.phoneAppPhotos, tone: 'photos', icon: <PhotosIcon /> },
  { id: 'notes', labelKey: UI_KEYS.phoneAppNotes, tone: 'notes', icon: <NotesIcon /> },
  { id: 'settings', labelKey: UI_KEYS.phoneAppSettings, tone: 'settings', icon: <SettingsIcon /> },
];

const CALL_LOG_ENTRIES: ReadonlyArray<UiKey> = [
  UI_KEYS.phoneCallsEntry1Time,
  UI_KEYS.phoneCallsEntry2Time,
  UI_KEYS.phoneCallsEntry3Time,
  UI_KEYS.phoneCallsEntry4Time,
  UI_KEYS.phoneCallsEntry5Time,
];

const BANK_TX_ROWS: ReadonlyArray<{ title: UiKey; amount: UiKey; debit: boolean }> = [
  { title: UI_KEYS.phoneBankTx1Title, amount: UI_KEYS.phoneBankTx1Amount, debit: true },
  { title: UI_KEYS.phoneBankTx2Title, amount: UI_KEYS.phoneBankTx2Amount, debit: false },
  { title: UI_KEYS.phoneBankTx3Title, amount: UI_KEYS.phoneBankTx3Amount, debit: false },
];

export function HomeScreen({
  store,
  onOpenApp,
  focusApp,
}: {
  store: EngineStore;
  onOpenApp: (app: PhoneAppId) => void;
  focusApp: PhoneAppId | null;
}) {
  const language = useLanguage(store);
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
  const tileRefs = useRef<Partial<Record<PhoneAppId, HTMLButtonElement | null>>>({});

  // When returning from an app, restore keyboard focus to that app's icon tile.
  // On initial unlock, `focusApp` is null so Phone keeps focus on `header > button.close` (R11.6).
  useEffect(() => {
    if (focusApp !== null) {
      tileRefs.current[focusApp]?.focus();
    }
  }, [focusApp]);

  return (
    <section
      className="phone-home"
      data-testid="phone-home"
      aria-label={t(language, UI_KEYS.phoneHomeLabel)}
    >
      <div className="phone-home-clock-row" aria-hidden="true">
        <span className="phone-home-clock">{t(language, UI_KEYS.phoneStatusTime)}</span>
        <span className="phone-home-date">{t(language, UI_KEYS.phoneStatusDate)}</span>
      </div>

      <button
        type="button"
        className="phone-notif-banner"
        data-testid="phone-notif-messages"
        data-pulse={reduceEffects ? 'off' : 'on'}
        {...activateProps(() => onOpenApp('messages'))}
      >
        <span className="phone-notif-icon" aria-hidden="true">
          <MessagesIcon />
        </span>
        <span className="phone-notif-body">
          <span className="phone-notif-meta">
            <span className="phone-notif-app">{t(language, UI_KEYS.phoneNotifApp)}</span>
            <span className="phone-notif-time">{t(language, UI_KEYS.phoneNotifTime)}</span>
          </span>
          <span className="phone-notif-title">{t(language, UI_KEYS.phoneNotifTitle)}</span>
          <span className="phone-notif-preview">{t(language, UI_KEYS.phoneNotifPreview)}</span>
        </span>
        <span className="phone-notif-cta" aria-hidden="true">
          {t(language, UI_KEYS.phoneNotifAction)}
        </span>
      </button>

      <div className="phone-app-grid">
        {APP_TILES.map((app) => (
          <button
            key={app.id}
            ref={(el) => {
              tileRefs.current[app.id] = el;
            }}
            type="button"
            className={`phone-app-tile tone-${app.tone}`}
            data-testid={`phone-app-${app.id}`}
            data-pulse={app.id === 'messages' && !reduceEffects ? 'on' : 'off'}
            {...activateProps(() => onOpenApp(app.id))}
          >
            <span className="phone-app-icon-box" aria-hidden="true">
              {app.icon}
              {app.badgeKey === undefined ? null : (
                <span
                  className={`phone-app-badge ${app.id === 'messages' ? 'badge-hero' : ''}`}
                  data-testid={`phone-badge-${app.id}`}
                >
                  {t(language, app.badgeKey)}
                </span>
              )}
            </span>
            <span className="phone-app-label">{t(language, app.labelKey)}</span>
          </button>
        ))}
      </div>

      <div className="phone-dock">
        <button
          type="button"
          className="phone-dock-btn tone-calls"
          data-testid="phone-dock-calls"
          aria-label={t(language, UI_KEYS.phoneDockCallsLabel)}
          {...activateProps(() => onOpenApp('calls'))}
        >
          <CallsIcon />
        </button>
        <button
          type="button"
          className="phone-dock-btn tone-messages"
          data-testid="phone-dock-messages"
          aria-label={t(language, UI_KEYS.phoneDockMessagesLabel)}
          {...activateProps(() => onOpenApp('messages'))}
        >
          <MessagesIcon />
          <span className="phone-dock-dot" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="phone-dock-btn tone-bank"
          data-testid="phone-dock-bank"
          aria-label={t(language, UI_KEYS.phoneDockBankLabel)}
          {...activateProps(() => onOpenApp('bank'))}
        >
          <BankIcon />
        </button>
      </div>
    </section>
  );
}

function SecondaryAppHeader({
  language,
  headingKey,
  onBackHome,
  backRef,
}: {
  language: UiLanguage;
  headingKey: UiKey;
  onBackHome: () => void;
  backRef: React.RefObject<HTMLButtonElement | null>;
}) {
  return (
    <header className="phone-subapp-header">
      <button
        ref={backRef}
        type="button"
        className="phone-back-home"
        data-testid="phone-back-home"
        {...activateProps(onBackHome)}
      >
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="9,2.5 4.5,7 9,11.5" />
        </svg>
        {t(language, UI_KEYS.phoneBackHome)}
      </button>
      <h3>{t(language, headingKey)}</h3>
    </header>
  );
}

export function PhoneSecondaryApp({
  store,
  app,
  onBackHome,
  onOpenMessages,
}: {
  store: EngineStore;
  app: Exclude<PhoneAppId, 'messages'>;
  onBackHome: () => void;
  onOpenMessages: () => void;
}) {
  const language = useLanguage(store);
  const backHomeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    backHomeRef.current?.focus();
  }, [app]);

  if (app === 'calls') {
    return (
      <section className="phone-subapp" data-testid="phone-app-view-calls">
        <SecondaryAppHeader
          language={language}
          headingKey={UI_KEYS.phoneCallsHeading}
          onBackHome={onBackHome}
          backRef={backHomeRef}
        />
        <p className="phone-subapp-summary">{t(language, UI_KEYS.phoneCallsSummary)}</p>
        <ul className="phone-call-log">
          {CALL_LOG_ENTRIES.map((timeKey) => (
            <li key={timeKey} className="phone-call-row">
              <span className="phone-call-who">{t(language, UI_KEYS.phoneCallsContact)}</span>
              <span className="phone-call-meta">
                <span className="phone-call-missed-tag">{t(language, UI_KEYS.phoneCallsMissedTag)}</span>
                <span className="phone-call-time">{t(language, timeKey)}</span>
              </span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="phone-subapp-cta"
          data-testid="phone-calls-open-messages"
          {...activateProps(onOpenMessages)}
        >
          {t(language, UI_KEYS.phoneCallsCheckMessages)}
        </button>
      </section>
    );
  }

  if (app === 'bank') {
    return (
      <section className="phone-subapp" data-testid="phone-app-view-bank">
        <SecondaryAppHeader
          language={language}
          headingKey={UI_KEYS.phoneBankHeading}
          onBackHome={onBackHome}
          backRef={backHomeRef}
        />
        <div className="phone-bank-card">
          <p className="phone-bank-account">{t(language, UI_KEYS.phoneBankAccountLabel)}</p>
          <p className="phone-bank-balance">{t(language, UI_KEYS.phoneBankBalance)}</p>
        </div>
        <div className="phone-bank-alert">
          <p className="phone-bank-alert-title">{t(language, UI_KEYS.phoneBankAlertTitle)}</p>
          <p className="phone-bank-alert-body">{t(language, UI_KEYS.phoneBankAlertBody)}</p>
        </div>
        <h4 className="phone-subapp-subheading">{t(language, UI_KEYS.phoneBankHistoryHeading)}</h4>
        <ul className="phone-bank-tx-list">
          {BANK_TX_ROWS.map((row) => (
            <li key={row.title} className="phone-bank-tx-row">
              <span>{t(language, row.title)}</span>
              <span className={row.debit ? 'tx-debit' : 'tx-credit'}>{t(language, row.amount)}</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="phone-subapp-cta"
          data-testid="phone-bank-open-messages"
          {...activateProps(onOpenMessages)}
        >
          {t(language, UI_KEYS.phoneBankCheckMessages)}
        </button>
      </section>
    );
  }

  if (app === 'photos') {
    return (
      <section className="phone-subapp" data-testid="phone-app-view-photos">
        <SecondaryAppHeader
          language={language}
          headingKey={UI_KEYS.phonePhotosHeading}
          onBackHome={onBackHome}
          backRef={backHomeRef}
        />
        <p className="phone-subapp-summary">{t(language, UI_KEYS.phonePhotosDate)}</p>
        <figure className="phone-gallery-figure">
          <div className="phone-gallery-frame">
            <FamilyPhotoArt />
          </div>
          <figcaption>{t(language, UI_KEYS.phonePhotosCaption)}</figcaption>
        </figure>
      </section>
    );
  }

  if (app === 'notes') {
    return (
      <section className="phone-subapp" data-testid="phone-app-view-notes">
        <SecondaryAppHeader
          language={language}
          headingKey={UI_KEYS.phoneNotesHeading}
          onBackHome={onBackHome}
          backRef={backHomeRef}
        />
        <article className="phone-note-card">
          <h4>{t(language, UI_KEYS.phoneNotesRoofTitle)}</h4>
          <p>{t(language, UI_KEYS.phoneNotesRoofBody)}</p>
        </article>
        <article className="phone-note-card">
          <h4>{t(language, UI_KEYS.phoneNotesBillsTitle)}</h4>
          <p>{t(language, UI_KEYS.phoneNotesBillsBody)}</p>
        </article>
      </section>
    );
  }

  return (
    <section className="phone-subapp" data-testid="phone-app-view-settings">
      <SecondaryAppHeader
        language={language}
        headingKey={UI_KEYS.phoneSettingsHeading}
        onBackHome={onBackHome}
        backRef={backHomeRef}
      />
      <dl className="phone-settings-list">
        <div className="phone-settings-row">
          <dt>{t(language, UI_KEYS.phoneSettingsWifiLabel)}</dt>
          <dd>{t(language, UI_KEYS.phoneSettingsWifiValue)}</dd>
        </div>
        <div className="phone-settings-row">
          <dt>{t(language, UI_KEYS.phoneSettingsNetworkLabel)}</dt>
          <dd>{t(language, UI_KEYS.phoneStatusCarrier)}</dd>
        </div>
        <div className="phone-settings-row">
          <dt>{t(language, UI_KEYS.phoneSettingsBatteryLabel)}</dt>
          <dd>{t(language, UI_KEYS.phoneStatusBattery)}</dd>
        </div>
        <div className="phone-settings-row">
          <dt>{t(language, UI_KEYS.phoneSettingsSoundLabel)}</dt>
          <dd>{t(language, UI_KEYS.phoneSettingsSoundValue)}</dd>
        </div>
      </dl>
    </section>
  );
}
