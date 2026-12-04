// Transient accessible banner shown for 3 s when Case #02 evidence E1–E6 is collected (R3.4-R3.6, R10.5).
import { useEffect, useState } from 'react';
import {
  case02EvidenceTitleKey,
  getCase02RunId,
  type Case02EvidenceId,
  type Case02Store,
} from '../../engine/case02';
import type { InteractionChannel } from '../../interaction/channel';
import { t } from '../../locales/ui';
import '../theme/hud-pause.css';
import '../theme/tokens.css';
import { UI_KEYS } from '../uiKeys';
import { useCase02Language } from './hooks';

export const CASE02_CLUE_NOTICE_MS = 3000;

/** Subscribes to `EVIDENCE_COLLECTED` events on `case02Store` and shows a brief notice once per EventId. */
export function Case02ClueNotice({
  case02Store,
  channel,
}: {
  case02Store: Case02Store;
  channel: InteractionChannel;
}) {
  const language = useCase02Language(case02Store);
  const [evidenceId, setEvidenceId] = useState<Case02EvidenceId | null>(null);

  useEffect(() => {
    const played = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const hide = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      setEvidenceId(null);
    };

    const unsubscribeEvents = case02Store.subscribeEvents((event) => {
      if (event.kind !== 'EVIDENCE_COLLECTED') return;
      const expectedRunId = event.id.runId;
      if (expectedRunId !== getCase02RunId(case02Store.getState())) return;
      const key = `${expectedRunId}:${event.id.seq}`;
      if (played.has(key)) return;
      played.add(key);
      if (timer !== undefined) clearTimeout(timer);
      setEvidenceId(event.evidenceId);
      timer = setTimeout(() => {
        timer = undefined;
        if (expectedRunId !== getCase02RunId(case02Store.getState())) return;
        setEvidenceId(null);
      }, CASE02_CLUE_NOTICE_MS);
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
  }, [case02Store, channel]);

  if (evidenceId === null) return null;
  return (
    <div
      className="clue-notice"
      role="status"
      aria-live="polite"
      data-testid="clue-notice"
      data-evidence-id={evidenceId}
    >
      {t(language, UI_KEYS.clueNotice, {
        title: t(language, case02EvidenceTitleKey(evidenceId)),
      })}
    </div>
  );
}
