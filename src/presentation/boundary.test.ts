import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, test } from 'vitest';

// Reads the production files of src/presentation and checks the boundary of
// design "Layers and imports" and DD-12 (R2.1): the folder imports only
// src/engine and src/interaction/presentationContract.ts, has no React, Three,
// DOM, timer or clock globals, and never creates or resets the contract.
// The same rules are also enforced by ESLint; this test reads the real files so
// a loosened lint override does not hide a violation.

const presentationDir = path.resolve(import.meta.dirname);
const SOURCE_EXT = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const TEST_FILE = /\.(test|spec)\.[^.]+$/;
const EXCLUDED_DIRS = new Set(['__fixtures__', 'props']);

function productionFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry.name)) found.push(...productionFiles(full));
    } else if (SOURCE_EXT.test(entry.name) && !TEST_FILE.test(entry.name)) {
      found.push(full);
    }
  }
  return found.sort();
}

// Globals a presentation file must not touch. The first group is the list in
// design "Layers and imports"; the rest are the siblings the ESLint override
// also blocks. A name the file declares itself (a local `self`, a parameter
// called `performance`) is not the global and is not reported; this is a
// per-file approximation of the scope analysis ESLint does.
const RESTRICTED_GLOBALS = new Set([
  'window',
  'document',
  'setTimeout',
  'requestAnimationFrame',
  'performance',
  'setInterval',
  'clearTimeout',
  'clearInterval',
  'cancelAnimationFrame',
  'queueMicrotask',
  'navigator',
  'location',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'fetch',
  'crypto',
  'globalThis',
  'self',
]);
const FORBIDDEN_MEMBERS: ReadonlyArray<readonly [string, string]> = [
  ['Date', 'now'],
  ['Math', 'random'],
];
const CONTRACT_OWNER_NAMES = new Set(['createPresentationContract', 'resetForNewRun']);

function resolvesToAllowedModule(specifier: string, fileDir: string): boolean {
  if (!specifier.startsWith('.')) return false;
  // Path under src/, e.g. "engine/index" or "presentation/sequences".
  const target = path.posix.normalize(path.posix.join('presentation', fileDir, specifier));
  if (target.startsWith('..')) return false;
  const segments = target.split('/');
  if (segments.includes('__fixtures__')) return false;
  const [area] = segments;
  if (area === 'presentation' || area === 'engine') return true;
  return /^interaction\/presentationContract(\.[cm]?[jt]sx?)?$/.test(target);
}

function stringArg(node: ts.CallExpression): string | undefined {
  const [arg] = node.arguments;
  return arg !== undefined && ts.isStringLiteralLike(arg) ? arg.text : undefined;
}

