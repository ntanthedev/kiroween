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

// DD-18, R2.3, R2.4: import boundaries of the other source areas. Test and
// fixture files are exempt, as for the engine, so tests can wire real modules.
const exemptFiles = (area) => [`${area}/**/*.test.${SOURCE_EXT}`, `${area}/**/__fixtures__/**`];
const uiLibraries = [
  'react',
  'react/*',
  'react-dom',
  'react-dom/*',
  'three',
  'three/*',
  '@react-three/*',
];
const importsRule = (patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

// src/world: no src/ui, src/app, src/cases, src/locales (R2.5: World takes no text).
const worldBoundary = {
  files: [`src/world/**/*.${SOURCE_EXT}`],
  ignores: exemptFiles('src/world'),
  rules: importsRule([
    {
      regex: '(?:^|/)(?:ui|app|cases|locales)(?:/|$)',
      message: 'src/world must not import src/ui, src/app, src/cases or src/locales (R2.3, R2.5).',
    },
  ]),
};

// src/ui: no src/world, src/app (the composition root composes both).
const uiBoundary = {
  files: [`src/ui/**/*.${SOURCE_EXT}`],
  ignores: exemptFiles('src/ui'),
  rules: importsRule([
    {
      regex: '(?:^|/)(?:world|app)(?:/|$)',
      message: 'src/ui must not import src/world or src/app (R2.4).',
    },
  ]),
};

// src/interaction: plain TypeScript that imports only src/engine.
const interactionBoundary = {
  files: [`src/interaction/**/*.${SOURCE_EXT}`],
  ignores: exemptFiles('src/interaction'),
  rules: {
    ...importsRule([
      {
        group: uiLibraries,
        message: 'src/interaction is plain TypeScript: no React or Three imports (DD-18).',
      },
      {
        // Any parent-relative import that does not go to src/engine, and any
        // alias that names a source area directly.
        regex: '^(?:\\./)?(?:\\.\\./)+(?!\\.\\./|engine(?:/|$))|^(?:src/|@/)',
        message: 'src/interaction imports only src/engine (DD-18).',
      },
    ]),
    'no-restricted-globals': [
      'error',
      ...domGlobals.map(restrictedGlobal('src/interaction must not use DOM globals (DD-18).')),
    ],
  },
};

// src/presentation: plain TypeScript that imports only src/engine and
// src/interaction, with the same restricted globals as the engine rule.
const presentationBoundary = {
  files: [`src/presentation/**/*.${SOURCE_EXT}`],
  ignores: exemptFiles('src/presentation'),
  rules: {
    ...importsRule([
      {
        group: uiLibraries,
        message: 'src/presentation is plain TypeScript: no React or Three imports (DD-18).',
      },
      {
        regex: '^(?:\\./)?(?:\\.\\./)+(?!\\.\\./|(?:engine|interaction)(?:/|$))|^(?:src/|@/)',
        message: 'src/presentation imports only src/engine and src/interaction (DD-18).',
      },
    ]),
    'no-restricted-globals': [
      'error',
      ...domGlobals.map(restrictedGlobal('src/presentation must not use DOM globals (DD-18).')),
      ...globalEscapes.map(
        restrictedGlobal('src/presentation must not reach globals through globalThis/self (DD-18).'),
      ),
      ...nondeterministicGlobals.map(
        restrictedGlobal('src/presentation must not read a clock or random source (DD-18).'),
      ),
      ...timerGlobals.map(
        restrictedGlobal('src/presentation schedules through its ports, not timer globals (DD-18).'),
      ),
    ],
  },
};

// R26.4: src/world and src/ui call no online AI service and no remote API, so
// production source there uses none of the browser's network entry points.
// Bare identifiers (fetch, WebSocket, ...) are caught by no-restricted-globals, which
// is scope-aware. Every property access, call target or destructured key with one of
// these names is caught by name, whatever object it is read from (window, top!, a cast,
// a comma expression, an alias). A method of another object with such a name is banned
// too, because these two areas make no remote call at all.
const remoteGlobals = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'];
const remoteNames = `/^(${[...remoteGlobals, 'sendBeacon'].join('|')})$/`;
const noRemoteMessage = 'src/world and src/ui make no network request or remote API call (R26.4).';
const remoteMemberSelector = [
  `MemberExpression[computed=false][property.name=${remoteNames}]`,
  `MemberExpression[property.value=${remoteNames}]`,
  `MemberExpression[property.quasis.0.value.cooked=${remoteNames}]`,
  `ObjectPattern > Property[key.name=${remoteNames}]`,
  `ObjectPattern > Property[key.value=${remoteNames}]`,
].join(', ');
const noRemoteBoundary = {
  files: [`src/world/**/*.${SOURCE_EXT}`, `src/ui/**/*.${SOURCE_EXT}`],
  ignores: [...exemptFiles('src/world'), ...exemptFiles('src/ui')],
  rules: {
    'no-restricted-globals': ['error', ...remoteGlobals.map(restrictedGlobal(noRemoteMessage))],
    'no-restricted-syntax': ['error', { selector: remoteMemberSelector, message: noRemoteMessage }],
  },
};export default defineConfig(
  { ignores: ['dist/', 'node_modules/', 'playwright-report/', 'test-results/', '.agents/'] },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  engineBoundary,
  worldBoundary,
  uiBoundary,
  noRemoteBoundary,
  interactionBoundary,
  presentationBoundary,
);
