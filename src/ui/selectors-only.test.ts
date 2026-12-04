// Investigation-room task 12.8: static check that UI and World read run facts
// only through Engine Selectors (R3.1, R3.11).
//
// Scans every production source file under `src/ui` and `src/world` and fails
// on any `.run.` / `.run` property access or any direct property access /
// destructuring on `getState()`, `useEngineState()`, or an `EngineState`
// binding rather than passing the snapshot to a Selector call.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { describe, expect, test } from 'vitest';

const srcDir = path.resolve(import.meta.dirname, '..');
const uiDir = path.join(srcDir, 'ui');
const worldDir = path.join(srcDir, 'world');

const SOURCE_EXT = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const TEST_FILE = /\.(test|spec)\.[^.]+$/;
const EXCLUDED_DIRS = new Set(['__fixtures__', 'props', 'node_modules']);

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

function unwrap(expr: ts.Expression): ts.Expression {
  let current = expr;
  while (true) {
    if (ts.isParenthesizedExpression(current)) current = current.expression;
    else if (ts.isAsExpression(current)) current = current.expression;
    else if (ts.isNonNullExpression(current)) current = current.expression;
    else if (ts.isSatisfiesExpression(current)) current = current.expression;
    else if (ts.isTypeAssertionExpression(current)) current = current.expression;
    else return current;
  }
}

function memberName(node: ts.PropertyAccessExpression | ts.ElementAccessExpression): string | undefined {
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  const arg = node.argumentExpression;
  return ts.isStringLiteralLike(arg) ? arg.text : undefined;
}

function isNamedCall(expr: ts.Expression, methodName: string): boolean {
  const inner = unwrap(expr);
  if (!ts.isCallExpression(inner)) return false;
  const callee = unwrap(inner.expression);
  if (ts.isIdentifier(callee)) return callee.text === methodName;
  if (ts.isPropertyAccessExpression(callee) || ts.isElementAccessExpression(callee)) {
    return memberName(callee) === methodName;
  }
  return false;
}

const isGetStateCall = (expr: ts.Expression): boolean => isNamedCall(expr, 'getState');
const isUseEngineStateCall = (expr: ts.Expression): boolean => isNamedCall(expr, 'useEngineState');

function isEngineStateType(typeNode: ts.TypeNode | undefined): boolean {
  if (typeNode === undefined) return false;
  if (ts.isTypeReferenceNode(typeNode)) {
    const name = typeNode.typeName;
    if (ts.isIdentifier(name) && name.text === 'EngineState') return true;
    if (ts.isQualifiedName(name) && name.right.text === 'EngineState') return true;
  }
  if (ts.isParenthesizedTypeNode(typeNode)) return isEngineStateType(typeNode.type);
  return false;
}

const SELECTOR_HOOK_NAMES = new Set(['useSelector', 'useEngineSelector']);

function isSelectorHookCallback(fn: ts.FunctionLikeDeclaration): boolean {
  const parent = fn.parent;
  if (!ts.isCallExpression(parent)) return false;
  if (parent.arguments[1] !== fn) return false;
  const callee = unwrap(parent.expression);
  if (ts.isIdentifier(callee)) return SELECTOR_HOOK_NAMES.has(callee.text);
  if (ts.isPropertyAccessExpression(callee)) return SELECTOR_HOOK_NAMES.has(callee.name.text);
  return false;
}

function collectBoundNames(name: ts.BindingName, target: Set<string>): void {
  if (ts.isIdentifier(name)) {
    target.add(name.text);
    return;
  }
  for (const element of name.elements) {
    if (ts.isBindingElement(element)) collectBoundNames(element.name, target);
  }
}

function isEngineStateExpr(expr: ts.Expression, stateBindings: ReadonlySet<string>): boolean {
  const inner = unwrap(expr);
  if (isGetStateCall(inner) || isUseEngineStateCall(inner)) return true;
  if (ts.isIdentifier(inner) && stateBindings.has(inner.text)) return true;
  return false;
}

function lineOf(sf: ts.SourceFile, node: ts.Node): number {
  return sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
}

/**
 * Returns every selectors-only violation found in `source`.
 * Catches:
 * - any `.run.` (or `['run']`) property access
 * - any direct property read or destructuring on `*.getState()` or `useEngineState(...)`
 * - any direct property read or destructuring on a variable or parameter holding `EngineState`
 */
