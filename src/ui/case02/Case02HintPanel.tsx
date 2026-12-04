// Displays the active Case #02 Assistant hint from `getCase02CurrentHint`.
import { getCase02CurrentHint, type Case02Store } from '../../engine/case02';
import { t } from '../../locales/ui';
import '../theme/hud-pause.css';
import '../theme/tokens.css';
import { UI_KEYS } from '../uiKeys';
import { useCase02Language, useCase02Selector } from './hooks';

/** Non-blocking HUD banner showing the current Case #02 assistant hint. */
export function Case02HintPanel({ case02Store }: { case02Store: Case02Store }) {
  const language = useCase02Language(case02Store);
  const hint = useCase02Selector(case02Store, getCase02CurrentHint);
  if (hint === null) return null;

  return (
    <aside
      className="hint-panel"
      data-testid="hint-panel"
      data-hint-tier={hint.tier}
      role="status"
      style={{ pointerEvents: 'none' }}
    >
      <div className="hint-panel-heading" data-testid="hint-heading">
        {t(language, UI_KEYS.hintHeading)}
      </div>
      <p className="hint-panel-text" data-testid="hint-text" data-evidence="hint-text">
        {t(language, hint.textKey)}
      </p>
    </aside>
  );
}