/** Names the file binds itself: variables, parameters, functions, classes and imports. */
function declaredNames(sf: ts.SourceFile): Set<string> {
  const names = new Set<string>();
  const visit = (node: ts.Node): void => {
    if (
      (ts.isVariableDeclaration(node) ||
        ts.isParameter(node) ||
        ts.isBindingElement(node) ||
        ts.isFunctionDeclaration(node) ||
        ts.isClassDeclaration(node) ||
        ts.isImportSpecifier(node) ||
        ts.isImportClause(node) ||
        ts.isNamespaceImport(node)) &&
      node.name &&
      ts.isIdentifier(node.name)
    ) {
      names.add(node.name.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return names;
}

function isValueReference(node: ts.Identifier): boolean {
  const parent = node.parent;
  if (ts.isPropertyAccessExpression(parent)) return parent.expression === node;
  if (ts.isShorthandPropertyAssignment(parent)) return true;
  if (ts.isQualifiedName(parent) || ts.isTypeReferenceNode(parent) || ts.isTypeQueryNode(parent)) return false;
  // Declaration names, property keys, import and export specifiers.
  if ((parent as { name?: ts.Node }).name === node) return false;
  if ((parent as { propertyName?: ts.Node }).propertyName === node) return false;
  return true;
}

/** Every boundary violation in one source text; `fileDir` is relative to src/presentation. */
function violationsIn(source: string, fileName: string, fileDir = ''): string[] {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const out: string[] = [];
  const local = declaredNames(sf);
  const checkSpecifier = (specifier: string) => {
    if (!resolvesToAllowedModule(specifier, fileDir)) out.push(`import of '${specifier}'`);
  };
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteralLike(node.moduleSpecifier)) {
      checkSpecifier(node.moduleSpecifier.text);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) {
      checkSpecifier(node.moduleSpecifier.text);
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      const expr = node.moduleReference.expression;
      if (ts.isStringLiteralLike(expr)) checkSpecifier(expr.text);
      else out.push('import = with a computed specifier');
    } else if (ts.isImportTypeNode(node)) {
      const lit = ts.isLiteralTypeNode(node.argument) ? node.argument.literal : undefined;
      if (lit && ts.isStringLiteralLike(lit)) checkSpecifier(lit.text);
      else out.push('import() type with a computed specifier');
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const isDynamicImport = callee.kind === ts.SyntaxKind.ImportKeyword;
      const isRequire = ts.isIdentifier(callee) && callee.text === 'require';
      if (isDynamicImport || isRequire) {
        const specifier = stringArg(node);
        if (specifier === undefined) out.push(`${isRequire ? 'require' : 'import'}() with a computed specifier`);
        else checkSpecifier(specifier);
      }
    }

    if (ts.isIdentifier(node)) {
      if (RESTRICTED_GLOBALS.has(node.text) && !local.has(node.text) && isValueReference(node)) out.push(`global '${node.text}'`);
      if (CONTRACT_OWNER_NAMES.has(node.text)) out.push(`'${node.text}' (the Composition_Root owns the contract)`);
    }
    if (ts.isStringLiteralLike(node) && CONTRACT_OWNER_NAMES.has(node.text) && ts.isElementAccessExpression(node.parent)) {
      out.push(`'${node.text}' (the Composition_Root owns the contract)`);
    }
    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
      const owner = node.expression;
      const member = ts.isPropertyAccessExpression(node)
        ? node.name.text
        : ts.isStringLiteralLike(node.argumentExpression)
          ? node.argumentExpression.text
          : undefined;
      if (ts.isIdentifier(owner)) {
        for (const [object, name] of FORBIDDEN_MEMBERS) {
          if (owner.text === object && member === name) out.push(`${object}.${name}`);
        }
      }
    }
    // `const { random } = Math` and `const { now } = Date` read the same members.
    if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name) && node.initializer) {
      const init = node.initializer;
      if (ts.isIdentifier(init)) {
        for (const [object, name] of FORBIDDEN_MEMBERS) {
          if (init.text !== object) continue;
          for (const el of node.name.elements) {
            const key = el.propertyName ?? el.name;
            if (ts.isIdentifier(key) && key.text === name) out.push(`${object}.${name} (destructured)`);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

describe('src/presentation boundary (R2.1, DD-12)', () => {
  const files = productionFiles(presentationDir);

  describe('the production files', () => {
    test('are found, and tests, fixtures and props are not among them', () => {
      const names = files.map((f) => path.relative(presentationDir, f).split(path.sep).join('/'));
      expect(names).toEqual(expect.arrayContaining(['controller.ts', 'sequencer.ts', 'choiceGate.ts', 'ports.ts']));
      expect(names.every((n) => !TEST_FILE.test(n))).toBe(true);
      expect(names.some((n) => n.split('/').some((seg) => EXCLUDED_DIRS.has(seg)))).toBe(false);
    });

    test.each(files.map((f) => [path.relative(presentationDir, f).split(path.sep).join('/'), f] as const))(
      '%s has no boundary violation',
      (_name, file) => {
        const fileDir = path.posix.dirname(path.relative(presentationDir, file).split(path.sep).join('/'));
        const source = fs.readFileSync(file, 'utf8');
        expect(violationsIn(source, file, fileDir === '.' ? '' : fileDir)).toEqual([]);
      },
    );
  });

  describe('the checker rejects violations (so a pass above means something)', () => {
    const rejected: Array<[string, string]> = [
      ['react', "import 'react';"],
      ['react/jsx-runtime', "import 'react/jsx-runtime';"],
      ['react-dom/client', "import 'react-dom/client';"],
      ['three', "import * as THREE from 'three';"],
      ['@react-three/fiber', "import '@react-three/fiber';"],
      ['@react-three/drei', "import '@react-three/drei';"],
      ['src/world', "import '../world/room';"],
      ['src/ui', "import '../ui/hud';"],
      ['src/app', "import '../app/presentation';"],
      ['src/cases', "import '../cases/case-01';"],
      ['src/locales', "import '../locales/en';"],
      ['another src/interaction file', "import '../interaction/channel';"],
      ['src/interaction barrel', "import '../interaction';"],
      ['src/interaction/presentationContractX', "import '../interaction/presentationContractX';"],
      ['an engine fixture', "import '../engine/__fixtures__/reach';"],
      ['a path that leaves engine and returns to cases', "import '../engine/../cases/case-01';"],
      ['a path above src', "import '../../package.json';"],
      ['a bare alias', "import 'src/engine';"],
      ['node:crypto', "import { randomUUID } from 'node:crypto';"],
      ['type-only import of cases', "import type { CaseData } from '../cases/schema';"],
      ['export-from of locales', "export * from '../locales/vi';"],
      ['dynamic import of react', "export const m = import('react');"],
      ['dynamic import with a computed specifier', 'export const m = (s: string) => import(s);'],
      ['require of world', "export const m = require('../world/room');"],
      ['import-equals of react', "import r = require('react');"],
      ['import() type of ui', "export type T = import('../ui/hud').Hud;"],
      ['window', 'export const w = window;'],
      ['document', 'export const d = document;'],
      ['setTimeout', 'setTimeout(() => {}, 0);'],
      ['setInterval', 'setInterval(() => {}, 0);'],
      ['clearTimeout', 'clearTimeout(1 as never);'],
      ['requestAnimationFrame', 'requestAnimationFrame(() => {});'],
      ['performance.now()', 'export const n = performance.now();'],
      ['navigator', 'export const n = navigator;'],
      ['localStorage', 'export const s = localStorage;'],
      ['fetch', "export const r = fetch('/x');"],
      ['globalThis.setTimeout', 'globalThis.setTimeout(() => {}, 0);'],
      ['self.window', 'export const w = self.window;'],
      ['shorthand { window }', 'export const o = { window };'],
      ['Date.now()', 'export const n = Date.now();'],
      ["Date['now']()", "export const n = Date['now']();"],
      ['const { now } = Date', 'const { now } = Date; export const n = now();'],
      ['Math.random()', 'export const n = Math.random();'],
      ["Math['random']()", "export const n = Math['random']();"],
      ['const { random } = Math', 'const { random } = Math; export const n = random();'],
      [
        'createPresentationContract()',
        "import { createPresentationContract } from '../interaction/presentationContract';\nexport const c = createPresentationContract();",
      ],
      ['createPresentationContract alias', 'declare const f: unknown; export const g = f as typeof createPresentationContract;'],
      ['x.resetForNewRun()', 'declare const reset: { resetForNewRun(): void }; reset.resetForNewRun();'],
      ["x['resetForNewRun']()", "declare const reset: Record<string, () => void>; reset['resetForNewRun']();"],
    ];

    test.each(rejected)('%s', (_name, code) => {
      expect(violationsIn(code, 'x.ts').length).toBeGreaterThan(0);
    });

    test('a nested file resolves imports from its own folder', () => {
      expect(violationsIn("import '../engine';", 'a/x.ts', 'a')).toEqual([]);
      expect(violationsIn("import '../../engine';", 'a/x.ts', 'a')).toEqual([]);
      expect(violationsIn("import '../../../engine';", 'a/b/x.ts', 'a/b')).toEqual([]);
      expect(violationsIn("import '../../../engine';", 'a/x.ts', 'a')).toEqual(["import of '../../../engine'"]);
      expect(violationsIn("import '../../../cases';", 'a/b/x.ts', 'a/b')).toEqual(["import of '../../../cases'"]);
    });

    test.each(['ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs'])('every source extension is parsed: x.%s', (ext) => {
      expect(violationsIn("import 'react';\nsetTimeout(() => {}, 0);", `x.${ext}`)).toEqual([
        "import of 'react'",
        "global 'setTimeout'",
      ]);
    });

    test('a .tsx file with JSX is parsed and checked', () => {
      const code = "import { useState } from 'react';\nexport const C = () => <div>{String(useState)}</div>;";
      expect(violationsIn(code, 'x.tsx')).toEqual(["import of 'react'"]);
    });
  });

  describe('the checker accepts what the folder legitimately does', () => {
    test('imports of the engine, the contract file, and its own files', () => {
      const code = [
        "import { getPhase, type EngineState } from '../engine';",
        "import type { Beat } from '../engine/types';",
        "import type { PresentationContract, StepRef } from '../interaction/presentationContract';",
        "import type { PresentationContract as C2 } from '../interaction/presentationContract.ts';",
        "import { createSequencer } from './sequencer';",
        "export { SEQUENCES } from './sequences';",
        "export type { Clock } from './ports';",
        'export const m = Math.max(1, 2);',
        'export const utc = Date.UTC(2026, 0, 1);',
        '',
      ].join('\n');
      expect(violationsIn(code, 'x.ts')).toEqual([]);
    });

    test('a name the file declares itself is not the global', () => {
      const code = 'let self: number | null = null;\nexport const f = (performance: number) => (self ?? performance);\n';
      expect(violationsIn(code, 'x.ts')).toEqual([]);
    });

    test('restricted words in comments, strings, property names and types are not references', () => {
      const code = [
        '// window, document, setTimeout( and Date.now() in a comment',
        '/** Math.random() and createPresentationContract() in a doc comment */',
        "export const text = 'setTimeout window performance createPresentationContract';",
        'export const o = { window: 1, setTimeout: 2, performance: 3 };',
        'export const p = o.window + o.setTimeout + o.performance;',
        'export interface Port { setTimeout(ms: number): void; resetForNewRunNow: boolean }',
        'export type T = typeof window;',
        '',
      ].join('\n');
      expect(violationsIn(code, 'x.ts')).toEqual([]);
    });
  });
});
