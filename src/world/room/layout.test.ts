import { describe, expect, test, vi } from 'vitest';
import { forwardVector, pickTarget, type Box3, type Point3, type PointId } from '../../interaction/targetGeometry';
import { resolveMove } from '../collision';
import { walkDisplacement } from '../movement';
import {
  applyRigKeyDown,
  applyRigKeyUp,
  applyRigMouseMove,
  canReadRigInput,
  createRigState,
  stepPlayerRig,
  type CameraLike,
} from '../PlayerRig';
import { ENTRY_MOVE_MS, ENTRY_START } from '../scriptedMove';
import {
  ASPECT_16_9,
  COLLISION_SET,
  DESK,
  DESK_ANCHOR,
  EYE_HEIGHT,
  FOV_VERTICAL_DEG,
  INTERACTION_RADIUS,
  INTERACTION_RANGE,
  OBJ_ANCHORS,
  OCCLUDERS,
  PLACED_POINTS,
  PLAYER_RADIUS,
  POINT_IDS,
  ROOM_BOUNDS,
  SHELF_PARTS,
  SPAWN_POINT,
  WALK_SPEED,
  WALL_PHOTO,
} from './layout';
import { PRESENT_BLOCKS, ROOM_BLOCKS } from './roomBlocks';

// The design's pose table ("Collision_Set vs Occluder_Set"). Every pose is
// reached by walking the legs from SPAWN_POINT through walkDisplacement and
// resolveMove, never by placing the Camera at the listed position.
type Leg = { yawDeg: number; meters?: number }; // no `meters`: hold W until the Desk stops the Player
type Row = {
  id: PointId;
  legs: Leg[];
  end: { x: number; z: number };
  aim: { yawDeg: number; pitchDeg: number };
};

const ROWS: Row[] = [
  { id: 'OBJ_01', legs: [{ yawDeg: 180 }], end: { x: -1.1, z: -0.25 }, aim: { yawDeg: 180, pitchDeg: -38 } },
  { id: 'OBJ_02', legs: [{ yawDeg: 180, meters: 2.2 }], end: { x: -1.1, z: 0.3 }, aim: { yawDeg: 180, pitchDeg: -55 } },
  {
    id: 'OBJ_03',
    legs: [{ yawDeg: 90, meters: 2.1 }, { yawDeg: 180, meters: 4.8 }],
    end: { x: 1.0, z: -2.3 },
    aim: { yawDeg: 90, pitchDeg: -34 },
  },
  {
    id: 'OBJ_04',
    legs: [{ yawDeg: 90, meters: 0.45 }, { yawDeg: 180, meters: 2.5 }],
    end: { x: -0.65, z: 0.0 },
    aim: { yawDeg: 180, pitchDeg: -33 },
  },
  {
    id: 'OBJ_05',
    // The phone lies on the side shelf at the Desk's +X end (task 9.1 moved it from the +X wall).
    legs: [{ yawDeg: 90, meters: 1.6 }, { yawDeg: 180, meters: 2.8 }],
    end: { x: 0.5, z: -0.3 },
    aim: { yawDeg: 227, pitchDeg: -38.5 },
  },
  { id: 'OBJ_06', legs: [{ yawDeg: 180 }], end: { x: -1.1, z: -0.25 }, aim: { yawDeg: 241.5, pitchDeg: -3.6 } },
];

const FRAME = 1 / 60;

/** Walk the legs from the Spawn_Point; a leg without `meters` ends at the Desk. */
function walk(legs: Leg[]): { x: number; z: number } {
  let pos = { x: SPAWN_POINT.x, z: SPAWN_POINT.z };
  for (const leg of legs) {
    if (leg.meters === undefined) {
      for (let i = 0; i < 10_000; i++) {
        const next = resolveMove(pos, walkDisplacement(['KeyW'], leg.yawDeg, FRAME), COLLISION_SET);
        const stopped = next.x === pos.x && next.z === pos.z;
        pos = next;
        if (stopped) break;
      }
    } else {
      let remaining = leg.meters;
      while (remaining > 1e-12) {
        const dt = Math.min(FRAME, remaining / WALK_SPEED);
        pos = resolveMove(pos, walkDisplacement(['KeyW'], leg.yawDeg, dt), COLLISION_SET);
        remaining -= dt * WALK_SPEED;
      }
    }
  }
  return pos;
}

