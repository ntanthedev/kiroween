// The in-room HUD (script section 3, R3.3, R3.6, R9.7, R11.9, R12.1 to R12.5).
// Top left: case title, location, clue counter, then the objective and open
// question of the Stage. Top right: the clock label and the Pause button.
// Bottom: the key bar. Also the crosshair, the Label_Bar, the Clue_Notice and
// Click_To_Continue. The top bands are the area Object_Screens leave uncovered
// (R11.9); the Pause button asks the Pause_Menu to open and never requests the
// Pointer Lock (R9.3).
import '../theme/tokens.css';
import '../theme/hud-pause.css';
import { getClockLabel, getHudHeader, getStage, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { getFlashlightOn, subscribeFlashlight } from '../../interaction/flashlightState';
import { t, type UiLanguage } from '../../locales/ui';
import { activateProps, useChannel, useLanguage, useSelector } from '../hooks';
import { UI_KEYS } from '../uiKeys';
import { ClickToContinue, useInputMode } from './ClickToContinue';
import { ClueNotice } from './ClueNotice';
import { HintPanel } from './HintPanel';
import { LabelBar } from './LabelBar';

const BOTTOM_BAR_KEYS = [UI_KEYS.hudBarNotebook, UI_KEYS.hudBarBoard, UI_KEYS.hudBarHints] as const;
const FLASHLIGHT_CHANNEL = { subscribe: subscribeFlashlight, get: getFlashlightOn } as const;
const FLASHLIGHT_KEYS = {
  on: 'ui.hud.flashlight.on',
  off: 'ui.hud.flashlight.off',
} as const;
const FLASHLIGHT_FALLBACK: Record<UiLanguage, { readonly on: string; readonly off: string }> = {
  EN: { on: 'F: Flashlight ON', off: 'F: Flashlight OFF' },
  VI: { on: 'F: Đèn pin BẬT', off: 'F: Đèn pin TẮT' },
};

function flashlightLabel(language: UiLanguage, on: boolean): string {
  const key = on ? FLASHLIGHT_KEYS.on : FLASHLIGHT_KEYS.off;
  try {
    return t(language, key);
  } catch {
    return on ? FLASHLIGHT_FALLBACK[language].on : FLASHLIGHT_FALLBACK[language].off;
  }
}

function KeyHint({ text }: { text: string }) {
  const colon = text.indexOf(':');
  if (colon <= 0) return <span className="hud-key-item">{text}</span>;
  return (
    <span className="hud-key-item">
      <kbd className="hud-keycap">{text.slice(0, colon)}</kbd>
      <span className="hud-key-label">{text.slice(colon)}</span>
    </span>
  );
}

export function Hud({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const header = useSelector(store, getHudHeader);
  const stage = useSelector(store, getStage);
  const clockKey = useSelector(store, getClockLabel);
  const mode = useInputMode(store, channel);
  const lock = useChannel(channel.pointerLock);
  const flashlightOn = useChannel(FLASHLIGHT_CHANNEL);
  if (header === null) return null;
  return (
    <div className="hud" data-testid="hud">
      <div className="hud-top-left" data-testid="hud-top-left">
        <div className="hud-header-top">
          <div className="hud-identity">
            <div className="hud-case-title">{t(language, header.caseTitleKey)}</div>
            <div className="hud-location">{t(language, header.locationKey)}</div>
          </div>
          <div className="hud-counter" data-testid="clue-counter">
            {t(language, header.clueCounterKey, { found: header.cluesFound, total: header.cluesTotal })}
          </div>
        </div>
        {stage === null ? null : (
          <div className="hud-stage" data-testid="hud-stage" data-stage={stage.stage}>
            <div className="hud-objective" data-testid="hud-objective">
              {t(language, stage.objectiveKey)}
            </div>
            <div className="hud-question" data-testid="hud-question">
              {t(language, stage.questionKey)}
            </div>
          </div>
        )}
      </div>
      <div className="hud-top-right" data-testid="hud-top-right">
        {clockKey === null ? null : (
          <div className="hud-clock" data-testid="hud-clock">
            {t(language, clockKey)}
          </div>
        )}
        <button
          type="button"
          className="hud-pause"
          data-testid="hud-pause"
          aria-label={t(language, UI_KEYS.hudPauseLabel)}
          {...activateProps(() => channel.pause.open())}
        >
          {t(language, UI_KEYS.hudPause)}
        </button>
      </div>
      <div className="hud-bottom-bar" data-testid="hud-bottom-bar">
        {BOTTOM_BAR_KEYS.map((key, index) => (
          <span key={key} className="hud-key-group">
            {index > 0 ? (
              <span className="hud-key-sep" aria-hidden="true">
                {' | '}
              </span>
            ) : null}
            <KeyHint text={t(language, key)} />
          </span>
        ))}
      </div>
      <div
        className="hud-flashlight"
        data-testid="hud-flashlight"
        data-on={flashlightOn ? 'true' : 'false'}
      >
        <span className="hud-flashlight-dot" aria-hidden="true" />
        <span className="hud-flashlight-label">{flashlightLabel(language, flashlightOn)}</span>
      </div>
      {mode === 'room' && lock === 'locked' ? <div className="crosshair" data-testid="crosshair" aria-hidden="true" /> : null}
      <LabelBar store={store} channel={channel} />
      <ClueNotice store={store} channel={channel} />
      <HintPanel store={store} />
      <ClickToContinue store={store} channel={channel} />
    </div>
  );
}
