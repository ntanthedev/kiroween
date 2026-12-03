import path from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, test } from 'vitest';

// Runs the repository's own eslint.config.js on synthetic source, in the style
// of src/engine/boundary.test.ts, so the test fails if a boundary block is
// removed, loosened or scoped to the wrong files (DD-18, R2.3, R2.4).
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

type Case = [label: string, code: string];

const imp = (specifier: string): Case => [specifier, `import '${specifier}';`];

// R26.4: src/world and src/ui production source reaches no network entry point.
const remoteCases: Case[] = [
  ['fetch', "export const r = fetch('/x');"],
  ['window.fetch', "export const r = window.fetch('/x');"],
  ['globalThis.fetch', "export const r = globalThis.fetch('/x');"],
  ['XMLHttpRequest', 'export const x = new XMLHttpRequest();'],
  ['WebSocket', "export const s = new WebSocket('ws://x');"],
  ['EventSource', "export const e = new EventSource('/x');"],
  ['navigator.sendBeacon', "navigator.sendBeacon('/x');"],
  ['window.navigator.sendBeacon', "window.navigator.sendBeacon('/x');"],
  ["navigator['sendBeacon']", "navigator['sendBeacon']('/x');"],
  ['navigator[template sendBeacon]', "navigator[`sendBeacon`]('/x');"],
  ['destructured sendBeacon', 'export const { sendBeacon } = navigator;'],
  ['destructured string-key sendBeacon', "export const { 'sendBeacon': b } = navigator;"],
  ['(window as Window).fetch', "export const r = (window as Window).fetch('/x');"],
  ['(globalThis as typeof globalThis).fetch', "export const r = (globalThis as typeof globalThis).fetch('/x');"],
  ['window!.fetch', "export const r = window!.fetch('/x');"],
  ['<Window>window.fetch', "export const r = (<Window>window).fetch('/x');"],
  ['(window satisfies Window).fetch', "export const r = (window satisfies Window).fetch('/x');"],
  ['((window as unknown) as Window).fetch', "export const r = ((window as unknown) as Window).fetch('/x');"],
  ['globalThis.window.fetch', "export const r = globalThis.window.fetch('/x');"],
  ['window.window.fetch', "export const r = window.window.fetch('/x');"],
  ["window['window'].fetch", "export const r = window['window'].fetch('/x');"],
  ["(window as Window)['fetch']", "export const r = (window as Window)['fetch']('/x');"],
  ['(window as Window)[template fetch]', "export const r = (window as Window)[`fetch`]('/x');"],
  ['(self as Window).WebSocket', "export const s = new (self as Window & typeof globalThis).WebSocket('ws://x');"],
  ['globalThis.window.XMLHttpRequest', 'export const x = new globalThis.window.XMLHttpRequest();'],
  ['(window as Window).navigator.sendBeacon', "(window as Window).navigator.sendBeacon('/x');"],
  ['destructured fetch from a cast window', 'export const { fetch: f } = window as Window;'],
  ['destructured fetch from globalThis.window', 'export const { fetch: f } = globalThis.window;'],
  ['parent.fetch', "export const r = parent.fetch('/x');"],
  ['top.fetch', "export const r = top.fetch('/x');"],
  ['top!.fetch', "export const r = top!.fetch('/x');"],
  ['frames.WebSocket', "export const s = new frames.WebSocket('ws://x');"],
  ['window.parent.fetch', "export const r = window.parent.fetch('/x');"],
  ['window.top!.fetch', "export const r = window.top!.fetch('/x');"],
  ['window.parent!.fetch', "export const r = window.parent!.fetch('/x');"],
  ['globalThis.top!.fetch', "export const r = globalThis.top!.fetch('/x');"],
  ['(window.top as Window).fetch', "export const r = (window.top as Window).fetch('/x');"],
  ["window.top!['fetch']", "export const r = window.top!['fetch']('/x');"],
  ['window.top![bare fetch]', "export const r = window.top![fetch]('/x');"],
  ['new (window.top!).WebSocket', "export const s = new (window.top!).WebSocket('ws://x');"],
  ['destructured fetch from window.top!', 'export const { fetch: f } = window.top!;'],
  ['(0, window).fetch', "export const r = (0, window).fetch('/x');"],
  ['a method named fetch on any object', "export const r = store.fetch('/x');"],
  ['destructured fetch in a parameter', 'export const f = ({ fetch: g }: { fetch: () => void }) => g();'],
];

