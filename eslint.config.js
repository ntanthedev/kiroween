import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

// R2.7, R2.8, R2.5: src/engine production source is plain TypeScript. Test and
// fixture files under src/engine are exempt so they can import Case_Data,
// Vitest and fast-check without widening what production source may import.
const engineBoundary = {
  files: ['src/engine/**/*.ts'],
  ignores: ['src/engine/**/*.test.ts', 'src/engine/**/__fixtures__/**'],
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
            // Relative path that climbs out of the importing folder into a
            // sibling area, or a path that names src/<area> directly.
            regex: '^(?:\\.\\./)+(?:cases|locales|world|ui)(?:/|$)|(?:^|/)src/(?:cases|locales|world|ui)(?:/|$)',
            message:
              'src/engine must not import src/cases, src/locales, src/world or src/ui (R2.7, R2.8).',
          },
        ],
      },
    ],
    'no-restricted-globals': [
      'error',
      ...['window', 'document', 'navigator', 'localStorage', 'sessionStorage'].map((name) => ({
        name,
        message: 'src/engine must not use DOM globals (R2.7).',
      })),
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
        selector: "NewExpression[callee.name='Date'][arguments.length=0]",
        message: 'src/engine must not read the system clock with new Date() (R2.5).',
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
