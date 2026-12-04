// Decorative 3D laptop Screen_Graphic plane that mirrors the brightness of its
// backing emissive block (`laptop-screen` or `fb-laptop-screen`) without writing
// to it, so the SCARE_05 light cut and Reduce-effects fade take the face dark (R5.7, DD-2).
import '@react-three/fiber';
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { Mesh, type MeshBasicMaterial, type Object3D } from 'three';
import { LAPTOP_SCREENS } from '../flashback/flashbackBlocks';
import { PRESENT_BLOCKS } from '../room/roomBlocks';
import { laptopScreenTexture, screenFollowFactor, type ScreenKind } from './laptopScreens';

const noRaycast = (): void => undefined;

export type FollowBlockId = 'laptop-screen' | 'fb-laptop-screen';

export type LaptopScreenFaceProps = {
  kind: ScreenKind;
  width: number;
  height: number;
  followBlock: FollowBlockId;
  position?: readonly [number, number, number];
  rotation?: readonly [number, number, number];
  name?: string;
};

const PRESENT_LAPTOP_BASE =
  PRESENT_BLOCKS.find((block) => block.id === 'laptop-screen')?.emissiveIntensity ?? 0.62;

function baseIntensityFor(followBlock: FollowBlockId, kind: ScreenKind): number {
  return followBlock === 'laptop-screen' ? PRESENT_LAPTOP_BASE : LAPTOP_SCREENS[kind].emissiveIntensity;
}

export function LaptopScreenFace({
  kind,
  width,
  height,
  followBlock,
  position = [0, 0, 0],
  rotation,
  name,
}: LaptopScreenFaceProps) {
  const { scene } = useThree();
  const matRef = useRef<MeshBasicMaterial>(null);
  const blockRef = useRef<Object3D | undefined>(undefined);
  const resolvedForRef = useRef<FollowBlockId | null>(null);

  const texture = laptopScreenTexture(kind, width / height);
  const base = baseIntensityFor(followBlock, kind);

  useFrame(() => {
    const mat = matRef.current;
    if (mat === null) return;

    if (
      blockRef.current === undefined ||
      resolvedForRef.current !== followBlock ||
      blockRef.current.parent === null
    ) {
      blockRef.current = scene.getObjectByName(followBlock);
      resolvedForRef.current = followBlock;
    }

    const target = blockRef.current;
    const targetMaterial = target instanceof Mesh ? target.material : undefined;
    const factor = screenFollowFactor(targetMaterial, base);
    mat.color.setRGB(factor, factor, factor);
  });

  return (
    <mesh
      name={name ?? `art-screen-face-${followBlock}`}
      position={[position[0], position[1], position[2]]}
      rotation={rotation === undefined ? undefined : [rotation[0], rotation[1], rotation[2]]}
      raycast={noRaycast}
    >
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial ref={matRef} map={texture} color="#000000" toneMapped={false} />
    </mesh>
  );
}
