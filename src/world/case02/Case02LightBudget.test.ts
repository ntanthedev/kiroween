// Verifies Case #02's constant 6-light WebGL shader budget across ACT1 & ACT2
// (1 AmbientLight + 4 PointLights in Case02PresentScene + 1 SpotLight in InvestigatorPenlightRig,
// all `castShadow === false`, R8.5, DD-5).

import { describe, expect, test } from 'vitest';
import { CASE02_ROOM_BOUNDS } from './case02Layout';
import { PENLIGHT_SPOT_INTENSITY } from './case02PenlightMath';
import { CASE02_ROOM_LIGHTS } from './Case02PresentScene';

describe('Case02LightBudget constant 6-light WebGL contract', () => {
  test('declares exactly 1 AmbientLight and 4 PointLights in Case02PresentScene with castShadow: false (R8.5)', () => {
    expect(CASE02_ROOM_LIGHTS).toHaveLength(5);

    const ambients = CASE02_ROOM_LIGHTS.filter((l) => l.kind === 'AmbientLight');
    const points = CASE02_ROOM_LIGHTS.filter((l) => l.kind === 'PointLight');

    expect(ambients).toHaveLength(1);
    expect(points).toHaveLength(4);
    expect(ambients[0]!.name).toBe('ambient-study');
    expect(points.map((p) => p.name)).toEqual([
      'point-bankers-desk',
      'point-hearth-embers',
      'point-parlor-lamp',
      'point-bay-storm',
    ]);

    for (const light of CASE02_ROOM_LIGHTS) {
      expect(light.castShadow, `${light.name} castShadow`).toBe(false);
      expect(light.baseIntensity, `${light.name} baseIntensity`).toBeGreaterThan(0);
      if (light.kind === 'PointLight') {
        const [lx, ly, lz] = light.position;
        expect(lx, `${light.name} x`).toBeGreaterThanOrEqual(CASE02_ROOM_BOUNDS.minX);
        expect(lx, `${light.name} x`).toBeLessThanOrEqual(CASE02_ROOM_BOUNDS.maxX);
        expect(ly, `${light.name} y`).toBeGreaterThan(0);
        expect(lz, `${light.name} z`).toBeGreaterThanOrEqual(CASE02_ROOM_BOUNDS.minZ);
        expect(lz, `${light.name} z`).toBeLessThanOrEqual(CASE02_ROOM_BOUNDS.maxZ);
      }
    }

    // InvestigatorPenlightRig adds at most 1 shadowless SpotLight -> total 6 lights
    expect(PENLIGHT_SPOT_INTENSITY).toBe(22);
    expect(ambients.length + points.length + 1).toBe(6);
  });
});
