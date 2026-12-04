// The HUD hint panel (script section 7, R3.3, R21.2, R21.5, R24.1, R24.5, R24.6):
// shows the current Assistant hint from `getCurrentHint` while one is active,
// and renders nothing when `getCurrentHint` returns `null`. Positioned in the
// uncovered top HUD band with `pointerEvents: 'none'` and high opaque contrast
// so Object_Screens and the ACT2 Deduction_Board never cover it.
import '../theme/tokens.css';
import '../theme/hud-pause.css';
import { getCurrentHint, type EngineStore } from '../../engine';
import { t } from '../../locales/ui';
import { useLanguage, useSelector } from '../hooks';
import { UI_KEYS } from '../uiKeys';

export function HintPanel({ store }: { store: EngineStore }) {
  const language = useLanguage(store);
  const hint = useSelector(store, getCurrentHint);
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
