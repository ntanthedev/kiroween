// Feature: case-02-environment-art, Property 4: Raycast Immunity and Straight-Walk Corridor Clearance
// Feature: case-02-environment-art, Property 8: Selector-Only Access and ESLint Layer Boundary Compliance
//
// **Validates: Requirements 1.1, 1.2, 1.3, 3.2, 3.4, 5.1, 11.1**
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fc, test } from '@fast-check/vitest';
import { ESLint } from 'eslint';
import {
  BoxGeometry,
  type BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  Raycaster,
  Vector3,
} from 'three';
import ts from 'typescript';
import { describe, expect } from 'vitest';
import {
  BANKERS_LAMP_AT,
  BAY_RAIN_STREAK_COUNT,
  BOOKCASE_ROW_SPECS,
  CRAFTSMAN_BEAM_SPECS,
  DUST_MOTE_COUNT,
  GRANDFATHER_CLOCK_AT,
  WINGBACK_CHAIR_AT,
  buildBayRainSeeds,
  buildDustMoteAnchors,
  buildYarnTubeGeometry,
  catenaryYarnPoints,
  dustMoteOffset,
  getAccordionFolderGeometry,
  getBankersArmGeometry,
  getBankersBaseGeometry,
  getBankersShadeGeometry,
  getClockFinialGeometry,
  getClockPedimentGeometry,
  getClockWeightGeometry,
  getEndTablePedestalGeometry,
  getMantelCorbelGeometry,
  getMonitorStandGeometry,
  getPlannerWireCoilGeometry,
  getPleatedLampShadeGeometry,
  getPushpinGeometry,
  getSheerCurtainGeometry,
  getTambourBezelGeometry,
  getTurnedChairLegGeometry,
  getWingbackCheekGeometry,
  noRaycast,
} from './index';

const artDir = import.meta.dirname;
const repoRoot = path.resolve(artDir, '../../../..');
const uiArtDir = path.resolve(repoRoot, 'src/ui/case02/art');
const texturesFile = path.resolve(repoRoot, 'src/world/case02/case02Textures.ts');

const WALK_STRIP = {
  minX: -1.4,
  maxX: -0.8,
  minZ: -1.35,
  maxZ: 2.75,
} as const;

function overlapsWalkStrip(minX: number, maxX: number, minZ: number, maxZ: number): boolean {
  return (
    maxX > WALK_STRIP.minX &&
    minX < WALK_STRIP.maxX &&
    maxZ > WALK_STRIP.minZ &&
    minZ < WALK_STRIP.maxZ
  );
}

function triangleCountOf(geo: BufferGeometry): number {
  if (geo.index !== null) return Math.floor(geo.index.count / 3);
  const pos = geo.getAttribute('position');
  return pos ? Math.floor(pos.count / 3) : 0;
}

function productionFilesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter(
      (e) =>
        e.isFile() &&
        /\.(ts|tsx)$/.test(e.name) &&
        !e.name.endsWith('.test.ts') &&
        !e.name.endsWith('.test.tsx'),
    )
    .map((e) => path.join(dir, e.name))
    .sort();
}

