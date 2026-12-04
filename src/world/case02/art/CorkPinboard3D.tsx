// West Wall 3D Catenary-Yarn Cork Pinboard (`OBJ_06` at `[-3.72, 1.52, -0.50]`, `C2-A10`, R5.7):
// - Carved honey-oak frame, `linenCorkPinboardTexture` backing, 6 progressive index-card planes (`E1`-`E6`)
// - LatheGeometry brass pushpins & actual 3D sagged catenary `TubeGeometry` red/amber/teal yarn links
// - Dedicated tension-snapped recoiling yarn segment reacting to `C2_SCARE_05` (`snappedYarnHalves`)
import '@react-three/fiber';
import { useMemo } from 'react';
import { CatmullRomCurve3, LatheGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { CASE02_OBJ_ANCHORS } from '../case02Layout';
import { honeyOakAlbedoTexture, linenCorkPinboardTexture } from '../case02Textures';
import {
  catenaryYarnPoints,
  noRaycast,
  snappedYarnHalves,
  type Vec3Tuple,
} from './case02ArtMath';

export type Case02EvidenceCardId = 'E1' | 'E2' | 'E3' | 'E4' | 'E5' | 'E6';
export type Case02HypothesisStripId = 'H1' | 'H2' | 'H3';

type PinCardSpec = {
  readonly id: Case02EvidenceCardId;
  readonly dy: number;
  readonly dz: number;
  readonly tiltRad: number;
  readonly accentColor: string;
};

const CARD_SPECS: readonly PinCardSpec[] = [
  { id: 'E1', dy: 0.21, dz: -0.36, tiltRad: -0.05, accentColor: '#b83238' },
  { id: 'E2', dy: -0.14, dz: -0.34, tiltRad: 0.04, accentColor: '#b83238' },
  { id: 'E3', dy: 0.21, dz: -0.02, tiltRad: 0.03, accentColor: '#c98a2e' },
  { id: 'E4', dy: -0.14, dz: 0.02, tiltRad: -0.04, accentColor: '#c98a2e' },
  { id: 'E5', dy: 0.21, dz: 0.34, tiltRad: -0.03, accentColor: '#2f8f83' },
  { id: 'E6', dy: -0.14, dz: 0.36, tiltRad: 0.05, accentColor: '#2f8f83' },
];

let cachedPushpinGeo: LatheGeometry | null = null;

/** Turned brass pushpin tack (`LatheGeometry`, 10 segments). */
export function getPushpinGeometry(): LatheGeometry {
  if (cachedPushpinGeo !== null) return cachedPushpinGeo;
  const pts = [
    new Vector2(0, 0),
    new Vector2(0.002, 0.006),
    new Vector2(0.0085, 0.008),
    new Vector2(0.0085, 0.012),
    new Vector2(0.0045, 0.015),
    new Vector2(0.0095, 0.019),
    new Vector2(0, 0.021),
  ];
  const geo = new LatheGeometry(pts, 10);
  geo.rotateZ(-Math.PI / 2); // point along -X into cork, head facing +X
  cachedPushpinGeo = geo;
  return geo;
}

/** Builds a 3D `TubeGeometry` from an ordered polyline of `[x, y, z]` points. */
export function buildYarnTubeGeometry(points: readonly Vec3Tuple[]): TubeGeometry {
  const vecs = points.map(([x, y, z]) => new Vector3(x, y, z));
  const curve = new CatmullRomCurve3(vecs);
  return new TubeGeometry(curve, 12, 0.0022, 5, false);
}

const DEFAULT_EVIDENCE: readonly Case02EvidenceCardId[] = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6'];
const DEFAULT_SOLVED: readonly Case02HypothesisStripId[] = [];

export type CorkPinboard3DProps = {
  readonly collectedEvidenceIds?: readonly Case02EvidenceCardId[];
  readonly solvedHypothesisIds?: readonly Case02HypothesisStripId[];
  readonly yarnSnapped?: boolean;
};

export function CorkPinboard3D({
  collectedEvidenceIds = DEFAULT_EVIDENCE,
  solvedHypothesisIds = DEFAULT_SOLVED,
  yarnSnapped = false,
}: CorkPinboard3DProps) {
  const corkTex = linenCorkPinboardTexture();
  const oakTex = honeyOakAlbedoTexture();
  const pinGeo = getPushpinGeometry();
  const obj06 = CASE02_OBJ_ANCHORS.OBJ_06;

  const collected = useMemo(() => new Set(collectedEvidenceIds), [collectedEvidenceIds]);
  const solved = useMemo(() => new Set(solvedHypothesisIds), [solvedHypothesisIds]);

  const pinAt = (id: Case02EvidenceCardId): Vec3Tuple => {
    const spec = CARD_SPECS.find((c) => c.id === id)!;
    return [0.012, spec.dy + 0.048, spec.dz];
  };

  // Precompute sagged catenary yarn geometries & snapped H3 single-source bridge
  const yarnGeos = useMemo(() => {
    const h1 = buildYarnTubeGeometry(catenaryYarnPoints(pinAt('E1'), pinAt('E2'), 0.028, 10));
    const h2 = buildYarnTubeGeometry(catenaryYarnPoints(pinAt('E3'), pinAt('E4'), 0.028, 10));
    const h3 = buildYarnTubeGeometry(catenaryYarnPoints(pinAt('E5'), pinAt('E6'), 0.028, 10));

    // Echo-chamber single-source bridge across the two E6 article pins
    const artPinA: Vec3Tuple = [0.012, -0.06, 0.24];
    const artPinB: Vec3Tuple = [0.012, -0.06, 0.47];
    const intactEcho = buildYarnTubeGeometry(catenaryYarnPoints(artPinA, artPinB, 0.022, 8));
    const halves = snappedYarnHalves(artPinA, artPinB, 1.0, 6);
    const snapLeft = buildYarnTubeGeometry(halves.leftStrand);
    const snapRight = buildYarnTubeGeometry(halves.rightStrand);

    return { h1, h2, h3, intactEcho, snapLeft, snapRight, artPinA, artPinB };
  }, []);

  const showH1 = (collected.has('E1') && collected.has('E2')) || solved.has('H1');
  const showH2 = (collected.has('E3') && collected.has('E4')) || solved.has('H2');
  const showH3 = (collected.has('E5') && collected.has('E6')) || solved.has('H3');

  return (
    <group name="art-c2-cork-pinboard-obj06" position={[obj06.x, obj06.y, obj06.z]}>
      {/* Linen-Cork Backing Surface & Carved Oak Frame Molding */}
      <mesh position={[-0.004, 0, 0]} rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}>
        <planeGeometry args={[1.18, 0.82]} />
        <meshLambertMaterial map={corkTex} />
      </mesh>
      <mesh position={[-0.012, 0.435, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.036, 0.05, 1.28]} />
        <meshLambertMaterial map={oakTex} />
      </mesh>
      <mesh position={[-0.012, -0.435, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.036, 0.05, 1.28]} />
        <meshLambertMaterial map={oakTex} />
      </mesh>
      <mesh position={[-0.012, 0, -0.615]} raycast={noRaycast}>
        <boxGeometry args={[0.036, 0.92, 0.05]} />
        <meshLambertMaterial map={oakTex} />
      </mesh>
      <mesh position={[-0.012, 0, 0.615]} raycast={noRaycast}>
        <boxGeometry args={[0.036, 0.92, 0.05]} />
        <meshLambertMaterial map={oakTex} />
      </mesh>

      {/* 3 Hypothesis Column Header Strips (`H1`, `H2`, `H3` — glyph-free color bands) */}
      {(
        [
          [-0.35, '#b83238'],
          [0, '#c98a2e'],
          [0.35, '#2f8f83'],
        ] as const
      ).map(([hz, col], idx) => (
        <mesh key={idx} position={[0.004, 0.34, hz]} rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.24, 0.036]} />
          <meshLambertMaterial color={col} />
        </mesh>
      ))}

      {/* 6 Progressive Evidence Index Cards (`E1`-`E6`) & Turned Brass Pushpins */}
      {CARD_SPECS.map((spec) =>
        collected.has(spec.id) ? (
          <group key={spec.id} position={[0.005, spec.dy, spec.dz]} rotation={[spec.tiltRad, 0, 0]}>
            <mesh rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}>
              <planeGeometry args={[0.21, 0.13]} />
              <meshLambertMaterial color="#f2ead8" />
            </mesh>
            <mesh position={[0.001, 0.048, 0]} rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}>
              <planeGeometry args={[0.19, 0.018]} />
              <meshLambertMaterial color={spec.accentColor} />
            </mesh>
            <mesh geometry={pinGeo} position={[0.004, 0.048, 0]} raycast={noRaycast}>
              <meshLambertMaterial color="#dfc06e" />
            </mesh>
          </group>
        ) : null,
      )}

      {/* Actual 3D Sagged Catenary `TubeGeometry` Yarn Threads (`R5.7`) */}
      {showH1 ? (
        <mesh name="art-c2-yarn-h1" geometry={yarnGeos.h1} raycast={noRaycast}>
          <meshLambertMaterial color="#b83238" />
        </mesh>
      ) : null}
      {showH2 ? (
        <mesh name="art-c2-yarn-h2" geometry={yarnGeos.h2} raycast={noRaycast}>
          <meshLambertMaterial color="#c98a2e" />
        </mesh>
      ) : null}
      {showH3 ? (
        <mesh name="art-c2-yarn-h3" geometry={yarnGeos.h3} raycast={noRaycast}>
          <meshLambertMaterial color="#2f8f83" />
        </mesh>
      ) : null}

      {/* Dual-Article Single-Source Yarn Bridge: Intact vs Tension-Snapped on `C2_SCARE_05` */}
      {collected.has('E6') ? (
        <>
          <mesh geometry={pinGeo} position={[yarnGeos.artPinA[0], yarnGeos.artPinA[1], yarnGeos.artPinA[2]]} raycast={noRaycast}>
            <meshLambertMaterial color="#dfc06e" />
          </mesh>
          <mesh geometry={pinGeo} position={[yarnGeos.artPinB[0], yarnGeos.artPinB[1], yarnGeos.artPinB[2]]} raycast={noRaycast}>
            <meshLambertMaterial color="#dfc06e" />
          </mesh>
          {yarnSnapped ? (
            <>
              <mesh name="art-c2-yarn-snapped-left" geometry={yarnGeos.snapLeft} raycast={noRaycast}>
                <meshLambertMaterial color="#d94848" />
              </mesh>
              <mesh name="art-c2-yarn-snapped-right" geometry={yarnGeos.snapRight} raycast={noRaycast}>
                <meshLambertMaterial color="#d94848" />
              </mesh>
            </>
          ) : (
            <mesh name="art-c2-yarn-echo-intact" geometry={yarnGeos.intactEcho} raycast={noRaycast}>
              <meshLambertMaterial color="#2f8f83" />
            </mesh>
          )}
        </>
      ) : null}
    </group>
  );
}
