// The ACT3 screens (design "`src/ui/flashback`", "Router", DD-3, DD-13; R1.1 to
// R1.5, R3.5, R5.5, R12.1, R19.2, R19.5). While the Phase is ACT3 it mounts the
// HUD, the key router, the focus restore and the one screen that
// `act3ScreenFor(state, ref)` names: the rewind, a Beat panel or the
// Consequence screen. The screen root carries `data-testid="act3-screen"` with
// `data-screen`, `data-beat` and a mirror of the stored step (`data-step-kind`,
// `data-step-index`, `data-step-status`), which journeys read and never set.
// The component dispatches no Action of its own: it never sends
// `pressReconstruct()` (the rewind starts from the SCARE_05 event the Engine
// delivers with the ACT2 to ACT3 change, and the controller starts it) and it
// never requests the Pointer Lock (R1.3). Which screen shows is read, not
// remembered, so a remount over the same controller shows the same screen and
// never replays the rewind.
import { getPhase } from '../../engine';
import { act3ScreenFor } from '../../presentation/router';
import { useEngineState } from '../hooks';
import './flashback.css';
import { Act3Hud } from './Act3Hud';
import { Beat1Panel } from './Beat1Panel';
import { Beat2Panel } from './Beat2Panel';
import { Beat3Panel } from './Beat3Panel';
import { Beat4Panel } from './Beat4Panel';
import { ConsequenceScreen } from './ConsequenceScreen';
import { usePresentation, useStepRef } from './hooks';
import { RewindScreen } from './RewindScreen';
import { useAct3Keys } from './useAct3Keys';
import { useFocusRestore } from './useFocusRestore';

/** Mounts the ACT3 screens in ACT3 and nothing in any other Phase. */
export function Act3Screens() {
  const { store } = usePresentation();
  const state = useEngineState(store);
  if (getPhase(state) !== 'ACT3') return null;
  return <Act3Content />;
}

function Act3Content() {
  const { store } = usePresentation();
  const state = useEngineState(store);
  const ref = useStepRef();
  useAct3Keys();
  useFocusRestore();
  const screen = act3ScreenFor(state, ref);
  return (
    <div className="act3-root" data-testid="act3-root">
      <Act3Hud />
      <div
        className="act3-screen"
        data-testid="act3-screen"
        data-screen={screen.kind}
        data-beat={screen.kind === 'beat' ? screen.beat : undefined}
        data-step-kind={ref?.kind}
        data-step-index={ref?.index}
        data-step-status={ref?.status}
      >
        {screen.kind === 'rewind' ? <RewindScreen /> : null}
        {screen.kind === 'beat' && screen.beat === 1 ? <Beat1Panel /> : null}
        {screen.kind === 'beat' && screen.beat === 2 ? <Beat2Panel /> : null}
        {screen.kind === 'beat' && screen.beat === 3 ? <Beat3Panel /> : null}
        {screen.kind === 'beat' && screen.beat === 4 ? <Beat4Panel /> : null}
        {screen.kind === 'consequence' ? <ConsequenceScreen /> : null}
      </div>
    </div>
  );
}