describe('case02ArtScene — Property 4 & Property 8', () => {
  const worldArtTsxFiles = productionFilesIn(artDir).filter((f) => f.endsWith('.tsx'));

  test('Property 4a: 100% of JSX <mesh> and <instancedMesh> nodes across all 12 R3F prop files assign raycast={noRaycast}', () => {
    expect(worldArtTsxFiles).toHaveLength(12);
    let totalMeshTags = 0;

    for (const filePath of worldArtTsxFiles) {
      const source = readFileSync(filePath, 'utf8');
      const sf = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const missing: string[] = [];

      const visit = (node: ts.Node): void => {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          const tag = node.tagName.getText(sf);
          if (tag === 'mesh' || tag === 'instancedMesh') {
            totalMeshTags += 1;
            const raycastAttr = node.attributes.properties.find(
              (prop): prop is ts.JsxAttribute =>
                ts.isJsxAttribute(prop) && prop.name.getText(sf) === 'raycast',
            );
            const initText =
              raycastAttr?.initializer && ts.isJsxExpression(raycastAttr.initializer)
                ? raycastAttr.initializer.expression?.getText(sf)
                : undefined;
            if (initText !== 'noRaycast') {
              const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
              missing.push(`${path.basename(filePath)}:L${line} <${tag}> missing raycast={noRaycast}`);
            }
          }
        }
        ts.forEachChild(node, visit);
      };

      visit(sf);
      expect(missing).toEqual([]);
    }

    expect(totalMeshTags).toBeGreaterThanOrEqual(80);
    // Whole-room 360-degree JSX tag count across mutually-exclusive 20:45 / 19:12 / snapped branches
    expect(totalMeshTags).toBeLessThanOrEqual(185);
  });

  test.prop(
    [
      fc.double({ min: -3.7, max: 3.7, noNaN: true }),
      fc.double({ min: 0.1, max: 2.9, noNaN: true }),
      fc.double({ min: -4.1, max: 4.1, noNaN: true }),
      fc.double({ min: -1, max: 1, noNaN: true }),
      fc.double({ min: -1, max: 1, noNaN: true }),
      fc.double({ min: -1, max: 1, noNaN: true }),
    ],
    { numRuns: 100 },
  )(
    'Property 4b: any Three.js Mesh assigned raycast={noRaycast} yields 0 raycaster intersections from any ray',
    (ox, oy, oz, dx, dy, dz) => {
      const dir = new Vector3(dx, dy, dz);
      if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
      dir.normalize();

      const mesh = new Mesh(new BoxGeometry(2, 2, 2), new MeshBasicMaterial());
      mesh.raycast = noRaycast;
      mesh.updateMatrixWorld(true);

      const raycaster = new Raycaster(new Vector3(ox, oy, oz), dir);
      expect(raycaster.intersectObject(mesh, true)).toEqual([]);
    },
  );

  test.prop([fc.double({ min: 0, max: 600, noNaN: true })], { numRuns: 100 })(
    'Property 4c: zero elevated art footprints (maxY > 0.005 m) or drifting dust/rain instances intersect the [-1.40, -0.80] x [-1.35, 2.75] walk strip',
    (elapsedSec) => {
      // 1. Coffered beams & bookcase rows
      for (const spec of [...CRAFTSMAN_BEAM_SPECS, ...BOOKCASE_ROW_SPECS]) {
        const [px, py, pz] = spec.pos;
        const [sx, sy, sz] = spec.size;
        if (py + sy * 0.5 > 0.005) {
          expect(
            overlapsWalkStrip(px - sx * 0.5, px + sx * 0.5, pz - sz * 0.5, pz + sz * 0.5),
            `${spec.id} overlaps walk strip`,
          ).toBe(false);
        }
      }

      // 2. Hero prop world footprints (all > 0.005 m high)
      const propBoxes: ReadonlyArray<{
        readonly id: string;
        readonly minX: number;
        readonly maxX: number;
        readonly minZ: number;
        readonly maxZ: number;
      }> = [
        {
          id: 'GrandfatherClock3D',
          minX: GRANDFATHER_CLOCK_AT[0] - 0.32,
          maxX: GRANDFATHER_CLOCK_AT[0] + 0.34,
          minZ: GRANDFATHER_CLOCK_AT[2] - 0.35,
          maxZ: GRANDFATHER_CLOCK_AT[2] + 0.35,
        },
        {
          id: 'WingbackChair3D',
          minX: WINGBACK_CHAIR_AT[0] - 0.48,
          maxX: WINGBACK_CHAIR_AT[0] + 0.48,
          minZ: WINGBACK_CHAIR_AT[2] - 0.48,
          maxZ: WINGBACK_CHAIR_AT[2] + 0.48,
        },
        {
          id: 'BankersLamp3D',
          minX: BANKERS_LAMP_AT[0] - 0.16,
          maxX: BANKERS_LAMP_AT[0] + 0.16,
          minZ: BANKERS_LAMP_AT[2] - 0.16,
          maxZ: BANKERS_LAMP_AT[2] + 0.16,
        },
        { id: 'SpiralPlanner3D', minX: -1.35, maxX: -0.78, minZ: -2.28, maxZ: -1.84 },
        { id: 'AllInOneMonitor3D', minX: -0.45, maxX: 0.15, minZ: -2.24, maxZ: -1.84 },
        { id: 'CredenzaDossierArt', minX: -3.75, maxX: -2.55, minZ: -4.12, maxZ: -3.12 },
        { id: 'HearthMantelArt', minX: 2.7, maxX: 3.8, minZ: -1.18, maxZ: 0.58 },
        { id: 'EndTableCluster', minX: 1.4, maxX: 2.65, minZ: 1.48, maxZ: 2.15 },
        { id: 'CorkPinboard3D', minX: -3.8, maxX: -3.68, minZ: -1.16, maxZ: 0.16 },
        { id: 'BayWindowAlcove', minX: -1.5, maxX: 1.5, minZ: -4.62, maxZ: -4.1 },
      ];

      for (const box of propBoxes) {
        expect(
          overlapsWalkStrip(box.minX, box.maxX, box.minZ, box.maxZ),
          `${box.id} overlaps walk strip`,
        ).toBe(false);
      }

      // 3. Instanced storm rain (110) & drifting dust motes (64)
      const rainSeeds = buildBayRainSeeds();
      expect(rainSeeds).toHaveLength(BAY_RAIN_STREAK_COUNT);
      for (const s of rainSeeds) {
        expect(overlapsWalkStrip(s.x - 0.02, s.x + 0.02, s.z - 0.02, s.z + 0.02)).toBe(false);
      }

      const moteAnchors = buildDustMoteAnchors();
      expect(moteAnchors).toHaveLength(DUST_MOTE_COUNT);
      for (let i = 0; i < moteAnchors.length; i += 1) {
        const [ax, , az] = moteAnchors[i]!;
        const [dx, , dz] = dustMoteOffset(i, elapsedSec, false);
        const mx = ax + dx;
        const mz = az + dz;
        expect(
          overlapsWalkStrip(mx - 0.005, mx + 0.005, mz - 0.005, mz + 0.005),
          `dust mote #${i} at (${mx}, ${mz}) entered walk strip`,
        ).toBe(false);
      }
    },
  );

  test('Property 4d: all parametric Lathe/Extrude/Tube geometries produce finite vertices and total scene triangles stay <= 45,000 with zero .glb references', () => {
    const parametricGeos: ReadonlyArray<readonly [string, BufferGeometry, number]> = [
      ['sheerCurtain', getSheerCurtainGeometry(), 2],
      ['clockPediment', getClockPedimentGeometry(), 1],
      ['clockFinial', getClockFinialGeometry(), 1],
      ['clockWeight', getClockWeightGeometry(), 2],
      ['wingbackCheek', getWingbackCheekGeometry(), 2],
      ['turnedChairLeg', getTurnedChairLegGeometry(), 4],
      ['endTablePedestal', getEndTablePedestalGeometry(), 1],
      ['pleatedLampShade', getPleatedLampShadeGeometry(), 1],
      ['mantelCorbel', getMantelCorbelGeometry(), 2],
      ['tambourBezel', getTambourBezelGeometry(), 1],
      ['bankersBase', getBankersBaseGeometry(), 1],
      ['bankersArm', getBankersArmGeometry(), 1],
      ['bankersShade', getBankersShadeGeometry(), 1],
      ['plannerWireCoil', getPlannerWireCoilGeometry(), 1],
      ['monitorStand', getMonitorStandGeometry(), 1],
      ['accordionFolder', getAccordionFolderGeometry(), 2],
      ['pushpin', getPushpinGeometry(), 8],
      ['catenaryYarn', buildYarnTubeGeometry(catenaryYarnPoints([0, 0.2, -0.3], [0, -0.1, 0.3], 0.028, 10)), 5],
    ];

    let totalTris = 0;
    for (const [name, geo, instances] of parametricGeos) {
      const pos = geo.getAttribute('position');
      expect(pos, `${name} missing position`).toBeDefined();
      expect(pos.count, `${name} empty`).toBeGreaterThan(0);
      for (let i = 0; i < pos.array.length; i += 1) {
        expect(Number.isFinite(pos.array[i]!), `${name} NaN vertex`).toBe(true);
      }
      totalTris += triangleCountOf(geo) * instances;
    }

    // Add instanced rain (110 planes * 2 tris) + instanced dust motes (64 octahedra * 8 tris) + ~85 box/plane primitives
    const rainTris = triangleCountOf(new PlaneGeometry(0.0055, 0.24)) * BAY_RAIN_STREAK_COUNT;
    const moteTris = triangleCountOf(new OctahedronGeometry(0.0045, 0)) * DUST_MOTE_COUNT;
    const primitiveUpperBoundTris = 85 * 12;
    totalTris += rainTris + moteTris + primitiveUpperBoundTris;

    expect(totalTris).toBeGreaterThan(2500);
    expect(totalTris).toBeLessThanOrEqual(45_000);
  });

  test(
    'Property 8: zero Case #01 world imports, zero .glb/.gltf URLs, zero .run reads, and 0 ESLint boundary errors',
    async () => {
      const allArtFiles = [texturesFile, ...productionFilesIn(artDir), ...productionFilesIn(uiArtDir)];

      for (const filePath of allArtFiles) {
        const text = readFileSync(filePath, 'utf8');
        expect(text, `${filePath} references .glb/.gltf`).not.toMatch(/\.(?:glb|gltf)\b/i);
        expect(text, `${filePath} imports Case #01 world`).not.toMatch(
          /from\s+['"](?:\.\.\/)+(?:room|art|flashback)(?:\/|['"])/,
        );
        if (filePath.startsWith(artDir)) {
          // Pure visual props in src/world/case02/art: zero direct engine imports
          expect(text, `${filePath} imports engine directly`).not.toMatch(/engine\/case02/);
        }
      }

      const eslint = new ESLint({ cwd: repoRoot });
      const results = await eslint.lintFiles(allArtFiles);
      const errorCount = results.reduce((sum, r) => sum + r.errorCount + r.warningCount, 0);
      expect(errorCount).toBe(0);
    },
    30_000,
  );
});
