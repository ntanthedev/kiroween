// The OBJ_04 Laptop OS desktop workspace, bottom taskbar, and read-only secondary
// mini-apps (Files, Budget, Web Chat, Trash). Opening the laptop lands on this
// authentic consumer desktop where the urgent Browser alert card, desktop Web
// Browser icon (! badge), and taskbar button draw the player straight into the
// open VN-ProTrade & Master Quang browser tabs. None of the secondary apps mutate
// Engine state or carry `data-evidence` attributes.
import { useEffect, useRef, type ReactNode } from 'react';
import { getPreferences, type EngineStore } from '../../../engine';
import { t } from '../../../locales/ui';
import { activateProps, useLanguage, useSelector } from '../../hooks';
import '../../theme/devices.css';
import { UI_KEYS, type UiKey } from '../../uiKeys';

export type LaptopAppId = 'browser' | 'files' | 'ledger' | 'chat' | 'trash';
export type LaptopView = 'desktop' | LaptopAppId;

type LaptopAppSpec = {
  id: LaptopAppId;
  labelKey: UiKey;
  taskbarLabelKey: UiKey;
  badgeKey?: UiKey;
  tone: LaptopAppId;
  icon: ReactNode;
};

function BrowserIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="8.5" />
      <line x1="3.8" y1="12" x2="20.2" y2="12" />
      <path d="M12 3.5 C14.8 6.4 14.8 17.6 12 20.5 C9.2 17.6 9.2 6.4 12 3.5 Z" />
    </svg>
  );
}

function FilesIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 7 C3.5 5.9 4.4 5 5.5 5 H9.8 L11.8 7.2 H18.5 C19.6 7.2 20.5 8.1 20.5 9.2 V17.5 C20.5 18.6 19.6 19.5 18.5 19.5 H5.5 C4.4 19.5 3.5 18.6 3.5 17.5 Z" />
    </svg>
  );
}

function LedgerIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="4" width="16" height="16" rx="2.2" />
      <line x1="4" y1="9.2" x2="20" y2="9.2" />
      <line x1="10" y1="9.2" x2="10" y2="20" />
      <line x1="4" y1="14.5" x2="20" y2="14.5" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 6.5 C4.5 5.4 5.4 4.5 6.5 4.5 H17.5 C18.6 4.5 19.5 5.4 19.5 6.5 V14.5 C19.5 15.6 18.6 16.5 17.5 16.5 H10.5 L6.5 20 V16.5 C5.4 16.5 4.5 15.6 4.5 14.5 Z" />
      <line x1="8.2" y1="9.5" x2="15.8" y2="9.5" />
      <line x1="8.2" y1="12.5" x2="13.2" y2="12.5" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="4.5,6.5 19.5,6.5" />
      <path d="M9.2 6.5 V4.8 C9.2 4.1 9.7 3.6 10.4 3.6 H13.6 C14.3 3.6 14.8 4.1 14.8 4.8 V6.5" />
      <path d="M6.5 6.5 L7.4 18.6 C7.5 19.4 8.2 20 9 20 H15 C15.8 20 16.5 19.4 16.6 18.6 L17.5 6.5" />
      <line x1="10.2" y1="10.2" x2="10.2" y2="16.4" />
      <line x1="13.8" y1="10.2" x2="13.8" y2="16.4" />
    </svg>
  );
}

const DESKTOP_APPS: ReadonlyArray<LaptopAppSpec> = [
  {
    id: 'browser',
    labelKey: UI_KEYS.laptopAppBrowser,
    taskbarLabelKey: UI_KEYS.laptopTaskbarBrowserLabel,
    badgeKey: UI_KEYS.laptopBadgeBrowser,
    tone: 'browser',
    icon: <BrowserIcon />,
  },
  {
    id: 'files',
    labelKey: UI_KEYS.laptopAppFiles,
    taskbarLabelKey: UI_KEYS.laptopTaskbarFilesLabel,
    tone: 'files',
    icon: <FilesIcon />,
  },
  {
    id: 'ledger',
    labelKey: UI_KEYS.laptopAppLedger,
    taskbarLabelKey: UI_KEYS.laptopTaskbarLedgerLabel,
    tone: 'ledger',
    icon: <LedgerIcon />,
  },
  {
    id: 'chat',
    labelKey: UI_KEYS.laptopAppChat,
    taskbarLabelKey: UI_KEYS.laptopTaskbarChatLabel,
    tone: 'chat',
    icon: <ChatIcon />,
  },
  {
    id: 'trash',
    labelKey: UI_KEYS.laptopAppTrash,
    taskbarLabelKey: UI_KEYS.laptopTaskbarTrashLabel,
    tone: 'trash',
    icon: <TrashIcon />,
  },
];

