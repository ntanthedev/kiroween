// R3F controller enacting Case #02's five psychological cyber-intrusion scares
// (`C2_SCARE_01`..`C2_SCARE_05`, design §3 & §4, R1.4, R3.4-R3.6, R9.1-R9.11, DD-6, DD-7).
// Advances each active scare's virtual clock via `advanceScareClock(..., paused)` so
// `<PauseMenu />` freezes tracks cleanly, publishes `case02ScareSignals` + `case02ScareElapsed`
// for `Case02PresentScene`, `MargaretStudyRoom`, and C2A props, and renders the zero-light
// `C2_SCARE_03` bay sash shudder glint and `C2_SCARE_04` wet bay-glass chair silhouette.

import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { Group, Mesh, MeshBasicMaterial } from 'three';
import {
  getCase02LifecyclePhase,
  getCase02Preferences,
  getCase02RunId,
  type Case02State,
  type Case02Store,
} from '../../engine/case02';
import { useWorld } from '../hooks';
import { CASE02_BAY_WINDOW, CASE02_ROOM_BOUNDS } from './case02Layout';
import { useCase02Selector } from './Case02PresentScene';
import {
  advanceScareClock,
  case02ScarePlan,
  case02ScareSignals,
  case02ScareTracks,
  createCase02ScarePlayback,
  DEFAULT_CASE02_SCARE_SIGNALS,
  resetCase02ScareSignals,
  sampleCase02Track,
  type Case02RoomScareId,
  type Case02ScareTrack,
} from './case02ScarePlayback';
import { NOOP_CASE02_WORLD_SOUND, type Case02WorldSound } from './sound';

const noRaycast = (): void => undefined;
const selectReduceEffects = (state: Case02State): boolean => getCase02Preferences(state).reduceEffects;

export type Case02ScareElapsedSnapshot = {
  scare01ElapsedMs: number | null;
  scare02ElapsedMs: number | null;
  scare03ElapsedMs: number | null;
  scare04ElapsedMs: number | null;
  scare05ElapsedMs: number | null;
};

/** Shared mutable per-scare elapsed milliseconds read each frame by C2A parametric 3D props. */
export const case02ScareElapsed: Case02ScareElapsedSnapshot = {
  scare01ElapsedMs: null,
  scare02ElapsedMs: null,
  scare03ElapsedMs: null,
  scare04ElapsedMs: null,
  scare05ElapsedMs: null,
};

export function resetCase02ScareElapsed(): void {
  case02ScareElapsed.scare01ElapsedMs = null;
  case02ScareElapsed.scare02ElapsedMs = null;
  case02ScareElapsed.scare03ElapsedMs = null;
  case02ScareElapsed.scare04ElapsedMs = null;
  case02ScareElapsed.scare05ElapsedMs = null;
}

type RunningTrack = {
  scare: Case02RoomScareId;
  elapsedMs: number;
};

type ActiveTrackMap = Partial<Record<Case02ScareTrack, RunningTrack>>;

export type Case02ScaresProps = {
  readonly case02Store: Case02Store;
  readonly sound?: Case02WorldSound;
  readonly onScarePlayed?: ((scare: Case02RoomScareId) => void) | undefined;
};

