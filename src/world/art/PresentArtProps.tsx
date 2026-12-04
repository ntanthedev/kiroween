// Detailed 23:40 Present-state hero props & aftermath dressing (mounted inside <PresentProps />).
// Keeps PRESENT_BLOCKS intact for roomBlocks.test.ts and layout.test.ts R7.3.
// Every mesh sets raycast={noRaycast} so pointer raycasting skips decorative geometry.
import '@react-three/fiber';
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { DoubleSide, Mesh, type MeshBasicMaterial, type Object3D } from 'three';
import { getCollectedClues, getSolvedCount, type ClueId, type EngineState } from '../../engine';
import { useEngineSelector, useWorld } from '../hooks';
import { CHAIR, DESK, OBJ_ANCHORS, ROOM_BOUNDS, SHELF_PARTS, TUBE_LIGHT } from '../room/layout';
import { PRESENT_BLOCKS } from '../room/roomBlocks';
import { LaptopScreenFace } from './LaptopScreenFace';
import { screenFollowFactor } from './laptopScreens';
import {
  coldPoolShadeTexture,
  contactCoreTexture,
  phoneGlowSpotTexture,
  withOffset,
} from './lightPools';
import {
  chairScuffDecalTexture,
  contactShadowTexture,
  tornPaperEdgeTexture,
  woodVeneerTexture,
} from './proceduralTextures';
import { TEA_CUP_AT } from './RoomArchitectureArt';

const noRaycast = (): void => undefined;
const toRad = (deg: number): number => (deg * Math.PI) / 180;

const DESK_TOP = DESK.box.maxY;
const PHONE_GLOW_BASE =
  PRESENT_BLOCKS.find((block) => block.id === 'phone-glow')?.emissiveIntensity ?? 1.55;

/**
 * Lengthened lit contact edge and soft shelf spot under the face-down phone (A-7).
 * Each material's opacity scales by `screenFollowFactor` of the `phone-glow` block
 * so the SCARE_05 light cut and Reduce-effects fade darken it cleanly (D-2).
 */
function PhoneEdgeGlow() {
  const { scene } = useThree();
  const blockRef = useRef<Object3D | undefined>(undefined);
  const sliverRef = useRef<MeshBasicMaterial>(null);
  const lipRef = useRef<MeshBasicMaterial>(null);
  const spotRef = useRef<MeshBasicMaterial>(null);
  const spotTex = phoneGlowSpotTexture();

  useFrame(() => {
    if (blockRef.current === undefined || blockRef.current.parent === null) {
      blockRef.current = scene.getObjectByName('phone-glow');
    }
    const target = blockRef.current;
    const targetMaterial = target instanceof Mesh ? target.material : undefined;
    const factor = screenFollowFactor(targetMaterial, PHONE_GLOW_BASE);
    if (sliverRef.current !== null) sliverRef.current.opacity = 0.62 * factor;
    if (lipRef.current !== null) lipRef.current.opacity = 0.78 * factor;
    if (spotRef.current !== null) spotRef.current.opacity = 0.34 * factor;
  });

  return (
    <>
      <mesh
        name="art-phone-contact-sliver"
        position={[-0.044, 0.0016, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.02, 0.16]} />
        <meshBasicMaterial
          ref={sliverRef}
          color="#a8c4ff"
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh
        name="art-phone-side-leak"
        position={[-0.0398, 0.0032, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.156, 0.0042]} />
        <meshBasicMaterial
          ref={lipRef}
          color="#bdd4ff"
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh
        name="art-phone-shelf-spot"
        position={[-0.058, 0.0014, 0.006]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.13, 0.21]} />
        <meshBasicMaterial
          ref={spotRef}
          map={spotTex}
          color="#7ca6ff"
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}

/**
 * Shared half-drunk ceramic/glass tea cup with amber tea surface & saucer,
 * placed beside the dried desk cup ring in both 23:40 Present and 23:15 Flashback.
 */
