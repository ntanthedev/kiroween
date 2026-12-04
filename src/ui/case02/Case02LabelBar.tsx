// The Label_Bar for Case #02: `[Name • E: Action]` for the targeted prop.
import {
  CASE02_BOARD_LABEL_ACTION_KEY,
  CASE02_BOARD_LABEL_NAME_KEY,
  case02ObjActionKey,
  case02ObjNameKey,
  type Case02Store,
} from '../../engine/case02';
import type { InteractionChannel } from '../../interaction/channel';
import type { PointId } from '../../interaction/targetGeometry';
import { t } from '../../locales/ui';
import { useChannel } from '../hooks';
import '../theme/hud-pause.css';
import '../theme/tokens.css';
import { useCase02Language } from './hooks';

const LABELS: Record<PointId, { nameKey: string; actionKey: string }> = {
  OBJ_01: { nameKey: case02ObjNameKey('OBJ_01'), actionKey: case02ObjActionKey('OBJ_01') },
  OBJ_02: { nameKey: case02ObjNameKey('OBJ_02'), actionKey: case02ObjActionKey('OBJ_02') },
  OBJ_03: { nameKey: case02ObjNameKey('OBJ_03'), actionKey: case02ObjActionKey('OBJ_03') },
  OBJ_04: { nameKey: case02ObjNameKey('OBJ_04'), actionKey: case02ObjActionKey('OBJ_04') },
  OBJ_05: { nameKey: case02ObjNameKey('OBJ_05'), actionKey: case02ObjActionKey('OBJ_05') },
  OBJ_06: { nameKey: CASE02_BOARD_LABEL_NAME_KEY, actionKey: CASE02_BOARD_LABEL_ACTION_KEY },
};

/** Displays the targeted Case #02 prop name and E-key prompt. */
export function Case02LabelBar({
  case02Store,
  channel,
}: {
  case02Store: Case02Store;
  channel: InteractionChannel;
}) {
  const language = useCase02Language(case02Store);
  const target = useChannel(channel.target);
  const row = target === null ? undefined : LABELS[target];
  if (row === undefined) return null;

  return (
    <div className="label-bar" data-testid="label-bar" data-target={target}>
      <span className="label-bar-bracket" aria-hidden="true">
        [
      </span>
      <span className="label-bar-name">{t(language, row.nameKey)}</span>
      <span className="label-bar-sep" aria-hidden="true">
        {' • '}
      </span>
      <span className="label-bar-key">E:</span>
      <span className="label-bar-action">{` ${t(language, row.actionKey)}`}</span>
      <span className="label-bar-bracket" aria-hidden="true">
        ]
      </span>
    </div>
  );
}
