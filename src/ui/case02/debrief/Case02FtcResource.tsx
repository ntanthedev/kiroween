// Verified Official U.S. FTC Public Resource & Simulated-Dossier Fiction Separation
// (case-02-rewind-and-notebook/8.2; design §6.1, R16.1, R16.2).
import type { TextKey } from '../../../engine/textkeys';
import type { Case02Language } from '../../../engine/case02';
import { t } from '../../../locales/ui';

export type Case02FtcResourceProps = {
  readonly language: Case02Language;
  readonly ftcResource: {
    readonly url: string;
    readonly titleKey: TextKey;
    readonly descriptionKey: TextKey;
  };
  readonly fictionNoteKey: TextKey;
};

export function Case02FtcResource({
  language,
  ftcResource,
  fictionNoteKey,
}: Case02FtcResourceProps) {
  return (
    <div className="case02-ftc-section">
      <div className="case02-debrief-ftc" data-testid="case02-debrief-ftc">
        <a
          href={ftcResource.url}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="case02-ftc-link"
        >
          {t(language, ftcResource.titleKey)}
        </a>
        <p>{t(language, ftcResource.descriptionKey)}</p>
      </div>

      <p
        className="case02-debrief-fiction-note"
        data-testid="case02-debrief-fiction-note"
      >
        {t(language, fictionNoteKey)}
      </p>
    </div>
  );
}
