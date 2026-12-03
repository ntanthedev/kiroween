// The root component. START_MENU, CASE_SELECT and CASE_BRIEFING show only their
// Phase_Screen, with no Canvas. From ACT1 through ACT4 it mounts the five layers in
// fixed order (design "DOM layers and React mount points"): canvas 0, Effect_Layer
// 10, HUD 20, Overlay 30, Top_Layer 40. The Effect_Layer and the Top_Layer sit
// outside the phase switch, so the same RedBorder and HeartbeatPlayer serve ACT3
// (DD-14). The one Scene is not remounted across ACT1 <-> ACT2. The ACT3/ACT4
// content arrives with rewind-and-debrief (16.1).
//
// The error screen is hard-coded English developer text on purpose: it is shown
// exactly when the Case_Data or the Locale_Text failed validation, so it must
// not depend on locale data (R2.7).
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { getPhase, type EngineStore, type Phase, type ValidationIssue } from '../engine';
import type { InteractionChannel } from '../interaction/channel';
import { EffectLayer } from '../ui/effects/EffectLayer';
import { EntryFade } from '../ui/effects/EntryFade';
import { Hud } from '../ui/hud/Hud';
import { useSelector } from '../ui/hooks';
import { OverlayLayer } from '../ui/overlays/OverlayLayer';
import { TopLayer } from '../ui/pause/TopLayer';
import { CaseBriefing } from '../ui/screens/CaseBriefing';
import { CaseSelect } from '../ui/screens/CaseSelect';
import { StartMenu } from '../ui/screens/StartMenu';
import type { UiSound } from '../ui/sound';
import { useRoomKeys } from '../ui/useRoomKeys';
import { Scene, type CameraPoseReport } from '../world/Scene';
import { PlayerRig } from '../world/PlayerRig';
import { Targeting } from '../world/Targeting';
import { PresentProps, Room } from '../world/room/Room';
import { InteractionMarkers } from '../world/room/InteractionMarkers';
import { SPAWN_POINT } from '../world/room/layout';
import { SceneScares } from '../world/scares/SceneScares';
import type { WorldScareId } from '../world/scares/playback';
import type { ComposeResult } from './compose';
import { DomPorts } from './DomPorts';

type Composed = Extract<ComposeResult, { ok: true }>;

export function App({ result }: { result: ComposeResult }) {
  return result.ok ? <OkScreen result={result} /> : <ErrorScreen issues={result.issues} />;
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

/** The Engine is running: route by Phase. */
function OkScreen({ result }: { result: Composed }) {
  const { store } = result;
  const phase = useSelector(store, getPhase);
  return (
    <>
      {/* Mounted for the whole Session: the first click or key press of the menu opens the audio gate (R4.6). */}
      <DomPorts channel={result.channel} port={result.port} audio={result.audio.gate} />
      {phase === 'ACT1' || phase === 'ACT2' || phase === 'ACT3' || phase === 'ACT4' ? (
        <GameLayers result={result} phase={phase} />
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
      return <CaseSelect store={store} />;
    case 'CASE_BRIEFING':
      return <CaseBriefing store={store} sound={result.ui.sound} />;
    default:
      return <StartMenu store={store} />;
  }
}

const SPAWN_REPORT: CameraPoseReport = { x: SPAWN_POINT.x, z: SPAWN_POINT.z, yawDeg: SPAWN_POINT.yawDeg };

/**
 * The five layers, with the one Scene. Mounted from ACT1 through ACT4 and kept
 * across them. The Scene, HUD and Overlay layer are filled in ACT1 and ACT2 only
 * (the ACT3/ACT4 content is `rewind-and-debrief`'s, 16.1); the Effect_Layer and the
 * Top_Layer are mounted in every one of the four Phases.
 */
function GameLayers({ result, phase }: { result: Composed; phase: Phase }) {
  const { store, channel, port, audio, ui, world } = result;
  const room = phase === 'ACT1' || phase === 'ACT2';
  const [pose, setPose] = useState<CameraPoseReport>(SPAWN_REPORT);
  const onPose = useCallback((next: CameraPoseReport) => setPose(next), []);
  // Observation-only marker (R27.7): the latest World scare. The UI's SCARE_03 does not set it.
  const [lastScare, setLastScare] = useState<WorldScareId | null>(null);
  const onScarePlayed = useCallback((scare: WorldScareId) => setLastScare(scare), []);
  useEffect(() => channel.onRunReset(() => setLastScare(null)), [channel]);
  return (
    <div className="game" data-testid="game">
      {/* Observation-only: journeys read data-camera and data-last-scare and never set them. */}
      <div
        className="layer layer-canvas"
        data-testid="layer-canvas"
        data-camera={JSON.stringify(pose)}
        data-last-scare={lastScare ?? undefined}
      >
        {room ? (
          <Scene
            store={store}
            channel={channel}
            room={<Room />}
            slot={
              <>
                <PresentProps visible lighting="present" />
                <PlayerRig />
                <Targeting />
                <InteractionMarkers />
                <SceneScares sound={world.sound} onScarePlayed={onScarePlayed} />
              </>
            }
            onLockTarget={port.setTarget}
            onPose={onPose}
          />
        ) : (
          <main className="phase-screen" data-testid="act-pending">
            <p>{phase}</p>
          </main>
        )}
      </div>
      <div className="layer layer-effects" data-testid="layer-effects">
        <EffectLayer store={store} channel={channel} audio={audio.heartbeat} />
        <EntryFade store={store} channel={channel} sound={ui.sound} />
      </div>
      <div className="layer layer-hud" data-testid="layer-hud">
        {room ? <Hud store={store} channel={channel} /> : null}
      </div>
      <div className="layer layer-overlay" data-testid="layer-overlay">
        {room ? (
          <OverlayLayer store={store} channel={channel} sound={ui.sound} pressureWriter={ui.pressureWriter} />
        ) : null}
      </div>
      <div className="layer layer-top" data-testid="layer-top">
        <TopLayer store={store} channel={channel} />
      </div>
      {room ? <RoomSession store={store} channel={channel} sound={ui.sound} /> : null}
    </div>
  );
}

/** What exists only while the Room is playable (ACT1 and ACT2): the key router, the entry flag and the UI sounds' end. */
function RoomSession({
  store,
  channel,
  sound,
}: {
  store: EngineStore;
  channel: InteractionChannel;
  sound: UiSound;
}) {
  useRoomKeys(store, channel);
  // The entry flag (R6.5, R8.7) starts as soon as the room is shown, before the
  // Canvas has created its Lock_Target. PlayerRig clears it after the first frame
  // at the Spawn_Point, so Click_To_Continue cannot be clicked, and E cannot act,
  // while the Canvas is still starting (a click then would request a lock on no
  // element and be lost).
  useLayoutEffect(() => {
    channel.transitionPlaying.set(true);
  }, [channel]);
  // Leaving the Room (the ACT3_Handoff) ends the rain and every other UI sound of the Room.
  useEffect(() => () => sound.stopAll(), [sound]);
  return null;
}