const pick = (pos: { x: number; z: number }, aim: Row['aim'], occluders: readonly Box3[] = OCCLUDERS) =>
  pickTarget(
    { x: pos.x, y: SPAWN_POINT.y, z: pos.z, ...aim },
    OBJ_ANCHORS,
    PLACED_POINTS,
    occluders,
    INTERACTION_RANGE,
    INTERACTION_RADIUS,
  );

describe('Room layout and the six reachable poses', () => {
  test.each(ROWS)('$id: walking the legs ends at the table position and aims at that point', (row) => {
    const pos = walk(row.legs);
    expect(pos.x).toBeCloseTo(row.end.x, 6);
    expect(pos.z).toBeCloseTo(row.end.z, 6);
    expect(pick(pos, row.aim)).toBe(row.id);
  });

  test('every walked leg stays out of the Collision_Set (the walk never needs a shortcut)', () => {
    for (const row of ROWS) {
      const { x, z } = walk(row.legs);
      expect(x).toBeGreaterThanOrEqual(ROOM_BOUNDS.minX + 0.3 - 1e-9);
      expect(x).toBeLessThanOrEqual(ROOM_BOUNDS.maxX - 0.3 + 1e-9);
      expect(z).toBeGreaterThanOrEqual(ROOM_BOUNDS.minZ + 0.3 - 1e-9);
      expect(z).toBeLessThanOrEqual(ROOM_BOUNDS.maxZ - 0.3 + 1e-9);
    }
  });

  test('at the OBJ_05 pose a level look returns null', () => {
    const row = ROWS.find((r) => r.id === 'OBJ_05')!;
    expect(pick(walk(row.legs), { yawDeg: 227, pitchDeg: 0 })).toBeNull();
  });

  test('at the OBJ_03 pose a pitch above -12 degrees misses', () => {
    const row = ROWS.find((r) => r.id === 'OBJ_03')!;
    expect(pick(walk(row.legs), { yawDeg: 90, pitchDeg: -8 })).toBeNull();
  });

  test('adding the full Desk box to the occluders makes the OBJ_02 pose return null', () => {
    const row = ROWS.find((r) => r.id === 'OBJ_02')!;
    expect(pick(walk(row.legs), row.aim, [...OCCLUDERS, DESK.box])).toBeNull();
  });

  test('no anchor lies inside an OCCLUDERS box', () => {
    for (const id of POINT_IDS) {
      const a = OBJ_ANCHORS[id];
      for (const box of OCCLUDERS) {
        const inside =
          a.x > box.minX && a.x < box.maxX && a.y > box.minY && a.y < box.maxY && a.z > box.minZ && a.z < box.maxZ;
        expect(inside, `${id} inside an occluder`).toBe(false);
      }
    }
  });

  test('WALK_SPEED lies in [1.5, 2.5] and the Room is 5 m by 6 m', () => {
    expect(WALK_SPEED).toBeGreaterThanOrEqual(1.5);
    expect(WALK_SPEED).toBeLessThanOrEqual(2.5);
    expect(ROOM_BOUNDS.maxX - ROOM_BOUNDS.minX).toBe(5);
    expect(ROOM_BOUNDS.maxZ - ROOM_BOUNDS.minZ).toBe(6);
  });

  test('the placed points include all six interaction points OBJ_01 to OBJ_06', () => {
    expect([...PLACED_POINTS]).toEqual(['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05', 'OBJ_06']);
    expect([...PLACED_POINTS]).toEqual([...POINT_IDS]);
  });

  test('OBJ_06 renders at WALL_PHOTO (-2.5, 1.5, -1.0) and resolves from the R10.6 stop against full PLACED_POINTS', () => {
    expect(WALL_PHOTO).toEqual({ x: -2.5, y: 1.5, z: -1.0 });
    const frame = ROOM_BLOCKS.find((b) => b.id === 'wall-photo-frame');
    const photo = ROOM_BLOCKS.find((b) => b.id === 'wall-photo');
    expect(frame).toBeDefined();
    expect(photo).toBeDefined();
    // Frame sits flush against the -X wall at WALL_PHOTO.x and is centered on WALL_PHOTO.y/z.
    expect(frame!.position[0] - frame!.size[0] / 2).toBeCloseTo(WALL_PHOTO.x, 9);
    expect(frame!.position[1]).toBeCloseTo(WALL_PHOTO.y, 9);
    expect(frame!.position[2]).toBeCloseTo(WALL_PHOTO.z, 9);
    expect(photo!.position[1]).toBeCloseTo(WALL_PHOTO.y, 9);
    expect(photo!.position[2]).toBeCloseTo(WALL_PHOTO.z, 9);

    const stop = walk([{ yawDeg: 180 }]);
    expect(stop.x).toBeCloseTo(-1.1, 6);
    expect(stop.z).toBeCloseTo(-0.25, 6);
    expect(
      pickTarget(
        { x: stop.x, y: SPAWN_POINT.y, z: stop.z, yawDeg: 241.5, pitchDeg: -3.6 },
        OBJ_ANCHORS,
        PLACED_POINTS,
        OCCLUDERS,
        INTERACTION_RANGE,
        INTERACTION_RADIUS,
      ),
    ).toBe('OBJ_06');
  });

  test('R10.6: straight spawn walk against full PLACED_POINTS (with OBJ_06) hits only null, OBJ_02 or OBJ_01 and ends on OBJ_01', () => {
    let pos = { x: SPAWN_POINT.x, z: SPAWN_POINT.z };
    let lastTarget: PointId | null = null;
    for (let i = 0; i < 10_000; i++) {
      const next = resolveMove(pos, walkDisplacement(['KeyW'], SPAWN_POINT.yawDeg, FRAME), COLLISION_SET);
      const target = pickTarget(
        { ...SPAWN_POINT, x: next.x, z: next.z },
        OBJ_ANCHORS,
        PLACED_POINTS,
        OCCLUDERS,
        INTERACTION_RANGE,
        INTERACTION_RADIUS,
      );
      expect([null, 'OBJ_02', 'OBJ_01']).toContain(target);
      lastTarget = target;
      const stopped = next.x === pos.x && next.z === pos.z;
      pos = next;
      if (stopped) break;
    }
    expect(pos.x).toBeCloseTo(-1.1, 6);
    expect(pos.z).toBeCloseTo(-0.25, 6);
    expect(lastTarget).toBe('OBJ_01');
  });
  test('OBJ_05 lies at the Desk end, farther than the hit radius from the x = -1.1 walk line', () => {
    const phone = OBJ_ANCHORS.OBJ_05;
    expect(phone.x).toBeGreaterThan(DESK.box.maxX);
    expect(Math.abs(phone.x - SPAWN_POINT.x)).toBeGreaterThan(INTERACTION_RADIUS + 0.2);
    expect(Math.abs(phone.x - OBJ_ANCHORS.OBJ_04.x)).toBeGreaterThan(INTERACTION_RADIUS);
  });
  test('the side shelf stands against the Desk end, out of the Player body reach (it has no collider)', () => {
    const shelf = SHELF_PARTS.map((part) => part.box);
    expect(Math.min(...shelf.map((b) => b.minX))).toBeGreaterThanOrEqual(DESK.box.maxX);
    // The body centre stays at least PLAYER_RADIUS from the Desk box, so it never enters the shelf.
    expect(Math.max(...shelf.map((b) => b.maxX))).toBeLessThanOrEqual(DESK.box.maxX + PLAYER_RADIUS + 1e-9);
    expect(OBJ_ANCHORS.OBJ_05.x).toBeLessThan(Math.max(...shelf.map((b) => b.maxX)));
    for (const b of shelf) {
      expect(b.minZ).toBeGreaterThanOrEqual(DESK.box.minZ);
      expect(b.maxZ).toBeLessThanOrEqual(DESK.box.maxZ);
    }
  });
  test('R7.3: from the Spawn_Point the torn passbook, the red laptop screen and the phone are in view', () => {
    const f = forwardVector(SPAWN_POINT.yawDeg, SPAWN_POINT.pitchDeg);
    const rightLen = Math.hypot(f.z, f.x);
    const right = { x: f.z / rightLen, y: 0, z: -f.x / rightLen };
    const up = {
      x: right.y * f.z - right.z * f.y,
      y: right.z * f.x - right.x * f.z,
      z: right.x * f.y - right.y * f.x,
    };
    const tanV = Math.tan((FOV_VERTICAL_DEG / 2) * (Math.PI / 180));
    const tanH = tanV * ASPECT_16_9;
    const inView = (p: Point3) => {
      const d = { x: p.x - SPAWN_POINT.x, y: p.y - SPAWN_POINT.y, z: p.z - SPAWN_POINT.z };
      const depth = d.x * f.x + d.y * f.y + d.z * f.z;
      const side = d.x * right.x + d.y * right.y + d.z * right.z;
      const vert = d.x * up.x + d.y * up.y + d.z * up.z;
      // Keep 0.05 of the half-extent as a margin so a small FOV change cannot flip it silently.
      return depth > 0 && Math.abs(side / depth) <= tanH * 0.95 && Math.abs(vert / depth) <= tanV * 0.95;
    };
    for (const id of ['passbook-left', 'passbook-right', 'laptop-screen', 'phone-body']) {
      const block = PRESENT_BLOCKS.find((b) => b.id === id);
      expect(block, id).toBeDefined();
      const [x, y, z] = block!.position;
      expect(inView({ x, y, z }), id).toBe(true);
    }
    expect(inView(DESK_ANCHOR)).toBe(true);
  });
  test('the desk zones tile the Desk box in X', () => {
    expect(DESK.notebookZone.minX).toBe(DESK.box.minX);
    expect(DESK.notebookZone.maxX).toBe(DESK.laptopZone.minX);
    expect(DESK.laptopZone.maxX).toBe(DESK.box.maxX);
  });
});