export function Case02Scares({
  case02Store,
  sound = NOOP_CASE02_WORLD_SOUND,
  onScarePlayed,
}: Case02ScaresProps) {
  const { channel } = useWorld();
  const reduceEffects = useCase02Selector(case02Store, selectReduceEffects);
  const reduceRef = useRef(reduceEffects);
  const activeRef = useRef<ActiveTrackMap>({});

  const silhouetteGroupRef = useRef<Group>(null);
  const silhouetteBackMatRef = useRef<MeshBasicMaterial>(null);
  const silhouetteSeatMatRef = useRef<MeshBasicMaterial>(null);
  const windowArcGlintMatRef = useRef<MeshBasicMaterial>(null);
  const sashBarRef = useRef<Mesh>(null);
  const sashBarMatRef = useRef<MeshBasicMaterial>(null);

  useEffect(() => {
    reduceRef.current = reduceEffects;
  }, [reduceEffects]);

  useEffect(() => {
    const runId = getCase02RunId(case02Store.getState());
    if (case02ScareSignals.runId !== runId) {
      resetCase02ScareSignals(runId);
      resetCase02ScareElapsed();
    }

    const playback = createCase02ScarePlayback({
      currentRunId: () => getCase02RunId(case02Store.getState()),
      scheduler: {
        set: (cb, delayMs) => window.setTimeout(cb, delayMs),
        clear: (handle) => window.clearTimeout(handle as number),
      },
      sound,
      start: (scare) => {
        for (const track of case02ScareTracks(scare)) {
          activeRef.current[track] = { scare, elapsedMs: 0 };
        }
        switch (scare) {
          case 'C2_SCARE_01':
            case02ScareElapsed.scare01ElapsedMs = 0;
            break;
          case 'C2_SCARE_02':
            case02ScareElapsed.scare02ElapsedMs = 0;
            break;
          case 'C2_SCARE_03':
            case02ScareElapsed.scare03ElapsedMs = 0;
            break;
          case 'C2_SCARE_04':
            case02ScareElapsed.scare04ElapsedMs = 0;
            break;
          case 'C2_SCARE_05':
            case02ScareElapsed.scare05ElapsedMs = 0;
            break;
        }
      },
      onScarePlayed,
    });

    const stopAll = (preservePersistentSignals: boolean): void => {
      playback.cancel();
      if (preservePersistentSignals) {
        if (activeRef.current.webcamLed !== undefined) {
          case02ScareSignals.webcamLed = 0.45;
          case02ScareElapsed.scare01ElapsedMs = 2000;
        }
        if (activeRef.current.bankersDip !== undefined) {
          case02ScareSignals.bankersMultiplier = 0.85;
          case02ScareElapsed.scare02ElapsedMs = 2000;
        }
        if (activeRef.current.yarnSnap !== undefined) {
          case02ScareSignals.yarnSnap = 1.0;
          case02ScareElapsed.scare05ElapsedMs = 2000;
        }
        case02ScareSignals.windowSash = 0;
        case02ScareSignals.transformerArc = 0;
        case02ScareSignals.chairSilhouette = 0;
        case02ScareElapsed.scare03ElapsedMs = null;
        case02ScareElapsed.scare04ElapsedMs = null;
      } else {
        resetCase02ScareSignals(getCase02RunId(case02Store.getState()));
        resetCase02ScareElapsed();
      }
      activeRef.current = {};
    };

    const unsubEvents = case02Store.subscribeEvents((event) => {
      playback.handle(event, reduceRef.current);
    });
    const unsubStore = case02Store.subscribe(() => {
      const phase = getCase02LifecyclePhase(case02Store.getState());
      if (phase !== 'ACT1' && phase !== 'ACT2') {
        stopAll(true);
      }
    });
    const unsubReset = channel.onRunReset(() => {
      stopAll(false);
    });

    return () => {
      unsubEvents();
      unsubStore();
      unsubReset();
      stopAll(true);
    };
  }, [case02Store, channel, sound, onScarePlayed]);

  useFrame((_, delta) => {
    const paused = channel.presentationContract.getPauseOpen();
    const reduce = reduceRef.current;

    const sampleRunning = (track: Case02ScareTrack, fallback: number): number => {
      const running = activeRef.current[track];
      if (running === undefined) return fallback;
      running.elapsedMs = advanceScareClock(running.elapsedMs, delta, paused);
      const keys = case02ScarePlan(running.scare, reduce)?.tracks[track];
      return keys === undefined ? fallback : sampleCase02Track(keys, running.elapsedMs);
    };

    case02ScareSignals.webcamLed = sampleRunning('webcamLed', case02ScareSignals.webcamLed);
    case02ScareSignals.bankersMultiplier = sampleRunning(
      'bankersDip',
      case02ScareSignals.bankersMultiplier,
    );
    case02ScareSignals.windowSash = sampleRunning(
      'windowSash',
      DEFAULT_CASE02_SCARE_SIGNALS.windowSash,
    );
    case02ScareSignals.transformerArc = sampleRunning(
      'transformerArc',
      DEFAULT_CASE02_SCARE_SIGNALS.transformerArc,
    );
    case02ScareSignals.chairSilhouette = sampleRunning(
      'chairSilhouette',
      DEFAULT_CASE02_SCARE_SIGNALS.chairSilhouette,
    );
    case02ScareSignals.yarnSnap = sampleRunning('yarnSnap', case02ScareSignals.yarnSnap);

    // Publish exact virtual elapsed milliseconds for C2A 3D props
    if (activeRef.current.webcamLed !== undefined) {
      case02ScareElapsed.scare01ElapsedMs = activeRef.current.webcamLed.elapsedMs;
    }
    if (activeRef.current.bankersDip !== undefined) {
      case02ScareElapsed.scare02ElapsedMs = activeRef.current.bankersDip.elapsedMs;
    }
    case02ScareElapsed.scare03ElapsedMs =
      activeRef.current.windowSash !== undefined ? activeRef.current.windowSash.elapsedMs : null;
    case02ScareElapsed.scare04ElapsedMs =
      activeRef.current.transformerArc !== undefined
        ? activeRef.current.transformerArc.elapsedMs
        : null;
    if (activeRef.current.yarnSnap !== undefined) {
      case02ScareElapsed.scare05ElapsedMs = activeRef.current.yarnSnap.elapsedMs;
    }

    const sil = case02ScareSignals.chairSilhouette;
    const arc = case02ScareSignals.transformerArc;
    const sash = case02ScareSignals.windowSash;

    if (silhouetteGroupRef.current !== null) {
      silhouetteGroupRef.current.visible = sil > 0.001 || arc > 0.001;
    }
    if (silhouetteBackMatRef.current !== null) {
      silhouetteBackMatRef.current.opacity = sil * 0.72;
    }
    if (silhouetteSeatMatRef.current !== null) {
      silhouetteSeatMatRef.current.opacity = sil * 0.58;
    }
    if (windowArcGlintMatRef.current !== null) {
      windowArcGlintMatRef.current.opacity = arc * 0.52;
    }
    if (sashBarRef.current !== null) {
      sashBarRef.current.visible = sash > 0.001;
      const jitter = reduce ? 0 : Math.sin((case02ScareElapsed.scare03ElapsedMs ?? 0) * 0.065) * 0.006 * sash;
      sashBarRef.current.position.y = CASE02_BAY_WINDOW.y + jitter;
    }
    if (sashBarMatRef.current !== null) {
      sashBarMatRef.current.opacity = sash * 0.34;
    }
  });

  const glassZ = CASE02_ROOM_BOUNDS.minZ - CASE02_BAY_WINDOW.recessDepth + 0.065;

  return (
    <group name="case02-scares">
      {/* Zero-light C2_SCARE_03 storm-sash rattle draft bar */}
      <mesh
        ref={sashBarRef}
        name="case02-scare03-window-sash"
        position={[CASE02_BAY_WINDOW.x, CASE02_BAY_WINDOW.y, CASE02_ROOM_BOUNDS.minZ - 0.22]}
        visible={false}
        raycast={noRaycast}
      >
        <planeGeometry args={[CASE02_BAY_WINDOW.width - 0.16, 0.022]} />
        <meshBasicMaterial
          ref={sashBarMatRef}
          color="#b7d2f0"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>

      {/* Zero-light C2_SCARE_04 wet bay-glass chair reflection silhouette & cyan sill glint (DD-6) */}
      <group ref={silhouetteGroupRef} name="case02-scare04-chair-silhouette" visible={false}>
        <mesh position={[0.18, 1.52, glassZ]} raycast={noRaycast}>
          <planeGeometry args={[0.42, 0.56]} />
          <meshBasicMaterial
            ref={silhouetteBackMatRef}
            color="#070a11"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0.18, 1.18, glassZ + 0.002]} raycast={noRaycast}>
          <planeGeometry args={[0.48, 0.16]} />
          <meshBasicMaterial
            ref={silhouetteSeatMatRef}
            color="#0b101a"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
        <mesh
          position={[
            CASE02_BAY_WINDOW.x,
            CASE02_BAY_WINDOW.y - CASE02_BAY_WINDOW.height / 2 + 0.025,
            CASE02_ROOM_BOUNDS.minZ + 0.03,
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[CASE02_BAY_WINDOW.width, 0.035]} />
          <meshBasicMaterial
            ref={windowArcGlintMatRef}
            color="#c9f2ff"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
