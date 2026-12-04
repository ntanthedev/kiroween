// The root component. START_MENU, CASE_SELECT and CASE_BRIEFING show only their
// Phase_Screen, with no Canvas. From ACT1 through ACT4 it mounts the five layers in
// fixed order (design "DOM layers and React mount points"): canvas 0, Effect_Layer
// 10, HUD 20, Overlay 30, Top_Layer 40. The single <Canvas> (`Scene`), the
// Effect_Layer (`RedBorder` + `HeartbeatPlayer`) and the Top_Layer
// (`Shared_Pause_Component`) stay mounted from ACT1 through ACT4 without
// remounting (R1.7, R1.8, DD-13, DD-14).
//
// In ACT2 the Overlay layer mounts `DeductionBoard` (R11.3). On `ACT2 -> ACT3`
// (`ACT3_Handoff`), `DeductionBoard`, `Reconstruct_Action`, `Hud`,
// `ClickToContinue`, `useRoomKeys` and `SceneScares` unmount in the same render
// `getPhase` becomes `'ACT3'`; Pointer Lock is released if held, `pressure` is
// written off for the current Run before `rewind-and-debrief` renders, and
// `WorldSound` and `UiSound` stop every sound this spec started (R1.2, R1.4,
// R1.6, R1.9, R29.5). In ACT3 and ACT4 the Canvas scene slot holds
// `FlashbackDirector` and the Overlay layer renders `Act3Screens` (inside
// `PresentationProvider`) and `DebriefScreen` by default (rewind-and-debrief/6.1),
// with optional `slots` overrides for tests.
//
// The error screen is hard-coded English developer text on purpose: it is shown
// exactly when the Case_Data or the Locale_Text failed validation, so it must
// not depend on locale data (R2.7).
import { useCallback, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import {
  getPhase,
  getRunIdentity,
  type EngineStore,
  type Phase,
  type ValidationIssue,
} from '../engine';
import {
  getCase02LifecyclePhase,
  getCase02RunId,
  type Case02LifecyclePhase,
  type Case02Store,
} from '../engine/case02';
import type { InteractionChannel } from '../interaction/channel';
import { PRESSURE_OFF, type PressureWriter } from '../interaction/presentationContract';
import {
  Case02Act3Screens,
  Case02PresentationProvider,
} from '../ui/case02/act3/Case02Act3Screens';
import { Case02Board } from '../ui/case02/Case02Board';
import { Case02Briefing } from '../ui/case02/Case02Briefing';
import { Case02NotebookDebrief } from '../ui/case02/debrief/Case02NotebookDebrief';
import { Case02Hud } from '../ui/case02/Case02Hud';
import { Case02OverlayLayer } from '../ui/case02/Case02OverlayLayer';
import { useCase02Selector } from '../ui/case02/hooks';
import { useCase02RoomKeys } from '../ui/case02/useCase02RoomKeys';
import { EffectLayer } from '../ui/effects/EffectLayer';
import { EntryFade } from '../ui/effects/EntryFade';
import { DebriefScreen } from '../ui/debrief/DebriefScreen';
import { Act3Screens } from '../ui/flashback/Act3Screens';
import { PresentationProvider } from '../ui/flashback/hooks';
import { Hud } from '../ui/hud/Hud';
import { useSelector } from '../ui/hooks';
import { DeductionBoard } from '../ui/overlays/DeductionBoard';
import { OverlayLayer } from '../ui/overlays/OverlayLayer';
import { TopLayer } from '../ui/pause/TopLayer';
import { CaseBriefing } from '../ui/screens/CaseBriefing';
import { CaseSelect } from '../ui/screens/CaseSelect';
import { StartMenu } from '../ui/screens/StartMenu';
import type { UiSound } from '../ui/sound';
import { useRoomKeys } from '../ui/useRoomKeys';
import { Scene, type CameraPoseReport } from '../world/Scene';
import {
  CASE02_SPAWN_POINT,
  Case02FlashbackScene,
  Case02InteractionMarkers,
  Case02PlayerRig,
  Case02PresentScene,
  Case02Scares,
  Case02Targeting,
  InvestigatorPenlightRig,
  MargaretStudyRoom,
  NOOP_CASE02_WORLD_SOUND,
  type Case02WorldSound,
} from '../world/case02';
import type { Case02RoomScareId } from '../world/case02/case02ScarePlayback';
import { FlashbackDirector } from '../world/flashback/FlashbackDirector';
import { PlayerRig } from '../world/PlayerRig';
import { Targeting } from '../world/Targeting';
import { PresentProps, Room } from '../world/room/Room';
import { InteractionMarkers } from '../world/room/InteractionMarkers';
import { SPAWN_POINT } from '../world/room/layout';
import { SceneScares } from '../world/scares/SceneScares';
import type { WorldScareId } from '../world/scares/playback';
import type { WorldSound } from '../world/sound';
import type { ComposeResult } from './compose';
import { DomPorts } from './DomPorts';
import type { AppPointerLockPort } from './pointerLockPort';

type Composed = Extract<ComposeResult, { ok: true }>;

/**
 * Optional ACT3 and ACT4 slot overrides (R1.7, DD-13; rewind-and-debrief/6.1).
 * Defaults render the real `FlashbackDirector`, `Act3Screens` (inside
 * `PresentationProvider`) and `DebriefScreen`; tests may supply custom slots
 * (including `null`) to override any slot individually.
 */
export type RewindDebriefSlots = {
  /** Mounted inside the single `<Canvas>` scene slot during ACT3 and ACT4 (default: `FlashbackDirector`). */
  readonly scene?: ReactNode;
  /** Mounted above `EffectLayer` during ACT3 (default: `Act3Screens` inside `PresentationProvider`). */
  readonly act3Screen?: ReactNode;
  /** Mounted above `EffectLayer` during ACT4 (default: `DebriefScreen`). */
  readonly act4Screen?: ReactNode;
};

export type Case02RewindDebriefSlots = {
  /** Mounted inside the single `<Canvas>` scene slot during Case #02 ACT3 and ACT4 (default: `Case02FlashbackScene`). */
  readonly scene?: ReactNode;
  /** Mounted above `EffectLayer` during Case #02 ACT3 (default: `Case02Act3Screens` inside `Case02PresentationProvider`). */
  readonly act3Screen?: ReactNode;
  /** Mounted above `EffectLayer` during Case #02 ACT4 (default: `Case02NotebookDebrief` inside `Case02PresentationProvider`). */
  readonly act4Screen?: ReactNode;
};

export type AppProps = {
  readonly result: ComposeResult;
  readonly slots?: RewindDebriefSlots;
  readonly case02Slots?: Case02RewindDebriefSlots;
};

export function App({ result, slots, case02Slots }: AppProps) {
  return result.ok ? (
    <OkScreen result={result} slots={slots} case02Slots={case02Slots} />
  ) : (
    <ErrorScreen issues={result.issues} />
  );
}

/** The Case_Data was rejected: list every issue and start no Run (R1.6). */
function ErrorScreen({ issues }: { issues: ValidationIssue[] }) {
  return (
    <main>
      <h1>Case data failed validation</h1>
      <ul>
        {issues.map((issue, index) => (
          <li key={index}>
            <code>{issue.path.join('.')}</code>: {issue.message}
          </li>
        ))}
      </ul>
    </main>
  );
}

/** The Engine is running: route by Phase (and Case #02 lifecycle when active). */
function OkScreen({
  result,
  slots,
  case02Slots,
}: {
  result: Composed;
  slots?: RewindDebriefSlots;
  case02Slots?: Case02RewindDebriefSlots;
}) {
  const { store } = result;
  const phase = useSelector(store, getPhase);
  const case02Phase = useCase02Selector(result.case02.store, getCase02LifecyclePhase);
  const activeChannel = case02Phase === 'IDLE' ? result.channel : result.case02.channel;

  return (
    <>
      {/* Mounted for the whole Session: the first click or key press of the menu opens the audio gate (R4.6). */}
      <DomPorts channel={activeChannel} port={result.port} audio={result.audio.gate} />
      {case02Phase === 'CASE_BRIEFING' ? (
        <Case02Briefing case02Store={result.case02.store} sound={result.ui.sound} />
      ) : case02Phase !== 'IDLE' ? (
        <Case02GameLayers result={result} phase={case02Phase} slots={case02Slots} />
      ) : phase === 'ACT1' || phase === 'ACT2' || phase === 'ACT3' || phase === 'ACT4' ? (
        <GameLayers result={result} phase={phase} slots={slots} />
      ) : (
        <PhaseScreen result={result} phase={phase} />
      )}
    </>
  );
}

function PhaseScreen({ result, phase }: { result: Composed; phase: Phase }) {
  const { store } = result;
  switch (phase) {
    case 'CASE_SELECT':
      return <CaseSelect store={store} case02Store={result.case02.store} />;
    case 'CASE_BRIEFING':
      return <CaseBriefing store={store} sound={result.ui.sound} />;
    default:
      return <StartMenu store={store} />;
  }
}

const SPAWN_REPORT: CameraPoseReport = { x: SPAWN_POINT.x, z: SPAWN_POINT.z, yawDeg: SPAWN_POINT.yawDeg };

/**
 * The five layers, with the single `<Canvas>` (`Scene`). Mounted from ACT1
 * through ACT4 and never remounted across them (R1.7, DD-13, DD-14). ACT1/ACT2
 * fill the scene slot, HUD and Overlay layers with `investigation-room` content
 * (`OverlayLayer` in ACT1, `DeductionBoard` in ACT2); on `ACT2 -> ACT3` they
 * unmount in the same render and `rewind-and-debrief` takes over the ACT3/ACT4
 * scene slot (`FlashbackDirector`) and screen slots (`Act3Screens` / `DebriefScreen`).
 */
function GameLayers({
  result,
  phase,
  slots,
}: {
  result: Composed;
  phase: Phase;
  slots?: RewindDebriefSlots;
}) {
  const { store, channel, presentation, port, audio, ui, world } = result;
  const room = phase === 'ACT1' || phase === 'ACT2';
  const [pose, setPose] = useState<CameraPoseReport>(SPAWN_REPORT);
  const onPose = useCallback((next: CameraPoseReport) => setPose(next), []);
  // Observation-only marker (R27.7): the latest World scare. The UI's SCARE_03 does not set it.
  const [lastScare, setLastScare] = useState<WorldScareId | null>(null);
  const onScarePlayed = useCallback((scare: WorldScareId) => setLastScare(scare), []);
  useEffect(() => channel.onRunReset(() => setLastScare(null)), [channel]);

  const sceneSlot = room ? (
    <>
      <PresentProps visible lighting="present" />
      <PlayerRig />
      <Targeting />
      <InteractionMarkers />
      <SceneScares sound={world.sound} onScarePlayed={onScarePlayed} />
    </>
  ) : slots?.scene !== undefined ? (
    slots.scene
  ) : (
    <FlashbackDirector presentationClock={presentation.presentationClock} />
  );

  const act3Screen =
    slots?.act3Screen !== undefined ? (
      slots.act3Screen
    ) : (
      <PresentationProvider controller={presentation} store={store} contract={channel.presentationContract}>
        <Act3Screens />
      </PresentationProvider>
    );

  const act4Screen = slots?.act4Screen !== undefined ? slots.act4Screen : <DebriefScreen store={store} />;

  return (
    <div className="game" data-testid="game">
      {/* Observation-only: journeys read data-camera and data-last-scare and never set them. */}
      <div
        className="layer layer-canvas"
        data-testid="layer-canvas"
        data-camera={JSON.stringify(pose)}
        data-last-scare={lastScare ?? undefined}
      >
        <Scene
          store={store}
          channel={channel}
          room={<Room />}
          slot={sceneSlot}
          onLockTarget={port.setTarget}
          onPose={onPose}
        />
      </div>
      <div className="layer layer-effects" data-testid="layer-effects">
        <EffectLayer store={store} channel={channel} audio={audio.heartbeat} />
        {room ? <EntryFade store={store} channel={channel} sound={ui.sound} /> : null}
      </div>
      <div className="layer layer-hud" data-testid="layer-hud">
        {room ? <Hud store={store} channel={channel} /> : null}
      </div>
      <div
        className="layer layer-overlay"
        data-testid="layer-overlay"
        style={phase === 'ACT3' || phase === 'ACT4' ? { pointerEvents: 'auto' } : undefined}
      >
        {phase === 'ACT1' ? (
          <OverlayLayer store={store} channel={channel} sound={ui.sound} pressureWriter={ui.pressureWriter} />
        ) : null}
        {phase === 'ACT2' ? <DeductionBoard store={store} channel={channel} /> : null}
        {phase === 'ACT3' ? act3Screen : null}
        {phase === 'ACT4' ? act4Screen : null}
      </div>
      <div className="layer layer-top" data-testid="layer-top">
        <TopLayer store={store} channel={channel} />
      </div>
      {room ? (
        <RoomSession
          store={store}
          channel={channel}
          port={port}
          pressureWriter={ui.pressureWriter}
          uiSound={ui.sound}
          worldSound={world.sound}
        />
      ) : null}
    </div>
  );
}

/**
 * What exists only while the Room is playable (ACT1 and ACT2): the key router,
 * the ACT1 entry flag, and the synchronous `ACT2 -> ACT3` handoff (R1.2, R1.6,
 * R1.9, R29.5). Unmounts in the exact render `getPhase` becomes `'ACT3'`.
 */
function RoomSession({
  store,
  channel,
  port,
  pressureWriter,
  uiSound,
  worldSound,
}: {
  store: EngineStore;
  channel: InteractionChannel;
  port: AppPointerLockPort;
  pressureWriter: PressureWriter;
  uiSound: UiSound;
  worldSound: WorldSound;
}) {
  useRoomKeys(store, channel);

  // The entry flag (R6.5, R8.7) starts as soon as ACT1 is entered from the
  // briefing, before the Canvas has created its Lock_Target. PlayerRig clears it
  // after the first frame at the Spawn_Point, so Click_To_Continue cannot be
  // clicked, and E cannot act, while the Canvas is still starting (a click then
  // would request a lock on no element and be lost).
  useLayoutEffect(() => {
    if (getPhase(store.getState()) === 'ACT1') {
      channel.transitionPlaying.set(true);
    }
  }, [store, channel]);

  // ACT3_Handoff (R1.2, R1.6, R1.9, R29.5): synchronously on `ACT2 -> ACT3`
  // inside `store.dispatch(pressReconstruct())`, before React renders ACT3 or
  // any `rewind-and-debrief` screen, write `pressure` off for the current Run,
  // release Pointer Lock if held, clear IR channel fields, and stop every sound
  // started by `WorldSound` and `UiSound` (heartbeat follows `pressure` and is
  // not stopped separately). Once unmounted in ACT3, `investigation-room` writes
  // no further Presentation_Contract field except `pauseOpen` via PauseMenu.
  useLayoutEffect(() => {
    let prevPhase: Phase = getPhase(store.getState());
    let prevRunId = getRunIdentity(store.getState());
    let handedOff = false;

    const unsubscribe = store.subscribe(() => {
      const state = store.getState();
      const nextPhase = getPhase(state);
      const nextRunId = getRunIdentity(state);
      const enteringAct3 =
        (prevPhase === 'ACT1' || prevPhase === 'ACT2') &&
        nextPhase === 'ACT3' &&
        nextRunId === prevRunId;
      prevPhase = nextPhase;
      prevRunId = nextRunId;
      if (!enteringAct3) return;
      handedOff = true;
      pressureWriter.set(nextRunId, PRESSURE_OFF);
      if (channel.pointerLock.get() !== 'unlocked') {
        channel.pointerLock.release();
      } else if (typeof document !== 'undefined' && document.pointerLockElement != null) {
        port.exit();
      }
      channel.target.set(null);
      channel.overlay.set(null);
      channel.transitionPlaying.set(false);
      worldSound.stopAll();
      uiSound.stopAll();
    });

    return () => {
      unsubscribe();
      if (!handedOff) {
        worldSound.stopAll();
        uiSound.stopAll();
      }
    };
  }, [store, channel, port, pressureWriter, uiSound, worldSound]);

  return null;
}

const CASE02_SPAWN_REPORT: CameraPoseReport = {
  x: CASE02_SPAWN_POINT.x,
  z: CASE02_SPAWN_POINT.z,
  yawDeg: CASE02_SPAWN_POINT.yawDeg,
};

/**
 * Case #02 five-layer shell (`ACT1` through `ACT4`). Mounts `<MargaretStudyRoom />`
 * once across `ACT1`–`ACT4` (`0` `<Canvas>` remounts, never sharing Case #01's
 * `<Room />`), shares `Scene`, `EffectLayer`, `EntryFade`, and `TopLayer` via
 * `case02.bridgeStore` and `case02.channel`, and swaps `ACT1`/`ACT2` study room
 * rig/scares cleanly to `<Case02FlashbackScene />` + `<Case02Act3Screens />` /
 * `<Case02NotebookDebrief />` on `ACT3_Handoff`.
 */
function Case02GameLayers({
  result,
  phase,
  slots,
}: {
  result: Composed;
  phase: Exclude<Case02LifecyclePhase, 'IDLE' | 'CASE_BRIEFING'>;
  slots?: Case02RewindDebriefSlots;
}) {
  const { case02, port, audio, ui } = result;
  const {
    store: case02Store,
    bridgeStore,
    channel,
    pressureWriter,
    contract,
    presentation,
  } = case02;
  const worldSound = case02.worldSound ?? NOOP_CASE02_WORLD_SOUND;
  const room = phase === 'ACT1' || phase === 'ACT2';
  const [pose, setPose] = useState<CameraPoseReport>(CASE02_SPAWN_REPORT);
  const onPose = useCallback((next: CameraPoseReport) => setPose(next), []);
  // Observation-only marker: latest Case #02 room scare (`C2_SCARE_01`..`C2_SCARE_05`).
  const [lastScare, setLastScare] = useState<Case02RoomScareId | null>(null);
  const onScarePlayed = useCallback((scare: Case02RoomScareId) => setLastScare(scare), []);
  const clearLastScare = useCallback(() => setLastScare(null), []);
  useEffect(() => channel.onRunReset(() => setLastScare(null)), [channel]);

  const sceneSlot = room ? (
    <>
      <Case02PresentScene case02Store={case02Store} channel={channel} visible lighting="present" />
      <Case02PlayerRig case02Store={case02Store} />
      <Case02Targeting />
      <Case02InteractionMarkers />
      <InvestigatorPenlightRig case02Store={case02Store} sound={worldSound} />
      <Case02Scares case02Store={case02Store} sound={worldSound} onScarePlayed={onScarePlayed} />
    </>
  ) : slots?.scene !== undefined ? (
    slots.scene
  ) : (
    <Case02FlashbackScene
      case02Store={case02Store}
      channel={channel}
      contract={contract}
      presentationClock={presentation.presentationClock}
    />
  );

  const act3Screen =
    slots?.act3Screen !== undefined ? (
      slots.act3Screen
    ) : (
      <Case02PresentationProvider store={case02Store} contract={contract} controller={presentation}>
        <Case02Act3Screens />
      </Case02PresentationProvider>
    );

  const act4Screen =
    slots?.act4Screen !== undefined ? (
      slots.act4Screen
    ) : (
      <Case02PresentationProvider store={case02Store} contract={contract} controller={presentation}>
        <Case02NotebookDebrief case02Store={case02Store} />
      </Case02PresentationProvider>
    );

  return (
    <div className="game" data-testid="game">
      <div
        className="layer layer-canvas"
        data-testid="layer-canvas"
        data-camera={JSON.stringify(pose)}
        data-last-scare={lastScare ?? undefined}
      >
        <Scene
          store={bridgeStore}
          channel={channel}
          room={<MargaretStudyRoom />}
          slot={sceneSlot}
          onLockTarget={port.setTarget}
          onPose={onPose}
        />
      </div>
      <div className="layer layer-effects" data-testid="layer-effects">
        <EffectLayer store={bridgeStore} channel={channel} audio={audio.heartbeat} />
        {room ? <EntryFade store={bridgeStore} channel={channel} sound={ui.sound} /> : null}
      </div>
      <div className="layer layer-hud" data-testid="layer-hud">
        {room ? <Case02Hud case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} /> : null}
      </div>
      <div
        className="layer layer-overlay"
        data-testid="layer-overlay"
        style={phase === 'ACT3' || phase === 'ACT4' ? { pointerEvents: 'auto' } : undefined}
      >
        {phase === 'ACT1' ? (
          <Case02OverlayLayer case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />
        ) : null}
        {phase === 'ACT2' ? <Case02Board case02Store={case02Store} channel={channel} /> : null}
        {phase === 'ACT3' ? act3Screen : null}
        {phase === 'ACT4' ? act4Screen : null}
      </div>
      <div className="layer layer-top" data-testid="layer-top">
        <TopLayer store={bridgeStore} channel={channel} />
      </div>
      {room ? (
        <Case02RoomSession
          case02Store={case02Store}
          bridgeStore={bridgeStore}
          channel={channel}
          port={port}
          pressureWriter={pressureWriter}
          uiSound={ui.sound}
          worldSound={worldSound}
          onClearLastScare={clearLastScare}
        />
      ) : null}
    </div>
  );
}

