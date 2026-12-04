// The in-room HUD for Case #02: The Other End.
import { useSyncExternalStore } from 'react';
import type { EngineStore, Phase } from '../../engine';
import {
  getCase02ClockKey,
  getCase02EnginePhase,
  getCase02HudHeader,
  getCase02RestartConfirmation,
  getCase02Stage,
  type Case02Store,
} from '../../engine/case02';
import type { InteractionChannel } from '../../interaction/channel';
import { inputGate } from '../../interaction/inputGate';
import { t } from '../../locales/ui';
import { activateProps, useChannel } from '../hooks';
import { ClickToContinue } from '../hud/ClickToContinue';
import { HudControlsHint } from '../hud/Hud';
import '../theme/hud-pause.css';
import '../theme/tokens.css';
import { UI_KEYS } from '../uiKeys';
import { Case02ClueNotice } from './Case02ClueNotice';
import { Case02HintPanel } from './Case02HintPanel';
import { Case02LabelBar } from './Case02LabelBar';
import { useCase02Language, useCase02Selector } from './hooks';

const BOTTOM_BAR_ITEMS: Record<'EN' | 'VI', readonly [string, string, string]> = {
  EN: ['Tab: Journal', 'Q: Evidence Board', 'H: Assistant'],
  VI: ['Tab: Nhật ký', 'Q: Bảng chứng cứ', 'H: Trợ lý'],
};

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

/** Case #02 HUD showing counter, stage objective, clock, pause, key bar, and child banners. */
export function Case02Hud({
  case02Store,
  bridgeStore,
  channel,
}: {
  case02Store: Case02Store;
  bridgeStore: EngineStore;
  channel: InteractionChannel;
}) {
  const language = useCase02Language(case02Store);
  const header = useCase02Selector(case02Store, getCase02HudHeader);
  const stage = useCase02Selector(case02Store, getCase02Stage);
  const clockKey = useCase02Selector(case02Store, getCase02ClockKey);
  const enginePhase = useCase02Selector(case02Store, getCase02EnginePhase);
  const restartConfirmation = useCase02Selector(case02Store, getCase02RestartConfirmation);
  const overlay = useChannel(channel.overlay);
  const transitionPlaying = useChannel(channel.transitionPlaying);
  const lock = useChannel(channel.pointerLock);
  const contract = channel.presentationContract;
  const pauseOpen = useSyncExternalStore(contract.subscribe, contract.getPauseOpen);

  if (header === null) return null;

  const mode = inputGate(
    enginePhase as Phase,
    overlay,
    pauseOpen,
    restartConfirmation,
    transitionPlaying,
  );
  const bottomItems = BOTTOM_BAR_ITEMS[language];
  const compact = overlay !== null || enginePhase === 'ACT2';
  const objectiveText = stage === null ? undefined : t(language, stage.objectiveKey);
  const questionText = stage === null ? undefined : t(language, stage.questionKey);

  return (
    <div className="hud" data-testid="hud">
      <div className="hud-top-left" data-testid="hud-top-left" data-compact={compact ? 'true' : 'false'}>
        <div className="hud-header-top">
          <div className="hud-identity">
            <div className="hud-case-title">{t(language, header.caseTitleKey)}</div>
            <div className="hud-location">{t(language, header.locationKey)}</div>
          </div>
          <div className="hud-counter" data-testid="clue-counter">
            {t(language, header.counterKey, {
              found: header.foundCount,
              total: header.totalCount,
            })}
          </div>
        </div>
        {stage === null ? null : (
          <div className="hud-stage" data-testid="hud-stage" data-stage={stage.stage}>
            <div className="hud-stage-row">
              <span className="hud-mission-badge" data-testid="hud-mission-badge">
                {t(language, UI_KEYS.hudMissionBadge)}
              </span>
              <div className="hud-objective" data-testid="hud-objective">
                {objectiveText}
              </div>
            </div>
            <div className="hud-question" data-testid="hud-question">
              {questionText}
            </div>
            <div className="hud-stage-tip" data-testid="hud-stage-tip">
              {t(language, UI_KEYS.hudStageTip)}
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

      <HudControlsHint language={language} />

      <div className="hud-bottom-bar" data-testid="hud-bottom-bar">
        {bottomItems.map((item, index) => (
          <span key={item} className="hud-key-group">
            {index > 0 ? (
              <span className="hud-key-sep" aria-hidden="true">
                {' | '}
              </span>
            ) : null}
            <KeyHint text={item} />
          </span>
        ))}
      </div>

      {mode === 'room' && lock === 'locked' ? (
        <div className="crosshair" data-testid="crosshair" aria-hidden="true" />
      ) : null}
      <Case02LabelBar case02Store={case02Store} channel={channel} />
      <Case02ClueNotice case02Store={case02Store} channel={channel} />
      <Case02HintPanel case02Store={case02Store} />
      <ClickToContinue
        store={bridgeStore}
        channel={channel}
        objectiveText={objectiveText}
        questionText={questionText}
        language={language}
      />
    </div>
  );
}
