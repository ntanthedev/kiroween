import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

// R2.7, R2.8, R2.5: src/engine production source is plain TypeScript with no
// clock, random, DOM or timer source. Test and fixture files under src/engine
// are exempt so they can import Case_Data, Vitest and fast-check without
// widening what production source may import.
const SOURCE_EXT = '{ts,tsx,mts,cts,js,jsx,mjs,cjs}';

const domGlobals = [
  'window',
  'document',
  'navigator',
  'location',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
];
// `globalThis` and `self` reach every other global (globalThis.Date.now(),
// self.crypto), so they are banned outright rather than per property.
const globalEscapes = ['globalThis', 'self', 'global'];
const nondeterministicGlobals = ['performance', 'crypto'];
const timerGlobals = [
  'setTimeout',
  'setInterval',
  'setImmediate',
  'requestAnimationFrame',
  'requestIdleCallback',
];

const restrictedGlobal = (message) => (name) => ({ name, message });

const engineBoundary = {
  files: [`src/engine/**/*.${SOURCE_EXT}`],
  ignores: [`src/engine/**/*.test.${SOURCE_EXT}`, 'src/engine/**/__fixtures__/**'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: [
              'react',
              'react/*',
              'react-dom',
              'react-dom/*',
              'three',
              'three/*',
              '@react-three/*',
            ],
            message: 'src/engine is plain TypeScript: no React or Three imports (R2.7).',
          },
          {
            // Any specifier with a cases/locales/world/ui path segment, wherever
            // it appears, so `./../../cases`, `./handlers/../../cases/x` and
            // `src/locales/vi` are all caught. The cost: src/engine cannot have
            // its own folder with one of these four names.
            regex: '(?:^|/)(?:cases|locales|world|ui)(?:/|$)',
            message:
              'src/engine must not import src/cases, src/locales, src/world or src/ui (R2.7, R2.8).',
          },
          {
            regex: '^(?:node:|(?:crypto|perf_hooks|timers|worker_threads)(?:/|$))',
            message: 'src/engine must not import Node built-ins such as crypto or perf_hooks (R2.5, R2.7).',
          },
        ],
      },
    ],
    'no-restricted-globals': [
      'error',
      ...domGlobals.map(restrictedGlobal('src/engine must not use DOM globals (R2.7).')),
      ...globalEscapes.map(
        restrictedGlobal('src/engine must not reach globals through globalThis/self (R2.5, R2.7).'),
      ),
      ...nondeterministicGlobals.map(
        restrictedGlobal('src/engine must not read a clock or random source (R2.5).'),
      ),
      ...timerGlobals.map(
        restrictedGlobal('src/engine receives time through Actions and schedules nothing (R2.5).'),
      ),
    ],
    'no-restricted-properties': [
      'error',
      {
        object: 'Math',
        property: 'random',
        message: 'src/engine must not read a random source (R2.5).',
      },
      {
        object: 'Date',
        property: 'now',
        message: 'src/engine must not read the system clock (R2.5).',
      },
    ],
    'no-restricted-syntax': [
      'error',
      {
        // Every `new Date(...)`: zero args, `undefined` or a computed value can
        // all read the clock, and the engine has no use for Date objects.
        selector: "NewExpression[callee.name='Date']",
        message: 'src/engine must not construct Date objects (R2.5).',
      },
      {
        selector: "CallExpression[callee.name='Date']",
        message: 'src/engine must not read the system clock with Date() (R2.5).',
      },
      {
        // `const { random } = Math`, `const M = Math`, `let D; D = Date`.
        selector:
          "VariableDeclarator[init.type='Identifier'][init.name=/^(?:Math|Date)$/], AssignmentExpression[right.type='Identifier'][right.name=/^(?:Math|Date)$/]",
        message: 'src/engine must not alias or destructure Math or Date (R2.5).',
      },
      {
        selector: 'ImportExpression',
        message: 'src/engine must not use dynamic import() (R2.7).',
      },
      {
        selector: "CallExpression[callee.name='require']",
        message: 'src/engine must not use require() (R2.7).',
      },
    ],
  },
};

export default defineConfig(
  { ignores: ['dist/', 'node_modules/'] },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  engineBoundary,
);
