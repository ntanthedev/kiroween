// Detailed 23:15 Flashback props (mounted inside <FlashbackProps />).
// Keeps flashbackBlocks.ts untouched for flashbackBlocks.test.ts and Seat_View clearance.
// Every mesh sets raycast={noRaycast} so pointer raycasting skips decorative geometry,
// and nothing added here moves or changes over time on its own (R1.6; 23:15 rain is J-5).
import '@react-three/fiber';
import { DESK, DESK_ANCHOR } from '../room/layout';
import { FLASHBACK_CHAIR, PHONE_AT } from '../flashback/flashbackBlocks';
import type { RoomLook } from '../flashback/roomLook';
import { LaptopScreenFace } from './LaptopScreenFace';
import { contactCoreTexture } from './lightPools';
import { HalfDrunkTeaCup } from './PresentArtProps';
import { contactShadowTexture, woodVeneerTexture } from './proceduralTextures';

const noRaycast = (): void => undefined;
const toRad = (deg: number): number => (deg * Math.PI) / 180;

const DESK_TOP = DESK.box.maxY;
const LAPTOP_X = -0.65;
const LAPTOP_BASE_Z = -1.01;
const SCREEN_TILT = -0.26;
const PASSBOOK_AT = { x: DESK_ANCHOR.x + 0.17, z: -1.0 };

/**
 * The Phone_Cluster of the 23:15 phone (protective rim, earpiece notch, and
 * notification bars), without its Contact_Shadow, in Desk coordinates (A-8, J-3).
 * Mount inside `PhoneVibration` alongside the phone blocks so all pieces vibrate
 * as one while the Contact_Shadow stays still in `FlashbackArtProps`.
 */
export function FlashbackArtPhone({ look }: { look: RoomLook }) {
  const phoneOff = look.phone === 'screenOff';
  return (
    <group name="art-fb-phone" position={[PHONE_AT.x, DESK_TOP, PHONE_AT.z]}>
      {/* Protective chassis rim & top earpiece notch */}
      <mesh position={[0, 0.0108, -0.068]} raycast={noRaycast}>
        <boxGeometry args={[0.024, 0.002, 0.004]} />
        <meshLambertMaterial color="#0b0c10" />
      </mesh>
      <mesh position={[-0.0385, 0.0056, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.0025, 0.0112, 0.152]} />
        <meshLambertMaterial color="#14161d" />
      </mesh>
      <mesh position={[0.0385, 0.0056, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.0025, 0.0112, 0.152]} />
        <meshLambertMaterial color="#14161d" />
      </mesh>
      {/* Lit notification card bars when phone screen is active (off in neutral Consequence, R4.5) */}
      {phoneOff ? null : (
        <>
          <mesh position={[0, 0.0124, -0.022]} raycast={noRaycast}>
            <boxGeometry args={[0.052, 0.001, 0.024]} />
            <meshLambertMaterial color="#a8d2ff" emissive="#6ab5ff" emissiveIntensity={0.85} />
          </mesh>
          <mesh position={[0, 0.0124, 0.014]} raycast={noRaycast}>
            <boxGeometry args={[0.048, 0.001, 0.02]} />
            <meshLambertMaterial color="#8bc0ff" emissive="#4aa3ff" emissiveIntensity={0.75} />
          </mesh>
        </>
      )}
    </group>
  );
}

export type FlashbackArtPropsProps = {
  look: RoomLook;
  /** 'inline' (default) renders the phone art here, as today; 'external' leaves it to the caller (J-3). */
  phone?: 'inline' | 'external';
};

