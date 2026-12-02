import path from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, test } from 'vitest';

// Runs the repository's own eslint.config.js on synthetic source, so the test
// fails if the boundary block is removed, loosened or scoped to the wrong files.
const root = path.resolve(import.meta.dirname, '../..');
const linter = new ESLint({ cwd: root });

async function ruleIds(code: string, filePath: string): Promise<string[]> {
  const [result] = await linter.lintText(code, { filePath: path.join(root, filePath) });
  return (result?.messages ?? []).map((m) => `${m.severity === 2 ? 'error' : 'warn'}:${m.ruleId}`);
}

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
  ['src/locales/vi (named by area)', "import 'src/locales/vi';"],
  ['export-from ../cases/case-01', "export * from '../cases/case-01';"],
];

const sourceCases: Array<[string, string]> = [
  ['Math.random()', 'export const n = Math.random();'],
  ['Date.now()', 'export const n = Date.now();'],
  ['new Date()', 'export const d = new Date();'],
  ['window', 'export const w = window;'],
  ['document', 'export const d = document;'],
  ['navigator', 'export const n = navigator;'],
  ['localStorage', 'export const s = localStorage;'],
  ['sessionStorage', 'export const s = sessionStorage;'],
];

const forbidden = [...importCases, ...sourceCases];

describe('src/engine import boundary (R2.5, R2.7, R2.8)', () => {
  describe('production source is rejected', () => {
    test.each(forbidden)('src/engine/x.ts: %s', async (_name, code) => {
      expect(await ruleIds(code, 'src/engine/x.ts')).toEqual([expect.stringMatching(/^error:no-restricted-/)]);
    });

    test('names the rule that fires for each kind of violation', async () => {
      expect(await ruleIds("import 'react';", 'src/engine/x.ts')).toEqual(['error:no-restricted-imports']);
      expect(await ruleIds('export const n = Math.random();', 'src/engine/x.ts')).toEqual([
        'error:no-restricted-properties',
      ]);
      expect(await ruleIds('export const w = window;', 'src/engine/x.ts')).toEqual([
        'error:no-restricted-globals',
      ]);
      expect(await ruleIds('export const d = new Date();', 'src/engine/x.ts')).toEqual([
        'error:no-restricted-syntax',
      ]);
    });

    test('nested production folders are covered too', async () => {
      expect(await ruleIds("import '../../cases/case-01';", 'src/engine/handlers/x.ts')).toEqual([
        'error:no-restricted-imports',
      ]);
    });
  });

  describe('test and fixture files are exempt', () => {
    test.each(forbidden)('src/engine/x.test.ts: %s', async (_name, code) => {
      expect(await ruleIds(code, 'src/engine/x.test.ts')).toEqual([]);
    });

    test.each(forbidden)('src/engine/__fixtures__/x.ts: %s', async (_name, code) => {
      expect(await ruleIds(code, 'src/engine/__fixtures__/x.ts')).toEqual([]);
    });

    test('a nested test file and a nested fixture file are exempt', async () => {
      const code = "import '../../cases/case-01';";
      expect(await ruleIds(code, 'src/engine/handlers/x.test.ts')).toEqual([]);
      expect(await ruleIds(code, 'src/engine/__fixtures__/deep/x.ts')).toEqual([]);
    });
  });

  describe('the rule does not over-reach', () => {
    test('code outside src/engine may import React and src/cases', async () => {
      expect(await ruleIds("import 'react';", 'src/cases/x.ts')).toEqual([]);
      expect(await ruleIds("import '../locales/en';", 'src/cases/x.ts')).toEqual([]);
    });

    test('plain engine code passes', async () => {
      const code = [
        "import { z } from './state';",
        "import { y } from './handlers/menu';",
        'export const d = new Date(0);',
        'export const k = Math.max(z, y);',
        '',
      ].join('\n');
      const ids = await ruleIds(code, 'src/engine/x.ts');
      expect(ids.filter((id) => id.includes('no-restricted'))).toEqual([]);
    });
  });
});
