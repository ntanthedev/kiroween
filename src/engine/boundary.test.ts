import path from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, test } from 'vitest';

// Runs the repository's own eslint.config.js on synthetic source, so the test
// fails if the boundary block is removed, loosened or scoped to the wrong files.
const root = path.resolve(import.meta.dirname, '../..');
const linter = new ESLint({ cwd: root });

async function ruleIds(code: string, filePath: string): Promise<string[]> {
  const [result] = await linter.lintText(code, { filePath: path.join(root, filePath) });
  return (result?.messages ?? []).map((m) => {
    // A parse error means the case tested nothing; fail loudly instead.
    if (m.fatal) throw new Error(`${filePath}: parse error: ${m.message}`);
    return `${m.severity === 2 ? 'error' : 'warn'}:${m.ruleId}`;
  });
}

const boundaryIds = async (code: string, filePath: string) =>
  (await ruleIds(code, filePath)).filter((id) => id.includes(':no-restricted-'));

const importCases: Array<[string, string]> = [
  ['react', "import 'react';"],
  ['react/jsx-runtime', "import 'react/jsx-runtime';"],
  ['react-dom', "import 'react-dom';"],
  ['react-dom/client', "import 'react-dom/client';"],
  ['three', "import 'three';"],
  ['three/examples/jsm/controls/OrbitControls.js', "import 'three/examples/jsm/controls/OrbitControls.js';"],
  ['@react-three/fiber', "import '@react-three/fiber';"],
  ['@react-three/drei', "import '@react-three/drei';"],
  ['../cases/case-01', "import '../cases/case-01';"],
  ['../locales/en', "import '../locales/en';"],
  ['../world/room', "import '../world/room';"],
  ['../ui/hud', "import '../ui/hud';"],
  ['../cases', "import '../cases';"],
  ['../../cases/case-01 (nested folder)', "import '../../cases/case-01';"],
  ['./../cases/case-01 (leading ./)', "import './../cases/case-01';"],
  ['./handlers/../../cases/x (embedded ..)', "import './handlers/../../cases/x';"],
  ['../engine/../locales/vi (round trip)', "import '../engine/../locales/vi';"],
  ['src/locales/vi (named by area)', "import 'src/locales/vi';"],
  ['@/cases alias', "import '@/cases';"],
  ['type-only import', "import type { CaseData } from '../cases/schema';"],
  ['export-from ../cases/case-01', "export * from '../cases/case-01';"],
  ['node:crypto', "import { randomUUID } from 'node:crypto';"],
  ['perf_hooks', "import { performance } from 'perf_hooks';"],
  ['dynamic import(react)', "export const m = import('react');"],
  ['dynamic import(../cases)', "export const m = import('../cases/case-01');"],
  ['require(../cases)', "export const m = require('../cases/case-01');"],
];

const sourceCases: Array<[string, string]> = [
  ['Math.random()', 'export const n = Math.random();'],
  ["Math['random']()", "export const n = Math['random']();"],
  ['const { random } = Math', 'const { random } = Math; export const n = random();'],
  ['const M = Math', 'const M = Math; export const n = M.random();'],
  ['let D; D = Date', 'let D; D = Date; export const n = D;'],
  ['Date.now()', 'export const n = Date.now();'],
  ['Date()', 'export const s = Date();'],
  ['new Date()', 'export const d = new Date();'],
  ['new Date(undefined)', 'export const d = new Date(undefined);'],
  ['new Date(0)', 'export const d = new Date(0);'],
  ['performance.now()', 'export const n = performance.now();'],
  ['crypto.getRandomValues', 'export const n = crypto.getRandomValues(new Uint8Array(1));'],
  ['crypto.randomUUID()', 'export const n = crypto.randomUUID();'],
  ['globalThis.Date.now()', 'export const n = globalThis.Date.now();'],
  ['globalThis.window', 'export const w = globalThis.window;'],
  ['self.location', 'export const l = self.location;'],
  ['window', 'export const w = window;'],
  ['document', 'export const d = document;'],
  ['navigator', 'export const n = navigator;'],
  ['location', 'export const l = location;'],
  ['localStorage', 'export const s = localStorage;'],
  ['sessionStorage', 'export const s = sessionStorage;'],
  ['indexedDB', 'export const s = indexedDB;'],
  ['fetch', "export const r = fetch('/x');"],
  ['setTimeout', 'setTimeout(() => {}, 0);'],
  ['setInterval', 'setInterval(() => {}, 0);'],
  ['requestAnimationFrame', 'requestAnimationFrame(() => {});'],
];

