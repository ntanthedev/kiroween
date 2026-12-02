import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { ENGINE_MODULE } from './index';

test('src/engine/index.ts is importable', () => {
  expect(ENGINE_MODULE).toBe('case-engine/engine');
});

test.prop([fc.string()], { numRuns: 100 })(
  'fast-check runs through @fast-check/vitest',
  (suffix) => {
    expect(`${ENGINE_MODULE}${suffix}`.startsWith(ENGINE_MODULE)).toBe(true);
  },
);
