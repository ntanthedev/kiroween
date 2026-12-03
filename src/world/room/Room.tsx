// The Room and the Present-state dressing (design "Room blockout", "PresentProps", DD-13).
// Rendered inside the one <Canvas>. React Three Fiber components are not
// rendered in jsdom (no WebGL): the rules live in roomBlocks.ts and
// layout.ts, and the rendering is proven by the journeys.
import '@react-three/fiber';
import type { Block } from './roomBlocks';
import { PRESENT_BLOCKS, ROOM_BLOCKS } from './roomBlocks';

function Blocks({ blocks }: { blocks: readonly Block[] }) {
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
          <meshStandardMaterial color={block.color} roughness={0.9} />
        </mesh>
      ))}
    </>
  );
}

/** The shared Room geometry: walls, floor, ceiling, the door and the Desk. */
export function Room() {
  return (
    <group name="room">
      <Blocks blocks={ROOM_BLOCKS} />
    </group>
  );
}

export type PresentPropsProps = {
  /** false hides the whole dressing group, its lights included. */
  visible: boolean;
  /** 'dark' turns the Present lights out. */
  lighting: 'present' | 'dark';
};

/**
 * The Present-state dressing (23:40): cold blue-grey lights bright enough to
 * read the Desk, the toppled chair, and the torn passbook and notebook on the
 * Desk. The rest of the dressing (red laptop text, face-down phone, rain)
 * arrives in IR-M2 task 9.1. Reused by rewind-and-debrief (DD-13).
 */
export function PresentProps({ visible, lighting }: PresentPropsProps) {
  const lit = lighting === 'present';
  return (
    <group name="present-props" visible={visible}>
      <ambientLight color="#8fa6c9" intensity={lit ? 1.6 : 0} />
      <pointLight position={[-1.1, 2.2, 0.2]} color="#b6ccff" intensity={lit ? 40 : 0} distance={9} decay={2} />
      <Blocks blocks={PRESENT_BLOCKS} />
    </group>
  );
}
