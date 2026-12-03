import { defineConfig } from 'vitest/config';

// Test environments use `test.projects`, one project per environment, because
// Vitest 5 has no `environmentMatchGlobs`:
// - `node`: engine, cases, interaction, presentation, locales and every
//   `.test.ts` file under world and app (pure modules, boundary tests).
// - `jsdom`: everything under src/ui, and the `.test.tsx` files under world
//   and app (components rendered with Testing Library).
// A test that renders React is therefore named `.test.tsx` outside src/ui.
// No per-file docblock is needed.
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['src/**/*.test.ts'],
          exclude: ['src/ui/**', '**/node_modules/**'],
        },
      },
      {
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          // Testing Library unmounts after each test only when `afterEach` is global.
          globals: true,
          include: ['src/ui/**/*.test.{ts,tsx}', 'src/{world,app}/**/*.test.tsx'],
          exclude: ['**/node_modules/**'],
        },
      },
    ],
  },
});
