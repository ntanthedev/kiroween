// Top-level ACT3 screen router & container for Case #02 (`19:12`–`19:14`)
// (case-02-rewind-and-notebook/6.4; design §4, §6.3, R1.1–R1.5, R3.6, R3.7,
// R5.1–R5.5, R6–R10, R18.1–R18.3, R20.2).
import { useSyncExternalStore } from 'react';
import {
  getCase02Act3View,
  getCase02Preferences,
  isCase02AttentionAlertActive,
} from '../../../engine/case02';
import { case02ScreenFor } from '../../../presentation/case02';
import './case02-act3.css';
import { Case02Act3Hud } from './Case02Act3Hud';
import { Case02Beat1HijackPanel } from './Case02Beat1HijackPanel';
import { Case02Beat2AnchorsPanel } from './Case02Beat2AnchorsPanel';
import { Case02DecisionPanel } from './Case02DecisionPanel';
import { Case02OutcomePanel } from './Case02OutcomePanel';
import { Case02RewindScreen } from './Case02RewindScreen';
import {
  useCase02ChoiceGateSnapshot,
  useCase02Presentation,
  useCase02StepRef,
  useCase02StoreSelector,
} from './context';
import { useCase02Act3Keys } from './useCase02Act3Keys';
import { useCase02FocusRestore } from './useCase02FocusRestore';

export function Case02Act3Screens() {
  const { store } = useCase02Presentation();
  useCase02Act3Keys();
  useCase02FocusRestore();

  const state = useSyncExternalStore(store.subscribe, store.getState);
  const stepRef = useCase02StepRef();
  const screen = case02ScreenFor(state, stepRef);
  const view = useCase02StoreSelector(store, getCase02Act3View);
  const attentionActive = useCase02StoreSelector(store, isCase02AttentionAlertActive);
  const reduceEffects = useCase02StoreSelector(
    store,
    (s) => getCase02Preferences(s).reduceEffects,
  );
  const gateSnap = useCase02ChoiceGateSnapshot();

  if (screen === null || view === null) return null;

  return (
    <div
      className="case02-act3-root"
      data-testid="case02-act3"
      data-step={view.step}
      data-screen={screen.kind}
      data-attention={attentionActive ? 'active' : 'eased'}
      data-reduce-effects={reduceEffects ? 'true' : 'false'}
      data-choices-ready={gateSnap.choicesReady ? 'true' : 'false'}
    >
      <Case02Act3Hud />

      {screen.kind === 'rewind' ? <Case02RewindScreen /> : null}
      {screen.kind === 'beat1' ? <Case02Beat1HijackPanel /> : null}
      {screen.kind === 'beat2' ? <Case02Beat2AnchorsPanel /> : null}
      {screen.kind === 'decision' ? <Case02DecisionPanel /> : null}
      {screen.kind === 'outcome' ? <Case02OutcomePanel choice={screen.choice} /> : null}
    </div>
  );
}

export { Case02PresentationProvider } from './context';
