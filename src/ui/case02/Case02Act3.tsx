// Case #02 ACT3 Margaret POV Reconstruction (19:12 -> 19:13 -> 19:14).
// Player-paced beats with zero countdown/timer, persistent historical $48,500
// dossier disclaimer, 3 POV choices, attentionActive easing, and Esc pause toggle.
import { useEffect, useRef, useSyncExternalStore } from 'react';
import {
  CASE02_ACT3_KEYS,
  advanceCase02Act3,
  case02PovLabelKey,
  chooseCase02Pov,
  getCase02Act3View,
  getCase02Preferences,
  getCase02RestartConfirmation,
  getCase02Stage,
  proceedToCase02Debrief,
  type Case02State,
  type Case02Store,
} from '../../engine/case02';
import type { InteractionChannel } from '../../interaction/channel';
import { t, type UiLanguage } from '../../locales/ui';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { activateProps } from '../hooks';
import './case02-board-debrief.css';

export type Case02Act3Props = {
  readonly case02Store: Case02Store;
  readonly channel?: InteractionChannel;
};

function useLocalCase02Selector<T>(
  store: Case02Store,
  selector: (state: Case02State) => T,
): T {
  const cache = useRef<{ state: Case02State; selector: (state: Case02State) => T; value: T } | null>(null);
  const getSnapshot = (): T => {
    const state = store.getState();
    const hit = cache.current;
    if (hit !== null && hit.state === state && hit.selector === selector) return hit.value;
    const value = selector(state);
    cache.current = { state, selector, value };
    return value;
  };
  return useSyncExternalStore(store.subscribe, getSnapshot);
}

function useCase02Lang(store: Case02Store): UiLanguage {
  return useLocalCase02Selector(store, (state) => getCase02Preferences(state).language);
}

export function Case02Act3({ case02Store, channel }: Case02Act3Props) {
  const language = useCase02Lang(case02Store);
  const act3 = useLocalCase02Selector(case02Store, getCase02Act3View);
  const stage = useLocalCase02Selector(case02Store, getCase02Stage);
  const reduceEffects = useLocalCase02Selector(
    case02Store,
    (state) => getCase02Preferences(state).reduceEffects,
  );

  useEffect(() => {
    if (channel === undefined) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape' || event.repeat || event.defaultPrevented) return;
      if (getCase02RestartConfirmation(case02Store.getState())) return;
      event.preventDefault();
      if (channel.presentationContract.getPauseOpen()) {
        channel.pause.close();
      } else {
        channel.pause.open();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [case02Store, channel]);

  if (act3 === null) return null;

  const panelClass = act3.attentionActive
    ? 'case02-act3-panel attention-active'
    : 'case02-act3-panel attention-eased';

  return (
    <section
      className="case02-act3"
      data-testid="case02-act3"
      data-step={act3.step}
      data-attention={act3.attentionActive ? 'active' : 'eased'}
      data-reduce-effects={reduceEffects ? 'true' : 'false'}
      aria-label={stage !== null ? t(language, stage.objectiveKey) : undefined}
    >
      <div className="case02-act3-hud">
        <div data-testid="case02-act3-stage">
          {stage !== null ? (
            <>
              <div data-testid="case02-act3-objective">
                <strong>{t(language, stage.objectiveKey)}</strong>
              </div>
              <div data-testid="case02-act3-question">{t(language, stage.questionKey)}</div>
            </>
          ) : null}
        </div>
        <div className="case02-act3-top-right">
          <div className="case02-act3-clock" data-testid="case02-act3-clock">
            {t(language, act3.clockKey)}
          </div>
          <button
            type="button"
            className="case02-act3-pause"
            data-testid="case02-act3-pause"
            aria-label={t(language, FLASHBACK_UI_KEYS.pauseLabel)}
            onClick={() => channel?.pause.open()}
          >
            {t(language, FLASHBACK_UI_KEYS.pause)}
          </button>
        </div>
      </div>

      <div
        className={panelClass}
        data-testid="case02-act3-panel"
        data-attention-active={act3.attentionActive ? 'true' : 'false'}
      >
        <p className="case02-act3-disclaimer" data-testid="case02-act3-disclaimer" role="note">
          {t(language, act3.disclaimerKey)}
        </p>

        {act3.step === 'BEAT_1' || act3.step === 'BEAT_2' ? (
          <>
            {act3.beatContentKey !== null ? (
              <p data-testid="case02-act3-beat-content">{t(language, act3.beatContentKey)}</p>
            ) : null}
            <div>
              <button
                type="button"
                className="case02-btn-primary"
                data-testid="case02-act3-continue"
                disabled={!act3.canAdvance}
                {...activateProps(() => case02Store.dispatch(advanceCase02Act3()))}
              >
                {t(language, CASE02_ACT3_KEYS.continueAction)}
              </button>
            </div>
          </>
        ) : null}

        {act3.step === 'DECISION' ? (
          <>
            {act3.beatContentKey !== null ? (
              <h2 data-testid="case02-act3-decision-prompt">{t(language, act3.beatContentKey)}</h2>
            ) : null}
            <div className="case02-act3-choices" data-testid="case02-act3-choices">
              {act3.choices.map((item) => (
                <button
                  key={item.choice}
                  type="button"
                  className="case02-act3-choice-btn"
                  data-testid={`case02-pov-${item.choice}`}
                  {...activateProps(() => case02Store.dispatch(chooseCase02Pov(item.choice)))}
                >
                  {t(language, item.labelKey)}
                </button>
              ))}
            </div>
          </>
        ) : null}

        {act3.step === 'OUTCOME' ? (
          <>
            {act3.chosenPov !== null ? (
              <h2 data-testid="case02-act3-chosen-label">
                {t(language, case02PovLabelKey(act3.chosenPov))}
              </h2>
            ) : null}
            {act3.outcomeReactionKey !== null ? (
              <p data-testid="case02-act3-reaction">{t(language, act3.outcomeReactionKey)}</p>
            ) : null}
            {act3.outcomeExplanationKey !== null ? (
              <p className="case02-act3-explanation" data-testid="case02-act3-explanation">
                {t(language, act3.outcomeExplanationKey)}
              </p>
            ) : null}
            <div>
              <button
                type="button"
                className="case02-btn-primary"
                data-testid="case02-act3-proceed"
                disabled={!act3.canProceedToDebrief}
                {...activateProps(() => case02Store.dispatch(proceedToCase02Debrief()))}
              >
                {t(language, CASE02_ACT3_KEYS.proceedToDebrief)}
              </button>
            </div>
          </>
        ) : null}
      </div>

      <div aria-hidden="true" />
    </section>
  );
}