function violationsIn(source: string, fileName: string): string[] {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const violations: string[] = [];

  const report = (node: ts.Node, message: string): void => {
    violations.push(`L${lineOf(sf, node)}: ${message}`);
  };

  function visitStatements(statements: readonly ts.Statement[], outer: ReadonlySet<string>): void {
    const scope = new Set(outer);

    for (const stmt of statements) {
      if (ts.isVariableStatement(stmt)) {
        for (const decl of stmt.declarationList.declarations) {
          // Visit initializer in the current scope first (before any shadowing binding takes effect).
          if (decl.initializer !== undefined) visit(decl.initializer, scope);

          const initIsState =
            (decl.initializer !== undefined && isEngineStateExpr(decl.initializer, scope)) ||
            isEngineStateType(decl.type);

          if (ts.isIdentifier(decl.name)) {
            if (initIsState) scope.add(decl.name.text);
            else scope.delete(decl.name.text);
          } else {
            if (initIsState) {
              report(decl, 'destructured EngineState / getState() instead of calling a Selector');
            }
            const shadowed = new Set<string>();
            collectBoundNames(decl.name, shadowed);
            for (const id of shadowed) scope.delete(id);
            visit(decl.name, scope);
          }
        }
      } else {
        visit(stmt, scope);
      }
    }
  }

  function visit(node: ts.Node, stateBindings: ReadonlySet<string>): void {
    if (ts.isSourceFile(node)) {
      visitStatements(node.statements, stateBindings);
      return;
    }
    if (ts.isBlock(node)) {
      visitStatements(node.statements, stateBindings);
      return;
    }
    if (ts.isCaseClause(node) || ts.isDefaultClause(node)) {
      if (ts.isCaseClause(node)) visit(node.expression, stateBindings);
      visitStatements(node.statements, stateBindings);
      return;
    }

    if (
      ts.isFunctionDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isArrowFunction(node) ||
      ts.isMethodDeclaration(node)
    ) {
      const fnScope = new Set(stateBindings);
      const isSelectorCb = isSelectorHookCallback(node);

      node.parameters.forEach((param, index) => {
        const paramIsState = isEngineStateType(param.type) || (isSelectorCb && index === 0);
        if (ts.isIdentifier(param.name)) {
          if (paramIsState) fnScope.add(param.name.text);
          else fnScope.delete(param.name.text);
        } else {
          if (paramIsState) {
            report(param, 'destructured EngineState parameter instead of calling a Selector');
          }
          const shadowed = new Set<string>();
          collectBoundNames(param.name, shadowed);
          for (const id of shadowed) fnScope.delete(id);
          visit(param.name, fnScope);
        }
        if (param.initializer !== undefined) visit(param.initializer, fnScope);
      });

      if (node.body !== undefined) visit(node.body, fnScope);
      return;
    }

    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
      const prop = memberName(node);
      const target = unwrap(node.expression);

      // 1. Direct property access on getState(), useEngineState(), or an EngineState variable/param.
      if (isEngineStateExpr(target, stateBindings)) {
        const label = isGetStateCall(target)
          ? 'getState()'
          : isUseEngineStateCall(target)
            ? 'useEngineState()'
            : 'EngineState';
        report(node, `direct property access '.${prop ?? '<computed>'}' on ${label}`);
      } else if (prop === 'run') {
        // 2. Any `.run.` chained access, destructured `.run`, or non-call `.run` property read.
        const parent = node.parent;
        const isChained =
          (ts.isPropertyAccessExpression(parent) || ts.isElementAccessExpression(parent)) &&
          parent.expression === node;
        const isDirectMethodCall = ts.isCallExpression(parent) && parent.expression === node;
        if (isChained || !isDirectMethodCall) {
          report(node, `direct '.run' property access`);
        }
      }
    }

    ts.forEachChild(node, (child) => visit(child, stateBindings));
  }

  visit(sf, new Set());
  return violations;
}

