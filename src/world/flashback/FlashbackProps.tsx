// The Flashback_State props (design "src/world/flashback", DD-17, R7.2, R9.3):
// the chair in front of the Desk, the intact passbook, the phone beside the
// hand (wrapped in `PhoneVibration` so it buzzes on text-message arrivals while
// the desk, passbook and laptop stay still), the laptop screen, heavy rain and
// the swaying curtain. Mounted by `FlashbackDirector` from the rewind `switch`
// step on. React Three Fiber components are not rendered in jsdom (no WebGL):
// the rules live in flashbackBlocks.ts and phoneVibrationMath.ts.
import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { InstancedMesh, Object3D, type Group } from 'three';
import type { PresentationClock } from '../../presentation/controller';
import { FlashbackArtPhone, FlashbackArtProps } from '../art/FlashbackArtProps';
import {
  curtainAngle,
  flashbackSceneFor,
  rainStreakSeed,
  type CurtainParams,
  type FlashbackBlock,
  type RainParams,
} from './flashbackBlocks';
import { PhoneVibration } from './PhoneVibration';
import type { RoomLook } from './roomLook';

function Blocks({ blocks }: { blocks: readonly FlashbackBlock[] }) {
  return (
    <>
      {blocks.map((block) => (
        <mesh
          key={block.id}
          name={block.id}
          position={[...block.position]}
          rotation={block.rotation === undefined ? undefined : [...block.rotation]}
        >
          <boxGeometry args={[...block.size]} />
          <meshLambertMaterial
            color={block.color}
            emissive={block.emissive ?? '#000000'}
            emissiveIntensity={block.emissiveIntensity ?? 0}
          />
        </mesh>
      ))}
    </>
  );
}

function Curtain({ curtain }: { curtain: CurtainParams }) {
  const group = useRef<Group>(null);
  useFrame((state) => {
    if (group.current !== null) group.current.rotation.x = curtainAngle(state.clock.elapsedTime, curtain);
  });
  return (
    <group ref={group} name="fb-curtain" position={[...curtain.anchor]}>
      <mesh position={[0, -curtain.size[1] / 2, 0]}>
        <boxGeometry args={[...curtain.size]} />
        <meshLambertMaterial color={curtain.color} />
      </mesh>
    </group>
  );
}

function Rain({ rain }: { rain: RainParams }) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const seeds = useMemo(() => Array.from({ length: rain.streaks }, (_, i) => rainStreakSeed(i, rain.area)), [rain]);
  const height = rain.area.maxY - rain.area.minY;

  const place = (elapsedS: number) => {
    const instanced = mesh.current;
    if (instanced === null) return;
    seeds.forEach((seed, index) => {
      const travelled = (elapsedS * rain.fallSpeed) / height + seed.phase;
      const fall = (travelled - Math.floor(travelled)) * height;
      dummy.position.set(seed.x, rain.area.maxY - fall, seed.z);
      dummy.updateMatrix();
      instanced.setMatrixAt(index, dummy.matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
  };

  useEffect(() => place(0));
  useFrame((state) => place(state.clock.elapsedTime));

  return (
    <instancedMesh ref={mesh} name="fb-rain" args={[undefined, undefined, rain.streaks]} frustumCulled={false}>
      <boxGeometry args={[rain.streakWidth, rain.streakLength, rain.streakWidth]} />
      <meshBasicMaterial color={rain.color} transparent opacity={rain.opacity} />
    </instancedMesh>
  );
}

const isPhoneBlock = (block: FlashbackBlock): boolean => block.id.startsWith('fb-phone-');

export type FlashbackPropsProps = {
  look: RoomLook;
  presentationClock?: PresentationClock;
};

/** The Flashback_State props for a `RoomLook`. Renders the same intact room in every Beat and the Consequence. */
export function FlashbackProps({ look, presentationClock }: FlashbackPropsProps) {
  const scene = flashbackSceneFor(look);
  const staticBlocks = scene.blocks.filter((block) => !isPhoneBlock(block));
  const phoneBlocks = scene.blocks.filter(isPhoneBlock);

  return (
    <group name="flashback-props">
      <Blocks blocks={staticBlocks} />
      <PhoneVibration presentationClock={presentationClock}>
        <Blocks blocks={phoneBlocks} />
        <FlashbackArtPhone look={look} />
      </PhoneVibration>
      <FlashbackArtProps look={look} phone="external" />
      <Curtain curtain={scene.curtain} />
      {scene.rain === null ? null : <Rain rain={scene.rain} />}
    </group>
  );
}
