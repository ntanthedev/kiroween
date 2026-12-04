// OBJ_04 Margaret's 24" All-in-One Windows 11 Desktop Workspace (R9.2, R12.1-R12.7, R15.1-R15.5, DD-9).
// Hosts 5 applications:
//   1. `browser`    — BrowserDevToolsInspector (E1 + Bookmarked Guide for E2)
//   2. `comparator` — TimelineSyncComparator (E2 OS Log + E4 19:22:08 Session Audit & C2_SCARE_02)
//   3. `tracer`     — SourceDiffTracer & Dissolved Business Registry (E6)
//   4. `planner`    — Maple Grove Grade 3 Autumn Reading List (read-only context, 0 dispatches)
//   5. `mail`       — Unsent Draft Email to Emily (read-only context, 0 dispatches)
// Plus the C2_SCARE_01 Phantom Cursor layer (`pointer-events: none`, once per EventId).
import { useEffect, useRef, useState } from 'react';
import type { EngineStore } from '../../../engine';
import {
  CASE02_CLOCK_KEYS,
  CASE02_OBJ04_KEYS,
  CASE02_SIMULATED_BADGE_KEY,
  getCase02Preferences,
  getCase02RunId,
  type Case02Store,
} from '../../../engine/case02';
import type { InteractionChannel } from '../../../interaction/channel';
import { t } from '../../../locales/ui';
import { activateProps } from '../../hooks';
import { closeOverlay } from '../../overlays/closeOverlay';
import '../../theme/devices.css';
import { UI_KEYS } from '../../uiKeys';
import '../case02-room.css';
import { BrowserDevToolsInspector } from '../forensics/BrowserDevToolsInspector';
import { SourceDiffTracer } from '../forensics/SourceDiffTracer';
import { TimelineSyncComparator } from '../forensics/TimelineSyncComparator';
import { useCase02Language, useCase02Selector } from '../hooks';

export type Case02ComputerAppId = 'browser' | 'comparator' | 'tracer' | 'planner' | 'mail';
export type Case02ComputerView = 'desktop' | Case02ComputerAppId;

export type MargaretComputerProps = {
  readonly case02Store: Case02Store;
  readonly bridgeStore: EngineStore;
  readonly channel: InteractionChannel;
};

export const CASE02_PHANTOM_CURSOR_FULL_MS = 380;
export const CASE02_PHANTOM_CURSOR_REDUCED_MS = 600;

const APP_IDS: readonly Case02ComputerAppId[] = [
  'browser',
  'comparator',
  'tracer',
  'planner',
  'mail',
];

function appLabel(appId: Case02ComputerAppId, language: 'EN' | 'VI'): string {
  switch (appId) {
    case 'browser':
      return language === 'VI' ? 'Trình duyệt & F12' : 'Browser & F12';
    case 'comparator':
      return language === 'VI' ? 'Nhật ký & Phiên 19:22' : 'Logs & 19:22 Audit';
    case 'tracer':
      return language === 'VI' ? 'Đối chiếu Nguồn tin' : 'Source Diff & Registry';
    case 'planner':
      return language === 'VI' ? 'Danh sách Đọc Mùa thu' : 'Autumn Reading List';
    case 'mail':
      return language === 'VI' ? 'Thư nháp gửi Emily' : 'Draft to Emily';
  }
}

