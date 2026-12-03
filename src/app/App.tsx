// The root component. START_MENU, CASE_SELECT and CASE_BRIEFING show only their
// Phase_Screen, with no Canvas. From ACT1 it mounts the five layers in fixed
// order (design "DOM layers and React mount points"): canvas 0, Effect_Layer 10,
// HUD 20, Overlay 30, Top_Layer 40. The one Scene is not remounted across
// ACT1 <-> ACT2. The ACT3/ACT4 content arrives with rewind-and-debrief (16.1).
//
// The error screen is hard-coded English developer text on purpose: it is shown
// exactly when the Case_Data or the Locale_Text failed validation, so it must
// not depend on locale data (R2.7).
import { useCallback, useLayoutEffect, useState } from 'react';
import { getPhase, type EngineStore, type ValidationIssue } from '../engine';
import type { InteractionChannel } from '../interaction/channel';
import { Hud } from '../ui/hud/Hud';
import { useSelector } from '../ui/hooks';
import { OverlayLayer } from '../ui/overlays/OverlayLayer';
import { TopLayer } from '../ui/pause/TopLayer';
import { CaseBriefing } from '../ui/screens/CaseBriefing';
import { CaseSelect } from '../ui/screens/CaseSelect';
import { StartMenu } from '../ui/screens/StartMenu';
import { useRoomKeys } from '../ui/useRoomKeys';
import { Scene, type CameraPoseReport } from '../world/Scene';
import { PlayerRig } from '../world/PlayerRig';
import { Targeting } from '../world/Targeting';
import { PresentProps, Room } from '../world/room/Room';
import { InteractionMarkers } from '../world/room/InteractionMarkers';
import { SPAWN_POINT } from '../world/room/layout';
import type { ComposeResult } from './compose';
import { DomPorts } from './DomPorts';
import type { AppPointerLockPort } from './pointerLockPort';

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
  const { store, channel, port } = result;
  const phase = useSelector(store, getPhase);
  switch (phase) {
    case 'START_MENU':
      return <StartMenu store={store} />;
    case 'CASE_SELECT':
      return <CaseSelect store={store} />;
    case 'CASE_BRIEFING':
      return <CaseBriefing store={store} />;
    case 'ACT1':
    case 'ACT2':
      return <RoomView store={store} channel={channel} port={port} />;
    default:
      // ACT3 and ACT4 are owned by rewind-and-debrief (wired in its 6.1).
      return (
        <main className="phase-screen" data-testid="act-pending">
          <p>{phase}</p>
        </main>
      );
  }
}

const SPAWN_REPORT: CameraPoseReport = { x: SPAWN_POINT.x, z: SPAWN_POINT.z, yawDeg: SPAWN_POINT.yawDeg };

/** The five layers, with the one Scene. Mounted for ACT1 and ACT2 and kept across them. */
function RoomView({
  store,
  channel,
  port,
}: {
  store: EngineStore;
  channel: InteractionChannel;
  port: AppPointerLockPort;
}) {
  const [pose, setPose] = useState<CameraPoseReport>(SPAWN_REPORT);
  const onPose = useCallback((next: CameraPoseReport) => setPose(next), []);
  useRoomKeys(store, channel);
  // The entry flag (R6.5, R8.7) starts as soon as the room is shown, before the
  // Canvas has created its Lock_Target. PlayerRig clears it after the first frame
  // at the Spawn_Point, so Click_To_Continue cannot be clicked, and E cannot act,
  // while the Canvas is still starting (a click then would request a lock on no
  // element and be lost).
  useLayoutEffect(() => {
    channel.transitionPlaying.set(true);
  }, [channel]);
  return (
    <div className="game" data-testid="game">
      {/* Observation-only: journeys read data-camera and never set it. */}
      <div className="layer layer-canvas" data-testid="layer-canvas" data-camera={JSON.stringify(pose)}>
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
            </>
          }
          onLockTarget={port.setTarget}
          onPose={onPose}
        />
      </div>
      <div className="layer layer-effects" data-testid="layer-effects" />
      <div className="layer layer-hud" data-testid="layer-hud">
        <Hud store={store} channel={channel} />
      </div>
      <div className="layer layer-overlay" data-testid="layer-overlay">
        <OverlayLayer store={store} channel={channel} />
      </div>
      <div className="layer layer-top" data-testid="layer-top">
        <TopLayer store={store} channel={channel} />
      </div>
      <DomPorts channel={channel} port={port} />
    </div>
  );
}