const LOCAL_FILES: ReadonlyArray<{ nameKey: UiKey; metaKey: UiKey }> = [
  { nameKey: UI_KEYS.laptopFilesItem1Name, metaKey: UI_KEYS.laptopFilesItem1Meta },
  { nameKey: UI_KEYS.laptopFilesItem2Name, metaKey: UI_KEYS.laptopFilesItem2Meta },
  { nameKey: UI_KEYS.laptopFilesItem3Name, metaKey: UI_KEYS.laptopFilesItem3Meta },
];

const LEDGER_ROWS: ReadonlyArray<{ itemKey: UiKey; amountKey: UiKey; statusKey: UiKey }> = [
  {
    itemKey: UI_KEYS.laptopLedgerRow1Item,
    amountKey: UI_KEYS.laptopLedgerRow1Amount,
    statusKey: UI_KEYS.laptopLedgerRow1Status,
  },
  {
    itemKey: UI_KEYS.laptopLedgerRow2Item,
    amountKey: UI_KEYS.laptopLedgerRow2Amount,
    statusKey: UI_KEYS.laptopLedgerRow2Status,
  },
  {
    itemKey: UI_KEYS.laptopLedgerRow3Item,
    amountKey: UI_KEYS.laptopLedgerRow3Amount,
    statusKey: UI_KEYS.laptopLedgerRow3Status,
  },
];

export function DesktopWorkspace({
  store,
  onOpenApp,
  focusApp,
}: {
  store: EngineStore;
  onOpenApp: (app: LaptopAppId) => void;
  focusApp: LaptopAppId | null;
}) {
  const language = useLanguage(store);
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
  const iconRefs = useRef<Partial<Record<LaptopAppId, HTMLButtonElement | null>>>({});

  // When returning from an app window to Desktop, restore focus to that app's shortcut.
  // On initial Laptop open, `focusApp` is null so focus stays on `header > button.close` (R11.6).
  useEffect(() => {
    if (focusApp !== null) {
      iconRefs.current[focusApp]?.focus();
    }
  }, [focusApp]);

  return (
    <div
      className="laptop-desktop"
      data-testid="laptop-desktop"
      role="region"
      aria-label={t(language, UI_KEYS.laptopDesktopLabel)}
    >
      <div className="laptop-desktop-icons">
        {DESKTOP_APPS.map((app) => (
          <button
            key={app.id}
            ref={(el) => {
              iconRefs.current[app.id] = el;
            }}
            type="button"
            className={`laptop-desktop-icon tone-${app.tone}`}
            data-testid={`laptop-app-${app.id}`}
            data-pulse={app.id === 'browser' && !reduceEffects ? 'on' : 'off'}
            {...activateProps(() => onOpenApp(app.id))}
          >
            <span className="laptop-desktop-icon-box" aria-hidden="true">
              {app.icon}
              {app.badgeKey === undefined ? null : (
                <span className="laptop-desktop-badge" data-testid={`laptop-badge-${app.id}`}>
                  {t(language, app.badgeKey)}
                </span>
              )}
            </span>
            <span className="laptop-desktop-icon-label">{t(language, app.labelKey)}</span>
          </button>
        ))}
      </div>

      <div className="laptop-desktop-stage">
        <div className="laptop-desktop-clock-card" data-testid="laptop-desktop-clock">
          <p className="laptop-desktop-clock-time">{t(language, UI_KEYS.laptopStatusTime)}</p>
          <p className="laptop-desktop-clock-meta">
            {t(language, UI_KEYS.laptopStatusDate)} • {t(language, UI_KEYS.laptopStatusWifi)}
          </p>
        </div>

        <button
          type="button"
          className="laptop-alert-card"
          data-testid="laptop-notif-browser"
          data-pulse={reduceEffects ? 'off' : 'on'}
          {...activateProps(() => onOpenApp('browser'))}
        >
          <span className="laptop-alert-badge-row">
            <span className="laptop-alert-dot" aria-hidden="true" />
            <span className="laptop-alert-badge">{t(language, UI_KEYS.laptopNotifBadge)}</span>
          </span>
          <span className="laptop-alert-title">{t(language, UI_KEYS.laptopNotifTitle)}</span>
          <span className="laptop-alert-body">{t(language, UI_KEYS.laptopNotifBody)}</span>
          <span className="laptop-alert-action">
            <BrowserIcon />
            {t(language, UI_KEYS.laptopNotifAction)}
          </span>
        </button>
      </div>
    </div>
  );
}

