// The Clue_Notice (R12.5, R12.6): the clue title for 3 s per CLUE_COLLECTED
// event, played at most once per `${runId}:${seq}`. An event whose runId is not
// the current Run is ignored (R3.9). The played set and the timer are cleared
// on unmount and, through `channel.onRunReset`, on a Run change.
import '../theme/tokens.css';
import '../theme/hud-pause.css';
import { useEffect, useState } from 'react';
import { getRunIdentity, type ClueId, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { t } from '../../locales/ui';
import { useLanguage } from '../hooks';
import { UI_KEYS } from '../uiKeys';

export const CLUE_NOTICE_MS = 3000;

export function ClueNotice({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const [clueId, setClueId] = useState<ClueId | null>(null);

  useEffect(() => {
    const played = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const hide = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      setClueId(null);
    };
    const unsubscribeEvents = store.subscribeEvents((event) => {
      if (event.kind !== 'CLUE_COLLECTED') return;
      if (event.id.runId !== getRunIdentity(store.getState())) return;
      const key = `${event.id.runId}:${event.id.seq}`;
      if (played.has(key)) return;
      played.add(key);
      if (timer !== undefined) clearTimeout(timer);
      setClueId(event.clueId);
      timer = setTimeout(() => {
        timer = undefined;
        setClueId(null);
      }, CLUE_NOTICE_MS);
    });
    const unregisterReset = channel.onRunReset(() => {
      played.clear();
      hide();
    });
    return () => {
      unsubscribeEvents();
      unregisterReset();
      played.clear();
      hide();
    };
  }, [store, channel]);

  if (clueId === null) return null;
  return (
    <div className="clue-notice" role="status" data-testid="clue-notice" data-clue={clueId}>
      {t(language, UI_KEYS.clueNotice, { title: t(language, `clue.${clueId}.title`) })}
    </div>
  );
}
