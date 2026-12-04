// The ACT3 HUD (design "`src/ui/flashback`", R3.7, R5.1, R5.2, R12.1). Top
// left: the objective and the open question of `getStage`. Top right: the clock
// (spinning backwards from `23:40` via `SpinClock` during the rewind, then
// `getClockLabel`) and the Pause button, which asks the Pause_Menu to open
// through `controller.pause` and never requests the Pointer Lock (R1.3). It has
// no countdown, timer or time-limit element (R12.1).
import { getClockLabel, getStage } from '../../engine';
import { t } from '../../locales/ui';
import { act3ScreenFor } from '../../presentation/router';
import { useEngineState } from '../hooks';
import {
  usePresentation,
  usePresentationLanguage,
  usePresentationSelector,
  useStepRef,
} from './hooks';
import { SpinClock } from './SpinClock';
import { FLASHBACK_UI_KEYS } from './uiKeys';
export function Act3Hud() {
  const { controller, store } = usePresentation();
  const language = usePresentationLanguage();
  const stage = usePresentationSelector(getStage);
  const clockKey = usePresentationSelector(getClockLabel);
  const ref = useStepRef();
  const rewinding = act3ScreenFor(useEngineState(store), ref).kind === 'rewind';
  return (
    <div className="act3-hud" data-testid="act3-hud">
      <div className="hud-top-left" data-testid="hud-top-left">
        {stage === null ? null : (
          <div className="hud-stage" data-testid="hud-stage" data-stage={stage.stage}>
            <div className="hud-objective" data-testid="hud-objective">
              {t(language, stage.objectiveKey)}
            </div>
            <div className="hud-question" data-testid="hud-question">
              {t(language, stage.questionKey)}
            </div>
          </div>
        )}
      </div>
      <div className="hud-top-right" data-testid="hud-top-right">
        {rewinding || clockKey !== null ? (
          <div className="hud-clock" data-testid="hud-clock">
            {rewinding ? <SpinClock /> : clockKey === null ? '' : t(language, clockKey)}
          </div>
        ) : null}
        <button
          type="button"
          className="hud-pause"
          data-testid="hud-pause"
          aria-label={t(language, FLASHBACK_UI_KEYS.pauseLabel)}
          onClick={() => controller.pause.open()}
        >
          {t(language, FLASHBACK_UI_KEYS.pause)}
        </button>
      </div>
    </div>
  );
}