function createFakeCamera() {
  const pos = { x: 0, y: 0, z: 0 };
  const rot = { x: 0, y: 0, z: 0, order: 'XYZ' };
  const setPos = vi.fn((x: number, y: number, z: number) => {
    pos.x = x;
    pos.y = y;
    pos.z = z;
  });
  const setRot = vi.fn((x: number, y: number, z: number) => {
    rot.x = x;
    rot.y = y;
    rot.z = z;
  });
  const camera: CameraLike = {
    position: { set: setPos },
    rotation: {
      get order() {
        return rot.order;
      },
      set order(value: string) {
        rot.order = value;
      },
      set: setRot,
    },
  };
  return { camera, pos, rot, setPos, setRot };
}

describe('PlayerRig camera ownership and ACT1 <-> ACT2 pose preservation (R1.2, R7.6)', () => {
  test('R7.6: Camera position and rotation stay completely untouched across ACT1 -> ACT2 -> ACT1', () => {
    const rig = createRigState();
    rig.x = ENTRY_START.x;
    rig.z = ENTRY_START.z;
    rig.yawDeg = ENTRY_START.yawDeg;
    rig.pitchDeg = ENTRY_START.pitchDeg;
    rig.entry = 'moving';
    rig.entryElapsedMs = 0;

    const { camera, pos, rot, setPos, setRot } = createFakeCamera();
    let transitionPlaying = true;
    const setTransitionPlaying = (playing: boolean) => {
      transitionPlaying = playing;
    };

    // Finish the ACT1 entry move to SPAWN_POINT.
    for (let i = 0; i < Math.ceil(ENTRY_MOVE_MS / 100) + 2; i++) {
      stepPlayerRig(rig, {
        phase: 'ACT1',
        pointerLock: 'unlocked',
        inputMode: 'none',
        deltaSec: 0.1,
        elapsedSec: i * 0.1,
        camera,
        setTransitionPlaying,
      });
    }
    expect(rig.entry).toBe('done');
    expect(transitionPlaying).toBe(false);
    expect(pos).toEqual({ x: SPAWN_POINT.x, y: EYE_HEIGHT, z: SPAWN_POINT.z });

    // Walk and turn in ACT1 to a non-spawn pose.
    applyRigKeyDown(rig, 'KeyW', 'ACT1', 'locked', 'room');
    applyRigMouseMove(rig, 120, -40, 'ACT1', 'locked', 'room');
    stepPlayerRig(rig, {
      phase: 'ACT1',
      pointerLock: 'locked',
      inputMode: 'room',
      deltaSec: 0.1,
      elapsedSec: 2.0,
      camera,
      setTransitionPlaying,
    });
    applyRigKeyUp(rig, 'KeyW', 'ACT1');

    const savedPos = { ...pos };
    const savedRot = { ...rot };
    expect(savedPos.z).not.toBeCloseTo(SPAWN_POINT.z, 3);
    expect(savedRot.y).not.toBeCloseTo(0, 3);

    setPos.mockClear();
    setRot.mockClear();

    // Open Deduction_Board (ACT1 -> ACT2): key/mouse input is ignored and Camera is untouched.
    applyRigKeyDown(rig, 'KeyW', 'ACT2', 'locked', 'board');
    applyRigMouseMove(rig, 200, 100, 'ACT2', 'locked', 'board');
    expect(rig.held.size).toBe(0);
    expect(rig.lookX).toBe(0);
    expect(rig.lookY).toBe(0);

    for (let i = 0; i < 5; i++) {
      stepPlayerRig(rig, {
        phase: 'ACT2',
        pointerLock: 'unlocked',
        inputMode: 'board',
        deltaSec: 1 / 60,
        elapsedSec: 2.2 + i * (1 / 60),
        camera,
        setTransitionPlaying,
      });
    }
    expect(setPos).not.toHaveBeenCalled();
    expect(setRot).not.toHaveBeenCalled();
    expect(pos).toEqual(savedPos);
    expect(rot).toEqual(savedRot);

    // Close Deduction_Board (ACT2 -> ACT1): pose stays identical before and right after lock returns.
    stepPlayerRig(rig, {
      phase: 'ACT1',
      pointerLock: 'unlocked',
      inputMode: 'room',
      deltaSec: 1 / 60,
      elapsedSec: 2.5,
      camera,
      setTransitionPlaying,
    });
    stepPlayerRig(rig, {
      phase: 'ACT1',
      pointerLock: 'locked',
      inputMode: 'room',
      deltaSec: 1 / 60,
      elapsedSec: 2.6,
      camera,
      setTransitionPlaying,
    });
    expect(setPos).not.toHaveBeenCalled();
    expect(setRot).not.toHaveBeenCalled();
    expect(pos).toEqual(savedPos);
    expect(rot).toEqual(savedRot);
  });

  test.each(['ACT3', 'ACT4'] as const)(
    'R1.2: in %s (cameraOwner !== player), PlayerRig reads no input and writes nothing to Camera',
    (phase) => {
      const rig = createRigState();
      // Even if a key or mouse delta was buffered prior to the phase change, it is cleared and ignored.
      rig.held.add('KeyW');
      rig.lookX = 80;
      rig.lookY = -30;

      const { camera, pos, rot, setPos, setRot } = createFakeCamera();
      // Simulate FlashbackDirector / CameraRig owning the camera at Seat_View.
      pos.x = -1.1;
      pos.y = 1.22;
      pos.z = -0.35;
      rot.x = -0.25;
      rot.y = 0.15;
      rot.z = 0;
      rot.order = 'XYZ';
      const flashbackPos = { ...pos };
      const flashbackRot = { ...rot };

      const onPose = vi.fn();
      const setTransitionPlaying = vi.fn();

      expect(canReadRigInput(phase, 'locked', 'room')).toBe(false);
      applyRigKeyDown(rig, 'KeyD', phase, 'locked', 'room');
      applyRigMouseMove(rig, 50, 25, phase, 'locked', 'room');
      expect(rig.held.has('KeyD')).toBe(false);
      expect(rig.lookX).toBe(80);
      expect(rig.lookY).toBe(-30);

      stepPlayerRig(rig, {
        phase,
        pointerLock: 'locked',
        inputMode: 'room',
        deltaSec: 0.05,
        elapsedSec: 5.0,
        camera,
        setTransitionPlaying,
        onPose,
      });

      expect(rig.held.size).toBe(0);
      expect(rig.lookX).toBe(0);
      expect(rig.lookY).toBe(0);
      expect(setPos).not.toHaveBeenCalled();
      expect(setRot).not.toHaveBeenCalled();
      expect(setTransitionPlaying).not.toHaveBeenCalled();
      expect(onPose).not.toHaveBeenCalled();
      expect(pos).toEqual(flashbackPos);
      expect(rot).toEqual(flashbackRot);
    },
  );
});
