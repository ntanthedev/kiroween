// Structural, geometric, crop-projection, and headless-hygiene guard for
// `case02Shots.ts` and `tests/e2e/case02-art/**` (`case-02-environment-art/4.1`),
// linked directly against `CASE02_ROOM_BOUNDS` and `CASE02_COLLISION_SET` in
// `src/world/case02/case02Layout.ts`.
// Runs cleanly in pure Node under both Vitest and Playwright Test without launching a browser.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  CASE02_COLLISION_SET,
  CASE02_EYE_HEIGHT,
  CASE02_FOV_VERTICAL_DEG,
  CASE02_NAMED_COLLIDERS,
  CASE02_OBJ_ANCHORS,
  CASE02_PLAYER_RADIUS,
  CASE02_ROOM_BOUNDS,
  CASE02_SEAT_FRAMINGS,
  CASE02_SEATED_EYE_HEIGHT,
  CASE02_SPAWN_POINT,
  projectCase02Ndc,
  type Rect2,
} from '../../../src/world/case02/case02Layout';
import {
  ART_VIEWPORTS,
  C2_S01_CROPS,
  C2_S05_CROPS,
  CASE02_PERF_CEILINGS,
  CASE02_PERF_SHOT_IDS,
  CASE02_SHOT_ANCHORS,
  CASE02_SHOT_COLLIDERS,
  CASE02_SHOT_EYE_HEIGHT,
  CASE02_SHOT_FOV_VERTICAL_DEG,
  CASE02_SHOT_PLAYER_RADIUS,
  CASE02_SHOT_ROOM_BOUNDS,
  CASE02_SHOT_SEATED_EYE_HEIGHT,
  CASE02_SHOTS,
  type Case02ShotPose,
  type CropBox,
} from './case02Shots';

type RegisterTest = (title: string, body: () => void) => void;

const registerTest: RegisterTest = process.env.VITEST
  ? (await import('vitest')).test
  : (await import('@playwright/test')).test;

const EPS = 1e-9;

function projectPointToPixel(
  eye: Case02ShotPose,
  point: { readonly x: number; readonly y: number; readonly z: number },
  viewport: { readonly width: number; readonly height: number },
): { readonly px: number; readonly py: number; readonly depth: number } {
  const aspect = viewport.width / viewport.height;
  const { ndcX, ndcY, depth } = projectCase02Ndc(
    eye,
    point,
    CASE02_FOV_VERTICAL_DEG,
    aspect,
  );
  return {
    px: (1 + ndcX) * 0.5 * viewport.width,
    py: (1 - ndcY) * 0.5 * viewport.height,
    depth,
  };
}

function pointInsideCrop(px: number, py: number, crop: CropBox): boolean {
  return (
    px >= crop.x &&
    px <= crop.x + crop.width &&
    py >= crop.y &&
    py <= crop.y + crop.height
  );
}

function cropsOverlap(a: CropBox, b: CropBox): boolean {
  const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return overlapX > 0 && overlapY > 0;
}

function bodyOverlapsCollider(x: number, z: number, radius: number, box: Rect2): boolean {
  return (
    x + radius > box.minX + EPS &&
    x - radius < box.maxX - EPS &&
    z + radius > box.minZ + EPS &&
    z - radius < box.maxZ - EPS
  );
}

