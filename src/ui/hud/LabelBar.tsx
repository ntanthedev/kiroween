// The Label_Bar (script section 3, R10.2, R10.3): `[name • E: action]` for the
// current Target, hidden when there is none. Object names and E-actions are
// UI_Text_Keys from a fixed local table, not Engine Selectors: they are never
// run facts. IR-M1 has the OBJ_01 row; later waves extend the table.
import type { EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import type { PointId } from '../../interaction/targetGeometry';
import { t } from '../../locales/ui';
import { useChannel, useLanguage } from '../hooks';
import { UI_KEYS, type UiKey } from '../uiKeys';

const LABELS: Partial<Record<PointId, { name: UiKey; action: UiKey }>> = {
  OBJ_01: { name: UI_KEYS.labelObj01Name, action: UI_KEYS.labelObj01Action },
};

export function LabelBar({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const target = useChannel(channel.target);
  const row = target === null ? undefined : LABELS[target];
  if (row === undefined) return null;
  return (
    <div className="label-bar" data-testid="label-bar" data-target={target}>
      {`[${t(language, row.name)} • E: ${t(language, row.action)}]`}
    </div>
  );
}
