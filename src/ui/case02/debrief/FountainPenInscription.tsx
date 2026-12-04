// Spiral Teacher's Planner entry & dark-indigo fountain-pen investigator inscription
// (case-02-rewind-and-notebook/8.1; design §6.1, R12.2, R18.2).
//
// Displays `"Daniel — Westbridge Support"` with `"Name given on the call. Identity unverified."`
// directly beneath it, animated via CSS `clip-path` ink reveal during `notebookEntry`
// (`0..1100 ms`) and static (`clip-path: none`) when `reduceEffects` is `true` or settled.
import type { TextKey } from '../../../engine/textkeys';
import type { Case02Language } from '../../../engine/case02';
import { t } from '../../../locales/ui';

export type FountainPenInscriptionProps = {
  readonly language: Case02Language;
  readonly notebookEntryKey: TextKey;
  readonly notebookNoteKey: TextKey;
  readonly reduceEffects: boolean;
  readonly settled: boolean;
};

export function FountainPenInscription({
  language,
  notebookEntryKey,
  notebookNoteKey,
  reduceEffects,
  settled,
}: FountainPenInscriptionProps) {
  const inkState = reduceEffects || settled ? 'settled' : 'stroking';

  return (
    <div
      className="case02-debrief-notebook"
      data-testid="case02-debrief-notebook"
      data-ink-state={inkState}
    >
      <div
        className="case02-debrief-notebook-title"
        data-testid="case02-debrief-notebook-entry"
      >
        {t(language, notebookEntryKey)}
      </div>
      <p
        className="case02-debrief-notebook-note"
        data-testid="case02-debrief-notebook-note"
        data-ink-state={inkState}
      >
        {t(language, notebookNoteKey)}
      </p>
    </div>
  );
}