describe('selectors-only static check for src/ui and src/world (R3.1, R3.11)', () => {
  const uiFiles = productionFiles(uiDir);
  const worldFiles = productionFiles(worldDir);
  const allFiles = [...uiFiles, ...worldFiles];

  const rel = (file: string): string => path.relative(srcDir, file).split(path.sep).join('/');

  test('scans production files in both src/ui and src/world and excludes tests, fixtures and props', () => {
    const names = allFiles.map(rel);
    expect(uiFiles.length).toBeGreaterThan(10);
    expect(worldFiles.length).toBeGreaterThan(5);
    expect(names).toEqual(
      expect.arrayContaining([
        'ui/overlays/Wastebasket.tsx',
        'ui/overlays/Laptop.tsx',
        'ui/overlays/Phone.tsx',
        'world/PlayerRig.tsx',
        'world/flashback/FlashbackDirector.tsx',
      ]),
    );
    expect(names.every((name) => !TEST_FILE.test(name))).toBe(true);
    expect(names.some((name) => name.split('/').some((seg) => EXCLUDED_DIRS.has(seg)))).toBe(false);
  });

  test.each(allFiles.map((file) => [rel(file), file] as const))(
    '%s reads run facts only through Selectors',
    (_name, file) => {
      const source = fs.readFileSync(file, 'utf8');
      expect(violationsIn(source, file)).toEqual([]);
    },
  );

  describe('rejects direct EngineState / .run / getState(). accesses', () => {
    const rejected: Array<[string, string]> = [
      ['store.getState().run.leafletRead', 'export const f = (store: any) => store.getState().run.leafletRead;'],
      ['store.getState().prefs.language', 'export const f = (store: any) => store.getState().prefs.language;'],
      ['store.getState()["run"]["tab2Anomalies"]', 'export const f = (store: any) => store.getState()["run"]["tab2Anomalies"];'],
      ['const s = store.getState(); s.run.phase', 'export const f = (store: any) => { const s = store.getState(); return s.run.phase; };'],
      ['const { run } = store.getState()', 'export const f = (store: any) => { const { run } = store.getState(); return run; };'],
      ['const s = useEngineState(store); s.run.collectedClues', 'export const f = (store: any) => { const s = useEngineState(store); return s.run.collectedClues; };'],
      ['useSelector(store, (s) => s.run.leafletRead)', 'export const f = (store: any) => useSelector(store, (s) => s.run.leafletRead);'],
      ['useSelector(store, (s) => s.prefs.reduceEffects)', 'export const f = (store: any) => useSelector(store, (s) => s.prefs.reduceEffects);'],
      ['useEngineSelector(store, (s) => s.caseData.id)', 'export const f = (store: any) => useEngineSelector(store, (s) => s.caseData.id);'],
      ['(state: EngineState) => state.run.officerFindings', 'export const f = (state: EngineState) => state.run.officerFindings;'],
      ['({ run }: EngineState) => run', 'export const f = ({ run }: EngineState) => run;'],
      ['untyped expr.run.tab2Anomalies', 'export const f = (x: any) => x.run.tab2Anomalies;'],
      ['const r = x.run; return r', 'export const f = (x: any) => { const r = x.run; return r; };'],
    ];

    test.each(rejected)('rejects %s', (_label, code) => {
      expect(violationsIn(code, 'sample.tsx').length).toBeGreaterThan(0);
    });
  });

  describe('accepts legitimate Selector usage and non-engine state hooks', () => {
    const accepted: Array<[string, string]> = [
      [
        'passing store.getState() directly to Selectors',
        [
          'export function f(store: any) {',
          '  const phase = getPhase(store.getState());',
          '  const reduced = getPreferences(store.getState()).reduceEffects;',
          '  return { phase, reduced };',
          '}',
        ].join('\n'),
      ],
      [
        'binding const state = store.getState() and calling Selectors',
        [
          'export function f(store: any) {',
          '  const state = store.getState();',
          '  return getEvidenceMarks(state)?.leafletRead ?? false;',
          '}',
        ].join('\n'),
      ],
      [
        'useSelector / useEngineSelector calling Selectors',
        [
          'export function f(store: any) {',
          '  const lang = useSelector(store, (state) => getPreferences(state).language);',
          '  const owns = useEngineSelector(store, (state) => cameraOwner(getPhase(state)));',
          '  return { lang, owns };',
          '}',
        ].join('\n'),
      ],
      [
        'useEngineState passed only to Selectors and pure routers',
        [
          'export function f(store: any, ref: any) {',
          '  const state = useEngineState(store);',
          '  return act3ScreenFor(state, ref);',
          '}',
        ].join('\n'),
      ],
      [
        'R3F useThree((state) => state.camera) alongside an EngineState helper in the same file',
        [
          'const selectOwns = (state: EngineState) => getPhase(state);',
          'export function Rig() {',
          '  const camera = useThree((state) => state.camera);',
          '  return { selectOwns, camera };',
          '}',
        ].join('\n'),
      ],
      [
        'comments and strings mentioning store.getState().run.leafletRead',
        [
          '// Never do store.getState().run.leafletRead',
          'export const doc = "store.getState().run.leafletRead";',
        ].join('\n'),
      ],
    ];

    test.each(accepted)('accepts %s', (_label, code) => {
      expect(violationsIn(code, 'sample.tsx')).toEqual([]);
    });
  });
});