export function FlashbackArtProps({ look, phone = 'inline' }: FlashbackArtPropsProps) {
  const shadowTex = contactShadowTexture();
  const contactCoreTex = contactCoreTexture();
  const woodTex = woodVeneerTexture();

  const laptopBaseTop = DESK_TOP + 0.02;
  const laptopBackEdgeZ = LAPTOP_BASE_Z - 0.11;
  const screenUpY = Math.cos(SCREEN_TILT);

  return (
    <group name="flashback-art-props">
      {/* 1. Upright Detailed Wooden Chair with horizontal cross-stretchers (giang ngang) & slatted back */}
      <group name="art-fb-upright-chair">
        <mesh
          position={[FLASHBACK_CHAIR.x, 0.0024, FLASHBACK_CHAIR.z]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.62, 0.62]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
        </mesh>
        {(
          [
            [-0.205, -0.205],
            [0.205, -0.205],
            [-0.205, 0.205],
            [0.205, 0.205],
          ] as const
        ).map(([lx, lz], idx) => (
          <mesh
            key={idx}
            position={[FLASHBACK_CHAIR.x + lx, 0.0029, FLASHBACK_CHAIR.z + lz]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={noRaycast}
          >
            <planeGeometry args={[0.095, 0.095]} />
            <meshBasicMaterial map={contactCoreTex} transparent opacity={0.82} depthWrite={false} />
          </mesh>
        ))}
        {/* Wood-veneered upright seat top */}
        <mesh
          position={[FLASHBACK_CHAIR.x, 0.4512, FLASHBACK_CHAIR.z]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.446, 0.446]} />
          <meshLambertMaterial map={woodTex} color="#5a3e29" />
        </mesh>
        {/* Horizontal cross-stretchers (giang ngang) between the 4 upright legs */}
        <mesh position={[FLASHBACK_CHAIR.x, 0.17, FLASHBACK_CHAIR.z - 0.205]} raycast={noRaycast}>
          <boxGeometry args={[0.38, 0.024, 0.024]} />
          <meshLambertMaterial color="#452e1e" />
        </mesh>
        <mesh position={[FLASHBACK_CHAIR.x, 0.17, FLASHBACK_CHAIR.z + 0.205]} raycast={noRaycast}>
          <boxGeometry args={[0.38, 0.024, 0.024]} />
          <meshLambertMaterial color="#452e1e" />
        </mesh>
        <mesh position={[FLASHBACK_CHAIR.x - 0.205, 0.21, FLASHBACK_CHAIR.z]} raycast={noRaycast}>
          <boxGeometry args={[0.024, 0.024, 0.38]} />
          <meshLambertMaterial color="#452e1e" />
        </mesh>
        <mesh position={[FLASHBACK_CHAIR.x + 0.205, 0.21, FLASHBACK_CHAIR.z]} raycast={noRaycast}>
          <boxGeometry args={[0.024, 0.024, 0.38]} />
          <meshLambertMaterial color="#452e1e" />
        </mesh>
        {/* Molded backrest stiles & vertical slats (staying <= 0.90 m, well below Seat_View eyes >= 1.10 m) */}
        <mesh position={[FLASHBACK_CHAIR.x, 0.885, FLASHBACK_CHAIR.z + 0.205]} raycast={noRaycast}>
          <boxGeometry args={[0.454, 0.036, 0.044]} />
          <meshLambertMaterial map={woodTex} color="#563a26" />
        </mesh>
        {([-0.12, 0, 0.12] as const).map((sx) => (
          <mesh key={sx} position={[FLASHBACK_CHAIR.x + sx, 0.67, FLASHBACK_CHAIR.z + 0.205]} raycast={noRaycast}>
            <boxGeometry args={[0.038, 0.39, 0.044]} />
            <meshLambertMaterial map={woodTex} color="#523724" />
          </mesh>
        ))}
      </group>

      {/* 2. Intact Wine-Red / Burgundy Savings Passbook matching 23:40 cover & emblem (A-9, R4.2) */}
      <group name="art-fb-intact-passbook" position={[PASSBOOK_AT.x, DESK_TOP, PASSBOOK_AT.z]}>
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.18, 0.14]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.0024, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.15, 0.108]} />
          <meshBasicMaterial map={contactCoreTex} transparent opacity={0.72} depthWrite={false} />
        </mesh>
        {/* Bottom burgundy cover lip wrapping the blockout */}
        <mesh position={[0, 0.0014, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.144, 0.0024, 0.104]} />
          <meshLambertMaterial color="#731b23" />
        </mesh>
        {/* Cream inner ledger sheet stack (whole, no tear) */}
        <mesh position={[0.002, 0.0068, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.138, 0.009, 0.098]} />
          <meshLambertMaterial color="#e8e0cc" />
        </mesh>
        {/* Intact burgundy top cover (#8a222b, matching 23:40 halves) + spine fold */}
        <mesh position={[0, 0.0128, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.144, 0.003, 0.104]} />
          <meshLambertMaterial color="#8a222b" />
        </mesh>
        <mesh position={[-0.071, 0.007, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.005, 0.0138, 0.104]} />
          <meshLambertMaterial color="#63161d" />
        </mesh>
        {/* Gold-foil emblem border bar on intact passbook cover (pure Lambert, matches 23:40) */}
        <mesh position={[0.004, 0.0146, -0.018]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.088, 0.005]} />
          <meshLambertMaterial color="#c4a262" />
        </mesh>
      </group>

      {/* Capped blue ballpoint pen resting neatly beside intact passbook at 23:15 */}
      <group position={[PASSBOOK_AT.x - 0.105, DESK_TOP + 0.0046, PASSBOOK_AT.z + 0.02]} rotation={[Math.PI / 2, 0, toRad(-6)]}>
        <mesh raycast={noRaycast}>
          <cylinderGeometry args={[0.0042, 0.0042, 0.135, 10]} />
          <meshLambertMaterial color="#27569c" />
        </mesh>
        <mesh position={[0, -0.048, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.005, 0.0048, 0.042, 10]} />
          <meshLambertMaterial color="#1e4785" />
        </mesh>
      </group>

      {/* 3. Shared Half-Drunk Tea Cup on the same desk cup ring */}
      <HalfDrunkTeaCup />

      {/* 4. Detailed Flashback Laptop (thin bezel, hinge, keyboard, Screen_Graphic A-6, power cord) */}
      <group name="art-fb-laptop">
        <mesh
          position={[LAPTOP_X, DESK_TOP + 0.002, LAPTOP_BASE_Z]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.38, 0.28]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
        </mesh>
        <mesh position={[LAPTOP_X, laptopBaseTop + 0.0008, LAPTOP_BASE_Z - 0.018]} raycast={noRaycast}>
          <boxGeometry args={[0.286, 0.002, 0.115]} />
          <meshLambertMaterial color="#13151b" />
        </mesh>
        {([-0.044, -0.024, -0.004, 0.016, 0.034] as const).map((kz, rowIdx) => (
          <mesh
            key={rowIdx}
            position={[LAPTOP_X, laptopBaseTop + 0.0026, LAPTOP_BASE_Z - 0.018 + kz]}
            raycast={noRaycast}
          >
            <boxGeometry args={[rowIdx === 4 ? 0.18 : 0.272, 0.0022, 0.013]} />
            <meshLambertMaterial color="#1f232c" />
          </mesh>
        ))}
        <mesh position={[LAPTOP_X, laptopBaseTop + 0.001, LAPTOP_BASE_Z + 0.068]} raycast={noRaycast}>
          <boxGeometry args={[0.095, 0.0018, 0.056]} />
          <meshLambertMaterial color="#191c23" />
        </mesh>
        <mesh
          position={[LAPTOP_X, laptopBaseTop + 0.004, laptopBackEdgeZ + 0.006]}
          rotation={[0, 0, Math.PI / 2]}
          raycast={noRaycast}
        >
          <cylinderGeometry args={[0.007, 0.007, 0.23, 10]} />
          <meshLambertMaterial color="#16181f" />
        </mesh>
        {/* Screen bezel aligned with fb-laptop-screen center ([LAPTOP_X, baseTop + 0.12*cos(tilt), backEdgeZ]) */}
        <group
          position={[LAPTOP_X, laptopBaseTop + 0.12 * screenUpY, laptopBackEdgeZ]}
          rotation={[SCREEN_TILT, 0, 0]}
        >
          <mesh position={[0, 0.118, 0.007]} raycast={noRaycast}>
            <boxGeometry args={[0.326, 0.01, 0.006]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          <mesh position={[0, -0.118, 0.007]} raycast={noRaycast}>
            <boxGeometry args={[0.326, 0.012, 0.006]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          <mesh position={[-0.158, 0, 0.007]} raycast={noRaycast}>
            <boxGeometry args={[0.01, 0.246, 0.006]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          <mesh position={[0.158, 0, 0.007]} raycast={noRaycast}>
            <boxGeometry args={[0.01, 0.246, 0.006]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          {/* 2 mm in front of fb-laptop-screen front face (+0.006), keyed by look.laptop (A-6) */}
          <LaptopScreenFace
            kind={look.laptop}
            width={0.3}
            height={0.225}
            followBlock="fb-laptop-screen"
            position={[0, 0, 0.008]}
          />
        </group>
        {/* Trailing power cord */}
        <mesh
          position={[LAPTOP_X - 0.18, DESK_TOP + 0.0045, LAPTOP_BASE_Z - 0.16]}
          rotation={[Math.PI / 2, 0, toRad(-12)]}
          raycast={noRaycast}
        >
          <cylinderGeometry args={[0.0032, 0.0032, 0.26, 8]} />
          <meshLambertMaterial color="#15171d" />
        </mesh>
      </group>

      {/* 5. Face-Up Phone Contact_Shadow stays still here; Phone_Cluster renders inline or externally via J-3 */}
      <mesh
        name="art-fb-phone-shadow"
        position={[PHONE_AT.x, DESK_TOP + 0.0018, PHONE_AT.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.11, 0.19]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>
      {phone === 'inline' ? <FlashbackArtPhone look={look} /> : null}
    </group>
  );
}
