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
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="14" r="10.5" fill="#0d5ca8" />
      <path d="M5 12.5 C7.5 7 15.5 5 21 8.5 C23.5 10.2 24.5 13 24 15.5 C21.5 12.2 16 11.2 12 13.4 C8.8 15.2 8.2 19.2 11 22 C7 20.5 4.2 16.8 5 12.5 Z" fill="#32c5f4" />
      <path d="M10.5 22.8 C14.5 24.5 20.2 23 22.8 18.8 C19.5 19.8 15 19.2 13 16.8 C11.4 15 11.8 12.6 14 11.8 C10.4 11.8 8.2 15.6 9.4 19.4 C9.7 20.8 10.1 21.9 10.5 22.8 Z" fill="#1898dc" />
      <circle cx="15" cy="15.2" r="3.4" fill="#092947" stroke="#62ddff" strokeWidth="1.2" />
    </svg>
  );
}

function FilesIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M3.5 7.2 C3.5 5.9 4.5 5 5.8 5 H11.2 L13.4 7.5 H22.2 C23.5 7.5 24.5 8.5 24.5 9.8 V20.2 C24.5 21.5 23.5 22.5 22.2 22.5 H5.8 C4.5 22.5 3.5 21.5 3.5 20.2 Z" fill="#d9921c" />
      <path d="M3.5 10.4 C3.5 9.5 4.2 8.8 5.1 8.8 H22.9 C23.8 8.8 24.5 9.5 24.5 10.4 V20.2 C24.5 21.5 23.5 22.5 22.2 22.5 H5.8 C4.5 22.5 3.5 21.5 3.5 20.2 Z" fill="#f7c84e" />
      <rect x="6" y="11" width="16" height="1.5" rx="0.75" fill="#ffe58f" />
    </svg>
  );
}

function LedgerIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <rect x="5" y="4.5" width="18" height="19" rx="2.5" fill="#185c37" stroke="#33c481" strokeWidth="1.2" />
      <rect x="7" y="6.5" width="14" height="4" rx="1" fill="#21a366" />
      <rect x="7" y="12" width="6.2" height="4" rx="0.8" fill="#33c481" />
      <rect x="14.8" y="12" width="6.2" height="4" rx="0.8" fill="#258e5a" />
      <rect x="7" y="17.5" width="6.2" height="4" rx="0.8" fill="#258e5a" />
      <rect x="14.8" y="17.5" width="6.2" height="4" rx="0.8" fill="#33c481" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path
        d="M4.5 7.5 C4.5 5.8 5.9 4.5 7.5 4.5 H20.5 C22.1 4.5 23.5 5.8 23.5 7.5 V16.5 C23.5 18.2 22.1 19.5 20.5 19.5 H12 L7.2 23.5 V19.5 H7.5 C5.9 19.5 4.5 18.2 4.5 16.5 Z"
        fill="#4f5bd5"
        stroke="#8892f7"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="12" r="1.4" fill="#ffffff" />
      <circle cx="14" cy="12" r="1.4" fill="#ffffff" />
      <circle cx="18" cy="12" r="1.4" fill="#ffffff" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M6.8 8 H21.2 L19.8 22 C19.7 23.1 18.8 24 17.6 24 H10.4 C9.2 24 8.3 23.1 8.2 22 Z" fill="#6b7f92" stroke="#b9c8d6" strokeWidth="1.3" strokeLinejoin="round" />
      <rect x="5.2" y="5.8" width="17.6" height="2.4" rx="1.1" fill="#a2b4c5" />
      <path d="M10.5 5.8 V4.5 C10.5 3.9 11 3.5 11.6 3.5 H16.4 C17 3.5 17.5 3.9 17.5 4.5 V5.8" stroke="#cfdbe6" strokeWidth="1.4" />
      <line x1="11.4" y1="11" x2="11.7" y2="20" stroke="#dde7f0" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="14" y1="11" x2="14" y2="20" stroke="#dde7f0" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="16.6" y1="11" x2="16.3" y2="20" stroke="#dde7f0" strokeWidth="1.5" strokeLinecap="round" />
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
        <span className="win-start-logo" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <rect x="2" y="2" width="6.5" height="6.5" rx="0.8" fill="#4cc2ff" />
            <rect x="9.5" y="2" width="6.5" height="6.5" rx="0.8" fill="#2ba8f2" />
            <rect x="2" y="9.5" width="6.5" height="6.5" rx="0.8" fill="#1e8ee0" />
            <rect x="9.5" y="9.5" width="6.5" height="6.5" rx="0.8" fill="#0f73c7" />
          </svg>
        </span>
        <span className="win-search-pill" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <circle cx="6" cy="6" r="4" />
            <line x1="9" y1="9" x2="12.2" y2="12.2" />
          </svg>
          <span className="win-search-line" />
        </span>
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
        <span className="laptop-tray-icons">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M2.2 6.2 C5.4 3.4 10.6 3.4 13.8 6.2" />
            <path d="M4.6 8.9 C6.5 7.2 9.5 7.2 11.4 8.9" />
            <circle cx="8" cy="11.8" r="1.1" fill="currentColor" stroke="none" />
          </svg>
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="2.5,6.2 5.4,6.2 8.8,3.4 8.8,12.6 5.4,9.8 2.5,9.8" />
            <path d="M11.2 5.6 C12.4 6.8 12.4 9.2 11.2 10.4" />
            <path d="M13 4.2 C14.9 6.3 14.9 9.7 13 11.8" />
          </svg>
          <svg width="18" height="14" viewBox="0 0 20 14" fill="none" stroke="currentColor" strokeWidth="1.4">
            <rect x="1.5" y="2.5" width="14.5" height="9" rx="1.8" />
            <rect x="3.2" y="4.2" width="10" height="5.6" rx="0.8" fill="#5fd38d" stroke="none" />
            <path d="M17.8 5.2 V8.8" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </span>
        <span className="laptop-tray-datetime">
          <span className="laptop-tray-clock">{t(language, UI_KEYS.laptopStatusTime)}</span>
          <span className="laptop-tray-date">{t(language, UI_KEYS.laptopStatusDate)}</span>
        </span>
      </div>
    </nav>
  );
}