export function LaptopSecondaryWindow({
  store,
  app,
  onOpenBrowser,
}: {
  store: EngineStore;
  app: Exclude<LaptopAppId, 'browser'>;
  onOpenBrowser: () => void;
}) {
  const language = useLanguage(store);

  if (app === 'files') {
    return (
      <div className="laptop-subwindow" data-testid="laptop-window-files">
        <div className="laptop-subwindow-bar">
          <span className="laptop-subwindow-icon" aria-hidden="true">
            <FilesIcon />
          </span>
          <h3>{t(language, UI_KEYS.laptopAppFiles)}</h3>
          <span className="laptop-files-path">{t(language, UI_KEYS.laptopFilesPath)}</span>
        </div>
        <ul className="laptop-files-list">
          {LOCAL_FILES.map((file) => (
            <li key={file.nameKey} className="laptop-file-row">
              <span className="laptop-file-name">{t(language, file.nameKey)}</span>
              <span className="laptop-file-meta">{t(language, file.metaKey)}</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="laptop-subwindow-cta"
          data-testid="laptop-files-open-browser"
          {...activateProps(onOpenBrowser)}
        >
          {t(language, UI_KEYS.laptopFilesOpenBrowser)}
        </button>
      </div>
    );
  }

  if (app === 'ledger') {
    return (
      <div className="laptop-subwindow" data-testid="laptop-window-ledger">
        <div className="laptop-subwindow-bar">
          <span className="laptop-subwindow-icon" aria-hidden="true">
            <LedgerIcon />
          </span>
          <h3>{t(language, UI_KEYS.laptopLedgerHeading)}</h3>
        </div>
        <table className="laptop-ledger-table">
          <thead>
            <tr>
              <th scope="col">{t(language, UI_KEYS.laptopLedgerColItem)}</th>
              <th scope="col">{t(language, UI_KEYS.laptopLedgerColAmount)}</th>
              <th scope="col">{t(language, UI_KEYS.laptopLedgerColStatus)}</th>
            </tr>
          </thead>
          <tbody>
            {LEDGER_ROWS.map((row) => (
              <tr key={row.itemKey}>
                <td>{t(language, row.itemKey)}</td>
                <td>{t(language, row.amountKey)}</td>
                <td>{t(language, row.statusKey)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="laptop-subwindow-note">{t(language, UI_KEYS.laptopLedgerNote)}</p>
      </div>
    );
  }

  if (app === 'chat') {
    return (
      <div className="laptop-subwindow" data-testid="laptop-window-chat">
        <div className="laptop-subwindow-bar">
          <span className="laptop-subwindow-icon" aria-hidden="true">
            <ChatIcon />
          </span>
          <h3>{t(language, UI_KEYS.laptopChatHeading)}</h3>
        </div>
        <div className="laptop-chat-notice">
          <h4>{t(language, UI_KEYS.laptopChatTitle)}</h4>
          <p>{t(language, UI_KEYS.laptopChatBody)}</p>
          <p className="laptop-chat-tip">{t(language, UI_KEYS.laptopChatTip)}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="laptop-subwindow" data-testid="laptop-window-trash">
      <div className="laptop-subwindow-bar">
        <span className="laptop-subwindow-icon" aria-hidden="true">
          <TrashIcon />
        </span>
        <h3>{t(language, UI_KEYS.laptopTrashHeading)}</h3>
      </div>
      <article className="laptop-trash-card">
        <p className="laptop-trash-filename">{t(language, UI_KEYS.laptopTrashFileName)}</p>
        <p className="laptop-trash-meta">{t(language, UI_KEYS.laptopTrashMeta)}</p>
        <blockquote className="laptop-trash-draft">{t(language, UI_KEYS.laptopTrashDraft)}</blockquote>
      </article>
    </div>
  );
}

export function LaptopTaskbar({
  store,
  activeView,
  onOpenApp,
}: {
  store: EngineStore;
  activeView: LaptopView;
  onOpenApp: (app: LaptopAppId) => void;
}) {
  const language = useLanguage(store);

  return (
    <nav
      className="laptop-taskbar"
      data-testid="laptop-taskbar"
      aria-label={t(language, UI_KEYS.laptopTaskbarLabel)}
    >
      <div className="laptop-taskbar-apps">
        {DESKTOP_APPS.map((app) => {
          const active = activeView === app.id;
          return (
            <button
              key={app.id}
              type="button"
              className={`laptop-taskbar-btn tone-${app.tone}`}
              data-testid={`laptop-taskbar-${app.id}`}
              data-active={active ? 'true' : 'false'}
              aria-pressed={active}
              aria-label={t(language, app.taskbarLabelKey)}
              {...activateProps(() => onOpenApp(app.id))}
            >
              <span className="laptop-taskbar-icon" aria-hidden="true">
                {app.icon}
                {app.badgeKey === undefined ? null : <span className="laptop-taskbar-dot" />}
              </span>
              <span className="laptop-taskbar-label">{t(language, app.labelKey)}</span>
            </button>
          );
        })}
      </div>
      <div className="laptop-taskbar-tray" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M2.2 6.2 C5.4 3.4 10.6 3.4 13.8 6.2" />
          <path d="M4.6 8.9 C6.5 7.2 9.5 7.2 11.4 8.9" />
          <circle cx="8" cy="11.8" r="1.1" fill="currentColor" stroke="none" />
        </svg>
        <span className="laptop-tray-clock">{t(language, UI_KEYS.laptopStatusTime)}</span>
        <span className="laptop-tray-date">{t(language, UI_KEYS.laptopStatusDate)}</span>
      </div>
    </nav>
  );
}