const forbiddenByArea: Record<string, Case[]> = {
  'src/world': [
    imp('../ui/hud/Hud'),
    imp('../../ui/hud/Hud'),
    imp('./../ui/hud/Hud'),
    imp('../app/compose'),
    imp('../cases/case-01'),
    imp('../locales/en'),
    imp('../locales/ui'),
    ['type-only import of ../ui', "import type { X } from '../ui/hud/Hud';"],
    ['export-from ../app', "export * from '../app/compose';"],
    ...remoteCases,
  ],
  'src/ui': [
    imp('../world/Scene'),
    imp('../../world/room/layout'),
    imp('./../world/Scene'),
    imp('../app/compose'),
    ['type-only import of ../world', "import type { X } from '../world/Scene';"],
    ...remoteCases,
  ],
  'src/interaction': [
    imp('react'),
    imp('react/jsx-runtime'),
    imp('react-dom/client'),
    imp('three'),
    imp('three/examples/jsm/controls/OrbitControls.js'),
    imp('@react-three/fiber'),
    imp('../world/room/layout'),
    imp('../ui/hooks'),
    imp('../app/compose'),
    imp('../cases/case-01'),
    imp('../locales/en'),
    imp('../presentation/controller'),
    imp('./../world/room/layout'),
    imp('../../world/room/layout'),
    imp('src/world/room/layout'),
    ['window', 'export const w = window;'],
    ['document', 'export const d = document;'],
    ['navigator', 'export const n = navigator;'],
    ['fetch', "export const r = fetch('/x');"],
  ],
  'src/presentation': [
    imp('react'),
    imp('react-dom'),
    imp('three'),
    imp('@react-three/fiber'),
    imp('../world/room/layout'),
    imp('../ui/hooks'),
    imp('../app/compose'),
    imp('../cases/case-01'),
    imp('../locales/en'),
    imp('../../world/room/layout'),
    ['window', 'export const w = window;'],
    ['document', 'export const d = document;'],
    ['setTimeout', 'setTimeout(() => {}, 0);'],
    ['requestAnimationFrame', 'requestAnimationFrame(() => {});'],
    ['performance.now()', 'export const n = performance.now();'],
    ['globalThis', 'export const g = globalThis;'],
  ],
};

// Look like the network entry points but are not them.
const notRemoteCases: Case[] = [
  ['a local variable named fetchCount', 'export const n = (fetchCount: number) => fetchCount + 1;'],
  ['a method named refetchLabels', 'export const r = store.refetchLabels();'],
  ['a property named sendBeaconCount', 'export const n = stats.sendBeaconCount;'],
  ['a local named fetch', 'export const f = (fetch: () => void) => fetch();'],
  ['navigator.language', 'export const l = navigator.language;'],
];

const allowedByArea: Record<string, Case[]> = {
  'src/world': [
    imp('../engine'),
    imp('../interaction/channel'),
    imp('../presentation/controller'),
    imp('./room/layout'),
    imp('react'),
    imp('three'),
    imp('@react-three/fiber'),
    ['a folder named like a forbidden one', "import '../worldly/ui-ish';"],
    ...notRemoteCases,
  ],
  'src/ui': [
    imp('../engine'),
    imp('../interaction/channel'),
    imp('../presentation/controller'),
    imp('../locales/ui'),
    imp('../cases/case-01'),
    imp('./hooks'),
    imp('react'),
    ['a folder named like a forbidden one', "import '../hello/world-ish';"],
    ...notRemoteCases,
  ],
  'src/interaction': [
    imp('../engine'),
    imp('../engine/state'),
    imp('../../engine'),
    imp('./channel'),
    imp('zod'),
    ['Math and timers are not restricted here', 'export const n = Math.random() + Date.now(); setTimeout(() => {}, 0);'],
  ],
  'src/presentation': [
    imp('../engine'),
    imp('../engine/state'),
    imp('../interaction/channel'),
    imp('../interaction'),
    imp('./sequencer'),
    imp('zod'),
  ],
};

const areas = Object.keys(forbiddenByArea);

describe('source-area import boundaries (DD-18, R2.3, R2.4)', () => {
  for (const area of areas) {
    describe(area, () => {
      test.each(forbiddenByArea[area] ?? [])(`production source rejects: %s`, async (_label, code) => {
        const ids = await boundaryIds(code, `${area}/x.ts`);
        expect(ids.length).toBeGreaterThan(0);
        expect(ids.every((id) => id.startsWith('error:'))).toBe(true);
      });

      test.each(forbiddenByArea[area] ?? [])(`the same code in a .test.ts file passes: %s`, async (_label, code) => {
        expect(await boundaryIds(code, `${area}/x.test.ts`)).toEqual([]);
      });

      test.each(allowedByArea[area] ?? [])(`production source allows: %s`, async (_label, code) => {
        expect(await boundaryIds(code, `${area}/x.ts`)).toEqual([]);
      });

      test('a .tsx production file is covered too', async () => {
        const first = (forbiddenByArea[area] ?? [])[0];
        if (first === undefined) throw new Error('no forbidden case');
        const ids = await boundaryIds(first[1], `${area}/x.tsx`);
        expect(ids.length).toBeGreaterThan(0);
      });

      test('a nested production folder is covered', async () => {
        const first = (forbiddenByArea[area] ?? [])[0];
        if (first === undefined) throw new Error('no forbidden case');
        const ids = await boundaryIds(first[1], `${area}/deep/er/x.ts`);
        expect(ids.length).toBeGreaterThan(0);
      });
    });
  }

  test('src/app is not covered by the no-remote rule', async () => {
    expect(await boundaryIds("export const r = fetch('/x');", 'src/app/x.ts')).toEqual([]);
  });

  test('src/app is the composition root and may import every area', async () => {
    for (const specifier of ['../world/Scene', '../ui/hud/Hud', '../interaction/channel', '../presentation/controller']) {
      expect(await boundaryIds(`import '${specifier}';`, 'src/app/x.ts')).toEqual([]);
    }
  });
});
