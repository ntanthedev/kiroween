import path from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, test } from 'vitest';

// Verifies eslint.config.js enforces pure deterministic boundaries on src/engine/case02/** (R2.5, R2.7, R2.8).
const root = path.resolve(import.meta.dirname, '../../..');
const linter = new ESLint({ cwd: root });

async function boundaryIds(code: string, filePath: string): Promise<string[]> {
  const [result] = await linter.lintText(code, { filePath: path.join(root, filePath) });
  return (result?.messages ?? [])
    .map((m) => {
      if (m.fatal) throw new Error(`${filePath}: parse error: ${m.message}`);
      return `${m.severity === 2 ? 'error' : 'warn'}:${m.ruleId}`;
    })
    .filter((id) => id.includes(':no-restricted-'));
}

const forbiddenSnippets: ReadonlyArray<readonly [string, string]> = [
  ['react', "import 'react';"],
  ['three', "import 'three';"],
  ['@react-three/fiber', "import '@react-three/fiber';"],
  ['../../cases/case-02', "import '../../cases/case-02';"],
  ['../../locales/case02.en', "import '../../locales/case02.en';"],
  ['../../world/case02', "import '../../world/case02';"],
  ['../../ui/case02/Case02Hud', "import '../../ui/case02/Case02Hud';"],
  ['node:crypto', "import { randomUUID } from 'node:crypto';"],
  ['Math.random()', 'export const n = Math.random();'],
  ['Date.now()', 'export const n = Date.now();'],
  ['new Date()', 'export const d = new Date();'],
  ['performance.now()', 'export const n = performance.now();'],
  ['window', 'export const w = window;'],
  ['document', 'export const d = document;'],
  ['globalThis', 'export const g = globalThis;'],
  ['setTimeout', 'setTimeout(() => {}, 0);'],
  ['requestAnimationFrame', 'requestAnimationFrame(() => {});'],
  ['dynamic import()', "export const m = import('react');"],
  ['require()', "export const m = require('react');"],
];

describe('src/engine/case02 import and determinism boundary (R2.5, R2.7, R2.8)', () => {
  test.each(forbiddenSnippets)('rejects %s in src/engine/case02/x.ts', async (_label, code) => {
    const ids = await boundaryIds(code, 'src/engine/case02/x.ts');
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.every((id) => id.startsWith('error:'))).toBe(true);
  }, 30_000);

  test('covers nested src/engine/case02/handlers/*.ts while exempting tests and __fixtures__', async () => {
    expect(
      await boundaryIds("import '../../../cases/case-02';", 'src/engine/case02/handlers/x.ts'),
    ).toEqual(['error:no-restricted-imports']);
    expect(
      await boundaryIds("import '../../cases/case-02';", 'src/engine/case02/x.test.ts'),
    ).toEqual([]);
    expect(
      await boundaryIds(
        "import '../../../cases/case-02';",
        'src/engine/case02/__fixtures__/x.ts',
      ),
    ).toEqual([]);
  });

  test('accepts pure TypeScript Case #02 engine code', async () => {
    const pureCode =
      'export type Sample = { readonly activeId: number }; export const inc = (s: Sample): Sample => ({ activeId: s.activeId + 1 });';
    expect(await boundaryIds(pureCode, 'src/engine/case02/x.ts')).toEqual([]);
  });
});