const forbidden = [...importCases, ...sourceCases];

// Every source extension the boundary must cover, with a nested test file and
// fixture file for each.
const extensions = ['ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs'];

describe('src/engine import boundary (R2.5, R2.7, R2.8)', () => {
  describe('production source is rejected', () => {
    test.each(forbidden)('src/engine/x.ts: %s', async (_name, code) => {
      // Some cases trip two rules (destructuring Math hits both the alias
      // selector and no-restricted-properties); at least one must fire.
      const ids = await boundaryIds(code, 'src/engine/x.ts');
      expect(ids.length).toBeGreaterThan(0);
      expect(ids.every((id) => id.startsWith('error:'))).toBe(true);
    }, 30_000); // The first case loads eslint.config.js and the TypeScript parser.

    test('names the rule that fires for each kind of violation', async () => {
      const ids = (code: string) => boundaryIds(code, 'src/engine/x.ts');
      expect(await ids("import 'react';")).toEqual(['error:no-restricted-imports']);
      expect(await ids('export const n = Math.random();')).toEqual(['error:no-restricted-properties']);
      expect(await ids('export const w = window;')).toEqual(['error:no-restricted-globals']);
      expect(await ids('export const d = new Date();')).toEqual(['error:no-restricted-syntax']);
      expect(await ids("export const m = import('react');")).toEqual(['error:no-restricted-syntax']);
    });

    test('nested production folders are covered too', async () => {
      expect(await boundaryIds("import '../../cases/case-01';", 'src/engine/handlers/x.ts')).toEqual([
        'error:no-restricted-imports',
      ]);
    });

    test.each(extensions)('every source extension is covered: src/engine/x.%s', async (ext) => {
      expect(await boundaryIds("import 'react';", `src/engine/x.${ext}`)).toEqual([
        'error:no-restricted-imports',
      ]);
      expect(await boundaryIds('export const n = Math.random();', `src/engine/x.${ext}`)).toEqual([
        'error:no-restricted-properties',
      ]);
    });

    test('a .tsx file with JSX is parsed and checked', async () => {
      const code = "import { useState } from 'react';\nexport const C = () => <div>{String(useState)}</div>;";
      expect(await boundaryIds(code, 'src/engine/x.tsx')).toEqual(['error:no-restricted-imports']);
    });
  });

  describe('test and fixture files are exempt', () => {
    test.each(forbidden)('src/engine/x.test.ts: %s', async (_name, code) => {
      expect(await boundaryIds(code, 'src/engine/x.test.ts')).toEqual([]);
    });

    test.each(forbidden)('src/engine/__fixtures__/x.ts: %s', async (_name, code) => {
      expect(await boundaryIds(code, 'src/engine/__fixtures__/x.ts')).toEqual([]);
    });

    test.each(extensions)('test and fixture files are exempt for .%s', async (ext) => {
      const code = "import '../../cases/case-01';";
      expect(await boundaryIds(code, `src/engine/handlers/x.test.${ext}`)).toEqual([]);
      expect(await boundaryIds(code, `src/engine/__fixtures__/deep/x.${ext}`)).toEqual([]);
    });
  });

  describe('the rule does not over-reach', () => {
    test('code outside src/engine may import React and src/cases', async () => {
      expect(await boundaryIds("import 'react';", 'src/cases/x.ts')).toEqual([]);
      expect(await boundaryIds("import '../locales/en';", 'src/cases/x.ts')).toEqual([]);
      expect(await boundaryIds('export const n = Date.now();', 'src/app/x.ts')).toEqual([]);
    });

    test('plain engine code passes', async () => {
      const code = [
        "import type { Phase } from './phase';",
        "import { z } from './state';",
        "import { y } from './handlers/menu';",
        "import { uiLikeName } from './uiHelpers';",
        "export { casesCount } from './casesCount';",
        'export const k = Math.max(z, y, uiLikeName);',
        'export const utc = Date.UTC(2026, 0, 1);',
        'export const p: Phase | undefined = undefined;',
        '',
      ].join('\n');
      expect(await boundaryIds(code, 'src/engine/x.ts')).toEqual([]);
      expect(await boundaryIds("import { s } from '../state';", 'src/engine/handlers/x.ts')).toEqual([]);
    });
  });
});