/**
 * Room-mode lifecycle for Case #02 (`ACT1` and `ACT2`): key router, initial
 * entry transition flag, and synchronous `ACT2 -> ACT3` handoff (`R1.2`, `DD-14`).
 */
function Case02RoomSession({
  case02Store,
  bridgeStore,
  channel,
  port,
  pressureWriter,
  uiSound,
  worldSound,
  onClearLastScare,
}: {
  case02Store: Case02Store;
  bridgeStore: EngineStore;
  channel: InteractionChannel;
  port: AppPointerLockPort;
  pressureWriter: PressureWriter;
  uiSound: UiSound;
  worldSound: Case02WorldSound;
  onClearLastScare: () => void;
}) {
  useCase02RoomKeys(case02Store, bridgeStore, channel);

  useLayoutEffect(() => {
    if (getCase02LifecyclePhase(case02Store.getState()) === 'ACT1') {
      channel.transitionPlaying.set(true);
    }
  }, [case02Store, channel]);

  useLayoutEffect(() => {
    let prevPhase: Case02LifecyclePhase = getCase02LifecyclePhase(case02Store.getState());
    let prevRunId = getCase02RunId(case02Store.getState());
    let handedOff = false;

    const unsubscribe = case02Store.subscribe(() => {
      const state = case02Store.getState();
      const nextPhase = getCase02LifecyclePhase(state);
      const nextRunId = getCase02RunId(state);
      const enteringAct3 =
        (prevPhase === 'ACT1' || prevPhase === 'ACT2') &&
        nextPhase === 'ACT3' &&
        nextRunId === prevRunId;
      prevPhase = nextPhase;
      prevRunId = nextRunId;
      if (!enteringAct3) return;
      handedOff = true;
      pressureWriter.set(nextRunId, PRESSURE_OFF);
      if (channel.pointerLock.get() !== 'unlocked') {
        channel.pointerLock.release();
      } else if (typeof document !== 'undefined' && document.pointerLockElement != null) {
        port.exit();
      }
      channel.target.set(null);
      channel.overlay.set(null);
      channel.transitionPlaying.set(false);
      onClearLastScare();
      worldSound.stopAll();
      uiSound.stopAll();
    });

    return () => {
      unsubscribe();
      if (!handedOff) {
        worldSound.stopAll();
        uiSound.stopAll();
      }
    };
  }, [case02Store, channel, port, pressureWriter, uiSound, worldSound, onClearLastScare]);

  return null;
}
