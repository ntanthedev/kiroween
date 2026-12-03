// The in-room HUD (script section 3, R3.3, R3.6, R12.1, R11.9). IR-M1 shows the
// top-left case title, location and clue counter, the crosshair, the Label_Bar,
// the Clue_Notice and Click_To_Continue. The stage, clock, Pause button and
// bottom bar arrive in IR-M2 (9.7). The top-left band is the area Object_Screens
// leave uncovered (R11.9).
import { getHudHeader, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { t } from '../../locales/ui';
import { useChannel, useLanguage, useSelector } from '../hooks';
import { ClickToContinue, useInputMode } from './ClickToContinue';
import { ClueNotice } from './ClueNotice';
import { LabelBar } from './LabelBar';

export function Hud({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const header = useSelector(store, getHudHeader);
  const mode = useInputMode(store, channel);
  const lock = useChannel(channel.pointerLock);
  if (header === null) return null;
  return (
    <div className="hud" data-testid="hud">
      <div className="hud-top-left" data-testid="hud-top-left">
        <div className="hud-case-title">{t(language, header.caseTitleKey)}</div>
        <div className="hud-location">{t(language, header.locationKey)}</div>
        <div className="hud-counter" data-testid="clue-counter">
          {t(language, header.clueCounterKey, { found: header.cluesFound, total: header.cluesTotal })}
        </div>
      </div>
      {mode === 'room' && lock === 'locked' ? <div className="crosshair" data-testid="crosshair" aria-hidden="true" /> : null}
      <LabelBar store={store} channel={channel} />
      <ClueNotice store={store} channel={channel} />
      <ClickToContinue store={store} channel={channel} />
    </div>
  );
}
