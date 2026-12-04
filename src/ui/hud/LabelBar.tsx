// The Label_Bar (script section 3, R10.2, R10.3): `[name • E: action]` for the
// current Target, hidden when there is none. Object names and E-actions are
// UI_Text_Keys from a fixed local table, not Engine Selectors: they are never
// run facts. The table has the rows of OBJ_01 to OBJ_06 (R10.2).
import '../theme/tokens.css';
import '../theme/hud-pause.css';
import type { EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import type { PointId } from '../../interaction/targetGeometry';
import { t } from '../../locales/ui';
import { useChannel, useLanguage } from '../hooks';
import { UI_KEYS, type UiKey } from '../uiKeys';
const LABELS: Record<PointId, { name: UiKey; action: UiKey }> = {
  OBJ_01: { name: UI_KEYS.labelObj01Name, action: UI_KEYS.labelObj01Action },
  OBJ_02: { name: UI_KEYS.labelObj02Name, action: UI_KEYS.labelObj02Action },
  OBJ_03: { name: UI_KEYS.labelObj03Name, action: UI_KEYS.labelObj03Action },
  OBJ_04: { name: UI_KEYS.labelObj04Name, action: UI_KEYS.labelObj04Action },
  OBJ_05: { name: UI_KEYS.labelObj05Name, action: UI_KEYS.labelObj05Action },
  OBJ_06: { name: UI_KEYS.labelObj06Name, action: UI_KEYS.labelObj06Action },
};
export function LabelBar({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const target = useChannel(channel.target);
  const row = target === null ? undefined : LABELS[target];
  if (row === undefined) return null;
  return (
    <div className="label-bar" data-testid="label-bar" data-target={target}>
      <span className="label-bar-bracket" aria-hidden="true">
        [
      </span>
      <span className="label-bar-name">{t(language, row.name)}</span>
      <span className="label-bar-sep" aria-hidden="true">
        {' • '}
      </span>
      <span className="label-bar-key">E:</span>
      <span className="label-bar-action">{` ${t(language, row.action)}`}</span>
      <span className="label-bar-bracket" aria-hidden="true">
        ]
      </span>
    </div>
  );
}
