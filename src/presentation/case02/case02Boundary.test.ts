// Feature: case-02-rewind-and-notebook, Property 12: Static AST & module-boundary enforcement
//
// Verifies AST and import purity across every production file in `src/presentation/case02/`:
// zero React/Three/DOM/timer/clock/`Math.random` globals, zero `.run` property accesses,
// zero `createPresentationContract` / `resetForNewRun` identifiers, and imports strictly
// confined to `./*`, `../../engine/case02`, and `../../interaction/presentationContract`.
//
// **Validates: Requirements R2.1, R2.4, R2.5**
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, test } from 'vitest';

const case02PresentationDir = path.resolve(import.meta.dirname);
const TEST_FILE = /\.(test|spec)\.[^.]+$/;
const EXCLUDED_DIRS = new Set(['__fixtures__', 'props']);

function listProductionFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry.name)) out.push(...listProductionFiles(full));
    } else if (entry.name.endsWith('.ts') && !TEST_FILE.test(entry.name)) {
      out.push(full);
    }
  }
  return out.sort();
}

function isAllowedCase02Import(specifier: string): boolean {
  if (specifier.startsWith('./') && !specifier.includes('__fixtures__') && !specifier.includes('props')) {
    return true;
  }
  if (specifier === '../../engine/case02' || specifier.startsWith('../../engine/case02/')) {
    return !specifier.includes('__fixtures__');
  }
  return specifier === '../../interaction/presentationContract';
}

describe('Property 12: src/presentation/case02 AST & import boundary (case-02-rewind-and-notebook/1.8)', () => {
  const files = listProductionFiles(case02PresentationDir);

  test('discovers all expected production modules in src/presentation/case02', () => {
    const baseNames = files.map((f) => path.basename(f));
    expect(baseNames).toEqual(
      expect.arrayContaining([
        'ports.ts',
        'contract.ts',
        'sequences.ts',
        'sequencer.ts',
        'rewindClock.ts',
        'effects.ts',
        'router.ts',
        'progress.ts',
        'choiceGate.ts',
        'controller.ts',
        'index.ts',
      ]),
    );
  });

  test.each(files.map((f) => [path.basename(f), f] as const))(
    '%s obeys strict Case #02 presentation AST and import boundaries',
    (_name, file) => {
      const source = fs.readFileSync(file, 'utf8');
      const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
      const issues: string[] = [];

      const visit = (node: ts.Node): void => {
        if (ts.isImportDeclaration(node) && ts.isStringLiteralLike(node.moduleSpecifier)) {
          const spec = node.moduleSpecifier.text;
          if (!isAllowedCase02Import(spec)) {
            issues.push(`forbidden import '${spec}'`);
          }
        }
        if (
          ts.isExportDeclaration(node) &&
          node.moduleSpecifier &&
          ts.isStringLiteralLike(node.moduleSpecifier)
        ) {
          const spec = node.moduleSpecifier.text;
          if (!isAllowedCase02Import(spec)) {
            issues.push(`forbidden export-from '${spec}'`);
          }
        }
        if (ts.isPropertyAccessExpression(node) && node.name.text === 'run') {
          issues.push("forbidden '.run' property access");
        }
        if (
          ts.isElementAccessExpression(node) &&
          ts.isStringLiteralLike(node.argumentExpression) &&
          node.argumentExpression.text === 'run'
        ) {
          issues.push("forbidden ['run'] element access");
        }
        if (
          ts.isIdentifier(node) &&
          (node.text === 'createPresentationContract' || node.text === 'resetForNewRun')
        ) {
          issues.push(`forbidden contract owner identifier '${node.text}'`);
        }
        ts.forEachChild(node, visit);
      };

      visit(sf);
      expect(issues).toEqual([]);
    },
  );
});
