// Minimal ACT3 HUD for Margaret's 19:12–19:14 POV (case-02-rewind-and-notebook/6.1;
// design §4, R5.1, R5.5): renders stage objective/question, `Case02SpinClock`, and
// `Pause` (`II`), with zero ACT1/ACT2 bottom bar (`Tab`, `Q`, `H`, `F` absent).
import {
  getCase02Preferences,
  getCase02Stage,
} from '../../../engine/case02';
import { t } from '../../../locales/ui';
import { FLASHBACK_UI_KEYS } from '../../flashback/uiKeys';
import {
  useCase02PauseOpen,
  useCase02Presentation,
  useCase02StoreSelector,
} from './context';
import { Case02SpinClock } from './Case02SpinClock';

export function Case02Act3Hud() {
  const { store, controller } = useCase02Presentation();
  const language = useCase02StoreSelector(store, (s) => getCase02Preferences(s).language);
  const stage = useCase02StoreSelector(store, getCase02Stage);
  const pauseOpen = useCase02PauseOpen();

  return (
    <header className="case02-act3-hud" data-testid="case02-act3-hud">
      <div className="case02-act3-hud-stage" data-testid="case02-act3-stage">
        {stage !== null ? (
          <>
            <p className="case02-act3-objective">{t(language, stage.objectiveKey)}</p>
            <p className="case02-act3-question">{t(language, stage.questionKey)}</p>
          </>
        ) : null}
      </div>

      <div className="case02-act3-hud-controls">
        <Case02SpinClock />
        <button
          type="button"
          className="case02-act3-pause-btn"
          data-testid="case02-act3-pause"
          aria-label={t(language, FLASHBACK_UI_KEYS.pauseLabel)}
          disabled={pauseOpen}
          onClick={() => controller.pause.open()}
        >
          {t(language, FLASHBACK_UI_KEYS.pause)}
        </button>
      </div>
    </header>
  );
}
