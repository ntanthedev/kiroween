// 64 Instanced Floating Dust Motes (`C2-A11`, R3.5, R5.8):
// - Single `THREE.InstancedMesh` (`1` draw call, `512` triangles total)
// - Weighted around the Study Desk Banker's Lamp, Bay Window, and Parlor / Penlight zones,
//   staying strictly outside the `x in [-1.40, -0.80]`, `z in [-1.35, 2.75]` walk strip (`Property 4`)
// - Freezes all per-frame drift (`0` matrix updates) whenever `pauseOpen || reduceEffects` is true
import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { InstancedMesh, type MeshBasicMaterial, Object3D } from 'three';
import { createCase02Prng } from '../case02Textures';
import { dustMoteOffset, noRaycast, type Vec3Tuple } from './case02ArtMath';

export const DUST_MOTE_COUNT = 64;

/** True when `(x, z)` (with `0.06 m` drift margin) overlaps the `CASE02_SPAWN_POINT -> OBJ_01` walk strip. */
function inWalkStripMargin(x: number, z: number): boolean {
  return x >= -1.46 && x <= -0.74 && z >= -1.41 && z <= 2.81;
}

/** Deterministic base anchor positions for all 64 dust motes, strictly outside the walk strip. */
export function buildDustMoteAnchors(): readonly Vec3Tuple[] {
  const rand = createCase02Prng(0xc211d057);
  const anchors: Vec3Tuple[] = [];
  let guard = 0;
  while (anchors.length < DUST_MOTE_COUNT && guard < 2000) {
    guard += 1;
    // Weight 50% near North Study Desk / Bay Window, 50% across Parlor & West Study
    const inNorthDeskZone = guard % 2 === 0;
    const x = inNorthDeskZone ? -1.4 + rand() * 2.2 : -3.4 + rand() * 6.6;
    const y = 0.55 + rand() * 1.95;
    const z = inNorthDeskZone ? -3.85 + rand() * 2.35 : -3.6 + rand() * 6.4;
    if (inWalkStripMargin(x, z)) continue;
    anchors.push([x, y, z]);
  }
  return anchors;
}

export type DustMotesInstancedProps = {
  readonly penlightActive?: boolean;
  readonly pauseOpen?: boolean;
  readonly reduceEffects?: boolean;
  readonly blackout?: boolean;
};

export function DustMotesInstanced({
  penlightActive = false,
  pauseOpen = false,
  reduceEffects = false,
  blackout = false,
}: DustMotesInstancedProps) {
  const anchors = useMemo(() => buildDustMoteAnchors(), []);
  const meshRef = useRef<InstancedMesh>(null);
  const matRef = useRef<MeshBasicMaterial>(null);
  const elapsedRef = useRef(0);
  const dummy = useMemo(() => new Object3D(), []);
  const frozen = pauseOpen || reduceEffects;

  // Populate initial static transforms on mount so reduced-effects/paused scenes show settled motes
  useEffect(() => {
    const inst = meshRef.current;
    if (inst === null) return;
    for (let i = 0; i < anchors.length; i += 1) {
      const [ax, ay, az] = anchors[i]!;
      dummy.position.set(ax, ay, az);
      dummy.scale.setScalar(0.75 + (i % 5) * 0.14);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [anchors, dummy]);

  useFrame((_, delta) => {
    if (matRef.current !== null) {
      matRef.current.opacity = blackout ? 0 : penlightActive ? 0.52 : 0.24;
    }
    if (frozen) return;

    elapsedRef.current += Math.min(delta, 0.05);
    const inst = meshRef.current;
    if (inst === null) return;

    for (let i = 0; i < anchors.length; i += 1) {
      const [ax, ay, az] = anchors[i]!;
      const [dx, dy, dz] = dustMoteOffset(i, elapsedRef.current, false);
      dummy.position.set(ax + dx, ay + dy, az + dz);
      dummy.scale.setScalar(0.75 + (i % 5) * 0.14);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      name="art-c2-dust-motes-instanced"
      args={[undefined, undefined, DUST_MOTE_COUNT]}
      raycast={noRaycast}
    >
      <octahedronGeometry args={[0.0045, 0]} />
      <meshBasicMaterial
        ref={matRef}
        color="#ffe8b8"
        transparent
        opacity={0.24}
        depthWrite={false}
      />
    </instancedMesh>
  );
}