function collectFilesRecursively(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursively(full));
    } else if (/\.(ts|tsx|js|mjs|cjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

registerTest('case02Shots constants align 1-to-1 with canonical case02Layout.ts', () => {
  assert.deepEqual(CASE02_SHOT_ROOM_BOUNDS, CASE02_ROOM_BOUNDS);
  assert.deepEqual(CASE02_COLLISION_SET.bounds, CASE02_ROOM_BOUNDS);
  assert.equal(CASE02_SHOT_EYE_HEIGHT, CASE02_EYE_HEIGHT);
  assert.equal(CASE02_SHOT_SEATED_EYE_HEIGHT, CASE02_SEATED_EYE_HEIGHT);
  assert.equal(CASE02_SHOT_PLAYER_RADIUS, CASE02_PLAYER_RADIUS);
  assert.equal(CASE02_SHOT_FOV_VERTICAL_DEG, CASE02_FOV_VERTICAL_DEG);
  assert.deepEqual(CASE02_SHOT_ANCHORS, CASE02_OBJ_ANCHORS);

  assert.equal(CASE02_COLLISION_SET.boxes.length, 10);
  for (const { name, box } of CASE02_NAMED_COLLIDERS) {
    assert.deepEqual(CASE02_SHOT_COLLIDERS[name], box, `${name} matches case02Layout.ts`);
  }

  assert.deepEqual(CASE02_SHOTS.find((s) => s.id === 'C2-S01')?.pose, CASE02_SPAWN_POINT);
  assert.deepEqual(CASE02_SHOTS.find((s) => s.id === 'C2-S14')?.pose, CASE02_SEAT_FRAMINGS.beat1);
  assert.deepEqual(
    CASE02_SHOTS.find((s) => s.id === 'C2-S15')?.pose,
    CASE02_SEAT_FRAMINGS.outcomePopup,
  );
  assert.deepEqual(
    CASE02_SHOTS.find((s) => s.id === 'C2-S16')?.pose,
    CASE02_SEAT_FRAMINGS.outcomeBookmark,
  );
});

registerTest('CASE02_SHOTS defines all 20 canonical Shots C2-S01..C2-S20 and 10 perfTarget Shots', () => {
  assert.equal(CASE02_SHOTS.length, 20);
  const expectedIds = Array.from(
    { length: 20 },
    (_, index) => `C2-S${String(index + 1).padStart(2, '0')}`,
  );
  assert.deepEqual(
    CASE02_SHOTS.map((shot) => shot.id),
    expectedIds,
  );

  for (const shot of CASE02_SHOTS) {
    assert.ok(shot.name.trim().length > 0, `${shot.id} has non-empty name`);
    assert.ok(shot.checks.length > 0, `${shot.id} lists requirement checks`);
    assert.ok(shot.languages.length >= 1, `${shot.id} lists capture languages`);
    assert.equal(
      shot.reduceEffects,
      shot.id === 'C2-S16',
      `${shot.id} reduceEffects flag matches design §4`,
    );
  }

  assert.deepEqual(CASE02_PERF_SHOT_IDS, [
    'C2-S01',
    'C2-S02',
    'C2-S04',
    'C2-S05',
    'C2-S06',
    'C2-S07',
    'C2-S08',
    'C2-S12',
    'C2-S14',
    'C2-S16',
  ]);
});

registerTest('every 3D Shot pose sits inside CASE02_ROOM_BOUNDS and clears CASE02_COLLISION_SET', () => {
  const s08 = CASE02_SHOTS.find((shot) => shot.id === 'C2-S08');
  assert.ok(s08?.pose !== undefined, 'C2-S08 defines a 3D pose');
  assert.deepEqual(s08.pose, { x: 0.0, y: 1.6, z: -1.3, yawDeg: 180, pitchDeg: -2 });

  for (const shot of CASE02_SHOTS) {
    if (shot.pose === undefined) continue;
    const { pose } = shot;
    const isAct3Seated = shot.state === 'ACT3';
    const expectedY = isAct3Seated ? CASE02_SEATED_EYE_HEIGHT : CASE02_EYE_HEIGHT;
    const radius = isAct3Seated ? 0 : CASE02_PLAYER_RADIUS;

    assert.equal(pose.y, expectedY, `${shot.id} eye height is ${expectedY} m`);
    assert.ok(
      pose.x >= CASE02_ROOM_BOUNDS.minX + CASE02_PLAYER_RADIUS - EPS &&
        pose.x <= CASE02_ROOM_BOUNDS.maxX - CASE02_PLAYER_RADIUS + EPS,
      `${shot.id} x=${pose.x} lies inside walkable study width [-3.50, 3.50]`,
    );
    assert.ok(
      pose.z >= CASE02_ROOM_BOUNDS.minZ + CASE02_PLAYER_RADIUS - EPS &&
        pose.z <= CASE02_ROOM_BOUNDS.maxZ - CASE02_PLAYER_RADIUS + EPS,
      `${shot.id} z=${pose.z} lies inside walkable study depth [-3.90, 3.90]`,
    );

    for (let idx = 0; idx < CASE02_COLLISION_SET.boxes.length; idx += 1) {
      const box = CASE02_COLLISION_SET.boxes[idx]!;
      const label = CASE02_NAMED_COLLIDERS[idx]?.name ?? `box#${idx}`;
      assert.equal(
        bodyOverlapsCollider(pose.x, pose.z, radius, box),
        false,
        `${shot.id} (${pose.x}, ${pose.z}) clears ${label}`,
      );
    }
  }
});

registerTest('C2_S01_CROPS and C2_S05_CROPS fit 720p/1080p viewports, scale 1.5x, and frame projected anchors', () => {
  assert.deepEqual(
    ART_VIEWPORTS.map((vp) => `${vp.width}x${vp.height}`),
    ['1280x720', '1920x1080'],
  );

  const s01Pose = CASE02_SHOTS.find((shot) => shot.id === 'C2-S01')?.pose;
  const s05Pose = CASE02_SHOTS.find((shot) => shot.id === 'C2-S05')?.pose;
  assert.ok(s01Pose !== undefined && s05Pose !== undefined);

  for (const vp of ART_VIEWPORTS) {
    const s01 = C2_S01_CROPS[vp.key];
    const s05 = C2_S05_CROPS[vp.key];

    for (const [label, crop] of [
      ['C2-S01 plannerPool', s01.plannerPool],
      ['C2-S01 monitorScreen', s01.monitorScreen],
      ['C2-S05 mantelFront', s05.mantelFront],
      ['C2-S05 adjacentWallpaper', s05.adjacentWallpaper],
    ] as const) {
      assert.ok(
        Number.isInteger(crop.x) &&
          Number.isInteger(crop.y) &&
          Number.isInteger(crop.width) &&
          Number.isInteger(crop.height),
        `${vp.key} ${label} uses integer pixel coordinates`,
      );
      assert.ok(crop.width > 0 && crop.height > 0, `${vp.key} ${label} has positive area`);
      assert.ok(
        crop.x >= 0 &&
          crop.y >= 0 &&
          crop.x + crop.width <= vp.width &&
          crop.y + crop.height <= vp.height,
        `${vp.key} ${label} fits strictly inside ${vp.width}x${vp.height}`,
      );
    }

    assert.equal(
      cropsOverlap(s01.plannerPool, s01.monitorScreen),
      false,
      `${vp.key} C2-S01 plannerPool and monitorScreen crops are disjoint`,
    );
    assert.equal(
      cropsOverlap(s05.mantelFront, s05.adjacentWallpaper),
      false,
      `${vp.key} C2-S05 mantelFront and adjacentWallpaper crops are disjoint`,
    );

    const chimneyEdgeLimitPx = vp.key === '1280x720' ? 344 : 516;
    assert.ok(
      s05.adjacentWallpaper.x + s05.adjacentWallpaper.width <= chimneyEdgeLimitPx,
      `${vp.key} C2-S05 adjacentWallpaper stays left of chimney edge (${chimneyEdgeLimitPx} px)`,
    );

    const obj01Proj = projectPointToPixel(s01Pose, CASE02_OBJ_ANCHORS.OBJ_01, vp);
    assert.ok(obj01Proj.depth > 0 && pointInsideCrop(obj01Proj.px, obj01Proj.py, s01.plannerPool));

    const obj04Proj = projectPointToPixel(s01Pose, CASE02_OBJ_ANCHORS.OBJ_04, vp);
    assert.ok(
      obj04Proj.depth > 0 && pointInsideCrop(obj04Proj.px, obj04Proj.py, s01.monitorScreen),
    );

    const obj03Proj = projectPointToPixel(s05Pose, CASE02_OBJ_ANCHORS.OBJ_03, vp);
    assert.ok(obj03Proj.depth > 0 && pointInsideCrop(obj03Proj.px, obj03Proj.py, s05.mantelFront));
  }

  for (const key of ['plannerPool', 'monitorScreen'] as const) {
    const small = C2_S01_CROPS['1280x720'][key];
    const large = C2_S01_CROPS['1920x1080'][key];
    assert.deepEqual(large, {
      x: small.x * 1.5,
      y: small.y * 1.5,
      width: small.width * 1.5,
      height: small.height * 1.5,
    });
  }

  for (const key of ['mantelFront', 'adjacentWallpaper'] as const) {
    const small = C2_S05_CROPS['1280x720'][key];
    const large = C2_S05_CROPS['1920x1080'][key];
    assert.deepEqual(large, {
      x: small.x * 1.5,
      y: small.y * 1.5,
      width: small.width * 1.5,
      height: small.height * 1.5,
    });
  }
});

registerTest('WebGL budget ceilings match design §5.2 and tests/e2e/case02-art stays strictly headless', () => {
  assert.equal(CASE02_PERF_CEILINGS.maxDrawCalls, 165);
  assert.equal(CASE02_PERF_CEILINGS.maxTriangles, 45_000);
  assert.equal(CASE02_PERF_CEILINGS.maxProgramsLinked, 28);
  assert.equal(CASE02_PERF_CEILINGS.maxPointLights, 4);
  assert.equal(CASE02_PERF_CEILINGS.maxAmbientLights, 1);
  assert.equal(CASE02_PERF_CEILINGS.maxSpotLights, 1);
  assert.equal(CASE02_PERF_CEILINGS.maxBlackoutLuma, 0.005);
  assert.equal(CASE02_PERF_CEILINGS.minMantelContrast, 1.6);

  const cliHeadedFlag = ['--', 'headed'].join('');
  const configHeadlessFalse = new RegExp(['headless', '\\s*:\\s*', 'false'].join(''));
  const fixedSleepToken = ['waitFor', 'Timeout'].join('');
  const headedSpecSuffix = ['.headed.', 'spec.'].join('');

  const artDir = import.meta.dirname;
  const extraCase02E2eFiles = [
    path.resolve(artDir, '../helpers/virtualPointerLock.ts'),
    path.resolve(artDir, '../helpers/case02Journey.ts'),
    path.resolve(artDir, '../case-02-study-m1-penlight.spec.ts'),
    path.resolve(artDir, '../case-02-study-investigation.spec.ts'),
    path.resolve(artDir, '../case-02-study-readability.spec.ts'),
    path.resolve(artDir, '../case-02-rewind-notebook.spec.ts'),
  ];
  const filesToScan = [...collectFilesRecursively(artDir), ...extraCase02E2eFiles];
  assert.ok(filesToScan.length >= 10, 'scans all Case 02 art, helper, and E2E spec files');

  for (const filePath of filesToScan) {
    const fileName = path.basename(filePath);
    assert.equal(
      fileName.includes(headedSpecSuffix),
      false,
      `${fileName} must not use headed spec suffix`,
    );
    const source = readFileSync(filePath, 'utf8');
    assert.equal(
      source.includes(cliHeadedFlag),
      false,
      `${fileName} must not contain CLI headed flag`,
    );
    assert.equal(
      configHeadlessFalse.test(source),
      false,
      `${fileName} must not disable headless mode`,
    );
    assert.equal(
      source.includes(fixedSleepToken),
      false,
      `${fileName} must not call fixed timeout sleep`,
    );
  }
});