/** 24" Windows 11 multi-app desktop workspace for Margaret's saved forensic dossier. */
export function MargaretComputer({
  case02Store,
  bridgeStore,
  channel,
}: MargaretComputerProps) {
  const language = useCase02Language(case02Store);
  const reduceEffects = useCase02Selector(
    case02Store,
    (state) => getCase02Preferences(state).reduceEffects,
  );
  const [activeView, setActiveView] = useState<Case02ComputerView>('browser');
  const [phantomActive, setPhantomActive] = useState(false);

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const shortcutRefs = useRef<Partial<Record<Case02ComputerAppId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    const played = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const clearPhantom = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      setPhantomActive(false);
    };

    const unsubscribe = case02Store.subscribeEvents((event) => {
      if (event.kind !== 'C2_SCARE' || event.scare !== 'C2_SCARE_01') return;
      const expectedRunId = event.id.runId;
      if (expectedRunId !== getCase02RunId(case02Store.getState())) return;
      const key = `${expectedRunId}:${event.id.seq}`;
      if (played.has(key)) return;
      played.add(key);

      if (timer !== undefined) clearTimeout(timer);
      setPhantomActive(true);
      const isReduced = getCase02Preferences(case02Store.getState()).reduceEffects;
      const durationMs = isReduced
        ? CASE02_PHANTOM_CURSOR_REDUCED_MS
        : CASE02_PHANTOM_CURSOR_FULL_MS;
      timer = setTimeout(() => {
        timer = undefined;
        if (expectedRunId !== getCase02RunId(case02Store.getState())) return;
        setPhantomActive(false);
      }, durationMs);
    });

    const unregisterReset = channel.onRunReset(() => {
      played.clear();
      clearPhantom();
    });

    return () => {
      unsubscribe();
      unregisterReset();
      played.clear();
      clearPhantom();
    };
  }, [case02Store, channel]);

  const minimizeToDesktop = (fromApp: Case02ComputerAppId) => {
    setActiveView('desktop');
    queueMicrotask(() => {
      shortcutRefs.current[fromApp]?.focus();
    });
  };

  const badgeText = t(language, CASE02_SIMULATED_BADGE_KEY);
  const clockText = t(language, CASE02_CLOCK_KEYS.present);
  const minimizeLabel = language === 'VI' ? 'Thu nhỏ về Màn hình chính' : 'Minimize to Desktop';
  const desktopPrompt =
    language === 'VI'
      ? 'Chọn một công cụ trên màn hình nền hoặc thanh tác vụ bên dưới để kiểm tra hồ sơ đã lưu.'
      : 'Select a forensic tool from the desktop icons or centered taskbar below.';

  return (
    <section
      className="object-screen laptop case02-overlay case02-obj04-screen"
      data-testid="case02-computer"
      data-reduce-effects={reduceEffects ? 'true' : 'false'}
      role="dialog"
      aria-label={t(language, CASE02_OBJ04_KEYS.heading)}
      style={{ position: 'absolute', top: '6.9rem', left: '50%', transform: 'translateX(-50%)' }}
    >
      <header className="laptop-bezel-top case02-computer-header">
        <div className="case02-computer-title-group">
          <span className="win-title-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" focusable="false">
              <rect x="1.5" y="1.5" width="6" height="6" rx="0.8" fill="#4cc2ff" />
              <rect x="8.5" y="1.5" width="6" height="6" rx="0.8" fill="#269fe5" />
              <rect x="1.5" y="8.5" width="6" height="6" rx="0.8" fill="#1a88d8" />
              <rect x="8.5" y="8.5" width="6" height="6" rx="0.8" fill="#0f6cbd" />
            </svg>
          </span>
          <h2>{t(language, CASE02_OBJ04_KEYS.heading)}</h2>
          <span className="case02-simulated-badge">{badgeText}</span>
        </div>
        <button
          ref={closeButtonRef}
          type="button"
          className="close"
          data-testid="case02-computer-close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(bridgeStore, channel, 'LAPTOP', { byClick: true })}
        >
          X
        </button>
      </header>

      <div className="case02-desktop-workspace">
        <nav
          className="case02-desktop-rail"
          data-testid="case02-desktop-shortcuts"
          aria-label={t(language, CASE02_OBJ04_KEYS.heading)}
        >
          {APP_IDS.map((appId) => {
            const selected = activeView === appId;
            return (
              <button
                key={appId}
                ref={(el) => {
                  shortcutRefs.current[appId] = el;
                }}
                type="button"
                className={`case02-desktop-icon${selected ? ' is-active' : ''}`}
                data-testid={`case02-app-${appId}`}
                aria-pressed={selected}
                {...activateProps(() => setActiveView(appId))}
              >
                <span className="case02-desktop-icon-label">{appLabel(appId, language)}</span>
              </button>
            );
          })}

          <div
            className={`case02-desktop-folder-chip${phantomActive ? ' is-targeted' : ''}`}
            aria-hidden="true"
          >
            Documents\Retirement_403b.pdf
          </div>
        </nav>

        <div className="case02-computer-panel">
          {activeView === 'desktop' ? (
            <div className="case02-desktop-home" data-testid="case02-computer-desktop-view">
              <p>{desktopPrompt}</p>
            </div>
          ) : (
            <div className="case02-app-window" data-testid={`case02-window-${activeView}`}>
              <div className="case02-app-window-bar">
                <strong className="case02-app-window-title">{appLabel(activeView, language)}</strong>
                <button
                  type="button"
                  className="case02-window-min-btn"
                  data-testid="case02-window-minimize"
                  aria-label={minimizeLabel}
                  {...activateProps(() => minimizeToDesktop(activeView))}
                >
                  — {minimizeLabel}
                </button>
              </div>

              {activeView === 'browser' ? (
                <BrowserDevToolsInspector case02Store={case02Store} />
              ) : null}
              {activeView === 'comparator' ? (
                <TimelineSyncComparator case02Store={case02Store} channel={channel} />
              ) : null}
              {activeView === 'tracer' ? <SourceDiffTracer case02Store={case02Store} /> : null}
              {activeView === 'planner' ? (
                <div className="case02-context-app" data-testid="case02-context-planner">
                  <h3>
                    {language === 'VI'
                      ? 'Danh sách Đọc Mùa thu Lớp 3 — Tiểu học Maple Grove'
                      : 'Maple Grove Elementary — Grade 3 Autumn Reading List'}
                  </h3>
                  <p>
                    {language === 'VI'
                      ? 'Ghi chú dạy kèm tình nguyện chiều thứ Năm của cô Margaret: Charlotte’s Web, Sarah, Plain and Tall, và bộ thẻ từ vựng mùa thu cho nhóm đọc chậm. (Chi tiết đời sống — không cần giải đố.)'
                      : "Margaret's Thursday volunteer tutoring notes: Charlotte's Web, Sarah, Plain and Tall, and laminated autumn phonics cards for her reading circle. (Personal life context — not a puzzle gate.)"}
                  </p>
                </div>
              ) : null}
              {activeView === 'mail' ? (
                <div className="case02-context-app" data-testid="case02-context-mail">
                  <h3>
                    {language === 'VI'
                      ? 'Thư nháp chưa gửi — Tới: Emily Wilson'
                      : 'Unsent Email Draft — To: Emily Wilson'}
                  </h3>
                  <p>
                    {language === 'VI'
                      ? '“Emily con, chủ nhật này ghé nhà ăn bánh táo mẹ mới nướng nhé. Mẹ đã xếp sẵn cuốn album ảnh hiên nhà mùa thu cho con xem…” (Chi tiết đời sống ấm áp — không phát sinh hành động điều tra.)'
                      : '"Emily dear, come by Sunday afternoon for warm spiced apple pie. I set aside the porch photo album from last October for you..." (Personal life context — dispatches zero actions.)'}
                  </p>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <div
          className={`case02-phantom-cursor${phantomActive ? ' is-active' : ''}`}
          data-testid="case02-phantom-cursor"
          data-active={phantomActive ? 'true' : 'false'}
          data-reduce-effects={reduceEffects ? 'true' : 'false'}
          aria-hidden="true"
          style={{ pointerEvents: 'none' }}
        />
      </div>

      <footer className="case02-taskbar" data-testid="case02-taskbar">
        <div className="case02-taskbar-apps">
          {APP_IDS.map((appId) => {
            const selected = activeView === appId;
            return (
              <button
                key={appId}
                type="button"
                className={`case02-taskbar-btn${selected ? ' is-active' : ''}`}
                data-testid={`case02-taskbar-${appId}`}
                aria-pressed={selected}
                {...activateProps(() => setActiveView(appId))}
              >
                {appLabel(appId, language)}
              </button>
            );
          })}
        </div>
        <div className="case02-taskbar-tray" data-testid="case02-taskbar-clock">
          {clockText}
        </div>
      </footer>
    </section>
  );
}
