// Persistent `$48,500 USD` historical-record disclaimer & simulated-dossier badge
// shown across all 4 Margaret POV beats in ACT3 (case-02-rewind-and-notebook/6.2;
// design §4, §6.3, R6.1, R16.2).
import type { TextKey } from '../../../engine/textkeys';
import { CASE02_SIMULATED_BADGE_KEY, type Case02Language } from '../../../engine/case02';
import { t } from '../../../locales/ui';

export type HistoricalDisclaimerBannerProps = {
  readonly language: Case02Language;
  readonly disclaimerKey: TextKey;
};

export function HistoricalDisclaimerBanner({
  language,
  disclaimerKey,
}: HistoricalDisclaimerBannerProps) {
  return (
    <div
      className="case02-act3-disclaimer"
      data-testid="case02-act3-disclaimer"
      role="note"
    >
      <span
        className="case02-simulated-badge"
        data-testid="case02-act3-simulated-badge"
      >
        {t(language, CASE02_SIMULATED_BADGE_KEY)}
      </span>
      <p className="case02-act3-disclaimer-text">{t(language, disclaimerKey)}</p>
    </div>
  );
}