export function HalfDrunkTeaCup({
  position = [TEA_CUP_AT.x, TEA_CUP_AT.y, TEA_CUP_AT.z] as readonly [number, number, number],
}: {
  position?: readonly [number, number, number];
}) {
  const shadowTex = contactShadowTexture();
  return (
    <group name="art-half-drunk-tea-cup" position={[position[0], position[1], position[2]]}>
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <planeGeometry args={[0.14, 0.14]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      {/* Glazed cream-celadon ceramic saucer */}
      <mesh position={[0, 0.004, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.052, 0.036, 0.007, 18]} />
        <meshLambertMaterial color="#d4d0c2" />
      </mesh>
      <mesh position={[0, 0.0078, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <torusGeometry args={[0.048, 0.0035, 8, 20]} />
        <meshLambertMaterial color="#dedad0" />
      </mesh>
      {/* Porcelain tea cup body + recessed dark interior rim + amber tea surface (strictly FrontSide opaque PBR) */}
      <mesh position={[0, 0.033, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.031, 0.025, 0.052, 16]} />
        <meshLambertMaterial color="#dedad0" />
      </mesh>
      <mesh position={[0, 0.0592, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.028, 0.028, 0.0015, 16]} />
        <meshLambertMaterial color="#874617" />
      </mesh>
      <mesh position={[0, 0.0595, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <torusGeometry args={[0.0295, 0.0022, 8, 18]} />
        <meshLambertMaterial color="#e6e2d8" />
      </mesh>
      {/* Curved ear handle */}
      <mesh position={[0.033, 0.034, 0.006]} rotation={[0, toRad(-15), 0]} raycast={noRaycast}>
        <torusGeometry args={[0.013, 0.0032, 8, 14, Math.PI * 1.15]} />
        <meshLambertMaterial color="#dcd8cb" />
      </mesh>
    </group>
  );
}

const selectCollectedClues = (state: EngineState) => getCollectedClues(state);
const selectSolvedCount = (state: EngineState) => getSolvedCount(state);

const WALL_PHOTO_Y = OBJ_ANCHORS.OBJ_06.y;
const WALL_PHOTO_Z = OBJ_ANCHORS.OBJ_06.z;
const BOARD_SLIP_X = ROOM_BOUNDS.minX + 0.05;
const BOARD_THREAD_X = ROOM_BOUNDS.minX + 0.0516;
const BOARD_PIN_X = ROOM_BOUNDS.minX + 0.0526;

const PORTRAIT_PIN_AT = {
  y: WALL_PHOTO_Y + 0.122,
  z: WALL_PHOTO_Z - 0.1,
} as const;

const CASE_CARD_PIN_AT = {
  y: WALL_PHOTO_Y + 0.002,
  z: WALL_PHOTO_Z + 0.11,
} as const;

type PinboardSlipSpec = {
  readonly clueId: ClueId;
  readonly dy: number;
  readonly dz: number;
  readonly width: number;
  readonly height: number;
  readonly tiltRad: number;
  readonly paperColor: string;
  readonly accentColor: string;
};

const PINBOARD_SLIPS: readonly PinboardSlipSpec[] = [
  {
    clueId: 'CLUE_01',
    dy: 0.145,
    dz: -0.215,
    width: 0.088,
    height: 0.068,
    tiltRad: toRad(-4),
    paperColor: '#dfd4b8',
    accentColor: '#8a222b',
  },
  {
    clueId: 'CLUE_02',
    dy: -0.145,
    dz: -0.19,
    width: 0.09,
    height: 0.068,
    tiltRad: toRad(4.5),
    paperColor: '#e2d7b4',
    accentColor: '#b58d3d',
  },
  {
    clueId: 'CLUE_03',
    dy: 0.14,
    dz: 0.205,
    width: 0.082,
    height: 0.068,
    tiltRad: toRad(3.5),
    paperColor: '#e6d784',
    accentColor: '#9c7830',
  },
  {
    clueId: 'CLUE_04',
    dy: -0.145,
    dz: -0.02,
    width: 0.092,
    height: 0.068,
    tiltRad: toRad(-3.5),
    paperColor: '#d9cfba',
    accentColor: '#a83434',
  },
  {
    clueId: 'CLUE_05',
    dy: -0.005,
    dz: 0.21,
    width: 0.084,
    height: 0.068,
    tiltRad: toRad(-5),
    paperColor: '#ded5bf',
    accentColor: '#5c6b7a',
  },
  {
    clueId: 'CLUE_06',
    dy: -0.145,
    dz: 0.155,
    width: 0.088,
    height: 0.068,
    tiltRad: toRad(4),
    paperColor: '#dbd1b8',
    accentColor: '#3f5f75',
  },
  {
    clueId: 'CLUE_07',
    dy: -0.02,
    dz: -0.22,
    width: 0.084,
    height: 0.068,
    tiltRad: toRad(-3),
    paperColor: '#e1d6bc',
    accentColor: '#9e2b2b',
  },
];

function slipPinWorld(slip: PinboardSlipSpec): { readonly y: number; readonly z: number } {
  const py = slip.height * 0.36;
  return {
    y: WALL_PHOTO_Y + slip.dy + py * Math.cos(slip.tiltRad),
    z: WALL_PHOTO_Z + slip.dz + py * Math.sin(slip.tiltRad),
  };
}

const SLIP_BY_ID = new Map<ClueId, PinboardSlipSpec>(
  PINBOARD_SLIPS.map((slip) => [slip.clueId, slip]),
);

const CONCLUSION_THREAD_LINKS: readonly (readonly [number, ClueId, ClueId])[] = [
  [1, 'CLUE_01', 'CLUE_05'],
  [1, 'CLUE_05', 'CLUE_06'],
  [2, 'CLUE_03', 'CLUE_04'],
  [3, 'CLUE_02', 'CLUE_07'],
];

function PinboardThread({
  fromY,
  fromZ,
  toY,
  toZ,
  color = '#c43136',
}: {
  fromY: number;
  fromZ: number;
  toY: number;
  toZ: number;
  color?: string;
}) {
  const dy = toY - fromY;
  const dz = toZ - fromZ;
  const length = Math.hypot(dy, dz);
  if (length <= 0.001) return null;
  const angleX = Math.atan2(-dy, dz);
  return (
    <mesh
      position={[BOARD_THREAD_X, (fromY + toY) / 2, (fromZ + toZ) / 2]}
      rotation={[angleX, 0, 0]}
      raycast={noRaycast}
    >
      <boxGeometry args={[0.0022, 0.0024, length]} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

/**
 * Reactive 3D wall-pinboard dressing on OBJ_06: anchors Ms. Lan & Minh's photo
 * with red pushpins & a baseline case thread, then pins red-threaded evidence
 * slips and conclusion cross-threads as clues and conclusions are uncovered.
 */
function WallPinboardDressing() {
  const { store } = useWorld();
  const collectedClues = useEngineSelector(store, selectCollectedClues);
  const solvedCount = useEngineSelector(store, selectSolvedCount);
  const collectedSet = new Set<ClueId>(collectedClues);

  return (
    <group name="art-obj06-clue-pinboard">
      {/* Red pushpin anchoring the Ms. Lan & Minh family portrait */}
      <mesh
        position={[BOARD_PIN_X, PORTRAIT_PIN_AT.y, PORTRAIT_PIN_AT.z]}
        rotation={[0, 0, Math.PI / 2]}
        raycast={noRaycast}
      >
        <cylinderGeometry args={[0.0065, 0.008, 0.006, 10]} />
        <meshLambertMaterial color="#c43136" />
      </mesh>
      {/* Red pushpin + baseline thread to the existing pinned case index card */}
      <mesh
        position={[BOARD_PIN_X, CASE_CARD_PIN_AT.y, CASE_CARD_PIN_AT.z]}
        rotation={[0, 0, Math.PI / 2]}
        raycast={noRaycast}
      >
        <cylinderGeometry args={[0.0055, 0.0068, 0.0055, 10]} />
        <meshLambertMaterial color="#b92d31" />
      </mesh>
      <PinboardThread
        fromY={PORTRAIT_PIN_AT.y}
        fromZ={PORTRAIT_PIN_AT.z}
        toY={CASE_CARD_PIN_AT.y}
        toZ={CASE_CARD_PIN_AT.z}
        color="#a6292e"
      />

      {PINBOARD_SLIPS.filter((slip) => collectedSet.has(slip.clueId)).map((slip) => {
        const pin = slipPinWorld(slip);
        return (
          <group key={slip.clueId} name={`art-obj06-slip-${slip.clueId}`}>
            <group
              position={[BOARD_SLIP_X, WALL_PHOTO_Y + slip.dy, WALL_PHOTO_Z + slip.dz]}
              rotation={[slip.tiltRad, 0, 0]}
            >
              {/* Soft backing shadow */}
              <mesh
                position={[-0.0004, -0.002, 0.002]}
                rotation={[0, Math.PI / 2, 0]}
                raycast={noRaycast}
              >
                <planeGeometry args={[slip.width + 0.006, slip.height + 0.006]} />
                <meshBasicMaterial color="#0b0d10" transparent opacity={0.36} depthWrite={false} />
              </mesh>
              {/* Aged evidence paper slip */}
              <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}>
                <planeGeometry args={[slip.width, slip.height]} />
                <meshLambertMaterial color={slip.paperColor} />
              </mesh>
              {/* Category header band */}
              <mesh
                position={[0.0004, slip.height * 0.28, 0]}
                rotation={[0, Math.PI / 2, 0]}
                raycast={noRaycast}
              >
                <planeGeometry args={[slip.width * 0.84, 0.01]} />
                <meshLambertMaterial color={slip.accentColor} />
              </mesh>
              {/* Ruled ink lines */}
              <mesh
                position={[0.0004, 0.002, 0]}
                rotation={[0, Math.PI / 2, 0]}
                raycast={noRaycast}
              >
                <planeGeometry args={[slip.width * 0.78, 0.0045]} />
                <meshLambertMaterial color="#3c372f" />
              </mesh>
              <mesh
                position={[0.0004, -0.012, slip.width * 0.06]}
                rotation={[0, Math.PI / 2, 0]}
                raycast={noRaycast}
              >
                <planeGeometry args={[slip.width * 0.64, 0.0045]} />
                <meshLambertMaterial color="#4a443b" />
              </mesh>
              {/* 3D red pushpin head */}
              <mesh
                position={[0.0032, slip.height * 0.36, 0]}
                rotation={[0, 0, Math.PI / 2]}
                raycast={noRaycast}
              >
                <cylinderGeometry args={[0.0052, 0.0065, 0.0055, 10]} />
                <meshLambertMaterial color="#c9363b" />
              </mesh>
            </group>

            <PinboardThread
              fromY={PORTRAIT_PIN_AT.y}
              fromZ={PORTRAIT_PIN_AT.z}
              toY={pin.y}
              toZ={pin.z}
            />
          </group>
        );
      })}

      {CONCLUSION_THREAD_LINKS.map(([minSolved, fromId, toId]) => {
        if (solvedCount < minSolved || !collectedSet.has(fromId) || !collectedSet.has(toId)) {
          return null;
        }
        const fromSlip = SLIP_BY_ID.get(fromId);
        const toSlip = SLIP_BY_ID.get(toId);
        if (fromSlip === undefined || toSlip === undefined) return null;
        const fromPin = slipPinWorld(fromSlip);
        const toPin = slipPinWorld(toSlip);
        return (
          <PinboardThread
            key={`${fromId}-${toId}`}
            fromY={fromPin.y}
            fromZ={fromPin.z}
            toY={toPin.y}
            toZ={toPin.z}
            color="#df4247"
          />
        );
      })}
    </group>
  );
}

export function PresentArtProps() {
  const shadowTex = contactShadowTexture();
  const contactCoreTex = contactCoreTexture();
  const deskPoolShade = withOffset(coldPoolShadeTexture(), 0, -0.22);
  const tearTex = tornPaperEdgeTexture();
  const scuffTex = chairScuffDecalTexture();
  const woodTex = woodVeneerTexture();

  const deskW = DESK.box.maxX - DESK.box.minX;
  const deskD = DESK.box.maxZ - DESK.box.minZ;
  const deskCenterX = (DESK.box.minX + DESK.box.maxX) / 2;
  const deskCenterZ = (DESK.box.minZ + DESK.box.maxZ) / 2;

  const passbookAt = OBJ_ANCHORS.OBJ_01;
  const laptopAt = OBJ_ANCHORS.OBJ_04;
  const phoneAt = OBJ_ANCHORS.OBJ_05;
  const shelfTop = SHELF_PARTS[0].box.maxY;
  const phoneYaw = toRad(20);

  const laptopTilt = -0.26;
  const laptopBaseTop = DESK_TOP + 0.02;
  const laptopBackEdgeZ = laptopAt.z - 0.11;
  const screenUpY = Math.cos(laptopTilt);
  const screenUpZ = Math.sin(laptopTilt);

  // Scuff vector from near SE desk leg (-0.82, -0.52) toward CHAIR (-0.52, -0.12)
  const scuffMidX = (-0.82 + -0.52) / 2; // -0.67
  const scuffMidZ = (-0.52 + -0.12) / 2; // -0.32
  const scuffLen = Math.hypot(-0.52 - -0.82, -0.12 - -0.52); // 0.50 m
  const scuffAngle = Math.atan2(-0.52 - -0.82, -0.12 - -0.52);

  const chairYaw = toRad(CHAIR.facingDeg);

  return (
    <group name="present-art-props">
      {/* 1. Torn Red Passbook (OBJ_01): focused cold desk pool, arched wine-red halves, bright white paper core, notebook & sticky note */}
      <group name="art-torn-passbook">
        {/* Cold shade decal on desk top leaving a tight lit pool around the torn passbook (A-1, DD-1) */}
        <mesh
          name="art-desk-passbook-pool-shade"
          position={[deskCenterX, DESK_TOP + 0.0015, deskCenterZ]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[deskW - 0.01, deskD - 0.01]} />
          <meshBasicMaterial map={deskPoolShade} transparent opacity={0.62} depthWrite={false} />
        </mesh>

        {/* Left torn passbook half */}
        <group position={[passbookAt.x - 0.09, DESK_TOP, passbookAt.z + 0.02]} rotation={[0, toRad(12), 0]}>
          <mesh position={[0, 0.0022, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.19, 0.14]} />
            <meshBasicMaterial map={shadowTex} transparent opacity={0.68} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.0025, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.15, 0.105]} />
            <meshBasicMaterial map={contactCoreTex} transparent opacity={0.74} depthWrite={false} />
          </mesh>
          {/* Bowed wine-red cover (#8a222b) - outer slope & inner tear-side slope */}
          <mesh position={[-0.036, 0.0125, 0]} rotation={[0, 0, toRad(7.5)]} raycast={noRaycast}>
            <boxGeometry args={[0.074, 0.0045, 0.104]} />
            <meshLambertMaterial color="#8a222b" />
          </mesh>
          <mesh position={[0.034, 0.013, 0]} rotation={[0, 0, toRad(-6.5)]} raycast={noRaycast}>
            <boxGeometry args={[0.072, 0.0045, 0.104]} />
            <meshLambertMaterial color="#8a222b" />
          </mesh>
          {/* Subtle gold-foil emblem rule on cover (no text; pure Lambert) */}
          <mesh position={[-0.015, 0.0172, -0.018]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.068, 0.005]} />
            <meshLambertMaterial color="#c4a262" />
          </mesh>
          {/* Bright white fibrous paper core jutting from right (+X) torn edge (pure Lambert, brighter colour for A-1) */}
          <mesh position={[0.064, 0.0102, 0]} rotation={[0, 0, toRad(-11)]} raycast={noRaycast}>
            <boxGeometry args={[0.034, 0.0038, 0.094]} />
            <meshLambertMaterial color="#ffffff" />
          </mesh>
          <mesh
            position={[0.078, 0.0122, 0]}
            rotation={[-Math.PI / 2 + toRad(10), toRad(-10), -Math.PI / 2]}
            raycast={noRaycast}
          >
            <planeGeometry args={[0.104, 0.044]} />
            <meshLambertMaterial map={tearTex} color="#ffffff" transparent side={DoubleSide} depthWrite={false} />
          </mesh>
          <mesh
            position={[0.074, 0.0088, 0.004]}
            rotation={[-Math.PI / 2 - toRad(3), toRad(-4), -Math.PI / 2]}
            raycast={noRaycast}
          >
            <planeGeometry args={[0.098, 0.036]} />
            <meshLambertMaterial map={tearTex} color="#f0f5ff" transparent side={DoubleSide} depthWrite={false} />
          </mesh>
        </group>

        {/* Right torn passbook half */}
        <group position={[passbookAt.x + 0.07, DESK_TOP, passbookAt.z - 0.03]} rotation={[0, toRad(-25), 0]}>
          <mesh position={[0, 0.0022, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.19, 0.14]} />
            <meshBasicMaterial map={shadowTex} transparent opacity={0.68} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.0025, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.15, 0.105]} />
            <meshBasicMaterial map={contactCoreTex} transparent opacity={0.74} depthWrite={false} />
          </mesh>
          <mesh position={[-0.034, 0.013, 0]} rotation={[0, 0, toRad(6.5)]} raycast={noRaycast}>
            <boxGeometry args={[0.072, 0.0045, 0.104]} />
            <meshLambertMaterial color="#8a222b" />
          </mesh>
          <mesh position={[0.036, 0.0125, 0]} rotation={[0, 0, toRad(-7.5)]} raycast={noRaycast}>
            <boxGeometry args={[0.074, 0.0045, 0.104]} />
            <meshLambertMaterial color="#8a222b" />
          </mesh>
          {/* Matching bright white paper core jutting from left (-X) torn edge */}
          <mesh position={[-0.064, 0.0102, 0]} rotation={[0, 0, toRad(11)]} raycast={noRaycast}>
            <boxGeometry args={[0.034, 0.0038, 0.094]} />
            <meshLambertMaterial color="#ffffff" />
          </mesh>
          <mesh
            position={[-0.078, 0.0126, 0]}
            rotation={[-Math.PI / 2 + toRad(10), toRad(11), Math.PI / 2]}
            raycast={noRaycast}
          >
            <planeGeometry args={[0.104, 0.044]} />
            <meshLambertMaterial map={tearTex} color="#ffffff" transparent side={DoubleSide} depthWrite={false} />
          </mesh>
          <mesh
            position={[-0.074, 0.009, -0.004]}
            rotation={[-Math.PI / 2 - toRad(2), toRad(5), Math.PI / 2]}
            raycast={noRaycast}
          >
            <planeGeometry args={[0.098, 0.036]} />
            <meshLambertMaterial map={tearTex} color="#f0f5ff" transparent side={DoubleSide} depthWrite={false} />
          </mesh>
        </group>

        {/* Distinct textured handwritten notebook + lifted yellow sticky note corner */}
        <group position={[passbookAt.x - 0.02, DESK_TOP, passbookAt.z + 0.2]} rotation={[0, toRad(8), 0]}>
          <mesh position={[0, 0.0022, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.2, 0.25]} />
            <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
          </mesh>
          {/* Dark cloth spine binding */}
          <mesh position={[-0.068, 0.009, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.02, 0.018, 0.204]} />
            <meshLambertMaterial color="#232c34" />
          </mesh>
          {/* Mottled aged cover board */}
          <mesh position={[0.005, 0.0168, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.142, 0.003, 0.202]} />
            <meshLambertMaterial color="#b4a890" />
          </mesh>
          {/* Yellow sticky note adhered near top-right corner with lifted curl */}
          <group position={[0.048, 0.0186, -0.052]} rotation={[0, toRad(-14), 0]}>
            <mesh position={[-0.014, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
              <planeGeometry args={[0.034, 0.058]} />
              <meshLambertMaterial color="#e8d66b" />
            </mesh>
            <mesh
              position={[0.016, 0.0028, 0]}
              rotation={[0, 0, toRad(11)]}
              raycast={noRaycast}
            >
              <boxGeometry args={[0.03, 0.0014, 0.058]} />
              <meshLambertMaterial color="#efe07a" />
            </mesh>
          </group>
        </group>
      </group>

      {/* 2. Uncapped Ballpoint Pen + detached cap along chair shove vector (clear of OBJ_01 sightline) */}
      <group name="art-uncapped-pen">
        <group position={[-0.935, DESK_TOP + 0.0046, -0.735]} rotation={[0, toRad(-38), Math.PI / 2]}>
          {/* Glossy blue pen barrel */}
          <mesh raycast={noRaycast}>
            <cylinderGeometry args={[0.0042, 0.0042, 0.122, 10]} />
            <meshLambertMaterial color="#27569c" />
          </mesh>
          {/* Uncapped brass/steel cone + ballpoint nib */}
          <mesh position={[0, 0.068, 0]} raycast={noRaycast}>
            <coneGeometry args={[0.004, 0.015, 10]} />
            <meshLambertMaterial color="#bca671" emissive="#221a0d" emissiveIntensity={0.16} />
          </mesh>
          <mesh position={[0, -0.063, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0041, 0.0038, 0.006, 8]} />
            <meshLambertMaterial color="#1b3f78" />
          </mesh>
        </group>
        {/* Detached blue pen cap with clip */}
        <group position={[-0.872, DESK_TOP + 0.0052, -0.682]} rotation={[0, toRad(29), Math.PI / 2]}>
          <mesh raycast={noRaycast}>
            <cylinderGeometry args={[0.0052, 0.0048, 0.044, 10]} />
            <meshLambertMaterial color="#1f4987" />
          </mesh>
          <mesh position={[0.0058, -0.004, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.0022, 0.032, 0.0035]} />
            <meshLambertMaterial color="#1f4987" />
          </mesh>
        </group>
      </group>

      {/* 3. Toppled Wooden Chair (legs, cross-stretchers / giang ngang, slatted backrest) + Floor Drag Scuff */}
      <group name="art-toppled-chair-and-scuff">
        {/* Floor drag scuff decal from (-0.82, -0.52) -> (-0.52, -0.12), clear of x = -1.1 walk path */}
        <mesh
          name="art-chair-scuff-decal"
          position={[scuffMidX, 0.0028, scuffMidZ]}
          rotation={[-Math.PI / 2, 0, scuffAngle]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.22, scuffLen]} />
          <meshBasicMaterial map={scuffTex} color="#171412" transparent opacity={0.82} depthWrite={false} />
        </mesh>

        {/* Contact shadow + crisp contact cores under fallen chair (A-3) */}
        <mesh
          position={[CHAIR.x - 0.05, 0.0024, CHAIR.z - 0.04]}
          rotation={[-Math.PI / 2, 0, chairYaw]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.96, 0.72]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.65} depthWrite={false} />
        </mesh>
        <mesh
          name="art-chair-back-contact-core"
          position={[CHAIR.x + 0.24 * Math.cos(chairYaw), 0.0029, CHAIR.z - 0.24 * Math.sin(chairYaw)]}
          rotation={[-Math.PI / 2, 0, chairYaw]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.52, 0.48]} />
          <meshBasicMaterial map={contactCoreTex} transparent opacity={0.82} depthWrite={false} />
        </mesh>
        <mesh
          name="art-chair-seat-contact-core"
          position={[CHAIR.x, 0.0031, CHAIR.z]}
          rotation={[-Math.PI / 2, 0, chairYaw]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.16, 0.46]} />
          <meshBasicMaterial map={contactCoreTex} transparent opacity={0.86} depthWrite={false} />
        </mesh>

        {/* Detailed chair frame aligned with chair-seat at CHAIR:
            Under rotation [0, chairYaw, Math.PI / 2], local +X is world +Y (0..0.45 m),
            local -Y points toward chair-back (flat on floor at local X = -0.195),
            and local +Y points opposite chair-back where the 4 legs stick out! */}
        <group position={[CHAIR.x, 0.225, CHAIR.z]} rotation={[0, chairYaw, Math.PI / 2]}>
          {/* Wood-veneered seat face skin (facing local -Y toward the backrest) */}
          <mesh position={[0, -0.0265, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.446, 0.446]} />
            <meshLambertMaterial map={woodTex} color="#5a3e29" />
          </mesh>
          {/* Four wooden legs extending in local +Y (away from walk path; lower pair rests on floor at lx = -0.195) */}
          {(
            [
              [-0.195, -0.195],
              [0.195, -0.195],
              [-0.195, 0.195],
              [0.195, 0.195],
            ] as const
          ).map(([lx, lz], idx) => (
            <mesh key={idx} position={[lx, 0.23, lz]} raycast={noRaycast}>
              <boxGeometry args={[0.038, 0.42, 0.038]} />
              <meshLambertMaterial map={woodTex} color="#4d3422" />
            </mesh>
          ))}
          {/* Horizontal cross-stretchers (giang ngang) connecting all 4 legs */}
          <mesh position={[0, 0.25, -0.195]} raycast={noRaycast}>
            <boxGeometry args={[0.36, 0.024, 0.024]} />
            <meshLambertMaterial color="#452e1e" />
          </mesh>
          <mesh position={[0, 0.25, 0.195]} raycast={noRaycast}>
            <boxGeometry args={[0.36, 0.024, 0.024]} />
            <meshLambertMaterial color="#452e1e" />
          </mesh>
          <mesh position={[-0.195, 0.21, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.024, 0.024, 0.36]} />
            <meshLambertMaterial color="#452e1e" />
          </mesh>
          <mesh position={[0.195, 0.21, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.024, 0.024, 0.36]} />
            <meshLambertMaterial color="#452e1e" />
          </mesh>
          {/* Slatted backrest frame resting flat on the floor along chair-back (local X = -0.195, local -Y) */}
          <mesh position={[-0.195, -0.28, -0.2]} raycast={noRaycast}>
            <boxGeometry args={[0.042, 0.5, 0.038]} />
            <meshLambertMaterial map={woodTex} color="#4d3422" />
          </mesh>
          <mesh position={[-0.195, -0.28, 0.2]} raycast={noRaycast}>
            <boxGeometry args={[0.042, 0.5, 0.038]} />
            <meshLambertMaterial map={woodTex} color="#4d3422" />
          </mesh>
          {/* Top crest rail + 3 backrest slats */}
          <mesh position={[-0.195, -0.51, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.044, 0.056, 0.44]} />
            <meshLambertMaterial map={woodTex} color="#563a26" />
          </mesh>
          {([-0.1, 0, 0.1] as const).map((sz) => (
            <mesh key={sz} position={[-0.195, -0.27, sz]} raycast={noRaycast}>
              <boxGeometry args={[0.02, 0.42, 0.044]} />
              <meshLambertMaterial map={woodTex} color="#523724" />
            </mesh>
          ))}
        </group>
      </group>

      {/* 4. Half-Drunk Tea Cup on shared desk cup ring */}
      <HalfDrunkTeaCup />

      {/* 5. Detailed Laptop (OBJ_04): thin bezel, hinge, recessed keyboard + key grid, trailing power cord */}
      <group name="art-laptop">
        <mesh
          position={[laptopAt.x, DESK_TOP + 0.002, laptopAt.z]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.38, 0.28]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
        </mesh>
        {/* Recessed dark keyboard tray & chiclet keycap rows */}
        <mesh position={[laptopAt.x, laptopBaseTop + 0.0008, laptopAt.z - 0.018]} raycast={noRaycast}>
          <boxGeometry args={[0.286, 0.002, 0.115]} />
          <meshLambertMaterial color="#13151b" />
        </mesh>
        {([-0.044, -0.024, -0.004, 0.016, 0.034] as const).map((kz, rowIdx) => (
          <mesh
            key={rowIdx}
            position={[laptopAt.x, laptopBaseTop + 0.0026, laptopAt.z - 0.018 + kz]}
            raycast={noRaycast}
          >
            <boxGeometry args={[rowIdx === 4 ? 0.18 : 0.272, 0.0022, 0.013]} />
            <meshLambertMaterial color="#1f232c" />
          </mesh>
        ))}
        {/* Trackpad */}
        <mesh position={[laptopAt.x, laptopBaseTop + 0.001, laptopAt.z + 0.068]} raycast={noRaycast}>
          <boxGeometry args={[0.095, 0.0018, 0.056]} />
          <meshLambertMaterial color="#191c23" />
        </mesh>
        {/* Center barrel hinge */}
        <mesh
          position={[laptopAt.x, laptopBaseTop + 0.004, laptopBackEdgeZ + 0.006]}
          rotation={[0, 0, Math.PI / 2]}
          raycast={noRaycast}
        >
          <cylinderGeometry args={[0.007, 0.007, 0.23, 10]} />
          <meshLambertMaterial color="#16181f" />
        </mesh>
        {/* Thin outer screen bezel trim (top, left, right, bottom) + frozen Screen_Graphic (A-5) */}
        <group
          position={[
            laptopAt.x,
            laptopBaseTop + 0.11 * screenUpY,
            laptopBackEdgeZ + 0.11 * screenUpZ,
          ]}
          rotation={[laptopTilt, 0, 0]}
        >
          <mesh position={[0, 0.108, 0.0095]} raycast={noRaycast}>
            <boxGeometry args={[0.326, 0.01, 0.008]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          <mesh position={[0, -0.108, 0.0095]} raycast={noRaycast}>
            <boxGeometry args={[0.326, 0.012, 0.008]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          <mesh position={[-0.158, 0, 0.0095]} raycast={noRaycast}>
            <boxGeometry args={[0.01, 0.226, 0.008]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          <mesh position={[0.158, 0, 0.0095]} raycast={noRaycast}>
            <boxGeometry args={[0.01, 0.226, 0.008]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          {/* 2 mm in front of the laptop-line-* front face (+0.010), following laptop-screen brightness */}
          <LaptopScreenFace
            kind="redText"
            width={0.3}
            height={0.2}
            followBlock="laptop-screen"
            position={[0, 0, 0.012]}
          />
        </group>
        {/* Power cord trailing from left side of laptop off the back of the Desk */}
        <mesh position={[laptopAt.x - 0.168, DESK_TOP + 0.01, laptopAt.z - 0.05]} raycast={noRaycast}>
          <boxGeometry args={[0.018, 0.008, 0.01]} />
          <meshLambertMaterial color="#14161b" />
        </mesh>
        <mesh
          position={[laptopAt.x - 0.185, DESK_TOP + 0.0045, laptopAt.z - 0.2]}
          rotation={[Math.PI / 2, 0, toRad(-14)]}
          raycast={noRaycast}
        >
          <cylinderGeometry args={[0.0032, 0.0032, 0.31, 8]} />
          <meshLambertMaterial color="#15171d" />
        </mesh>
        <mesh position={[laptopAt.x - 0.22, DESK_TOP - 0.22, DESK.box.minZ - 0.008]} raycast={noRaycast}>
          <cylinderGeometry args={[0.0032, 0.0032, 0.45, 8]} />
          <meshLambertMaterial color="#15171d" />
        </mesh>
      </group>

      {/* 6. Face-Down Phone (OBJ_05): worn dark case masking 3 sides so ONLY one contact edge leaks a sliver of light */}
      <group
        name="art-facedown-phone"
        position={[phoneAt.x, shelfTop, phoneAt.z]}
        rotation={[0, phoneYaw, 0]}
      >
        {/* Worn matte protective case backplate + dual rear camera bump */}
        <mesh position={[0, 0.0148, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.077, 0.0025, 0.152]} />
          <meshLambertMaterial color="#191b22" />
        </mesh>
        <mesh position={[-0.019, 0.017, -0.05]} raycast={noRaycast}>
          <boxGeometry args={[0.026, 0.003, 0.036]} />
          <meshLambertMaterial color="#0f1116" />
        </mesh>
        {([-0.058, -0.042] as const).map((cz) => (
          <mesh key={cz} position={[-0.021, 0.0188, cz]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0055, 0.0055, 0.0018, 12]} />
            <meshLambertMaterial color="#152030" emissive="#221a0d" emissiveIntensity={0.16} />
          </mesh>
        ))}

        {/* 3-side case skirt (+X, +Z, -Z) sealing phone-glow [0.078, 0.002, 0.153] against the shelf,
            while -X (facing the Desk/Doorway) stays open so a thin sliver of light leaks from one edge! */}
        <mesh position={[0.0392, 0.0075, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.0032, 0.015, 0.156]} />
          <meshLambertMaterial color="#16181f" />
        </mesh>
        <mesh position={[0.001, 0.0075, 0.0768]} raycast={noRaycast}>
          <boxGeometry args={[0.079, 0.015, 0.0032]} />
          <meshLambertMaterial color="#16181f" />
        </mesh>
        <mesh position={[0.001, 0.0075, -0.0768]} raycast={noRaycast}>
          <boxGeometry args={[0.079, 0.015, 0.0032]} />
          <meshLambertMaterial color="#16181f" />
        </mesh>
        {/* Left (-X) raised case side leaving a 2.4mm gap + lengthened lit edge & subtle shelf spot (A-7, 0 extra lights) */}
        <mesh position={[-0.0382, 0.0092, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.0024, 0.0115, 0.152]} />
          <meshLambertMaterial color="#16181f" />
        </mesh>
        <PhoneEdgeGlow />
      </group>

      {/* 7. Ceiling Fluorescent Metal Trough + 2 Lamp-Holder End Caps */}
      <group name="art-fluorescent-fixture" position={[TUBE_LIGHT.x, TUBE_LIGHT.y, TUBE_LIGHT.z]}>
        {/* Enameled metal batten housing & reflector wings above ceiling-tube */}
        <mesh position={[0, 0.042, 0]} raycast={noRaycast}>
          <boxGeometry args={[1.08, 0.032, 0.145]} />
          <meshLambertMaterial color="#6e7782" />
        </mesh>
        <mesh position={[0, 0.024, -0.068]} rotation={[toRad(24), 0, 0]} raycast={noRaycast}>
          <boxGeometry args={[1.06, 0.006, 0.042]} />
          <meshLambertMaterial color="#96a0ac" />
        </mesh>
        <mesh position={[0, 0.024, 0.068]} rotation={[toRad(-24), 0, 0]} raycast={noRaycast}>
          <boxGeometry args={[1.06, 0.006, 0.042]} />
          <meshLambertMaterial color="#96a0ac" />
        </mesh>
        {/* Two molded lamp-holder end caps (tombstones) */}
        {([-0.516, 0.516] as const).map((ex) => (
          <mesh key={ex} position={[ex, 0.012, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.032, 0.062, 0.118]} />
            <meshLambertMaterial color="#373d46" />
          </mesh>
        ))}
        {/* Starter canister nub */}
        <mesh position={[0.32, 0.022, 0.062]} raycast={noRaycast}>
          <cylinderGeometry args={[0.01, 0.01, 0.024, 10]} />
          <meshLambertMaterial color="#c8c4b6" />
        </mesh>
      </group>

      {/* 8. Reactive 3D Wall-Pinboard Dressing on OBJ_06 */}
      <WallPinboardDressing />
    </group>
  );
}
