// Detailed 23:15 Flashback props (mounted inside <FlashbackProps />).
// Keeps flashbackBlocks.ts untouched for flashbackBlocks.test.ts and Seat_View clearance.
// Every mesh sets raycast={noRaycast} so pointer raycasting skips decorative geometry.
import '@react-three/fiber';
import { DESK, DESK_ANCHOR } from '../room/layout';
import { FLASHBACK_CHAIR, LAPTOP_SCREENS, PHONE_AT } from '../flashback/flashbackBlocks';
import type { RoomLook } from '../flashback/roomLook';
import { HalfDrunkTeaCup } from './PresentArtProps';
import { contactShadowTexture, woodVeneerTexture } from './proceduralTextures';

const noRaycast = (): void => undefined;
const toRad = (deg: number): number => (deg * Math.PI) / 180;

const DESK_TOP = DESK.box.maxY;
const LAPTOP_X = -0.65;
const LAPTOP_BASE_Z = -1.01;
const SCREEN_TILT = -0.26;
const PASSBOOK_AT = { x: DESK_ANCHOR.x + 0.17, z: -1.0 };

export type FlashbackArtPropsProps = {
  look: RoomLook;
};

export function FlashbackArtProps({ look }: FlashbackArtPropsProps) {
  const shadowTex = contactShadowTexture();
  const woodTex = woodVeneerTexture();

  const laptopBaseTop = DESK_TOP + 0.02;
  const laptopBackEdgeZ = LAPTOP_BASE_Z - 0.11;
  const screenUpY = Math.cos(SCREEN_TILT);
  const screenUpZ = Math.sin(SCREEN_TILT);
  const screenTheme = LAPTOP_SCREENS[look.laptop];
  const lineAccent =
    look.laptop === 'greenProfit' ? '#67f5a4' : look.laptop === 'redFrozen' ? '#ff6b78' : '#f05a67';
  const phoneOff = look.phone === 'screenOff';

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

      {/* 2. Intact Wine-Red / Burgundy Savings Passbook + Capped Pen beside keyboard */}
      <group name="art-fb-intact-passbook" position={[PASSBOOK_AT.x, DESK_TOP, PASSBOOK_AT.z]}>
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.18, 0.14]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
        </mesh>
        {/* Cream inner ledger sheet stack */}
        <mesh position={[0.002, 0.006, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.136, 0.009, 0.096]} />
          <meshLambertMaterial color="#e6dec8" />
        </mesh>
        {/* Intact burgundy top & bottom covers (#7d1e26) + spine fold */}
        <mesh position={[0, 0.0126, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.142, 0.0028, 0.102]} />
          <meshLambertMaterial color="#7d1e26" />
        </mesh>
        <mesh position={[-0.07, 0.0065, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.005, 0.013, 0.102]} />
          <meshLambertMaterial color="#5c151b" />
        </mesh>
        {/* Gold-foil emblem border bar on intact passbook cover (no text) */}
        <mesh position={[0.004, 0.0142, -0.02]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.09, 0.005]} />
          <meshLambertMaterial color="#b89658" emissive="#221a0d" emissiveIntensity={0.16} />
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

      {/* 4. Detailed Flashback Laptop (thin bezel, hinge, recessed keyboard + key grid, chart/alert bars, power cord) */}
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
        {/* Screen bezel + non-text geometric terminal bars matching look.laptop */}
        <group
          position={[
            LAPTOP_X,
            laptopBaseTop + 0.12 * screenUpY,
            laptopBackEdgeZ + 0.12 * screenUpZ,
          ]}
          rotation={[SCREEN_TILT, 0, 0]}
        >
          <mesh position={[0, 0.118, 0.0065]} raycast={noRaycast}>
            <boxGeometry args={[0.326, 0.01, 0.004]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          <mesh position={[0, -0.118, 0.0065]} raycast={noRaycast}>
            <boxGeometry args={[0.326, 0.012, 0.004]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          <mesh position={[-0.158, 0, 0.0065]} raycast={noRaycast}>
            <boxGeometry args={[0.01, 0.246, 0.004]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          <mesh position={[0.158, 0, 0.0065]} raycast={noRaycast}>
            <boxGeometry args={[0.01, 0.246, 0.004]} />
            <meshLambertMaterial color="#171920" />
          </mesh>
          {/* Geometric chart/modal bars on screen face (no text, R2.5) */}
          {([-0.06, -0.02, 0.02, 0.06] as const).map((vy, idx) => (
            <mesh key={idx} position={[(idx - 1.5) * 0.048, vy * 0.5, 0.0075]} raycast={noRaycast}>
              <boxGeometry args={[0.028, 0.04 + idx * 0.018, 0.002]} />
              <meshLambertMaterial color={lineAccent} emissive={screenTheme.emissive} emissiveIntensity={1.25} />
            </mesh>
          ))}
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

      {/* 5. Detailed Face-Up Phone beside Ms. Lan's hand on Desk (Beat 4 focus) */}
      <group name="art-fb-phone" position={[PHONE_AT.x, DESK_TOP, PHONE_AT.z]}>
        <mesh position={[0, 0.0018, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.11, 0.19]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
        </mesh>
        {/* Protective chassis rim & top earpiece notch */}
        <mesh position={[0, 0.0108, -0.068]} raycast={noRaycast}>
          <boxGeometry args={[0.024, 0.002, 0.004]} />
          <meshLambertMaterial color="#0b0c10" />
        </mesh>
        {/* Lit notification card bars when phone screen is active */}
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
    </group>
  );
}
